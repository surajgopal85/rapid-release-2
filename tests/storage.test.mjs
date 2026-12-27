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
  assert.equal(sql.prepare('PRAGMA user_version').get().user_version, 4);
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
  });
  await store('organization').saveInventory({ name: 'Sample', unit: 'Pens', quantity: 2 });
  await store('organization').saveHiddenSections(['weight']);
  await data.exportHistory();
  assert.equal(files.size, 0);
  const lines = shared[0].trim().split('\r\n');
  assert.equal(lines.length, 6);
  for (const line of lines) assert.equal(line.split(',').length, 19);
  assert.ok(shared[0].includes("'=example"));
  Object.freeze(shared);
  await assert.rejects(data.exportHistory(), TypeError);
  assert.equal(files.size, 0);
  sql.exec("CREATE TRIGGER stop BEFORE DELETE ON profile BEGIN SELECT RAISE(ABORT,'interrupted'); END");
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
