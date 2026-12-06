import { type HighlightRange, segments } from '../../src/features/reader/anchor';
import type { PageHighlight } from '../../src/features/reader/bridge';
import { displayText } from '../../src/features/reader/textModel';
import { paragraphElements } from './render';

/** A paragraph's text as anchors count it (`anchorText`), by paragraph id. */
export type SourceTexts = ReadonlyMap<string, string>;

/** The text node and offset of letter `at` of an element's shown text (the last node at its end). */
function pointAt(element: Element, at: number): { node: Text; offset: number } | null {
  const walker = element.ownerDocument.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let seen = 0;
  let last: Text | null = null;
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    if (at <= seen + node.data.length) return { node, offset: at - seen };
    seen += node.data.length;
    last = node;
  }
  return last ? { node: last, offset: last.data.length } : null;
}

/** Wraps letters `start`–`end` of the element's shown text in copies of `make()` (one per text node). */
export function wrap(element: Element, start: number, end: number, make: () => HTMLElement): void {
  const walker = element.ownerDocument.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const parts: { node: Text; from: number; to: number }[] = [];
  let seen = 0;
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    const from = Math.max(start, seen) - seen;
    const to = Math.min(end, seen + node.data.length) - seen;
    if (from < to) parts.push({ node, from, to });
    seen += node.data.length;
  }
  for (const { node, from, to } of parts) {
    let piece = node;
    if (to < piece.data.length) piece.splitText(to);
    if (from > 0) piece = piece.splitText(from);
    const span = make();
    piece.replaceWith(span);
    span.appendChild(piece);
  }
}

/** Puts `mark` (no text) right after letter `at`, after the highlight piece that ends there. */
function insertAfterLetter(element: Element, at: number, mark: HTMLElement): void {
  const point = pointAt(element, at);
  if (!point) {
    element.appendChild(mark);
    return;
  }
  if (point.offset < point.node.data.length) {
    point.node.splitText(point.offset);
    point.node.after(mark);
    return;
  }
  // At the end of a text node: step out of the highlight pieces it ends.
  let after: Node = point.node;
  while (after.parentElement && after.parentElement !== element && after.nextSibling === null)
    after = after.parentElement;
  after.parentNode?.insertBefore(mark, after.nextSibling);
}

/** Removes every highlight piece and note mark, leaving the text as it was. */
export function clearHighlights(root: HTMLElement): void {
  root.querySelectorAll('.note-mark').forEach((mark) => mark.remove());
  root
    .querySelectorAll('span.hl')
    .forEach((span) => span.replaceWith(...Array.from(span.childNodes)));
  root.normalize();
}

/**
 * Draws the highlights: each paragraph's letters split into pieces that do not overlap, each in the
 * colour of the newest highlight over it (`hl-N` → `var(--hl-N)`, so a theme change only changes
 * CSS variables). A highlight with a note ends with the note mark. Offsets count `anchorText`; with
 * harakat off they are moved to the letters shown.
 */
export function drawHighlights(
  root: HTMLElement,
  sources: SourceTexts,
  highlights: readonly PageHighlight[],
  harakat: boolean,
): void {
  clearHighlights(root);
  const elements = paragraphElements(root);
  const order = new Map(elements.map((el, i) => [el.dataset.pid ?? '', i]));
  const shown = elements.map((el) => displayText(sources.get(el.dataset.pid ?? '') ?? '', harakat));
  const ranges: HighlightRange[][] = elements.map(() => []);
  const colours = new Map(highlights.map((h) => [h.id, h.color]));
  const ends: { highlight: PageHighlight; index: number; at: number }[] = [];

  for (const highlight of highlights) {
    const first = order.get(highlight.anchor.startParagraphId);
    const last = order.get(highlight.anchor.endParagraphId);
    if (first === undefined || last === undefined || last < first) continue;
    for (let i = first; i <= last; i++) {
      const map = shown[i]!.toDisplay;
      const start = i === first ? highlight.anchor.startOffset : 0;
      const end = i === last ? highlight.anchor.endOffset : map.length - 1;
      const range = {
        id: highlight.id,
        start: map[Math.min(start, map.length - 1)] ?? 0,
        end: map[Math.min(end, map.length - 1)] ?? 0,
        createdAt: highlight.createdAt,
      };
      ranges[i]!.push(range);
      if (i === last && highlight.hasNote) ends.push({ highlight, index: i, at: range.end });
    }
  }

  elements.forEach((element, i) => {
    // From the end, so the pieces already made do not move the letters still to wrap.
    for (const piece of segments(shown[i]!.text.length, ranges[i]!).reverse()) {
      wrap(element, piece.start, piece.end, () => {
        const span = element.ownerDocument.createElement('span');
        span.className = `hl hl-${colours.get(piece.top) ?? 0}`;
        span.dataset.hl = piece.top;
        return span;
      });
    }
  });
  for (const { highlight, index, at } of ends) {
    const mark = root.ownerDocument.createElement('span');
    mark.className = 'note-mark';
    mark.dataset.hl = highlight.id;
    mark.setAttribute('role', 'button');
    insertAfterLetter(elements[index]!, at, mark);
  }
}
