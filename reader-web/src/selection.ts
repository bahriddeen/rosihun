import { makeAnchor } from '../../src/features/reader/anchor';
import type { PageToApp } from '../../src/features/reader/bridge';
import { displayText } from '../../src/features/reader/textModel';
import type { SourceTexts } from './highlights';

/** Selections are reported once the finger rests (handles move many times a second). */
export const SELECTION_WAIT_MS = 120;

type Chapter = { sources: SourceTexts; order: readonly string[]; harakat: boolean };

/** Letters of the paragraph's shown text before a point in it. */
function shownOffset(paragraph: Element, node: Node, offset: number): number {
  const range = paragraph.ownerDocument.createRange();
  range.setStart(paragraph, 0);
  range.setEnd(node, offset);
  return range.toString().length;
}

const paragraphOf = (root: Element, node: Node): HTMLElement | null => {
  const element = node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;
  const paragraph = element?.closest<HTMLElement>('[data-pid]') ?? null;
  return paragraph && root.contains(paragraph) ? paragraph : null;
};

/**
 * Reports every selection in the chapter to the app: its text, where it is on screen (for the
 * toolbar) and its anchor (null outside the book text, e.g. in the footnotes). An empty selection
 * is reported too, so the app hides the toolbar.
 */
export function watchSelection(
  win: Window,
  root: HTMLElement,
  chapter: () => Chapter | null,
  post: (message: PageToApp) => void,
): void {
  let timer: number | null = null;
  const report = () => {
    timer = null;
    const selection = win.getSelection();
    const text = selection?.toString() ?? '';
    const range = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
    if (!text || !range || !root.contains(range.commonAncestorContainer)) {
      post({ type: 'selection', anchor: null, text: '', rect: null });
      return;
    }
    const box =
      typeof range.getBoundingClientRect === 'function' ? range.getBoundingClientRect() : null;
    const rect = box ? { x: box.x, y: box.y, width: box.width, height: box.height } : null;
    const current = chapter();
    const start = paragraphOf(root, range.startContainer);
    const end = paragraphOf(root, range.endContainer);
    let anchor = null;
    if (current && start && end) {
      const point = (paragraph: HTMLElement, node: Node, offset: number) => {
        const id = paragraph.dataset.pid ?? '';
        const shown = displayText(current.sources.get(id) ?? '', current.harakat);
        const at = shownOffset(paragraph, node, offset);
        return {
          paragraphId: id,
          offset: shown.toSource[Math.min(at, shown.toSource.length - 1)] ?? 0,
        };
      };
      const texts = current.order.map((id) => ({ id, text: current.sources.get(id) ?? '' }));
      anchor = makeAnchor(
        texts,
        point(start, range.startContainer, range.startOffset),
        point(end, range.endContainer, range.endOffset),
      );
    }
    post({ type: 'selection', anchor, text, rect });
  };
  win.document.addEventListener('selectionchange', () => {
    if (timer !== null) win.clearTimeout(timer);
    timer = win.setTimeout(report, SELECTION_WAIT_MS);
  });
}
