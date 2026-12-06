import type { BookId } from '@/content/schema/book';
import type { ReadingSummary } from '@/db/progress';

/** A chapter read to here counts as read (the last lines often never reach the top of the screen). */
export const READ_THRESHOLD = 0.95;

/** How much of a book is read, 0–1: the chapters' furthest points averaged, each chapter the same. */
export function bookPercent(
  chapterIds: readonly string[],
  progress: ReadonlyMap<string, number>,
): number {
  if (chapterIds.length === 0) return 0;
  const sum = chapterIds.reduce((total, id) => total + Math.min(1, progress.get(id) ?? 0), 0);
  return sum / chapterIds.length;
}

export type LessonStatus = 'done' | 'current' | 'todo';

/**
 * A lesson on the book page (BookDetail.dc.html): read when all its chapters are read; "reading now"
 * when it holds the book's last chapter read; otherwise not started yet.
 */
export function lessonStatus(
  lesson: { chapterIds: readonly string[] },
  progress: ReadonlyMap<string, number>,
  lastChapterId: string | null | undefined,
): LessonStatus {
  if (
    lesson.chapterIds.length > 0 &&
    lesson.chapterIds.every((id) => (progress.get(id) ?? 0) >= READ_THRESHOLD)
  )
    return 'done';
  return lastChapterId && lesson.chapterIds.includes(lastChapterId) ? 'current' : 'todo';
}

/**
 * Where a book stands: the chapter read last and how much of the book is read (0–1), or null when it
 * was never opened (or its last chapter is gone from the book).
 */
export function bookReading(
  entry: { book: { id: BookId; chapters: readonly { id: string }[] } },
  summary: ReadingSummary,
): { lastChapterId: string; progress: number } | null {
  const lastChapterId = summary.lastByBook[entry.book.id];
  const chapterIds = entry.book.chapters.map((chapter) => chapter.id);
  if (!lastChapterId || !chapterIds.includes(lastChapterId)) return null;
  return { lastChapterId, progress: bookPercent(chapterIds, summary.progress) };
}
