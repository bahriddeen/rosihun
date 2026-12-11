import { z } from 'zod';

import type { BindValue } from '@/content/queries';

import type { UserDb } from './userDb';

/** The file's own version. A newer app that changes the file's shape raises it; older apps refuse it. */
export const BACKUP_FORMAT = 1;

const text = z.string();
const num = z.number();
const flag = z.number().int().min(0).max(1);

/** One row of each user.db table, with the database's own rules (so a bad row can't half-import). */
const ROWS = {
  chapter_progress: z.object({
    chapter_id: text,
    book_id: text,
    paragraph_id: text.nullable(),
    paragraph_offset: num,
    progress: num,
    max_progress: num,
    updated_at: num,
  }),
  bookmarks: z.object({
    id: text,
    book_id: text,
    chapter_id: text,
    paragraph_id: text,
    excerpt: text,
    created_at: num,
  }),
  highlights: z.object({
    id: text,
    book_id: text,
    chapter_id: text,
    start_paragraph_id: text,
    start_offset: num,
    end_paragraph_id: text,
    end_offset: num,
    quote: text,
    prefix: text,
    suffix: text,
    color: z.number().int().min(0).max(3),
    note: text.nullable(),
    orphaned: flag,
    created_at: num,
    updated_at: num,
  }),
  attempts: z.object({
    id: text,
    kind: z.enum(['quduri', 'fiqh']),
    chapter: text.nullable(),
    mode: z.enum(['practice', 'exam']),
    topic_ids: text,
    total: num,
    correct: num,
    wrong: num,
    skipped: num,
    percent: num,
    time_limit_ms: num.nullable(),
    timed_out: flag,
    started_at: num,
    finished_at: num,
    review: flag,
  }),
  question_stats: z.object({
    question_id: text,
    topic_id: text,
    answered: num,
    correct: num,
    ever_correct: flag,
    last_correct: flag,
    last_answered_at: num,
  }),
  activity_days: z.object({ day: text, answered: num, correct: num, reading_ms: num }),
  exercise_results: z.object({
    chapter: text,
    exercise: text,
    best: num,
    last: num,
    updated_at: num,
  }),
  flashcard_reviews: z.object({
    card_id: text,
    chapter: text,
    step: num,
    due_day: text,
    first_day: text,
    last_day: text,
    updated_at: num,
  }),
};

type Table = keyof typeof ROWS;
const TABLES = Object.keys(ROWS) as Table[];

export const BackupSchema = z.object({
  app: z.literal('rosihun'),
  format: z.literal(BACKUP_FORMAT),
  exportedAt: num,
  userDbVersion: num,
  // A table the file doesn't have (made before that table existed) restores as empty.
  tables: z.object({
    chapter_progress: z.array(ROWS.chapter_progress).default([]),
    bookmarks: z.array(ROWS.bookmarks).default([]),
    highlights: z.array(ROWS.highlights).default([]),
    attempts: z.array(ROWS.attempts).default([]),
    question_stats: z.array(ROWS.question_stats).default([]),
    activity_days: z.array(ROWS.activity_days).default([]),
    exercise_results: z.array(ROWS.exercise_results).default([]),
    flashcard_reviews: z.array(ROWS.flashcard_reviews).default([]),
  }),
});
export type Backup = z.infer<typeof BackupSchema>;

/** `col = the newer row's value`, judged by `stamp`. */
const fromNewer = (table: Table, stamp: string, columns: string[]) =>
  columns.map(
    (c) =>
      `${c} = CASE WHEN excluded.${stamp} > ${table}.${stamp} THEN excluded.${c} ELSE ${table}.${c} END`,
  );
const larger = (table: Table, columns: string[]) =>
  columns.map((c) => `${c} = max(${table}.${c}, excluded.${c})`);
const allFromFile = (columns: string[]) => columns.map((c) => `${c} = excluded.${c}`);

/**
 * How a row from the file meets the same row on the phone (PLAN.md Phase 7 merge rules). Each rule
 * gives the same result when the same file is merged again.
 */
const MERGE: Record<Table, { key: string; rule: string }> = {
  chapter_progress: {
    key: 'chapter_id',
    rule: `DO UPDATE SET ${[
      ...fromNewer('chapter_progress', 'updated_at', [
        'book_id',
        'paragraph_id',
        'paragraph_offset',
        'progress',
      ]),
      ...larger('chapter_progress', ['max_progress', 'updated_at']),
    ].join(', ')}`,
  },
  // Not added again if the same bookmark, or one on the same paragraph, is there.
  bookmarks: { key: 'id', rule: 'DO NOTHING' },
  highlights: {
    key: 'id',
    rule: `DO UPDATE SET ${allFromFile([
      'book_id',
      'chapter_id',
      'start_paragraph_id',
      'start_offset',
      'end_paragraph_id',
      'end_offset',
      'quote',
      'prefix',
      'suffix',
      'color',
      'note',
      'orphaned',
      'created_at',
      'updated_at',
    ]).join(', ')} WHERE excluded.updated_at > highlights.updated_at`,
  },
  attempts: { key: 'id', rule: 'DO NOTHING' },
  question_stats: {
    key: 'question_id',
    rule: `DO UPDATE SET ${[
      ...larger('question_stats', ['answered', 'correct', 'ever_correct', 'last_answered_at']),
      ...fromNewer('question_stats', 'last_answered_at', ['last_correct']),
    ].join(', ')}`,
  },
  activity_days: {
    key: 'day',
    rule: `DO UPDATE SET ${larger('activity_days', ['answered', 'correct', 'reading_ms']).join(', ')}`,
  },
  exercise_results: {
    key: 'chapter, exercise',
    rule: `DO UPDATE SET ${[
      ...larger('exercise_results', ['best', 'updated_at']),
      ...fromNewer('exercise_results', 'updated_at', ['last']),
    ].join(', ')}`,
  },
  flashcard_reviews: {
    key: 'card_id',
    rule: `DO UPDATE SET ${allFromFile([
      'chapter',
      'step',
      'due_day',
      'first_day',
      'last_day',
      'updated_at',
    ]).join(', ')} WHERE excluded.updated_at > flashcard_reviews.updated_at`,
  },
};

const columnsOf = (table: Table) => Object.keys(ROWS[table].shape);

/** Everything in user.db, ready to be written to a file. */
export async function exportBackup(db: UserDb, now: number): Promise<Backup> {
  const version = await db.first<{ user_version: number }>('PRAGMA user_version', []);
  const tables: Record<string, unknown[]> = {};
  for (const table of TABLES) {
    tables[table] = await db.all(
      `SELECT ${columnsOf(table).join(', ')} FROM ${table} ORDER BY ${MERGE[table].key}`,
      [],
    );
  }
  // Checked like a file being restored: a file this app writes is one it can read back.
  return BackupSchema.parse({
    app: 'rosihun',
    format: BACKUP_FORMAT,
    exportedAt: now,
    userDbVersion: version?.user_version ?? 0,
    tables,
  });
}

export type ParsedBackup =
  { ok: true; backup: Backup } | { ok: false; reason: 'notBackup' | 'tooNew' | 'damaged' };

/** Reads a chosen file: a Rosihun backup this version understands, or why not. */
export function parseBackup(fileText: string): ParsedBackup {
  let data: unknown;
  try {
    data = JSON.parse(fileText);
  } catch {
    // Not JSON: the user's file, not an app error, so nothing goes to Sentry.
    return { ok: false, reason: 'damaged' };
  }
  if (!z.object({ app: z.literal('rosihun') }).safeParse(data).success) {
    return { ok: false, reason: 'notBackup' };
  }
  const head = z.object({ format: num }).safeParse(data);
  if (head.success && head.data.format > BACKUP_FORMAT) return { ok: false, reason: 'tooNew' };
  const parsed = BackupSchema.safeParse(data);
  return parsed.success ? { ok: true, backup: parsed.data } : { ok: false, reason: 'damaged' };
}

/** What the file holds, in the words the restore screen uses. */
export function backupSummary({ tables }: Backup) {
  const notes = tables.highlights.filter((h) => h.note !== null).length;
  return {
    notes,
    highlights: tables.highlights.length - notes,
    bookmarks: tables.bookmarks.length,
    tests: tables.attempts.length,
    cards: tables.flashcard_reviews.length,
  };
}

/** Empties every table of user.db in one transaction (test builds' "Delete my data"). */
export async function clearUserData(db: UserDb): Promise<void> {
  await db.transaction(async () => {
    for (const table of TABLES) await db.run(`DELETE FROM ${table}`, []);
  });
}

/**
 * Restores a backup in one transaction (all or nothing). Replace empties every table first; Merge
 * keeps the phone's rows and combines the same item by the rules above.
 */
export async function importBackup(
  db: UserDb,
  backup: Backup,
  mode: 'replace' | 'merge',
): Promise<void> {
  await db.transaction(async () => {
    if (mode === 'replace') {
      for (const table of TABLES) await db.run(`DELETE FROM ${table}`, []);
    }
    for (const table of TABLES) {
      const columns = columnsOf(table);
      const { key, rule } = MERGE[table];
      // OR IGNORE also skips a bookmark whose paragraph already has one (its second unique column).
      const ignore = rule === 'DO NOTHING' ? ' OR IGNORE' : '';
      const sql = `INSERT${ignore} INTO ${table} (${columns.join(', ')})
        VALUES (${columns.map(() => '?').join(', ')})
        ${ignore ? '' : `ON CONFLICT (${key}) ${rule}`}`;
      for (const row of backup.tables[table] as Record<string, BindValue>[]) {
        await db.run(
          sql,
          columns.map((c) => row[c] ?? null),
        );
      }
    }
  });
}
