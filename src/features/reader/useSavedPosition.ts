import { useEffect, useState } from 'react';

import { getPosition, type SavedPosition } from '@/db/progress';
import { useUserDb } from '@/db/userQuery';
import { reportError } from '@/lib/reportError';

/** The saved place of a chapter: `undefined` while it is read, `null` when there is none. */
export type SavedPlace = SavedPosition | null | undefined;

/**
 * Reads the saved place of a chapter once, when the chapter opens. Unlike `useUserQuery` it does not
 * read again when user data changes: the reader saves its place while scrolling, and those saves must
 * not reload the chapter. A failed read opens the chapter at the top (reading matters more).
 */
export function useSavedPosition(chapterId: string): SavedPlace {
  const db = useUserDb();
  const [read, setRead] = useState<{ chapterId: string; place: SavedPosition | null } | null>(null);

  useEffect(() => {
    let cancelled = false;
    getPosition(db, chapterId).then(
      (place) => {
        if (!cancelled) setRead({ chapterId, place });
      },
      (error: unknown) => {
        reportError(error, 'reader.readPosition');
        if (!cancelled) setRead({ chapterId, place: null });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [db, chapterId]);

  return read?.chapterId === chapterId ? read.place : undefined;
}
