import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import type { BookId } from '@/content/schema/book';
import { type ChapterPosition, savePosition } from '@/db/progress';
import { notifyUserDataChanged, useUserDb } from '@/db/userQuery';
import { reportError } from '@/lib/reportError';

/** The place the page reports while the reader scrolls. */
export type PagePosition = Pick<ChapterPosition, 'paragraphId' | 'offset' | 'progress'>;

/** The page reports its position every 250 ms while scrolling; the database gets at most one a second. */
export const SAVE_EVERY_MS = 1000;

/**
 * Saves the reading position of a chapter: the latest report at most once a second, and at once when
 * the chapter changes, the reader closes or the app goes to the background (it may be closed there).
 */
export function usePositionSaver(
  bookId: BookId,
  chapterId: string,
): (position: PagePosition) => void {
  const db = useUserDb();
  const pending = useRef<ChapterPosition | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /**
   * Saves what is waiting. Saves while reading tell no one (nothing else is on screen, and every
   * screen that shows user data would read it again each second); leaving the chapter or the app
   * does, so Home and the library show the new place.
   */
  const save = useCallback(
    (announce: boolean) => {
      if (timer.current !== null) clearTimeout(timer.current);
      timer.current = null;
      const position = pending.current;
      pending.current = null;
      if (!position) return;
      savePosition(db, position).then(
        () => {
          if (announce) notifyUserDataChanged();
        },
        (error: unknown) => reportError(error, 'reader.savePosition'),
      );
    },
    [db],
  );
  const flush = useCallback(() => save(true), [save]);
  const saveQuietly = useCallback(() => save(false), [save]);

  // On a chapter change and when the reader closes: save what is waiting.
  useEffect(() => flush, [flush, bookId, chapterId]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background' || state === 'inactive') flush();
    });
    return () => subscription.remove();
  }, [flush]);

  return useCallback(
    (position: PagePosition) => {
      pending.current = { bookId, chapterId, ...position };
      timer.current ??= setTimeout(saveQuietly, SAVE_EVERY_MS);
    },
    [bookId, chapterId, saveQuietly],
  );
}
