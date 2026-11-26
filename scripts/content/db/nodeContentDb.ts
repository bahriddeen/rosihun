import { DatabaseSync } from 'node:sqlite';

import type { BindValue, ContentDb } from '../../../src/content/queries';

/** Runs the app's queries on Node's built-in SQLite in tests, through the same small interface the app uses. */
export function openNodeContentDb(file: string): ContentDb & { close(): void } {
  const db = new DatabaseSync(file, { readOnly: true });
  return {
    getAllAsync: <T>(sql: string, params: BindValue[] = []) => Promise.resolve(db.prepare(sql).all(...params) as T[]),
    getFirstAsync: <T>(sql: string, params: BindValue[] = []) =>
      Promise.resolve((db.prepare(sql).get(...params) as T | undefined) ?? null),
    close: () => db.close(),
  };
}
