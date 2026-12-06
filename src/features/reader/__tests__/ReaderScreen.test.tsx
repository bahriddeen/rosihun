import { fireEvent, screen } from '@testing-library/react-native';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { StyleSheet } from 'react-native';

import { clearContentQueryCache } from '@/content/useContentQuery';
import { listBookmarks, toggleBookmark } from '@/db/bookmarks';
import { getPosition, lastRead, savePosition } from '@/db/progress';
import { useDevPremium } from '@/stores/devPremium';
import { DEFAULT_READING, DEFAULT_SETTINGS, useSettings } from '@/stores/settings';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderRoutes } from '@/test-utils/router';
import { memoryUserDb, type TestUserDb } from '@/test-utils/userDb';
import { injectedMessages, sendFromPage } from '@/test-utils/webview';
import { READER_THEMES } from '@/theme/reader';

import { openNodeContentDb } from '../../../../scripts/content/db/nodeContentDb';
import type { AppToPage } from '../bridge';
import { ReaderScreen } from '../ReaderScreen';
import { readerLook } from '../readerLook';
import { preparedPage } from '../web/preparePage';

jest.mock('../web/preparePage', () => ({
  preparedPage: jest.fn(),
}));
const PAGE = { uri: 'file:///cache/reader/v1/index.html', folder: 'file:///cache/reader/v1/' };
const prepared = jest.mocked(preparedPage);

const db = fixtureContentDb();
afterAll(() => db.close());

const routes = {
  index: () => null,
  'reader/[chapterId]': ReaderScreen,
  notes: () => null,
  paywall: () => null,
  tests: () => null,
  'settings/fonts': () => null,
};
const WIDE = { width: 1194, height: 834 };
const PAGE_ID = 'reader-page';

let userDb: TestUserDb;
beforeEach(async () => {
  userDb = await memoryUserDb();
  clearContentQueryCache();
  prepared.mockReset();
  prepared.mockResolvedValue(PAGE);
  useDevPremium.setState({ enabled: false });
  useSettings.setState({ reading: DEFAULT_SETTINGS.reading, bookReading: {} });
});
afterEach(() => userDb.close());

const sent = () => injectedMessages(screen, PAGE_ID);
const loads = () =>
  sent().filter((m): m is Extract<AppToPage, { type: 'load' }> => m.type === 'load');

/** Opens the reader and lets the page say it is ready. */
async function openReader(initialUrl: string, options: { layout?: typeof WIDE } = {}) {
  await renderRoutes(routes, { db, userDb, initialUrl, ...options });
  await screen.findByTestId(PAGE_ID);
  await sendFromPage(screen, { type: 'ready' }, PAGE_ID);
}

/** A position report from the page. */
function position(
  chapterId: string,
  paragraphId: string,
  progress: number,
  offset = 0,
  last = paragraphId,
) {
  return {
    type: 'position' as const,
    chapterId,
    paragraphId,
    offset,
    progress,
    page: 1,
    pages: 4,
    visible: { first: paragraphId, last },
  };
}

describe('Reader (fixture content)', () => {
  test('after the page is ready it receives the chapter, the book’s look and the lesson line', async () => {
    await renderRoutes(routes, { db, userDb, initialUrl: '/reader/quduri-k01-1' });
    await screen.findByTestId(PAGE_ID);
    expect(sent()).toEqual([]);
    await sendFromPage(screen, { type: 'ready' }, PAGE_ID);
    const [load] = loads();
    expect(load).toMatchObject({
      type: 'load',
      chapterId: 'quduri-k01-1',
      kicker: '1-dars',
      footnotesTitle: 'Haşiyalar',
      look: readerLook(DEFAULT_READING, 'light', { kind: 'phone', wide: false }),
      highlights: [],
      bookmarks: [],
      target: null,
      mark: [],
      find: null,
    });
    expect(load?.paragraphs.map((p) => p.id)).toContain('quduri-k01-p0003');
    expectEveryPressableLabelled(screen);
  });

  test('the web view opens only the page, from its folder, with the system text menu off', async () => {
    await openReader('/reader/quduri-k01-1');
    const page = screen.getByTestId(PAGE_ID);
    expect(page.props.source).toEqual({ uri: PAGE.uri });
    expect(page.props.originWhitelist).toEqual(['file://*']);
    expect(page.props.allowingReadAccessToURL).toBe(PAGE.folder);
    // Tests run as iOS; Android's file access is checked in platformProps.test.ts.
    expect(page.props.dataDetectorTypes).toBe('none');
    expect(page.props.menuItems).toEqual([]);
    expect(page.props.onShouldStartLoadWithRequest({ url: PAGE.uri })).toBe(true);
    expect(page.props.onShouldStartLoadWithRequest({ url: 'https://example.com/' })).toBe(false);
    expect(StyleSheet.flatten(page.props.style).backgroundColor).toBe(READER_THEMES.light.bg);
  });

  test('choosing text size step 4 sends the new look, without reloading the chapter', async () => {
    await openReader('/reader/quduri-k01-1');
    await fireEvent.press(screen.getByRole('button', { name: 'Köriniş sozlamalari' }));
    for (let i = 0; i < 3; i++)
      await fireEvent.press(screen.getByRole('button', { name: 'Kattaroq matn' }));
    expect(useSettings.getState().bookReading.quduri?.size).toBe(4);
    expect(loads()).toHaveLength(1);
    const last = sent().at(-1);
    expect(last?.type === 'look' && last.look.fontSize).toBe(28);
  });

  test('a position from the page shows the page number and moves the slider', async () => {
    await openReader('/reader/quduri-k01-1');
    await sendFromPage(
      screen,
      {
        type: 'position',
        chapterId: 'quduri-k01-1',
        paragraphId: 'quduri-k01-p0003',
        offset: 0,
        progress: 0.4,
        page: 3,
        pages: 7,
        visible: { first: 'quduri-k01-p0003', last: 'quduri-k01-p0004' },
      },
      PAGE_ID,
    );
    expect(screen.getByText('3-bet / 7')).toBeTruthy();
    const slider = screen.getByRole('adjustable', { name: 'Bölimdagi örin' });
    expect(slider.props.accessibilityValue).toMatchObject({ text: '3-bet / 7' });
    expect(StyleSheet.flatten(screen.getByTestId('reader-slider-fill').props.style).width).toBe(
      '40%',
    );
  });

  test('dragging the slider to the middle scrolls the page there', async () => {
    await openReader('/reader/quduri-k01-1');
    const slider = screen.getByRole('adjustable', { name: 'Bölimdagi örin' });
    await fireEvent(slider, 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 32 } },
    });
    await fireEvent(slider, 'responderGrant', { nativeEvent: { locationX: 150 } });
    await fireEvent(slider, 'responderRelease', { nativeEvent: { locationX: 150 } });
    expect(sent().at(-1)).toEqual({ type: 'scrollTo', target: { progress: 0.5 } });
  });

  test('a paragraph and marks in the link open the chapter there, marked', async () => {
    await openReader(
      '/reader/quduri-k01-1?paragraph=quduri-k01-p0003&mark=quduri-k01-p0003,quduri-k01-p0004',
    );
    expect(loads()[0]).toMatchObject({
      target: { paragraphId: 'quduri-k01-p0003', offset: 0 },
      mark: ['quduri-k01-p0003', 'quduri-k01-p0004'],
    });
  });

  test('a saved position opens the chapter where the reader left it', async () => {
    await savePosition(userDb, {
      bookId: 'quduri',
      chapterId: 'quduri-k01-1',
      paragraphId: 'quduri-k01-p0004',
      offset: 0.25,
      progress: 0.6,
    });
    await openReader('/reader/quduri-k01-1');
    expect(loads()).toHaveLength(1);
    expect(loads()[0]?.target).toEqual({ paragraphId: 'quduri-k01-p0004', offset: 0.25 });
  });

  test('a paragraph in the link wins over the saved position', async () => {
    await savePosition(userDb, {
      bookId: 'quduri',
      chapterId: 'quduri-k01-1',
      paragraphId: 'quduri-k01-p0004',
      offset: 0.25,
      progress: 0.6,
    });
    await openReader('/reader/quduri-k01-1?paragraph=quduri-k01-p0003');
    expect(loads()[0]?.target).toEqual({ paragraphId: 'quduri-k01-p0003', offset: 0 });
  });

  test('close and reopen returns to the same paragraph', async () => {
    await openReader('/reader/quduri-k01-1');
    await sendFromPage(screen, position('quduri-k01-1', 'quduri-k01-p0004', 0.7, 0.5), PAGE_ID);
    // More position reports keep coming while the page is open: they do not reload the chapter.
    await sendFromPage(screen, position('quduri-k01-1', 'quduri-k01-p0004', 0.7, 0.5), PAGE_ID);
    await screen.unmount();
    expect(await lastRead(userDb)).toMatchObject({ bookId: 'quduri', chapterId: 'quduri-k01-1' });
    await openReader('/reader/quduri-k01-1');
    expect(loads()).toHaveLength(1);
    expect(loads()[0]?.target).toEqual({ paragraphId: 'quduri-k01-p0004', offset: 0.5 });
  });

  test('the bookmark button marks the first paragraph on screen, then takes the mark away', async () => {
    await openReader('/reader/quduri-k01-1');
    const button = () => screen.getByRole('button', { name: /Xatçöp/ });
    expect(button().props.accessibilityState).toMatchObject({ disabled: true });
    await sendFromPage(
      screen,
      position('quduri-k01-1', 'quduri-k01-p0002', 0.2, 0, 'quduri-k01-p0003'),
      PAGE_ID,
    );
    expect(button().props.accessibilityLabel).toBe('Xatçöp qöyiş');
    expect(button().props.accessibilityState).toMatchObject({ selected: false, disabled: false });

    await fireEvent.press(button());
    const [saved] = await listBookmarks(userDb, { chapterId: 'quduri-k01-1' });
    expect(saved).toMatchObject({ bookId: 'quduri', paragraphId: 'quduri-k01-p0002' });
    expect(saved?.excerpt.length).toBeGreaterThan(0);
    expect(await screen.findByRole('button', { name: 'Xatçöpni olib taşlaş' })).toBeTruthy();
    expect(button().props.accessibilityState).toMatchObject({ selected: true });
    expect(sent().at(-1)).toEqual({ type: 'bookmarks', paragraphIds: ['quduri-k01-p0002'] });
    expect(loads()).toHaveLength(1);

    await fireEvent.press(button());
    expect(await screen.findByRole('button', { name: 'Xatçöp qöyiş' })).toBeTruthy();
    expect(await listBookmarks(userDb, {})).toEqual([]);
    expect(sent().at(-1)).toEqual({ type: 'bookmarks', paragraphIds: [] });
  });

  test('a bookmark anywhere on screen turns the button on; the page gets the chapter’s bookmarks', async () => {
    await toggleBookmark(userDb, {
      bookId: 'quduri',
      chapterId: 'quduri-k01-1',
      paragraphId: 'quduri-k01-p0003',
      excerpt: 'x',
    });
    await openReader('/reader/quduri-k01-1');
    expect(loads()[0]?.bookmarks).toEqual(['quduri-k01-p0003']);
    await sendFromPage(
      screen,
      position('quduri-k01-1', 'quduri-k01-p0002', 0.2, 0, 'quduri-k01-p0003'),
      PAGE_ID,
    );
    expect(screen.getByRole('button', { name: 'Xatçöpni olib taşlaş' })).toBeTruthy();
  });

  test('a footnote tap opens its text in a sheet', async () => {
    await openReader('/reader/quduri-k01-1');
    await sendFromPage(
      screen,
      { type: 'footnote', number: 2, html: '<p>حَاشِيَةٌ <strong>ثَانِيَةٌ</strong></p>' },
      PAGE_ID,
    );
    expect(await screen.findByText('2-haşiya')).toBeTruthy();
    expect(screen.getByText('حَاشِيَةٌ ثَانِيَةٌ')).toBeTruthy();
  });

  test('if the page cannot be prepared, the error state tries again', async () => {
    prepared.mockRejectedValueOnce(new Error('disk full'));
    await renderRoutes(routes, { db, userDb, initialUrl: '/reader/quduri-k01-1' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Qayta urinib köriş' }));
    expect(await screen.findByTestId(PAGE_ID)).toBeTruthy();
    expect(prepared).toHaveBeenCalledTimes(2);
  });

  test('"Test on this lesson" opens the test builder on the topic', async () => {
    await openReader('/reader/quduri-k01-1');
    await fireEvent.press(screen.getByRole('link', { name: 'Şu dars böyiça test' }));
    expect(screen).toHavePathname('/tests');
    expect(screen).toHaveSearchParams({ topic: 'quduri-k01' });
  });

  test('the notes button opens the notes of this book', async () => {
    await openReader('/reader/quduri-k01-1');
    await fireEvent.press(screen.getByRole('button', { name: 'Izohlar' }));
    expect(screen).toHavePathname('/notes');
    expect(screen).toHaveSearchParams({ book: 'quduri' });
  });

  test('a single-chapter book has no previous or next chapter', async () => {
    await openReader('/reader/quduri-k01-1');
    expect(
      screen.getByRole('button', { name: 'Oldingi bölim' }).props.accessibilityState,
    ).toMatchObject({ disabled: true });
    expect(
      screen.getByRole('button', { name: 'Keyingi bölim' }).props.accessibilityState,
    ).toMatchObject({ disabled: true });
  });

  test('an unknown chapter shows the error state', async () => {
    await renderRoutes(routes, { db, userDb, initialUrl: '/reader/quduri-k99-1' });
    expect(await screen.findByText('Bölim topilmadi')).toBeTruthy();
    expect(await lastRead(userDb)).toBeNull();
  });

  test('a chapter of a locked book shows the locked state, not the text', async () => {
    await renderRoutes(routes, { db, userDb, initialUrl: '/reader/jawhara-k01-1' });
    expect(await screen.findByText('Premium bilan oçiladi')).toBeTruthy();
    expect(screen.queryByTestId(PAGE_ID)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Premium’ni köriş' }));
    expect(screen).toHaveSearchParams({ item: 'book:jawhara' });
    expect(await lastRead(userDb)).toBeNull();
  });

  test('wide tablets show the side panel; its Contents tab lists the chapters', async () => {
    await openReader('/reader/quduri-k01-1', { layout: WIDE });
    expect(screen.getByTestId('reader-side-panel')).toBeTruthy();
    expect(screen.getByText('Bu bölimda hali izoh yöq')).toBeTruthy();
    expect(loads()[0]?.look.side).toBe(56);
    await fireEvent.press(screen.getByRole('tab', { name: 'Mundarija' }));
    expect(screen.getByRole('button', { name: /1-dars/ }).props.accessibilityState).toMatchObject({
      selected: true,
    });
    expectEveryPressableLabelled(screen);
  });

  test('the header can grow with large system text (no fixed height)', async () => {
    await openReader('/reader/quduri-k01-1');
    const style = StyleSheet.flatten(screen.getByTestId('reader-header').props.style);
    expect(style.height).toBeUndefined();
    expect(style.minHeight).toBe(52);
  });

  test('phones have no side panel', async () => {
    await openReader('/reader/quduri-k01-1');
    expect(screen.queryByTestId('reader-side-panel')).toBeNull();
  });
});

const REAL_DB = join(__dirname, '../../../../content/content.db');
const describeReal = existsSync(REAL_DB) ? describe : describe.skip;

describeReal('Reader (real content.db)', () => {
  const real = existsSync(REAL_DB) ? openNodeContentDb(REAL_DB) : null;
  afterAll(() => real?.close());

  test('next and previous load the chapters into the same page and are remembered', async () => {
    await renderRoutes(routes, { db: real!, userDb, initialUrl: '/reader/quduri-k01-1' });
    await screen.findByTestId(PAGE_ID);
    await sendFromPage(screen, { type: 'ready' }, PAGE_ID);
    const inject = screen.getByTestId(PAGE_ID).props.injectJavaScript;
    await fireEvent.press(await screen.findByRole('button', { name: 'Keyingi bölim' }));
    expect(screen).toHavePathname('/reader/quduri-k02-1');
    await screen.findByRole('button', { name: 'Oldingi bölim', disabled: false });
    expect(screen.getByTestId(PAGE_ID).props.injectJavaScript).toBe(inject);
    expect(loads().map((load) => load.chapterId)).toEqual(['quduri-k01-1', 'quduri-k02-1']);
    await sendFromPage(screen, position('quduri-k02-1', 'quduri-k02-p0002', 0.3), PAGE_ID);
    await fireEvent.press(screen.getByRole('button', { name: 'Oldingi bölim' }));
    expect(screen).toHavePathname('/reader/quduri-k01-1');
    expect(loads().at(-1)?.chapterId).toBe('quduri-k01-1');
    // Leaving a chapter saves its place at once.
    expect(await getPosition(userDb, 'quduri-k02-1')).toMatchObject({ progress: 0.3 });
  });

  test('moving to the next chapter starts it at the top, without the earlier marks', async () => {
    await renderRoutes(routes, {
      db: real!,
      userDb,
      initialUrl: '/reader/quduri-k01-1?paragraph=quduri-k01-p0003&mark=quduri-k01-p0003',
    });
    await screen.findByTestId(PAGE_ID);
    await sendFromPage(screen, { type: 'ready' }, PAGE_ID);
    await fireEvent.press(await screen.findByRole('button', { name: 'Keyingi bölim' }));
    await screen.findByRole('button', { name: 'Oldingi bölim', disabled: false });
    expect(loads().at(-1)).toMatchObject({ chapterId: 'quduri-k02-1', target: null, mark: [] });
  });

  test('the contents sheet on a phone opens another chapter', async () => {
    await renderRoutes(routes, { db: real!, userDb, initialUrl: '/reader/quduri-k01-1' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Mundarija' }));
    await fireEvent.press(screen.getByRole('button', { name: /^3-dars/ }));
    expect(screen).toHavePathname('/reader/quduri-k03-1');
  });
});
