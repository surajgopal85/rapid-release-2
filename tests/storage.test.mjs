import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import ts from 'typescript';

// Exercise the actual store SQL on SQLite. Only native boundaries are replaced.
function journal() {
  const sql = new DatabaseSync(':memory:');
  const files = new Map();
  const shared = [];
  const db = {
    async execAsync(query) {
      sql.exec(query);
    },
    async getFirstAsync(query, args = []) {
      return sql.prepare(query).get(...args) ?? null;
    },
    async getAllAsync(query, args = []) {
      return sql.prepare(query).all(...args);
    },
    async runAsync(query, args = []) {
      return sql.prepare(query).run(...args);
    },
    async closeAsync() {},
    async withExclusiveTransactionAsync(work) {
      return db.withTransactionAsync(() => work(db));
    },
    async withTransactionAsync(work) {
      sql.exec('BEGIN');
      try {
        await work();
        sql.exec('COMMIT');
      } catch (error) {
        sql.exec('ROLLBACK');
        throw error;
      }
    },
  };
  const native = {
    '../lib/nativeJournal': { nativeJournal: null },
    'expo-sqlite': { openDatabaseAsync: async () => db },
    'react-native': { Platform: { OS: 'ios' } },
    '../lib/reminders': { cancelJournalReminder: async () => {} },
    'expo-file-system': {
      Paths: { cache: 'cache' },
      File: class {
        constructor(_, name) {
          this.uri = name;
        }
        get exists() {
          return files.has(this.uri);
        }
        create() {
          files.set(this.uri, '');
        }
        write(data) {
          files.set(this.uri, data);
        }
        delete() {
          files.delete(this.uri);
        }
      },
    },
    'expo-sharing': {
      isAvailableAsync: async () => true,
      shareAsync: async (uri) => shared.push(files.get(uri)),
    },
  };
  const cache = new Map();
  function load(name, root = process.cwd()) {
    if (Object.hasOwn(native, name)) return native[name];
    if (!name.startsWith('.')) throw new Error('Unexpected module ' + name);
    const path = resolve(root, name + '.ts');
    if (!cache.has(path)) {
      const exports = {};
      cache.set(path, exports);
      const js = ts.transpileModule(readFileSync(path, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
      }).outputText;
      new Function('exports', 'require', js)(exports, (id) => load(id, dirname(path)));
    }
    return cache.get(path);
  }
  return { sql, files, shared, store: (name) => load('./store/' + name) };
}
const takenAt = '2025-01-01T12:00:00.000Z';
const entry = {
  takenAt,
  medication: 'Other',
  brand: 'Other',
  form: 'Weekly shot',
  doseMg: 1,
  site: 'Other',
};

test('legacy dose keeps its unknown identity through migration and edit', async (t) => {
  const { sql, store } = journal();
  t.after(() => sql.close());
  sql.exec(
    'CREATE TABLE doses(id INTEGER PRIMARY KEY AUTOINCREMENT,doseMg REAL NOT NULL,takenAt TEXT NOT NULL); PRAGMA user_version=1',
  );
  sql.prepare('INSERT INTO doses VALUES(1,1,?)').run(takenAt);
  const { loadDoses, updateDose } = store('doses');
  const [row] = await loadDoses();
  assert.equal(sql.prepare('PRAGMA user_version').get().user_version, 7);
  for (const field of ['medication', 'brand', 'form', 'site']) assert.equal(row[field], null);
  await updateDose(1, { ...row, doseMg: 2 });
  assert.equal((await loadDoses())[0].doseMg, 2);
});

test('future schema rejected without downgrade', async (t) => {
  const { sql, store } = journal();
  t.after(() => sql.close());
  sql.exec('PRAGMA user_version=99');
  await assert.rejects(store('db').getDb(), /Unsupported/);
  assert.equal(sql.prepare('PRAGMA user_version').get().user_version, 99);
});

test('two quick logs based on one snapshot cannot both succeed', async (t) => {
  const { sql, store } = journal();
  t.after(() => sql.close());
  const { logDose, loadDoses } = store('doses');
  for (const id of [null, 1]) {
    const results = await Promise.allSettled([logDose(entry, id), logDose(entry, id)]);
    assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
    assert.match(results.find((r) => r.status === 'rejected').reason.message, /history changed/);
  }
  await logDose({ ...entry, takenAt: '2024-01-01T00:00:00.000Z' });
  assert.deepEqual(
    (await loadDoses()).map((d) => d.id),
    [2, 1, 3],
  );
});

test('export all record types, clean up on share failure, roll back interrupted reset', async (t) => {
  const { sql, store, files, shared } = journal();
  t.after(() => sql.close());
  const data = store('data');
  await store('profile').saveProfile({
    ...entry,
    startWeightLb: 150,
    goal: 'Maintain weight',
    scheduleDay: 'Monday',
  });
  await store('doses').logDose(entry);
  await store('weights').logWeight(149, takenAt);
  await store('checkins').saveCheckIn({
    day: '2025-01-01',
    recordedAt: takenAt,
    appetite: 3,
    energy: null,
    symptoms: [],
    notes: '=example',
    waterMl: 1250,
    proteinG: 85,
    waistCm: 92.5,
  });
  await store('organization').saveInventory({ name: 'Sample', unit: 'Pens', quantity: 2 });
  await store('organization').saveHiddenSections(['weight']);
  await data.exportHistory();
  assert.equal(files.size, 0);
  const lines = shared[0].trim().split('\r\n');
  assert.equal(lines.length, 6);
  for (const line of lines) assert.equal(line.split(',').length, 29);
  assert.match(shared[0], /"1250","85","92[.]5"/);
  assert.ok(shared[0].includes("'=example"));
  Object.freeze(shared);
  await assert.rejects(data.exportHistory(), TypeError);
  assert.equal(files.size, 0);
  sql.exec(
    "CREATE TRIGGER stop BEFORE DELETE ON profile BEGIN SELECT RAISE(ABORT,'interrupted'); END",
  );
  await assert.rejects(data.deleteLocalData(), /interrupted/);
  const counts = () =>
    ['profile', 'doses', 'weights', 'checkins', 'inventory', 'dashboard_preferences'].map(
      (table) => sql.prepare('SELECT count(*) AS n FROM ' + table).get().n,
    );
  assert.deepEqual(counts(), [1, 1, 1, 1, 1, 1]);
  sql.exec('DROP TRIGGER stop');
  await data.deleteLocalData();
  assert.deepEqual(counts(), [0, 0, 0, 0, 0, 0]);
});

test('duplicate weigh-ins are rejected atomically and typos cannot be saved', async () => {
  const { store } = journal();
  const w = store('weights');
  const at = '2025-01-01T12:00:00.000Z';
  const results = await Promise.allSettled([w.logWeight(200, at), w.logWeight(200, at)]);
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
  await assert.rejects(w.logWeight(200, '2025-01-01T12:00:35.000Z'), /Duplicate/);
  await assert.rejects(w.logWeight(233233, at), /Invalid/);
  await assert.rejects(w.updateWeight(1, 233233, at), /Invalid/);
  await w.logWeight(200, '2025-01-01T12:02:00.000Z');
  assert.equal((await w.loadWeights()).length, 2);
});

test('version 4 check-ins retain notes and distinguish zero from unrecorded totals', async () => {
  const { sql, store } = journal();
  sql.exec(`CREATE TABLE checkins(day TEXT PRIMARY KEY,recordedAt TEXT,appetite INTEGER,energy INTEGER,symptoms TEXT,notes TEXT);
 INSERT INTO checkins VALUES ('2025-01-01','2025-01-01T18:00:00.000Z',null,3,'[]','old'); PRAGMA user_version=4;`);
  const checks = store('checkins');
  const [old] = await checks.loadCheckIns();
  assert.equal(old.notes, 'old');
  assert.equal(old.waterMl, null);
  await checks.saveCheckIn({ ...old, waterMl: 0, waistCm: 90.5, proteinG: 55 });
  const [updated] = await checks.loadCheckIns();
  assert.equal(updated.waterMl, 0);
  assert.equal(updated.waistCm, 90.5);
  await assert.rejects(checks.saveCheckIn({ ...old, proteinG: -1 }));
  await checks.deleteCheckIn(old.day);
  assert.deepEqual(await checks.loadCheckIns(), []);
});

test('nutrition-only days survive edits, and scores and hours are bounded', async () => {
  const { store } = journal(),
    c = store('checkins');
  const entry = {
    day: '2025-01-01',
    recordedAt: takenAt,
    appetite: null,
    energy: null,
    notes: '',
    symptoms: [],
    fiberG: 0,
  };
  await c.saveCheckIn(entry);
  const [first] = await c.loadCheckIns();
  assert.equal(first.fiberG, 0);
  assert.equal(first.calories, null);
  await c.saveCheckIn({ ...first, calories: 1200, sleepHours: 7.5, mood: 4 });
  for (const invalid of [
    { sleepHours: 25 },
    { mood: 0 },
    { mood: 1.2 },
    { fiberG: -1 },
    { calories: Infinity },
  ])
    await assert.rejects(c.saveCheckIn({ ...entry, ...invalid }));
  const [last] = await c.loadCheckIns();
  assert.equal(last.mood, 4);
  assert.equal(last.sleepHours, 7.5);
  assert.equal(last.calories, 1200);
});

test('restore checks data, rolls back on failure and never overwrites an occupied journal', async () => {
  const source = journal(),
    target = journal();
  await source
    .store('profile')
    .saveProfile({ ...entry, startWeightLb: 152, goal: 'Maintain weight', scheduleDay: 'Monday' });
  await source.store('doses').logDose(entry);
  await source.store('weights').logWeight(135, takenAt);
  await source
    .store('checkins')
    .saveCheckIn({
      day: '2025-01-01',
      recordedAt: takenAt,
      notes: 'test',
      energy: null,
      appetite: null,
      symptoms: [],
      waterMl: 420,
      fiberG: 8,
    });
  await source.store('organization').saveInventory({ name: 'test', unit: 'Pens', quantity: 1 });
  await source.store('organization').saveHiddenSections(['weight']);
  const snapshot = await source.store('backup').snapshot(),
    text = JSON.stringify(snapshot);
  const b = target.store('backup');
  await b.snapshot();
  await assert.rejects(b.restore(text.replace('"fiberG":8', '"fiberG":-8')));
  target.sql.exec(
    "CREATE TRIGGER stop BEFORE INSERT ON checkins BEGIN SELECT RAISE(ABORT,'interrupt'); END",
  );
  await assert.rejects(b.restore(text), /interrupt/);
  assert.equal((await b.snapshot()).profile, null);
  assert.equal((await b.snapshot()).doses.length, 0);
  target.sql.exec('DROP TRIGGER stop');
  await b.restore(text);
  assert.deepEqual(await b.snapshot(), snapshot);
  await assert.rejects(b.restore(text), /already contains/);
  source.sql.close();
  target.sql.close();
});

test('meal feedback survives backup and export, protects occupied journals and clears on reset',async()=>{
  const {store,sql,shared}=journal();
  await store('profile').saveProfile({...entry,startWeightLb:152,goal:'Maintain weight',scheduleDay:'Monday'});
  const n=store('nourish'), b=store('backup');
  const food=await n.loadFood();
  food.ready=true;
  food.logs.push({day:'2025-01-01',name:'Cod & rice',rating:'Good fit',energy:'Same'});
  await n.saveFood(food);
  const backup=await b.snapshot();
  await assert.rejects(b.restore(JSON.stringify(backup)),/already contains/);
  await store('data').exportHistory();
  assert.match(shared[0],/Cod & rice/);
  await store('data').deleteLocalData();
  assert.equal((await n.loadFood()).logs.length,0);
  await b.restore(JSON.stringify(backup));
  assert.deepEqual(await n.loadFood(),food);
  const old={...backup,format:'journal-1'};delete old.food;
  assert.equal(b.parseBackup(JSON.stringify(old)).food.ready,false);
  sql.close();
});

test('incompatible brands cannot overwrite plans or dose history', async t => {
  const { store, sql } = journal();
  t.after(() => sql.close());
  const plans = store('profile');
  const doses = store('doses');
  const plan = { ...entry, medication: 'Semaglutide', brand: 'Wegovy',
    startWeightLb: 150, goal: 'Maintain weight', scheduleDay: 'Monday' };
  await plans.saveProfile(plan);
  await doses.logDose(plan);
  const [original] = await doses.loadDoses();
  for (const [medication, brand] of [['Tirzepatide','Wegovy'], ['Tirzepatide','Ozempic'],
    ['Semaglutide','Mounjaro'], ['Semaglutide','Zepbound'], ['Other','Wegovy']]) {
    const bad = { ...plan, medication, brand };
    await assert.rejects(plans.saveProfile(bad), /do not match/);
    await assert.rejects(doses.logDose(bad), /do not match/);
    await assert.rejects(doses.updateDose(original.id, bad), /do not match/);
  }
  assert.deepEqual(await doses.loadDoses(), [original]);
  assert.equal((await plans.loadProfile()).medication, 'Semaglutide');
  await plans.saveProfile({ ...plan, medication: 'Tirzepatide', brand: 'Zepbound' });
  assert.deepEqual(await doses.loadDoses(), [original]);
});

test('editing a weigh-in keeps its original time and row', async t => {
  const { store, sql } = journal();
  t.after(() => sql.close());
  const weights = store('weights');
  await weights.logWeight(154, takenAt);
  const [row] = await weights.loadWeights();
  await weights.updateWeight(row.id, 154.5, row.loggedAt);
  assert.deepEqual((await weights.loadWeights()).map(w => ({ ...w })), [{ ...row, weightLb: 154.5 }]);
});
