import { create } from 'zustand';

import type { Lang } from '@/content/schema/common';
import type { FiqhChapter } from '@/content/schema/fiqh';
import { newId } from '@/db/ids';
import { randomRng } from '@/features/fiqh/rng';
import { fiqhPracticeQuestions } from '@/features/practice/fiqhSession';
import type { PracticeQuestion } from '@/features/practice/practice';

export type TestMode = 'practice' | 'exam';

/**
 * The test in progress, in memory: closing the app ends it. The result screen saves it to user.db
 * once it has finished (src/features/practice/useSaveAttempt.ts).
 *
 * Practice shows each answer at once and keeps the first choice. An exam shows nothing until the end:
 * answers can be changed, questions flagged and visited in any order, and a time limit can end it.
 */
export type PracticeSession = {
  /** Also the saved attempt's id, so the same test is never saved twice. */
  id: string;
  kind: 'quduri' | 'fiqh';
  chapter: FiqhChapter | null;
  mode: TestMode;
  /** The topics chosen in the builder, in order. */
  topicIds: string[];
  questions: PracticeQuestion[];
  /** The option chosen for each question; null = skipped or not reached yet. */
  answers: (number | null)[];
  /** "Come back later" marks (exam). */
  flags: boolean[];
  index: number;
  /** Null = no time limit. */
  timeLimitMs: number | null;
  startedAt: number;
  finishedAt: number | null;
  /** The exam ended because its time ran out. */
  timedOut: boolean;
  /** Set once the finished test is in user.db. */
  savedAttemptId: string | null;
  /** A "review mistakes" round: saved, but left out of best, last and "vs previous". */
  review: boolean;
};

export type QuduriOptions = {
  mode: TestMode;
  topicIds: string[];
  timeLimitMs: number | null;
  review: boolean;
};

type PracticeState = {
  session: PracticeSession | null;
  /** Options left out: a practice test over the questions' own topics, no time limit, no review. */
  startQuduri: (questions: PracticeQuestion[], options?: Partial<QuduriOptions>) => void;
  startFiqh: (
    chapter: FiqhChapter,
    keys: readonly string[],
    count: number,
    lang: Lang,
    rng?: () => number,
  ) => void;
  /** Answers the current question: practice keeps the first choice, an exam the last one. */
  answer: (option: number) => void;
  /** The same as `answer` (the name the Phase 2 screens use). */
  choose: (option: number) => void;
  /** Leaves the current question unanswered and moves on (practice finishes after the last). */
  skip: () => void;
  /** Moves on; practice finishes after the last question, an exam stays there until Finish. */
  next: () => void;
  /** Goes back one question (exam). */
  previous: () => void;
  /** Opens any question (exam). */
  goTo: (index: number) => void;
  toggleFlag: () => void;
  /** Ends an exam whose time has run out; call it every second and when the app comes back. */
  tick: (now?: number) => void;
  finish: () => void;
  /** The finished session with this id is in user.db (ignored for any other session). */
  markSaved: (attemptId: string) => void;
  /** Throws the test away (the user left it). */
  discard: () => void;
  /** A new practice session with the questions answered wrong or skipped. */
  reviewMistakes: () => void;
};

const uniqueTopics = (questions: readonly PracticeQuestion[]) => [
  ...new Set(questions.map((q) => q.topic.id)),
];

function newSession(
  kind: PracticeSession['kind'],
  chapter: FiqhChapter | null,
  questions: PracticeQuestion[],
  options: QuduriOptions,
): PracticeSession {
  return {
    id: newId(),
    kind,
    chapter,
    mode: options.mode,
    topicIds: options.topicIds,
    questions,
    answers: questions.map(() => null),
    flags: questions.map(() => false),
    index: 0,
    timeLimitMs: options.timeLimitMs,
    startedAt: Date.now(),
    finishedAt: null,
    timedOut: false,
    savedAttemptId: null,
    review: options.review,
  };
}

/** Time left in an exam with a limit (never below 0); null without a limit. */
export function remainingMs(session: PracticeSession, now: number = Date.now()): number | null {
  if (session.timeLimitMs === null) return null;
  const end = session.finishedAt ?? now;
  return Math.max(0, session.startedAt + session.timeLimitMs - end);
}

export const usePractice = create<PracticeState>()((set, get) => {
  /** Changes the session in progress; does nothing without one or after it finished. */
  const update = (change: (session: PracticeSession) => Partial<PracticeSession>) => {
    const session = get().session;
    if (!session || session.finishedAt !== null) return;
    const changes = change(session);
    // An empty change (a clock tick without a time limit…) keeps the same object, so screens don't redraw.
    if (Object.keys(changes).length > 0) set({ session: { ...session, ...changes } });
  };
  const advance = (session: PracticeSession): Partial<PracticeSession> => {
    if (session.index + 1 < session.questions.length) return { index: session.index + 1 };
    return session.mode === 'exam' ? {} : { finishedAt: Date.now() };
  };
  const answer = (option: number) =>
    update((session) => {
      if (session.mode === 'practice' && session.answers[session.index] !== null) return {};
      const answers = session.answers.slice();
      answers[session.index] = option;
      return { answers };
    });

  return {
    session: null,
    startQuduri: (questions, options) =>
      set({
        session: newSession('quduri', null, questions, {
          mode: 'practice',
          topicIds: uniqueTopics(questions),
          timeLimitMs: null,
          review: false,
          ...options,
        }),
      }),
    startFiqh: (chapter, keys, count, lang, rng = randomRng()) =>
      set({
        session: newSession(
          'fiqh',
          chapter,
          fiqhPracticeQuestions(chapter, keys, lang, count, rng),
          {
            mode: 'practice',
            topicIds: [...keys],
            timeLimitMs: null,
            review: false,
          },
        ),
      }),
    answer,
    choose: answer,
    skip: () => update(advance),
    next: () => update(advance),
    previous: () => update((session) => ({ index: Math.max(0, session.index - 1) })),
    goTo: (index) =>
      update((session) =>
        session.mode === 'exam' &&
        index !== session.index &&
        index >= 0 &&
        index < session.questions.length
          ? { index }
          : {},
      ),
    toggleFlag: () =>
      update((session) => {
        const flags = session.flags.slice();
        flags[session.index] = !flags[session.index];
        return { flags };
      }),
    tick: (now = Date.now()) =>
      update((session) => {
        if (session.timeLimitMs === null) return {};
        const end = session.startedAt + session.timeLimitMs;
        return now >= end ? { finishedAt: end, timedOut: true } : {};
      }),
    finish: () => update(() => ({ finishedAt: Date.now() })),
    markSaved: (attemptId) => {
      // Attempts are saved under their session's id; a newer test is left alone.
      const session = get().session;
      if (session?.id === attemptId) set({ session: { ...session, savedAttemptId: attemptId } });
    },
    discard: () => set({ session: null }),
    reviewMistakes: () => {
      const session = get().session;
      if (!session) return;
      const mistakes = session.questions.filter((q, i) => session.answers[i] !== q.answer);
      if (mistakes.length > 0)
        set({
          session: newSession(session.kind, session.chapter, mistakes, {
            mode: 'practice',
            topicIds: session.topicIds,
            timeLimitMs: null,
            review: true,
          }),
        });
    },
  };
});
