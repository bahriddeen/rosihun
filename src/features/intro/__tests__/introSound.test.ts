import { Platform } from 'react-native';

import { reportError } from '@/lib/reportError';

import { INTRO_SOUND, playIntroSound } from '../introSound';

jest.mock('@/lib/reportError', () => ({ reportError: jest.fn() }));

/** A stand-in for expo-audio's player that can say "finished" like the real one. */
function fakePlayer() {
  let onStatus: ((status: { didJustFinish: boolean }) => void) | undefined;
  const subscription = { remove: jest.fn() };
  const player = {
    play: jest.fn(),
    remove: jest.fn(),
    addListener: jest.fn(
      (_event: 'playbackStatusUpdate', listener: (status: { didJustFinish: boolean }) => void) => {
        onStatus = listener;
        return subscription;
      },
    ),
  };
  const finish = () => onStatus?.({ didJustFinish: true });
  return { player, subscription, finish, create: jest.fn(() => player) };
}

beforeEach(() => jest.mocked(reportError).mockClear());
afterEach(() => jest.restoreAllMocks());

test("iOS: quiet on silent and mixed with other sounds (iOS can't lower them in that mode)", async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const setMode = jest.fn(async () => {});
  await playIntroSound({ create: fakePlayer().create, setMode });
  expect(setMode).toHaveBeenCalledWith({
    playsInSilentMode: false,
    interruptionMode: 'mixWithOthers',
  });
});

test('Android: plays the bundled intro sound, quiet on silent, lowering other sounds', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const fake = fakePlayer();
  const setMode = jest.fn(async () => {});
  await playIntroSound({ create: fake.create, setMode });
  expect(setMode).toHaveBeenCalledWith({
    playsInSilentMode: false,
    interruptionMode: 'duckOthers',
  });
  expect(fake.create).toHaveBeenCalledWith(INTRO_SOUND);
  expect(fake.player.play).toHaveBeenCalledTimes(1);
});

test('frees the player once the sound has finished', async () => {
  const fake = fakePlayer();
  await playIntroSound({ create: fake.create, setMode: async () => {} });
  expect(fake.player.remove).not.toHaveBeenCalled();
  fake.finish();
  expect(fake.subscription.remove).toHaveBeenCalled();
  expect(fake.player.remove).toHaveBeenCalledTimes(1);
});

test('a failure is reported, never thrown (the app opens without the sound)', async () => {
  const create = jest.fn(() => {
    throw new Error('no audio');
  });
  await expect(playIntroSound({ create, setMode: async () => {} })).resolves.toBeUndefined();
  expect(reportError).toHaveBeenCalledWith(expect.any(Error), 'introSound');
});
