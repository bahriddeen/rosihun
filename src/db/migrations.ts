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
  // Version 2 (Phase 4): finished tests, what each Quduri question's answers were, the days the user
  // was active (answers and reading time), and the fiqh exercises' best scores.
  `
  CREATE TABLE attempts (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL CHECK (kind IN ('quduri', 'fiqh')),
    chapter TEXT,                                   -- fiqh chapter, null for Quduri
    mode TEXT NOT NULL CHECK (mode IN ('practice', 'exam')),
    topic_ids TEXT NOT NULL,                        -- JSON array, in the order chosen
    total INTEGER NOT NULL,
    correct INTEGER NOT NULL,
    wrong INTEGER NOT NULL,
    skipped INTEGER NOT NULL,
    percent INTEGER NOT NULL,
    time_limit_ms INTEGER,                          -- null = no time limit
    timed_out INTEGER NOT NULL DEFAULT 0,
    started_at INTEGER NOT NULL,
    finished_at INTEGER NOT NULL
  );
  CREATE INDEX attempts_by_scope ON attempts (kind, chapter, finished_at);

  CREATE TABLE question_stats (                     -- Quduri questions only (fiqh ones are generated)
    question_id TEXT PRIMARY KEY,
    topic_id TEXT NOT NULL,
    answered INTEGER NOT NULL,
    correct INTEGER NOT NULL,
    ever_correct INTEGER NOT NULL,                  -- 1 = solved
    last_correct INTEGER NOT NULL,                  -- 0 = a mistake to review
    last_answered_at INTEGER NOT NULL
  );
  CREATE INDEX question_stats_by_topic ON question_stats (topic_id);

  CREATE TABLE activity_days (
    day TEXT PRIMARY KEY,                           -- the phone's local date, YYYY-MM-DD
    answered INTEGER NOT NULL DEFAULT 0,
    correct INTEGER NOT NULL DEFAULT 0,
    reading_ms INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE exercise_results (
    chapter TEXT NOT NULL,
    exercise TEXT NOT NULL,
    best INTEGER NOT NULL,
    last INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (chapter, exercise)
  );
  `,
  // Version 3 (Review 1): a "review mistakes" round is marked, so it is left out of best, last and
  // "vs previous" (its answers still count). Tests saved before were full tests.
  `
  ALTER TABLE attempts ADD COLUMN review INTEGER NOT NULL DEFAULT 0;
  `,
  // Version 4 (Phase 5): each studied flashcard's place in the review schedule (1 / 3 / 7 / 21 days).
  `
  CREATE TABLE flashcard_reviews (
    card_id TEXT PRIMARY KEY,                       -- the content's permanent card ID
    chapter TEXT NOT NULL,                          -- zakat / najasat / fasting
    step INTEGER NOT NULL,                          -- "Know" answers in a row (0 after "Again")
    due_day TEXT NOT NULL,                          -- local date it is next due, YYYY-MM-DD
    first_day TEXT NOT NULL,                        -- local date first studied (new cards per day)
    last_day TEXT NOT NULL,                         -- local date last studied ("studied today")
    updated_at INTEGER NOT NULL
  );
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
