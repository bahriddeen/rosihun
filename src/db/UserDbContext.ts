import { createContext } from 'react';

import type { UserDb } from './userDb';

/**
 * The open user database. UserDbProvider fills it in the app; tests pass an in-memory one
 * (src/test-utils/render.tsx, option `userDb`).
 */
export const UserDbContext = createContext<UserDb | null>(null);
