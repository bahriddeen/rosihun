import { isArabicCell, splitTitle, unfoldRepeatedColumns } from '../tables';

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

describe('unfoldRepeatedColumns', () => {
  const cell = (uz: string) =>
    uz === '' ? { uz, tr: '', ar: '' } : { uz, tr: `${uz} tr`, ar: `${uz} ar` };
  const cells = (...values: string[]) => values.map(cell);

  test('a header repeated side by side (Soni, Beriladi, Soni, Beriladi): the right half goes below', () => {
    const header = cells('Soni', 'Beriladi', 'Soni', 'Beriladi');
    const rows = [cells('5–9', '1 qöy', '125', '2 Hiqqa'), cells('10–14', '2 qöy', '130', '')];
    expect(unfoldRepeatedColumns(header, rows)).toEqual({
      header: cells('Soni', 'Beriladi'),
      rows: [
        cells('5–9', '1 qöy'),
        cells('10–14', '2 qöy'),
        cells('125', '2 Hiqqa'),
        cells('130', ''),
      ],
    });
  });

  test('empty cells in the right half are left out', () => {
    const header = cells('Soni', 'Beriladi', 'Soni', 'Beriladi');
    const rows = [cells('5–9', '1 qöy', '125', '2 Hiqqa'), cells('10–14', '2 qöy', '', '')];
    expect(unfoldRepeatedColumns(header, rows).rows).toEqual([
      cells('5–9', '1 qöy'),
      cells('10–14', '2 qöy'),
      cells('125', '2 Hiqqa'),
    ]);
  });

  test.each([
    ['different halves', cells('Masala', 'Abu Hanifa', 'Abu Yusuf', 'Asos')],
    ['an odd number of columns', cells('', 'Yopiq', 'Oçiq')],
    ['two columns', cells('Soni', 'Beriladi')],
  ])('%s: unchanged', (_name, header) => {
    const rows = [header.map((_, i) => cell(`r${i}`))];
    expect(unfoldRepeatedColumns(header, rows)).toEqual({ header, rows });
  });

  test('no header: unchanged', () => {
    const rows = [cells('a', 'b', 'a', 'b')];
    expect(unfoldRepeatedColumns(null, rows)).toEqual({ header: null, rows });
  });
});
