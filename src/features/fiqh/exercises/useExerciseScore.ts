import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import type { FiqhChapter } from '@/content/schema/fiqh';
import { saveExerciseResult } from '@/db/stats';
import { notifyUserDataChanged, useUserDb } from '@/db/userQuery';
import { track } from '@/lib/analytics/analytics';
import { reportError } from '@/lib/reportError';

import type { ExerciseKind } from './data';

/**
 * Keeps an exercise's score for this sitting and saves it (best and last) when the screen closes, and
 * when the app goes to the background (the phone may close it there).
 * Nothing is saved when the user tried nothing: the exercise never called `record`.
 */
export function useExerciseScore(
  chapter: FiqhChapter,
  kind: ExerciseKind,
): (score: number) => void {
  const db = useUserDb();
  const score = useRef<number | null>(null);
  const saved = useRef<number | null>(null);

  const save = useCallback(() => {
    const value = score.current;
    if (value === null || value === saved.current) return;
    saved.current = value;
    saveExerciseResult(db, chapter, kind, value).then(
      () => {
        notifyUserDataChanged();
        track('exercise_finished', { chapter, exercise: kind, score: value });
      },
      (error: unknown) => {
        // Not saved after all: the next save (screen closed, app in the background) tries again.
        if (saved.current === value) saved.current = null;
        reportError(error, 'fiqh.exercise.save');
      },
    );
  }, [db, chapter, kind]);

  useEffect(() => save, [save]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') save();
    });
    return () => subscription.remove();
  }, [save]);

  return useCallback((value: number) => {
    score.current = value;
  }, []);
}
