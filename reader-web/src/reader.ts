import type {
  AppToPage,
  PageHighlight,
  PageToApp,
  ReaderLook,
} from '../../src/features/reader/bridge';
import { anchorText } from '../../src/features/reader/textModel';
import { clearFind, firstFind, markFind } from './find';
import { drawHighlights, type SourceTexts } from './highlights';
import { applyLook } from './look';
import { pageCount, readPosition, scrollToElement, scrollToTarget, topParagraph } from './position';
import { footnoteHtml, markBookmarks, type PageChapter, renderChapter } from './render';
import { watchSelection } from './selection';

/** Position reports while scrolling: at most one every 250 ms. */
const POSITION_EVERY_MS = 250;
/** How long paragraphs opened from "Read in book" stay marked before the mark fades. */
const FLASH_MS = 2500;

/**
 * The reader page's logic: draws what the app sends (`receive`) and tells the app what happens
 * (`post`): ready, loaded, the reading position, footnote taps. main.ts wires it to the web view.
 */
export function createReader(win: Window, post: (message: PageToApp) => void) {
  const doc = win.document;
  const root = doc.getElementById('chapter') as HTMLElement;
  let chapter: PageChapter | null = null;
  let look: ReaderLook | null = null;
  let timer: number | null = null;
  // What is drawn over the text; drawn again when the text is (harakat switched).
  let bookmarks: string[] = [];
  let highlights: PageHighlight[] = [];
  let sources: SourceTexts = new Map();
  let find: string | null = null;

  const decorate = () => {
    markBookmarks(root, bookmarks);
    // Search marks split the text: off while the highlights are drawn, then on again.
    clearFind(root);
    drawHighlights(root, sources, highlights, look?.harakat ?? true);
    markFind(root, find);
  };

  watchSelection(
    win,
    root,
    () =>
      chapter && look
        ? { sources, order: chapter.paragraphs.map((p) => p.id), harakat: look.harakat }
        : null,
    post,
  );

  // The paragraph on top at the last report. When the page changes width (rotation, the tablet's
  // panel) the text reflows before the page hears of it, so it is not measured again then.
  let kept: { paragraphId: string; offset: number } | null = null;

  const report = () => {
    if (!chapter) return;
    const position = readPosition(root, chapter.chapterId);
    kept = position.paragraphId
      ? { paragraphId: position.paragraphId, offset: position.offset }
      : null;
    post(position);
  };

  /** After the browser has laid out the text (and loaded the fonts it needs). */
  const afterLayout = (task: () => void) => {
    const fonts = (doc as Document & { fonts?: FontFaceSet }).fonts;
    if (fonts && fonts.status !== 'loaded') fonts.ready.then(() => win.setTimeout(task, 0));
    else win.setTimeout(task, 0);
  };

  win.addEventListener(
    'scroll',
    () => {
      if (timer !== null) return;
      timer = win.setTimeout(() => {
        timer = null;
        report();
      }, POSITION_EVERY_MS);
    },
    { passive: true },
  );

  win.addEventListener('resize', () => {
    const keep = kept;
    if (!keep) return;
    // A report still waiting would measure the reflowed text: the place is put back first.
    if (timer !== null) {
      win.clearTimeout(timer);
      timer = null;
    }
    scrollToTarget(root, keep);
    afterLayout(() => {
      scrollToTarget(root, keep);
      report();
    });
  });

  /** Marks paragraphs for a moment (CSS fades the mark out when the class goes). */
  const flash = (ids: string[]) => {
    const wanted = new Set(ids);
    const marked = Array.from(root.querySelectorAll<HTMLElement>('[data-pid]')).filter((el) =>
      wanted.has(el.dataset.pid ?? ''),
    );
    for (const el of marked) el.classList.add('flash');
    if (marked.length > 0)
      win.setTimeout(() => {
        for (const el of marked) el.classList.remove('flash');
      }, FLASH_MS);
  };

  root.addEventListener('click', (event) => {
    const target = event.target as Element | null;
    const collapsed = win.getSelection()?.isCollapsed ?? true;
    // A tap on a note mark opens the note; on a highlight, its toolbar (unless text is being selected).
    const noteMark = target?.closest<HTMLElement>('.note-mark');
    if (noteMark?.dataset.hl && collapsed) {
      post({ type: 'tapNote', id: noteMark.dataset.hl });
      return;
    }
    const highlight = target?.closest<HTMLElement>('.hl');
    if (highlight?.dataset.hl && collapsed) {
      const box = highlight.getBoundingClientRect();
      post({
        type: 'tapHighlight',
        id: highlight.dataset.hl,
        rect: { x: box.x, y: box.y, width: box.width, height: box.height },
      });
      return;
    }
    const mark = target?.closest<HTMLElement>('sup.fn');
    if (!mark) return;
    const number = Number(mark.dataset.n);
    post({ type: 'footnote', number, html: footnoteHtml(root, number) ?? '' });
  });

  function receive(message: AppToPage): void {
    switch (message.type) {
      case 'load': {
        chapter = message;
        kept = null;
        look = message.look;
        applyLook(doc.documentElement, message.look);
        renderChapter(root, message, message.look.harakat);
        sources = new Map(message.paragraphs.map((p) => [p.id, anchorText(p.html)]));
        bookmarks = message.bookmarks;
        highlights = message.highlights;
        find = message.find;
        decorate();
        const { target, chapterId, mark } = message;
        flash(mark);
        afterLayout(() => {
          // From search: the first match in the paragraph, else the paragraph.
          const match =
            find && target && 'paragraphId' in target ? firstFind(root, target.paragraphId) : null;
          if (match) scrollToElement(match);
          else if (target) scrollToTarget(root, target);
          // No saved place: the top, not where the last chapter was scrolled to.
          else win.scrollTo(0, 0);
          post({ type: 'loaded', chapterId, pages: pageCount() });
          report();
        });
        break;
      }
      case 'look': {
        // Keep the paragraph at the top of the screen where it is while the text reflows.
        const keep = kept ?? topParagraph(root);
        const harakatChanged = look !== null && look.harakat !== message.look.harakat;
        look = message.look;
        applyLook(doc.documentElement, message.look);
        if (harakatChanged && chapter) {
          renderChapter(root, chapter, message.look.harakat);
          decorate();
        }
        if (keep) {
          scrollToTarget(root, keep);
          afterLayout(() => scrollToTarget(root, keep));
        }
        break;
      }
      case 'scrollTo':
        scrollToTarget(root, message.target);
        break;
      case 'clearSelection':
        win.getSelection()?.removeAllRanges();
        break;
      case 'bookmarks':
        bookmarks = message.paragraphIds;
        markBookmarks(root, bookmarks);
        break;
      case 'highlights':
        highlights = message.highlights;
        drawHighlights(root, sources, highlights, look?.harakat ?? true);
        break;
    }
  }

  post({ type: 'ready' });
  return { receive };
}
