import * as SQLite from 'expo-sqlite';

export type WeightEntry = {
  id: number;
  weightLb: number;
  loggedAt: string; // ISO timestamp
};

let db: SQLite.SQLiteDatabase | null = null;

async function getDb() {
  if (db) return db;
  db = await SQLite.openDatabaseAsync('glp1.db');
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS weights (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      weightLb REAL NOT NULL,
      loggedAt TEXT NOT NULL
    );
  `);
  return db;
}

export async function logWeight(weightLb: number) {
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
