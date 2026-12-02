import { useCallback, useEffect, useState } from 'react';

import { reportError } from '@/lib/reportError';

import { useContentDb } from './ContentDbContext';
import type { ContentDb } from './queries';

export type QueryState<T> = { status: 'loading' } | { status: 'error'; retry: () => void } | { status: 'ready'; data: T };

/**
 * Results by key, for the whole session: the book content never changes while the app runs, so a screen
 * opened a second time shows at once. Errors are never cached, so "Try again" really tries again.
 */
const cache = new Map<string, unknown>();

/** For tests: forget every cached result. */
export function clearContentQueryCache(): void {
  cache.clear();
}

/**
 * Reads content for a screen and tracks its state. `key` must identify what `load` returns (e.g.
 * `library` or `chapter:quduri-k01-1`); two screens using the same key share one result.
 */
export function useContentQuery<T>(key: string, load: (db: ContentDb) => Promise<T>): QueryState<T> {
  const db = useContentDb();
  const [attempt, setAttempt] = useState(0);
  // The result of one attempt for one key; any other key or attempt is still loading.
  const [state, setState] = useState<{ key: string; attempt: number; result: QueryState<T> } | null>(null);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    if (cache.has(key)) return;
    let cancelled = false;
    load(db).then(
      (data) => {
        cache.set(key, data);
        if (!cancelled) setState({ key, attempt, result: { status: 'ready', data } });
      },
      (error: unknown) => {
        reportError(error, 'content.query');
        if (!cancelled) setState({ key, attempt, result: { status: 'error', retry } });
      },
    );
    return () => {
      cancelled = true;
    };
    // `load` is usually an inline function: the key says when the data changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, key, attempt, retry]);

  if (cache.has(key)) return { status: 'ready', data: cache.get(key) as T };
  if (state?.key === key && state.attempt === attempt) return state.result;
  return { status: 'loading' };
}
