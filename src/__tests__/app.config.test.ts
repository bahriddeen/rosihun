import type { ConfigContext, ExpoConfig } from 'expo/config';

import createConfig from '../../app.config';

const context: ConfigContext = {
  projectRoot: '/',
  staticConfigPath: null,
  packageJsonPath: null,
  config: {},
};

/** Builds the app config as EAS would for one build profile. */
function configFor(variant: string | undefined): ExpoConfig {
  const previous = process.env.APP_VARIANT;
  if (variant === undefined) {
    delete process.env.APP_VARIANT;
  } else {
    process.env.APP_VARIANT = variant;
  }
  try {
    return createConfig(context);
  } finally {
    if (previous === undefined) {
      delete process.env.APP_VARIANT;
    } else {
      process.env.APP_VARIANT = previous;
    }
  }
}

describe('app config variants', () => {
  test('production uses the store IDs and name', () => {
    const config = configFor('production');
    expect(config.ios?.bundleIdentifier).toBe('app.rosihun');
    expect(config.android?.package).toBe('app.rosihun');
    expect(config.name).toBe('Rosihun');
  });

  test('preview uses the preview IDs and name', () => {
    const config = configFor('preview');
    expect(config.ios?.bundleIdentifier).toBe('app.rosihun.preview');
    expect(config.android?.package).toBe('app.rosihun.preview');
    expect(config.name).toBe('Rosihun (Preview)');
  });

  test('development uses the dev IDs and name', () => {
    const config = configFor('development');
    expect(config.ios?.bundleIdentifier).toBe('app.rosihun.dev');
    expect(config.android?.package).toBe('app.rosihun.dev');
    expect(config.name).toBe('Rosihun (Dev)');
  });

  test('defaults to development when APP_VARIANT is unset', () => {
    expect(configFor(undefined).ios?.bundleIdentifier).toBe('app.rosihun.dev');
  });

  test('an unknown variant fails loudly instead of building the wrong app', () => {
    expect(() => configFor('staging')).toThrow(/APP_VARIANT/);
  });

  test('each variant gets its own deep-link scheme so installs do not clash', () => {
    expect(configFor('production').scheme).toBe('rosihun');
    expect(configFor('development').scheme).toBe('rosihun-dev');
  });
});

describe('app config shared settings', () => {
  test('is linked to the Expo project and its update server', () => {
    const config = configFor('production');
    expect(config.owner).toBe('bahriddenn');
    expect(config.extra?.eas?.projectId).toBe('94b7f5b4-d1d7-4264-b295-81b0f024d1c4');
    expect(config.updates?.url).toBe('https://u.expo.dev/94b7f5b4-d1d7-4264-b295-81b0f024d1c4');
  });

  test('uses the fingerprint runtime version policy for EAS Update', () => {
    expect(configFor('production').runtimeVersion).toEqual({ policy: 'fingerprint' });
  });

  test('exposes the variant to the running app', () => {
    expect(configFor('preview').extra?.appVariant).toBe('preview');
  });

  test('registers the router plugin with typed routes', () => {
    const config = configFor('production');
    expect(config.plugins).toEqual(expect.arrayContaining(['expo-router', 'expo-status-bar']));
    expect(config.experiments?.typedRoutes).toBe(true);
  });

  test('has a slot for each RevenueCat key (public SDK keys; empty until the owner creates them)', () => {
    const revenueCat = configFor('production').extra?.revenueCat as Record<string, unknown>;
    expect(Object.keys(revenueCat).sort()).toEqual(['android', 'ios', 'test']);
    for (const key of Object.values(revenueCat)) expect(typeof key).toBe('string');
  });

  test('registers expo-asset (the reader page copies bundled font files)', () => {
    expect(configFor('production').plugins).toContain('expo-asset');
  });

  test('sets up local notifications for the daily reminder in the brand colour, without push', () => {
    // No push server: iOS gets no push entitlement (aps-environment).
    expect(configFor('production').plugins).toContainEqual([
      'expo-notifications',
      { color: '#0E5A47', enableRemoteNotifications: false },
    ]);
  });

  test('allows right-to-left layout for Arabic without forcing it', () => {
    expect(configFor('production').plugins).toContainEqual([
      'expo-localization',
      { supportsRTL: true, forcesRTL: false },
    ]);
  });

  test('splash screen uses the design background in light and dark mode', () => {
    const plugins = configFor('production').plugins ?? [];
    const splash = plugins.find(
      (plugin): plugin is [string, Record<string, unknown>] =>
        Array.isArray(plugin) && plugin[0] === 'expo-splash-screen',
    );
    expect(splash?.[1]).toMatchObject({
      backgroundColor: '#FAF7F0',
      dark: { backgroundColor: '#111514' },
    });
  });

  test('Sentry plugin knows the organization and project', () => {
    const sentry = (configFor('production').plugins ?? []).find(
      (plugin): plugin is [string, Record<string, unknown>] =>
        Array.isArray(plugin) && plugin[0] === '@sentry/react-native',
    );
    expect(sentry?.[1]).toMatchObject({ organization: 'neco-uz', project: 'rosihun' });
  });

  test('Sentry skips source-map upload until an auth token is configured', () => {
    const findSentry = (config: ExpoConfig) =>
      (config.plugins ?? []).find(
        (plugin): plugin is [string, { disableAutoUpload?: boolean }] =>
          Array.isArray(plugin) && plugin[0] === '@sentry/react-native',
      );

    delete process.env.SENTRY_AUTH_TOKEN;
    expect(findSentry(configFor('production'))?.[1].disableAutoUpload).toBe(true);

    process.env.SENTRY_AUTH_TOKEN = 'token-from-eas-secret';
    try {
      expect(findSentry(configFor('production'))?.[1].disableAutoUpload).toBe(false);
    } finally {
      delete process.env.SENTRY_AUTH_TOKEN;
    }
  });

  test('supports tablets, rotation and dark mode', () => {
    const config = configFor('production');
    expect(config.ios?.supportsTablet).toBe(true);
    expect(config.orientation).toBe('default');
    expect(config.userInterfaceStyle).toBe('automatic');
  });

  test("blocks the Expo template's permissions the app never uses (S3)", () => {
    expect(configFor('production').android?.blockedPermissions).toEqual([
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
    ]);
  });

  test('Android keeps one app screen on top (singleTop), so a purchase survives a banking app (R2)', () => {
    // The manifest change itself is checked with `npx expo config --type introspect`.
    expect(configFor('production')).toHaveProperty('mods.android.manifest', expect.any(Function));
  });
});
