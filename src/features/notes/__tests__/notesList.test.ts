import { toggleBookmark } from '@/db/bookmarks';
import { addHighlight, updateHighlight } from '@/db/highlights';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { memoryUserDb, type TestUserDb } from '@/test-utils/userDb';

import { type LibraryBook, loadLibrary } from '../../library/library';
import type { Anchor } from '../../reader/bridge';
import { countByFilter, filterNotes, groupByLesson, loadNotes, type NoteItem } from '../notesList';

const db = fixtureContentDb();
afterAll(() => db.close());
let library: LibraryBook[];
beforeAll(async () => {
  library = await loadLibrary(db, false);
});
let userDb: TestUserDb;
beforeEach(async () => {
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
    prefix: 'قبل ',
    suffix: ' بعد',
  };
}

/** Quduri: two highlights and a bookmark in lesson 1, one orphaned note; Jawhara: one note. */
async function seed() {
  const ids = {
    h1: await addHighlight(
      userDb,
      {
        bookId: 'quduri',
        chapterId: 'quduri-k01-1',
        anchor: anchor('quduri-k01-p0003', 'مِقْدَارُ'),
        color: 2,
        note: 'Mash miqdori — öqiş kerak',
      },
      300,
    ),
    h2: await addHighlight(
      userDb,
      {
        bookId: 'quduri',
        chapterId: 'quduri-k01-1',
        anchor: anchor('quduri-k01-p0002', 'الْوُضُوءِ'),
        color: 0,
      },
      200,
    ),
    h3: await addHighlight(
      userDb,
      {
        bookId: 'quduri',
        chapterId: 'quduri-k01-1',
        anchor: anchor('quduri-k09-p0001', 'نص قديم'),
        color: 1,
        note: 'eski izoh',
      },
      100,
    ),
    j1: await addHighlight(
      userDb,
      {
        bookId: 'jawhara',
        chapterId: 'jawhara-k01-1',
        anchor: anchor('jawhara-k01-p0001', 'الطَّهَارَةُ'),
        color: 3,
        note: 'Jawhara izohi',
      },
      400,
    ),
  };
  await updateHighlight(userDb, ids.h3, { orphaned: true });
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
  return ids;
}

const idsOf = (items: readonly NoteItem[]) => items.map((item) => item.id);

describe('loadNotes', () => {
  test("one book's highlights and bookmarks, each with its current chapter and lesson", async () => {
    const ids = await seed();
    const items = await loadNotes(userDb, db, library, 'quduri');
    expect(items).toHaveLength(4);
    const h1 = items.find((item) => item.id === ids.h1)!;
    expect(h1).toMatchObject({ kind: 'highlight', chapterId: 'quduri-k01-1' });
    expect(h1.lesson?.number).toBe(1);
    expect(h1.entry.book.id).toBe('quduri');
    // Its paragraph is gone: no chapter, no lesson.
    expect(items.find((item) => item.id === ids.h3)).toMatchObject({
      chapterId: null,
      lesson: null,
    });
    expect(items.filter((item) => item.kind === 'bookmark')).toHaveLength(1);
  });

  test('without a book: every book', async () => {
    const ids = await seed();
    expect(idsOf(await loadNotes(userDb, db, library))).toContain(ids.j1);
  });
});

describe('filterNotes and countByFilter', () => {
  test('"with a note", "highlights" (no note) and bookmarks; the counts match', async () => {
    const ids = await seed();
    const items = await loadNotes(userDb, db, library, 'quduri');
    const none = { colors: [], query: '' };
    expect(filterNotes(items, { filter: 'all', ...none })).toHaveLength(4);
    expect(idsOf(filterNotes(items, { filter: 'withNote', ...none })).sort()).toEqual(
      [ids.h1, ids.h3].sort(),
    );
    expect(idsOf(filterNotes(items, { filter: 'highlights', ...none }))).toEqual([ids.h2]);
    expect(filterNotes(items, { filter: 'bookmarks', ...none }).map((i) => i.kind)).toEqual([
      'bookmark',
    ]);
    expect(countByFilter(items)).toEqual({ all: 4, withNote: 2, highlights: 1, bookmarks: 1 });
  });

  test('colours keep the highlights of those colours (bookmarks have none)', async () => {
    const ids = await seed();
    const items = await loadNotes(userDb, db, library, 'quduri');
    expect(idsOf(filterNotes(items, { filter: 'all', colors: [2, 1], query: '' })).sort()).toEqual(
      [ids.h1, ids.h3].sort(),
    );
  });

  test('the search ignores harakat and old Uzbek letters', async () => {
    const ids = await seed();
    const items = await loadNotes(userDb, db, library, 'quduri');
    const find = (query: string) => idsOf(filterNotes(items, { filter: 'all', colors: [], query }));
    expect(find("o'qish")).toEqual([ids.h1]);
    expect(find('مقدار')).toEqual([ids.h1]);
    expect(find('الطهارة').length).toBe(1);
    expect(find('yöq narsa')).toEqual([]);
  });
});

describe('groupByLesson', () => {
  test('lessons in book order, newest first inside; items without a lesson last', async () => {
    const ids = await seed();
    const groups = groupByLesson(await loadNotes(userDb, db, library));
    expect(groups.map((g) => [g.entry.book.id, g.lesson?.number ?? null])).toEqual([
      ['quduri', 1],
      ['quduri', null],
      ['jawhara', 1],
    ]);
    expect(idsOf(groups[0]!.items)).toEqual([ids.h1, expect.any(String), ids.h2]);
    expect(groups[0]!.items[1]!.kind).toBe('bookmark');
    expect(idsOf(groups[1]!.items)).toEqual([ids.h3]);
  });
});
