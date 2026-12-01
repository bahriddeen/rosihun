import type { PassageLink } from '../../../src/content/schema/tests';
import { normalizeArabic } from '../../../src/content/text/arabic';
import type { ChapterParagraphs } from '../lib/readChapters';

/**
 * Finds where a question's passage sits in a book, so "Read in book" opens the exact place.
 * A passage is the book text itself, or excerpts of it joined with "…" (sometimes "..." or "/"). Each excerpt must appear in
 * the book (harakat and punctuation ignored), in order and close together; the link is the run of
 * paragraphs from the first excerpt to the last. Anything less certain gives no link (null).
 */

type FlatParagraph = { id: string; chapterId: string; kitabId: string; text: string };
type Range = { start: number; end: number };

export type LinkOptions = {
  maxSpan?: number;
  /** Give no link when the text fits more than one place (used for the commentary, which has no topic kitab). */
  onlyIfUnique?: boolean;
};
const DEFAULT_MAX_SPAN = 12;
const MIN_WORDS = 2;

/** Normalized paragraphs of a book in order, prepared once per book. */
export function flattenBook(chapters: readonly ChapterParagraphs[]): FlatParagraph[] {
  return chapters.flatMap((c) =>
    c.paragraphs.map((p) => ({
      id: p.id,
      chapterId: c.chapterId,
      kitabId: c.kitabId,
      text: normalizeArabic(p.text),
    })),
  );
}

function segmentsOf(passage: string): string[] {
  return passage
    .split(/…|\.{3}|\/|\n/)
    .map(normalizeArabic)
    .filter((segment) => segment.split(' ').length >= MIN_WORDS);
}

/** Every place a segment occurs: inside one paragraph, or across two neighbouring ones. */
function occurrences(segment: string, flat: readonly FlatParagraph[]): Range[] {
  const found: Range[] = [];
  flat.forEach((p, i) => {
    if (p.text.includes(segment)) found.push({ start: i, end: i });
    else {
      const next = flat[i + 1];
      // Only when neither paragraph holds the excerpt on its own.
      const across =
        next !== undefined &&
        !next.text.includes(segment) &&
        `${p.text} ${next.text}`.includes(segment);
      if (across) found.push({ start: i, end: i + 1 });
    }
  });
  return found;
}

export function linkPassage(
  passage: string,
  book: readonly ChapterParagraphs[] | readonly FlatParagraph[],
  preferKitabId: string | null,
  options: LinkOptions = {},
): PassageLink | null {
  const flat = isFlat(book) ? book : flattenBook(book);
  const maxSpan = options.maxSpan ?? DEFAULT_MAX_SPAN;
  const segments = segmentsOf(passage);
  const [first, ...rest] = segments;
  if (first === undefined) return null;

  const starts = occurrences(first, flat).sort(
    (a, b) =>
      Number(flat[b.start]?.kitabId === preferKitabId) -
      Number(flat[a.start]?.kitabId === preferKitabId),
  );
  const matches: PassageLink[] = [];
  for (const start of starts) {
    let end = start.end;
    let ok = true;
    for (const segment of rest) {
      const next = occurrences(segment, flat).find(
        (r) => r.start >= end - 1 && r.end - start.start < maxSpan,
      );
      if (next === undefined) {
        ok = false;
        break;
      }
      end = Math.max(end, next.end);
    }
    if (!ok) continue;
    const run = flat.slice(start.start, end + 1);
    matches.push({ chapterId: run[0]?.chapterId ?? '', paragraphIds: run.map((p) => p.id) });
    // Without the uniqueness rule the first fit wins (the topic kitab's, when there is one).
    if (options.onlyIfUnique !== true) break;
  }
  return options.onlyIfUnique === true ? onePlace(matches) : (matches[0] ?? null);
}

/**
 * The tightest fit, when all fits point to the same place (they share paragraphs: the first excerpt simply
 * appears again just before the quote). Null when the text fits places that have nothing in common.
 */
function onePlace(matches: readonly PassageLink[]): PassageLink | null {
  const tightest = [...matches].sort((a, b) => a.paragraphIds.length - b.paragraphIds.length)[0];
  if (tightest === undefined) return null;
  const ids = new Set(tightest.paragraphIds);
  const samePlace = matches.every((m) => m.paragraphIds.some((id) => ids.has(id)));
  return samePlace ? tightest : null;
}

function isFlat(
  book: readonly ChapterParagraphs[] | readonly FlatParagraph[],
): book is readonly FlatParagraph[] {
  return book.length === 0 || 'text' in (book[0] ?? {});
}
