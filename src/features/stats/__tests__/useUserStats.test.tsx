import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { UserDbContext } from '@/db/UserDbContext';
import { memoryUserDb, type TestUserDb } from '@/test-utils/userDb';

import { useUserStats } from '../useUserStats';

let db: TestUserDb;
let appStateListener: ((state: AppStateStatus) => void) | null;
beforeEach(async () => {
  db = await memoryUserDb();
  appStateListener = null;
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    appStateListener = listener as (state: AppStateStatus) => void;
    return { remove: jest.fn() };
  });
});
afterEach(() => {
  jest.useRealTimers();
  db.close();
});

const wrapper = ({ children }: { children: ReactNode }) => (
  <UserDbContext.Provider value={db}>{children}</UserDbContext.Provider>
);

test('the figures are read again when the day turns while the app stays open (R5)', async () => {
  jest.useFakeTimers({ now: new Date(2026, 11, 10, 9, 0) });
  await db.run(
    'INSERT INTO activity_days (day, answered, correct, reading_ms) VALUES (?, 1, 1, 0)',
    ['2026-12-10'],
  );
  const { result } = await renderHook(() => useUserStats(), { wrapper });
  await waitFor(() => expect(result.current).toMatchObject({ data: { streak: 1 } }));
  // Two days later, nothing done since: the streak is over.
  jest.setSystemTime(new Date(2026, 11, 12, 8, 0));
  await act(() => appStateListener?.('active'));
  await waitFor(() => expect(result.current).toMatchObject({ data: { streak: 0 } }));
});
