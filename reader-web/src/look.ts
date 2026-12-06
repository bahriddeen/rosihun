import type { ReaderLook } from '../../src/features/reader/bridge';
import { ARABIC_PAGE_FAMILIES, LATIN_PAGE_FAMILIES } from '../../src/features/reader/web/fontFaces';

/** Puts the reading settings into the CSS variables reader.css uses. */
export function applyLook(target: HTMLElement, look: ReaderLook): void {
  const { colors } = look;
  const values: Record<string, string> = {
    '--bg': colors.bg,
    '--surface': colors.surface,
    '--ink': colors.ink,
    '--ink2': colors.ink2,
    '--line': colors.line,
    '--ar-ink': colors.arInk,
    '--accent': look.accent,
    '--font': `'${ARABIC_PAGE_FAMILIES[look.arabicFont]}'`,
    '--latin-font': `'${LATIN_PAGE_FAMILIES[look.latinFont]}'`,
    '--size': `${look.fontSize}px`,
    '--leading': String(look.lineHeight),
    '--side': `${look.side}px`,
  };
  colors.highlights.forEach((colour, i) => {
    values[`--hl-${i}`] = colour;
  });
  for (const [name, value] of Object.entries(values)) target.style.setProperty(name, value);
  target.style.colorScheme = look.theme === 'dark' ? 'dark' : 'light';
}
