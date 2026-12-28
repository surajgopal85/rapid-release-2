import { getDb } from './db';
import { assertRecordedTime } from '../lib/records';

export const SYMPTOMS = [
  'Nausea',
  'Constipation',
  'Diarrhea',
  'Headache',
  'Fatigue',
  'Reflux',
  'Bloating',
  'Other',
] as const;
export type CheckIn = {
  day: string;
  recordedAt: string;
  appetite: number | null;
  energy: number | null;
  symptoms: string[];
  notes: string;
  waterMl?: number | null;
  proteinG?: number | null;
  fiberG?: number | null;
  calories?: number | null;
  sleepHours?: number | null;
  mood?: number | null;
  waistCm?: number | null;
};
type Row = Omit<CheckIn, 'symptoms'> & { symptoms: string };

export function localDay(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
}
export function validateCheckIn(entry: CheckIn) {
  assertRecordedTime(entry.recordedAt);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.day)) throw new Error('Invalid date');
  for (const score of [entry.appetite, entry.energy, entry.mood ?? null]) {
    if (score !== null && (!Number.isInteger(score) || score < 1 || score > 5))
      throw new Error('Invalid check-in score');
  }
  if (entry.notes.length > 1000 || entry.symptoms.some((s) => !SYMPTOMS.some((item) => item === s)))
    throw new Error('Invalid check-in');
  const extras = [
    entry.waterMl ?? null,
    entry.proteinG ?? null,
    entry.waistCm ?? null,
    entry.fiberG ?? null,
    entry.calories ?? null,
    entry.sleepHours ?? null,
    entry.mood ?? null,
  ];
  if (
    extras.some((n) => n !== null && (!Number.isFinite(n) || n < 0)) ||
    entry.waistCm === 0 ||
    (entry.sleepHours ?? 0) > 24
  )
    throw new Error('Invalid measurement');
  if (
    extras.every((n) => n === null) &&
    entry.appetite === null &&
    entry.energy === null &&
    !entry.symptoms.length &&
    !entry.notes.trim()
  )
    throw new Error('Empty check-in');
  return extras;
}
export async function saveCheckIn(entry: CheckIn) {
  const extras = validateCheckIn(entry);
  await (
    await getDb()
  ).runAsync(
    'INSERT OR REPLACE INTO checkins (day,recordedAt,appetite,energy,symptoms,notes,waterMl,proteinG,waistCm,fiberG,calories,sleepHours,mood) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',
    [
      entry.day,
      entry.recordedAt,
      entry.appetite,
      entry.energy,
      JSON.stringify([...new Set(entry.symptoms)]),
      entry.notes.trim(),
      ...extras,
    ],
  );
}
export async function loadCheckIns(): Promise<CheckIn[]> {
  const rows = await (await getDb()).getAllAsync<Row>('SELECT * FROM checkins ORDER BY day DESC');
  return rows.map((row) => ({ ...row, symptoms: JSON.parse(row.symptoms) as string[] }));
}
export async function deleteCheckIn(day: string) {
  const result = await (await getDb()).runAsync('DELETE FROM checkins WHERE day=?', [day]);
  if (result.changes !== 1) throw new Error('Check-in not found');
}
