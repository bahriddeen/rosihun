import Constants from 'expo-constants';
import { PostHog, type PostHogOptions, PostHogPersistedProperty } from 'posthog-react-native';

import { reportError } from '@/lib/reportError';
import { appVariant } from '@/lib/sentry';
import { storage } from '@/lib/storage/mmkv';
import { useSettings } from '@/stores/settings';

import type { AnalyticsEvents } from './events';

/** The part of PostHog the app uses (tests pass a fake). */
export type AnalyticsClient = {
  capture(event: string, properties: Record<string, string | number | boolean>): void;
  screen(name: string): Promise<void>;
  optIn(): Promise<void>;
  optOut(): Promise<void>;
  setPersistedProperty(key: PostHogPersistedProperty, value: null): void;
};

/**
 * Anonymous: the EU server, no person profiles, no location from the IP address, no session replay,
 * no feature flags. Without PostHogProvider nothing is captured by itself (no touches, no screens).
 */
export const posthogOptions = (): PostHogOptions => ({
  host: 'https://eu.i.posthog.com',
  personProfiles: 'never',
  disableGeoip: true,
  enableSessionReplay: false,
  preloadFeatureFlags: false,
  // App opened / backgrounded / installed / updated: how many people use the app, and how often.
  captureAppLifecycleEvents: true,
  persistence: 'file',
  // The phone's time zone is a rough location; the privacy text promises none.
  before_send: (event) => {
    delete event.properties?.$timezone;
    return event;
  },
  // PostHog's anonymous ID and unsent events live in the app's MMKV store, not in AsyncStorage.
  customStorage: {
    getItem: (key) => storage.getString(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => {
      storage.remove(key);
    },
  },
});

const createPostHog = (key: string): AnalyticsClient => new PostHog(key, posthogOptions());

/** The PostHog project key from app.config.ts (empty until the owner creates the project). */
function posthogKey(): string {
  const key: unknown = Constants.expoConfig?.extra?.posthogKey;
  return typeof key === 'string' ? key : '';
}

/** Only preview and store builds send; never a development bundle or the development app. */
const sendsFromThisBuild = () => !__DEV__ && appVariant() !== 'development';

let client: AnalyticsClient | null = null;

const quietly = (promise: Promise<void>, context: string) => {
  promise.catch((error: unknown) => reportError(error, context));
};

/**
 * Starts analytics if this build may send and a key exists. The client is created only once the
 * switch is on; turning it off opts out (nothing more is sent), on again opts back in. Returns a stop.
 */
export function startAnalytics({
  createClient = createPostHog,
  key = posthogKey(),
  enabled = sendsFromThisBuild(),
}: {
  createClient?: (key: string) => AnalyticsClient;
  key?: string;
  enabled?: boolean;
} = {}): () => void {
  if (!key || !enabled) return () => {};
  const follow = (on: boolean) => {
    try {
      if (on) {
        client ??= createClient(key);
        // A client made after a restart reads the opt-out it saved last time.
        quietly(client.optIn(), 'analytics.optIn');
      } else if (client) {
        quietly(client.optOut(), 'analytics.optOut');
        // optOut stops new events only; the unsent ones would still go at the next flush.
        client.setPersistedProperty(PostHogPersistedProperty.Queue, null);
      }
    } catch (error) {
      reportError(error, 'analytics.init');
    }
  };
  follow(useSettings.getState().analytics);
  const unsubscribe = useSettings.subscribe((state, previous) => {
    if (state.analytics !== previous.analytics) follow(state.analytics);
  });
  return () => {
    unsubscribe();
    client = null;
  };
}

const sending = () => (client && useSettings.getState().analytics ? client : null);

/**
 * Sends one usage event (nothing when analytics is off, has no key, or runs in development). Never
 * throws: it runs after the user's action has worked, which a failed count must not undo.
 */
export function track<E extends keyof AnalyticsEvents>(
  event: E,
  properties: AnalyticsEvents[E],
): void {
  try {
    sending()?.capture(event, properties);
  } catch (error) {
    reportError(error, 'analytics.capture');
  }
}

/** Sends a screen view by its route pattern (`/reader/[bookId]/[chapterId]`), never with IDs. */
export function trackScreen(pattern: string): void {
  const to = sending();
  if (to) quietly(to.screen(pattern), 'analytics.screen');
}
