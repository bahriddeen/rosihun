import { fixtureContentDb } from '@/test-utils/fixtureDb';

import { lessonsOf, loadLibrary } from '../../library/library';
import { continueTarget } from '../home';

const db = fixtureContentDb();
afterAll(() => db.close());

describe('continueTarget', () => {
  test('first run: start Quduri at its first chapter', async () => {
    const library = await loadLibrary(db, false);
    expect(continueTarget(library, { last: null, byBook: {} })).toEqual({
      kind: 'start',
      bookId: 'quduri',
      chapterId: library[0]?.book.chapters[0]?.id,
      lesson: library[0]?.lessons[0],
    });
  });

  test('after reading: the last chapter, with progress through the book', async () => {
    const library = await loadLibrary(db, false);
    const quduri = library[0]!;
    // A book with three chapters, the third one opened last.
    const chapters = [0, 1, 2].map((i) => ({
      ...quduri.book.chapters[0]!,
      id: `quduri-k0${i + 1}-1`,
      kitabId: `quduri-k0${i + 1}`,
      key: `k0${i + 1}-1`,
    }));
    const threeChapters = { ...quduri.book, chapters };
    const book = { ...quduri, book: threeChapters, lessons: lessonsOf(threeChapters, []) };
    const target = continueTarget([book], {
      last: { bookId: 'quduri', chapterId: 'quduri-k03-1' },
      byBook: {},
    });
    expect(target).toMatchObject({
      kind: 'continue',
      bookId: 'quduri',
      chapterId: 'quduri-k03-1',
      progress: 1,
    });
    const middle = continueTarget([book], {
      last: { bookId: 'quduri', chapterId: 'quduri-k02-1' },
      byBook: {},
    });
    expect(middle).toMatchObject({ kind: 'continue', progress: 2 / 3 });
  });

  test('a chapter that no longer exists, or a book now locked, falls back to the start', async () => {
    const library = await loadLibrary(db, false);
    expect(
      continueTarget(library, { last: { bookId: 'quduri', chapterId: 'quduri-k99-1' }, byBook: {} })
        .kind,
    ).toBe('start');
    const jawhara = library[1]!.book.chapters[0]!.id;
    expect(
      continueTarget(library, { last: { bookId: 'jawhara', chapterId: jawhara }, byBook: {} }).kind,
    ).toBe('start');
  });
});
