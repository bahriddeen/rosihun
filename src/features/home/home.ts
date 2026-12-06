import type { BookId } from '@/content/schema/book';
import type { ReadingSummary } from '@/db/progress';

import type { Lesson, LibraryBook } from '../library/library';
import { bookReading } from '../library/readingStatus';

export type ContinueTarget =
  /** Something was read: go back to it. `progress` = how much of the book is read (0–1). */
  | { kind: 'continue'; bookId: BookId; chapterId: string; lesson: Lesson; progress: number }
  /** First run (or the last chapter is gone or locked): start Quduri at the beginning. */
  | { kind: 'start'; bookId: 'quduri'; chapterId: string; lesson: Lesson | undefined };

/** What Home's "continue" card opens: the chapter read last, with how much of its book is read. */
export function continueTarget(
  library: readonly LibraryBook[],
  summary: ReadingSummary,
): ContinueTarget {
  const last = summary.last;
  const book = last ? library.find((b) => b.book.id === last.bookId) : undefined;
  if (last && book && !book.locked) {
    const lesson = book.lessons.find((l) => l.chapterIds.includes(last.chapterId));
    const reading = bookReading(book, summary);
    if (lesson && reading)
      return {
        kind: 'continue',
        bookId: book.book.id,
        chapterId: last.chapterId,
        lesson,
        progress: reading.progress,
      };
  }
  const quduri = library.find((b) => b.book.id === 'quduri');
  return {
    kind: 'start',
    bookId: 'quduri',
    chapterId: quduri?.book.chapters[0]?.id ?? 'quduri-k01-1',
    lesson: quduri?.lessons[0],
  };
}
