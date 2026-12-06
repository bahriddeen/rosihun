import type { AppToPage, PageToApp, ReaderLook } from '../../src/features/reader/bridge';
import { applyLook } from './look';
import { pageCount, readPosition, scrollToTarget, topParagraph } from './position';
import { footnoteHtml, markBookmarks, type PageChapter, renderChapter } from './render';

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

  const report = () => {
    if (chapter) post(readPosition(root, chapter.chapterId));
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
    const mark = (event.target as Element | null)?.closest<HTMLElement>('sup.fn');
    if (!mark) return;
    const number = Number(mark.dataset.n);
    post({ type: 'footnote', number, html: footnoteHtml(root, number) ?? '' });
  });

  function receive(message: AppToPage): void {
    switch (message.type) {
      case 'load': {
        chapter = message;
        look = message.look;
        applyLook(doc.documentElement, message.look);
        renderChapter(root, message, message.look.harakat);
        markBookmarks(root, message.bookmarks);
        const { target, chapterId, mark } = message;
        flash(mark);
        afterLayout(() => {
          if (target) scrollToTarget(root, target);
          post({ type: 'loaded', chapterId, pages: pageCount() });
          report();
        });
        break;
      }
      case 'look': {
        // Keep the paragraph at the top of the screen where it is while the text reflows.
        const keep = topParagraph(root);
        const harakatChanged = look !== null && look.harakat !== message.look.harakat;
        look = message.look;
        applyLook(doc.documentElement, message.look);
        if (harakatChanged && chapter) renderChapter(root, chapter, message.look.harakat);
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
        markBookmarks(root, message.paragraphIds);
        break;
      case 'highlights':
        // Drawn from Task 7.
        break;
    }
  }

  post({ type: 'ready' });
  return { receive };
}
