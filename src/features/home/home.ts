import type { BookId } from '@/content/schema/book';
import type { Lang } from '@/content/schema/common';
import { isolate } from '@/lib/bidi';
import type { ReadingRecentValues } from '@/stores/readingRecent';

import type { Lesson, LibraryBook } from '../library/library';

export type ContinueTarget =
  /** Something was read: go back to it. `progress` = how far through the book that chapter is (0–1). */
  | { kind: 'continue'; bookId: BookId; chapterId: string; lesson: Lesson; progress: number }
  /** First run (or the last chapter is gone or locked): start Quduri at the beginning. */
  | { kind: 'start'; bookId: 'quduri'; chapterId: string; lesson: Lesson | undefined };

/** Where a book stands for the reader: the lesson of a chapter and how far through the book it is. */
export function bookProgress(
  book: LibraryBook,
  chapterId: string,
): { lesson: Lesson; progress: number } | null {
  const index = book.book.chapters.findIndex((chapter) => chapter.id === chapterId);
  const lesson = book.lessons.find((l) => l.chapterIds.includes(chapterId));
  if (index < 0 || !lesson) return null;
  return { lesson, progress: (index + 1) / book.book.chapters.length };
}

/** What Home's "continue" card opens. Reading progress proper (scroll position) arrives in Phase 3. */
export function continueTarget(
  library: readonly LibraryBook[],
  recent: ReadingRecentValues,
): ContinueTarget {
  const last = recent.last;
  const book = last ? library.find((b) => b.book.id === last.bookId) : undefined;
  if (last && book && !book.locked) {
    const where = bookProgress(book, last.chapterId);
    if (where)
      return { kind: 'continue', bookId: book.book.id, chapterId: last.chapterId, ...where };
  }
  const quduri = library.find((b) => b.book.id === 'quduri');
  return {
    kind: 'start',
    bookId: 'quduri',
    chapterId: quduri?.book.chapters[0]?.id ?? 'quduri-k01-1',
    lesson: quduri?.lessons[0],
  };
}

/** A lesson's title in the UI language: the translated topic title, else the Arabic kitab title (isolated in Latin text). */
export function lessonTitle(lesson: Lesson, language: Lang): string {
  const title = lesson.title?.[language];
  if (title) return title;
  return language === 'ar' ? lesson.arabicTitle : isolate(lesson.arabicTitle);
}
