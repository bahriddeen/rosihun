import { vars } from 'nativewind';
import { createContext, useMemo } from 'react';
import { View, type ViewProps } from 'react-native';

import { themeVariables, type ColorScheme } from './tokens';

/** A colour scheme forced on part of the screen; null = the app's own scheme. */
export const SchemeOverrideContext = createContext<ColorScheme | null>(null);

/**
 * Shows its children in the given colour scheme: the token classes and `useColors()` both follow it.
 * The reader uses it so its buttons stay readable on a dark page in a light app (and the other way round).
 */
export function SchemeScope({ scheme, style, ...props }: ViewProps & { scheme: ColorScheme }) {
  const themeStyle = useMemo(() => vars(themeVariables(scheme)), [scheme]);
  return (
    <SchemeOverrideContext.Provider value={scheme}>
      <View {...props} style={[themeStyle, style]} />
    </SchemeOverrideContext.Provider>
  );
}
