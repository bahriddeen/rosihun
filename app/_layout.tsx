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
import { UserDbProvider } from '@/db/UserDbProvider';
import { playIntroSound } from '@/features/intro/introSound';
import { useReminderSync } from '@/features/reminder/useReminderSync';
import { startPurchases } from '@/features/premium/purchases';
import { startAnalytics } from '@/lib/analytics/analytics';
import { useScreenTracking } from '@/lib/analytics/useScreenTracking';
import { bootstrap } from '@/lib/bootstrap';
import { reportError } from '@/lib/reportError';
import { AppStack } from '@/navigation/AppStack';
import { initSentry } from '@/lib/sentry';
import { useSettings } from '@/stores/settings';
import { fontAssets } from '@/theme/fonts';
import { navigationThemeFor } from '@/theme/navigationTheme';
import { themeVariables } from '@/theme/tokens';
import { useResolvedColorScheme } from '@/theme/useResolvedColorScheme';

// Error reporting starts first, so problems during startup are captured too.
initSentry();

// Keep the splash screen up until the fonts and both databases are ready.
SplashScreen.preventAutoHideAsync().catch((error: unknown) => reportError(error, 'splash'));

// Language, saved app theme and layout direction are set before the first render.
bootstrap();

function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const fontsSettled = fontsLoaded || fontError !== null;
  const [contentSettled, setContentSettled] = useState(false);
  const onContentSettled = useCallback(() => setContentSettled(true), []);
  // user.db opens first (a few milliseconds); content.db opens once it is there.
  const [userDb, setUserDb] = useState<'opening' | 'open' | 'failed'>('opening');
  const onUserDbSettled = useCallback(
    (opened: boolean) => setUserDb(opened ? 'open' : 'failed'),
    [],
  );
  const databasesSettled = userDb === 'failed' || (userDb === 'open' && contentSettled);

  // The app-theme setting (System / Light / Dark) resolved against the device's scheme.
  // bootstrap() also passes the setting to NativeWind, so native pickers and alerts match.
  const scheme = useResolvedColorScheme();

  // The CSS variables behind every colour class (`bg-surface`, `text-ink`, …) for the active scheme.
  const themeStyle = useMemo(() => vars(themeVariables(scheme)), [scheme]);
  const navigationTheme = useMemo(() => navigationThemeFor(scheme), [scheme]);

  // The daily reminder follows its setting and the language.
  useReminderSync();

  // Anonymous usage counts (release builds with a PostHog key, while the Profile switch is on).
  useEffect(() => startAnalytics(), []);

  // Premium purchases (RevenueCat), when this build has a key; the bought state is remembered offline.
  useEffect(() => startPurchases(), []);
  useScreenTracking();

  useEffect(() => {
    if (fontError) {
      // The app still works with system fonts; report and carry on.
      reportError(fontError, 'fonts');
    }
  }, [fontError]);

  useEffect(() => {
    if (fontsSettled && databasesSettled) {
      SplashScreen.hide();
      // Once per app start, while Profile → "Kiriş ovozi" is on.
      if (useSettings.getState().introSound) void playIntroSound();
    }
  }, [fontsSettled, databasesSettled]);

  return (
    <ThemeProvider value={navigationTheme}>
      <View style={[styles.root, themeStyle]}>
        {/* The databases open while the fonts load; screens appear once all are ready. */}
        <UserDbProvider onSettled={onUserDbSettled}>
          <ContentProvider onSettled={onContentSettled}>
            {fontsSettled ? <AppStack /> : null}
          </ContentProvider>
        </UserDbProvider>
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
