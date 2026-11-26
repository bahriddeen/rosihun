import {
  darkColors,
  hexToRgbTriplet,
  lightColors,
  resolveColorScheme,
  themeVariables,
} from '../tokens';

describe('design tokens', () => {
  test('light and dark define the same tokens', () => {
    expect(Object.keys(darkColors).sort()).toEqual(Object.keys(lightColors).sort());
  });

  test('every token is a six-digit hex colour', () => {
    for (const value of [...Object.values(lightColors), ...Object.values(darkColors)]) {
      expect(value).toMatch(/^#[0-9A-F]{6}$/i);
    }
  });

  test('match the design board (Tokens.dc.html)', () => {
    expect(lightColors.bg).toBe('#FAF7F0');
    expect(darkColors.bg).toBe('#111514');
    expect(lightColors.primary).toBe('#0E5A47');
    expect(darkColors.primary).toBe('#4DB08F');
    expect(lightColors.wrongLine).toBe('#C8513F');
    expect(darkColors.focus).toBe('#6FA8F0');
  });
});

describe('resolveColorScheme', () => {
  test('explicit preference wins over the system', () => {
    expect(resolveColorScheme('light', 'dark')).toBe('light');
    expect(resolveColorScheme('dark', 'light')).toBe('dark');
  });

  test('system preference follows the device', () => {
    expect(resolveColorScheme('system', 'dark')).toBe('dark');
    expect(resolveColorScheme('system', 'light')).toBe('light');
  });

  test('falls back to light when the device reports nothing', () => {
    expect(resolveColorScheme('system', null)).toBe('light');
    expect(resolveColorScheme('system', undefined)).toBe('light');
  });
});

describe('themeVariables', () => {
  test('turns tokens into the CSS variables NativeWind classes read', () => {
    const variables = themeVariables('dark');
    expect(variables['--color-primary']).toBe('77 176 143');
    expect(variables['--color-line-strong']).toBe('107 117 112');
  });

  test('defines one variable per token', () => {
    expect(Object.keys(themeVariables('light'))).toHaveLength(Object.keys(lightColors).length);
  });
});

describe('hexToRgbTriplet', () => {
  test('converts a hex colour to an "r g b" triplet', () => {
    expect(hexToRgbTriplet('#0E5A47')).toBe('14 90 71');
  });

  test('rejects malformed colours', () => {
    expect(() => hexToRgbTriplet('#XYZ')).toThrow();
  });
});
