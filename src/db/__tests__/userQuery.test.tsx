import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { reportError } from '@/lib/reportError';
import { memoryUserDb, type TestUserDb } from '@/test-utils/userDb';

import { UserDbContext } from '../UserDbContext';
import type { UserDb } from '../userDb';
import { notifyUserDataChanged, useUserDataVersion, useUserQuery } from '../userQuery';

jest.mock('@/lib/reportError', () => ({ reportError: jest.fn() }));

let db: TestUserDb;
beforeEach(async () => {
  db = await memoryUserDb();
  jest.mocked(reportError).mockClear();
});
afterEach(() => db.close());

const wrapper = ({ children }: { children: ReactNode }) => (
  <UserDbContext.Provider value={db}>{children}</UserDbContext.Provider>
);
const countBookmarks = async (userDb: UserDb) =>
  (await userDb.first<{ n: number }>('SELECT COUNT(*) AS n FROM bookmarks', []))?.n ?? 0;
const addBookmark = (id: string) =>
  db.run("INSERT INTO bookmarks VALUES (?, 'quduri', 'quduri-k01-1', ?, 'x', 1)", [id, id]);

describe('useUserQuery', () => {
  test('loading, then ready with the data', async () => {
    const { result } = await renderHook(() => useUserQuery('bookmarks', countBookmarks), {
      wrapper,
    });
    await waitFor(() => expect(result.current).toEqual({ status: 'ready', data: 0 }));
  });

  test('after a write and notify it shows the new data without passing through loading', async () => {
    const seen: string[] = [];
    const { result } = await renderHook(
      () => {
        const state = useUserQuery('bookmarks', countBookmarks);
        seen.push(state.status === 'ready' ? `ready:${state.data}` : state.status);
        return state;
      },
      { wrapper },
    );
    await waitFor(() => expect(result.current).toEqual({ status: 'ready', data: 0 }));
    await addBookmark('b1');
    await act(async () => notifyUserDataChanged());
    await waitFor(() => expect(result.current).toEqual({ status: 'ready', data: 1 }));
    const afterFirstReady = seen.slice(seen.indexOf('ready:0'));
    expect(afterFirstReady).not.toContain('loading');
  });

  test('a failed read reports the error, and Retry reads again', async () => {
    let fail = true;
    const load = async (userDb: UserDb) => {
      if (fail) throw new Error('disk');
      return countBookmarks(userDb);
    };
    const { result } = await renderHook(() => useUserQuery('flaky', load), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(reportError).toHaveBeenCalledWith(expect.any(Error), 'user.query');
    fail = false;
    const { current } = result;
    if (current.status !== 'error') throw new Error('expected the error state');
    await act(async () => current.retry());
    await waitFor(() => expect(result.current).toEqual({ status: 'ready', data: 0 }));
  });

  test('the data version goes up on every change', async () => {
    const { result } = await renderHook(() => useUserDataVersion());
    const before = result.current;
    await act(async () => notifyUserDataChanged());
    expect(result.current).toBe(before + 1);
  });
});
