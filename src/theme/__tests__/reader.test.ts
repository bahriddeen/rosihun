import { READER_SIZES, READER_SPACING, READER_THEMES } from '../reader';

describe('reader themes', () => {
  test('every theme has four highlight colours', () => {
    for (const theme of Object.values(READER_THEMES)) {
      expect(theme.highlights).toHaveLength(4);
    }
  });

  test('sepia matches the design board (Tokens.dc.html)', () => {
    expect(READER_THEMES.sepia).toMatchObject({
      bg: '#F3E9D2',
      ink: '#4A3B2A',
      ink2: '#6B563D',
      surface: '#EADFC4',
      line: '#D8C8A4',
      highlights: ['#EBD08A', '#CFDDB0', '#C9D7E4', '#E8C7C9'],
    });
  });

  test('light and dark highlight sets match the design board', () => {
    expect(READER_THEMES.light.highlights).toEqual(['#F8E3A0', '#D6EBC8', '#D3E3F5', '#F6D5DC']);
    expect(READER_THEMES.dark.highlights).toEqual(['#5A4818', '#2C4728', '#24395A', '#57303B']);
  });

  test('every value is a six-digit hex colour', () => {
    for (const theme of Object.values(READER_THEMES)) {
      const { highlights, ...rest } = theme;
      for (const value of [...highlights, ...Object.values(rest)]) {
        expect(value).toMatch(/^#[0-9A-F]{6}$/i);
      }
    }
  });
});

describe('reader sizes and spacing (Typography board)', () => {
  test('six text sizes per script, Arabic larger', () => {
    expect(READER_SIZES).toEqual({
      latin: [15, 17, 18, 20, 23, 26],
      arabic: [18, 20, 22, 24, 28, 32],
    });
  });

  test('three line spacings per script', () => {
    expect(READER_SPACING).toEqual({ latin: [1.5, 1.65, 1.8], arabic: [1.8, 1.9, 2.0] });
  });
});
