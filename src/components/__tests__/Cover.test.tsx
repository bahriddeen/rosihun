import { screen } from '@testing-library/react-native';

import { renderWithProviders } from '@/test-utils/render';

import { Cover } from '../Cover';

describe('Cover', () => {
  test('shows the Arabic title and, in Uzbek, the Latin label', async () => {
    await renderWithProviders(<Cover bookId="quduri" width={96} />);
    expect(screen.getByText('القدوري')).toBeTruthy();
    expect(screen.getByText('Quduriy')).toBeTruthy();
  });

  test('the lettering keeps its size with large system text (it is drawn inside the cover)', async () => {
    await renderWithProviders(<Cover bookId="quduri" width={96} />);
    expect(screen.getByText('القدوري').props.maxFontSizeMultiplier).toBe(1);
    expect(screen.getByText('Quduriy').props.maxFontSizeMultiplier).toBe(1);
  });

  test('no Latin label in the Arabic UI', async () => {
    await renderWithProviders(<Cover bookId="quduri" width={96} />, { language: 'ar' });
    expect(screen.getByText('القدوري')).toBeTruthy();
    expect(screen.queryByText('Quduriy')).toBeNull();
  });

  test('no Latin label below 70 pt wide (too small to read)', async () => {
    await renderWithProviders(<Cover bookId="quduri" width={50} />);
    expect(screen.queryByText('Quduriy')).toBeNull();
  });

  test('is 1.4 times as tall as it is wide', async () => {
    await renderWithProviders(<Cover bookId="lubab" width={100} testID="cover" />);
    expect(screen.getByTestId('cover', { includeHiddenElements: true })).toHaveStyle({
      width: 100,
      height: 140,
    });
  });
});
