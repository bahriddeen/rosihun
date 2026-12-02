import { fireEvent, screen } from '@testing-library/react-native';

import { DEFAULT_SETTINGS, useSettings } from '@/stores/settings';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { renderRoutes } from '@/test-utils/router';

import { DisplaySheet } from '../DisplaySheet';

function Harness() {
  return <DisplaySheet visible bookId="jawhara" onClose={() => undefined} />;
}
const routes = { index: Harness, 'settings/fonts': () => null };

beforeEach(() => {
  useSettings.setState({ reading: DEFAULT_SETTINGS.reading, bookReading: {} });
});

const book = () => useSettings.getState().bookReading.jawhara;

describe('DisplaySheet', () => {
  test('shows the current size as "17 · arabça 20" and limits the steps', async () => {
    await renderRoutes(routes);
    expect(screen.getByText('17 · arabça 20')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Kiçikroq matn' }));
    expect(screen.getByText('15 · arabça 18')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Kiçikroq matn' }).props.accessibilityState,
    ).toMatchObject({ disabled: true });
  });

  test('theme, Arabic font, spacing and harakat are saved for this book only', async () => {
    await renderRoutes(routes);
    await fireEvent.press(screen.getByRole('radio', { name: /Sepiya/ }));
    await fireEvent.press(screen.getByRole('radio', { name: /Amiri/ }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Keng' }));
    await fireEvent(
      screen.getByRole('switch', { name: 'Harakatlarni körsatiş' }),
      'valueChange',
      false,
    );
    expect(book()).toEqual({ theme: 'sepia', arabicFont: 'amiri', spacing: 2, harakat: false });
    expect(useSettings.getState().reading).toEqual(DEFAULT_SETTINGS.reading);
    expect(screen.getByRole('radio', { name: /Amiri/ }).props.accessibilityState).toMatchObject({
      selected: true,
    });
  });

  test('the link opens the default fonts in Settings', async () => {
    await renderRoutes(routes);
    await fireEvent.press(
      screen.getByRole('link', { name: 'Standart şriftlarni Sozlamalarda tanlaş' }),
    );
    expect(screen).toHavePathname('/settings/fonts');
  });

  test('every control is labelled', async () => {
    await renderRoutes(routes);
    expectEveryPressableLabelled(screen);
  });
});
