import type { PageToApp, ScrollTarget } from '../../src/features/reader/bridge';
import { paragraphElements } from './render';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** An element's top and height in page coordinates. */
function box(element: Element): { top: number; height: number } {
  const rect = element.getBoundingClientRect();
  return { top: rect.top + window.scrollY, height: rect.height };
}

/** The first paragraph that ends below `y` (paragraphs are in order, so a binary search). */
function firstEndingBelow(elements: HTMLElement[], y: number): number {
  let low = 0;
  let high = elements.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    const element = elements[middle];
    if (!element) break;
    const { top, height } = box(element);
    if (top + height > y) high = middle;
    else low = middle + 1;
  }
  return low;
}

/** The paragraph at the top of the screen and how far into it (0–1) the screen starts. */
export function topParagraph(root: ParentNode): { paragraphId: string; offset: number } | null {
  const elements = paragraphElements(root);
  const y = window.scrollY;
  const element = elements[firstEndingBelow(elements, y)];
  if (!element?.dataset.pid) return null;
  const { top, height } = box(element);
  return {
    paragraphId: element.dataset.pid,
    offset: height > 0 ? clamp((y - top) / height, 0, 1) : 0,
  };
}

function maxScroll(): number {
  return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
}

/** Where the reader is: the top paragraph, the share of the chapter read, the screen ("page"). */
export function readPosition(
  root: ParentNode,
  chapterId: string,
): Extract<PageToApp, { type: 'position' }> {
  const elements = paragraphElements(root);
  const y = window.scrollY;
  const height = window.innerHeight;
  const top = topParagraph(root);
  const bottom = y + height;
  let last: string | null = null;
  for (let i = firstEndingBelow(elements, y); i < elements.length; i++) {
    const element = elements[i];
    if (!element || box(element).top >= bottom) break;
    last = element.dataset.pid ?? last;
  }
  const max = maxScroll();
  const pages = Math.max(1, Math.ceil(document.documentElement.scrollHeight / height));
  return {
    type: 'position',
    chapterId,
    paragraphId: top?.paragraphId ?? null,
    offset: top?.offset ?? 0,
    progress: max > 0 ? clamp(y / max, 0, 1) : 1,
    // The last screen is short unless the chapter is a whole number of screens: the end is the last page.
    page: y >= max - 1 ? pages : Math.min(pages, Math.floor(y / height) + 1),
    pages,
    visible: { first: top?.paragraphId ?? null, last },
  };
}

/** The number of screens the chapter takes ("page X / Y" counts screens, PLAN.md §8 Q8). */
export function pageCount(): number {
  return Math.max(1, Math.ceil(document.documentElement.scrollHeight / window.innerHeight));
}

/** Scrolls so that an element is a third of the way down the screen (a highlight, a search match). */
export function scrollToElement(element: Element): void {
  window.scrollTo(0, Math.max(0, box(element).top - window.innerHeight / 3));
}

/** Scrolls to a paragraph (and a share of it), a share of the chapter, or a highlight. */
export function scrollToTarget(root: ParentNode, target: ScrollTarget): void {
  if ('paragraphId' in target) {
    const element = paragraphElements(root).find((el) => el.dataset.pid === target.paragraphId);
    if (!element) return;
    const { top, height } = box(element);
    window.scrollTo(0, top + clamp(target.offset, 0, 1) * height);
  } else if ('progress' in target) {
    window.scrollTo(0, clamp(target.progress, 0, 1) * maxScroll());
  } else {
    const element = root.querySelector(`[data-hl="${CSS.escape(target.highlightId)}"]`);
    if (element) scrollToElement(element);
  }
}
