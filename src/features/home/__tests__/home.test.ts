import { EMPTY_SUMMARY, type ReadingSummary } from '@/db/progress';
import { fixtureContentDb } from '@/test-utils/fixtureDb';

import { lessonsOf, loadLibrary } from '../../library/library';
import { continueTarget } from '../home';

const db = fixtureContentDb();
afterAll(() => db.close());

function summary(
  last: ReadingSummary['last'],
  progress: Record<string, number> = {},
): ReadingSummary {
  return {
    last,
    lastByBook: last ? { [last.bookId]: last.chapterId } : {},
    progress: new Map(Object.entries(progress)),
  };
}

describe('continueTarget', () => {
  test('first run: start Quduri at its first chapter', async () => {
    const library = await loadLibrary(db, false);
    expect(continueTarget(library, EMPTY_SUMMARY)).toEqual({
      kind: 'start',
      bookId: 'quduri',
      chapterId: library[0]?.book.chapters[0]?.id,
      lesson: library[0]?.lessons[0],
    });
  });

  test('after reading: the last chapter, with how much of the book is read', async () => {
    const library = await loadLibrary(db, false);
    const quduri = library[0]!;
    // A book with three chapters: the first read to the end, the second half way, opened last.
    const chapters = [0, 1, 2].map((i) => ({
      ...quduri.book.chapters[0]!,
      id: `quduri-k0${i + 1}-1`,
      kitabId: `quduri-k0${i + 1}`,
      key: `k0${i + 1}-1`,
    }));
    const threeChapters = { ...quduri.book, chapters };
    const book = { ...quduri, book: threeChapters, lessons: lessonsOf(threeChapters, []) };
    const target = continueTarget(
      [book],
      summary(
        { bookId: 'quduri', chapterId: 'quduri-k02-1' },
        { 'quduri-k01-1': 1, 'quduri-k02-1': 0.5 },
      ),
    );
    expect(target).toMatchObject({
      kind: 'continue',
      bookId: 'quduri',
      chapterId: 'quduri-k02-1',
      lesson: { chapterIds: ['quduri-k02-1'] },
      progress: 0.5,
    });
  });

  test('a chapter that no longer exists, or a book now locked, falls back to the start', async () => {
    const library = await loadLibrary(db, false);
    expect(
      continueTarget(library, summary({ bookId: 'quduri', chapterId: 'quduri-k99-1' })).kind,
    ).toBe('start');
    const jawhara = library[1]!.book.chapters[0]!.id;
    expect(continueTarget(library, summary({ bookId: 'jawhara', chapterId: jawhara })).kind).toBe(
      'start',
    );
  });
});
