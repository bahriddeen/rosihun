import { findMatches } from '../../src/content/text/match';
import { wrap } from './highlights';
import { paragraphElements } from './render';

/** Removes the search marks, leaving the text as it was. */
export function clearFind(root: HTMLElement): void {
  root
    .querySelectorAll('mark.find')
    .forEach((mark) => mark.replaceWith(...Array.from(mark.childNodes)));
  root.normalize();
}

/**
 * Marks every match of a search in the chapter's paragraphs (`<mark class="find">` around the letters
 * as shown, harakat included), whatever the harakat and letter forms of the query (Typography.dc.html).
 */
export function markFind(root: HTMLElement, query: string | null): void {
  if (!query) return;
  for (const element of paragraphElements(root)) {
    const matches = findMatches(element.textContent ?? '', query, 'arabic');
    // From the end, so wrapping one match does not move the letters of the next.
    for (const { start, end } of matches.reverse())
      wrap(element, start, end, () => {
        const mark = element.ownerDocument.createElement('mark');
        mark.className = 'find';
        return mark;
      });
  }
}

/** The first search mark in a paragraph, to scroll to (null when it has none). */
export function firstFind(root: ParentNode, paragraphId: string): HTMLElement | null {
  const paragraph = paragraphElements(root).find((el) => el.dataset.pid === paragraphId);
  return paragraph?.querySelector<HTMLElement>('mark.find') ?? null;
}
