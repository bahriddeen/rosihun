import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { AppToPage, PageToApp } from '@/features/reader/bridge';

import { createReader } from '../src/reader';
import type { PageChapter } from '../src/render';
import { LOOK } from '../testLook';

const CSS = readFileSync(join(__dirname, '../reader.css'), 'utf8');

const paragraphs = ['p1', 'p2', 'p3', 'p4'].map((id) => ({
  id,
  kind: 'p',
  html: `<p id="${id}">نَصٌّ ${id}<sup class="footnote-ref"><a href="#fn1" id="fnref1">[1]</a></sup></p>`,
}));
const chapter: PageChapter = {
  chapterId: 'c1',
  kicker: '1-dars',
  footnotesTitle: 'Haşiyalar',
  paragraphs,
  notesHtml:
    '<section class="footnotes"><ol class="footnotes-list"><li id="fn1" class="footnote-item"><p>حَاشِيَةٌ أُولَى <a href="#fnref1" class="footnote-backref">↩︎</a></p></li></ol></section>',
};
const load = (extra: Partial<Extract<AppToPage, { type: 'load' }>> = {}): AppToPage => ({
  type: 'load',
  ...chapter,
  look: LOOK,
  highlights: [],
  bookmarks: [],
  target: null,
  mark: [],
  find: null,
  ...extra,
});

/**
 * A fake layout: each paragraph's top and height in page coordinates, and the scroll position. Text
 * at 28 px (the "bigger" look) takes more room, as it would in a browser.
 */
const NORMAL = { tops: [0, 400, 1000, 1200], heights: [300, 500, 200, 600] };
const BIGGER = { tops: [0, 600, 1500, 1800], heights: [450, 750, 300, 900] };
const layout = { scrollY: 0 };
const current = () =>
  document.documentElement.style.getPropertyValue('--size') === '28px' ? BIGGER : NORMAL;

function stubLayout() {
  Object.defineProperty(window, 'scrollY', { configurable: true, get: () => layout.scrollY });
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });
  Object.defineProperty(document.documentElement, 'scrollHeight', {
    configurable: true,
    get: () => 2400,
  });
  window.scrollTo = jest.fn((x: number | ScrollToOptions, y?: number) => {
    layout.scrollY = typeof x === 'number' ? (y ?? 0) : (x.top ?? 0);
  }) as typeof window.scrollTo;
  for (const el of Array.from(document.querySelectorAll<HTMLElement>('[data-pid]'))) {
    const i = paragraphs.findIndex((p) => p.id === el.dataset.pid);
    el.getBoundingClientRect = () =>
      ({
        top: (current().tops[i] ?? 0) - layout.scrollY,
        height: current().heights[i] ?? 0,
      }) as DOMRect;
  }
}

let posted: PageToApp[];
function open() {
  document.head.innerHTML = `<style>${CSS}</style>`;
  document.body.innerHTML = '<main id="chapter"></main>';
  // Each reader gets its own list: readers from earlier tests still listen to the shared window.
  const sink: PageToApp[] = [];
  posted = sink;
  return createReader(window, (message) => sink.push(message));
}

beforeEach(() => {
  jest.useFakeTimers();
  layout.scrollY = 0;
});
afterEach(() => jest.useRealTimers());

describe('the reader page', () => {
  test('says it is ready, and reports the chapter once loaded', () => {
    const reader = open();
    expect(posted).toContainEqual({ type: 'ready' });
    reader.receive(load());
    stubLayout();
    jest.runOnlyPendingTimers();
    expect(posted).toContainEqual({ type: 'loaded', chapterId: 'c1', pages: 3 });
  });

  test('tapping footnote mark 1 posts its number and text', () => {
    const reader = open();
    reader.receive(load());
    document.querySelector<HTMLElement>('sup.fn')?.click();
    const footnote = posted.find((m) => m.type === 'footnote');
    expect(footnote).toMatchObject({ type: 'footnote', number: 1 });
    expect(footnote?.type === 'footnote' && footnote.html).toContain('حَاشِيَةٌ أُولَى');
    expect(footnote?.type === 'footnote' && footnote.html).not.toContain('↩');
  });

  test('a target paragraph and offset scrolls to its top plus that share of its height', () => {
    const reader = open();
    reader.receive(load());
    stubLayout();
    reader.receive({ type: 'scrollTo', target: { paragraphId: 'p3', offset: 0.5 } });
    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 1100);
  });

  test('from search, the chapter opens at the first match in the paragraph', () => {
    const reader = open();
    reader.receive(load({ target: { paragraphId: 'p3', offset: 0 }, find: 'نص' }));
    stubLayout();
    const match = document.querySelector<HTMLElement>('[data-pid="p3"] mark.find')!;
    match.getBoundingClientRect = () => ({ top: 1150 - layout.scrollY, height: 30 }) as DOMRect;
    jest.runOnlyPendingTimers();
    // A third of the screen (800 / 3) above the match.
    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 1150 - 800 / 3);
  });

  test('a chapter without a saved place opens at the top, wherever the last one was', () => {
    const reader = open();
    reader.receive(load());
    stubLayout();
    jest.runOnlyPendingTimers();
    layout.scrollY = 1600; // the end of the first chapter
    posted.length = 0;
    reader.receive(load({ chapterId: 'c2' }));
    stubLayout();
    jest.runOnlyPendingTimers();
    expect(layout.scrollY).toBe(0);
    const position = posted.find((m) => m.type === 'position');
    expect(position).toMatchObject({ chapterId: 'c2', page: 1, progress: 0 });
  });

  test('at the very end of a chapter the page line says the last page', () => {
    const reader = open();
    reader.receive(load());
    stubLayout();
    // 2500 px is not a whole number of 800 px screens: 4 pages, the last one short.
    Object.defineProperty(document.documentElement, 'scrollHeight', {
      configurable: true,
      get: () => 2500,
    });
    jest.runOnlyPendingTimers();
    posted.length = 0;
    layout.scrollY = 1700;
    window.dispatchEvent(new Event('scroll'));
    jest.advanceTimersByTime(250);
    expect(posted.filter((m) => m.type === 'position').at(-1)).toMatchObject({
      page: 4,
      pages: 4,
    });
  });

  test('a target share of the chapter scrolls there', () => {
    const reader = open();
    reader.receive(load());
    stubLayout();
    reader.receive({ type: 'scrollTo', target: { progress: 0.5 } });
    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 800);
  });

  test('scrolling reports the position, at most every 250 ms', () => {
    const reader = open();
    reader.receive(load());
    stubLayout();
    jest.runOnlyPendingTimers(); // the report after loading
    posted.length = 0;
    layout.scrollY = 1050;
    window.dispatchEvent(new Event('scroll'));
    window.dispatchEvent(new Event('scroll'));
    jest.advanceTimersByTime(250);
    const positions = posted.filter((m) => m.type === 'position');
    expect(positions).toEqual([
      {
        type: 'position',
        chapterId: 'c1',
        paragraphId: 'p3',
        offset: 0.25,
        progress: 0.65625,
        page: 2,
        pages: 3,
        visible: { first: 'p3', last: 'p4' },
      },
    ]);
  });

  test('a look change keeps the top paragraph in place', () => {
    const reader = open();
    reader.receive(load());
    stubLayout();
    layout.scrollY = 1050; // p3 (1000–1200) is on top, a quarter in
    // Bigger text: p3 now starts at 1500 and is 300 tall, so a quarter in is 1575.
    reader.receive({ type: 'look', look: { ...LOOK, fontSize: 28 } });
    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 1575);
  });

  /** Scrolls to `y` and lets the page report it, as a reader scrolling would. */
  function scrollAndReport(y: number) {
    layout.scrollY = y;
    window.dispatchEvent(new Event('scroll'));
    jest.advanceTimersByTime(250);
  }

  test('a width change (rotation, side panel) keeps the top paragraph in place and reports it', () => {
    const reader = open();
    reader.receive(load());
    stubLayout();
    jest.runOnlyPendingTimers();
    scrollAndReport(1050); // p3 (1000–1200) on top, a quarter in
    posted.length = 0;
    // The page got narrower: the text reflows (p3 now 1500–1800) while the scroll offset stays.
    document.documentElement.style.setProperty('--size', '28px');
    window.dispatchEvent(new Event('resize'));
    jest.runOnlyPendingTimers();
    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 1575);
    expect(posted.filter((m) => m.type === 'position').at(-1)).toMatchObject({
      paragraphId: 'p3',
      offset: 0.25,
    });
  });

  test('a look change that arrives after the text reflowed still keeps the last reported paragraph', () => {
    const reader = open();
    reader.receive(load());
    stubLayout();
    jest.runOnlyPendingTimers();
    scrollAndReport(1050);
    // A tablet rotated: the page reflowed before the new margins arrive.
    document.documentElement.style.setProperty('--size', '28px');
    reader.receive({ type: 'look', look: { ...LOOK, fontSize: 28 } });
    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 1575);
  });

  test('bookmarks come with the chapter and are updated by a bookmarks message', () => {
    const reader = open();
    const marked = () =>
      Array.from(document.querySelectorAll<HTMLElement>('.bookmarked')).map((el) => el.dataset.pid);
    reader.receive(load({ bookmarks: ['p2'] }));
    expect(marked()).toEqual(['p2']);
    reader.receive({ type: 'bookmarks', paragraphIds: ['p1', 'p3'] });
    expect(marked()).toEqual(['p1', 'p3']);
  });

  test('marked paragraphs ("Read in book") are flashed once, then the mark fades', () => {
    const reader = open();
    reader.receive(load({ mark: ['p2', 'p3'] }));
    stubLayout();
    jest.advanceTimersByTime(0);
    const flashed = () =>
      Array.from(document.querySelectorAll<HTMLElement>('.flash')).map((el) => el.dataset.pid);
    expect(flashed()).toEqual(['p2', 'p3']);
    jest.advanceTimersByTime(2500);
    expect(flashed()).toEqual([]);
  });
});
