import { DarkTheme, DefaultTheme, type Theme } from 'expo-router';

import { colorsFor, type ColorScheme } from './tokens';

/** Navigation (screen background, tab bar, headers) themed with the design tokens. */
export function navigationThemeFor(scheme: ColorScheme): Theme {
  const palette = colorsFor(scheme);
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: palette.primary,
      background: palette.bg,
      card: palette.surface,
      text: palette.ink,
      border: palette.line,
      notification: palette.accent,
    },
  };
}
