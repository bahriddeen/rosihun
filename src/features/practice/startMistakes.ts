import type { Lang } from '@/content/schema/common';
import type { Question } from '@/content/schema/tests';
import type { ContentDb } from '@/content/queries';
import { getAccess, listQuestions, listTopics } from '@/content/queries';
import { lastAttempt, mistakeQuestionIds } from '@/db/attempts';
import type { UserDb } from '@/db/userDb';
import { createRng } from '@/features/fiqh/rng';
import { canAccess } from '@/features/premium/access';
import { usePractice } from '@/stores/practice';

import { quduriPracticeQuestions } from './practice';

/** A mistakes review asks at most this many questions. */
export const MISTAKES_LIMIT = 20;

/** The mistakes to review: newest first, only from open volumes, at most 20. */
export function pickMistakes(
  ids: readonly string[],
  pool: readonly Question[],
  isOpen: (volume: number) => boolean,
  limit: number = MISTAKES_LIMIT,
): Question[] {
  const byId = new Map(pool.map((question) => [question.id, question]));
  return ids
    .map((id) => byId.get(id))
    .filter((question): question is Question => question !== undefined && isOpen(question.volume))
    .slice(0, limit);
}

export type Mistakes = {
  /** At least one Quduri test has been saved (before that, Home keeps its "start a test" card). */
  attempted: boolean;
  questions: Question[];
};

/** The Quduri questions whose last answer was wrong, that the user can open now. */
export async function loadMistakes(
  userDb: UserDb,
  contentDb: ContentDb,
  premium: boolean,
): Promise<Mistakes> {
  const [lastQuduri, ids, access] = await Promise.all([
    lastAttempt(userDb, { kind: 'quduri', chapter: null }),
    mistakeQuestionIds(userDb),
    getAccess(contentDb),
  ]);
  const pool = await listQuestions(contentDb, { ids });
  const isOpen = (volume: number) =>
    canAccess(access, { kind: 'volume', volume: volume as 1 | 2 | 3 | 4 }, premium);
  return { attempted: lastQuduri !== null, questions: pickMistakes(ids, pool, isOpen) };
}

/** Starts a practice test of these mistakes; returns how many questions it asks. */
export async function startMistakes(
  contentDb: ContentDb,
  questions: readonly Question[],
  lang: Lang,
): Promise<number> {
  const topics = await listTopics(contentDb);
  const rng = createRng(Math.floor(Math.random() * 2 ** 32));
  const asked = quduriPracticeQuestions(questions, topics, lang, questions.length, rng);
  if (asked.length > 0) usePractice.getState().startQuduri(asked, { review: true });
  return asked.length;
}
