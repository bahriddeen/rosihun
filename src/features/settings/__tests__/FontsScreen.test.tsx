import { fireEvent, screen } from '@testing-library/react-native';

import { DEFAULT_READING, useSettings } from '@/stores/settings';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { renderRoutes } from '@/test-utils/router';

import { FontsScreen } from '../FontsScreen';

const open = () =>
  renderRoutes({ 'settings/fonts': FontsScreen }, { initialUrl: '/settings/fonts' });

beforeEach(() => useSettings.setState({ reading: DEFAULT_READING }));

describe('FontsScreen', () => {
  test('a sample, four Arabic fonts (Usmon Toha by default), two Latin fonts; labelled', async () => {
    await open();
    expect(screen.getByText('Namuna')).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(6);
    expect(screen.getByRole('radio', { name: 'Usmon Toha, Standart' })).toBeSelected();
    expect(screen.getByRole('radio', { name: 'Noto Serif' })).toBeSelected();
    expectEveryPressableLabelled(screen);
  });

  test('choosing Amiri makes it the default Arabic font', async () => {
    await open();
    await fireEvent.press(screen.getByRole('radio', { name: 'Amiri' }));
    expect(useSettings.getState().reading.arabicFont).toBe('amiri');
    expect(screen.getByRole('radio', { name: 'Amiri' })).toBeSelected();
  });

  test('choosing Inter makes it the default Latin font', async () => {
    await open();
    await fireEvent.press(screen.getByRole('radio', { name: 'Inter' }));
    expect(useSettings.getState().reading.latinFont).toBe('inter');
  });

  test('the size buttons change the default size and the sample', async () => {
    await open();
    expect(screen.getByText('17 · arabça 20')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Kattaroq matn' }));
    expect(useSettings.getState().reading.size).toBe(2);
    expect(screen.getByText('18 · arabça 22')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Kiçikroq matn' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Kiçikroq matn' }));
    expect(useSettings.getState().reading.size).toBe(0);
    expect(screen.getByRole('button', { name: 'Kiçikroq matn' })).toBeDisabled();
  });
});
