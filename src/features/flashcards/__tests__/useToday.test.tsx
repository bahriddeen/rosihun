import { act, renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { useToday } from '../useToday';

let appStateListener: ((state: AppStateStatus) => void) | null;
beforeEach(() => {
  appStateListener = null;
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    appStateListener = listener as (state: AppStateStatus) => void;
    return { remove: jest.fn() };
  });
});
afterEach(() => jest.useRealTimers());

test('the phone’s local date', async () => {
  jest.useFakeTimers({ now: new Date(2026, 11, 10, 9, 30) });
  const { result } = await renderHook(() => useToday());
  expect(result.current).toBe('2026-12-10');
});

test('coming back to the app on another day gives the new date', async () => {
  jest.useFakeTimers({ now: new Date(2026, 11, 10, 23, 50) });
  const { result } = await renderHook(() => useToday());
  // The app slept in the background (timers paused) and is opened the next morning.
  jest.setSystemTime(new Date(2026, 11, 11, 8, 0));
  await act(() => appStateListener?.('active'));
  expect(result.current).toBe('2026-12-11');
});

test('left open past midnight, it turns to the next day', async () => {
  jest.useFakeTimers({ now: new Date(2026, 11, 10, 23, 59) });
  const { result } = await renderHook(() => useToday());
  await act(() => jest.advanceTimersByTime(2 * 60 * 1000));
  expect(result.current).toBe('2026-12-11');
});

test('a midnight timer that fires early (the clock was set back) waits again, then turns', async () => {
  jest.useFakeTimers({ now: new Date(2026, 11, 10, 23, 0) });
  const { result } = await renderHook(() => useToday());
  // The timer is set for midnight; the phone's clock is then put back an hour.
  jest.setSystemTime(new Date(2026, 11, 10, 22, 0));
  await act(() => jest.advanceTimersByTime(60 * 60 * 1000 + 1000)); // fires at 23:00 by the clock
  expect(result.current).toBe('2026-12-10');
  await act(() => jest.advanceTimersByTime(60 * 60 * 1000));
  expect(result.current).toBe('2026-12-11');
});
