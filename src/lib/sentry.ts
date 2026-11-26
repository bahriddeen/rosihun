import * as Sentry from '@sentry/react-native';
import Constants from 'expo-constants';

/**
 * Where crash reports go: sentry.io, organization neco-uz, project rosihun.
 * A DSN is public by design (it ships inside every app), so it can live in code.
 */
const ROSIHUN_SENTRY_DSN =
  'https://9345f4767194820ecd5d60701e9e9eac@o4512496489005056.ingest.us.sentry.io/4512496503488512';

/** EXPO_PUBLIC_SENTRY_DSN overrides the default; set it to an empty string to turn Sentry off. */
export function sentryDsn(fromEnvironment: string | undefined): string {
  return fromEnvironment ?? ROSIHUN_SENTRY_DSN;
}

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
  Sentry.init(buildSentryOptions(sentryDsn(process.env.EXPO_PUBLIC_SENTRY_DSN), appVariant()));
}

export const isProductionBuild = (): boolean => appVariant() === 'production';
