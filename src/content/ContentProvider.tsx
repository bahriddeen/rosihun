import { type SQLiteDatabase, SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { type PropsWithChildren, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { reportError } from '@/lib/reportError';

import manifest from '../../content/manifest.json';
import { ContentErrorScreen } from './ContentErrorScreen';
import { cleanUpContentCache, contentDbDirectory, contentDbFileName } from './contentDb';
import type { ContentDb } from './queries';

// The read-only content database that ships with the app (`npm run content:build` / `npm run content:db`).
const CONTENT_DB_ASSET = require('../../content/content.db') as number;
const DATABASE_NAME = contentDbFileName(manifest.contentVersion);

type ContentProviderProps = PropsWithChildren<{
  /** Called once the database is open or has failed to open, so the splash screen can go. */
  onSettled?: () => void;
}>;

/**
 * Opens content.db for the whole app. On first launch (and after an update or a cleared cache) expo-sqlite
 * copies the bundled file into the cache folder; afterwards it opens straight away. Children render once
 * the database is open; if it cannot be opened, an error screen with a retry button shows instead.
 */
export function ContentProvider({ children, onSettled }: ContentProviderProps) {
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const reported = useRef(false);
  const directory = useMemo(() => contentDbDirectory().uri, []);

  const onInit = useCallback(async (_db: SQLiteDatabase) => {
    try {
      cleanUpContentCache(DATABASE_NAME);
    } catch (error) {
      // Only leftover copies stay behind; the app works. Report it and carry on.
      reportError(error, 'content.cleanup');
    }
  }, []);

  // SQLiteProvider calls this while rendering, so the state change waits for the next tick.
  const onError = useCallback(
    (error: Error) => {
      if (reported.current) return;
      reported.current = true;
      reportError(error, 'content.open');
      setTimeout(() => {
        setFailed(true);
        onSettled?.();
      }, 0);
    },
    [onSettled],
  );

  const retry = useCallback(() => {
    reported.current = false;
    setFailed(false);
    setAttempt((n) => n + 1);
  }, []);

  if (failed) return <ContentErrorScreen onRetry={retry} />;
  return (
    <SQLiteProvider
      key={attempt}
      databaseName={DATABASE_NAME}
      directory={directory}
      assetSource={{ assetId: CONTENT_DB_ASSET }}
      onInit={onInit}
      onError={onError}
    >
      <Settled onSettled={onSettled} />
      {children}
    </SQLiteProvider>
  );
}

/** Mounted only once the database is open. */
function Settled({ onSettled }: { onSettled?: () => void }) {
  useEffect(() => {
    onSettled?.();
  }, [onSettled]);
  return null;
}

/** The content database, for the query functions in `queries.ts`. Use inside <ContentProvider>. */
export function useContentDb(): ContentDb {
  return useSQLiteContext();
}
