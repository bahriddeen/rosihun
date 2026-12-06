import {
  type BookSearchHit,
  type ContentDb,
  getAccess,
  listFiqhItems,
  searchBooks,
} from '@/content/queries';
import type { Lang } from '@/content/schema/common';
import { type FiqhChapter, FiqhChapterSchema } from '@/content/schema/fiqh';
import { findMatches, normalizeForSearch, type Script } from '@/content/text/match';
import { paragraphDirectionMark, startsRightToLeft } from '@/lib/bidi';

import { type Lesson, lessonTitle, type LibraryBook } from '../library/library';
import { canAccess } from '../premium/access';

/** The fewest letters a search starts with (one letter would match almost everything). */
export const MIN_QUERY_LETTERS = 2;
/** Text hits: in one book, and per book when searching every book. */
const ONE_BOOK_LIMIT = 50;
const PER_BOOK_LIMIT = 20;
/** The most letters of a text hit shown around its match. */
const SNIPPET_LENGTH = 120;

export type TermHit = {
  id: string;
  chapter: FiqhChapter;
  front: string;
  back: string;
  /** The language of `front` and `back`: the app's, or Arabic when the query matched the Arabic side. */
  lang: Lang;
  /** The fiqh chapter is Premium and not unlocked: the term opens the paywall. */
  locked: boolean;
};

export type SearchResults = {
  lessons: { lesson: Lesson; book: LibraryBook }[];
  text: { book: LibraryBook; hits: BookSearchHit[] }[];
  terms: TermHit[];
};

const NOTHING: SearchResults = { lessons: [], text: [], terms: [] };
const ARABIC_LETTER = /[ء-ي]/;

/** The script a query is matched in: Arabic if it starts with an Arabic letter, else Latin. */
export function scriptOf(query: string): Script {
  return startsRightToLeft(query) ? 'arabic' : 'latin';
}

/** True when the query has enough letters to search (spaces, harakat and apostrophes do not count). */
export function isSearchable(query: string): boolean {
  return (
    normalizeForSearch(query, scriptOf(query)).text.replace(/\s/g, '').length >= MIN_QUERY_LETTERS
  );
}

/**
 * A text hit's line: up to 120 letters around the first match, which is kept whole; "…" where the
 * text is cut. No match: the start of the text.
 */
export function snippet(
  text: string,
  query: string,
  script: Script,
): { before: string; match: string; after: string } {
  const [first] = findMatches(text, query, script);
  if (!first) {
    const cut = text.length > SNIPPET_LENGTH;
    return { before: '', match: '', after: cut ? `${text.slice(0, SNIPPET_LENGTH - 1)}…` : text };
  }
  const match = text.slice(first.start, first.end);
  // The room left, shared between the two sides (a cut side gives up one letter to its "…").
  const room = Math.max(0, SNIPPET_LENGTH - match.length);
  let from = Math.max(0, first.start - Math.floor(room / 2));
  const to = Math.min(text.length, from + match.length + room);
  from = Math.max(0, Math.min(from, to - match.length - room));
  const cutStart = from > 0;
  const cutEnd = to < text.length;
  const before = text.slice(from + (cutStart ? 1 : 0), first.start);
  const after = text.slice(first.end, to - (cutEnd ? 1 : 0));
  return {
    before: cutStart ? `…${before}` : before,
    match,
    after: cutEnd ? `${after}…` : after,
  };
}

/**
 * A term's line in its own reading direction: an Uzbek or Turkish line that starts with an Arabic word
 * gets the invisible left-to-right mark (else the phone reads it backwards), an Arabic line the
 * right-to-left one.
 */
export function termLine(text: string, lang: Lang): string {
  return `${paragraphDirectionMark(text, lang === 'ar')}${text}`;
}

const matches = (text: string | undefined, query: string, script: Script) =>
  !!text && findMatches(text, query, script).length > 0;

/**
 * Searches the books' text, the lessons' titles and the fiqh terms (PLAN.md §3.4: books, lessons,
 * terms). Harakat, letter forms and old Uzbek letters do not matter. `bookId`: that book only (no
 * terms, which are in no book). `premium`: whether Premium is unlocked (locks the Premium terms).
 */
export async function searchAll(
  db: ContentDb,
  library: readonly LibraryBook[],
  query: string,
  lang: Lang,
  options: { bookId?: string; premium?: boolean } = {},
): Promise<SearchResults> {
  const q = query.trim();
  if (!isSearchable(q)) return NOTHING;
  const script = scriptOf(q);
  const books = options.bookId ? library.filter((b) => b.book.id === options.bookId) : library;

  const lessons = books.flatMap((book) =>
    book.lessons
      .filter((lesson) =>
        script === 'arabic'
          ? matches(lesson.arabicTitle, q, script) || matches(lesson.title?.ar, q, script)
          : lang !== 'ar' && matches(lessonTitle(lesson, lang), q, script),
      )
      .map((lesson) => ({ lesson, book })),
  );

  // The books are Arabic: a query without Arabic letters cannot match them.
  const text = ARABIC_LETTER.test(q)
    ? (
        await Promise.all(
          books.map(async (book) => ({
            book,
            hits: await searchBooks(db, q, {
              bookId: book.book.id,
              limit: options.bookId ? ONE_BOOK_LIMIT : PER_BOOK_LIMIT,
            }),
          })),
        )
      ).filter((group) => group.hits.length > 0)
    : [];

  const terms = options.bookId
    ? []
    : await searchTerms(db, q, script, lang, options.premium ?? false);
  return { lessons, text, terms };
}

async function searchTerms(
  db: ContentDb,
  query: string,
  script: Script,
  lang: Lang,
  premium: boolean,
): Promise<TermHit[]> {
  const [access, decks] = await Promise.all([
    getAccess(db),
    Promise.all(
      FiqhChapterSchema.options.map(async (chapter) => ({
        chapter,
        cards: await listFiqhItems(db, chapter, 'flashcard'),
      })),
    ),
  ]);
  // An Arabic query also looks at the Arabic side of each card (shown in Arabic when it matches there).
  const sides: Lang[] = script === 'arabic' && lang !== 'ar' ? [lang, 'ar'] : [lang];
  const hits: TermHit[] = [];
  for (const { chapter, cards } of decks) {
    const locked = !canAccess(access, { kind: 'fiqh', chapter }, premium);
    for (const card of cards) {
      const side = sides.find(
        (l) => matches(card.front[l], query, script) || matches(card.back[l], query, script),
      );
      if (side)
        hits.push({
          id: card.id,
          chapter,
          front: card.front[side],
          back: card.back[side],
          lang: side,
          locked,
        });
    }
  }
  return hits;
}
