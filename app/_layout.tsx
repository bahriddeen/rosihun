import '../global.css';

import * as Sentry from '@sentry/react-native';
import { useFonts } from 'expo-font';
import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { vars } from 'nativewind';
import { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { bootstrap } from '@/lib/bootstrap';
import { reportError } from '@/lib/reportError';
import { initSentry } from '@/lib/sentry';
import { fontAssets } from '@/theme/fonts';
import { navigationThemeFor } from '@/theme/navigationTheme';
import { themeVariables } from '@/theme/tokens';
import { useResolvedColorScheme } from '@/theme/useResolvedColorScheme';

// Error reporting starts first, so problems during startup are captured too.
initSentry();

// Keep the splash screen up until the fonts are ready.
SplashScreen.preventAutoHideAsync().catch((error: unknown) => reportError(error, 'splash'));

// Language, saved app theme and layout direction are set before the first render.
bootstrap();

function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);

  // The app-theme setting (System / Light / Dark) resolved against the device's scheme.
  // bootstrap() also passes the setting to NativeWind, so native pickers and alerts match.
  const scheme = useResolvedColorScheme();

  // The CSS variables behind every colour class (`bg-surface`, `text-ink`, …) for the active scheme.
  const themeStyle = useMemo(() => vars(themeVariables(scheme)), [scheme]);
  const navigationTheme = useMemo(() => navigationThemeFor(scheme), [scheme]);

  useEffect(() => {
    if (fontError) {
      // The app still works with system fonts; report and carry on.
      reportError(fontError, 'fonts');
    }
    if (fontsLoaded || fontError) {
      SplashScreen.hide();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <ThemeProvider value={navigationTheme}>
      <View style={[styles.root, themeStyle]}>
        <Stack screenOptions={{ headerShown: false }} />
      </View>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
    </ThemeProvider>
  );
}

// Sentry.wrap catches render errors and adds touch breadcrumbs.
export default Sentry.wrap(RootLayout);

const styles = StyleSheet.create({
  root: { flex: 1 },
});
