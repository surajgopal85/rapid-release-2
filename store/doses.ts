import * as SQLite from 'expo-sqlite';
import { isPositiveFinite } from '../lib/validation';

export type Dose = {
  id: number;
  doseMg: number;
  takenAt: string; // ISO timestamp
};

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDb() {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('glp1.db');
      await db.execAsync(`
    CREATE TABLE IF NOT EXISTS doses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      doseMg REAL NOT NULL,
      takenAt TEXT NOT NULL
    );
  `);
      return db;
    })().catch((error) => {
      dbPromise = null;
      throw error;
    });
  }
  return dbPromise;
}
export async function logDose(doseMg: number) {
  if (!isPositiveFinite(doseMg)) throw new Error('Invalid record value');
  const d = await getDb();
  await d.runAsync('INSERT INTO doses (doseMg, takenAt) VALUES (?, ?)', [
    doseMg,
    new Date().toISOString(),
  ]);
}

export async function loadDoses(): Promise<Dose[]> {
  const d = await getDb();
  return d.getAllAsync<Dose>('SELECT * FROM doses ORDER BY takenAt DESC');
}
