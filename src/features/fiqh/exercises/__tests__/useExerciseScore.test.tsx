import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import * as stats from '@/db/stats';
import { exerciseResults } from '@/db/stats';
import { UserDbContext } from '@/db/UserDbContext';
import { memoryUserDb, type TestUserDb } from '@/test-utils/userDb';

import { useExerciseScore } from '../useExerciseScore';
import * as analytics from '@/lib/analytics/analytics';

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
afterEach(() => db.close());

const wrapper = ({ children }: { children: ReactNode }) => (
  <UserDbContext.Provider value={db}>{children}</UserDbContext.Provider>
);

test('the score is saved when the app goes to the background (it may be closed there)', async () => {
  const track = jest.spyOn(analytics, 'track');
  const { result } = await renderHook(() => useExerciseScore('zakat', 'truefalse'), { wrapper });
  await act(() => result.current(7));
  await act(() => appStateListener?.('background'));
  await waitFor(async () =>
    expect((await exerciseResults(db, 'zakat')).get('truefalse')).toEqual({ best: 7, last: 7 }),
  );
  expect(track).toHaveBeenCalledWith('exercise_finished', {
    chapter: 'zakat',
    exercise: 'truefalse',
    score: 7,
  });
  track.mockRestore();
});

test('playing on after coming back saves the new score when the screen closes', async () => {
  const { result, unmount } = await renderHook(() => useExerciseScore('zakat', 'truefalse'), {
    wrapper,
  });
  await act(() => result.current(7));
  await act(() => appStateListener?.('background'));
  await act(() => result.current(9));
  await unmount();
  await waitFor(async () =>
    expect((await exerciseResults(db, 'zakat')).get('truefalse')).toEqual({ best: 9, last: 9 }),
  );
});

test('a save that failed is tried again when the screen closes (R4)', async () => {
  const save = jest
    .spyOn(stats, 'saveExerciseResult')
    .mockRejectedValueOnce(new Error('disk full'));
  const { result, unmount } = await renderHook(() => useExerciseScore('zakat', 'truefalse'), {
    wrapper,
  });
  await act(() => result.current(7));
  await act(() => appStateListener?.('background'));
  await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
  await unmount();
  await waitFor(async () =>
    expect((await exerciseResults(db, 'zakat')).get('truefalse')).toEqual({ best: 7, last: 7 }),
  );
  save.mockRestore();
});
