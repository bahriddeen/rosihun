import colors from './colors.json';

/**
 * Design colour tokens from the design board (design/…/Tokens.dc.html).
 * src/theme/colors.json is the single source: tailwind.config.js reads it for the colour
 * classes, and this module reads it for code that needs raw values (navigation theme, SVG).
 */
export type ColorToken = keyof typeof colors.light;
export type ColorScheme = 'light' | 'dark';
export type ThemePreference = 'system' | 'light' | 'dark';

export const lightColors: Record<ColorToken, string> = colors.light;
export const darkColors: Record<ColorToken, string> = colors.dark;

export function colorsFor(scheme: ColorScheme): Record<ColorToken, string> {
  return scheme === 'dark' ? darkColors : lightColors;
}

/** The user's app-theme setting wins; "system" follows the device and defaults to light. */
export function resolveColorScheme(
  preference: ThemePreference,
  system: ColorScheme | null | undefined,
): ColorScheme {
  if (preference !== 'system') {
    return preference;
  }
  return system === 'dark' ? 'dark' : 'light';
}

/** "#0E5A47" → "14 90 71" (the format Tailwind's `rgb(var(--x) / <alpha-value>)` expects). */
export function hexToRgbTriplet(hex: string): string {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!match) {
    throw new Error(`Not a six-digit hex colour: ${hex}`);
  }
  return match
    .slice(1)
    .map((part) => parseInt(part, 16))
    .join(' ');
}

/** primaryTint → --color-primary-tint (same naming as tailwind.config.js). */
export function cssVariableName(token: ColorToken): string {
  return `--color-${token.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
}

/** CSS variables for one scheme; the root layout passes them to NativeWind's vars(). */
export function themeVariables(scheme: ColorScheme): Record<string, string> {
  const palette = colorsFor(scheme);
  return Object.fromEntries(
    (Object.keys(palette) as ColorToken[]).map((token) => [
      cssVariableName(token),
      hexToRgbTriplet(palette[token]),
    ]),
  );
}

/** Fixed colours that do not change with the theme (colors.json): the logo, book covers, dimmed overlays. */
export const BRAND_COLORS = colors.brand;
export const COVER_COLORS = colors.cover;
export const OVERLAY_COLORS = colors.overlay;
/** The colour of each fiqh chapter (its badge on the Tests screen and the chapter pages). */
export const FIQH_COLORS = colors.fiqh;
