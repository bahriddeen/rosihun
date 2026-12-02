import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { useUiLanguage } from '@/components/AppText';
import { useContentDb } from '@/content/ContentDbContext';
import { listQuestions } from '@/content/queries';
import type { Topic } from '@/content/schema/tests';
import { createRng } from '@/features/fiqh/rng';
import { quduriPracticeQuestions } from '@/features/practice/practice';
import { reportError } from '@/lib/reportError';
import { usePractice } from '@/stores/practice';

import {
  availableQuestions,
  type BuilderState,
  canStart,
  clearTopics,
  initialBuilderState,
  type QuestionCount,
  selectAllTopics,
  startCount,
  toggleTopic,
  toggleVolume,
} from './builder';

/** The builder's state and actions for the phone and tablet layouts. */
export function useBuilder(
  topics: readonly Topic[],
  params: { volume?: string; topic?: string },
  isOpen: (volume: number) => boolean,
) {
  const db = useContentDb();
  const language = useUiLanguage();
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
  const available = availableQuestions(state, topics);
  const startN = canStart(state) ? startCount(state, topics) : 0;
  return {
    state,
    available,
    startN,
    toggleVolume: (volume: number) => setState((s) => toggleVolume(s, volume, topics)),
    toggleTopic: (id: string) => setState((s) => toggleTopic(s, id, topics)),
    selectAll: (volume: number) => setState((s) => selectAllTopics(s, volume, topics)),
    clear: (volume: number) => setState((s) => clearTopics(s, volume, topics)),
    setCount: (count: QuestionCount) => setState((s) => ({ ...s, count })),
    setOnlyUnsolved: (onlyUnsolved: boolean) => setState((s) => ({ ...s, onlyUnsolved })),
    /** Picks the questions of the chosen topics and opens the practice test. */
    start: async () => {
      if (startN === 0 || starting.current) return;
      starting.current = true;
      try {
        const pool = await listQuestions(db, { topicIds: state.topicIds });
        const rng = createRng(Math.floor(Math.random() * 2 ** 32));
        const questions = quduriPracticeQuestions(pool, topics, language, startN, rng);
        if (questions.length === 0) {
          starting.current = false;
          return;
        }
        usePractice.getState().startQuduri(questions);
        router.push('/practice');
      } catch (error) {
        starting.current = false;
        reportError(error, 'tests.start');
      }
    },
  };
}

export type Builder = ReturnType<typeof useBuilder>;
