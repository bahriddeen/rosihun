import type { ConfigContext, ExpoConfig } from 'expo/config';
import { type ConfigPlugin, withAndroidManifest } from 'expo/config-plugins';

/**
 * One app, three installable variants. EAS sets APP_VARIANT per build profile (eas.json),
 * so the dev build installs next to the store app instead of replacing it.
 */
export const APP_VARIANTS = ['development', 'preview', 'production'] as const;
export type AppVariant = (typeof APP_VARIANTS)[number];

const APP_IDS: Record<AppVariant, string> = {
  development: 'app.rosihun.dev',
  preview: 'app.rosihun.preview',
  production: 'app.rosihun',
};

const APP_NAMES: Record<AppVariant, string> = {
  development: 'Rosihun (Dev)',
  preview: 'Rosihun (Preview)',
  production: 'Rosihun',
};

/** The Expo (EAS) project @bahriddenn/rosihun — created with `eas init`. */
const EAS_PROJECT_ID = '94b7f5b4-d1d7-4264-b295-81b0f024d1c4';

function isAppVariant(value: string): value is AppVariant {
  return (APP_VARIANTS as readonly string[]).includes(value);
}

/** Unknown values throw: a typo in eas.json must never produce a store build with the wrong ID. */
function readVariant(): AppVariant {
  const raw = process.env.APP_VARIANT ?? 'development';
  if (!isAppVariant(raw)) {
    throw new Error(`Unknown APP_VARIANT "${raw}". Use one of: ${APP_VARIANTS.join(', ')}.`);
  }
  return raw;
}

/**
 * Expo's default `singleTask` makes Android drop a purchase when the buyer switches to a banking app to
 * confirm it (RevenueCat's warning). `singleTop` keeps deep links working: check them after SDK upgrades,
 * because Expo's scheme plugin looks for `singleTask` (the scheme filters are already in place here).
 */
const withSingleTopActivity: ConfigPlugin = (config) =>
  withAndroidManifest(config, (mod) => {
    for (const activity of mod.modResults.manifest.application?.[0]?.activity ?? []) {
      if (activity.$['android:name'] === '.MainActivity')
        activity.$['android:launchMode'] = 'singleTop';
    }
    return mod;
  });

export default ({ config }: ConfigContext): ExpoConfig => {
  const variant = readVariant();

  return withSingleTopActivity({
    ...config,
    owner: 'bahriddenn',
    name: APP_NAMES[variant],
    slug: 'rosihun',
    scheme:
      variant === 'production'
        ? 'rosihun'
        : `rosihun-${variant === 'development' ? 'dev' : variant}`,
    version: '0.1.0',
    orientation: 'default',
    icon: './assets/icon.png',
    userInterfaceStyle: 'automatic',
    ios: {
      bundleIdentifier: APP_IDS[variant],
      supportsTablet: true,
    },
    android: {
      package: APP_IDS[variant],
      allowBackup: true,
      // From Expo's template, unused here: drawing over other apps, and old-style storage access (the
      // backup file goes through the system's share sheet and file picker, which need no permission).
      blockedPermissions: [
        'android.permission.SYSTEM_ALERT_WINDOW',
        'android.permission.READ_EXTERNAL_STORAGE',
        'android.permission.WRITE_EXTERNAL_STORAGE',
      ],
      adaptiveIcon: {
        backgroundColor: '#E6F4FE',
        foregroundImage: './assets/android-icon-foreground.png',
        backgroundImage: './assets/android-icon-background.png',
        monochromeImage: './assets/android-icon-monochrome.png',
      },
      predictiveBackGestureEnabled: false,
    },
    runtimeVersion: { policy: 'fingerprint' },
    // EAS Update: each build profile listens on its own channel (eas.json).
    updates: {
      url: `https://u.expo.dev/${EAS_PROJECT_ID}`,
    },
    extra: {
      appVariant: variant,
      // PostHog project key (EU Cloud, project 392725), public like Sentry's DSN. Empty: nothing is sent.
      posthogKey: 'phc_kF7AZK5Y6mzMYtc9pUfeDMd6mtnh8uHYyoEgBFXshAn7',
      // RevenueCat public SDK keys (fine in code, like the PostHog key). android: goog_…, ios: appl_…
      // (Phase 9), test: the Test Store key, used only by the development app. Empty: no purchases yet.
      revenueCat: { android: '', ios: '', test: '' },
      eas: { projectId: EAS_PROJECT_ID },
    },
    experiments: {
      typedRoutes: true,
    },
    plugins: [
      'expo-router',
      'expo-status-bar',
      // Arabic UI is right-to-left; the app sets the direction itself from the chosen language.
      ['expo-localization', { supportsRTL: true, forcesRTL: false }],
      // Temporary icon; the real splash and app icon come in Phase 8. Colours: design tokens `bg`.
      [
        'expo-splash-screen',
        {
          backgroundColor: '#FAF7F0',
          image: './assets/splash-icon.png',
          imageWidth: 200,
          dark: { backgroundColor: '#111514', image: './assets/splash-icon.png' },
        },
      ],
      // Crash reporting (sentry.io, organization neco-uz, project rosihun).
      // Source maps upload only once SENTRY_AUTH_TOKEN is set as an EAS secret.
      [
        '@sentry/react-native',
        {
          organization: 'neco-uz',
          project: 'rosihun',
          disableAutoUpload: !process.env.SENTRY_AUTH_TOKEN,
        },
      ],
      // The read-only content database (content.db) ships with the app; its search index needs FTS5.
      ['expo-sqlite', { enableFTS: true }],
      // The reader page (a web view) loads font files that ship with the app.
      'expo-asset',
      // The daily reminder: local notifications only, no push server (so iOS gets no push entitlement).
      // The status-bar icon comes with the real app icon (Phase 8). expo-sharing needs no plugin: the
      // app only shares files out.
      ['expo-notifications', { color: '#0E5A47', enableRemoteNotifications: false }],
    ],
  });
};
