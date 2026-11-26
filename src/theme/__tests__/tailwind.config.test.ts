import colors from '../colors.json';

// tailwind.config.js is CommonJS; require keeps the test independent of its module format.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const tailwindConfig = require('../../../tailwind.config.js') as {
  theme: { extend: { colors: Record<string, string> } };
};

describe('tailwind config', () => {
  test('exposes every design token as a colour class backed by a CSS variable', () => {
    const classColors = tailwindConfig.theme.extend.colors;
    expect(Object.keys(classColors)).toHaveLength(Object.keys(colors.light).length);
    expect(classColors['primary-tint']).toBe('rgb(var(--color-primary-tint) / <alpha-value>)');
    expect(classColors['ink']).toBe('rgb(var(--color-ink) / <alpha-value>)');
  });
});
