import { emptyMemoryUserDb, type TestUserDb } from '@/test-utils/userDb';

import { MIGRATIONS, migrate, UserDbTooNewError } from '../migrations';

type Column = { name: string; type: string; notnull: number; pk: number };

const columns = async (db: TestUserDb, table: string) =>
  (await db.all<Column>(`PRAGMA table_info(${table})`, [])).map(
    (c) => `${c.name} ${c.type}${c.notnull ? ' NOT NULL' : ''}${c.pk ? ' PK' : ''}`,
  );
const indexes = async (db: TestUserDb, table: string) =>
  (await db.all<{ name: string }>(`PRAGMA index_list(${table})`, []))
    .map((i) => i.name)
    .filter((name) => !name.startsWith('sqlite_autoindex'))
    .sort();
const version = async (db: TestUserDb) =>
  (await db.first<{ user_version: number }>('PRAGMA user_version', []))?.user_version;

/**
 * One sample row per table for each version: the "keeps the rows" test fills them at that version and
 * reads them back after every later migration. A new migration must add its version here.
 */
const SAMPLE_ROWS: Record<
  number,
  { table: string; row: Record<string, string | number | null> }[]
> = {
  1: [
    {
      table: 'chapter_progress',
      row: {
        chapter_id: 'quduri-k01-1',
        book_id: 'quduri',
        paragraph_id: 'quduri-k01-p0003',
        paragraph_offset: 0.25,
        progress: 0.4,
        max_progress: 0.6,
        updated_at: 1765000000000,
      },
    },
    {
      table: 'bookmarks',
      row: {
        id: 'b1',
        book_id: 'quduri',
        chapter_id: 'quduri-k01-1',
        paragraph_id: 'quduri-k01-p0005',
        excerpt: 'وَسُنَنُ الطَّهَارَةِ',
        created_at: 1765000000000,
      },
    },
    {
      table: 'highlights',
      row: {
        id: 'h1',
        book_id: 'quduri',
        chapter_id: 'quduri-k01-1',
        start_paragraph_id: 'quduri-k01-p0003',
        start_offset: 10,
        end_paragraph_id: 'quduri-k01-p0003',
        end_offset: 16,
        quote: 'مَسْحُ',
        prefix: 'الثَّلَاثَةِ، وَ',
        suffix: ' الرَّأْسِ',
        color: 2,
        note: 'Boşning masahi',
        orphaned: 0,
        created_at: 1765000000000,
        updated_at: 1765000000001,
      },
    },
  ],
  2: [
    {
      table: 'attempts',
      row: {
        id: 'a1',
        kind: 'fiqh',
        chapter: 'zakat',
        mode: 'exam',
        topic_ids: '["zakat-nisab"]',
        total: 20,
        correct: 16,
        wrong: 3,
        skipped: 1,
        percent: 80,
        time_limit_ms: 600000,
        timed_out: 0,
        started_at: 1765000000000,
        finished_at: 1765000500000,
      },
    },
    {
      table: 'question_stats',
      row: {
        question_id: 'q-1-0057',
        topic_id: 'quduri-t01',
        answered: 2,
        correct: 1,
        ever_correct: 1,
        last_correct: 0,
        last_answered_at: 1765000500000,
      },
    },
    {
      table: 'activity_days',
      row: { day: '2026-12-07', answered: 20, correct: 16, reading_ms: 125000 },
    },
    {
      table: 'exercise_results',
      row: {
        chapter: 'zakat',
        exercise: 'truefalse',
        best: 14,
        last: 9,
        updated_at: 1765000500000,
      },
    },
  ],
  3: [
    {
      table: 'attempts',
      row: {
        id: 'a2',
        kind: 'quduri',
        chapter: null,
        mode: 'practice',
        topic_ids: '["quduri-k01"]',
        total: 8,
        correct: 8,
        wrong: 0,
        skipped: 0,
        percent: 100,
        time_limit_ms: null,
        timed_out: 0,
        started_at: 1765000600000,
        finished_at: 1765000700000,
        review: 1,
      },
    },
  ],
  4: [
    {
      table: 'flashcard_reviews',
      row: {
        card_id: 'zakat-flashcard-001',
        chapter: 'zakat',
        step: 2,
        due_day: '2026-12-17',
        first_day: '2026-12-07',
        last_day: '2026-12-10',
        updated_at: 1765000800000,
      },
    },
  ],
};

let db: TestUserDb;
beforeEach(() => {
  db = emptyMemoryUserDb();
});
afterEach(() => db.close());

describe('migrate', () => {
  test('a fresh database reaches the last version with exactly the planned tables', async () => {
    expect(await migrate(db)).toEqual({ from: 0, to: MIGRATIONS.length });
    expect(await version(db)).toBe(MIGRATIONS.length);
    const tables = await db.all<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name",
      [],
    );
    expect(tables.map((t) => t.name)).toEqual([
      'activity_days',
      'attempts',
      'bookmarks',
      'chapter_progress',
      'exercise_results',
      'flashcard_reviews',
      'highlights',
      'question_stats',
    ]);
    expect(await columns(db, 'chapter_progress')).toEqual([
      'chapter_id TEXT PK',
      'book_id TEXT NOT NULL',
      'paragraph_id TEXT',
      'paragraph_offset REAL NOT NULL',
      'progress REAL NOT NULL',
      'max_progress REAL NOT NULL',
      'updated_at INTEGER NOT NULL',
    ]);
    expect(await columns(db, 'bookmarks')).toEqual([
      'id TEXT PK',
      'book_id TEXT NOT NULL',
      'chapter_id TEXT NOT NULL',
      'paragraph_id TEXT NOT NULL',
      'excerpt TEXT NOT NULL',
      'created_at INTEGER NOT NULL',
    ]);
    expect(await columns(db, 'highlights')).toEqual([
      'id TEXT PK',
      'book_id TEXT NOT NULL',
      'chapter_id TEXT NOT NULL',
      'start_paragraph_id TEXT NOT NULL',
      'start_offset INTEGER NOT NULL',
      'end_paragraph_id TEXT NOT NULL',
      'end_offset INTEGER NOT NULL',
      'quote TEXT NOT NULL',
      'prefix TEXT NOT NULL',
      'suffix TEXT NOT NULL',
      'color INTEGER NOT NULL',
      'note TEXT',
      'orphaned INTEGER NOT NULL',
      'created_at INTEGER NOT NULL',
      'updated_at INTEGER NOT NULL',
    ]);
    expect(await indexes(db, 'chapter_progress')).toEqual(['chapter_progress_by_book']);
    expect(await indexes(db, 'bookmarks')).toEqual(['bookmarks_by_book']);
    expect(await indexes(db, 'highlights')).toEqual([
      'highlights_by_book',
      'highlights_by_chapter',
      'highlights_by_start',
    ]);
    expect(await columns(db, 'attempts')).toEqual([
      'id TEXT PK',
      'kind TEXT NOT NULL',
      'chapter TEXT',
      'mode TEXT NOT NULL',
      'topic_ids TEXT NOT NULL',
      'total INTEGER NOT NULL',
      'correct INTEGER NOT NULL',
      'wrong INTEGER NOT NULL',
      'skipped INTEGER NOT NULL',
      'percent INTEGER NOT NULL',
      'time_limit_ms INTEGER',
      'timed_out INTEGER NOT NULL',
      'started_at INTEGER NOT NULL',
      'finished_at INTEGER NOT NULL',
      'review INTEGER NOT NULL',
    ]);
    expect(await columns(db, 'question_stats')).toEqual([
      'question_id TEXT PK',
      'topic_id TEXT NOT NULL',
      'answered INTEGER NOT NULL',
      'correct INTEGER NOT NULL',
      'ever_correct INTEGER NOT NULL',
      'last_correct INTEGER NOT NULL',
      'last_answered_at INTEGER NOT NULL',
    ]);
    expect(await columns(db, 'activity_days')).toEqual([
      'day TEXT PK',
      'answered INTEGER NOT NULL',
      'correct INTEGER NOT NULL',
      'reading_ms INTEGER NOT NULL',
    ]);
    expect(await columns(db, 'exercise_results')).toEqual([
      'chapter TEXT NOT NULL PK',
      'exercise TEXT NOT NULL PK',
      'best INTEGER NOT NULL',
      'last INTEGER NOT NULL',
      'updated_at INTEGER NOT NULL',
    ]);
    expect(await columns(db, 'flashcard_reviews')).toEqual([
      'card_id TEXT PK',
      'chapter TEXT NOT NULL',
      'step INTEGER NOT NULL',
      'due_day TEXT NOT NULL',
      'first_day TEXT NOT NULL',
      'last_day TEXT NOT NULL',
      'updated_at INTEGER NOT NULL',
    ]);
    expect(await indexes(db, 'attempts')).toEqual(['attempts_by_scope']);
    expect(await indexes(db, 'question_stats')).toEqual(['question_stats_by_topic']);
  });

  test('one bookmark per paragraph, and only the four colours', async () => {
    await migrate(db);
    const bookmark = "INSERT INTO bookmarks VALUES (?, 'quduri', 'quduri-k01-1', 'p1', 'x', 1)";
    await db.run(bookmark, ['b1']);
    await expect(db.run(bookmark, ['b2'])).rejects.toThrow(/UNIQUE/);
    const highlight =
      "INSERT INTO highlights (id, book_id, chapter_id, start_paragraph_id, start_offset, end_paragraph_id, end_offset, quote, prefix, suffix, color, created_at, updated_at) VALUES ('h', 'b', 'c', 'p', 0, 'p', 1, 'q', '', '', ?, 1, 1)";
    await expect(db.run(highlight, [4])).rejects.toThrow(/CHECK/);
  });

  test('version 3: tests saved before it are full tests, not mistake reviews', async () => {
    await migrate(db, MIGRATIONS.slice(0, 2));
    const row = SAMPLE_ROWS[2]?.find((sample) => sample.table === 'attempts')?.row ?? {};
    const names = Object.keys(row);
    await db.run(
      `INSERT INTO attempts (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`,
      Object.values(row),
    );
    await migrate(db);
    expect(await db.first('SELECT review FROM attempts WHERE id = ?', ['a1'])).toEqual({
      review: 0,
    });
  });

  test('running it again changes nothing', async () => {
    await migrate(db);
    expect(await migrate(db)).toEqual({ from: MIGRATIONS.length, to: MIGRATIONS.length });
  });

  test('every migration keeps the rows of the version before it', async () => {
    expect(Object.keys(SAMPLE_ROWS).map(Number)).toEqual(MIGRATIONS.map((_, i) => i + 1));
    for (let v = 1; v <= MIGRATIONS.length; v++) {
      const fresh = emptyMemoryUserDb();
      await migrate(fresh, MIGRATIONS.slice(0, v));
      for (const { table, row } of SAMPLE_ROWS[v] ?? []) {
        const names = Object.keys(row);
        await fresh.run(
          `INSERT INTO ${table} (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`,
          Object.values(row),
        );
      }
      await migrate(fresh);
      for (const { table, row } of SAMPLE_ROWS[v] ?? []) {
        const [key, value] = Object.entries(row)[0] ?? [];
        const stored = await fresh.first<Record<string, unknown>>(
          `SELECT * FROM ${table} WHERE ${key} = ?`,
          [value ?? null],
        );
        expect(stored).toMatchObject(row);
      }
      fresh.close();
    }
  });

  test('a database from a newer app is refused and left untouched', async () => {
    await db.exec('PRAGMA user_version = 99');
    await expect(migrate(db)).rejects.toBeInstanceOf(UserDbTooNewError);
    expect(await version(db)).toBe(99);
    const tables = await db.all("SELECT name FROM sqlite_master WHERE type = 'table'", []);
    expect(tables).toEqual([]);
  });

  test('a migration that fails halfway leaves the version and tables as before', async () => {
    const broken = [...MIGRATIONS, 'CREATE TABLE extra (x TEXT); INSERT INTO missing VALUES (1);'];
    await expect(migrate(db, broken)).rejects.toThrow(/missing/);
    expect(await version(db)).toBe(MIGRATIONS.length);
    const extra = await db.all("SELECT name FROM sqlite_master WHERE name = 'extra'", []);
    expect(extra).toEqual([]);
  });
});
