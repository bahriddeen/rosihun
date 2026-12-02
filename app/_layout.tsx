import '../global.css';

import * as Sentry from '@sentry/react-native';
import { useFonts } from 'expo-font';
import { ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { vars } from 'nativewind';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ContentProvider } from '@/content/ContentProvider';
import { bootstrap } from '@/lib/bootstrap';
import { reportError } from '@/lib/reportError';
import { AppStack } from '@/navigation/AppStack';
import { initSentry } from '@/lib/sentry';
import { fontAssets } from '@/theme/fonts';
import { navigationThemeFor } from '@/theme/navigationTheme';
import { themeVariables } from '@/theme/tokens';
import { useResolvedColorScheme } from '@/theme/useResolvedColorScheme';

// Error reporting starts first, so problems during startup are captured too.
initSentry();

// Keep the splash screen up until the fonts and the content database are ready.
SplashScreen.preventAutoHideAsync().catch((error: unknown) => reportError(error, 'splash'));

// Language, saved app theme and layout direction are set before the first render.
bootstrap();

function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const fontsSettled = fontsLoaded || fontError !== null;
  const [contentSettled, setContentSettled] = useState(false);
  const onContentSettled = useCallback(() => setContentSettled(true), []);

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
  }, [fontError]);

  useEffect(() => {
    if (fontsSettled && contentSettled) {
      SplashScreen.hide();
    }
  }, [fontsSettled, contentSettled]);

  return (
    <ThemeProvider value={navigationTheme}>
      <View style={[styles.root, themeStyle]}>
        {/* The content database opens while the fonts load; screens appear once both are ready. */}
        <ContentProvider onSettled={onContentSettled}>
          {fontsSettled ? <AppStack /> : null}
        </ContentProvider>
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
