import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { localDay } from '@/db/localDay';
import * as stats from '@/db/stats';
import * as userQuery from '@/db/userQuery';
import { UserDbContext } from '@/db/UserDbContext';
import { memoryUserDb, type TestUserDb } from '@/test-utils/userDb';

import { useReadingTimer } from '../useReadingTimer';

let db: TestUserDb;
let listeners: ((state: AppStateStatus) => void)[];
const START = new Date(2026, 11, 7, 10, 0).getTime();
const ORIGINAL_STATE = Object.getOwnPropertyDescriptor(AppState, 'currentState');

beforeEach(async () => {
  db = await memoryUserDb();
  listeners = [];
  jest.useFakeTimers({ now: START });
  // Jest's React Native mock has no real app state: the app is in front.
  Object.defineProperty(AppState, 'currentState', { value: 'active', configurable: true });
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    listeners.push(listener);
    return { remove: () => undefined } as ReturnType<typeof AppState.addEventListener>;
  });
});
afterEach(() => {
  if (ORIGINAL_STATE) Object.defineProperty(AppState, 'currentState', ORIGINAL_STATE);
  jest.useRealTimers();
  jest.restoreAllMocks();
  db.close();
});

const wrapper = ({ children }: { children: ReactNode }) => (
  <UserDbContext.Provider value={db}>{children}</UserDbContext.Provider>
);
const readingMs = async () =>
  (
    await db.first<{ reading_ms: number }>('SELECT reading_ms FROM activity_days WHERE day = ?', [
      localDay(START),
    ])
  )?.reading_ms ?? 0;
const advance = async (ms: number) => {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
};

test('time with the reader open is saved every 30 s and when it closes', async () => {
  const view = await renderHook(() => useReadingTimer(true), { wrapper });
  await advance(70_000);
  expect(await readingMs()).toBe(60_000);
  await view.unmount();
  expect(await readingMs()).toBe(70_000);
});

test('a piece counts at most 60 s (a phone left open on the table)', async () => {
  await renderHook(() => useReadingTimer(true), { wrapper });
  jest.setSystemTime(START + 10 * 60_000); // the timers did not run for ten minutes
  await advance(30_000);
  expect(await readingMs()).toBe(60_000);
});

test('the background stops the count; coming back starts it again', async () => {
  const view = await renderHook(() => useReadingTimer(true), { wrapper });
  await advance(20_000);
  await act(async () => listeners.forEach((listener) => listener('background')));
  expect(await readingMs()).toBe(20_000);
  await advance(5 * 60_000);
  expect(await readingMs()).toBe(20_000);
  await act(async () => listeners.forEach((listener) => listener('active')));
  await advance(25_000); // back at 5:20; the 5:30 save adds 10 s
  expect(await readingMs()).toBe(30_000);
  await view.unmount(); // closed at 5:45: 15 s more
  expect(await readingMs()).toBe(45_000);
});

test('nothing is counted while not active', async () => {
  const view = await renderHook(() => useReadingTimer(false), { wrapper });
  await advance(90_000);
  await view.unmount();
  expect(await readingMs()).toBe(0);
});

test('closing the reader tells the screens only after the time is written', async () => {
  let finishWrite: () => void = () => undefined;
  jest
    .spyOn(stats, 'addReadingTime')
    .mockImplementation(() => new Promise<void>((resolve) => (finishWrite = resolve)));
  const notify = jest.spyOn(userQuery, 'notifyUserDataChanged');
  const view = await renderHook(() => useReadingTimer(true), { wrapper });
  await advance(10_000);
  await view.unmount();
  expect(notify).not.toHaveBeenCalled();
  await act(async () => finishWrite());
  expect(notify).toHaveBeenCalledTimes(1);
});
