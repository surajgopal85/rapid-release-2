import { getDb } from './db';
import { isPositiveFinite } from '../lib/validation';
import { assertIdentity, assertRecordedTime, type MedicationIdentity } from '../lib/records';

export type Dose = MedicationIdentity & { id: number; doseMg: number; takenAt: string };
export type DoseInput = Omit<Dose, 'id'>;

function validate(input: DoseInput) {
  if (!isPositiveFinite(input.doseMg)) throw new Error('Invalid dose record');
  assertRecordedTime(input.takenAt);
  assertIdentity(input);
}
export async function logDose(input: DoseInput) {
  validate(input);
  if (!input.medication || !input.form || !input.brand) throw new Error('Medication identity required');
  const db = await getDb();
  const result = await db.runAsync(
    'INSERT INTO doses (doseMg,takenAt,medication,form,brand) VALUES (?,?,?,?,?)',
    [input.doseMg,input.takenAt,input.medication,input.form,input.brand]);
  return result.lastInsertRowId;
}
export async function updateDose(id: number, input: DoseInput) {
  validate(input);
  const db = await getDb();
  const result = await db.runAsync(
    'UPDATE doses SET doseMg=?,takenAt=?,medication=?,form=?,brand=? WHERE id=?',
    [input.doseMg,input.takenAt,input.medication,input.form,input.brand,id]);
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
