import { getDb } from './db';
import { assertBrand, assertIdentity, DAYS, GOALS } from '../lib/records';
import { isPositiveFinite, validWeight } from '../lib/validation';

export type Profile = {
  medication: string;
  form: string;        // 'Weekly shot' | 'Daily pill' | 'Compounded vial'
  brand: string;
  doseMg: number;
  scheduleDay: string; // 'Monday'...'Sunday', or 'Daily'
  startWeightLb: number;
  goal: string;
};

export const initDb = getDb;
export function validateProfile(p:Profile) {
  if (!isPositiveFinite(p.doseMg) || !validWeight(p.startWeightLb)) throw new Error('Invalid record value');
  assertIdentity(p);
  if (!p.medication || !p.form || !p.brand || !GOALS.includes(p.goal) ||
      (p.form === 'Daily pill' ? p.scheduleDay !== 'Daily' : !DAYS.includes(p.scheduleDay))) throw new Error('Invalid plan');
}
export async function saveProfile(p: Profile) {
  validateProfile(p);
  assertBrand(p);
  const d = await initDb();
  await d.runAsync(
    `INSERT OR REPLACE INTO profile
       (id, medication, form, brand, doseMg, scheduleDay, startWeightLb, goal)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?)`,
    [p.medication, p.form, p.brand, p.doseMg, p.scheduleDay, p.startWeightLb, p.goal]
  );
}

export async function loadProfile(): Promise<Profile | null> {
  const d = await initDb();
  const row = await d.getFirstAsync<Profile>('SELECT * FROM profile WHERE id = 1');
  return row ?? null;
}