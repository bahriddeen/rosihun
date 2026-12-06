import { fireEvent, screen } from '@testing-library/react-native';

import { clearContentQueryCache } from '@/content/useContentQuery';
import { savePosition } from '@/db/progress';
import { useDevPremium } from '@/stores/devPremium';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderRoutes } from '@/test-utils/router';
import { memoryUserDb } from '@/test-utils/userDb';

import { HomeScreen } from '../HomeScreen';

const db = fixtureContentDb();
afterAll(() => db.close());

const routes = {
  index: HomeScreen,
  'book/[bookId]': () => null,
  paywall: () => null,
  library: () => null,
  tests: () => null,
  search: () => null,
  'reader/[chapterId]': () => null,
};

beforeEach(() => {
  clearContentQueryCache();
  useDevPremium.setState({ enabled: false });
});

describe('HomeScreen (phone)', () => {
  test('first run: a start-reading card and the start-a-test card, no percentage', async () => {
    await renderRoutes(routes, { db });
    expect(await screen.findByText('Öqişni boşlang')).toBeTruthy();
    expect(screen.getByText('Mavzularni tanlang va boşlang')).toBeTruthy();
    expect(screen.queryByText(/%/)).toBeNull();
    expectEveryPressableLabelled(screen);
  });

  test('a locked book opens the paywall for that book', async () => {
    await renderRoutes(routes, { db });
    await fireEvent.press(await screen.findByRole('button', { name: /jawhara uz/ }));
    expect(screen).toHavePathname('/paywall');
    expect(screen).toHaveSearchParams({ item: 'book:jawhara' });
  });

  test('with the Premium preview the same book opens', async () => {
    useDevPremium.setState({ enabled: true });
    await renderRoutes(routes, { db });
    await fireEvent.press(await screen.findByRole('button', { name: /jawhara uz/ }));
    expect(screen).toHavePathname('/book/jawhara');
  });

  test('continue reading: the saved chapter, with how much of its book is read', async () => {
    const userDb = await memoryUserDb();
    await savePosition(userDb, {
      bookId: 'quduri',
      chapterId: 'quduri-k01-1',
      paragraphId: 'quduri-k01-p0003',
      offset: 0,
      progress: 0.4,
    });
    await renderRoutes(routes, { db, userDb });
    expect(await screen.findByText('Davom etiş')).toBeTruthy();
    // The card and the book's tile both show it (the fixture's Quduri has one chapter).
    expect(screen.getAllByText(/40%/).length).toBeGreaterThanOrEqual(2);
    await fireEvent.press(screen.getByRole('button', { name: /Davom etiş/ }));
    expect(screen).toHavePathname('/reader/quduri-k01-1');
  });
});

describe('HomeScreen (tablet)', () => {
  test('weekly goal card and three quick actions', async () => {
    await renderRoutes(routes, { db, layout: { width: 1194, height: 834 } });
    expect(await screen.findByText('Haftalik maqsad')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Mavzu böyiça test/ })).toBeTruthy();
    expect(screen.getByText('Xatolar ustida işlaş')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Kartoçkalar/ })).toBeTruthy();
    expectEveryPressableLabelled(screen);
  });

  test('a free book opens in the library split view', async () => {
    await renderRoutes(routes, { db, layout: { width: 1194, height: 834 } });
    await fireEvent.press(await screen.findByRole('button', { name: /quduri uz/ }));
    expect(screen).toHavePathname('/library');
    expect(screen).toHaveSearchParams({ book: 'quduri' });
  });
});

describe('HomeScreen (tablet held upright)', () => {
  test('"Lessons" opens the book page (no split view below 1024 pt)', async () => {
    await renderRoutes(routes, { db, layout: { width: 800, height: 1280 } });
    await fireEvent.press(await screen.findByRole('button', { name: 'Darslar' }));
    expect(screen).toHavePathname('/book/quduri');
  });
});

describe('HomeScreen (Arabic)', () => {
  test('renders with Arabic labels', async () => {
    await renderRoutes(routes, { db, language: 'ar' });
    expect(await screen.findByText('ماذا نتعلم اليوم؟')).toBeTruthy();
    expect(screen.getByText('الكتب')).toBeTruthy();
  });
});
