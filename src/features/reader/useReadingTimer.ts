import { useEffect } from 'react';
import { AppState } from 'react-native';

import { addReadingTime } from '@/db/stats';
import { notifyUserDataChanged, useUserDb } from '@/db/userQuery';
import { reportError } from '@/lib/reportError';

/** Saved this often while reading. */
const FLUSH_EVERY_MS = 30_000;
/** No piece counts more than this, so a phone left open on the table does not add hours. */
const MAX_PIECE_MS = 60_000;

/**
 * Adds the time the reader is open, with the app in front, to today's reading time (two minutes make
 * the day count for the streak). Saved every 30 s, when the app goes to the background and when the
 * reader closes; closing also tells Home and Profile to read their numbers again.
 */
export function useReadingTimer(active: boolean): void {
  const db = useUserDb();
  useEffect(() => {
    if (!active) return;
    let since: number | null = AppState.currentState === 'active' ? Date.now() : null;
    const flush = (): Promise<void> => {
      if (since === null) return Promise.resolve();
      const now = Date.now();
      const piece = Math.min(Math.max(0, now - since), MAX_PIECE_MS);
      since = now;
      return addReadingTime(db, piece, now).catch((error: unknown) =>
        reportError(error, 'reader.readingTime'),
      );
    };
    const timer = setInterval(() => void flush(), FLUSH_EVERY_MS);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        since ??= Date.now();
      } else {
        void flush();
        since = null;
      }
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
      // Home and Profile read again once the last piece is written.
      void flush().then(notifyUserDataChanged);
    };
  }, [active, db]);
}
