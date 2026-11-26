import * as Sentry from '@sentry/react-native';

/**
 * The one place errors are reported. Never swallow an error silently: call this instead.
 * Sends the error to Sentry (a no-op when Sentry has no DSN) and logs it in development.
 */
export function reportError(error: unknown, context?: string): void {
  if (__DEV__) {
    console.error(context ? `[${context}]` : '[error]', error);
  }
  Sentry.captureException(error, context ? { tags: { context } } : undefined);
}
