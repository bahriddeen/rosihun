import { isArabicCell, splitTitle } from '../tables';

const title = (uz: string, ar: string) => ({ uz, tr: uz, ar });

describe('splitTitle', () => {
  test('the Arabic name at the end of a title goes to the side', () => {
    expect(splitTitle(title('Tuya الإبل', 'الإبل'), 'uz')).toEqual({
      main: 'Tuya',
      arabic: 'الإبل',
    });
    expect(splitTitle(title('🤒 Uzr egalari أصحاب الأعذار', '🤒 أصحاب الأعذار'), 'uz')).toEqual({
      main: '🤒 Uzr egalari',
      arabic: 'أصحاب الأعذار',
    });
  });

  test('titles without Arabic stay whole; the Arabic UI shows the Arabic title alone', () => {
    expect(splitTitle(title('Ekinlar (uşr)', 'الزروع والثمار'), 'uz')).toEqual({
      main: 'Ekinlar (uşr)',
      arabic: null,
    });
    expect(splitTitle(title('Tuya الإبل', 'الإبل'), 'ar')).toEqual({ main: 'الإبل', arabic: null });
    expect(splitTitle(null, 'uz')).toEqual({ main: null, arabic: null });
  });
});

describe('isArabicCell', () => {
  test('cells that start with Arabic letters (after emoji, digits or marks)', () => {
    expect(isArabicCell('شاة')).toBe(true);
    expect(isArabicCell('🐑💧 بول ما يؤكل لحمه')).toBe(true);
    expect(isArabicCell('٥–٩')).toBe(false);
    expect(isArabicCell('1 qöy')).toBe(false);
    expect(isArabicCell('')).toBe(false);
  });
});
