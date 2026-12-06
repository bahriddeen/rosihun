import { type PropsWithChildren, useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ContentErrorScreen } from '@/content/ContentErrorScreen';
import { reportError } from '@/lib/reportError';

import { importRecentOnce } from './importRecent';
import { UserDbTooNewError } from './migrations';
import { UserDbContext } from './UserDbContext';
import { openUserDb, type UserDb } from './userDb';

type State =
  { kind: 'opening' } | { kind: 'ready'; db: UserDb } | { kind: 'failed' } | { kind: 'tooNew' };

type UserDbProviderProps = PropsWithChildren<{
  /** Called once user.db is open (true) or has failed to open (false), so the splash screen can go. */
  onSettled?: (opened: boolean) => void;
}>;

/**
 * Opens user.db (reading positions, bookmarks, highlights, notes) for the whole app. Children render
 * once it is open. If it cannot be opened, an error screen with Retry shows instead; a database from
 * a newer version of the app (a restored backup) asks for an update.
 */
export function UserDbProvider({ children, onSettled }: UserDbProviderProps) {
  const { t } = useTranslation();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<State>({ kind: 'opening' });

  useEffect(() => {
    let cancelled = false;
    openUserDb()
      .then(async (db) => {
        // "Continue reading" from before Phase 3; a failure only loses that, so the app still opens.
        await importRecentOnce(db).catch((error: unknown) =>
          reportError(error, 'userDb.importRecent'),
        );
        return db;
      })
      .then(
        (db) => {
          if (cancelled) return;
          setState({ kind: 'ready', db });
          onSettled?.(true);
        },
        (error: unknown) => {
          reportError(error, 'userDb.open');
          if (cancelled) return;
          setState(error instanceof UserDbTooNewError ? { kind: 'tooNew' } : { kind: 'failed' });
          onSettled?.(false);
        },
      );
    return () => {
      cancelled = true;
    };
  }, [attempt, onSettled]);

  const retry = useCallback(() => {
    setState({ kind: 'opening' });
    setAttempt((n) => n + 1);
  }, []);

  if (state.kind === 'failed') {
    return (
      <ContentErrorScreen
        title={t('userDb.errorTitle')}
        body={t('userDb.errorBody')}
        onRetry={retry}
      />
    );
  }
  if (state.kind === 'tooNew') {
    return <ContentErrorScreen title={t('userDb.tooNewTitle')} body={t('userDb.tooNewBody')} />;
  }
  if (state.kind === 'opening') return null;
  return <UserDbContext.Provider value={state.db}>{children}</UserDbContext.Provider>;
}

export { useUserDb } from './userQuery';
