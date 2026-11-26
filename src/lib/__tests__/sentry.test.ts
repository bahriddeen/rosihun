import * as Sentry from '@sentry/react-native';

import { reportError } from '../reportError';
import { buildSentryOptions } from '../sentry';

jest.mock('@sentry/react-native', () => ({
  init: jest.fn(),
  captureException: jest.fn(),
  wrap: (component: unknown) => component,
}));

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

describe('reportError', () => {
  test('forwards errors to Sentry with their context', () => {
    const error = new Error('boom');
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    reportError(error, 'fonts');
    expect(Sentry.captureException).toHaveBeenCalledWith(error, { tags: { context: 'fonts' } });
    consoleError.mockRestore();
  });
});
