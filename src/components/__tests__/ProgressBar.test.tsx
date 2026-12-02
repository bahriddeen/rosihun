import { screen } from '@testing-library/react-native';

import { renderWithProviders } from '@/test-utils/render';

import { ProgressBar } from '../ProgressBar';

const fill = () => screen.getByTestId('progress-fill', { includeHiddenElements: true });

describe('ProgressBar', () => {
  test('fills to the value as a percentage', async () => {
    await renderWithProviders(<ProgressBar value={0.42} label="42%" />);
    expect(fill()).toHaveStyle({ width: '42%' });
  });

  test('clamps values outside 0…1', async () => {
    await renderWithProviders(<ProgressBar value={1.7} label="100%" />);
    expect(fill()).toHaveStyle({ width: '100%' });
  });

  test('a negative value is empty', async () => {
    await renderWithProviders(<ProgressBar value={-0.2} label="0%" />);
    expect(fill()).toHaveStyle({ width: '0%' });
  });

  test('tells screen readers the progress', async () => {
    await renderWithProviders(<ProgressBar value={0.42} label="42%" />);
    expect(screen.getByRole('progressbar')).toHaveAccessibilityValue({ min: 0, max: 100, now: 42 });
  });
});
