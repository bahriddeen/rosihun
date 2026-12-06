import { fireEvent, screen } from '@testing-library/react-native';

import { clearContentQueryCache } from '@/content/useContentQuery';
import { toggleBookmark } from '@/db/bookmarks';
import { addHighlight, updateHighlight } from '@/db/highlights';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderRoutes } from '@/test-utils/router';
import { memoryUserDb, type TestUserDb } from '@/test-utils/userDb';

import type { Anchor } from '../../reader/bridge';
import { NotesScreen } from '../NotesScreen';

const db = fixtureContentDb();
afterAll(() => db.close());

const routes = {
  index: () => null,
  notes: NotesScreen,
  'reader/[chapterId]': () => null,
  paywall: () => null,
};

let userDb: TestUserDb;
beforeEach(async () => {
  clearContentQueryCache();
  userDb = await memoryUserDb();
});
afterEach(() => userDb.close());

function anchor(paragraphId: string, quote: string): Anchor {
  return {
    startParagraphId: paragraphId,
    startOffset: 0,
    endParagraphId: paragraphId,
    endOffset: quote.length,
    quote,
    prefix: 'فِي مَسْحِ الرَّأْسِ',
    suffix: 'النَّاصِيَةِ',
  };
}

async function seed() {
  const note = await addHighlight(
    userDb,
    {
      bookId: 'quduri',
      chapterId: 'quduri-k01-1',
      anchor: anchor('quduri-k01-p0003', 'مِقْدَارُ'),
      color: 2,
      note: 'Mash miqdori — öqiş kerak',
    },
    300,
  );
  const plain = await addHighlight(
    userDb,
    {
      bookId: 'quduri',
      chapterId: 'quduri-k01-1',
      anchor: anchor('quduri-k01-p0002', 'الْوُضُوءِ'),
      color: 0,
    },
    200,
  );
  const orphan = await addHighlight(
    userDb,
    {
      bookId: 'quduri',
      chapterId: 'quduri-k01-1',
      anchor: anchor('quduri-k09-p0001', 'نص قديم'),
      color: 1,
      note: 'eski izoh',
    },
    100,
  );
  await updateHighlight(userDb, orphan, { orphaned: true });
  const locked = await addHighlight(
    userDb,
    {
      bookId: 'jawhara',
      chapterId: 'jawhara-k01-1',
      anchor: anchor('jawhara-k01-p0001', 'الطَّهَارَةُ'),
      color: 3,
      note: 'Jawhara izohi',
    },
    400,
  );
  await toggleBookmark(
    userDb,
    {
      bookId: 'quduri',
      chapterId: 'quduri-k01-1',
      paragraphId: 'quduri-k01-p0001',
      excerpt: 'كِتَابُ الطَّهَارَةِ',
    },
    250,
  );
  return { note, plain, orphan, locked };
}

const open = (url: string) => renderRoutes(routes, { db, userDb, initialUrl: url });

describe('NotesScreen', () => {
  test('no notes yet: the empty state and four filters with 0', async () => {
    await open('/notes?book=quduri');
    expect(await screen.findByText('Hali izoh yoki belgi yöq')).toBeTruthy();
    expect(screen.getByText('quduri uz')).toBeTruthy();
    for (const name of ['Barçasi · 0', 'Izohli · 0', 'Belgilar · 0', 'Xatçöplar · 0']) {
      expect(screen.getByRole('checkbox', { name })).toBeTruthy();
    }
    expectEveryPressableLabelled(screen);
  });

  test('one book: its notes by lesson with counts; filters and colours narrow them', async () => {
    await seed();
    await open('/notes?book=quduri');
    expect(await screen.findByText('Mash miqdori — öqiş kerak')).toBeTruthy();
    expect(screen.queryByText('Jawhara izohi')).toBeNull();
    expect(screen.getByRole('checkbox', { name: 'Barçasi · 4' })).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'Izohli · 2' })).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'Belgilar · 1' })).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'Xatçöplar · 1' })).toBeTruthy();
    // The group title (the cards' own line starts "1-dars · " and a date).
    expect(screen.getByText(/^1-dars · \D/)).toBeTruthy();

    await fireEvent.press(screen.getByRole('checkbox', { name: 'Xatçöplar · 1' }));
    expect(screen.queryByText('Mash miqdori — öqiş kerak')).toBeNull();
    expect(screen.getByText('كِتَابُ الطَّهَارَةِ')).toBeTruthy();

    await fireEvent.press(screen.getByRole('checkbox', { name: 'Barçasi · 4' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Kök' }));
    expect(screen.getByText('Mash miqdori — öqiş kerak')).toBeTruthy();
    expect(screen.queryByText('eski izoh')).toBeNull();
    expectEveryPressableLabelled(screen);
  });

  test('the search ignores old Uzbek letters; nothing found says so', async () => {
    await seed();
    await open('/notes?book=quduri');
    await fireEvent.press(await screen.findByRole('button', { name: 'Qidiriş' }));
    await fireEvent.changeText(screen.getByLabelText('Izoh va belgilardan qidiriş'), "o'qish");
    expect(screen.getByText('Mash miqdori — öqiş kerak')).toBeTruthy();
    expect(screen.queryByText('eski izoh')).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('Izoh va belgilardan qidiriş'), 'zzz');
    expect(screen.getByText('Heç narsa topilmadi')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Qidirişni yopiş' }));
    expect(screen.getByText('eski izoh')).toBeTruthy();
  });

  test('"Go to text" opens the reader at the highlight', async () => {
    const { note } = await seed();
    await open('/notes?book=quduri');
    await screen.findByText('Mash miqdori — öqiş kerak');
    await fireEvent.press(screen.getByTestId(`go-to-text-${note}`));
    expect(screen).toHavePathname('/reader/quduri-k01-1');
    expect(screen).toHaveSearchParams({ chapterId: 'quduri-k01-1', highlight: note });
  });

  test('an orphaned note is shown with its notice and no Go to text', async () => {
    const { orphan, note } = await seed();
    await open('/notes?book=quduri');
    expect(await screen.findByText('eski izoh')).toBeTruthy();
    expect(screen.getByText('Bu joy yangilanişda özgardi; izohingiz saqlandi.')).toBeTruthy();
    expect(screen.queryByTestId(`go-to-text-${orphan}`)).toBeNull();
    expect(screen.getByTestId(`go-to-text-${note}`)).toBeTruthy();
    expect(screen.getByText('Yangilanişda özgargan joylar')).toBeTruthy();
  });

  test('every book: the book in each group title; a locked book opens the paywall', async () => {
    const { locked } = await seed();
    await open('/notes');
    expect(await screen.findByText('Barça kitoblar')).toBeTruthy();
    expect(screen.getByText('Jawhara izohi')).toBeTruthy();
    expect(screen.getByText(/^jawhara uz · 1-dars/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId(`go-to-text-${locked}`));
    expect(screen).toHavePathname('/paywall');
  });

  test('a failed read shows the error with Retry', async () => {
    jest.spyOn(userDb, 'all').mockRejectedValueOnce(new Error('disk'));
    await open('/notes?book=quduri');
    await fireEvent.press(await screen.findByRole('button', { name: 'Qayta urinib köriş' }));
    expect(await screen.findByText('Hali izoh yoki belgi yöq')).toBeTruthy();
  });
});
