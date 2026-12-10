import { useCallback, useEffect, useState } from 'react';

import { type AttemptScope, type NewAttempt, saveAttempt } from '@/db/attempts';
import { notifyUserDataChanged, useUserDb } from '@/db/userQuery';
import { track } from '@/lib/analytics/analytics';
import { reportError } from '@/lib/reportError';
import { type PracticeSession, usePractice } from '@/stores/practice';

import { answerRecords, scorePractice } from './practice';

/** 'skipped': a test ended without a single answer is not worth keeping (0% in History, "+80%" next). */
export type SaveState = 'saving' | 'saved' | 'failed' | 'skipped';

/** Sessions being saved right now: a second result screen (or a re-render) does not save again. */
const inFlight = new Set<string>();
// Tests already counted for analytics: a second result screen for the same test saves nothing new.
const counted = new Set<string>();

export function attemptScope(session: PracticeSession): AttemptScope {
  return session.kind === 'fiqh' && session.chapter
    ? { kind: 'fiqh', chapter: session.chapter }
    : { kind: 'quduri', chapter: null };
}

function toAttempt(session: PracticeSession & { finishedAt: number }): NewAttempt {
  const score = scorePractice(session.questions, session.answers);
  return {
    ...attemptScope(session),
    mode: session.mode,
    topicIds: session.topicIds,
    total: score.total,
    correct: score.correct,
    wrong: score.wrong,
    skipped: score.skipped,
    percent: score.percent,
    timeLimitMs: session.timeLimitMs,
    timedOut: session.timedOut,
    startedAt: session.startedAt,
    finishedAt: session.finishedAt,
    review: session.review,
  };
}

/**
 * Saves a finished test to user.db once, under the session's id (saving that id again changes
 * nothing, so even two screens racing save it once). Failures are reported; the result still shows,
 * and the returned retry saves again.
 */
export function useSaveAttempt(
  session: PracticeSession & { finishedAt: number },
): [SaveState, retry: () => void] {
  const db = useUserDb();
  const markSaved = usePractice((s) => s.markSaved);
  const [failed, setFailed] = useState(false);
  // Each Retry is a new try: the effect runs again.
  const [tries, setTries] = useState(0);
  const saved = session.savedAttemptId !== null;
  // A timed-out exam counts even without answers: the time ran out on the user.
  const skipped = !session.timedOut && session.answers.every((answer) => answer === null);
  const { id } = session;
  useEffect(() => {
    // A finished session never changes; its id says which test this is (read it from the store).
    const current = usePractice.getState().session;
    if (skipped || saved || inFlight.has(id) || current?.id !== id || current.finishedAt === null)
      return;
    inFlight.add(id);
    const attempt = toAttempt({ ...current, finishedAt: current.finishedAt });
    saveAttempt(db, attempt, answerRecords(current.questions, current.answers), id)
      .then((savedId) => {
        markSaved(savedId);
        notifyUserDataChanged();
        if (counted.has(id)) return;
        counted.add(id);
        const { kind, mode, total, percent } = attempt;
        track('test_finished', { kind, mode, total, percent, review: !!attempt.review });
      })
      .catch((error: unknown) => {
        reportError(error, 'tests.save');
        setFailed(true);
      })
      .finally(() => inFlight.delete(id));
  }, [db, id, saved, skipped, markSaved, tries]);
  const retry = useCallback(() => {
    setFailed(false);
    setTries((n) => n + 1);
  }, []);
  const state: SaveState = skipped ? 'skipped' : saved ? 'saved' : failed ? 'failed' : 'saving';
  return [state, retry];
}
