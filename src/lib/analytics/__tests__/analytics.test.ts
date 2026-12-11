import { act } from '@testing-library/react-native';

import { reportError } from '@/lib/reportError';
import { useSettings } from '@/stores/settings';

import {
  type AnalyticsClient,
  posthogOptions,
  startAnalytics,
  track,
  trackScreen,
} from '../analytics';

/** Records what PostHog would have been asked to do. */
function fakeClient() {
  const calls: unknown[][] = [];
  const client: AnalyticsClient = {
    capture: (event, props) => {
      calls.push(['capture', event, props]);
    },
    screen: async (name) => {
      calls.push(['screen', name]);
    },
    optIn: async () => {
      calls.push(['optIn']);
    },
    optOut: async () => {
      calls.push(['optOut']);
    },
    setPersistedProperty: (key, value) => {
      calls.push(['setPersistedProperty', key, value]);
    },
  };
  return { client, calls, createClient: jest.fn(() => client) };
}

jest.mock('@/lib/reportError', () => ({ reportError: jest.fn() }));

const finished = { kind: 'quduri', mode: 'exam', total: 20, percent: 85, review: false } as const;

let stop = () => {};
beforeEach(() => useSettings.setState({ analytics: true }));
afterEach(() => stop());

describe('analytics', () => {
  test('no project key yet: no client, and events go nowhere', () => {
    const fake = fakeClient();
    stop = startAnalytics({ createClient: fake.createClient, key: '', enabled: true });
    track('test_finished', finished);
    expect(fake.createClient).not.toHaveBeenCalled();
  });

  test('track never throws: a capture that fails is reported, not passed on', () => {
    const fake = fakeClient();
    const broken = new Error('disk full');
    fake.client.capture = () => {
      throw broken;
    };
    stop = startAnalytics({ createClient: fake.createClient, key: 'phc_x', enabled: true });
    expect(() => track('test_finished', finished)).not.toThrow();
    expect(reportError).toHaveBeenCalledWith(broken, 'analytics.capture');
  });

  test('a development bundle never sends', () => {
    const fake = fakeClient();
    stop = startAnalytics({ createClient: fake.createClient, key: 'phc_x', enabled: false });
    track('test_finished', finished);
    expect(fake.createClient).not.toHaveBeenCalled();
  });

  test('with a key and the switch on, events reach the client exactly as typed', () => {
    const fake = fakeClient();
    stop = startAnalytics({ createClient: fake.createClient, key: 'phc_x', enabled: true });
    track('test_finished', finished);
    expect(fake.createClient).toHaveBeenCalledWith('phc_x');
    expect(fake.calls).toEqual([['optIn'], ['capture', 'test_finished', finished]]);
  });

  test('switched off: opts out, empties the queue, drops later events; on again: opts back in', async () => {
    const fake = fakeClient();
    stop = startAnalytics({ createClient: fake.createClient, key: 'phc_x', enabled: true });
    fake.calls.length = 0;
    await act(async () => useSettings.getState().setAnalytics(false));
    track('test_finished', finished);
    trackScreen('/library');
    const off = [['optOut'], ['setPersistedProperty', 'queue', null]];
    expect(fake.calls).toEqual(off);
    await act(async () => useSettings.getState().setAnalytics(true));
    track('backup_shared', {});
    expect(fake.calls).toEqual([...off, ['optIn'], ['capture', 'backup_shared', {}]]);
  });

  test('switched off before start: no client until the user turns it on', async () => {
    useSettings.setState({ analytics: false });
    const fake = fakeClient();
    stop = startAnalytics({ createClient: fake.createClient, key: 'phc_x', enabled: true });
    expect(fake.createClient).not.toHaveBeenCalled();
    await act(async () => useSettings.getState().setAnalytics(true));
    expect(fake.createClient).toHaveBeenCalledTimes(1);
  });

  test('screens are sent by their route pattern', () => {
    const fake = fakeClient();
    stop = startAnalytics({ createClient: fake.createClient, key: 'phc_x', enabled: true });
    trackScreen('/reader/[bookId]/[chapterId]');
    expect(fake.calls).toEqual([['optIn'], ['screen', '/reader/[bookId]/[chapterId]']]);
  });

  test('PostHog is set up anonymous: EU server, no person profiles, no location, saved in MMKV', () => {
    expect(posthogOptions()).toMatchObject({
      host: 'https://eu.i.posthog.com',
      personProfiles: 'never',
      disableGeoip: true,
      enableSessionReplay: false,
      preloadFeatureFlags: false,
      persistence: 'file',
      customStorage: expect.objectContaining({ getItem: expect.any(Function) }),
    });
  });
});
