import { EMPTY_SUMMARY } from '@/db/progress';

import { bookPercent, bookReading, lessonStatus } from '../readingStatus';

const progress = new Map([
  ['b-k01-1', 1],
  ['b-k01-2', 0.96],
  ['b-k02-1', 0.5],
  ['b-k03-1', 0.2],
]);

test.each([
  [['b-k01-1', 'b-k01-2'], 0.98],
  [['b-k01-1', 'b-k02-1', 'b-k04-1', 'b-k05-1'], 0.375],
  [['b-k09-1'], 0],
  [[], 0],
])('bookPercent(%j) = %p (each chapter counts the same)', (chapterIds, expected) => {
  expect(bookPercent(chapterIds, progress)).toBeCloseTo(expected);
});

const lesson = (chapterIds: string[]) => ({ chapterIds });

test.each([
  ['done: every chapter read to 95 %', ['b-k01-1', 'b-k01-2'], 'b-k03-1', 'done'],
  ['done even when it holds the last chapter read', ['b-k01-1', 'b-k01-2'], 'b-k01-2', 'done'],
  ['current: holds the last chapter read', ['b-k02-1'], 'b-k02-1', 'current'],
  ['todo: started, but the last chapter is elsewhere', ['b-k03-1'], 'b-k02-1', 'todo'],
  ['todo: never opened', ['b-k07-1'], null, 'todo'],
] as const)('%s', (_, chapterIds, last, expected) => {
  expect(lessonStatus(lesson([...chapterIds]), progress, last)).toBe(expected);
});

describe('bookReading', () => {
  const book = {
    book: { id: 'quduri' as const, chapters: [{ id: 'quduri-k01-1' }, { id: 'quduri-k02-1' }] },
  };

  test('a book never opened is not started', () => {
    expect(bookReading(book, EMPTY_SUMMARY)).toBeNull();
  });

  test('an opened book: its last chapter and how much of it is read', () => {
    const summary = {
      last: { bookId: 'quduri' as const, chapterId: 'quduri-k02-1' },
      lastByBook: { quduri: 'quduri-k02-1' },
      progress: new Map([
        ['quduri-k01-1', 1],
        ['quduri-k02-1', 0.2],
      ]),
    };
    expect(bookReading(book, summary)).toEqual({ lastChapterId: 'quduri-k02-1', progress: 0.6 });
  });

  test('a last chapter the book no longer has counts as not started', () => {
    const summary = { ...EMPTY_SUMMARY, lastByBook: { quduri: 'quduri-k99-1' } };
    expect(bookReading(book, summary)).toBeNull();
  });
});
