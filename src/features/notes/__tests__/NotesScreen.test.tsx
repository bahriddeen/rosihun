import { fireEvent, screen } from '@testing-library/react-native';

import { clearContentQueryCache } from '@/content/useContentQuery';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderRoutes } from '@/test-utils/router';

import { NotesScreen } from '../NotesScreen';

const db = fixtureContentDb();
afterAll(() => db.close());

const routes = { index: () => null, notes: NotesScreen };

beforeEach(() => clearContentQueryCache());

describe('NotesScreen', () => {
  test('the empty state, four filters with 0 and the book name', async () => {
    await renderRoutes(routes, { db, initialUrl: '/notes?book=quduri' });
    expect(await screen.findByText('quduri uz')).toBeTruthy();
    expect(screen.getByText('Hali izoh yoki belgi yöq')).toBeTruthy();
    for (const name of ['Barçasi · 0', 'Izohli · 0', 'Belgilar · 0', 'Xatçöplar · 0']) {
      expect(screen.getByRole('checkbox', { name })).toBeTruthy();
    }
    expect(
      screen.getByRole('checkbox', { name: 'Barçasi · 0' }).props.accessibilityState,
    ).toMatchObject({ checked: true });
    expectEveryPressableLabelled(screen);
  });

  test('filters and colours can be chosen (they apply once notes exist)', async () => {
    await renderRoutes(routes, { db, initialUrl: '/notes?book=quduri' });
    await fireEvent.press(await screen.findByRole('checkbox', { name: 'Belgilar · 0' }));
    expect(
      screen.getByRole('checkbox', { name: 'Belgilar · 0' }).props.accessibilityState,
    ).toMatchObject({ checked: true });
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Kök' }));
    expect(screen.getByRole('checkbox', { name: 'Kök' }).props.accessibilityState).toMatchObject({
      checked: true,
    });
  });

  test('without a book it covers all books', async () => {
    await renderRoutes(routes, { db, initialUrl: '/notes' });
    expect(await screen.findByText('Barça kitoblar')).toBeTruthy();
  });
});
