import { Platform } from 'react-native';

/**
 * The fiqh content uses emoji (topic icons, family pictures in questions, table cells). Phones draw
 * them with their own emoji font, and older Android versions cannot draw newer emoji (an empty box
 * appears). Android 7 (API 24, the app's minimum) draws emoji up to Unicode 9; for the newer ones in
 * the content we show an older look-alike on older phones (PLAN §9.14: older emoji, not drawn icons).
 * iOS updates its emoji font with the system, so it is left alone.
 *
 * Unicode version → first Android version (API) with the emoji: 10 → 26, 11 → 28, 12 → 29,
 * 13 → 30, 14 → 33, 15 → 34. The test checks that every emoji in content/ is covered.
 */

/** Emoji from the newer code point blocks that Android 7 already draws (Unicode 8–9): in the content or used as look-alikes. */
export const DRAWN_SINCE_NOUGAT: ReadonlySet<string> = new Set([
  '🤐',
  '🤒',
  '🤕',
  '🤝',
  '🤢',
  '🤰',
  '🥒',
  '🥛',
  '🥜',
  '🦁',
  '🦅',
  '🦆',
]);

/** Newer emoji in the content: the first Android API that draws them, and the look-alike before that. */
export const EMOJI_FALLBACKS: Readonly<Record<string, { minApi: number; fallback: string }>> = {
  // Unicode 10
  '🧑': { minApi: 26, fallback: '👨' },
  '🧒': { minApi: 26, fallback: '👦' },
  '🧔': { minApi: 26, fallback: '👨' },
  '🧕': { minApi: 26, fallback: '👩' },
  '🧠': { minApi: 26, fallback: '💭' },
  '🤮': { minApi: 26, fallback: '🤢' },
  '🤱': { minApi: 26, fallback: '🍼' },
  '🤲': { minApi: 26, fallback: '🙏' },
  '🥣': { minApi: 26, fallback: '🍲' },
  '🥤': { minApi: 26, fallback: '🥛' },
  '🥩': { minApi: 26, fallback: '🍖' },
  // Unicode 11
  '🦟': { minApi: 28, fallback: '🐜' },
  '🧪': { minApi: 28, fallback: '⚗️' },
  '🧮': { minApi: 28, fallback: '🔢' },
  '🧳': { minApi: 28, fallback: '💼' },
  '🧴': { minApi: 28, fallback: '🍶' },
  // Unicode 12
  '🩸': { minApi: 29, fallback: '🔴' },
  '🩹': { minApi: 29, fallback: '🤕' },
  // Unicode 13
  '🪙': { minApi: 30, fallback: '💰' },
  '🪣': { minApi: 30, fallback: '🚰' },
  '🪨': { minApi: 30, fallback: '⛰️' },
  '🪱': { minApi: 30, fallback: '🐛' },
  '🫀': { minApi: 30, fallback: '❤️' },
  '🫑': { minApi: 30, fallback: '🌶️' },
  // Unicode 14
  '🫘': { minApi: 33, fallback: '🥜' },
  // Unicode 15
  '🫏': { minApi: 34, fallback: '🐴' },
};

const NEWER = new RegExp(`(?:${Object.keys(EMOJI_FALLBACKS).join('|')})`, 'gu');

/**
 * `text` with every emoji the phone cannot draw replaced by its look-alike.
 * `androidApi` is the Android API level, or null on iOS (nothing is replaced).
 */
export function safeEmoji(text: string, androidApi: number | null): string {
  if (androidApi === null) return text;
  return text.replace(NEWER, (emoji) => {
    const entry = EMOJI_FALLBACKS[emoji];
    return entry && androidApi < entry.minApi ? entry.fallback : emoji;
  });
}

/** This phone's Android API level, or null on other platforms. */
export function androidApiLevel(): number | null {
  return Platform.OS === 'android' && typeof Platform.Version === 'number'
    ? Platform.Version
    : null;
}

/** `safeEmoji` for this phone. */
export function deviceEmoji(text: string): string {
  return safeEmoji(text, androidApiLevel());
}
