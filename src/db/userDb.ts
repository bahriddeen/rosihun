import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import type { BindValue } from '@/content/queries';
import { reportError } from '@/lib/reportError';

import { migrate } from './migrations';

/**
 * The user's own data (reading positions, bookmarks, highlights and notes, test results and statistics)
 * in `user.db`. The app talks to it only through this small interface; tests run the same code on
 * Node's SQLite (src/test-utils/userDb.ts).
 */
export type UserDb = {
  exec(sql: string): Promise<void>;
  run(sql: string, params: BindValue[]): Promise<void>;
  all<T>(sql: string, params: BindValue[]): Promise<T[]>;
  first<T>(sql: string, params: BindValue[]): Promise<T | null>;
  /** Runs `task` as one transaction: everything it writes is kept, or nothing if it throws. */
  transaction(task: () => Promise<void>): Promise<void>;
};

export const USER_DB_NAME = 'user.db';

/**
 * Runs transactions one after another. expo-sqlite's are not exclusive: a second one started while the
 * first awaits fails at BEGIN, and its ROLLBACK undoes the first (a double tap on the bookmark button).
 */
export function oneAtATime(
  run: (task: () => Promise<void>) => Promise<void>,
): (task: () => Promise<void>) => Promise<void> {
  let last: Promise<void> = Promise.resolve();
  return (task) => {
    const next = last.then(() => run(task));
    last = next.catch(() => undefined);
    return next;
  };
}

function wrap(db: SQLiteDatabase): UserDb {
  return {
    exec: (sql) => db.execAsync(sql),
    run: async (sql, params) => {
      await db.runAsync(sql, params);
    },
    all: (sql, params) => db.getAllAsync(sql, params),
    first: (sql, params) => db.getFirstAsync(sql, params),
    transaction: oneAtATime((task) => db.withTransactionAsync(task)),
  };
}

/**
 * Opens (or creates) user.db in expo-sqlite's default folder — Android `files/SQLite/`, iOS
 * `Documents/SQLite/`, both included in the phone's backup — and brings it up to date.
 */
export async function openUserDb(): Promise<UserDb> {
  const db = await openDatabaseAsync(USER_DB_NAME);
  try {
    await db.execAsync('PRAGMA journal_mode = WAL');
    const userDb = wrap(db);
    await migrate(userDb);
    return userDb;
  } catch (error) {
    // expo-sqlite reuses an open connection to the same file: close it so Retry really reopens.
    // A failed close is reported on its own, so the real error is the one that goes on.
    await db.closeAsync().catch((closing: unknown) => reportError(closing, 'userDb.close'));
    throw error;
  }
}
