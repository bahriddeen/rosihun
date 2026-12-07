import { fireEvent, screen } from '@testing-library/react-native';

import { clearContentQueryCache } from '@/content/useContentQuery';
import { addDays, localDay } from '@/db/localDay';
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

  test('stats from saved results: streak, solved, % correct', async () => {
    const userDb = await memoryUserDb();
    const today = localDay(Date.now());
    await userDb.run(
      'INSERT INTO activity_days (day, answered, correct, reading_ms) VALUES (?, 4, 3, 0), (?, 0, 0, 130000)',
      [addDays(today, -1), today],
    );
    await userDb.run(
      "INSERT INTO question_stats VALUES ('q1', 't', 1, 1, 1, 1, 1), ('q2', 't', 1, 0, 0, 0, 1)",
      [],
    );
    await renderRoutes(routes, { db, userDb });
    expect(await screen.findByLabelText('2 kun ketma-ket')).toBeTruthy();
    expect(screen.getByLabelText('1 savol yeçildi')).toBeTruthy();
    expect(screen.getByLabelText('75% töğri javob')).toBeTruthy();
    expect(screen.queryByText('Natijalar keyingi yangilanişda saqlana boşlaydi.')).toBeNull();
  });

  test('no results yet: 0, 0 and a dash', async () => {
    await renderRoutes(routes, { db });
    expect(await screen.findByLabelText('0 kun ketma-ket')).toBeTruthy();
    expect(screen.getByLabelText('0 savol yeçildi')).toBeTruthy();
    expect(screen.getByLabelText('— töğri javob')).toBeTruthy();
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
