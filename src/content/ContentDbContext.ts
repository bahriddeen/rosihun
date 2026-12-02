import { createContext, useContext } from 'react';

import type { ContentDb } from './queries';

/**
 * The open content database. ContentProvider fills it in the app; tests pass the fixture database
 * (src/test-utils/render.tsx). Screens read content only through queries.ts with this database.
 */
export const ContentDbContext = createContext<ContentDb | null>(null);

export function useContentDb(): ContentDb {
  const db = useContext(ContentDbContext);
  if (!db) {
    throw new Error('useContentDb() was called outside ContentProvider (no content database).');
  }
  return db;
}
