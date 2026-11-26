// Per-weight imports bundle only the font files the app uses.
import { IBMPlexSansArabic_400Regular } from '@expo-google-fonts/ibm-plex-sans-arabic/400Regular';
import { IBMPlexSansArabic_500Medium } from '@expo-google-fonts/ibm-plex-sans-arabic/500Medium';
import { IBMPlexSansArabic_600SemiBold } from '@expo-google-fonts/ibm-plex-sans-arabic/600SemiBold';
import { IBMPlexSansArabic_700Bold } from '@expo-google-fonts/ibm-plex-sans-arabic/700Bold';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';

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
};
