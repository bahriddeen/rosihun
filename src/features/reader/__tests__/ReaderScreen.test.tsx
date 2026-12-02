import { fireEvent, screen } from '@testing-library/react-native';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { StyleSheet } from 'react-native';

import { clearContentQueryCache } from '@/content/useContentQuery';
import { useDevPremium } from '@/stores/devPremium';
import { useReadingRecent } from '@/stores/readingRecent';
import { DEFAULT_SETTINGS, useSettings } from '@/stores/settings';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderRoutes } from '@/test-utils/router';
import { READER_SIZES } from '@/theme/reader';

import { FIXTURE_PARAGRAPH } from '../../../../scripts/content/db/fixture';
import { openNodeContentDb } from '../../../../scripts/content/db/nodeContentDb';
import * as Paragraphs from '../paragraphs';
import { ReaderScreen } from '../ReaderScreen';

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

beforeEach(() => {
  clearContentQueryCache();
  useReadingRecent.setState({ last: null, byBook: {} });
  useDevPremium.setState({ enabled: false });
  useSettings.setState({ reading: DEFAULT_SETTINGS.reading, bookReading: {} });
});

const fontSizeOf = (text: string) =>
  StyleSheet.flatten(screen.getByText(text).props.style).fontSize;

describe('Reader (fixture content)', () => {
  test('shows the chapter text and remembers the chapter as the last one read', async () => {
    await renderRoutes(routes, { db, initialUrl: '/reader/quduri-k01-1' });
    expect(await screen.findByText(FIXTURE_PARAGRAPH)).toBeTruthy();
    expect(useReadingRecent.getState().last).toEqual({
      bookId: 'quduri',
      chapterId: 'quduri-k01-1',
    });
    expect(useReadingRecent.getState().byBook.quduri).toBe('quduri-k01-1');
    expectEveryPressableLabelled(screen);
  });

  test('scrolling updates the page line without rebuilding the chapter text', async () => {
    const build = jest.spyOn(Paragraphs, 'toDisplayBlocks');
    await renderRoutes(routes, { db, initialUrl: '/reader/quduri-k01-1' });
    expect(await screen.findByText(FIXTURE_PARAGRAPH)).toBeTruthy();
    const before = build.mock.calls.length;
    await fireEvent.scroll(screen.getByTestId('chapter-text'), {
      nativeEvent: {
        contentOffset: { x: 0, y: 1600 },
        contentSize: { width: 390, height: 4000 },
        layoutMeasurement: { width: 390, height: 800 },
      },
    });
    expect(await screen.findByText(/3-bet/)).toBeTruthy();
    expect(build.mock.calls.length).toBe(before);
  });

  test('without harakat the text has no vowel marks', async () => {
    useSettings.getState().setBookReading('quduri', 'harakat', false);
    await renderRoutes(routes, { db, initialUrl: '/reader/quduri-k01-1' });
    expect(await screen.findByText('والمفروض في مسح الرأس مقدار الناصية')).toBeTruthy();
  });

  test('the display sheet changes the text size of this book', async () => {
    await renderRoutes(routes, { db, initialUrl: '/reader/quduri-k01-1' });
    await screen.findByText(FIXTURE_PARAGRAPH);
    expect(fontSizeOf(FIXTURE_PARAGRAPH)).toBe(READER_SIZES.arabic[1]);
    await fireEvent.press(screen.getByRole('button', { name: 'Köriniş sozlamalari' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Kattaroq matn' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Kattaroq matn' }));
    expect(fontSizeOf(FIXTURE_PARAGRAPH)).toBe(READER_SIZES.arabic[3]);
    expect(useSettings.getState().bookReading.quduri?.size).toBe(3);
  });

  test('"Test on this lesson" opens the test builder on the topic', async () => {
    await renderRoutes(routes, { db, initialUrl: '/reader/quduri-k01-1' });
    await fireEvent.press(await screen.findByRole('link', { name: 'Şu dars böyiça test' }));
    expect(screen).toHavePathname('/tests');
    expect(screen).toHaveSearchParams({ topic: 'quduri-k01' });
  });

  test('the notes button opens the notes of this book', async () => {
    await renderRoutes(routes, { db, initialUrl: '/reader/quduri-k01-1' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Izohlar' }));
    expect(screen).toHavePathname('/notes');
    expect(screen).toHaveSearchParams({ book: 'quduri' });
  });

  test('a single-chapter book has no previous or next chapter', async () => {
    await renderRoutes(routes, { db, initialUrl: '/reader/quduri-k01-1' });
    expect(
      (await screen.findByRole('button', { name: 'Oldingi bölim' })).props.accessibilityState,
    ).toMatchObject({ disabled: true });
    expect(
      screen.getByRole('button', { name: 'Keyingi bölim' }).props.accessibilityState,
    ).toMatchObject({ disabled: true });
  });

  test('an unknown chapter shows the error state', async () => {
    await renderRoutes(routes, { db, initialUrl: '/reader/quduri-k99-1' });
    expect(await screen.findByText('Bölim topilmadi')).toBeTruthy();
    expect(useReadingRecent.getState().last).toBeNull();
  });

  test('a chapter of a locked book shows the locked state, not the text', async () => {
    await renderRoutes(routes, { db, initialUrl: '/reader/jawhara-k01-1' });
    expect(await screen.findByText('Premium bilan oçiladi')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Premium’ni köriş' }));
    expect(screen).toHaveSearchParams({ item: 'book:jawhara' });
    expect(useReadingRecent.getState().last).toBeNull();
  });

  test('wide tablets show the side panel; its Contents tab lists the chapters', async () => {
    await renderRoutes(routes, { db, layout: WIDE, initialUrl: '/reader/quduri-k01-1' });
    expect(await screen.findByTestId('reader-side-panel')).toBeTruthy();
    expect(screen.getByText('Bu bölimda hali izoh yöq')).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'Mundarija' }));
    expect(screen.getByRole('button', { name: /1-dars/ }).props.accessibilityState).toMatchObject({
      selected: true,
    });
    expectEveryPressableLabelled(screen);
  });

  test('the header can grow with large system text (no fixed height)', async () => {
    await renderRoutes(routes, { db, initialUrl: '/reader/quduri-k01-1' });
    await screen.findByText(FIXTURE_PARAGRAPH);
    const style = StyleSheet.flatten(screen.getByTestId('reader-header').props.style);
    expect(style.height).toBeUndefined();
    expect(style.minHeight).toBe(52);
  });

  test('phones have no side panel', async () => {
    await renderRoutes(routes, { db, initialUrl: '/reader/quduri-k01-1' });
    await screen.findByText(FIXTURE_PARAGRAPH);
    expect(screen.queryByTestId('reader-side-panel')).toBeNull();
  });
});

const REAL_DB = join(__dirname, '../../../../content/content.db');
const describeReal = existsSync(REAL_DB) ? describe : describe.skip;

describeReal('Reader (real content.db)', () => {
  const real = existsSync(REAL_DB) ? openNodeContentDb(REAL_DB) : null;
  afterAll(() => real?.close());

  test('next and previous move through the book and are remembered', async () => {
    await renderRoutes(routes, { db: real!, initialUrl: '/reader/quduri-k01-1' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Keyingi bölim' }));
    expect(screen).toHavePathname('/reader/quduri-k02-1');
    await screen.findByRole('button', { name: 'Oldingi bölim' });
    expect(useReadingRecent.getState().last).toEqual({
      bookId: 'quduri',
      chapterId: 'quduri-k02-1',
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Oldingi bölim' }));
    expect(screen).toHavePathname('/reader/quduri-k01-1');
  });

  test('the contents sheet on a phone opens another chapter', async () => {
    await renderRoutes(routes, { db: real!, initialUrl: '/reader/quduri-k01-1' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Mundarija' }));
    await fireEvent.press(screen.getByRole('button', { name: /^3-dars/ }));
    expect(screen).toHavePathname('/reader/quduri-k03-1');
  });
});
