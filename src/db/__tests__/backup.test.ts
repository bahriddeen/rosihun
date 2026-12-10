import { memoryUserDb, type TestUserDb } from '@/test-utils/userDb';

import {
  BACKUP_FORMAT,
  type Backup,
  backupSummary,
  exportBackup,
  importBackup,
  parseBackup,
} from '../backup';
import type { UserDb } from '../userDb';

const NOW = 1_765_000_000_000;

/** One row in every table (two highlights: one with a note). */
async function seed(db: UserDb) {
  await db.exec(`
    INSERT INTO chapter_progress VALUES ('c1', 'quduri', 'p3', 0.25, 0.4, 0.6, 100);
    INSERT INTO bookmarks VALUES ('b1', 'quduri', 'c1', 'p1', 'Kitob at-tahorat', 100);
    INSERT INTO highlights VALUES ('h1', 'quduri', 'c1', 'p1', 0, 'p1', 9, 'qol', 'a', 'b', 1, NULL, 0, 100, 100);
    INSERT INTO highlights VALUES ('h2', 'quduri', 'c1', 'p2', 2, 'p2', 7, 'yuz', 'c', 'd', 2, 'eslatma', 0, 100, 100);
    INSERT INTO attempts VALUES ('a1', 'quduri', NULL, 'practice', '["t1"]', 10, 7, 2, 1, 70, NULL, 0, 90, 100, 0);
    INSERT INTO question_stats VALUES ('q1', 't1', 3, 2, 1, 0, 100);
    INSERT INTO activity_days VALUES ('2026-12-01', 10, 7, 60000);
    INSERT INTO exercise_results VALUES ('zakat', 'rulings', 80, 60, 100);
    INSERT INTO flashcard_reviews VALUES ('card1', 'zakat', 1, '2026-12-04', '2026-12-01', '2026-12-01', 100);
  `);
}

const roundTrip = async (db: UserDb): Promise<Backup> => {
  const parsed = parseBackup(JSON.stringify(await exportBackup(db, NOW)));
  if (!parsed.ok) throw new Error(parsed.reason);
  return parsed.backup;
};

const tablesOf = async (db: UserDb) => (await exportBackup(db, NOW)).tables;
const one = <T>(db: UserDb, sql: string) => db.first<T>(sql, []);

let source: TestUserDb;
let target: TestUserDb;
beforeEach(async () => {
  source = await memoryUserDb();
  target = await memoryUserDb();
  await seed(source);
});
afterEach(() => {
  source.close();
  target.close();
});

describe('export and parse', () => {
  test('the file names the app, its format, the time and the database version', async () => {
    const backup = await exportBackup(source, NOW);
    expect(backup).toMatchObject({ app: 'rosihun', format: BACKUP_FORMAT, exportedAt: NOW });
    expect(backup.userDbVersion).toBe(4);
    expect(backup.tables.highlights).toHaveLength(2);
  });

  test('what the file holds, in words the user knows', async () => {
    expect(backupSummary(await roundTrip(source))).toEqual({
      notes: 1,
      highlights: 1,
      bookmarks: 1,
      tests: 1,
      cards: 1,
    });
  });

  test.each([
    ['{', 'damaged'],
    ['', 'damaged'],
    ['{"a":1}', 'notBackup'],
    ['[]', 'notBackup'],
    ['null', 'notBackup'],
    ['{"app":"rosihun","format":2,"exportedAt":1,"userDbVersion":9,"tables":{}}', 'tooNew'],
    ['{"app":"rosihun","format":1,"exportedAt":1,"userDbVersion":4}', 'damaged'],
    ['{"app":"rosihun","format":"1","exportedAt":1,"userDbVersion":4,"tables":{}}', 'damaged'],
  ])('%s → %s', (text, reason) => {
    expect(parseBackup(text)).toEqual({ ok: false, reason });
  });

  test('a row that breaks the rules (an unknown highlight colour) is a damaged file', async () => {
    const backup = await exportBackup(source, NOW);
    const bad = {
      ...backup,
      tables: { ...backup.tables, highlights: [{ ...backup.tables.highlights[0], color: 7 }] },
    };
    expect(parseBackup(JSON.stringify(bad))).toEqual({ ok: false, reason: 'damaged' });
  });
});

describe('Replace', () => {
  test('into an empty phone: the same rows come back', async () => {
    await importBackup(target, await roundTrip(source), 'replace');
    expect(await tablesOf(target)).toEqual(await tablesOf(source));
  });

  test('removes what the file does not have', async () => {
    await target.exec(`INSERT INTO bookmarks VALUES ('b9', 'quduri', 'c2', 'p9', 'x', 50)`);
    await importBackup(target, await roundTrip(source), 'replace');
    expect(await target.all('SELECT id FROM bookmarks', [])).toEqual([{ id: 'b1' }]);
  });

  test('a file from before flashcards restores the rest', async () => {
    const backup = await exportBackup(source, NOW);
    const { flashcard_reviews: _cards, ...older } = backup.tables;
    const parsed = parseBackup(JSON.stringify({ ...backup, tables: older }));
    if (!parsed.ok) throw new Error(parsed.reason);
    await importBackup(target, parsed.backup, 'replace');
    expect((await tablesOf(target)).bookmarks).toHaveLength(1);
    expect((await tablesOf(target)).flashcard_reviews).toEqual([]);
  });

  test('a write that fails half-way leaves the phone as it was', async () => {
    await target.exec(`INSERT INTO bookmarks VALUES ('b9', 'quduri', 'c2', 'p9', 'x', 50)`);
    const before = await tablesOf(target);
    let inserts = 0;
    const failing: UserDb = {
      ...target,
      run: async (sql, params) => {
        if (sql.trimStart().startsWith('INSERT') && ++inserts === 3) throw new Error('disk full');
        await target.run(sql, params);
      },
    };
    await expect(importBackup(failing, await roundTrip(source), 'replace')).rejects.toThrow(
      'disk full',
    );
    expect(await tablesOf(target)).toEqual(before);
  });
});

describe('Merge', () => {
  test('keeps the phone’s other rows and adds the file’s', async () => {
    await target.exec(`INSERT INTO bookmarks VALUES ('b9', 'quduri', 'c2', 'p9', 'x', 50)`);
    await importBackup(target, await roundTrip(source), 'merge');
    expect(await target.all('SELECT id FROM bookmarks ORDER BY id', [])).toEqual([
      { id: 'b1' },
      { id: 'b9' },
    ]);
    expect((await tablesOf(target)).highlights).toHaveLength(2);
  });

  test('the same file twice changes nothing more than once', async () => {
    await target.exec(`
      INSERT INTO question_stats VALUES ('q1', 't1', 1, 1, 1, 1, 200);
      INSERT INTO activity_days VALUES ('2026-12-01', 4, 4, 0);
    `);
    const backup = await roundTrip(source);
    await importBackup(target, backup, 'merge');
    const once = await tablesOf(target);
    await importBackup(target, backup, 'merge');
    expect(await tablesOf(target)).toEqual(once);
  });

  test('reading place: the newer place, the furthest point of both', async () => {
    await target.exec(
      `INSERT INTO chapter_progress VALUES ('c1', 'quduri', 'p8', 0.5, 0.3, 0.3, 200)`,
    );
    await importBackup(target, await roundTrip(source), 'merge');
    expect(
      await one(target, 'SELECT paragraph_id, progress, max_progress FROM chapter_progress'),
    ).toEqual({
      paragraph_id: 'p8',
      progress: 0.3,
      max_progress: 0.6,
    });
  });

  test('bookmarks: one on the same paragraph is not added twice', async () => {
    await target.exec(`INSERT INTO bookmarks VALUES ('b5', 'quduri', 'c1', 'p1', 'x', 50)`);
    await importBackup(target, await roundTrip(source), 'merge');
    expect(await target.all('SELECT id FROM bookmarks', [])).toEqual([{ id: 'b5' }]);
  });

  test('highlights and notes: the newer edit wins', async () => {
    await target.exec(`
      INSERT INTO highlights VALUES ('h1', 'quduri', 'c1', 'p1', 0, 'p1', 9, 'qol', 'a', 'b', 3, 'telefonda', 0, 100, 50);
      INSERT INTO highlights VALUES ('h2', 'quduri', 'c1', 'p2', 2, 'p2', 7, 'yuz', 'c', 'd', 0, 'yangiroq', 0, 100, 300);
    `);
    await importBackup(target, await roundTrip(source), 'merge');
    expect(await target.all('SELECT id, color, note FROM highlights ORDER BY id', [])).toEqual([
      { id: 'h1', color: 1, note: null },
      { id: 'h2', color: 0, note: 'yangiroq' },
    ]);
  });

  test('tests: one already there is kept as it is', async () => {
    await target.exec(
      `INSERT INTO attempts VALUES ('a1', 'quduri', NULL, 'practice', '["t1"]', 10, 9, 1, 0, 90, NULL, 0, 90, 100, 0)`,
    );
    await importBackup(target, await roundTrip(source), 'merge');
    expect(await target.all('SELECT id, percent FROM attempts', [])).toEqual([
      { id: 'a1', percent: 90 },
    ]);
  });

  test('question stats: the larger counts, solved if either says so, the last answer from the newer', async () => {
    await target.exec(`INSERT INTO question_stats VALUES ('q1', 't1', 5, 1, 0, 1, 200)`);
    await importBackup(target, await roundTrip(source), 'merge');
    expect(
      await one(
        target,
        'SELECT answered, correct, ever_correct, last_correct, last_answered_at FROM question_stats',
      ),
    ).toEqual({
      answered: 5,
      correct: 2,
      ever_correct: 1,
      last_correct: 1,
      last_answered_at: 200,
    });
  });

  test('active days: the larger of each number', async () => {
    await target.exec(`INSERT INTO activity_days VALUES ('2026-12-01', 4, 4, 90000)`);
    await importBackup(target, await roundTrip(source), 'merge');
    expect(await one(target, 'SELECT answered, correct, reading_ms FROM activity_days')).toEqual({
      answered: 10,
      correct: 7,
      reading_ms: 90000,
    });
  });

  test('exercise scores: the larger best, the last from the newer', async () => {
    await target.exec(`INSERT INTO exercise_results VALUES ('zakat', 'rulings', 70, 70, 200)`);
    await importBackup(target, await roundTrip(source), 'merge');
    expect(await one(target, 'SELECT best, last, updated_at FROM exercise_results')).toEqual({
      best: 80,
      last: 70,
      updated_at: 200,
    });
  });

  test('flashcard schedule: the newer', async () => {
    await target.exec(
      `INSERT INTO flashcard_reviews VALUES ('card1', 'zakat', 0, '2026-12-02', '2026-12-01', '2026-12-01', 50)`,
    );
    await importBackup(target, await roundTrip(source), 'merge');
    expect(await one(target, 'SELECT step, due_day FROM flashcard_reviews')).toEqual({
      step: 1,
      due_day: '2026-12-04',
    });
  });
});
