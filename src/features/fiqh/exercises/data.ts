import type { FiqhChapter } from '@/content/schema/fiqh';

/** A fiqh chapter's exercises (Q-Mashqlar.dc.html). */
export type ExerciseKind =
  'workshop' | 'rulings' | 'matching' | 'sorting' | 'truefalse' | 'flashcards' | 'competition';

export const EXERCISE_KINDS: readonly ExerciseKind[] = [
  'workshop',
  'rulings',
  'matching',
  'sorting',
  'truefalse',
  'flashcards',
  'competition',
];

const SHARED: readonly ExerciseKind[] = [
  'matching',
  'sorting',
  'truefalse',
  'flashcards',
  'competition',
];

/** Najasat has nothing to count: its first exercise is the three imams' rulings table instead. */
export function exercisesOf(chapter: FiqhChapter): ExerciseKind[] {
  return [chapter === 'najasat' ? 'rulings' : 'workshop', ...SHARED];
}

export function isExerciseKind(value: unknown): value is ExerciseKind {
  return typeof value === 'string' && (EXERCISE_KINDS as readonly string[]).includes(value);
}
