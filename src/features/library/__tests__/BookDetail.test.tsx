import { fireEvent, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { clearContentQueryCache } from '@/content/useContentQuery';
import { useDevPremium } from '@/stores/devPremium';
import { useReadingRecent } from '@/stores/readingRecent';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderRoutes } from '@/test-utils/router';

import { BookScreen } from '../BookDetail';

const db = fixtureContentDb();
afterAll(() => db.close());

const routes = {
  index: () => null,
  'book/[bookId]': BookScreen,
  library: () => null,
  paywall: () => null,
  tests: () => null,
  'reader/[chapterId]': () => null,
};

beforeEach(() => {
  clearContentQueryCache();
  useReadingRecent.setState({ last: null, byBook: {} });
  useDevPremium.setState({ enabled: false });
});

describe('Book page', () => {
  test('Quduri: one row per kitab with the topic title and the Arabic title', async () => {
    await renderRoutes(routes, { db, initialUrl: '/book/quduri' });
    expect(await screen.findByText('Tahorat kitobi')).toBeTruthy();
    expect(screen.getByText('كِتَابُ الطَّهَارَةِ')).toBeTruthy();
    expect(screen.getAllByTestId('lesson-row')).toHaveLength(1);
    expect(screen.getByText('0 / 1 yeçilgan')).toBeTruthy();
    expectEveryPressableLabelled(screen);
  });

  test('Arabic lesson titles have a text colour (black would vanish in dark mode)', async () => {
    await renderRoutes(routes, { db, initialUrl: '/book/quduri' });
    const arabic = await screen.findByText('كِتَابُ الطَّهَارَةِ');
    expect(StyleSheet.flatten(arabic.props.style).color).toBeDefined();
  });

  test("a lesson's question chip opens the test builder on that topic", async () => {
    await renderRoutes(routes, { db, initialUrl: '/book/quduri' });
    await fireEvent.press(await screen.findByRole('button', { name: /1 savol/ }));
    expect(screen).toHavePathname('/tests');
    expect(screen).toHaveSearchParams({ topic: 'quduri-k01' });
  });

  test('a lesson opens the reader at its first chapter', async () => {
    await renderRoutes(routes, { db, initialUrl: '/book/quduri' });
    await fireEvent.press(await screen.findByRole('button', { name: /Tahorat kitobi/ }));
    expect(screen).toHavePathname('/reader/quduri-k01-1');
  });

  test('start reading, then continue where the book was left', async () => {
    await renderRoutes(routes, { db, initialUrl: '/book/quduri' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Öqişni boşlang' }));
    expect(screen).toHavePathname('/reader/quduri-k01-1');
  });

  test('"Continue reading" when a chapter of the book was opened', async () => {
    useReadingRecent.setState({ last: null, byBook: { quduri: 'quduri-k01-1' } });
    await renderRoutes(routes, { db, initialUrl: '/book/quduri' });
    expect(await screen.findByRole('button', { name: 'Öqişni davom ettiriş' })).toBeTruthy();
    expect(screen.getByText('100% öqildi')).toBeTruthy();
  });

  test("Quduri's Test button opens the test builder with volume 1", async () => {
    await renderRoutes(routes, { db, initialUrl: '/book/quduri' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Test' }));
    expect(screen).toHavePathname('/tests');
    expect(screen).toHaveSearchParams({ volume: '1' });
  });

  test('the commentaries have no Test button and no question chips', async () => {
    useDevPremium.setState({ enabled: true });
    await renderRoutes(routes, { db, initialUrl: '/book/jawhara' });
    expect(await screen.findAllByTestId('lesson-row')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: 'Test' })).toBeNull();
    expect(screen.queryByRole('button', { name: /savol/ })).toBeNull();
  });

  test('the Notes tab shows its empty state', async () => {
    await renderRoutes(routes, { db, initialUrl: '/book/quduri' });
    await fireEvent.press(await screen.findByRole('tab', { name: /Izohlar/ }));
    expect(screen.getByText('Hali izoh yöq')).toBeTruthy();
    expect(screen.queryByTestId('lesson-row')).toBeNull();
  });

  test('an unknown book shows the error state', async () => {
    await renderRoutes(routes, { db, initialUrl: '/book/nahv' });
    expect(await screen.findByText('Kitob topilmadi')).toBeTruthy();
  });

  test('a locked book opened directly shows the locked state, whose button opens the paywall', async () => {
    await renderRoutes(routes, { db, initialUrl: '/book/jawhara' });
    expect(await screen.findByText('Premium bilan oçiladi')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Premium’ni köriş' }));
    expect(screen).toHavePathname('/paywall');
    expect(screen).toHaveSearchParams({ item: 'book:jawhara' });
  });

  test('a tablet in portrait keeps the book page (no room for the split view)', async () => {
    await renderRoutes(routes, {
      db,
      layout: { width: 800, height: 1280 },
      initialUrl: '/book/quduri',
    });
    expect(await screen.findByText('Tahorat kitobi')).toBeTruthy();
    expect(screen).toHavePathname('/book/quduri');
  });

  test('on a tablet in landscape the book page becomes the Library split view', async () => {
    await renderRoutes(routes, {
      db,
      layout: { width: 1194, height: 834 },
      initialUrl: '/book/quduri',
    });
    expect(screen).toHavePathname('/library');
    expect(screen).toHaveSearchParams({ book: 'quduri' });
  });
});
