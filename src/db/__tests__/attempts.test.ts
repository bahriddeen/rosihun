import { reportError } from '@/lib/reportError';
import { memoryUserDb, type TestUserDb } from '@/test-utils/userDb';

import {
  type AnswerRecord,
  bestAttempt,
  lastAttempt,
  listAttempts,
  mistakeQuestionIds,
  type NewAttempt,
  previousAttempt,
  saveAttempt,
  solvedByTopic,
  solvedQuestionIds,
} from '../attempts';

jest.mock('@/lib/reportError', () => ({ reportError: jest.fn() }));

let db: TestUserDb;
beforeEach(async () => {
  db = await memoryUserDb();
});
afterEach(() => db.close());

const at = (day: number, hour = 12) => new Date(2026, 11, day, hour).getTime();

const attempt = (overrides: Partial<NewAttempt> = {}): NewAttempt => ({
  kind: 'quduri',
  chapter: null,
  mode: 'practice',
  topicIds: ['quduri-t01'],
  total: 10,
  correct: 7,
  wrong: 2,
  skipped: 1,
  percent: 70,
  timeLimitMs: null,
  timedOut: false,
  startedAt: at(7, 11),
  finishedAt: at(7, 12),
  review: false,
  ...overrides,
});

const quduri = (
  questionId: string,
  outcome: AnswerRecord['outcome'],
  topicId = 'quduri-t01',
): AnswerRecord => ({ questionId, topicId, source: 'quduri', outcome });

type StatRow = {
  answered: number;
  correct: number;
  ever_correct: number;
  last_correct: number;
  last_answered_at: number;
};
const stat = (questionId: string) =>
  db.first<StatRow>(
    'SELECT answered, correct, ever_correct, last_correct, last_answered_at FROM question_stats WHERE question_id = ?',
    [questionId],
  );
const day = (value: string) =>
  db.first<{ answered: number; correct: number }>(
    'SELECT answered, correct FROM activity_days WHERE day = ?',
    [value],
  );

test('an attempt is saved with its answers counted per question and per day', async () => {
  const id = await saveAttempt(db, attempt(), [quduri('q1', 'correct'), quduri('q2', 'wrong')]);
  expect(await listAttempts(db, {})).toEqual([{ ...attempt(), id }]);
  expect(await stat('q1')).toEqual({
    answered: 1,
    correct: 1,
    ever_correct: 1,
    last_correct: 1,
    last_answered_at: at(7, 12),
  });
  expect(await day('2026-12-07')).toEqual({ answered: 2, correct: 1 });
});

test('right then wrong: solved once, but the last answer is a mistake', async () => {
  await saveAttempt(db, attempt({ finishedAt: at(6) }), [quduri('q1', 'correct')]);
  await saveAttempt(db, attempt({ finishedAt: at(7) }), [quduri('q1', 'wrong')]);
  expect(await stat('q1')).toMatchObject({
    answered: 2,
    correct: 1,
    ever_correct: 1,
    last_correct: 0,
  });
  expect(await solvedQuestionIds(db)).toEqual(new Set(['q1']));
  expect(await mistakeQuestionIds(db)).toEqual(['q1']);
});

test('a skipped answer changes no statistics', async () => {
  await saveAttempt(db, attempt(), [quduri('q1', 'skipped')]);
  expect(await stat('q1')).toBeNull();
  expect(await day('2026-12-07')).toBeNull();
});

test('fiqh answers count for the day but have no per-question statistics', async () => {
  await saveAttempt(db, attempt({ kind: 'fiqh', chapter: 'zakat' }), [
    { questionId: 'zakat:nisab:0', topicId: 'nisab', source: 'fiqh', outcome: 'correct' },
  ]);
  expect(await stat('zakat:nisab:0')).toBeNull();
  expect(await day('2026-12-07')).toEqual({ answered: 1, correct: 1 });
});

test('saving the same attempt twice keeps one row and counts its answers once', async () => {
  const answers = [quduri('q1', 'correct')];
  await saveAttempt(db, attempt(), answers, 'session-1');
  await saveAttempt(db, attempt(), answers, 'session-1');
  expect(await listAttempts(db, {})).toHaveLength(1);
  expect(await stat('q1')).toMatchObject({ answered: 1 });
  expect(await day('2026-12-07')).toEqual({ answered: 1, correct: 1 });
});

test('a failing save leaves nothing behind', async () => {
  const broken = { ...attempt(), mode: 'quiz' } as unknown as NewAttempt;
  await expect(saveAttempt(db, broken, [quduri('q1', 'correct')])).rejects.toThrow(/CHECK/);
  expect(await listAttempts(db, {})).toEqual([]);
  expect(await stat('q1')).toBeNull();
  expect(await day('2026-12-07')).toBeNull();
});

test('answers just before and after midnight fall on two days', async () => {
  await saveAttempt(db, attempt({ finishedAt: new Date(2026, 11, 6, 23, 59).getTime() }), [
    quduri('q1', 'correct'),
  ]);
  await saveAttempt(db, attempt({ finishedAt: new Date(2026, 11, 7, 0, 1).getTime() }), [
    quduri('q2', 'correct'),
  ]);
  expect(await day('2026-12-06')).toEqual({ answered: 1, correct: 1 });
  expect(await day('2026-12-07')).toEqual({ answered: 1, correct: 1 });
});

describe('attempts of one kind', () => {
  test('previous skips other kinds and chapters; last and best follow the scope', async () => {
    const q1 = await saveAttempt(db, attempt({ percent: 60, finishedAt: at(4) }), []);
    await saveAttempt(db, attempt({ kind: 'fiqh', chapter: 'zakat', finishedAt: at(5) }), []);
    await saveAttempt(db, attempt({ kind: 'fiqh', chapter: 'fasting', finishedAt: at(6) }), []);
    const q2 = await saveAttempt(db, attempt({ percent: 80, finishedAt: at(7) }), []);
    const scope = { kind: 'quduri', chapter: null } as const;
    expect((await previousAttempt(db, scope, q2))?.id).toBe(q1);
    expect(await previousAttempt(db, scope, q1)).toBeNull();
    expect((await lastAttempt(db, scope))?.id).toBe(q2);
    expect((await lastAttempt(db, { kind: 'fiqh', chapter: 'zakat' }))?.chapter).toBe('zakat');
    expect(await lastAttempt(db, { kind: 'fiqh', chapter: 'najasat' })).toBeNull();
    expect((await bestAttempt(db, scope))?.id).toBe(q2);
  });

  test('a mistakes review counts its answers but is left out of last, best and previous', async () => {
    const scope = { kind: 'quduri', chapter: null } as const;
    const test1 = await saveAttempt(db, attempt({ percent: 60, finishedAt: at(4) }), [
      quduri('q1', 'wrong'),
    ]);
    const review = await saveAttempt(
      db,
      attempt({ percent: 100, review: true, finishedAt: at(5) }),
      [quduri('q1', 'correct')],
    );
    const test2 = await saveAttempt(db, attempt({ percent: 70, finishedAt: at(6) }), []);
    // Its answers count: q1 is solved and the day has the answer.
    expect(await solvedQuestionIds(db)).toEqual(new Set(['q1']));
    expect(await day('2026-12-05')).toEqual({ answered: 1, correct: 1 });
    // But it is not a result to compare with.
    expect((await bestAttempt(db, scope))?.id).toBe(test2);
    expect((await previousAttempt(db, scope, test2))?.id).toBe(test1);
    expect((await previousAttempt(db, scope, review))?.id).toBe(test1);
    await saveAttempt(db, attempt({ percent: 100, review: true, finishedAt: at(7) }), []);
    expect((await lastAttempt(db, scope))?.id).toBe(test2);
    // History still lists it, marked.
    expect((await listAttempts(db, {})).map((a) => a.review)).toEqual([true, false, true, false]);
  });

  test('best breaks a tie by recency', async () => {
    await saveAttempt(db, attempt({ percent: 90, finishedAt: at(4) }), []);
    const newer = await saveAttempt(db, attempt({ percent: 90, finishedAt: at(6) }), []);
    await saveAttempt(db, attempt({ percent: 50, finishedAt: at(7) }), []);
    expect((await bestAttempt(db, { kind: 'quduri', chapter: null }))?.id).toBe(newer);
  });

  test('the list is newest first and can be limited', async () => {
    const old = await saveAttempt(db, attempt({ finishedAt: at(4) }), []);
    const fresh = await saveAttempt(db, attempt({ finishedAt: at(6) }), []);
    expect((await listAttempts(db, {})).map((a) => a.id)).toEqual([fresh, old]);
    expect((await listAttempts(db, { limit: 1 })).map((a) => a.id)).toEqual([fresh]);
  });
});

test('solved per topic counts questions answered right at least once', async () => {
  await saveAttempt(db, attempt(), [
    quduri('q1', 'correct', 't1'),
    quduri('q2', 'wrong', 't1'),
    quduri('q3', 'correct', 't2'),
  ]);
  await saveAttempt(db, attempt({ finishedAt: at(8) }), [quduri('q1', 'wrong', 't1')]);
  expect(await solvedByTopic(db)).toEqual(
    new Map([
      ['t1', 1],
      ['t2', 1],
    ]),
  );
});

test('mistakes are the questions whose last answer was wrong, newest first', async () => {
  await saveAttempt(db, attempt({ finishedAt: at(5) }), [
    quduri('q1', 'wrong'),
    quduri('q2', 'wrong'),
  ]);
  await saveAttempt(db, attempt({ finishedAt: at(6) }), [quduri('q3', 'wrong')]);
  await saveAttempt(db, attempt({ finishedAt: at(7) }), [quduri('q2', 'correct')]);
  const mistakes = await mistakeQuestionIds(db);
  expect(mistakes[0]).toBe('q3');
  expect(mistakes).toHaveLength(2);
  expect(mistakes).toContain('q1');
});

test('a broken topic list only loses the topics, and the error is reported', async () => {
  const id = await saveAttempt(db, attempt(), []);
  await db.run('UPDATE attempts SET topic_ids = ? WHERE id = ?', ['[broken', id]);
  const [row] = await listAttempts(db, {});
  expect(row).toMatchObject({ id, topicIds: [], percent: 70 });
  expect(reportError).toHaveBeenCalledWith(expect.any(SyntaxError), 'db.attempts.topics');
});
