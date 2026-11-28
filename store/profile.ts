import * as SQLite from 'expo-sqlite';

export type Profile = {
  medication: string;
  form: string;        // 'Weekly shot' | 'Daily pill' | 'Compounded vial'
  brand: string;
  doseMg: number;
  scheduleDay: string; // 'Monday'...'Sunday', or 'Daily'
  startWeightLb: number;
  goal: string;
};

let db: SQLite.SQLiteDatabase | null = null;

export async function initDb() {
  if (db) return db;
  db = await SQLite.openDatabaseAsync('glp1.db');
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      medication TEXT, form TEXT, brand TEXT,
      doseMg REAL, scheduleDay TEXT,
      startWeightLb REAL, goal TEXT
    );
  `);
  return db;
}

export async function saveProfile(p: Profile) {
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