import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

const SCHEMA_VERSION = 1;

async function migrate(db: SQLiteDatabase) {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  if ((row?.user_version ?? 0) >= SCHEMA_VERSION) return;

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS poke_balls (
      name TEXT PRIMARY KEY NOT NULL,
      url TEXT NOT NULL
    );
    PRAGMA user_version = ${SCHEMA_VERSION};
  `);
}

export type DatabaseProvider = () => Promise<SQLiteDatabase>;

/** 最初に使うときに一度だけ開いてマイグレーションする */
export function createDatabaseProvider(name = 'pokemon.db'): DatabaseProvider {
  let database: Promise<SQLiteDatabase> | null = null;

  const open = async () => {
    const db = await openDatabaseAsync(name);
    await migrate(db);
    return db;
  };

  return () => {
    database ??= open().catch((error) => {
      database = null; // 次の呼び出しでやり直せるようにする
      throw error;
    });
    return database;
  };
}
