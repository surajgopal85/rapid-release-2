import { getDb } from './db';
import { isPositiveFinite } from '../lib/validation';
import { assertBrand, assertIdentity, assertRecordedTime, type MedicationIdentity } from '../lib/records';

import { validSite } from '../lib/injectionSites';
export type Dose = MedicationIdentity & { id: number; doseMg: number; takenAt: string; site: string | null };
export type DoseInput = Omit<Dose, 'id' | 'site'> & {site?: string | null};

export function validateDose(input: DoseInput) {
  if (!isPositiveFinite(input.doseMg)) throw new Error('Invalid dose record');
  assertRecordedTime(input.takenAt);
  assertIdentity(input);
  if (!validSite(input.site,input.form)) throw new Error('Invalid recorded site');
}
export async function logDose(input: DoseInput, expectedLatestId?: number | null) {
  validateDose(input);
  assertBrand(input);
  if (!input.medication || !input.form || !input.brand) throw new Error('Medication identity required');
  const db = await getDb();
  // Quick logging must still be based on the history the user saw.
  // Manual history entry intentionally permits backdated records.
  const guard = expectedLatestId === undefined ? '' :
    ' WHERE (SELECT id FROM doses ORDER BY takenAt DESC,id DESC LIMIT 1) IS ?';
  const result = await db.runAsync(
    'INSERT INTO doses (doseMg,takenAt,medication,form,brand,site) SELECT ?,?,?,?,?,?' + guard,
    [input.doseMg,input.takenAt,input.medication,input.form,input.brand,input.site??null,
     ...(expectedLatestId === undefined ? [] : [expectedLatestId])]);
  if (result.changes !== 1) throw new Error('Dose history changed');
  return result.lastInsertRowId;
}
export async function updateDose(id: number, input: DoseInput) {
  validateDose(input);
  assertBrand(input);
  const db = await getDb();
  const result = await db.runAsync(
    'UPDATE doses SET doseMg=?,takenAt=?,medication=?,form=?,brand=?,site=? WHERE id=?',
    [input.doseMg,input.takenAt,input.medication,input.form,input.brand,input.site??null,id]);
  if (result.changes !== 1) throw new Error('Dose not found');
}
export async function deleteDose(id: number) {
  const db = await getDb();
  const result = await db.runAsync('DELETE FROM doses WHERE id=?', [id]);
  if (result.changes !== 1) throw new Error('Dose not found');
}
export async function loadDoses(): Promise<Dose[]> {
  return (await getDb()).getAllAsync<Dose>('SELECT * FROM doses ORDER BY takenAt DESC,id DESC');
}
