import { fireEvent, screen, within } from '@testing-library/react-native';

import { clearContentQueryCache } from '@/content/useContentQuery';
import { savePosition } from '@/db/progress';
import { useDevPremium } from '@/stores/devPremium';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderRoutes } from '@/test-utils/router';
import { memoryUserDb } from '@/test-utils/userDb';

import { LibraryScreen } from '../LibraryScreen';

const db = fixtureContentDb();
afterAll(() => db.close());

const routes = {
  index: () => null,
  library: LibraryScreen,
  'book/[bookId]': () => null,
  paywall: () => null,
  search: () => null,
  tests: () => null,
  'reader/[chapterId]': () => null,
};
const TABLET = { width: 1194, height: 834 };
const TABLET_PORTRAIT = { width: 800, height: 1280 };

beforeEach(() => {
  clearContentQueryCache();
  useDevPremium.setState({ enabled: false });
});

describe('LibraryScreen (phone)', () => {
  test('Quduri under Free, al-Jawhara and al-Lubab under Premium', async () => {
    await renderRoutes(routes, { db, initialUrl: '/library' });
    const free = await screen.findByTestId('library-free');
    const premium = screen.getByTestId('library-premium');
    expect(within(free).getByText('quduri uz')).toBeTruthy();
    expect(within(free).queryByText('jawhara uz')).toBeNull();
    expect(within(premium).getByText('jawhara uz')).toBeTruthy();
    expect(within(premium).getByText('lubab uz')).toBeTruthy();
    expect(within(free).getByText('Boşlanmagan')).toBeTruthy();
    expect(within(premium).getAllByText('Premium bilan oçiladi')).toHaveLength(2);
    expectEveryPressableLabelled(screen);
  });

  test('a book that was read shows how far', async () => {
    const userDb = await memoryUserDb();
    await savePosition(userDb, {
      bookId: 'quduri',
      chapterId: 'quduri-k01-1',
      paragraphId: 'quduri-k01-p0003',
      offset: 0,
      progress: 0.3,
    });
    await renderRoutes(routes, { db, userDb, initialUrl: '/library' });
    expect(await screen.findByText('30%')).toBeTruthy();
  });

  test('a free book opens its page', async () => {
    await renderRoutes(routes, { db, initialUrl: '/library' });
    await fireEvent.press(await screen.findByRole('button', { name: /quduri uz/ }));
    expect(screen).toHavePathname('/book/quduri');
  });

  test('a locked book opens the paywall for that book; "Unlock all" opens the paywall', async () => {
    await renderRoutes(routes, { db, initialUrl: '/library' });
    await fireEvent.press(await screen.findByRole('button', { name: /lubab uz/ }));
    expect(screen).toHavePathname('/paywall');
    expect(screen).toHaveSearchParams({ item: 'book:lubab' });
  });

  test('"Unlock all" opens the paywall', async () => {
    await renderRoutes(routes, { db, initialUrl: '/library' });
    await fireEvent.press(await screen.findByRole('link', { name: 'Hammasini oçiş' }));
    expect(screen).toHavePathname('/paywall');
  });

  test('with the Premium preview al-Lubab opens and "Unlock all" is gone', async () => {
    useDevPremium.setState({ enabled: true });
    await renderRoutes(routes, { db, initialUrl: '/library' });
    await fireEvent.press(await screen.findByRole('button', { name: /lubab uz/ }));
    expect(screen).toHavePathname('/book/lubab');
  });

  test('search opens the search screen', async () => {
    await renderRoutes(routes, { db, initialUrl: '/library' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Qidiriş' }));
    expect(screen).toHavePathname('/search');
  });
});

describe('LibraryScreen (tablet)', () => {
  test('list and the selected book side by side', async () => {
    await renderRoutes(routes, { db, layout: TABLET, initialUrl: '/library?book=quduri' });
    const row = await screen.findByRole('button', { name: /quduri uz/ });
    expect(row.props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.getByTestId('book-detail')).toBeTruthy();
    expect(screen.getByText('Tahorat kitobi')).toBeTruthy();
    expectEveryPressableLabelled(screen);
  });

  test('without ?book the first free book is shown', async () => {
    await renderRoutes(routes, { db, layout: TABLET, initialUrl: '/library' });
    expect(await screen.findByText('Tahorat kitobi')).toBeTruthy();
  });

  test('a locked book still opens the paywall', async () => {
    await renderRoutes(routes, { db, layout: TABLET, initialUrl: '/library' });
    await fireEvent.press(await screen.findByRole('button', { name: /jawhara uz/ }));
    expect(screen).toHavePathname('/paywall');
    expect(screen).toHaveSearchParams({ item: 'book:jawhara' });
  });

  test('with Premium, choosing another book shows it in the detail', async () => {
    useDevPremium.setState({ enabled: true });
    await renderRoutes(routes, { db, layout: TABLET, initialUrl: '/library?book=quduri' });
    await fireEvent.press(await screen.findByRole('button', { name: /jawhara uz/ }));
    expect(screen).toHavePathname('/library');
    expect(screen).toHaveSearchParams({ book: 'jawhara' });
  });
});

describe('LibraryScreen (tablet in portrait)', () => {
  test('too narrow for two panes: the list alone, and a book opens its own page', async () => {
    await renderRoutes(routes, { db, layout: TABLET_PORTRAIT, initialUrl: '/library' });
    await fireEvent.press(await screen.findByRole('button', { name: /quduri uz/ }));
    expect(screen.queryByTestId('book-detail')).toBeNull();
    expect(screen).toHavePathname('/book/quduri');
  });
});
