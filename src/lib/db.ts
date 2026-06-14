import * as SQLite from 'expo-sqlite';

// Singleton do banco SQLite local (apenas em plataformas nativas).
// A web usa um fallback em localStorage (ver liderados-local.ts).

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('apoiadores.db');
      await db.execAsync(
        `PRAGMA journal_mode = WAL;
         CREATE TABLE IF NOT EXISTS liderados (
           local_id INTEGER PRIMARY KEY AUTOINCREMENT,
           data TEXT NOT NULL
         );
         CREATE TABLE IF NOT EXISTS atividades (
           local_id INTEGER PRIMARY KEY AUTOINCREMENT,
           data TEXT NOT NULL
         );`
      );
      return db;
    })();
  }
  return dbPromise;
}
