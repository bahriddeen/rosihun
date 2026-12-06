import type { UserDb } from './userDb';

/**
 * The user database's history, one SQL script per version (index 0 = version 1). Never change a
 * script that has shipped: add a new one. `PRAGMA user_version` records how far a database has come.
 * Every new version needs sample rows in src/db/__tests__/migrations.test.ts.
 */
export const MIGRATIONS: readonly string[] = [
  // Version 1 (Phase 3): where the reader is in each chapter, bookmarks, highlights with notes.
  `
  CREATE TABLE chapter_progress (
    chapter_id TEXT PRIMARY KEY,
    book_id TEXT NOT NULL,
    paragraph_id TEXT,                              -- first paragraph on screen
    paragraph_offset REAL NOT NULL DEFAULT 0,       -- 0–1 inside that paragraph
    progress REAL NOT NULL DEFAULT 0,               -- 0–1 of the chapter
    max_progress REAL NOT NULL DEFAULT 0,           -- the furthest point reached
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX chapter_progress_by_book ON chapter_progress (book_id, updated_at);

  CREATE TABLE bookmarks (
    id TEXT PRIMARY KEY,
    book_id TEXT NOT NULL,
    chapter_id TEXT NOT NULL,
    paragraph_id TEXT NOT NULL UNIQUE,
    excerpt TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX bookmarks_by_book ON bookmarks (book_id, created_at);

  CREATE TABLE highlights (
    id TEXT PRIMARY KEY,
    book_id TEXT NOT NULL,
    chapter_id TEXT NOT NULL,
    start_paragraph_id TEXT NOT NULL,
    start_offset INTEGER NOT NULL,
    end_paragraph_id TEXT NOT NULL,
    end_offset INTEGER NOT NULL,
    quote TEXT NOT NULL,
    prefix TEXT NOT NULL,
    suffix TEXT NOT NULL,
    color INTEGER NOT NULL CHECK (color BETWEEN 0 AND 3),  -- yellow, green, blue, rose
    note TEXT,                                             -- null = highlight only
    orphaned INTEGER NOT NULL DEFAULT 0,                   -- 1 = text not found after a content update
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX highlights_by_chapter ON highlights (chapter_id);
  CREATE INDEX highlights_by_start ON highlights (start_paragraph_id);
  CREATE INDEX highlights_by_book ON highlights (book_id, created_at);
  `,
];

/** The database was written by a newer version of the app (e.g. restored from a newer backup). */
export class UserDbTooNewError extends Error {
  constructor(
    readonly found: number,
    readonly known: number,
  ) {
    super(`user.db is at version ${found}; this app knows versions up to ${known}`);
    this.name = 'UserDbTooNewError';
  }
}

/**
 * Brings the database up to the last version, one migration per transaction, so a failure leaves it
 * at the last version that worked. A database from a newer app is refused and left untouched.
 */
export async function migrate(
  db: UserDb,
  migrations: readonly string[] = MIGRATIONS,
): Promise<{ from: number; to: number }> {
  const row = await db.first<{ user_version: number }>('PRAGMA user_version', []);
  const from = row?.user_version ?? 0;
  if (from > migrations.length) throw new UserDbTooNewError(from, migrations.length);
  for (let version = from; version < migrations.length; version++) {
    const script = migrations[version] ?? '';
    await db.transaction(async () => {
      await db.exec(script);
      await db.exec(`PRAGMA user_version = ${version + 1}`);
    });
  }
  return { from, to: migrations.length };
}
