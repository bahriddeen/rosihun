import * as Sentry from '@sentry/react-native';

import { reportError } from '../reportError';
import { buildSentryOptions, sentryDsn } from '../sentry';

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

describe('sentryDsn', () => {
  test("uses the rosihun project's DSN by default", () => {
    expect(sentryDsn(undefined)).toBe(
      'https://9345f4767194820ecd5d60701e9e9eac@o4512496489005056.ingest.us.sentry.io/4512496503488512',
    );
  });

  test('an empty EXPO_PUBLIC_SENTRY_DSN turns Sentry off (local runs, CI)', () => {
    expect(buildSentryOptions(sentryDsn(''), 'development').enabled).toBe(false);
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
