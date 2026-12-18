import * as Sentry from '@sentry/react-native';

import { reportError } from '../reportError';
import { buildSentryOptions, isProductionLike, sentryDsn } from '../sentry';

// @sentry/react-native is replaced by __mocks__/@sentry/react-native.ts in all tests.

describe('buildSentryOptions', () => {
  test('disabled without DSN', () => {
    expect(buildSentryOptions(undefined, 'development').enabled).toBe(false);
    expect(buildSentryOptions('', 'development').enabled).toBe(false);
  });

  test('never sends personal data', () => {
    const options = buildSentryOptions('https://key@o0.ingest.sentry.io/0', 'production');
    expect(options.enabled).toBe(true);
    expect(options.sendDefaultPii).toBe(false);
    expect(options.environment).toBe('production');
  });
});

describe('what crash reports leave out (docs/play/privacy-policy.md)', () => {
  const options = buildSentryOptions('https://key@o0.ingest.sentry.io/0', 'production');

  test('no launch-time session reports: something is sent only when an error happens', () => {
    expect(options.enableAutoSessionTracking).toBe(false);
  });

  test("taps are not recorded (an answer button's label is the answer's text)", () => {
    expect(options.beforeBreadcrumb?.({ category: 'touch', message: 'A) Nosiya' })).toBeNull();
    const navigation = { category: 'navigation', message: '/practice' };
    expect(options.beforeBreadcrumb?.(navigation)).toBe(navigation);
  });

  test("iOS's native part records no taps either: its reports (app hangs) skip beforeBreadcrumb", () => {
    expect(options.enableAutoBreadcrumbTracking).toBe(false);
  });

  test('no user is attached to a report', async () => {
    const event = { type: undefined, user: { id: 'abc', ip_address: '1.2.3.4' }, message: 'x' };
    const sent = await options.beforeSend?.(event, {});
    expect(sent).toEqual({ type: undefined, message: 'x' });
  });
});

describe('sentryDsn', () => {
  test("uses the rosihun project's DSN by default", () => {
    expect(sentryDsn(undefined, false)).toBe(
      'https://9345f4767194820ecd5d60701e9e9eac@o4512496489005056.ingest.us.sentry.io/4512496503488512',
    );
  });

  test('an empty EXPO_PUBLIC_SENTRY_DSN turns Sentry off (local runs, CI)', () => {
    expect(buildSentryOptions(sentryDsn('', false), 'development').enabled).toBe(false);
  });

  test("a development bundle reports nothing, so test runs don't reach the project (S9)", () => {
    expect(buildSentryOptions(sentryDsn(undefined, true), 'development').enabled).toBe(false);
  });

  test('a development bundle still reports when EXPO_PUBLIC_SENTRY_DSN is set on purpose', () => {
    expect(sentryDsn('https://key@example.ingest.sentry.io/1', true)).toBe(
      'https://key@example.ingest.sentry.io/1',
    );
  });
});

describe('isProductionLike (developer tools such as the Premium preview stay out of store apps)', () => {
  test('the production variant is production, even with a development bundle', () => {
    expect(isProductionLike({ dev: true, variant: 'production', channel: null })).toBe(true);
  });

  test('a development bundle (the dev client with Metro) is not', () => {
    expect(isProductionLike({ dev: false, variant: 'development', channel: null })).toBe(true);
    expect(isProductionLike({ dev: true, variant: 'development', channel: null })).toBe(false);
  });

  test('an installed preview build is not', () => {
    expect(isProductionLike({ dev: false, variant: 'preview', channel: 'preview' })).toBe(false);
  });

  test('a store app is production even if an update was published without APP_VARIANT', () => {
    expect(isProductionLike({ dev: false, variant: 'development', channel: 'production' })).toBe(
      true,
    );
  });

  test('a release build of unknown origin counts as production (fails closed)', () => {
    expect(isProductionLike({ dev: false, variant: 'preview', channel: null })).toBe(true);
    expect(isProductionLike({ dev: false, variant: 'development', channel: 'other' })).toBe(true);
  });
});

describe('reportError', () => {
  test('forwards errors to Sentry with their context', () => {
    const error = new Error('boom');
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    reportError(error, 'fonts');
    expect(Sentry.captureException).toHaveBeenCalledWith(error, { tags: { context: 'fonts' } });
    consoleError.mockRestore();
  });
});
