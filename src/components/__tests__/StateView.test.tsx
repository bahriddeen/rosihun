import { fireEvent, screen } from '@testing-library/react-native';

import { renderWithProviders } from '@/test-utils/render';

import { StateView } from '../StateView';

describe('StateView', () => {
  test('error: default title, and the action button works', async () => {
    const retry = jest.fn();
    await renderWithProviders(
      <StateView kind="error" action={{ label: 'Qayta urinib köriş', onPress: retry }} />,
    );
    expect(screen.getByText('Nimadir notöğri ketdi')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Qayta urinib köriş' }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  test('soon: the "coming soon" title in the UI language', async () => {
    await renderWithProviders(<StateView kind="soon" />, { language: 'tr' });
    expect(screen.getByText('Yakında')).toBeTruthy();
  });

  test('loading: a spinner and a label for screen readers', async () => {
    await renderWithProviders(<StateView kind="loading" />);
    expect(screen.getByLabelText('Yuklanmoqda…')).toBeTruthy();
  });

  test('a custom title replaces the default', async () => {
    await renderWithProviders(<StateView kind="empty" title="Hali izoh yöq" />);
    expect(screen.getByText('Hali izoh yöq')).toBeTruthy();
  });
});
