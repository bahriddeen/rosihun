import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { Platform } from 'react-native';

import { reportError } from '@/lib/reportError';

/** The client's recording (11 s), bundled with the app. */
export const INTRO_SOUND = require('../../../assets/sounds/intro.mp3') as number;

/** The part of expo-audio's player used here (tests pass a stand-in). */
type IntroPlayer = {
  play(): void;
  remove(): void;
  addListener(
    event: 'playbackStatusUpdate',
    listener: (status: { didJustFinish: boolean }) => void,
  ): { remove(): void };
};

/**
 * Plays the intro sound once, then frees the player. Silent when the phone is on silent (or
 * vibrate on Android); on Android other apps' sound is lowered meanwhile. A failure only goes
 * to Sentry.
 */
export async function playIntroSound({
  create = createAudioPlayer,
  setMode = setAudioModeAsync,
}: {
  create?: (source: number) => IntroPlayer;
  setMode?: typeof setAudioModeAsync;
} = {}): Promise<void> {
  try {
    await setMode({
      playsInSilentMode: false,
      // iOS refuses to lower other apps' sound while obeying the silent switch (ERR_INVALID_AUDIO_MODE).
      interruptionMode: Platform.OS === 'ios' ? 'mixWithOthers' : 'duckOthers',
    });
    const player = create(INTRO_SOUND);
    const subscription = player.addListener('playbackStatusUpdate', (status) => {
      if (!status.didJustFinish) return;
      subscription.remove();
      player.remove();
    });
    player.play();
  } catch (error) {
    reportError(error, 'introSound');
  }
}
