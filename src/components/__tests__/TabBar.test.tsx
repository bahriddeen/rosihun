import { fireEvent, screen } from '@testing-library/react-native';

import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { renderWithProviders } from '@/test-utils/render';

import { TabBar } from '../TabBar';

describe('TabBar', () => {
  test('every tab has its label; the active one is selected', async () => {
    await renderWithProviders(<TabBar active="library" onSelect={jest.fn()} />);
    for (const label of ['Boş sahifa', 'Kitoblar', 'Testlar', 'Manbalar', 'Profil']) {
      expect(screen.getByRole('tab', { name: label })).toBeTruthy();
    }
    expect(screen.getByRole('tab', { name: 'Kitoblar' })).toBeSelected();
    expect(screen.getByRole('tab', { name: 'Testlar' })).not.toBeSelected();
    expectEveryPressableLabelled(screen);
  });

  test('tapping a tab selects it', async () => {
    const onSelect = jest.fn();
    await renderWithProviders(<TabBar active="index" onSelect={onSelect} />);
    fireEvent.press(screen.getByRole('tab', { name: 'Testlar' }));
    expect(onSelect).toHaveBeenCalledWith('tests');
  });

  test('Arabic labels, fifth tab is Settings', async () => {
    await renderWithProviders(<TabBar active="index" onSelect={jest.fn()} />, { language: 'ar' });
    expect(screen.getByRole('tab', { name: 'الإعدادات' })).toBeTruthy();
  });
});
