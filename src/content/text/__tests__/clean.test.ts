import { cleanText } from '../clean';
import { normalizeArabic } from '../arabic';

describe('cleanText', () => {
  it('removes invisible marks, turns no-break spaces into spaces and collapses runs', () => {
    expect(cleanText('‏كِتَابُ  الطَّهَارَةِ ')).toBe('كِتَابُ الطَّهَارَةِ');
  });

  it('removes zero-width spaces, byte-order marks, the Arabic letter mark and soft hyphens', () => {
    expect(cleanText('﻿a​b؜c­d')).toBe('abcd');
  });

  it('removes bidi embedding and isolate controls', () => {
    expect(cleanText('‫نص‬ ⁧x⁩')).toBe('نص x');
  });

  it('turns tabs into spaces and trims', () => {
    expect(cleanText('\t a\tb  ')).toBe('a b');
  });

  it('composes to NFC', () => {
    expect(cleanText('ö')).toBe('ö');
  });

  it('strips invisible marks before matching', () => {
    expect(normalizeArabic('‏{فَرْضُ الْوُضُوءِ}')).toBe(normalizeArabic('فرض الوضوء'));
  });
});
