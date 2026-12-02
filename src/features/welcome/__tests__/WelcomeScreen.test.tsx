import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';

import { switchLanguage } from '@/lib/i18n/switchLanguage';
import { useSettings } from '@/stores/settings';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { renderWithProviders } from '@/test-utils/render';

import { WelcomeScreen } from '../WelcomeScreen';

jest.mock('@/lib/i18n/switchLanguage', () => ({
  switchLanguage: jest.fn(() => Promise.resolve('applied')),
}));

describe('WelcomeScreen', () => {
  beforeEach(() => {
    useSettings.setState({ onboarded: false, language: null });
    jest.mocked(switchLanguage).mockClear();
  });

  test('logo, verse, three languages; everything labelled', async () => {
    await renderWithProviders(<WelcomeScreen />);
    expect(screen.getAllByLabelText('Rosihun').length).toBeGreaterThan(0);
    expect(screen.getByText('وَالرَّاسِخُونَ فِي الْعِلْمِ')).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Özbekça' })).toBeSelected();
    expectEveryPressableLabelled(screen);
  });

  test('scrolls, so Start stays reachable on a phone held sideways or with large text', async () => {
    await renderWithProviders(<WelcomeScreen />, { layout: { width: 844, height: 390 } });
    expect(
      within(screen.getByTestId('welcome-scroll')).getByRole('button', { name: 'Boşlaş' }),
    ).toBeTruthy();
  });

  test('picking Turkish switches the language and does not finish onboarding', async () => {
    await renderWithProviders(<WelcomeScreen />);
    fireEvent.press(screen.getByRole('radio', { name: 'Türkçe' }));
    await waitFor(() => expect(switchLanguage).toHaveBeenCalledWith('tr'));
    expect(useSettings.getState().onboarded).toBe(false);
  });

  test('"Start" finishes onboarding and keeps the shown language', async () => {
    await renderWithProviders(<WelcomeScreen />);
    fireEvent.press(screen.getByRole('button', { name: 'Boşlaş' }));
    expect(useSettings.getState().onboarded).toBe(true);
    expect(useSettings.getState().language).toBe('uz');
  });
});
