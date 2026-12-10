import { useSegments } from 'expo-router';
import { useEffect } from 'react';

import { trackScreen } from './analytics';

/**
 * Sends a screen view when the route changes, by its pattern (`/reader/[bookId]/[chapterId]`): Expo
 * Router's segments keep the [names] of dynamic parts, so no book, chapter or test ID is sent.
 */
export function useScreenTracking(): void {
  const segments: string[] = useSegments();
  const pattern = `/${segments.filter((segment) => !segment.startsWith('(')).join('/')}`;
  useEffect(() => {
    trackScreen(pattern);
  }, [pattern]);
}
