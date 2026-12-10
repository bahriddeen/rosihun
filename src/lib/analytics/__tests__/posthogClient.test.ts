import { act } from '@testing-library/react-native';
import { PostHog } from 'posthog-react-native';

import { useSettings } from '@/stores/settings';

import { posthogOptions, startAnalytics, track } from '../analytics';

// The real PostHog library, with its storage in memory and the network faked: the switch must
// hold against PostHog's own queue and its saved opt-out, which a stand-in client doesn't have.

type SentEvent = { event: string; properties?: Record<string, unknown> };

let saved = new Map<string, string>();
let sent: SentEvent[] = [];
let clients: PostHog[] = [];
let fetchSpy: jest.SpyInstance;

function createClient(key: string) {
  const client = new PostHog(key, {
    ...posthogOptions(),
    customStorage: {
      getItem: (name) => saved.get(name) ?? null,
      setItem: (name, value) => {
        saved.set(name, value);
      },
      removeItem: (name) => {
        saved.delete(name);
      },
    },
    captureAppLifecycleEvents: false,
    disableCompression: true,
    flushAt: 100,
    flushInterval: 0,
  });
  clients.push(client);
  return client;
}

/** The client startAnalytics made most recently, once its storage has loaded. */
async function latestClient() {
  const client = clients.at(-1);
  if (!client) throw new Error('no PostHog client was created');
  await client.ready();
  return client;
}

const finished = { kind: 'quduri', mode: 'exam', total: 20, percent: 85, review: false } as const;
const names = () => sent.map((e) => e.event);

let stop = () => {};
beforeEach(() => {
  saved = new Map();
  sent = [];
  clients = [];
  useSettings.setState({ analytics: true });
  fetchSpy = jest.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
    if (typeof init?.body === 'string') {
      const body: { batch?: SentEvent[] } = JSON.parse(init.body);
      sent.push(...(body.batch ?? []));
    }
    return new Response('{}', { status: 200 });
  });
});
afterEach(() => {
  stop();
  fetchSpy.mockRestore();
});

test('turning statistics off drops the events still waiting to be sent', async () => {
  stop = startAnalytics({ createClient, key: 'phc_x', enabled: true });
  const client = await latestClient();
  track('test_finished', finished);
  await act(async () => useSettings.getState().setAnalytics(false));
  await client.flush();
  expect(names()).not.toContain('test_finished');
});

test('after a restart with statistics off, turning them on sends again', async () => {
  stop = startAnalytics({ createClient, key: 'phc_x', enabled: true });
  await latestClient();
  await act(async () => useSettings.getState().setAnalytics(false));
  stop();

  // The next launch: the switch is off, so no client exists until the user turns it on.
  stop = startAnalytics({ createClient, key: 'phc_x', enabled: true });
  await act(async () => useSettings.getState().setAnalytics(true));
  const client = await latestClient();
  track('backup_shared', {});
  await client.flush();
  expect(names()).toContain('backup_shared');
});

test("events carry no time zone (a rough location the privacy text doesn't allow)", async () => {
  stop = startAnalytics({ createClient, key: 'phc_x', enabled: true });
  const client = await latestClient();
  track('backup_shared', {});
  await client.flush();
  const event = sent.find((e) => e.event === 'backup_shared');
  expect(event?.properties).toBeDefined();
  expect(event?.properties).not.toHaveProperty('$timezone');
});
