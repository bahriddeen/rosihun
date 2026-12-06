import { type BookId, BookIdSchema } from '@/content/schema/book';

import type { UserDb } from './userDb';

/** Where the reader is in a chapter: the first paragraph on screen, how far into it, how far through. */
export type ChapterPosition = {
  bookId: BookId;
  chapterId: string;
  paragraphId: string | null;
  /** 0–1 inside that paragraph. */
  offset: number;
  /** 0–1 of the chapter. */
  progress: number;
};

export type SavedPosition = {
  paragraphId: string | null;
  offset: number;
  progress: number;
  /** The furthest point ever reached in the chapter, 0–1. */
  maxProgress: number;
};

export type ReadingSummary = {
  /** The chapter read most recently (Home's "Continue reading"). */
  last: { bookId: BookId; chapterId: string } | null;
  /** The chapter read most recently in each book. */
  lastByBook: Partial<Record<BookId, string>>;
  /** Every chapter opened → the furthest point reached, 0–1. */
  progress: ReadonlyMap<string, number>;
};

export const EMPTY_SUMMARY: ReadingSummary = { last: null, lastByBook: {}, progress: new Map() };

const isBookId = (value: unknown): value is BookId => BookIdSchema.safeParse(value).success;

/** Saves the place in a chapter; the furthest point only ever grows. */
export async function savePosition(
  db: UserDb,
  position: ChapterPosition,
  now: number = Date.now(),
): Promise<void> {
  const { bookId, chapterId, paragraphId, offset, progress } = position;
  await db.run(
    `INSERT INTO chapter_progress
       (chapter_id, book_id, paragraph_id, paragraph_offset, progress, max_progress, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (chapter_id) DO UPDATE SET
       book_id = excluded.book_id,
       paragraph_id = excluded.paragraph_id,
       paragraph_offset = excluded.paragraph_offset,
       progress = excluded.progress,
       max_progress = max(max_progress, excluded.max_progress),
       updated_at = excluded.updated_at`,
    [chapterId, bookId, paragraphId, offset, progress, progress, now],
  );
}

export async function getPosition(db: UserDb, chapterId: string): Promise<SavedPosition | null> {
  return db.first<SavedPosition>(
    `SELECT paragraph_id AS paragraphId, paragraph_offset AS offset, progress,
            max_progress AS maxProgress
     FROM chapter_progress WHERE chapter_id = ?`,
    [chapterId],
  );
}

export async function lastRead(
  db: UserDb,
): Promise<{ bookId: BookId; chapterId: string; updatedAt: number } | null> {
  const rows = await db.all<{ bookId: string; chapterId: string; updatedAt: number }>(
    `SELECT book_id AS bookId, chapter_id AS chapterId, updated_at AS updatedAt
     FROM chapter_progress ORDER BY updated_at DESC`,
    [],
  );
  for (const { bookId, chapterId, updatedAt } of rows)
    if (isBookId(bookId)) return { bookId, chapterId, updatedAt };
  return null;
}

export async function lastReadInBook(db: UserDb, bookId: BookId): Promise<string | null> {
  const row = await db.first<{ chapterId: string }>(
    `SELECT chapter_id AS chapterId FROM chapter_progress
     WHERE book_id = ? ORDER BY updated_at DESC LIMIT 1`,
    [bookId],
  );
  return row?.chapterId ?? null;
}

export async function progressOfBook(db: UserDb, bookId: BookId): Promise<Map<string, number>> {
  const rows = await db.all<{ chapterId: string; maxProgress: number }>(
    `SELECT chapter_id AS chapterId, max_progress AS maxProgress
     FROM chapter_progress WHERE book_id = ?`,
    [bookId],
  );
  return new Map(rows.map((row) => [row.chapterId, row.maxProgress]));
}

/** Everything the library screens show about reading, in one read (a few hundred rows at most). */
export async function readingSummary(db: UserDb): Promise<ReadingSummary> {
  const rows = await db.all<{ bookId: string; chapterId: string; maxProgress: number }>(
    `SELECT book_id AS bookId, chapter_id AS chapterId, max_progress AS maxProgress
     FROM chapter_progress ORDER BY updated_at DESC`,
    [],
  );
  const lastByBook: Partial<Record<BookId, string>> = {};
  const progress = new Map<string, number>();
  let last: ReadingSummary['last'] = null;
  for (const { bookId, chapterId, maxProgress } of rows) {
    if (!isBookId(bookId)) continue;
    progress.set(chapterId, maxProgress);
    last ??= { bookId, chapterId };
    lastByBook[bookId] ??= chapterId;
  }
  return { last, lastByBook, progress };
}
