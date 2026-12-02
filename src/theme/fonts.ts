// Per-weight imports bundle only the font files the app uses.
import { Amiri_400Regular } from '@expo-google-fonts/amiri/400Regular';
import { Amiri_700Bold } from '@expo-google-fonts/amiri/700Bold';
import { IBMPlexSansArabic_400Regular } from '@expo-google-fonts/ibm-plex-sans-arabic/400Regular';
import { IBMPlexSansArabic_500Medium } from '@expo-google-fonts/ibm-plex-sans-arabic/500Medium';
import { IBMPlexSansArabic_600SemiBold } from '@expo-google-fonts/ibm-plex-sans-arabic/600SemiBold';
import { IBMPlexSansArabic_700Bold } from '@expo-google-fonts/ibm-plex-sans-arabic/700Bold';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { NotoNaskhArabic_400Regular } from '@expo-google-fonts/noto-naskh-arabic/400Regular';
import { NotoNaskhArabic_600SemiBold } from '@expo-google-fonts/noto-naskh-arabic/600SemiBold';
import { NotoSerif_400Regular } from '@expo-google-fonts/noto-serif/400Regular';
import { NotoSerif_600SemiBold } from '@expo-google-fonts/noto-serif/600SemiBold';

import { isRTL, type Language } from '@/lib/i18n/languages';

export const FONT_WEIGHTS = ['regular', 'medium', 'semibold', 'bold'] as const;
export type FontWeight = (typeof FONT_WEIGHTS)[number];

/**
 * One font family per weight, chosen by name, so every weight renders on every Android
 * version (a single family with several weights only loads its regular face below Android 10).
 */
const UI_FAMILIES = {
  latin: {
    regular: 'Inter_400Regular',
    medium: 'Inter_500Medium',
    semibold: 'Inter_600SemiBold',
    bold: 'Inter_700Bold',
  },
  arabic: {
    regular: 'IBMPlexSansArabic_400Regular',
    medium: 'IBMPlexSansArabic_500Medium',
    semibold: 'IBMPlexSansArabic_600SemiBold',
    bold: 'IBMPlexSansArabic_700Bold',
  },
} as const satisfies Record<'latin' | 'arabic', Record<FontWeight, string>>;

/** The design's UI font: Inter for Uzbek and Turkish, IBM Plex Sans Arabic for Arabic. */
export function uiFontFamily(language: Language, weight: FontWeight): string {
  return UI_FAMILIES[isRTL(language) ? 'arabic' : 'latin'][weight];
}

/**
 * The design's rule for text sizes: Arabic steps are 2 px larger (1 px below 15 px) with a taller
 * line, because Arabic letters are smaller and have marks above and below. `size` is the Latin
 * size from the design.
 */
export function textSize(
  language: Language,
  size: number,
): { fontSize: number; lineHeight: number } {
  if (!isRTL(language)) {
    return { fontSize: size, lineHeight: Math.round(size * 1.35) };
  }
  const fontSize = size + (size >= 15 ? 2 : 1);
  return { fontSize, lineHeight: Math.round(fontSize * 1.55) };
}

/** Reading fonts for the Arabic original (Fonts.dc.html): the client's Uthman Taha is the default. */
export const ARABIC_FONTS = ['uthman', 'naskh', 'amiri', 'plex'] as const;
export type ArabicFont = (typeof ARABIC_FONTS)[number];

/** Reading fonts for the Uzbek and Turkish text. */
export const LATIN_FONTS = ['notoSerif', 'inter'] as const;
export type LatinFont = (typeof LATIN_FONTS)[number];

export type ReadingWeight = 'regular' | 'bold';

const ARABIC_READING_FAMILIES = {
  uthman: { regular: 'UthmanTaha_400Regular', bold: 'UthmanTaha_700Bold' },
  naskh: { regular: 'NotoNaskhArabic_400Regular', bold: 'NotoNaskhArabic_600SemiBold' },
  amiri: { regular: 'Amiri_400Regular', bold: 'Amiri_700Bold' },
  plex: { regular: 'IBMPlexSansArabic_400Regular', bold: 'IBMPlexSansArabic_700Bold' },
} as const satisfies Record<ArabicFont, Record<ReadingWeight, string>>;

const LATIN_READING_FAMILIES = {
  notoSerif: { regular: 'NotoSerif_400Regular', bold: 'NotoSerif_600SemiBold' },
  inter: { regular: 'Inter_400Regular', bold: 'Inter_700Bold' },
} as const satisfies Record<LatinFont, Record<ReadingWeight, string>>;

export function arabicFontFamily(font: ArabicFont, weight: ReadingWeight): string {
  return ARABIC_READING_FAMILIES[font][weight];
}

export function latinReadingFamily(font: LatinFont, weight: ReadingWeight): string {
  return LATIN_READING_FAMILIES[font][weight];
}

/** Loaded by the root layout before the first screen; the splash screen stays up meanwhile. */
export const fontAssets: Record<string, number> = {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  IBMPlexSansArabic_400Regular,
  IBMPlexSansArabic_500Medium,
  IBMPlexSansArabic_600SemiBold,
  IBMPlexSansArabic_700Bold,
  Amiri_400Regular,
  Amiri_700Bold,
  NotoNaskhArabic_400Regular,
  NotoNaskhArabic_600SemiBold,
  NotoSerif_400Regular,
  NotoSerif_600SemiBold,
  // The client's font (resources/additional-fonts), copied into assets/fonts in Phase 1.
  UthmanTaha_400Regular: require('../../assets/fonts/UthmanTaha-Regular.otf') as number,
  UthmanTaha_700Bold: require('../../assets/fonts/UthmanTaha-Bold.otf') as number,
};
