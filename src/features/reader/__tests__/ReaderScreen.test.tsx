import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as Clipboard from 'expo-clipboard';
import { Stack } from 'expo-router';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { Alert, BackHandler, Platform, StyleSheet } from 'react-native';

import { getChapter } from '@/content/queries';
import { clearContentQueryCache } from '@/content/useContentQuery';
import { listBookmarks, toggleBookmark } from '@/db/bookmarks';
import { addHighlight, listHighlights } from '@/db/highlights';
import { getPosition, lastRead, savePosition } from '@/db/progress';
import { useDevPremium } from '@/stores/devPremium';
import { DEFAULT_READING, DEFAULT_SETTINGS, useSettings } from '@/stores/settings';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { Databases } from '@/test-utils/render';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderRoutes } from '@/test-utils/router';
import { memoryUserDb, type TestUserDb } from '@/test-utils/userDb';
import { injectedMessages, sendFromPage } from '@/test-utils/webview';
import { READER_THEMES } from '@/theme/reader';

import { openNodeContentDb } from '../../../../scripts/content/db/nodeContentDb';
import { makeAnchor } from '../anchor';
import type { AppToPage } from '../bridge';
import { ReaderScreen } from '../ReaderScreen';
import { readerLook } from '../readerLook';
import { anchorText } from '../textModel';
import * as readingTimer from '../useReadingTimer';
import { preparedPage } from '../web/preparePage';
import * as analytics from '@/lib/analytics/analytics';

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));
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
  search: () => null,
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

/** An anchor over `word` in the fixture's first chapter (offsets in its anchorText). */
async function anchorOver(word: string) {
  const chapter = await getChapter(db, 'quduri-k01-1');
  const texts = (chapter?.paragraphs ?? []).map((p) => ({ id: p.id, text: anchorText(p.html) }));
  const paragraph = texts.find((p) => p.text.includes(word))!;
  const start = paragraph.text.indexOf(word);
  return makeAnchor(
    texts,
    { paragraphId: paragraph.id, offset: start },
    { paragraphId: paragraph.id, offset: start + word.length },
  );
}
const RECT = { x: 40, y: 300, width: 120, height: 30 };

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

  test('after the system ends the page, the new page opens where the reader was, without the marks', async () => {
    await openReader('/reader/quduri-k01-1?paragraph=quduri-k01-p0003&mark=quduri-k01-p0003');
    expect(loads().at(-1)).toMatchObject({ mark: ['quduri-k01-p0003'] });
    await sendFromPage(screen, position('quduri-k01-1', 'quduri-k01-p0005', 0.6, 0.2), PAGE_ID);
    await act(async () => screen.getByTestId(PAGE_ID).props.onContentProcessDidTerminate());
    await sendFromPage(screen, { type: 'ready' }, PAGE_ID);
    expect(loads().at(-1)).toMatchObject({
      chapterId: 'quduri-k01-1',
      target: { paragraphId: 'quduri-k01-p0005', offset: 0.2 },
      mark: [],
    });
  });

  test('a page reloaded by the system (ready again) also opens where the reader was', async () => {
    await openReader('/reader/quduri-k01-1');
    await sendFromPage(screen, position('quduri-k01-1', 'quduri-k01-p0005', 0.6, 0.2), PAGE_ID);
    await sendFromPage(screen, { type: 'ready' }, PAGE_ID);
    expect(loads()).toHaveLength(2);
    expect(loads().at(-1)).toMatchObject({
      target: { paragraphId: 'quduri-k01-p0005', offset: 0.2 },
      mark: [],
    });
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

  test('a highlight in the link (Go to text) opens the chapter at it and flashes its paragraph', async () => {
    const anchor = await anchorOver('مِقْدَارُ');
    const id = await addHighlight(userDb, {
      bookId: 'quduri',
      chapterId: 'quduri-k01-1',
      anchor,
      color: 1,
    });
    await openReader(`/reader/quduri-k01-1?highlight=${id}`);
    expect(loads()).toHaveLength(1);
    expect(loads()[0]).toMatchObject({
      target: { highlightId: id },
      mark: [anchor.startParagraphId],
    });
    expect(loads()[0]?.highlights.map((h) => h.id)).toEqual([id]);

    // Recolouring it afterwards redraws it without opening the chapter again.
    await sendFromPage(screen, { type: 'tapHighlight', id, rect: RECT }, PAGE_ID);
    await fireEvent.press(screen.getByRole('button', { name: 'Puşti bilan belgilaş' }));
    expect((await listHighlights(userDb, {}))[0]).toMatchObject({ color: 3 });
    expect(loads()).toHaveLength(1);
  });

  test('a highlight in the link that is not in the chapter opens it as usual', async () => {
    await openReader('/reader/quduri-k01-1?highlight=missing');
    expect(loads()).toHaveLength(1);
    expect(loads()[0]).toMatchObject({ target: null, mark: [] });
  });

  test('from search: the chapter opens at the paragraph with the search marked', async () => {
    await openReader(
      '/reader/quduri-k01-1?paragraph=quduri-k01-p0003&find=%D9%85%D9%82%D8%AF%D8%A7%D8%B1',
    );
    expect(loads()[0]).toMatchObject({
      target: { paragraphId: 'quduri-k01-p0003', offset: 0 },
      find: 'مقدار',
    });
  });

  test('the search button searches this book, on a phone and a tablet', async () => {
    await openReader('/reader/quduri-k01-1');
    await fireEvent.press(screen.getByRole('button', { name: 'Qidiriş' }));
    expect(screen).toHavePathname('/search');
    expect(screen).toHaveSearchParams({ book: 'quduri' });
    await screen.unmount();
    await openReader('/reader/quduri-k01-1', { layout: WIDE });
    await fireEvent.press(screen.getByRole('button', { name: 'Qidiriş' }));
    expect(screen).toHavePathname('/search');
  });

  test('reading time counts only while the reader is in front, not on Search opened from it', async () => {
    const timer = jest.spyOn(readingTimer, 'useReadingTimer');
    // A stack, as in the app, so the reader stays open under Search.
    const StackLayout = () => (
      <Databases db={db} userDb={userDb}>
        <Stack screenOptions={{ headerShown: false }} />
      </Databases>
    );
    await renderRoutes(
      { ...routes, _layout: StackLayout },
      { db, userDb, initialUrl: '/reader/quduri-k01-1' },
    );
    await screen.findByTestId(PAGE_ID);
    expect(timer).toHaveBeenLastCalledWith(true);
    await fireEvent.press(screen.getByRole('button', { name: 'Qidiriş' }));
    expect(screen).toHavePathname('/search');
    await waitFor(() => expect(timer).toHaveBeenLastCalledWith(false));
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

  test('selecting text shows the toolbar; a colour saves the highlight and draws it', async () => {
    await openReader('/reader/quduri-k01-1');
    const anchor = await anchorOver('مَسْحِ الرَّأْسِ');
    await sendFromPage(
      screen,
      { type: 'selection', anchor, text: 'مَسْحِ الرَّأْسِ', rect: RECT },
      PAGE_ID,
    );
    expect(screen.getByLabelText('Belgilangan matn amallari')).toBeTruthy();
    expectEveryPressableLabelled(screen);
    const track = jest.spyOn(analytics, 'track');
    await fireEvent.press(screen.getByRole('button', { name: 'Yaşil bilan belgilaş' }));
    const rows = await listHighlights(userDb, {});
    expect(track.mock.calls).toEqual([['highlight_saved', { note: false }]]);
    expect(rows).toEqual([
      expect.objectContaining({ bookId: 'quduri', chapterId: 'quduri-k01-1', color: 1, anchor }),
    ]);
    expect(sent()).toContainEqual({ type: 'clearSelection' });
    const drawn = sent()
      .filter((m) => m.type === 'highlights')
      .at(-1);
    expect(drawn).toEqual({
      type: 'highlights',
      highlights: [
        { id: rows[0]!.id, color: 1, anchor, createdAt: rows[0]!.createdAt, hasNote: false },
      ],
    });
    expect(screen.queryByLabelText('Belgilangan matn amallari')).toBeNull();
    expect(loads()).toHaveLength(1);
  });

  test('Copy puts the selection on the clipboard and says so', async () => {
    await openReader('/reader/quduri-k01-1');
    const anchor = await anchorOver('مِقْدَارُ');
    await sendFromPage(screen, { type: 'selection', anchor, text: 'مِقْدَارُ', rect: RECT }, PAGE_ID);
    await fireEvent.press(screen.getByRole('button', { name: 'Nusxa oliş' }));
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith('مِقْدَارُ');
    expect(await screen.findByText('Nusxa olindi')).toBeTruthy();
    expect(screen.queryByLabelText('Belgilangan matn amallari')).toBeNull();
  });

  test('on Android 13 and later Copy leaves the notice to the phone', async () => {
    const os = jest.replaceProperty(Platform, 'OS', 'android');
    const version = jest.spyOn(Platform, 'Version', 'get').mockReturnValue(34);
    try {
      await openReader('/reader/quduri-k01-1');
      const anchor = await anchorOver('مِقْدَارُ');
      await sendFromPage(screen, { type: 'selection', anchor, text: 'مِقْدَارُ', rect: RECT }, PAGE_ID);
      await fireEvent.press(screen.getByRole('button', { name: 'Nusxa oliş' }));
      await act(async () => {});
      expect(Clipboard.setStringAsync).toHaveBeenCalledWith('مِقْدَارُ');
      expect(screen.queryByText('Nusxa olindi')).toBeNull();
    } finally {
      os.restore();
      version.mockRestore();
    }
  });

  test('text in the footnotes can only be copied', async () => {
    await openReader('/reader/quduri-k01-1');
    await sendFromPage(
      screen,
      { type: 'selection', anchor: null, text: 'حَاشِيَةٌ', rect: RECT },
      PAGE_ID,
    );
    expect(screen.queryByRole('button', { name: 'Yaşil bilan belgilaş' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Nusxa oliş' })).toBeTruthy();
  });

  test('an empty selection hides the toolbar; Back clears a selection before leaving', async () => {
    let onBack: Parameters<typeof BackHandler.addEventListener>[1] | null = null;
    const spy = jest
      .spyOn(BackHandler, 'addEventListener')
      .mockImplementation((_event, handler) => {
        onBack = handler;
        return { remove: jest.fn() };
      });
    await openReader('/reader/quduri-k01-1');
    const anchor = await anchorOver('مِقْدَارُ');
    await sendFromPage(screen, { type: 'selection', anchor, text: 'مِقْدَارُ', rect: RECT }, PAGE_ID);
    expect(onBack).not.toBeNull();
    let handled: boolean | null | undefined = false;
    await act(async () => {
      handled = onBack?.({} as Parameters<NonNullable<typeof onBack>>[0]);
    });
    expect(handled).toBe(true);
    expect(sent().at(-1)).toEqual({ type: 'clearSelection' });
    expect(screen.queryByLabelText('Belgilangan matn amallari')).toBeNull();

    await sendFromPage(screen, { type: 'selection', anchor, text: 'مِقْدَارُ', rect: RECT }, PAGE_ID);
    await sendFromPage(screen, { type: 'selection', anchor: null, text: '', rect: null }, PAGE_ID);
    expect(screen.queryByLabelText('Belgilangan matn amallari')).toBeNull();
    spy.mockRestore();
  });

  test('saved highlights come with the chapter; a tap on one opens it to recolour or delete', async () => {
    const anchor = await anchorOver('مِقْدَارُ');
    const id = await addHighlight(
      userDb,
      { bookId: 'quduri', chapterId: 'quduri-k01-1', anchor, color: 0, note: 'muhim' },
      500,
    );
    await openReader('/reader/quduri-k01-1');
    expect(loads()[0]?.highlights).toEqual([
      { id, color: 0, anchor, createdAt: 500, hasNote: true },
    ]);

    await sendFromPage(screen, { type: 'tapHighlight', id, rect: RECT }, PAGE_ID);
    expect(
      screen.getByRole('button', { name: 'Sariq bilan belgilaş' }).props.accessibilityState,
    ).toMatchObject({ selected: true });
    await fireEvent.press(screen.getByRole('button', { name: 'Puşti bilan belgilaş' }));
    expect((await listHighlights(userDb, {}))[0]).toMatchObject({ id, color: 3, note: 'muhim' });

    // It has a note: Delete asks first.
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await sendFromPage(screen, { type: 'tapHighlight', id, rect: RECT }, PAGE_ID);
    await fireEvent.press(screen.getByRole('button', { name: 'Öçiriş' }));
    expect(await listHighlights(userDb, {})).toHaveLength(1);
    const buttons = alert.mock.calls[0]?.[2] ?? [];
    await act(async () => {
      buttons.find((b) => b.style === 'destructive')?.onPress?.();
    });
    expect(await listHighlights(userDb, {})).toEqual([]);
    alert.mockRestore();
  });

  test('a highlight whose text is gone from the chapter is kept, marked lost', async () => {
    const anchor = { ...(await anchorOver('مِقْدَارُ')), quote: 'كَلِمَةٌ لَيْسَتْ هُنَا' };
    await addHighlight(userDb, { bookId: 'quduri', chapterId: 'quduri-k01-1', anchor, color: 2 });
    await openReader('/reader/quduri-k01-1');
    expect(loads()[0]?.highlights).toEqual([]);
    expect((await listHighlights(userDb, {}))[0]).toMatchObject({ orphaned: true });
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

  test('a page that no longer loads (the system cleared the cache) is prepared again (R3)', async () => {
    await openReader('/reader/quduri-k01-1');
    expect(prepared).toHaveBeenCalledTimes(1);
    await act(async () =>
      screen
        .getByTestId(PAGE_ID)
        .props.onError({ nativeEvent: { description: 'ERR_FILE_NOT_FOUND' } }),
    );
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

  test("phone: Contents lists the chapter's sections; a section scrolls the page there", async () => {
    await openReader('/reader/quduri-k01-1');
    await fireEvent.press(screen.getByRole('button', { name: 'Mundarija' }));
    await fireEvent.press(screen.getByRole('tab', { name: 'Mundarija' }));
    // The list is the sheet's only scroller (a list inside a scroll view breaks its scrolling).
    let parent = screen.getByTestId('contents-list').parent;
    while (parent) {
      expect(parent.type).not.toBe('RCTScrollView');
      parent = parent.parent;
    }
    await fireEvent.press(screen.getByTestId('contents-heading-quduri-k01-p0002'));
    expect(sent().at(-1)).toEqual({
      type: 'scrollTo',
      target: { paragraphId: 'quduri-k01-p0002', offset: 0 },
    });
    expect(screen.queryByTestId('contents-list')).toBeNull();
  });

  test('phone: the list opens notes, bookmarks and contents in a sheet; "All notes" opens the book\'s notes', async () => {
    const anchor = await anchorOver('مِقْدَارُ');
    await addHighlight(
      userDb,
      { bookId: 'quduri', chapterId: 'quduri-k01-1', anchor, color: 2, note: 'muhim' },
      500,
    );
    await openReader('/reader/quduri-k01-1');
    expect(screen.queryByRole('button', { name: 'Izohlar' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Mundarija' }));
    await fireEvent.press(screen.getByRole('tab', { name: 'Izohlar' }));
    expect(screen.getByText('muhim')).toBeTruthy();
    await fireEvent.press(screen.getByRole('link', { name: 'Barça izohlar' }));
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

  describe('notes', () => {
    const field = () => screen.getByLabelText('Izoh matni');
    const settle = () => act(async () => {});
    async function selectWord(word: string) {
      const anchor = await anchorOver(word);
      await sendFromPage(screen, { type: 'selection', anchor, text: word, rect: RECT }, PAGE_ID);
      return anchor;
    }

    test("the toolbar's Note opens the sheet with the quote; Save makes one highlight with the note and colour", async () => {
      await openReader('/reader/quduri-k01-1');
      const anchor = await selectWord('مِقْدَارُ');
      await fireEvent.press(screen.getByRole('button', { name: 'Izoh' }));
      expect(sent().at(-1)).toEqual({ type: 'clearSelection' });
      expect(screen.getByRole('header', { name: 'Izoh qöşiş' })).toBeTruthy();
      expect(screen.getByTestId('note-sheet')).toBeTruthy();
      expect(screen.getAllByText('مِقْدَارُ').length).toBeGreaterThan(0);
      await fireEvent.changeText(field(), 'Boşning törtdan biri');
      await fireEvent.press(screen.getByRole('radio', { name: 'Kök' }));
      const save = screen.getByRole('button', { name: 'Saqlaş' });
      const track = jest.spyOn(analytics, 'track');
      await fireEvent.press(save);
      await fireEvent.press(save);
      await settle();
      expect(await listHighlights(userDb, {})).toEqual([
        expect.objectContaining({ anchor, color: 2, note: 'Boşning törtdan biri' }),
      ]);
      expect(track.mock.calls).toEqual([['highlight_saved', { note: true }]]);
      expect(screen.queryByTestId('note-sheet')).toBeNull();
    });

    test('an empty note saves a plain highlight; Cancel saves nothing', async () => {
      const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
      await openReader('/reader/quduri-k01-1');
      await selectWord('مِقْدَارُ');
      await fireEvent.press(screen.getByRole('button', { name: 'Izoh' }));
      await fireEvent.changeText(field(), 'yozildi');
      await fireEvent.press(screen.getAllByRole('button', { name: 'Yopiş' }).at(-1)!);
      // A typed note asks before it is thrown away.
      expect(screen.getByTestId('note-sheet')).toBeTruthy();
      await act(async () => {
        alert.mock.calls[0]?.[2]?.find((b) => b.style === 'destructive')?.onPress?.();
      });
      alert.mockRestore();
      await settle();
      expect(await listHighlights(userDb, {})).toEqual([]);
      expect(screen.queryByTestId('note-sheet')).toBeNull();

      await selectWord('مِقْدَارُ');
      await fireEvent.press(screen.getByRole('button', { name: 'Izoh' }));
      await fireEvent.changeText(field(), '   ');
      await fireEvent.press(screen.getByRole('button', { name: 'Saqlaş' }));
      await settle();
      expect(await listHighlights(userDb, {})).toEqual([
        expect.objectContaining({ color: 0, note: null }),
      ]);
    });

    test('a note mark opens the note to edit; Save updates it', async () => {
      const anchor = await anchorOver('مِقْدَارُ');
      const id = await addHighlight(
        userDb,
        { bookId: 'quduri', chapterId: 'quduri-k01-1', anchor, color: 0, note: 'muhim' },
        500,
      );
      await openReader('/reader/quduri-k01-1');
      await settle();
      await sendFromPage(screen, { type: 'tapNote', id }, PAGE_ID);
      expect(screen.getByRole('header', { name: 'Izohni tahrirlaş' })).toBeTruthy();
      expect(field().props.value).toBe('muhim');
      await fireEvent.changeText(field(), 'juda muhim');
      await fireEvent.press(screen.getByRole('button', { name: 'Saqlaş' }));
      await settle();
      expect(await listHighlights(userDb, {})).toEqual([
        expect.objectContaining({ id, note: 'juda muhim', color: 0 }),
      ]);
    });

    test("a highlight's toolbar has Note too; Delete in the editor asks, then removes", async () => {
      const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
      const anchor = await anchorOver('مِقْدَارُ');
      const id = await addHighlight(
        userDb,
        { bookId: 'quduri', chapterId: 'quduri-k01-1', anchor, color: 1, note: 'muhim' },
        500,
      );
      await openReader('/reader/quduri-k01-1');
      await settle();
      await sendFromPage(screen, { type: 'tapHighlight', id, rect: RECT }, PAGE_ID);
      await fireEvent.press(screen.getByRole('button', { name: 'Izoh' }));
      await fireEvent.press(screen.getByRole('button', { name: 'Belgini öçiriş' }));
      expect(alert).toHaveBeenCalledWith('Belgi öçirilsinmi?', 'Uning izohi ham öçadi.', [
        expect.objectContaining({ style: 'cancel' }),
        expect.objectContaining({ style: 'destructive' }),
      ]);
      expect(await listHighlights(userDb, {})).toHaveLength(1);
      const buttons = alert.mock.calls[0]![2]!;
      await act(async () => buttons[1]!.onPress?.());
      await settle();
      expect(await listHighlights(userDb, {})).toEqual([]);
      expect(screen.queryByTestId('note-sheet')).toBeNull();
      alert.mockRestore();
    });

    test('wide tablet: the editor opens in the panel (no sheet) and the note is listed there', async () => {
      await openReader('/reader/quduri-k01-1', { layout: WIDE });
      await fireEvent.press(screen.getByRole('tab', { name: 'Mundarija' }));
      await selectWord('مِقْدَارُ');
      await fireEvent.press(screen.getByRole('button', { name: 'Izoh' }));
      expect(screen.queryByTestId('note-sheet')).toBeNull();
      expect(screen.getByRole('tab', { name: 'Izohlar' }).props.accessibilityState).toMatchObject({
        selected: true,
      });
      expect(screen.getByText('Yangi izoh')).toBeTruthy();
      await fireEvent.changeText(field(), 'Panelda yozildi');
      await fireEvent.press(screen.getByRole('button', { name: 'Saqlaş' }));
      await settle();
      expect(screen.queryByText('Yangi izoh')).toBeNull();
      const [row] = await listHighlights(userDb, {});
      expect(row).toMatchObject({ note: 'Panelda yozildi' });
      await fireEvent.press(await screen.findByTestId(`panel-note-${row!.id}`));
      expect(sent().at(-1)).toEqual({ type: 'scrollTo', target: { highlightId: row!.id } });
      expectEveryPressableLabelled(screen);
    });

    test("the panel's bookmarks open their paragraph", async () => {
      await toggleBookmark(userDb, {
        bookId: 'quduri',
        chapterId: 'quduri-k01-1',
        paragraphId: 'quduri-k01-p0003',
        excerpt: 'وَسُنَنُ',
      });
      await openReader('/reader/quduri-k01-1', { layout: WIDE });
      await fireEvent.press(screen.getByRole('tab', { name: 'Xatçöplar' }));
      await fireEvent.press(await screen.findByRole('button', { name: /وَسُنَنُ/ }));
      expect(sent().at(-1)).toEqual({
        type: 'scrollTo',
        target: { paragraphId: 'quduri-k01-p0003', offset: 0 },
      });
    });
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
      initialUrl: '/reader/quduri-k01-1?paragraph=quduri-k01-p0003&mark=quduri-k01-p0003&find=x',
    });
    await screen.findByTestId(PAGE_ID);
    await sendFromPage(screen, { type: 'ready' }, PAGE_ID);
    await fireEvent.press(await screen.findByRole('button', { name: 'Keyingi bölim' }));
    await screen.findByRole('button', { name: 'Oldingi bölim', disabled: false });
    expect(loads().at(-1)).toMatchObject({
      chapterId: 'quduri-k02-1',
      target: null,
      mark: [],
      find: null,
    });
  });

  test('the contents sheet on a phone opens another chapter', async () => {
    await renderRoutes(routes, { db: real!, userDb, initialUrl: '/reader/quduri-k01-1' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Mundarija' }));
    // Lesson 1's sections come first and the list draws only the rows on screen: scroll down.
    const list = screen.getByTestId('contents-list');
    // Jest has no layout engine: tell the list its size before scrolling it.
    await fireEvent(list, 'layout', { nativeEvent: { layout: { height: 700, width: 400 } } });
    await fireEvent(list, 'contentSizeChange', 400, 12000);
    await fireEvent.scroll(list, {
      nativeEvent: {
        contentOffset: { y: 1500 },
        contentSize: { height: 12000, width: 400 },
        layoutMeasurement: { height: 700, width: 400 },
      },
    });
    await fireEvent.press(await screen.findByRole('button', { name: /^3-dars/ }));
    expect(screen).toHavePathname('/reader/quduri-k03-1');
  });
});
