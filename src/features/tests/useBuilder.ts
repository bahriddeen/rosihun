import { router } from 'expo-router';
import { useState } from 'react';

import type { Topic } from '@/content/schema/tests';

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
  const [state, setState] = useState<BuilderState>(() =>
    initialBuilderState(params, topics, isOpen),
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
    // Task 10 starts the practice session here; until then the practice screen reads the choice from the link.
    start: () => {
      if (startN === 0) return;
      router.push({
        pathname: '/practice',
        params: { topics: state.topicIds.join(','), count: String(startN) },
      });
    },
  };
}

export type Builder = ReturnType<typeof useBuilder>;
