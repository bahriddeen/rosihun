import { create } from 'zustand';

import type { Lang } from '@/content/schema/common';
import type { FiqhChapter } from '@/content/schema/fiqh';
import { createRng } from '@/features/fiqh/rng';
import { fiqhPracticeQuestions } from '@/features/practice/fiqhSession';
import type { PracticeQuestion } from '@/features/practice/practice';

/**
 * The practice test in progress. Memory only: practice results are not saved in Phase 2 (history and
 * statistics arrive with the user database in Phase 4), so closing the app ends the test.
 */
export type PracticeSession = {
  kind: 'quduri' | 'fiqh';
  chapter: FiqhChapter | null;
  questions: PracticeQuestion[];
  /** The option chosen for each question; null = skipped or not reached yet. */
  answers: (number | null)[];
  index: number;
  startedAt: number;
  finishedAt: number | null;
};

type PracticeState = {
  session: PracticeSession | null;
  startQuduri: (questions: PracticeQuestion[]) => void;
  startFiqh: (
    chapter: FiqhChapter,
    keys: readonly string[],
    count: number,
    lang: Lang,
    rng?: () => number,
  ) => void;
  /** Answers the current question. The first choice stays: practice mode shows the answer at once. */
  choose: (option: number) => void;
  /** Leaves the current question unanswered and moves on (finishing after the last). */
  skip: () => void;
  /** Moves on (finishing after the last). */
  next: () => void;
  finish: () => void;
  /** A new session with the questions answered wrong or skipped. */
  reviewMistakes: () => void;
};

const randomRng = () => createRng(Math.floor(Math.random() * 2 ** 32));

function newSession(
  kind: PracticeSession['kind'],
  chapter: FiqhChapter | null,
  questions: PracticeQuestion[],
): PracticeSession {
  return {
    kind,
    chapter,
    questions,
    answers: questions.map(() => null),
    index: 0,
    startedAt: Date.now(),
    finishedAt: null,
  };
}

export const usePractice = create<PracticeState>()((set, get) => {
  /** Changes the session in progress; does nothing without one or after it finished. */
  const update = (change: (session: PracticeSession) => Partial<PracticeSession>) => {
    const session = get().session;
    if (session && session.finishedAt === null)
      set({ session: { ...session, ...change(session) } });
  };
  const advance = (session: PracticeSession): Partial<PracticeSession> =>
    session.index + 1 < session.questions.length
      ? { index: session.index + 1 }
      : { finishedAt: Date.now() };

  return {
    session: null,
    startQuduri: (questions) => set({ session: newSession('quduri', null, questions) }),
    startFiqh: (chapter, keys, count, lang, rng = randomRng()) =>
      set({
        session: newSession(
          'fiqh',
          chapter,
          fiqhPracticeQuestions(chapter, keys, lang, count, rng),
        ),
      }),
    choose: (option) =>
      update((session) => {
        if (session.answers[session.index] !== null) return {};
        const answers = session.answers.slice();
        answers[session.index] = option;
        return { answers };
      }),
    skip: () => update(advance),
    next: () => update(advance),
    finish: () => update(() => ({ finishedAt: Date.now() })),
    reviewMistakes: () => {
      const session = get().session;
      if (!session) return;
      const mistakes = session.questions.filter((q, i) => session.answers[i] !== q.answer);
      if (mistakes.length > 0)
        set({ session: newSession(session.kind, session.chapter, mistakes) });
    },
  };
});
