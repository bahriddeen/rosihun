// Shared by the app and the reader page (reader-web/ bundles it): keep it free of app imports.
import { matchesIn, type Normalized, normalizeForSearch } from '../../content/text/match';
import type { Anchor } from './bridge';

export type { Anchor };

/** A paragraph's text as anchors count it (`anchorText`). */
export type AnchorParagraph = { id: string; text: string };
export type TextPoint = { paragraphId: string; offset: number };

/** Letters of context kept on each side of a quote. */
const CONTEXT = 32;

type ChapterText = { text: string; starts: number[]; normalized?: Normalized };
// Finding a chapter's highlights again passes the same paragraphs for each: built once per chapter.
const built = new WeakMap<readonly AnchorParagraph[], ChapterText>();

/** The chapter as one text (paragraphs joined by "\n") and where each paragraph starts in it. */
function chapterText(paragraphs: readonly AnchorParagraph[]): ChapterText {
  const known = built.get(paragraphs);
  if (known) return known;
  const starts: number[] = [];
  let at = 0;
  for (const paragraph of paragraphs) {
    starts.push(at);
    at += paragraph.text.length + 1;
  }
  const chapter = { text: paragraphs.map((p) => p.text).join('\n'), starts };
  built.set(paragraphs, chapter);
  return chapter;
}

/** The chapter text without harakat and extra spaces, cleaned up once per chapter. */
function normalizedText(chapter: ChapterText): Normalized {
  chapter.normalized ??= normalizeForSearch(chapter.text, 'arabic');
  return chapter.normalized;
}

function globalOffset(
  paragraphs: readonly AnchorParagraph[],
  starts: number[],
  point: TextPoint,
): number | null {
  const index = paragraphs.findIndex((p) => p.id === point.paragraphId);
  if (index < 0) return null;
  return (starts[index] ?? 0) + Math.min(point.offset, paragraphs[index]?.text.length ?? 0);
}

/**
 * A position in the chapter text back in a paragraph. A start on a line break moves to the start of
 * the next paragraph; an end on one stays at the end of its paragraph.
 */
function localPoint(
  paragraphs: readonly AnchorParagraph[],
  starts: number[],
  at: number,
  side: 'start' | 'end',
): TextPoint {
  for (let i = paragraphs.length - 1; i >= 0; i--) {
    const start = starts[i] ?? 0;
    const paragraph = paragraphs[i]!;
    if (at > start || (at === start && (side === 'start' || i === 0))) {
      const offset = at - start;
      if (side === 'start' && offset >= paragraph.text.length && i + 1 < paragraphs.length)
        return { paragraphId: paragraphs[i + 1]!.id, offset: 0 };
      return { paragraphId: paragraph.id, offset: Math.min(offset, paragraph.text.length) };
    }
  }
  return { paragraphId: paragraphs[0]?.id ?? '', offset: 0 };
}

function anchorAt(paragraphs: readonly AnchorParagraph[], start: number, end: number): Anchor {
  const { text, starts } = chapterText(paragraphs);
  const from = localPoint(paragraphs, starts, start, 'start');
  const to = localPoint(paragraphs, starts, end, 'end');
  // The quote runs between the points as stored: a line break they stepped over is left out, so the
  // anchor is found in place next time (otherwise it "moves" and is saved again on every read).
  start = globalOffset(paragraphs, starts, from) ?? start;
  end = Math.max(start, globalOffset(paragraphs, starts, to) ?? end);
  return {
    startParagraphId: from.paragraphId,
    startOffset: from.offset,
    endParagraphId: to.paragraphId,
    endOffset: to.offset,
    quote: text.slice(start, end),
    prefix: text.slice(Math.max(0, start - CONTEXT), start),
    suffix: text.slice(end, end + CONTEXT),
  };
}

/** The anchor of a selection from `start` to `end` (offsets in each paragraph's `anchorText`). */
export function makeAnchor(
  paragraphs: readonly AnchorParagraph[],
  start: TextPoint,
  end: TextPoint,
): Anchor {
  const { starts } = chapterText(paragraphs);
  const from = globalOffset(paragraphs, starts, start) ?? 0;
  const to = globalOffset(paragraphs, starts, end) ?? from;
  return anchorAt(paragraphs, Math.min(from, to), Math.max(from, to));
}

/** How many letters agree, `a` and `b` compared from their ends (prefix) or starts (suffix). */
function agreement(a: string, b: string, fromEnd: boolean): number {
  let n = 0;
  const length = Math.min(a.length, b.length);
  while (n < length) {
    const x = fromEnd ? a.charAt(a.length - 1 - n) : a.charAt(n);
    const y = fromEnd ? b.charAt(b.length - 1 - n) : b.charAt(n);
    if (x !== y) break;
    n++;
  }
  return n;
}

type Candidate = { start: number; end: number };

/** The candidate whose surroundings agree most with the anchor's prefix and suffix. */
function best(
  candidates: Candidate[],
  context: (c: Candidate) => { before: string; after: string },
  prefix: string,
  suffix: string,
): Candidate | null {
  let winner: Candidate | null = null;
  let score = -1;
  for (const candidate of candidates) {
    const { before, after } = context(candidate);
    const s = agreement(before, prefix, true) + agreement(after, suffix, false);
    if (s > score) {
      winner = candidate;
      score = s;
    }
  }
  return winner;
}

export type Resolved = { status: 'exact' | 'moved'; anchor: Anchor } | { status: 'orphaned' };

/**
 * Finds a highlight again in the chapter's current text: in place; else the quote elsewhere (the
 * occurrence with the most matching context); else the same ignoring harakat and spacing; else lost.
 */
export function resolveAnchor(anchor: Anchor, paragraphs: readonly AnchorParagraph[]): Resolved {
  const chapter = chapterText(paragraphs);
  const { text, starts } = chapter;
  const { quote, prefix, suffix } = anchor;
  if (!quote) return { status: 'orphaned' };

  const start = globalOffset(paragraphs, starts, {
    paragraphId: anchor.startParagraphId,
    offset: anchor.startOffset,
  });
  const end = globalOffset(paragraphs, starts, {
    paragraphId: anchor.endParagraphId,
    offset: anchor.endOffset,
  });
  if (start !== null && end !== null && text.slice(start, end) === quote)
    return { status: 'exact', anchor };

  const exact: Candidate[] = [];
  for (let at = text.indexOf(quote); at >= 0; at = text.indexOf(quote, at + 1))
    exact.push({ start: at, end: at + quote.length });
  const raw = best(
    exact,
    (c) => ({
      before: text.slice(Math.max(0, c.start - CONTEXT), c.start),
      after: text.slice(c.end, c.end + CONTEXT),
    }),
    prefix,
    suffix,
  );
  if (raw) return { status: 'moved', anchor: anchorAt(paragraphs, raw.start, raw.end) };

  // Harakat or spacing changed: compare the normalized texts.
  const loose = matchesIn(text, normalizedText(chapter), quote, 'arabic');
  const before = normalizeForSearch(prefix, 'arabic').text;
  const after = normalizeForSearch(suffix, 'arabic').text;
  const found = best(
    loose,
    (c) => ({
      before: normalizeForSearch(text.slice(Math.max(0, c.start - 2 * CONTEXT), c.start), 'arabic')
        .text,
      after: normalizeForSearch(text.slice(c.end, c.end + 2 * CONTEXT), 'arabic').text,
    }),
    before,
    after,
  );
  if (found) return { status: 'moved', anchor: anchorAt(paragraphs, found.start, found.end) };
  return { status: 'orphaned' };
}

export type HighlightRange = { id: string; start: number; end: number; createdAt: number };
export type Segment = { start: number; end: number; top: string };

/**
 * Highlights in a text of `length` letters as pieces that do not overlap, each showing the newest
 * highlight that covers it (highlights may overlap; a tap opens the one on top).
 */
export function segments(length: number, ranges: readonly HighlightRange[]): Segment[] {
  const clipped = ranges
    .map((r) => ({ ...r, start: Math.max(0, r.start), end: Math.min(length, r.end) }))
    .filter((r) => r.end > r.start);
  const points = [...new Set(clipped.flatMap((r) => [r.start, r.end]))].sort((a, b) => a - b);
  const pieces: Segment[] = [];
  for (let i = 0; i + 1 < points.length; i++) {
    const start = points[i]!;
    const end = points[i + 1]!;
    let top: HighlightRange | null = null;
    for (const r of clipped)
      if (r.start <= start && r.end >= end && (!top || r.createdAt >= top.createdAt)) top = r;
    if (!top) continue;
    const last = pieces.at(-1);
    if (last && last.end === start && last.top === top.id) last.end = end;
    else pieces.push({ start, end, top: top.id });
  }
  return pieces;
}
