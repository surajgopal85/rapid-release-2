import * as SQLite from 'expo-sqlite';
import { isPositiveFinite } from '../lib/validation';

export type WeightEntry = {
  id: number;
  weightLb: number;
  loggedAt: string; // ISO timestamp
};

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDb() {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('glp1.db');
      await db.execAsync(`
    CREATE TABLE IF NOT EXISTS weights (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      weightLb REAL NOT NULL,
      loggedAt TEXT NOT NULL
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
export async function logWeight(weightLb: number) {
  if (!isPositiveFinite(weightLb)) throw new Error('Invalid record value');
  const d = await getDb();
  await d.runAsync('INSERT INTO weights (weightLb, loggedAt) VALUES (?, ?)', [
    weightLb,
    new Date().toISOString(),
  ]);
}

export async function loadWeights(): Promise<WeightEntry[]> {
  const d = await getDb();
  return d.getAllAsync<WeightEntry>('SELECT * FROM weights ORDER BY loggedAt DESC');
}
