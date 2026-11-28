import { getDb } from './db';
import { assertRecordedTime } from '../lib/records';

export const SYMPTOMS = ['Nausea','Constipation','Diarrhea','Headache','Fatigue','Reflux','Bloating','Other'] as const;
export type CheckIn = { day: string; recordedAt: string; appetite: number | null; energy: number | null; symptoms: string[]; notes: string };
type Row = Omit<CheckIn,'symptoms'> & { symptoms: string };

export function localDay(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2,'0');
  return date.getFullYear() + '-' + pad(date.getMonth()+1) + '-' + pad(date.getDate());
}
export async function saveCheckIn(entry: CheckIn) {
  assertRecordedTime(entry.recordedAt);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.day)) throw new Error('Invalid date');
  for (const score of [entry.appetite,entry.energy]) {
    if (score !== null && (!Number.isInteger(score) || score < 1 || score > 5)) throw new Error('Invalid check-in score');
  }
  if (entry.notes.length > 1000 || entry.symptoms.some(s => !SYMPTOMS.some(item => item === s))) throw new Error('Invalid check-in');
  if (entry.appetite === null && entry.energy === null && !entry.symptoms.length && !entry.notes.trim()) throw new Error('Empty check-in');
  await (await getDb()).runAsync(
    'INSERT OR REPLACE INTO checkins (day,recordedAt,appetite,energy,symptoms,notes) VALUES (?,?,?,?,?,?)',
    [entry.day,entry.recordedAt,entry.appetite,entry.energy,JSON.stringify([...new Set(entry.symptoms)]),entry.notes.trim()]);
}
export async function loadCheckIns(): Promise<CheckIn[]> {
  const rows = await (await getDb()).getAllAsync<Row>('SELECT * FROM checkins ORDER BY day DESC');
  return rows.map(row => ({...row,symptoms:JSON.parse(row.symptoms) as string[]}));
}
export async function deleteCheckIn(day: string) {
  const result = await (await getDb()).runAsync('DELETE FROM checkins WHERE day=?',[day]);
  if (result.changes !== 1) throw new Error('Check-in not found');
}
