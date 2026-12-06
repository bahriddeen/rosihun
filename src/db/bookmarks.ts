import { type BookId, BookIdSchema } from '@/content/schema/book';
import { anchorText } from '@/features/reader/textModel';

import { newId } from './ids';
import type { UserDb } from './userDb';

export type Bookmark = {
  id: string;
  bookId: BookId;
  chapterId: string;
  paragraphId: string;
  /** The start of the paragraph, shown in the bookmarks list. */
  excerpt: string;
  createdAt: number;
};

export type NewBookmark = Pick<Bookmark, 'bookId' | 'chapterId' | 'paragraphId' | 'excerpt'>;

/** How much of the paragraph the list shows. */
const EXCERPT_LETTERS = 80;

/** A paragraph's excerpt: its first 80 letters as the page shows them (no tags or footnote marks). */
export function bookmarkExcerpt(html: string): string {
  return anchorText(html).trim().slice(0, EXCERPT_LETTERS);
}

/** Adds a bookmark at the paragraph, or removes the one already there (one per paragraph). */
export async function toggleBookmark(
  db: UserDb,
  bookmark: NewBookmark,
  now: number = Date.now(),
): Promise<'added' | 'removed'> {
  let result: 'added' | 'removed' = 'added';
  await db.transaction(async () => {
    const existing = await db.first<{ id: string }>(
      'SELECT id FROM bookmarks WHERE paragraph_id = ?',
      [bookmark.paragraphId],
    );
    if (existing) {
      await db.run('DELETE FROM bookmarks WHERE id = ?', [existing.id]);
      result = 'removed';
      return;
    }
    await db.run(
      `INSERT INTO bookmarks (id, book_id, chapter_id, paragraph_id, excerpt, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [newId(), bookmark.bookId, bookmark.chapterId, bookmark.paragraphId, bookmark.excerpt, now],
    );
  });
  return result;
}

/** Bookmarks, newest first: all of them, a book's or a chapter's. */
export async function listBookmarks(
  db: UserDb,
  filter: { bookId?: BookId; chapterId?: string },
): Promise<Bookmark[]> {
  const where: string[] = [];
  const params: string[] = [];
  if (filter.bookId) {
    where.push('book_id = ?');
    params.push(filter.bookId);
  }
  if (filter.chapterId) {
    where.push('chapter_id = ?');
    params.push(filter.chapterId);
  }
  const rows = await db.all<Omit<Bookmark, 'bookId'> & { bookId: string }>(
    `SELECT id, book_id AS bookId, chapter_id AS chapterId, paragraph_id AS paragraphId, excerpt,
            created_at AS createdAt
     FROM bookmarks ${where.length > 0 ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY created_at DESC, id DESC`,
    params,
  );
  // A row from a book this version does not know is left out (it stays in the database).
  return rows.flatMap((row) => {
    const bookId = BookIdSchema.safeParse(row.bookId);
    return bookId.success ? [{ ...row, bookId: bookId.data }] : [];
  });
}

export async function deleteBookmark(db: UserDb, id: string): Promise<void> {
  await db.run('DELETE FROM bookmarks WHERE id = ?', [id]);
}
