import * as SQLite from 'expo-sqlite';

let opening: Promise<SQLite.SQLiteDatabase> | null = null;
export async function getDb() {
  if (!opening) {
    opening = (async () => {
      const db = await SQLite.openDatabaseAsync(typeof __DEV__ !== 'undefined' && __DEV__ ? 'glp1-development.db' : 'glp1.db');
      try {
        await db.execAsync('PRAGMA secure_delete = ON');
        // Only initialization runs here; no other store can use the handle yet.
        await db.withTransactionAsync(async () => {
          const version = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
          if ((version?.user_version ?? 0) > 7) throw new Error('Unsupported database version');
          await db.execAsync(`
            CREATE TABLE IF NOT EXISTS profile (
              id INTEGER PRIMARY KEY CHECK (id = 1), medication TEXT, form TEXT, brand TEXT,
              doseMg REAL, scheduleDay TEXT, startWeightLb REAL, goal TEXT
            );
            CREATE TABLE IF NOT EXISTS doses (
              id INTEGER PRIMARY KEY AUTOINCREMENT, doseMg REAL NOT NULL, takenAt TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS weights (
              id INTEGER PRIMARY KEY AUTOINCREMENT, weightLb REAL NOT NULL, loggedAt TEXT NOT NULL
            );
          `);
          const columns = await db.getAllAsync<{ name: string }>('PRAGMA table_info(doses)');
          for (const name of ['medication', 'form', 'brand', 'site']) {
            if (!columns.some(c => c.name === name)) {
              // The names are fixed constants, never user input. Legacy rows remain NULL.
              await db.execAsync('ALTER TABLE doses ADD COLUMN ' + name + ' TEXT');
            }
          }
          await db.execAsync(`
            CREATE TABLE IF NOT EXISTS checkins (
              day TEXT PRIMARY KEY NOT NULL,
              recordedAt TEXT NOT NULL,
              appetite INTEGER,
              energy INTEGER,
              symptoms TEXT NOT NULL DEFAULT '[]',
              notes TEXT NOT NULL DEFAULT ''
            );
          `);
          await db.execAsync(`
            CREATE TABLE IF NOT EXISTS inventory (
              id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL,
              quantity INTEGER NOT NULL CHECK(quantity >= 0), unit TEXT NOT NULL,
              updatedAt TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS dashboard_preferences (
              id INTEGER PRIMARY KEY CHECK(id=1), hidden TEXT NOT NULL
            );
          `);
          const fields=await db.getAllAsync<{name:string}>('PRAGMA table_info(checkins)');
          for(const field of ['waterMl','proteinG','waistCm','fiberG','calories','sleepHours','mood']){
            if(!fields.some(c=>c.name===field)) await db.execAsync('ALTER TABLE checkins ADD COLUMN '+field+' REAL');
          }
          await db.execAsync('CREATE TABLE IF NOT EXISTS nourish(id INTEGER PRIMARY KEY CHECK(id=1),data TEXT NOT NULL); PRAGMA user_version = 7');
        });
        return db;
      } catch (error) {
        await db.closeAsync();
        throw error;
      }
    })().catch(error => {
      opening = null;
      throw error;
    });
  }
  return opening;
}
