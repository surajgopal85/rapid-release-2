import { getDb } from './db';
import { validWeight } from '../lib/validation';
import { assertRecordedTime } from '../lib/records';
export type WeightEntry = { id: number; weightLb: number; loggedAt: string };

function validate(weightLb: number, loggedAt: string) {
  if (!validWeight(weightLb)) throw new Error('Invalid weight record');
  assertRecordedTime(loggedAt);
}
export async function logWeight(weightLb: number, loggedAt = new Date().toISOString()) {
  validate(weightLb,loggedAt);
  const db = await getDb();
  const result = await db.runAsync(`INSERT INTO weights (weightLb,loggedAt) SELECT ?,?
   WHERE NOT EXISTS (SELECT 1 FROM weights WHERE weightLb=? AND
     abs(julianday(loggedAt)-julianday(?))*86400 < 60)`,[weightLb,loggedAt,weightLb,loggedAt]);
  if(result.changes!==1) throw new Error('Duplicate weight');
  return result.lastInsertRowId;
}
export async function updateWeight(id: number, weightLb: number, loggedAt: string) {
  validate(weightLb,loggedAt);
  const result = await (await getDb()).runAsync('UPDATE weights SET weightLb=?,loggedAt=? WHERE id=?',[weightLb,loggedAt,id]);
  if (result.changes !== 1) throw new Error('Weight not found');
}
export async function deleteWeight(id: number) {
  const result = await (await getDb()).runAsync('DELETE FROM weights WHERE id=?',[id]);
  if (result.changes !== 1) throw new Error('Weight not found');
}
export async function loadWeights(): Promise<WeightEntry[]> {
  return (await getDb()).getAllAsync<WeightEntry>('SELECT * FROM weights ORDER BY loggedAt DESC,id DESC');
}
