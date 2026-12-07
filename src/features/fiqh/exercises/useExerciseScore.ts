import { useCallback, useEffect, useRef } from 'react';

import type { FiqhChapter } from '@/content/schema/fiqh';
import { saveExerciseResult } from '@/db/stats';
import { notifyUserDataChanged, useUserDb } from '@/db/userQuery';
import { reportError } from '@/lib/reportError';

import type { ExerciseKind } from './data';

/**
 * Keeps an exercise's score for this sitting and saves it (best and last) when the screen closes.
 * Nothing is saved when the user tried nothing: the exercise never called `record`.
 */
export function useExerciseScore(
  chapter: FiqhChapter,
  kind: ExerciseKind,
): (score: number) => void {
  const db = useUserDb();
  const score = useRef<number | null>(null);
  useEffect(
    () => () => {
      const value = score.current;
      if (value === null) return;
      saveExerciseResult(db, chapter, kind, value).then(notifyUserDataChanged, (error: unknown) =>
        reportError(error, 'fiqh.exercise.save'),
      );
    },
    [db, chapter, kind],
  );
  return useCallback((value: number) => {
    score.current = value;
  }, []);
}
