import colors from './colors.json';

/**
 * The reader's own page colours (design/…/Tokens.dc.html, ReaderSettings.dc.html): white, sepia and
 * dark pages, chosen in the reader's display settings independently of the app theme. Highlights are
 * redefined per theme, so a note keeps its colour identity (yellow, green, blue, rose) and the text
 * stays readable on it. `arInk` is the colour of the Arabic original in the reader.
 */
export type ReaderTheme = 'light' | 'sepia' | 'dark';
export type ReaderColors = {
  bg: string;
  surface: string;
  ink: string;
  ink2: string;
  line: string;
  arInk: string;
  highlights: readonly [string, string, string, string];
};

function readerColors(theme: ReaderTheme): ReaderColors {
  const { highlights, ...rest } = colors.reader[theme];
  const [yellow, green, blue, rose] = highlights;
  if (yellow === undefined || green === undefined || blue === undefined || rose === undefined) {
    throw new Error(`colors.json: reader.${theme} needs four highlight colours`);
  }
  return { ...rest, highlights: [yellow, green, blue, rose] };
}

export const READER_THEMES: Record<ReaderTheme, ReaderColors> = {
  light: readerColors('light'),
  sepia: readerColors('sepia'),
  dark: readerColors('dark'),
};

/** The four highlight colours, in the order of `highlights` and of the toolbar's swatches. */
export const HIGHLIGHT_COLOURS = ['yellow', 'green', 'blue', 'rose'] as const;
export type HighlightColour = (typeof HIGHLIGHT_COLOURS)[number];

/** The swatches of the selection toolbar (Reader.dc.html): the same on every page colour. */
export const READER_SWATCHES: readonly string[] = colors.reader.swatches;

/** The selection toolbar: a dark bar that looks the same on white, sepia and dark pages. */
export const READER_TOOLBAR: { bg: string; ink: string; divider: string; shadow: string } =
  colors.reader.toolbar;

/** The six text sizes of the reader's size slider (Typography board): Arabic steps are larger. */
export const READER_SIZES = {
  latin: [15, 17, 18, 20, 23, 26],
  arabic: [18, 20, 22, 24, 28, 32],
} as const;

/** The three line spacings of the reader (compact, normal, airy); Arabic needs more room. */
export const READER_SPACING = {
  latin: [1.5, 1.65, 1.8],
  arabic: [1.8, 1.9, 2.0],
} as const;

/** The page colours in use: the reader's own choice, or light / dark following the app until one is picked. */
export function readerThemeFor(
  choice: ReaderTheme | null,
  appScheme: 'light' | 'dark',
): ReaderTheme {
  return choice ?? (appScheme === 'dark' ? 'dark' : 'light');
}
