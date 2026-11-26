import * as Sentry from '@sentry/react-native';
import Constants from 'expo-constants';

type SentryOptions = Pick<
  Sentry.ReactNativeOptions,
  'dsn' | 'enabled' | 'sendDefaultPii' | 'environment' | 'tracesSampleRate'
>;

/**
 * Crash and error reporting. Off when no DSN is configured (local development, CI).
 * Never sends personal data; performance tracing is off to stay within the free plan.
 */
export function buildSentryOptions(dsn: string | undefined, environment: string): SentryOptions {
  return {
    dsn,
    enabled: Boolean(dsn),
    sendDefaultPii: false,
    environment,
    tracesSampleRate: 0,
  };
}

/** The build variant (development / preview / production) tags every report. */
function appVariant(): string {
  const variant: unknown = Constants.expoConfig?.extra?.appVariant;
  return typeof variant === 'string' ? variant : 'development';
}

export function initSentry(): void {
  Sentry.init(buildSentryOptions(process.env.EXPO_PUBLIC_SENTRY_DSN, appVariant()));
}

export const isProductionBuild = (): boolean => appVariant() === 'production';
