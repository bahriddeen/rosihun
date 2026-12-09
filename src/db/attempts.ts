import { type FiqhChapter, FiqhChapterSchema } from '@/content/schema/fiqh';
import { reportError } from '@/lib/reportError';

import { newId } from './ids';
import { localDay } from './localDay';
import type { UserDb } from './userDb';

/** Which tests an attempt is compared with: all Quduri tests, or one fiqh chapter's. */
export type AttemptScope =
  { kind: 'quduri'; chapter: null } | { kind: 'fiqh'; chapter: FiqhChapter };

export type NewAttempt = {
  kind: 'quduri' | 'fiqh';
  /** The fiqh chapter; null for Quduri. */
  chapter: FiqhChapter | null;
  mode: 'practice' | 'exam';
  topicIds: string[];
  total: number;
  correct: number;
  wrong: number;
  skipped: number;
  /** 0–100, rounded. */
  percent: number;
  /** Null = no time limit. */
  timeLimitMs: number | null;
  timedOut: boolean;
  startedAt: number;
  finishedAt: number;
  /** A "review mistakes" round: its answers count, but it is no result to compare with. */
  review?: boolean;
};

export type Attempt = NewAttempt & { id: string; review: boolean };

/** One question's answer in a finished test. */
export type AnswerRecord = {
  questionId: string;
  topicId: string;
  /** Fiqh questions are generated: they count for the day, but get no statistics of their own. */
  source: 'quduri' | 'fiqh';
  outcome: 'correct' | 'wrong' | 'skipped';
};

type AttemptRow = {
  id: string;
  kind: string;
  chapter: string | null;
  mode: string;
  topicIds: string;
  total: number;
  correct: number;
  wrong: number;
  skipped: number;
  percent: number;
  timeLimitMs: number | null;
  timedOut: number;
  startedAt: number;
  finishedAt: number;
  review: number;
};

const COLUMNS = `id, kind, chapter, mode, topic_ids AS topicIds, total, correct, wrong, skipped, percent,
  time_limit_ms AS timeLimitMs, timed_out AS timedOut, started_at AS startedAt,
  finished_at AS finishedAt, review`;

function topicList(json: string): string[] {
  try {
    const value: unknown = JSON.parse(json);
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
  } catch (error) {
    // A broken list (written by hand, or by a future version) only loses the topic names.
    reportError(error, 'db.attempts.topics');
    return [];
  }
}

/** Rows from another app version may hold values this one doesn't know: those are left out. */
function toAttempt(row: AttemptRow): Attempt | null {
  const kind = row.kind === 'quduri' || row.kind === 'fiqh' ? row.kind : null;
  const mode = row.mode === 'practice' || row.mode === 'exam' ? row.mode : null;
  const chapter = row.chapter === null ? null : FiqhChapterSchema.safeParse(row.chapter).data;
  if (!kind || !mode || chapter === undefined) return null;
  return {
    id: row.id,
    kind,
    chapter,
    mode,
    topicIds: topicList(row.topicIds),
    total: row.total,
    correct: row.correct,
    wrong: row.wrong,
    skipped: row.skipped,
    percent: row.percent,
    timeLimitMs: row.timeLimitMs,
    timedOut: row.timedOut === 1,
    startedAt: row.startedAt,
    finishedAt: row.finishedAt,
    review: row.review === 1,
  };
}

const toAttempts = (rows: AttemptRow[]) =>
  rows.map(toAttempt).filter((a): a is Attempt => a !== null);

// Best, last and "vs previous" compare full tests only: mistake reviews are left out.
const scopeWhere = 'kind = ? AND chapter IS ? AND review = 0';
const scopeParams = (scope: AttemptScope) => [scope.kind, scope.chapter];

/**
 * Saves a finished test in one transaction: the attempt, each Quduri question's statistics and the
 * day's answer counts (skipped questions count nowhere). Saving the same `id` again changes nothing,
 * so a result screen shown twice still saves the test once. Returns the id.
 */
export async function saveAttempt(
  db: UserDb,
  attempt: NewAttempt,
  answers: readonly AnswerRecord[],
  id: string = newId(),
): Promise<string> {
  await db.transaction(async () => {
    const existing = await db.first<{ id: string }>('SELECT id FROM attempts WHERE id = ?', [id]);
    if (existing) return;
    await db.run(
      `INSERT INTO attempts (id, kind, chapter, mode, topic_ids, total, correct, wrong, skipped,
         percent, time_limit_ms, timed_out, started_at, finished_at, review)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        attempt.kind,
        attempt.chapter,
        attempt.mode,
        JSON.stringify(attempt.topicIds),
        attempt.total,
        attempt.correct,
        attempt.wrong,
        attempt.skipped,
        attempt.percent,
        attempt.timeLimitMs,
        attempt.timedOut ? 1 : 0,
        attempt.startedAt,
        attempt.finishedAt,
        attempt.review ? 1 : 0,
      ],
    );
    let answered = 0;
    let correct = 0;
    for (const answer of answers) {
      if (answer.outcome === 'skipped') continue;
      const right = answer.outcome === 'correct' ? 1 : 0;
      answered += 1;
      correct += right;
      if (answer.source !== 'quduri') continue;
      await db.run(
        `INSERT INTO question_stats
           (question_id, topic_id, answered, correct, ever_correct, last_correct, last_answered_at)
         VALUES (?, ?, 1, ?, ?, ?, ?)
         ON CONFLICT (question_id) DO UPDATE SET
           topic_id = excluded.topic_id,
           answered = answered + 1,
           correct = correct + excluded.correct,
           ever_correct = max(ever_correct, excluded.ever_correct),
           last_correct = excluded.last_correct,
           last_answered_at = excluded.last_answered_at`,
        [answer.questionId, answer.topicId, right, right, right, attempt.finishedAt],
      );
    }
    if (answered > 0)
      await db.run(
        `INSERT INTO activity_days (day, answered, correct) VALUES (?, ?, ?)
         ON CONFLICT (day) DO UPDATE SET
           answered = answered + excluded.answered, correct = correct + excluded.correct`,
        [localDay(attempt.finishedAt), answered, correct],
      );
  });
  return id;
}

/** Past tests, newest first. */
export async function listAttempts(db: UserDb, options: { limit?: number }): Promise<Attempt[]> {
  const rows = await db.all<AttemptRow>(
    `SELECT ${COLUMNS} FROM attempts ORDER BY finished_at DESC, id DESC LIMIT ?`,
    [options.limit ?? -1],
  );
  return toAttempts(rows);
}

export async function lastAttempt(db: UserDb, scope: AttemptScope): Promise<Attempt | null> {
  const rows = await db.all<AttemptRow>(
    `SELECT ${COLUMNS} FROM attempts WHERE ${scopeWhere} ORDER BY finished_at DESC, id DESC LIMIT 1`,
    scopeParams(scope),
  );
  return toAttempts(rows)[0] ?? null;
}

/** The highest score of this kind; the newest one on a tie. */
export async function bestAttempt(db: UserDb, scope: AttemptScope): Promise<Attempt | null> {
  const rows = await db.all<AttemptRow>(
    `SELECT ${COLUMNS} FROM attempts WHERE ${scopeWhere}
     ORDER BY percent DESC, finished_at DESC, id DESC LIMIT 1`,
    scopeParams(scope),
  );
  return toAttempts(rows)[0] ?? null;
}

/** The test of the same kind finished just before this one ("+10 % vs previous"). */
export async function previousAttempt(
  db: UserDb,
  scope: AttemptScope,
  beforeId: string,
): Promise<Attempt | null> {
  const rows = await db.all<AttemptRow>(
    `SELECT ${COLUMNS} FROM attempts
     WHERE ${scopeWhere} AND id != ?
       AND finished_at <= (SELECT finished_at FROM attempts WHERE id = ?)
     ORDER BY finished_at DESC, id DESC LIMIT 1`,
    [...scopeParams(scope), beforeId, beforeId],
  );
  return toAttempts(rows)[0] ?? null;
}

/** Quduri questions answered right at least once. */
export async function solvedQuestionIds(db: UserDb): Promise<Set<string>> {
  const rows = await db.all<{ id: string }>(
    'SELECT question_id AS id FROM question_stats WHERE ever_correct = 1',
    [],
  );
  return new Set(rows.map((row) => row.id));
}

/** Topic → how many of its questions are solved. */
export async function solvedByTopic(db: UserDb): Promise<Map<string, number>> {
  const rows = await db.all<{ topicId: string; solved: number }>(
    `SELECT topic_id AS topicId, count(*) AS solved FROM question_stats
     WHERE ever_correct = 1 GROUP BY topic_id`,
    [],
  );
  return new Map(rows.map((row) => [row.topicId, row.solved]));
}

/** Quduri questions whose last answer was wrong, the most recent first ("work on mistakes"). */
export async function mistakeQuestionIds(db: UserDb): Promise<string[]> {
  const rows = await db.all<{ id: string }>(
    `SELECT question_id AS id FROM question_stats WHERE last_correct = 0
     ORDER BY last_answered_at DESC, question_id`,
    [],
  );
  return rows.map((row) => row.id);
}
