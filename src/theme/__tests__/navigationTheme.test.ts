import { navigationThemeFor } from '../navigationTheme';

describe('navigationThemeFor', () => {
  test('dark scheme uses the dark tokens for screens, tab bar and accents', () => {
    const theme = navigationThemeFor('dark');
    expect(theme.dark).toBe(true);
    expect(theme.colors.background).toBe('#111514');
    expect(theme.colors.card).toBe('#1A1F1D');
    expect(theme.colors.primary).toBe('#4DB08F');
    expect(theme.colors.text).toBe('#E6E2D8');
  });

  test('light scheme uses the light tokens', () => {
    const theme = navigationThemeFor('light');
    expect(theme.dark).toBe(false);
    expect(theme.colors.background).toBe('#FAF7F0');
    expect(theme.colors.border).toBe('#E2DCCD');
  });
});
