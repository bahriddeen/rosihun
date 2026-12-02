import { useContext } from 'react';
import { useColorScheme } from 'react-native';

import { useSettings } from '@/stores/settings';

import { SchemeOverrideContext } from './SchemeScope';
import { resolveColorScheme, type ColorScheme } from './tokens';

/**
 * The colour scheme the app shows: the app-theme setting, or the device's when it is "System".
 * Inside a `SchemeScope` (the reader's page colours) the scope's scheme wins.
 */
export function useResolvedColorScheme(): ColorScheme {
  const override = useContext(SchemeOverrideContext);
  const preference = useSettings((state) => state.theme);
  const system = useColorScheme();
  return override ?? resolveColorScheme(preference, system);
}
