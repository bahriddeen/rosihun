import { fontAssets } from '@/theme/fonts';

function bundled(name: string): number {
  const asset = fontAssets[name];
  if (asset === undefined) throw new Error(`fonts.ts has no font ${name}`);
  return asset;
}

/**
 * The bundled asset of each font file the reader page loads (READER_FONT_FACES): the same files the
 * app itself loads at start, so nothing is bundled twice.
 */
export const READER_FONT_FILES: Record<string, number> = {
  'UthmanTaha-Regular.otf': bundled('UthmanTaha_400Regular'),
  'UthmanTaha-Bold.otf': bundled('UthmanTaha_700Bold'),
  'NotoNaskhArabic_400Regular.ttf': bundled('NotoNaskhArabic_400Regular'),
  'NotoNaskhArabic_600SemiBold.ttf': bundled('NotoNaskhArabic_600SemiBold'),
  'Amiri_400Regular.ttf': bundled('Amiri_400Regular'),
  'Amiri_700Bold.ttf': bundled('Amiri_700Bold'),
  'IBMPlexSansArabic_400Regular.ttf': bundled('IBMPlexSansArabic_400Regular'),
  'IBMPlexSansArabic_700Bold.ttf': bundled('IBMPlexSansArabic_700Bold'),
  'NotoSerif_400Regular.ttf': bundled('NotoSerif_400Regular'),
  'NotoSerif_600SemiBold.ttf': bundled('NotoSerif_600SemiBold'),
  'Inter_400Regular.ttf': bundled('Inter_400Regular'),
  'Inter_600SemiBold.ttf': bundled('Inter_600SemiBold'),
};
