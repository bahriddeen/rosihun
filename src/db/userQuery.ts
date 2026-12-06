import { useCallback, useContext, useEffect, useState, useSyncExternalStore } from 'react';

import type { QueryState } from '@/content/useContentQuery';
import { reportError } from '@/lib/reportError';

import { UserDbContext } from './UserDbContext';
import type { UserDb } from './userDb';

/** The user database, for the functions in src/db. Use inside <UserDbProvider>. */
export function useUserDb(): UserDb {
  const db = useContext(UserDbContext);
  if (!db) throw new Error('useUserDb() was called outside UserDbProvider (no user database).');
  return db;
}

// A counter that goes up after every write, so screens that show user data read it again.
let version = 0;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Call after writing user data (a bookmark, a highlight, a note…): open screens read it again. */
export function notifyUserDataChanged(): void {
  version += 1;
  listeners.forEach((listener) => listener());
}

/** Goes up by one after every change to user data. */
export function useUserDataVersion(): number {
  return useSyncExternalStore(subscribe, () => version);
}

/**
 * Reads user data for a screen and tracks its state, like `useContentQuery`, but never cached: it reads
 * again whenever user data changes, keeping the old result on screen until the new one is there.
 * `key` must identify what `load` returns (e.g. `bookmarks:quduri`).
 */
export function useUserQuery<T>(key: string, load: (db: UserDb) => Promise<T>): QueryState<T> {
  const db = useUserDb();
  const dataVersion = useUserDataVersion();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{
    key: string;
    attempt: number;
    result: QueryState<T>;
  } | null>(null);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false;
    load(db).then(
      (data) => {
        if (!cancelled) setState({ key, attempt, result: { status: 'ready', data } });
      },
      (error: unknown) => {
        reportError(error, 'user.query');
        if (!cancelled) setState({ key, attempt, result: { status: 'error', retry } });
      },
    );
    return () => {
      cancelled = true;
    };
    // `load` is usually an inline function: the key and the data version say when to read again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, key, dataVersion, attempt, retry]);

  if (state?.key !== key) return { status: 'loading' };
  // Data stays on screen while it is read again; an error gives way to loading when retried.
  if (state.result.status === 'ready' || state.attempt === attempt) return state.result;
  return { status: 'loading' };
}
