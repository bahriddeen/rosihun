import { BookIdSchema, type BookId } from '@/content/schema/book';
import { reportError } from '@/lib/reportError';
import { storage } from '@/lib/storage/mmkv';

import type { UserDb } from './userDb';

/** Where Phase 2 kept the last chapters opened (zustand `reading-recent` store, now in _unused/). */
export const RECENT_KEY = 'reading-recent';
/** Set once the old store has been copied into user.db. */
export const IMPORTED_FLAG = 'reading-recent-imported';

type OldRecent = { last: { bookId: BookId; chapterId: string } | null; byBook: [BookId, string][] };

const isBookId = (value: unknown): value is BookId => BookIdSchema.safeParse(value).success;
const isChapterId = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0;
const asRecord = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};

/** The old store's data, keeping only what makes sense (it may be damaged or from any version). */
function readOldRecent(): OldRecent {
  const raw = storage.getString(RECENT_KEY);
  if (!raw) return { last: null, byBook: [] };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    reportError(error, 'importRecent.parse');
    return { last: null, byBook: [] };
  }
  const state = asRecord(asRecord(parsed).state);
  const last = asRecord(state.last);
  const byBook = Object.entries(asRecord(state.byBook)).filter(
    (entry): entry is [BookId, string] => isBookId(entry[0]) && isChapterId(entry[1]),
  );
  return {
    last:
      isBookId(last.bookId) && isChapterId(last.chapterId)
        ? { bookId: last.bookId, chapterId: last.chapterId }
        : null,
    byBook,
  };
}

/**
 * On the first start of Phase 3: copies the chapters Phase 2 remembered into reading positions (at the
 * start of each chapter), so "Continue reading" survives the update. Runs once; never overwrites a
 * position that already exists.
 */
export async function importRecentOnce(db: UserDb, now: number = Date.now()): Promise<void> {
  if (storage.getBoolean(IMPORTED_FLAG)) return;
  const { last, byBook } = readOldRecent();
  const chapters = new Map<string, BookId>(
    byBook.map(([bookId, chapterId]) => [chapterId, bookId]),
  );
  if (last) chapters.set(last.chapterId, last.bookId);
  await db.transaction(async () => {
    for (const [chapterId, bookId] of chapters) {
      // The last chapter read is the newest; the others a moment older.
      const time = chapterId === last?.chapterId ? now : now - 1;
      await db.run(
        `INSERT OR IGNORE INTO chapter_progress
           (chapter_id, book_id, paragraph_id, paragraph_offset, progress, max_progress, updated_at)
         VALUES (?, ?, NULL, 0, 0, 0, ?)`,
        [chapterId, bookId, time],
      );
    }
  });
  storage.set(IMPORTED_FLAG, true);
}
