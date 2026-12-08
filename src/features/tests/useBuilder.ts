import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { useUiLanguage } from '@/components/AppText';
import { useContentDb } from '@/content/ContentDbContext';
import { listQuestions } from '@/content/queries';
import type { Topic } from '@/content/schema/tests';
import { solvedByTopic, solvedQuestionIds } from '@/db/attempts';
import { useUserDb, useUserQuery } from '@/db/userQuery';
import { createRng } from '@/features/fiqh/rng';
import { quduriPracticeQuestions } from '@/features/practice/practice';
import { reportError } from '@/lib/reportError';
import { type TestMode, usePractice } from '@/stores/practice';

import {
  availableQuestions,
  type BuilderState,
  canStart,
  clearTopics,
  initialBuilderState,
  type QuestionCount,
  selectAllTopics,
  type SolvedByTopic,
  startCount,
  type TimeLimit,
  timeLimitMs,
  toggleTopic,
  toggleVolume,
} from './builder';

const NONE: SolvedByTopic = new Map();

/** The builder's state and actions for the phone and tablet layouts. */
export function useBuilder(
  topics: readonly Topic[],
  params: { volume?: string; topic?: string },
  isOpen: (volume: number) => boolean,
) {
  const db = useContentDb();
  const userDb = useUserDb();
  const language = useUiLanguage();
  const solvedState = useUserQuery('tests:solved-by-topic', solvedByTopic);
  // Until the statistics are read (or if they can't be), nothing counts as solved.
  const solved: SolvedByTopic = solvedState.status === 'ready' ? solvedState.data : NONE;
  const [failed, setFailed] = useState(false);
  // The choice for which Start found no question after all (the counts were out of date); any change
  // to the choice makes a new state object, which clears it.
  const [emptyFor, setEmptyFor] = useState<BuilderState | null>(null);
  const [state, setState] = useState<BuilderState>(() =>
    initialBuilderState(params, topics, isOpen),
  );
  // One test per tap: further taps are ignored while the questions load and the test opens, until the
  // builder shows again (back from the test) or starting failed.
  const starting = useRef(false);
  useFocusEffect(
    useCallback(() => {
      starting.current = false;
    }, []),
  );
  const available = availableQuestions(state, topics, solved);
  const empty = emptyFor === state;
  const startN = !empty && canStart(state, topics, solved) ? startCount(state, topics, solved) : 0;
  return {
    state,
    solved,
    available,
    startN,
    /** Every chosen question is solved, with "only unsolved" on (or Start found none left after all). */
    allSolved: empty || (state.onlyUnsolved && state.topicIds.length > 0 && available === 0),
    /** Loading the questions failed; the screen shows an error with Retry. */
    failed,
    dismissError: () => setFailed(false),
    toggleVolume: (volume: number) => setState((s) => toggleVolume(s, volume, topics)),
    toggleTopic: (id: string) => setState((s) => toggleTopic(s, id, topics)),
    selectAll: (volume: number) => setState((s) => selectAllTopics(s, volume, topics)),
    clear: (volume: number) => setState((s) => clearTopics(s, volume, topics)),
    setCount: (count: QuestionCount) => setState((s) => ({ ...s, count })),
    setOnlyUnsolved: (onlyUnsolved: boolean) => setState((s) => ({ ...s, onlyUnsolved })),
    setMode: (mode: TestMode) => setState((s) => ({ ...s, mode })),
    setTimeLimit: (timeLimit: TimeLimit) => setState((s) => ({ ...s, timeLimit })),
    /** Picks the questions of the chosen topics and opens the test. */
    start: async () => {
      if (startN === 0 || starting.current) return;
      starting.current = true;
      try {
        const all = await listQuestions(db, { topicIds: state.topicIds });
        const done = state.onlyUnsolved ? await solvedQuestionIds(userDb) : null;
        const pool = done ? all.filter((question) => !done.has(question.id)) : all;
        const rng = createRng(Math.floor(Math.random() * 2 ** 32));
        const questions = quduriPracticeQuestions(pool, topics, language, startN, rng);
        if (questions.length === 0) {
          starting.current = false;
          setEmptyFor(state);
          return;
        }
        usePractice.getState().startQuduri(questions, {
          mode: state.mode,
          topicIds: state.topicIds,
          timeLimitMs: timeLimitMs(state),
        });
        router.push('/practice');
      } catch (error) {
        starting.current = false;
        reportError(error, 'tests.start');
        setFailed(true);
      }
    },
  };
}

export type Builder = ReturnType<typeof useBuilder>;
