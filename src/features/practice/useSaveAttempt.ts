import { useEffect, useState } from 'react';

import { type AttemptScope, type NewAttempt, saveAttempt } from '@/db/attempts';
import { notifyUserDataChanged, useUserDb } from '@/db/userQuery';
import { reportError } from '@/lib/reportError';
import { type PracticeSession, usePractice } from '@/stores/practice';

import { answerRecords, scorePractice } from './practice';

export type SaveState = 'saving' | 'saved' | 'failed';

/** Sessions being saved right now: a second result screen (or a re-render) does not save again. */
const inFlight = new Set<string>();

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
  };
}

/**
 * Saves a finished test to user.db once, under the session's id (saving that id again changes
 * nothing, so even two screens racing save it once). Failures are reported; the result still shows.
 */
export function useSaveAttempt(session: PracticeSession & { finishedAt: number }): SaveState {
  const db = useUserDb();
  const markSaved = usePractice((s) => s.markSaved);
  const [failed, setFailed] = useState(false);
  const saved = session.savedAttemptId !== null;
  const { id } = session;
  useEffect(() => {
    // A finished session never changes; its id says which test this is (read it from the store).
    const current = usePractice.getState().session;
    if (saved || inFlight.has(id) || current?.id !== id || current.finishedAt === null) return;
    inFlight.add(id);
    saveAttempt(
      db,
      toAttempt({ ...current, finishedAt: current.finishedAt }),
      answerRecords(current.questions, current.answers),
      id,
    )
      .then((savedId) => {
        markSaved(savedId);
        notifyUserDataChanged();
      })
      .catch((error: unknown) => {
        reportError(error, 'tests.save');
        setFailed(true);
      })
      .finally(() => inFlight.delete(id));
  }, [db, id, saved, markSaved]);
  return saved ? 'saved' : failed ? 'failed' : 'saving';
}
