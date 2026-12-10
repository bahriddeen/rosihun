import colors from '../colors.json';

type Scheme = 'light' | 'dark';
type Token = keyof (typeof colors)['light'];

/** WCAG relative luminance of a #RRGGBB colour. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}

const ratio = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05);
};

/** Text colour on background colour, as the screens use them. */
const PAIRS: [text: Token, background: Token][] = [
  ['ink', 'bg'],
  ['ink', 'surface'],
  ['ink', 'surface2'],
  ['ink2', 'bg'],
  ['ink2', 'surface'],
  ['ink2', 'surface2'],
  ['onPrimary', 'primary'],
  ['primary', 'surface'],
  ['primary', 'primaryTint'],
  ['accentInk', 'surface2'],
  ['correctInk', 'correctBg'],
  ['wrongInk', 'wrongBg'],
  ['missedInk', 'missedBg'],
  ['neutralInk', 'neutralBg'],
];

describe.each<Scheme>(['light', 'dark'])('%s theme', (scheme) => {
  test('every text colour reaches 4.5:1 on its background (WCAG AA)', () => {
    const low = PAIRS.map(([text, bg]) => ({
      pair: `${text} on ${bg}`,
      ratio: Math.round(ratio(colors[scheme][text], colors[scheme][bg]) * 100) / 100,
    })).filter((p) => p.ratio < 4.5);
    expect(low).toEqual([]);
  });
});
