import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { makeAnchor } from '@/features/reader/anchor';
import type { AppToPage, PageHighlight, PageToApp } from '@/features/reader/bridge';
import { anchorText, displayText } from '@/features/reader/textModel';
import { READER_THEMES } from '@/theme/reader';

import { createReader } from '../src/reader';
import { LOOK } from '../testLook';

const CSS = readFileSync(join(__dirname, '../reader.css'), 'utf8');

const paragraphs = [
  { id: 'p1', kind: 'h1', html: '<h1 id="p1">كِتَابُ الطَّهَارَةِ</h1>' },
  {
    id: 'p2',
    kind: 'p',
    html: '<p id="p2"><strong>(فَفَرْضُ الطَّهَارَةِ)</strong> غَسْلُ الْأَعْضَاءِ<sup class="footnote-ref"><a href="#fn1" id="fnref1">[1]</a></sup> الثَّلَاثَةِ</p>',
  },
  { id: 'p3', kind: 'p', html: '<p id="p3">وَمَسْحُ الرَّأْسِ مِقْدَارُ النَّاصِيَةِ</p>' },
];
const texts = paragraphs.map((p) => ({ id: p.id, text: anchorText(p.html) }));
const NOTES =
  '<section class="footnotes"><ol class="footnotes-list"><li id="fn1" class="footnote-item"><p>حَاشِيَةٌ</p></li></ol></section>';

const load = (extra: Partial<Extract<AppToPage, { type: 'load' }>> = {}): AppToPage => ({
  type: 'load',
  chapterId: 'c1',
  kicker: '',
  footnotesTitle: 'Haşiyalar',
  paragraphs,
  notesHtml: NOTES,
  look: LOOK,
  highlights: [],
  bookmarks: [],
  target: null,
  mark: [],
  find: null,
  ...extra,
});

/** A highlight over `word` in paragraph `id` (offsets in its anchorText). */
function highlight(id: string, word: string, over: Partial<PageHighlight> = {}): PageHighlight {
  const text = texts.find((p) => p.id === id)!.text;
  const start = text.indexOf(word);
  if (start < 0) throw new Error(`no ${word} in ${id}`);
  return {
    id: `h-${word}`,
    color: 1,
    anchor: makeAnchor(
      texts,
      { paragraphId: id, offset: start },
      { paragraphId: id, offset: start + word.length },
    ),
    createdAt: 1,
    hasNote: false,
    ...over,
  };
}

let posted: PageToApp[];
function open() {
  document.head.innerHTML = `<style>${CSS}</style>`;
  document.body.innerHTML = '<main id="chapter"></main>';
  const sink: PageToApp[] = [];
  posted = sink;
  return createReader(window, (message) => sink.push(message));
}
const root = () => document.getElementById('chapter')!;
const paragraph = (id: string) => root().querySelector<HTMLElement>(`[data-pid="${id}"]`)!;
const marks = () =>
  Array.from(root().querySelectorAll<HTMLElement>('.hl')).map((el) => [
    el.dataset.hl,
    el.textContent,
  ]);

/** The text node and offset of letter `at` in an element's text as shown. */
function pointAt(element: Element, at: number): { node: Text; offset: number } {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let seen = 0;
  let last: Text | null = null;
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    if (at <= seen + node.data.length) return { node, offset: at - seen };
    seen += node.data.length;
    last = node;
  }
  return { node: last!, offset: last!.data.length };
}

/** Selects from letter `from` to `to` of a paragraph's text as shown, as a finger would. */
function select(id: string, from: number, to: number) {
  const points = [pointAt(paragraph(id), from), pointAt(paragraph(id), to)];
  const range = document.createRange();
  range.setStart(points[0]!.node, points[0]!.offset);
  range.setEnd(points[1]!.node, points[1]!.offset);
  range.getBoundingClientRect = () => ({ x: 10, y: 200, width: 80, height: 30 }) as DOMRect;
  const selection = window.getSelection()!;
  selection.removeAllRanges();
  selection.addRange(range);
  document.dispatchEvent(new Event('selectionchange'));
  jest.advanceTimersByTime(200);
  return posted.filter((m) => m.type === 'selection').at(-1);
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  window.getSelection()?.removeAllRanges();
  jest.useRealTimers();
});

describe('selecting text', () => {
  test('gives an anchor whose quote is the selected text, and where it is', () => {
    const reader = open();
    reader.receive(load());
    const shown = paragraph('p3').textContent!;
    const message = select('p3', shown.indexOf('مِقْدَارُ'), shown.indexOf('مِقْدَارُ') + 'مِقْدَارُ'.length);
    expect(message).toMatchObject({
      type: 'selection',
      text: 'مِقْدَارُ',
      rect: { x: 10, y: 200, width: 80, height: 30 },
      anchor: { startParagraphId: 'p3', endParagraphId: 'p3', quote: 'مِقْدَارُ' },
    });
  });

  test('a selection of only the break between two paragraphs has no anchor (nothing to highlight)', () => {
    const reader = open();
    reader.receive(load());
    const end = pointAt(paragraph('p1'), paragraph('p1').textContent!.length);
    const start = pointAt(paragraph('p2'), 0);
    const range = document.createRange();
    range.setStart(end.node, end.offset);
    range.setEnd(start.node, start.offset);
    range.getBoundingClientRect = () => ({ x: 10, y: 200, width: 80, height: 30 }) as DOMRect;
    window.getSelection()!.removeAllRanges();
    window.getSelection()!.addRange(range);
    document.dispatchEvent(new Event('selectionchange'));
    jest.advanceTimersByTime(200);
    const message = posted.filter((m) => m.type === 'selection').at(-1);
    expect(message?.type === 'selection' && message.anchor).toBeNull();
  });

  test('with harakat off the anchor still counts letters of the full text', () => {
    const reader = open();
    reader.receive(load({ look: { ...LOOK, harakat: false } }));
    const shown = paragraph('p3').textContent!;
    const word = displayText('مِقْدَارُ', false).text;
    const message = select('p3', shown.indexOf(word), shown.indexOf(word) + word.length);
    expect(message?.type === 'selection' && message.anchor?.quote).toBe('مِقْدَارُ');
  });

  test('a selection in the footnotes has text but no anchor; an empty one says so', () => {
    const reader = open();
    reader.receive(load());
    const note = root().querySelector('.footnotes p')!.firstChild as Text;
    const range = document.createRange();
    range.setStart(note, 0);
    range.setEnd(note, 4);
    window.getSelection()!.addRange(range);
    document.dispatchEvent(new Event('selectionchange'));
    jest.advanceTimersByTime(200);
    expect(posted.at(-1)).toMatchObject({
      type: 'selection',
      anchor: null,
      text: 'حَاشِ'.slice(0, 4),
    });
    window.getSelection()!.removeAllRanges();
    document.dispatchEvent(new Event('selectionchange'));
    jest.advanceTimersByTime(200);
    expect(posted.at(-1)).toEqual({ type: 'selection', anchor: null, text: '', rect: null });
  });
});

describe('drawing highlights', () => {
  test('a highlight marks exactly its letters, in its colour', () => {
    const reader = open();
    reader.receive(load({ highlights: [highlight('p2', 'غَسْلُ الْأَعْضَاءِ', { color: 2 })] }));
    expect(marks()).toEqual([['h-غَسْلُ الْأَعْضَاءِ', 'غَسْلُ الْأَعْضَاءِ']]);
    expect(root().querySelector('.hl')!.classList.contains('hl-2')).toBe(true);
  });

  test('harakat off keeps a highlight on the same letters', () => {
    const reader = open();
    reader.receive(
      load({ look: { ...LOOK, harakat: false }, highlights: [highlight('p3', 'الرَّأْسِ')] }),
    );
    expect(marks()).toEqual([['h-الرَّأْسِ', displayText('الرَّأْسِ', false).text]]);
  });

  test('switching harakat keeps highlights and bookmarks', () => {
    const reader = open();
    reader.receive(load({ highlights: [highlight('p3', 'الرَّأْسِ')], bookmarks: ['p2'] }));
    reader.receive({ type: 'look', look: { ...LOOK, harakat: false } });
    expect(marks()).toEqual([['h-الرَّأْسِ', displayText('الرَّأْسِ', false).text]]);
    expect(paragraph('p2').classList.contains('bookmarked')).toBe(true);
  });

  test('a highlight over two paragraphs marks the end of one and the start of the next', () => {
    const reader = open();
    const t2 = texts[1]!.text;
    const h: PageHighlight = {
      id: 'across',
      color: 0,
      anchor: makeAnchor(
        texts,
        { paragraphId: 'p2', offset: t2.length - 9 },
        { paragraphId: 'p3', offset: 8 },
      ),
      createdAt: 1,
      hasNote: false,
    };
    reader.receive(load({ highlights: [h] }));
    expect(marks().map(([, text]) => text)).toEqual([t2.slice(-9), texts[2]!.text.slice(0, 8)]);
  });

  test('200 highlights draw without changing the text', () => {
    const reader = open();
    reader.receive(load());
    const before = root().textContent;
    const many: PageHighlight[] = Array.from({ length: 200 }, (_, i) => {
      const text = texts[2]!.text;
      const start = i % (text.length - 4);
      return {
        id: `h${i}`,
        color: (i % 4) as 0 | 1 | 2 | 3,
        anchor: makeAnchor(
          texts,
          { paragraphId: 'p3', offset: start },
          { paragraphId: 'p3', offset: start + 4 },
        ),
        createdAt: i,
        hasNote: i % 10 === 0,
      };
    });
    reader.receive({ type: 'highlights', highlights: many });
    expect(root().textContent).toBe(before);
    reader.receive({ type: 'highlights', highlights: [] });
    expect(root().querySelectorAll('.hl, .note-mark')).toHaveLength(0);
    expect(root().textContent).toBe(before);
  });

  test('a theme change only changes the CSS colours', () => {
    const reader = open();
    reader.receive(load({ highlights: [highlight('p3', 'الرَّأْسِ')] }));
    const mark = root().querySelector('.hl');
    reader.receive({ type: 'look', look: { ...LOOK, theme: 'dark', colors: READER_THEMES.dark } });
    expect(root().querySelector('.hl')).toBe(mark);
    expect(document.documentElement.style.getPropertyValue('--hl-1')).toBe(
      READER_THEMES.dark.highlights[1],
    );
  });

  test('a highlight with a note ends with the note mark, which adds no text', () => {
    const reader = open();
    reader.receive(load());
    const before = root().textContent;
    reader.receive({
      type: 'highlights',
      highlights: [highlight('p3', 'الرَّأْسِ', { hasNote: true })],
    });
    const noteMark = root().querySelector<HTMLElement>('.note-mark');
    expect(noteMark?.dataset.hl).toBe('h-الرَّأْسِ');
    expect(noteMark?.previousElementSibling?.classList.contains('hl')).toBe(true);
    expect(root().textContent).toBe(before);
  });

  test('a tap on a highlight posts the newest one there', () => {
    const reader = open();
    reader.receive(
      load({
        highlights: [
          highlight('p3', 'مَسْحُ الرَّأْسِ', { id: 'old', createdAt: 1 }),
          highlight('p3', 'الرَّأْسِ', { id: 'new', createdAt: 2 }),
        ],
      }),
    );
    const top = root().querySelector<HTMLElement>('.hl[data-hl="new"]')!;
    top.getBoundingClientRect = () => ({ x: 5, y: 300, width: 60, height: 28 }) as DOMRect;
    top.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(posted.at(-1)).toEqual({
      type: 'tapHighlight',
      id: 'new',
      rect: { x: 5, y: 300, width: 60, height: 28 },
    });
  });

  test('a tap on a note mark opens the note itself', () => {
    const reader = open();
    reader.receive(load({ highlights: [highlight('p3', 'الرَّأْسِ', { id: 'n', hasNote: true })] }));
    const noteMark = root().querySelector<HTMLElement>('.note-mark')!;
    noteMark.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(posted.at(-1)).toEqual({ type: 'tapNote', id: 'n' });
  });
});

describe('find (from search)', () => {
  const found = () =>
    Array.from(root().querySelectorAll<HTMLElement>('mark.find')).map((el) => el.textContent);

  test('marks every match in the chapter around the original letters, harakat included', () => {
    const reader = open();
    reader.receive(load({ find: 'الطهارة' }));
    expect(found()).toEqual(['الطَّهَارَةِ', 'الطَّهَارَةِ']);
    expect(paragraph('p1').querySelector('mark.find')).not.toBeNull();
    expect(paragraph('p2').textContent).toContain('(فَفَرْضُ الطَّهَارَةِ)');
  });

  test('with harakat off the shown letters are marked', () => {
    const reader = open();
    reader.receive(load({ find: 'مِقْدَارُ', look: { ...LOOK, harakat: false } }));
    expect(found()).toEqual([displayText('مِقْدَارُ', false).text]);
  });

  test('the marks stay when highlights change, and when harakat is switched', () => {
    const reader = open();
    reader.receive(load({ find: 'مقدار' }));
    reader.receive({ type: 'highlights', highlights: [highlight('p3', 'مِقْدَارُ')] });
    expect(found()).toEqual(['مِقْدَارُ']);
    expect(marks()).toEqual([['h-مِقْدَارُ', 'مِقْدَارُ']]);
    reader.receive({ type: 'look', look: { ...LOOK, harakat: false } });
    expect(found()).toEqual([displayText('مِقْدَارُ', false).text]);
  });

  test('no find, no marks; a new chapter without find clears them', () => {
    const reader = open();
    reader.receive(load({ find: 'مقدار' }));
    reader.receive(load());
    expect(found()).toEqual([]);
  });
});
