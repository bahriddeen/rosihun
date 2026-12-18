import * as Sentry from '@sentry/react-native';
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';

/**
 * Where crash reports go: sentry.io, organization neco-uz, project rosihun.
 * A DSN is public by design (it ships inside every app), so it can live in code.
 */
const ROSIHUN_SENTRY_DSN =
  'https://9345f4767194820ecd5d60701e9e9eac@o4512496489005056.ingest.us.sentry.io/4512496503488512';

/**
 * EXPO_PUBLIC_SENTRY_DSN overrides the default; set it to an empty string to turn Sentry off. A
 * development bundle (`__DEV__`, served by Metro) has no default, so test runs don't fill the project;
 * preview and store builds report (Profile's "Sentry test error" works in a preview build).
 */
export function sentryDsn(fromEnvironment: string | undefined, dev: boolean): string {
  return fromEnvironment ?? (dev ? '' : ROSIHUN_SENTRY_DSN);
}

type SentryOptions = Pick<
  Sentry.ReactNativeOptions,
  | 'dsn'
  | 'enabled'
  | 'sendDefaultPii'
  | 'environment'
  | 'tracesSampleRate'
  | 'enableAutoSessionTracking'
  | 'beforeBreadcrumb'
  | 'beforeSend'
  | 'enableAutoBreadcrumbTracking'
>;

/**
 * Crash and error reporting. Off when no DSN is configured (development bundles, CI).
 * Never sends personal data; performance tracing is off to stay within the free plan.
 * What a report leaves out is promised in docs/play/privacy-policy.md: keep the two in step.
 */
export function buildSentryOptions(dsn: string | undefined, environment: string): SentryOptions {
  return {
    dsn,
    enabled: Boolean(dsn),
    sendDefaultPii: false,
    environment,
    tracesSampleRate: 0,
    // No session report at every launch: something is sent only when an error happens.
    enableAutoSessionTracking: false,
    // Taps carry the button's label, and an answer button's label is the answer's text.
    beforeBreadcrumb: (breadcrumb) => (breadcrumb.category === 'touch' ? null : breadcrumb),
    // iOS's native part records taps too, and its own reports (app hangs, native crashes) never pass
    // through beforeBreadcrumb / beforeSend: this turns its taps and system events off.
    enableAutoBreadcrumbTracking: false,
    // No user on a report (Sentry may fill one in with an installation ID).
    beforeSend: (event) => {
      const { user: _user, ...rest } = event;
      return rest;
    },
  };
}

/** The build variant (development / preview / production) tags every report. */
export function appVariant(): string {
  const variant: unknown = Constants.expoConfig?.extra?.appVariant;
  return typeof variant === 'string' ? variant : 'development';
}

export function initSentry(): void {
  Sentry.init(
    buildSentryOptions(sentryDsn(process.env.EXPO_PUBLIC_SENTRY_DSN, __DEV__), appVariant()),
  );
}

/** What decides whether developer tools may show (see `isProductionBuild`). */
export type BuildFacts = {
  /** A development bundle, served by Metro to the dev client (`__DEV__`). */
  dev: boolean;
  /** `extra.appVariant` of the running JavaScript (an update can carry the wrong one). */
  variant: string;
  /** The update channel fixed in the installed app by EAS Build (`Updates.channel`), or null. */
  channel: string | null;
};

/**
 * True unless the build is positively a development or preview one: a development bundle, or an
 * installed app on the development / preview channel. Anything else (a store app, an update published
 * without APP_VARIANT, a release build of unknown origin) counts as production, so it fails closed.
 */
export function isProductionLike({ dev, variant, channel }: BuildFacts): boolean {
  if (variant === 'production') return true;
  if (dev) return false;
  return channel !== 'development' && channel !== 'preview';
}

/** Hides developer tools: the Profile developer group, the Premium preview and the States preview. */
export const isProductionBuild = (): boolean =>
  isProductionLike({ dev: __DEV__, variant: appVariant(), channel: Updates.channel });
