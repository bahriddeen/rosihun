import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { getPosition } from '@/db/progress';
import { UserDbContext } from '@/db/UserDbContext';
import { useUserDataVersion } from '@/db/userQuery';
import { memoryUserDb, type TestUserDb } from '@/test-utils/userDb';

import { usePositionSaver } from '../usePositionSaver';

let db: TestUserDb;
let appStateListener: ((state: AppStateStatus) => void) | null;
beforeEach(async () => {
  jest.useFakeTimers();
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
const report = (n: number) => ({
  paragraphId: `quduri-k01-p000${n}`,
  offset: 0.1,
  progress: n / 10,
});
/** Lets the database write (a resolved promise) finish. */
const settle = () => act(async () => {});

async function renderSaver(chapterId = 'quduri-k01-1') {
  return renderHook(({ chapter }: { chapter: string }) => usePositionSaver('quduri', chapter), {
    wrapper,
    initialProps: { chapter: chapterId },
  });
}

test('ten reports within a second make one write, of the last place', async () => {
  const writes = jest.spyOn(db, 'run');
  const { result } = await renderSaver();
  for (let n = 0; n < 10; n++) await act(() => result.current(report(n)));
  expect(writes).not.toHaveBeenCalled();
  await act(async () => {
    jest.advanceTimersByTime(1000);
  });
  await settle();
  expect(writes).toHaveBeenCalledTimes(1);
  expect(await getPosition(db, 'quduri-k01-1')).toMatchObject({
    paragraphId: 'quduri-k01-p0009',
    progress: 0.9,
  });
});

test('flushes on unmount and when the app goes to the background', async () => {
  const { result, unmount } = await renderSaver();
  await act(() => result.current(report(3)));
  await act(() => appStateListener?.('background'));
  await settle();
  expect(await getPosition(db, 'quduri-k01-1')).toMatchObject({ progress: 0.3 });

  await act(() => result.current(report(5)));
  await unmount();
  await settle();
  expect(await getPosition(db, 'quduri-k01-1')).toMatchObject({ progress: 0.5 });
});

test('a chapter change saves the last place of the chapter that was left', async () => {
  const { result, rerender } = await renderSaver('quduri-k01-1');
  await act(() => result.current(report(4)));
  await rerender({ chapter: 'quduri-k02-1' });
  await settle();
  expect(await getPosition(db, 'quduri-k01-1')).toMatchObject({ progress: 0.4 });
  expect(await getPosition(db, 'quduri-k02-1')).toBeNull();
});

test('saves while reading do not make other screens read again; leaving the chapter does', async () => {
  const { result, unmount } = await renderHook(
    () => ({ save: usePositionSaver('quduri', 'quduri-k01-1'), version: useUserDataVersion() }),
    { wrapper },
  );
  const start = result.current.version;
  await act(() => result.current.save(report(2)));
  await act(async () => {
    jest.advanceTimersByTime(1000);
  });
  await settle();
  expect(await getPosition(db, 'quduri-k01-1')).toMatchObject({ progress: 0.2 });
  expect(result.current.version).toBe(start);
  await act(() => result.current.save(report(3)));
  await unmount();
  await settle();
  expect(await getPosition(db, 'quduri-k01-1')).toMatchObject({ progress: 0.3 });
});
