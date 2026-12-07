import { memoryUserDb, type TestUserDb } from '@/test-utils/userDb';

import { localDay } from '../localDay';
import { savePosition } from '../progress';
import { addReadingTime, exerciseResults, saveExerciseResult, userStats } from '../stats';

let db: TestUserDb;
beforeEach(async () => {
  db = await memoryUserDb();
});
afterEach(() => db.close());

const at = (day: number, hour = 12) => new Date(2026, 11, day, hour).getTime();

const activeDay = (day: string, answered = 1, correct = 1, readingMs = 0) =>
  db.run('INSERT INTO activity_days (day, answered, correct, reading_ms) VALUES (?, ?, ?, ?)', [
    day,
    answered,
    correct,
    readingMs,
  ]);

test('localDay is the phone’s own date', () => {
  expect(localDay(new Date(2026, 11, 7, 0, 0).getTime())).toBe('2026-12-07');
  expect(localDay(new Date(2026, 0, 3, 23, 59).getTime())).toBe('2026-01-03');
});

describe('streak', () => {
  test('streak counts back from yesterday when today has no activity yet', async () => {
    await activeDay('2026-12-04');
    await activeDay('2026-12-05');
    await activeDay('2026-12-06');
    expect((await userStats(db, at(7))).streak).toBe(3);
  });

  test('today’s activity adds to it', async () => {
    await activeDay('2026-12-05');
    await activeDay('2026-12-06');
    await activeDay('2026-12-07');
    expect((await userStats(db, at(7))).streak).toBe(3);
  });

  test('a day without activity breaks it', async () => {
    await activeDay('2026-12-04');
    await activeDay('2026-12-06');
    expect((await userStats(db, at(7))).streak).toBe(1);
  });

  test('nothing yesterday or today → 0', async () => {
    await activeDay('2026-12-04');
    expect((await userStats(db, at(7))).streak).toBe(0);
  });

  test('a day in the future is ignored', async () => {
    await activeDay('2026-12-06');
    await activeDay('2026-12-09');
    const stats = await userStats(db, at(7));
    expect(stats.streak).toBe(1);
  });

  test('two minutes of reading make a day active; a moment less does not', async () => {
    await addReadingTime(db, 119_999, at(6));
    expect((await userStats(db, at(7))).streak).toBe(0);
    await addReadingTime(db, 1, at(6));
    expect((await userStats(db, at(7))).streak).toBe(1);
  });
});

test('reading time adds up per day', async () => {
  await addReadingTime(db, 30_000, at(7, 9));
  await addReadingTime(db, 45_000, at(7, 22));
  const row = await db.first<{ reading_ms: number }>(
    'SELECT reading_ms FROM activity_days WHERE day = ?',
    ['2026-12-07'],
  );
  expect(row?.reading_ms).toBe(75_000);
});

test('the week runs Monday to Sunday with the active days marked', async () => {
  await activeDay('2026-12-07'); // Monday
  await activeDay('2026-12-09');
  await activeDay('2026-12-06'); // the Sunday before: last week
  const { week, activeThisWeek } = await userStats(db, at(13)); // Sunday
  expect(week.map((d) => d.day)).toEqual([
    '2026-12-07',
    '2026-12-08',
    '2026-12-09',
    '2026-12-10',
    '2026-12-11',
    '2026-12-12',
    '2026-12-13',
  ]);
  expect(week.filter((d) => d.active).map((d) => d.day)).toEqual(['2026-12-07', '2026-12-09']);
  expect(activeThisWeek).toBe(2);
  expect((await userStats(db, at(13))).today).toBe('2026-12-13');
});

test('percent correct covers every saved answer; none yet → null', async () => {
  expect((await userStats(db, at(7))).percent).toBeNull();
  await activeDay('2026-12-06', 10, 7);
  await activeDay('2026-12-07', 10, 8);
  expect((await userStats(db, at(7))).percent).toBe(75);
});

test('solved counts questions answered right at least once', async () => {
  await db.run(
    `INSERT INTO question_stats VALUES ('q1', 't', 2, 1, 1, 0, 1), ('q2', 't', 1, 0, 0, 0, 1),
       ('q3', 't', 1, 1, 1, 1, 1)`,
    [],
  );
  expect((await userStats(db, at(7))).solved).toBe(2);
});

test('lessons read are chapters read to 95 % or more', async () => {
  const position = { bookId: 'quduri' as const, paragraphId: null, offset: 0 };
  await savePosition(db, { ...position, chapterId: 'c1', progress: 0.96 });
  await savePosition(db, { ...position, chapterId: 'c2', progress: 0.94 });
  await savePosition(db, { ...position, chapterId: 'c3', progress: 1 });
  expect((await userStats(db, at(7))).lessonsRead).toBe(2);
});

test('an exercise keeps its best and its last score', async () => {
  await saveExerciseResult(db, 'zakat', 'truefalse', 12, at(5));
  await saveExerciseResult(db, 'zakat', 'truefalse', 9, at(6));
  await saveExerciseResult(db, 'fasting', 'truefalse', 20, at(6));
  expect(await exerciseResults(db, 'zakat')).toEqual(
    new Map([['truefalse', { best: 12, last: 9 }]]),
  );
});
