import { act, renderHook } from '@testing-library/react-native';

import { useSettings } from '@/stores/settings';

import { useResolvedColorScheme } from '../useResolvedColorScheme';

// In Jest the device reports a light colour scheme. (RNTL 14: renderHook and act are async.)
describe('useResolvedColorScheme', () => {
  afterEach(() => {
    useSettings.getState().setTheme('system');
  });

  test('the Dark setting wins over a light device', async () => {
    useSettings.getState().setTheme('dark');
    const { result } = await renderHook(() => useResolvedColorScheme());
    expect(result.current).toBe('dark');
  });

  test('System follows the device', async () => {
    const { result } = await renderHook(() => useResolvedColorScheme());
    expect(result.current).toBe('light');
  });

  test('changing the setting updates the screen', async () => {
    const { result } = await renderHook(() => useResolvedColorScheme());
    await act(() => useSettings.getState().setTheme('dark'));
    expect(result.current).toBe('dark');
  });
});
