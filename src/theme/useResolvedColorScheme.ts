import { useColorScheme } from 'react-native';

import { useSettings } from '@/stores/settings';

import { resolveColorScheme, type ColorScheme } from './tokens';

/** The colour scheme the app shows: the app-theme setting, or the device's when it is "System". */
export function useResolvedColorScheme(): ColorScheme {
  const preference = useSettings((state) => state.theme);
  const system = useColorScheme();
  return resolveColorScheme(preference, system);
}
