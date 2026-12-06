import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { BookIdSchema, type BookId } from '@/content/schema/book';
import { zustandStorage } from '@/lib/storage/mmkv';

export type ReadingRecentValues = {
  /** The chapter opened most recently (Home's "continue reading"). */
  last: { bookId: BookId; chapterId: string } | null;
  /** The chapter opened most recently in each book (Book screen's "continue"). */
  byBook: Partial<Record<BookId, string>>;
};

type ReadingRecentState = ReadingRecentValues & {
  open: (bookId: BookId, chapterId: string) => void;
};

const isBookId = (value: unknown): value is BookId => BookIdSchema.safeParse(value).success;
const isChapterId = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0;

/** Stored data may come from another app version or be corrupted: keep only what makes sense. */
export function sanitizeReadingRecent(raw: unknown): ReadingRecentValues {
  const record = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const last = record.last as Record<string, unknown> | null | undefined;
  const byBookRaw =
    typeof record.byBook === 'object' && record.byBook !== null
      ? (record.byBook as Record<string, unknown>)
      : {};
  const byBook: Partial<Record<BookId, string>> = {};
  for (const [bookId, chapterId] of Object.entries(byBookRaw)) {
    if (isBookId(bookId) && isChapterId(chapterId)) byBook[bookId] = chapterId;
  }
  return {
    last:
      typeof last === 'object' &&
      last !== null &&
      isBookId(last.bookId) &&
      isChapterId(last.chapterId)
        ? { bookId: last.bookId, chapterId: last.chapterId }
        : null,
    byBook,
  };
}

/** The last chapters opened. Phase 3 replaces this with real reading progress (scroll position, %). */
export const useReadingRecent = create<ReadingRecentState>()(
  persist(
    (set) => ({
      last: null,
      byBook: {},
      open: (bookId, chapterId) =>
        set((state) => ({
          last: { bookId, chapterId },
          byBook: { ...state.byBook, [bookId]: chapterId },
        })),
    }),
    {
      name: 'reading-recent',
      version: 1,
      storage: createJSONStorage(() => zustandStorage),
      partialize: ({ last, byBook }): ReadingRecentValues => ({ last, byBook }),
      merge: (persisted, current) => ({ ...current, ...sanitizeReadingRecent(persisted) }),
    },
  ),
);
