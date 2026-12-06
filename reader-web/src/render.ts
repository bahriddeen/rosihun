import type { AppToPage } from '../../src/features/reader/bridge';
import { displayText } from '../../src/features/reader/textModel';

export type PageChapter = Pick<
  Extract<AppToPage, { type: 'load' }>,
  'chapterId' | 'kicker' | 'footnotesTitle' | 'paragraphs' | 'notesHtml'
>;

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function parse(html: string): DocumentFragment {
  const template = document.createElement('template');
  template.innerHTML = html;
  return template.content;
}

/** Footnote marks become empty `<sup class="fn" data-n>`: CSS draws "[n]", so they are not text. */
function replaceFootnoteMarks(element: Element): void {
  for (const sup of Array.from(element.querySelectorAll('sup.footnote-ref'))) {
    const n = /\[(\d+)\]/.exec(sup.textContent ?? '')?.[1];
    const mark = document.createElement('sup');
    mark.className = 'fn';
    mark.setAttribute('data-n', n ?? '');
    mark.setAttribute('role', 'button');
    sup.replaceWith(mark);
  }
}

/** Harakat off: every text node shows `displayText(…, false)`. */
function hideHarakat(element: Element): void {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node as Text;
    text.data = displayText(text.data, false).text;
  }
}

/** Draws the chapter into `root`: the lesson line, one element per paragraph, then the footnotes. */
export function renderChapter(root: HTMLElement, chapter: PageChapter, harakat: boolean): void {
  root.textContent = '';
  if (chapter.kicker) {
    const kicker = document.createElement('div');
    kicker.className = 'kicker';
    kicker.dir = 'auto';
    kicker.textContent = chapter.kicker;
    root.appendChild(kicker);
  }
  for (const paragraph of chapter.paragraphs) {
    const element =
      parse(paragraph.html).firstElementChild ?? document.createElement(paragraph.kind || 'p');
    element.setAttribute('data-pid', paragraph.id);
    replaceFootnoteMarks(element);
    if (!harakat) hideHarakat(element);
    root.appendChild(element);
  }
  if (chapter.notesHtml) {
    const notes = parse(chapter.notesHtml);
    notes.querySelectorAll('a.footnote-backref, hr').forEach((node) => node.remove());
    const section = notes.querySelector('section.footnotes');
    if (section) {
      section.insertAdjacentHTML(
        'afterbegin',
        `<div class="notes-title" dir="auto">${escapeHtml(chapter.footnotesTitle)}</div>`,
      );
      if (!harakat) hideHarakat(section);
      root.appendChild(section);
    }
  }
}

/** The paragraph elements, in reading order. */
export function paragraphElements(root: ParentNode): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>('[data-pid]'));
}

/** The HTML of footnote `n` (without its back link), or null. */
export function footnoteHtml(root: ParentNode, n: number): string | null {
  const item = root.querySelector(`.footnotes li:nth-of-type(${n})`);
  return item ? item.innerHTML.trim() : null;
}

/** Bookmarked paragraphs get the `bookmarked` class (CSS draws a small ribbon in the margin). */
export function markBookmarks(root: ParentNode, paragraphIds: readonly string[]): void {
  const ids = new Set(paragraphIds);
  for (const element of paragraphElements(root))
    element.classList.toggle('bookmarked', ids.has(element.dataset.pid ?? ''));
}
