import { File } from 'expo-file-system';
import {
  importDatabaseFromAssetAsync,
  type SQLiteDatabase,
  SQLiteProvider,
  useSQLiteContext,
} from 'expo-sqlite';
import { type PropsWithChildren, useCallback, useEffect, useRef, useState } from 'react';

import { reportError } from '@/lib/reportError';

import { ContentDbContext } from './ContentDbContext';
import { ContentErrorScreen } from './ContentErrorScreen';
import {
  assertContentDb,
  cleanUpContentCache,
  type ContentFiles,
  contentDbDirectory,
  contentDbFileName,
  prepareContentDb,
  removeContentDb,
} from './contentDb';
import type { ContentDb } from './queries';

// The read-only content database that ships with the app, and its version (`npm run content:db`).
const CONTENT_DB_ASSET = require('../../content/content.db') as number;
const { version } = require('../../content/content.db.version.json') as { version: string };
/** The fingerprint of the content database in this build (shown in test builds' Profile). */
export const CONTENT_DB_VERSION = version;
const DATABASE_NAME = contentDbFileName(version);

const contentFile = (name: string) => new File(contentDbDirectory(), name);

const deviceFiles: ContentFiles = {
  exists: (name) => contentFile(name).exists,
  remove: (name) => contentFile(name).delete(),
  rename: (from, to) => contentFile(from).rename(to),
  // expo-sqlite's own copy step (what SQLiteProvider's `assetSource` runs), aimed at the given name.
  importBundled: (name) =>
    importDatabaseFromAssetAsync(
      name,
      { assetId: CONTENT_DB_ASSET, forceOverwrite: true },
      contentDbDirectory().uri,
    ),
};

type ContentProviderProps = PropsWithChildren<{
  /** Called once the database is open or has failed to open, so the splash screen can go. */
  onSettled?: () => void;
}>;

/**
 * Opens content.db for the whole app. On first launch (and after an update or a cleared cache) the bundled
 * file is copied into the cache folder; afterwards it opens straight away. Children render once the
 * database is open; if it cannot be copied or opened, an error screen with a retry button shows instead.
 */
export function ContentProvider({ children, onSettled }: ContentProviderProps) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<'copying' | 'ready' | 'failed'>('copying');
  const reported = useRef(false);

  const fail = useCallback(
    (error: unknown) => {
      if (reported.current) return;
      reported.current = true;
      reportError(error, 'content.open');
      // SQLiteProvider reports errors while rendering, so the state change waits for the next tick.
      setTimeout(() => {
        setState('failed');
        onSettled?.();
      }, 0);
    },
    [onSettled],
  );

  useEffect(() => {
    prepareContentDb(DATABASE_NAME, deviceFiles).then(() => setState('ready'), fail);
  }, [attempt, fail]);

  const onInit = useCallback(async (db: SQLiteDatabase) => {
    await assertContentDb(db);
    try {
      cleanUpContentCache(DATABASE_NAME);
    } catch (error) {
      // Only leftover copies stay behind; the app works. Report it and carry on.
      reportError(error, 'content.cleanup');
    }
  }, []);

  const retry = useCallback(() => {
    try {
      removeContentDb(DATABASE_NAME, deviceFiles);
    } catch (error) {
      reportError(error, 'content.retry');
    }
    reported.current = false;
    setState('copying');
    setAttempt((n) => n + 1);
  }, []);

  if (state === 'failed') return <ContentErrorScreen onRetry={retry} />;
  if (state === 'copying') return null;
  return (
    <SQLiteProvider
      key={attempt}
      databaseName={DATABASE_NAME}
      directory={contentDbDirectory().uri}
      onInit={onInit}
      onError={fail}
    >
      <Settled onSettled={onSettled} />
      <ContentDbBridge>{children}</ContentDbBridge>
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

/** Hands expo-sqlite's open database to ContentDbContext, which screens (and tests) read it from. */
function ContentDbBridge({ children }: PropsWithChildren) {
  const db: ContentDb = useSQLiteContext();
  return <ContentDbContext.Provider value={db}>{children}</ContentDbContext.Provider>;
}

/** The content database, for the query functions in `queries.ts`. Use inside <ContentProvider>. */
export { useContentDb } from './ContentDbContext';
