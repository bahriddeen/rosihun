import '../global.css';

import { Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme, vars } from 'nativewind';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { navigationThemeFor } from '@/theme/navigationTheme';
import { themeVariables, type ColorScheme } from '@/theme/tokens';

export default function RootLayout() {
  // NativeWind's colour scheme follows the device until the app-theme setting overrides it (Task 6).
  const { colorScheme } = useColorScheme();
  const scheme: ColorScheme = colorScheme === 'dark' ? 'dark' : 'light';

  // The CSS variables behind every colour class (`bg-surface`, `text-ink`, …) for the active scheme.
  const themeStyle = useMemo(() => vars(themeVariables(scheme)), [scheme]);
  const navigationTheme = useMemo(() => navigationThemeFor(scheme), [scheme]);

  return (
    <ThemeProvider value={navigationTheme}>
      <View style={[styles.root, themeStyle]}>
        <Stack screenOptions={{ headerShown: false }} />
      </View>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
