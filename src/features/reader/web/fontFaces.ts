// Plain data, shared by the page build (Node) and the app: keep it free of app imports except types.
import type { ArabicFont, LatinFont } from '@/theme/fonts';

/**
 * The reading fonts the reader page loads from its `fonts/` folder (the same files the app bundles):
 * two weights each; where a font has no 700, its 600 file serves as bold.
 */
export const READER_FONT_FACES: readonly { file: string; family: string; weight: 400 | 700 }[] = [
  { file: 'UthmanTaha-Regular.otf', family: 'UthmanTaha', weight: 400 },
  { file: 'UthmanTaha-Bold.otf', family: 'UthmanTaha', weight: 700 },
  { file: 'NotoNaskhArabic_400Regular.ttf', family: 'NotoNaskhArabic', weight: 400 },
  { file: 'NotoNaskhArabic_600SemiBold.ttf', family: 'NotoNaskhArabic', weight: 700 },
  { file: 'Amiri_400Regular.ttf', family: 'Amiri', weight: 400 },
  { file: 'Amiri_700Bold.ttf', family: 'Amiri', weight: 700 },
  { file: 'IBMPlexSansArabic_400Regular.ttf', family: 'IBMPlexSansArabic', weight: 400 },
  { file: 'IBMPlexSansArabic_700Bold.ttf', family: 'IBMPlexSansArabic', weight: 700 },
  { file: 'NotoSerif_400Regular.ttf', family: 'NotoSerif', weight: 400 },
  { file: 'NotoSerif_600SemiBold.ttf', family: 'NotoSerif', weight: 700 },
  { file: 'Inter_400Regular.ttf', family: 'Inter', weight: 400 },
  { file: 'Inter_600SemiBold.ttf', family: 'Inter', weight: 700 },
];

/** The page's CSS family for each Arabic reading font. */
export const ARABIC_PAGE_FAMILIES: Record<ArabicFont, string> = {
  uthman: 'UthmanTaha',
  naskh: 'NotoNaskhArabic',
  amiri: 'Amiri',
  plex: 'IBMPlexSansArabic',
};

/** The page's CSS family for each Latin reading font. */
export const LATIN_PAGE_FAMILIES: Record<LatinFont, string> = {
  notoSerif: 'NotoSerif',
  inter: 'Inter',
};
