import type { FiqhChapter } from '@/content/schema/fiqh';
import type { ExerciseKind } from '@/features/fiqh/exercises/data';
import type { Language } from '@/lib/i18n/languages';

/**
 * Every usage event the app may send, with its properties. Numbers, true / false and fixed words only:
 * never free text, IDs or anything the user wrote, so an event can't say who someone is.
 */
export type AnalyticsEvents = {
  test_finished: {
    kind: 'quduri' | 'fiqh';
    mode: 'practice' | 'exam';
    total: number;
    percent: number;
    /** A "review mistakes" round. */
    review: boolean;
  };
  /** `score`: the exercise's own score (a percent, or a count of rounds for matching). */
  exercise_finished: { chapter: FiqhChapter; exercise: ExerciseKind; score: number };
  /** One flashcard review sitting: how many cards were answered Know and Again. */
  flashcards_reviewed: { know: number; again: number };
  highlight_saved: { note: boolean };
  /** The share sheet opened with the file: the phone doesn't tell whether it was then saved. */
  backup_shared: Record<string, never>;
  backup_restored: { mode: 'merge' | 'replace' };
  /** A finished Premium purchase (a cancel is not one). */
  premium_purchase: { result: 'bought' | 'pending' | 'failed' };
  premium_restore: { found: boolean };
  reminder_set: { hour: number };
  reminder_off: Record<string, never>;
  language_changed: { language: Language };
};
