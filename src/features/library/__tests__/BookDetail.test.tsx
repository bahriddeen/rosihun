import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { clearContentQueryCache } from '@/content/useContentQuery';
import { toggleBookmark } from '@/db/bookmarks';
import { addHighlight } from '@/db/highlights';
import { savePosition } from '@/db/progress';
import { useDevPremium } from '@/stores/devPremium';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderRoutes } from '@/test-utils/router';
import { saveAttempt } from '@/db/attempts';
import { memoryUserDb } from '@/test-utils/userDb';

import { openNodeContentDb } from '../../../../scripts/content/db/nodeContentDb';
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
  notes: () => null,
};

beforeEach(() => {
  clearContentQueryCache();
  useDevPremium.setState({ enabled: false });
});

async function readQuduri(progress: number) {
  const userDb = await memoryUserDb();
  await savePosition(userDb, {
    bookId: 'quduri',
    chapterId: 'quduri-k01-1',
    paragraphId: 'quduri-k01-p0003',
    offset: 0,
    progress,
  });
  return userDb;
}

describe('Book page', () => {
  test('Quduri: one row per kitab with the topic title and the Arabic title', async () => {
    await renderRoutes(routes, { db, initialUrl: '/book/quduri' });
    expect(await screen.findByText('Tahorat kitobi')).toBeTruthy();
    expect(screen.getByText('كِتَابُ الطَّهَارَةِ')).toBeTruthy();
    expect(screen.getAllByTestId('lesson-row')).toHaveLength(1);
    expect(screen.getByText('Hali boşlanmagan')).toBeTruthy();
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

  test('"Continue reading" opens the chapter of the book read last, with its percent', async () => {
    await renderRoutes(routes, { db, userDb: await readQuduri(0.42), initialUrl: '/book/quduri' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Öqişni davom ettiriş' }));
    expect(screen).toHavePathname('/reader/quduri-k01-1');
  });

  test('a book read part way shows its percent; the lesson being read says so', async () => {
    await renderRoutes(routes, { db, userDb: await readQuduri(0.42), initialUrl: '/book/quduri' });
    expect(await screen.findByText('42% öqildi')).toBeTruthy();
    expect(screen.getByText('Hozir öqilmoqda · 0 / 1 yeçilgan')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Tahorat kitobi, Hozir öqilmoqda/ })).toBeTruthy();
  });

  test('a lesson shows the questions solved from saved answers', async () => {
    const userDb = await readQuduri(0.42);
    await saveAttempt(
      userDb,
      {
        kind: 'quduri',
        chapter: null,
        mode: 'practice',
        topicIds: ['quduri-k01'],
        total: 1,
        correct: 1,
        wrong: 0,
        skipped: 0,
        percent: 100,
        timeLimitMs: null,
        timedOut: false,
        startedAt: 1,
        finishedAt: 2,
      },
      [{ questionId: 'qd-0001', topicId: 'quduri-k01', source: 'quduri', outcome: 'correct' }],
    );
    await renderRoutes(routes, { db, userDb, initialUrl: '/book/quduri' });
    expect(await screen.findByText('Hozir öqilmoqda · 1 / 1 yeçilgan')).toBeTruthy();
  });

  test('a lesson read to the end is marked read', async () => {
    await renderRoutes(routes, { db, userDb: await readQuduri(0.97), initialUrl: '/book/quduri' });
    expect(await screen.findByText('Öqildi · 0 / 1 yeçilgan')).toBeTruthy();
    expect(screen.getByTestId('lesson-dot-done')).toBeTruthy();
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

  test('the Notes tab shows its empty state, saying how to highlight', async () => {
    await renderRoutes(routes, { db, initialUrl: '/book/quduri' });
    await fireEvent.press(await screen.findByRole('tab', { name: 'Izohlar · 0' }));
    expect(screen.getByText('Hali izoh yöq')).toBeTruthy();
    expect(screen.getByText('Belgilaş uçun matndagi söz ustiga bosib turing.')).toBeTruthy();
    expect(screen.queryByTestId('lesson-row')).toBeNull();
  });

  test("the Notes and Bookmarks tabs list the book's own, with their counts", async () => {
    const userDb = await memoryUserDb();
    const quote = 'مِقْدَارُ';
    const anchor = {
      startParagraphId: 'quduri-k01-p0003',
      startOffset: 0,
      endParagraphId: 'quduri-k01-p0003',
      endOffset: quote.length,
      quote,
      prefix: '',
      suffix: '',
    };
    const note = await addHighlight(userDb, {
      bookId: 'quduri',
      chapterId: 'quduri-k01-1',
      anchor,
      color: 1,
      note: 'Kitob sahifasidagi izoh',
    });
    await addHighlight(userDb, {
      bookId: 'jawhara',
      chapterId: 'jawhara-k01-1',
      anchor: {
        ...anchor,
        startParagraphId: 'jawhara-k01-p0001',
        endParagraphId: 'jawhara-k01-p0001',
      },
      color: 0,
      note: 'Boşqa kitob',
    });
    await toggleBookmark(userDb, {
      bookId: 'quduri',
      chapterId: 'quduri-k01-1',
      paragraphId: 'quduri-k01-p0001',
      excerpt: 'كِتَابُ الطَّهَارَةِ',
    });
    await renderRoutes(routes, { db, userDb, initialUrl: '/book/quduri' });
    expect(await screen.findByText(/1 izoh/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'Izohlar · 1' }));
    expect(screen.getByText('Kitob sahifasidagi izoh')).toBeTruthy();
    expect(screen.queryByText('Boşqa kitob')).toBeNull();
    expect(screen.queryByText('كِتَابُ الطَّهَارَةِ')).toBeNull();
    expectEveryPressableLabelled(screen);

    await fireEvent.press(screen.getByRole('tab', { name: 'Xatçöplar · 1' }));
    expect(screen.getByText('كِتَابُ الطَّهَارَةِ')).toBeTruthy();
    expect(screen.queryByText('Kitob sahifasidagi izoh')).toBeNull();

    await fireEvent.press(screen.getByRole('tab', { name: 'Izohlar · 1' }));
    await fireEvent.press(screen.getByTestId(`go-to-text-${note}`));
    expect(screen).toHavePathname('/reader/quduri-k01-1');
    userDb.close();
  });

  test('"All notes" opens the notes screen of the book', async () => {
    await renderRoutes(routes, { db, initialUrl: '/book/quduri' });
    await fireEvent.press(await screen.findByRole('tab', { name: 'Izohlar · 0' }));
    await fireEvent.press(screen.getByRole('link', { name: 'Barça izohlar' }));
    expect(screen).toHavePathname('/notes');
    expect(screen).toHaveSearchParams({ book: 'quduri' });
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

const REAL_DB = join(__dirname, '../../../../content/content.db');
const describeReal = existsSync(REAL_DB) ? describe : describe.skip;

describeReal('Book page (real content.db)', () => {
  const real = existsSync(REAL_DB) ? openNodeContentDb(REAL_DB) : null;
  afterAll(() => real?.close());

  // Drawing all 56 lessons before the page could appear took about half a second on a fast emulator
  // (several on an ordinary phone). The list now draws what fits on screen and the rest while scrolling.
  test('draws the first lessons at once, not all 56', async () => {
    await renderRoutes(routes, { db: real!, initialUrl: '/book/quduri' });
    expect(await screen.findByText('Tahorat kitobi')).toBeTruthy();
    const rows = screen.getAllByTestId('lesson-row').length;
    expect(rows).toBeGreaterThan(0);
    expect(rows).toBeLessThan(20);
  });

  test('scrolling down draws more lessons', async () => {
    await renderRoutes(routes, { db: real!, initialUrl: '/book/quduri' });
    await screen.findByText('Tahorat kitobi');
    const list = screen.getByTestId('book-lessons');
    // Jest has no layout engine: tell the list its size before scrolling it.
    await fireEvent(list, 'layout', { nativeEvent: { layout: { height: 800, width: 400 } } });
    await fireEvent(list, 'contentSizeChange', 400, 20000);
    await fireEvent.scroll(list, {
      nativeEvent: {
        contentOffset: { y: 4000 },
        contentSize: { height: 20000, width: 400 },
        layoutMeasurement: { height: 800, width: 400 },
      },
    });
    // The list adds rows in batches, a moment after the scroll.
    await waitFor(() => expect(screen.getAllByTestId('lesson-row').length).toBeGreaterThan(20));
  }, 20000);
});
