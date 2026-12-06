import { chaptersOfParagraphs, type ContentDb } from '@/content/queries';
import { type BookId, BookIdSchema } from '@/content/schema/book';
import { findMatches } from '@/content/text/match';
import { type Bookmark, listBookmarks } from '@/db/bookmarks';
import { type Highlight, listHighlights } from '@/db/highlights';
import type { UserDb } from '@/db/userDb';
import { startsRightToLeft } from '@/lib/bidi';

import type { Lesson, LibraryBook } from '../library/library';

type Where = {
  id: string;
  entry: LibraryBook;
  /** The lesson its paragraph is in now; null when the paragraph is gone (a content update). */
  lesson: Lesson | null;
  /** The chapter its paragraph is in now (null: gone). */
  chapterId: string | null;
  createdAt: number;
};

/** One row of the notes list: a highlight (with or without a note) or a bookmark. */
export type NoteItem =
  | (Where & { kind: 'highlight'; highlight: Highlight })
  | (Where & { kind: 'bookmark'; bookmark: Bookmark });

export type NotesFilter = 'all' | 'withNote' | 'highlights' | 'bookmarks';

/**
 * A book's highlights and bookmarks (every book's without `bookId`), each placed in the chapter and
 * lesson where its paragraph is now: a content update may have moved it.
 */
export async function loadNotes(
  userDb: UserDb,
  contentDb: ContentDb,
  library: readonly LibraryBook[],
  bookId?: BookId,
): Promise<NoteItem[]> {
  const filter = bookId ? { bookId } : {};
  const [highlights, bookmarks] = await Promise.all([
    listHighlights(userDb, filter),
    listBookmarks(userDb, filter),
  ]);
  const chapters = await chaptersOfParagraphs(contentDb, [
    ...highlights.map((h) => h.anchor.startParagraphId),
    ...bookmarks.map((b) => b.paragraphId),
  ]);
  const books = new Map(library.map((entry) => [entry.book.id, entry]));
  const where = (id: string, book: string, paragraphId: string, createdAt: number) => {
    const entry = books.get(book as BookId);
    if (!entry) return null;
    const chapterId = chapters.get(paragraphId) ?? null;
    const lesson = chapterId
      ? (entry.lessons.find((l) => l.chapterIds.includes(chapterId)) ?? null)
      : null;
    return { id, entry, lesson, chapterId, createdAt };
  };
  const items: NoteItem[] = [];
  for (const highlight of highlights) {
    const place = where(
      highlight.id,
      highlight.bookId,
      highlight.anchor.startParagraphId,
      highlight.createdAt,
    );
    if (place) items.push({ ...place, kind: 'highlight', highlight });
  }
  for (const bookmark of bookmarks) {
    const place = where(bookmark.id, bookmark.bookId, bookmark.paragraphId, bookmark.createdAt);
    if (place) items.push({ ...place, kind: 'bookmark', bookmark });
  }
  return items;
}

function inFilter(item: NoteItem, filter: NotesFilter): boolean {
  switch (filter) {
    case 'all':
      return true;
    case 'withNote':
      return item.kind === 'highlight' && !!item.highlight.note;
    case 'highlights':
      return item.kind === 'highlight' && !item.highlight.note;
    case 'bookmarks':
      return item.kind === 'bookmark';
  }
}

/** The text the search looks in: the quote and the note, or the bookmark's excerpt. */
function searchText(item: NoteItem): string {
  return item.kind === 'highlight'
    ? `${item.highlight.anchor.quote}\n${item.highlight.note ?? ''}`
    : item.bookmark.excerpt;
}

/**
 * The rows a filter, colours and a search keep. "highlights" are highlights without a note; colours
 * keep highlights of those colours only. The search ignores harakat (Arabic) and old Uzbek letters,
 * apostrophes and accents (Latin), so "o'qish" finds "öqiş".
 */
export function filterNotes(
  items: readonly NoteItem[],
  options: { filter: NotesFilter; colors: readonly number[]; query: string },
): NoteItem[] {
  const query = options.query.trim();
  const script = startsRightToLeft(query) ? 'arabic' : 'latin';
  return items.filter(
    (item) =>
      inFilter(item, options.filter) &&
      (options.colors.length === 0 ||
        (item.kind === 'highlight' && options.colors.includes(item.highlight.color))) &&
      (query === '' || findMatches(searchText(item), query, script).length > 0),
  );
}

/** How many rows each filter chip would show. */
export function countByFilter(items: readonly NoteItem[]): Record<NotesFilter, number> {
  return {
    all: items.length,
    withNote: items.filter((item) => inFilter(item, 'withNote')).length,
    highlights: items.filter((item) => inFilter(item, 'highlights')).length,
    bookmarks: items.filter((item) => inFilter(item, 'bookmarks')).length,
  };
}

export type NoteGroup = {
  key: string;
  entry: LibraryBook;
  lesson: Lesson | null;
  items: NoteItem[];
};

/**
 * Rows grouped by book and lesson, in library and lesson order; rows whose paragraph is gone come last
 * in their book. Newest first inside a group (Notes.dc.html).
 */
export function groupByLesson(items: readonly NoteItem[]): NoteGroup[] {
  const groups = new Map<string, NoteGroup>();
  for (const item of items) {
    const key = `${item.entry.book.id}:${item.lesson?.kitabId ?? '-'}`;
    const group = groups.get(key) ?? { key, entry: item.entry, lesson: item.lesson, items: [] };
    group.items.push(item);
    groups.set(key, group);
  }
  // Books in the library's order; lessons in the book's order (the introduction first).
  const bookOrder = (group: NoteGroup) => BookIdSchema.options.indexOf(group.entry.book.id);
  const lessonOrder = (group: NoteGroup) =>
    group.lesson ? group.entry.lessons.indexOf(group.lesson) : Number.MAX_SAFE_INTEGER;
  return [...groups.values()]
    .map((group) => ({ ...group, items: group.items.sort((a, b) => b.createdAt - a.createdAt) }))
    .sort((a, b) => bookOrder(a) - bookOrder(b) || lessonOrder(a) - lessonOrder(b));
}
