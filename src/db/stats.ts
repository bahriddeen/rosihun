import type { FiqhChapter } from '@/content/schema/fiqh';
import { READ_THRESHOLD } from '@/features/library/readingStatus';

import { addDays, localDay, mondayOf } from './localDay';
import type { UserDb } from './userDb';

/** About two minutes of reading make a day count for the streak (PLAN.md §8 Q9). */
export const ACTIVE_READING_MS = 120_000;

export type UserStats = {
  /** Days in a row with activity, ending today (or yesterday, while today has none yet). */
  streak: number;
  /** Quduri questions answered right at least once. */
  solved: number;
  /** Right answers out of all saved answers, 0–100; null before the first answer. */
  percent: number | null;
  /** Chapters read to the end (READ_THRESHOLD). */
  lessonsRead: number;
  /** Monday to Sunday of this week. */
  week: { day: string; active: boolean }[];
  activeThisWeek: number;
  /** The local date these numbers were counted on. */
  today: string;
};

/** Adds reading time to today's total. Quiet: the caller decides when screens should read again. */
export async function addReadingTime(
  db: UserDb,
  ms: number,
  now: number = Date.now(),
): Promise<void> {
  if (!(ms > 0)) return;
  await db.run(
    `INSERT INTO activity_days (day, reading_ms) VALUES (?, ?)
     ON CONFLICT (day) DO UPDATE SET reading_ms = reading_ms + excluded.reading_ms`,
    [localDay(now), Math.round(ms)],
  );
}

/** Everything Home and Profile show about the user's activity, in a few small reads. */
export async function userStats(db: UserDb, now: number = Date.now()): Promise<UserStats> {
  const today = localDay(now);
  const days = await db.all<{ day: string; answered: number; correct: number; readingMs: number }>(
    'SELECT day, answered, correct, reading_ms AS readingMs FROM activity_days WHERE day <= ?',
    [today],
  );
  const active = new Set(
    days.filter((d) => d.answered >= 1 || d.readingMs >= ACTIVE_READING_MS).map((d) => d.day),
  );

  let streak = 0;
  let day = active.has(today) ? today : addDays(today, -1);
  while (active.has(day)) {
    streak += 1;
    day = addDays(day, -1);
  }

  const monday = mondayOf(now);
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i);
    return { day: date, active: active.has(date) };
  });

  const answered = days.reduce((sum, d) => sum + d.answered, 0);
  const correct = days.reduce((sum, d) => sum + d.correct, 0);
  const solved = await db.first<{ n: number }>(
    'SELECT count(*) AS n FROM question_stats WHERE ever_correct = 1',
    [],
  );
  const read = await db.first<{ n: number }>(
    'SELECT count(*) AS n FROM chapter_progress WHERE max_progress >= ?',
    [READ_THRESHOLD],
  );

  return {
    streak,
    solved: solved?.n ?? 0,
    percent: answered > 0 ? Math.round((correct / answered) * 100) : null,
    lessonsRead: read?.n ?? 0,
    week,
    activeThisWeek: week.filter((d) => d.active).length,
    today,
  };
}

/** Keeps a fiqh exercise's last score and its best one. */
export async function saveExerciseResult(
  db: UserDb,
  chapter: FiqhChapter,
  exercise: string,
  score: number,
  now: number = Date.now(),
): Promise<void> {
  await db.run(
    `INSERT INTO exercise_results (chapter, exercise, best, last, updated_at) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (chapter, exercise) DO UPDATE SET
       best = max(best, excluded.best), last = excluded.last, updated_at = excluded.updated_at`,
    [chapter, exercise, score, score, now],
  );
}

/** A chapter's exercises → their best and last scores. */
export async function exerciseResults(
  db: UserDb,
  chapter: FiqhChapter,
): Promise<Map<string, { best: number; last: number }>> {
  const rows = await db.all<{ exercise: string; best: number; last: number }>(
    'SELECT exercise, best, last FROM exercise_results WHERE chapter = ?',
    [chapter],
  );
  return new Map(rows.map((row) => [row.exercise, { best: row.best, last: row.last }]));
}
