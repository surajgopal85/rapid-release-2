import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { getDb } from './db';
import { loadProfile, validateProfile } from './profile';
import { loadCheckIns, validateCheckIn } from './checkins';
import { loadWeights } from './weights';
import { loadDoses, validateDose } from './doses';
import { loadInventory, loadHiddenSections } from './organization';
import { INVENTORY_UNITS, normalizeHidden } from '../lib/organization';
import { validWeight } from '../lib/validation';
import { assertRecordedTime } from '../lib/records';

import {loadFood} from './nourish';
import {fresh,validateFood} from '../lib/nourish';
export async function snapshot() {
  return {
    format: 'journal-2',
    food: await loadFood(),
    profile: await loadProfile(),
    doses: await loadDoses(),
    weights: await loadWeights(),
    checkins: await loadCheckIns(),
    inventory: await loadInventory(),
    hidden: await loadHiddenSections(),
  };
}
type Backup = Awaited<ReturnType<typeof snapshot>>;
const file = () => new File(Paths.cache, 'private-journal.json');
export async function removeBackup() {
  const f = file();
  if (f.exists) await f.delete();
}
export async function shareBackup() {
  const content = JSON.stringify(await snapshot());
  if (!(await Sharing.isAvailableAsync())) throw Error('Unavailable');
  await removeBackup();
  const f = file();
  try {
    f.create();
    await f.write(content);
    if (f.size > 10000000) throw Error('Too large');
    await Sharing.shareAsync(f.uri, { mimeType: 'application/json', UTI: 'public.json' });
  } finally {
    await removeBackup();
  }
}
export function parseBackup(text: string): Backup {
  const b = JSON.parse(text) as Backup;
  if (
    !['journal-1','journal-2'].includes(b.format) ||
    !b.profile ||
    ![b.doses, b.weights, b.checkins, b.inventory, b.hidden].every(Array.isArray)
  )
    throw Error('Invalid backup');
  if (b.format==='journal-1') b.food=fresh();
  validateFood(b.food);
  validateProfile(b.profile);
  for (const d of b.doses) validateDose(d);
  for (const w of b.weights) {
    assertRecordedTime(w.loggedAt);
    if (!validWeight(w.weightLb)) throw Error('Invalid weight');
  }
  for (const c of b.checkins) {
    if (
      typeof c.notes !== 'string' ||
      !Array.isArray(c.symptoms) ||
      typeof c.day !== 'string' ||
      !Number.isFinite(Date.parse(c.day)) ||
      new Date(c.day).toISOString().slice(0, 10) !== c.day
    )
      throw Error('Invalid day');
    validateCheckIn(c);
  }
  for (const i of b.inventory) {
    assertRecordedTime(i.updatedAt);
    if (
      typeof i.name !== 'string' ||
      !i.name.trim() ||
      i.name.length > 80 ||
      !Number.isSafeInteger(i.quantity) ||
      i.quantity < 0 ||
      i.quantity > 100000 ||
      !INVENTORY_UNITS.includes(i.unit)
    )
      throw Error('Invalid supply');
  }
  if (normalizeHidden(b.hidden).length !== b.hidden.length) throw Error('Invalid preferences');
  return b;
}
export async function restore(text: string) {
  const b = parseBackup(text),
    p = b.profile!;
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (tx) => {
    const row = await tx.getFirstAsync<{ occupied: number }>(
      'SELECT EXISTS(SELECT 1 FROM doses UNION ALL SELECT 1 FROM weights UNION ALL SELECT 1 FROM checkins UNION ALL SELECT 1 FROM inventory) AS occupied',
    );
    if (row?.occupied !== 0) throw Error('Journal already contains records');
    await tx.runAsync(
      'INSERT OR REPLACE INTO profile(id,medication,form,brand,doseMg,scheduleDay,startWeightLb,goal) VALUES(1,?,?,?,?,?,?,?)',
      [p.medication, p.form, p.brand, p.doseMg, p.scheduleDay, p.startWeightLb, p.goal],
    );
    const existing=await tx.getFirstAsync<{data:string}>('SELECT data FROM nourish WHERE id=1');
    if(existing && validateFood(JSON.parse(existing.data)).logs.length) throw Error('Journal already contains meals');
    await tx.runAsync('INSERT OR REPLACE INTO nourish(id,data) VALUES(1,?)',[JSON.stringify(b.food)]);
    for (const d of b.doses.slice().reverse())
      await tx.runAsync(
        'INSERT INTO doses(doseMg,takenAt,medication,form,brand,site) VALUES(?,?,?,?,?,?)',
        [d.doseMg, d.takenAt, d.medication, d.form, d.brand, d.site ?? null],
      );
    for (const w of b.weights.slice().reverse())
      await tx.runAsync('INSERT INTO weights(weightLb,loggedAt) VALUES(?,?)', [
        w.weightLb,
        w.loggedAt,
      ]);
    for (const c of b.checkins)
      await tx.runAsync(
        'INSERT INTO checkins(day,recordedAt,appetite,energy,symptoms,notes,waterMl,proteinG,waistCm,fiberG,calories,sleepHours,mood) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)',
        [
          c.day,
          c.recordedAt,
          c.appetite,
          c.energy,
          JSON.stringify(c.symptoms),
          c.notes,
          ...validateCheckIn(c),
        ],
      );
    for (const i of b.inventory)
      await tx.runAsync('INSERT INTO inventory(name,quantity,unit,updatedAt) VALUES(?,?,?,?)', [
        i.name,
        i.quantity,
        i.unit,
        i.updatedAt,
      ]);
    await tx.runAsync('INSERT OR REPLACE INTO dashboard_preferences(id,hidden) VALUES(1,?)', [
      JSON.stringify(b.hidden),
    ]);
  });
}
