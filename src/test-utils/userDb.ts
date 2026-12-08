import { DatabaseSync } from 'node:sqlite';

import { migrate } from '@/db/migrations';
import { oneAtATime, type UserDb } from '@/db/userDb';

export type TestUserDb = UserDb & { close(): void };

/** The app's user-data interface on Node's SQLite, in memory, with no tables (for migration tests). */
export function emptyMemoryUserDb(): TestUserDb {
  const db = new DatabaseSync(':memory:');
  const userDb: TestUserDb = {
    exec: async (sql) => {
      db.exec(sql);
    },
    run: async (sql, params) => {
      db.prepare(sql).run(...params);
    },
    all: async <T>(sql: string, params: Parameters<UserDb['all']>[1]) =>
      db.prepare(sql).all(...params) as T[],
    first: async <T>(sql: string, params: Parameters<UserDb['first']>[1]) =>
      (db.prepare(sql).get(...params) as T | undefined) ?? null,
    // The app's queue around a transaction that interleaves the way expo-sqlite's does.
    transaction: oneAtATime(async (task) => {
      db.exec('BEGIN');
      try {
        await task();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    }),
    close: () => db.close(),
  };
  return userDb;
}

/** A fresh user database in memory with every migration applied, as the app opens it. */
export async function memoryUserDb(): Promise<TestUserDb> {
  const db = emptyMemoryUserDb();
  await migrate(db);
  return db;
}
