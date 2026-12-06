import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { getChapter } from '@/content/queries';
import { anchorText, displayText } from '@/features/reader/textModel';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { READER_THEMES } from '@/theme/reader';

import { openNodeContentDb } from '../../scripts/content/db/nodeContentDb';
import { applyLook } from '../src/look';
import { markBookmarks, type PageChapter, paragraphElements, renderChapter } from '../src/render';
import { LOOK } from '../testLook';

const CSS = readFileSync(join(__dirname, '../reader.css'), 'utf8');

const SAMPLE: PageChapter = {
  chapterId: 'lubab-k01-1',
  kicker: '1-dars',
  footnotesTitle: 'Haşiyalar',
  paragraphs: [
    { id: 'lubab-k01-p0001', kind: 'h1', html: '<h1 id="lubab-k01-p0001">كِتَابُ الطَّهَارَةِ</h1>' },
    {
      id: 'lubab-k01-p0002',
      kind: 'p',
      html: '<p id="lubab-k01-p0002"><strong>(وَمَسْحُ الرَّأْسِ)</strong> بِهَذَا النَّصِّ<sup class="footnote-ref"><a href="#fn1" id="fnref1">[1]</a></sup>، <span class="quran">{وَامْسَحُوا}</span> &quot;هِدَايَةٌ&quot;.</p>',
    },
  ],
  notesHtml:
    '<hr class="footnotes-sep">\n<section class="footnotes">\n<ol class="footnotes-list">\n<li id="fn1" class="footnote-item"><p>النَّصُّ: وَهُوَ الْآيَةُ. <a href="#fnref1" class="footnote-backref">↩︎</a></p>\n</li>\n</ol>\n</section>\n',
};

function page(chapter: PageChapter, harakat = true) {
  document.head.innerHTML = `<style>${CSS}</style>`;
  document.body.innerHTML = '<main id="chapter"></main>';
  const root = document.getElementById('chapter') as HTMLElement;
  renderChapter(root, chapter, harakat);
  return root;
}

describe('renderChapter', () => {
  test('one element per paragraph, with its ID', () => {
    const root = page(SAMPLE);
    expect(paragraphElements(root).map((el) => el.dataset.pid)).toEqual([
      'lubab-k01-p0001',
      'lubab-k01-p0002',
    ]);
    expect(root.querySelector('strong')?.textContent).toBe('(وَمَسْحُ الرَّأْسِ)');
  });

  test('DOM text equals anchorText for every paragraph, harakat on and off', () => {
    for (const harakat of [true, false]) {
      const root = page(SAMPLE, harakat);
      paragraphElements(root).forEach((el, i) => {
        const text = anchorText(SAMPLE.paragraphs[i]?.html ?? '');
        expect(el.textContent).toBe(harakat ? text : displayText(text, false).text);
      });
    }
  });

  test('footnote marks are drawn by CSS, not text, and the notes follow the text', () => {
    const root = page(SAMPLE);
    const mark = root.querySelector('sup.fn');
    expect(mark?.getAttribute('data-n')).toBe('1');
    expect(mark?.textContent).toBe('');
    expect(root.querySelector('a[href]')).toBeNull();
    const notes = root.querySelector('.footnotes');
    expect(notes?.textContent).toContain('Haşiyalar');
    expect(notes?.textContent).toContain('النَّصُّ: وَهُوَ الْآيَةُ.');
    expect(notes?.textContent).not.toContain('↩');
  });

  test('a Quran span is always in Uthman Taha', () => {
    const root = page(SAMPLE);
    applyLook(document.documentElement, { ...LOOK, arabicFont: 'amiri' });
    const quran = root.querySelector('.quran') as HTMLElement;
    expect(getComputedStyle(quran).fontFamily).toContain('UthmanTaha');
  });

  test('the fixture chapter: every paragraph, same text as anchorText', async () => {
    const db = fixtureContentDb();
    const chapter = await getChapter(db, 'quduri-k01-1');
    db.close();
    if (!chapter) throw new Error('fixture chapter missing');
    const root = page({
      ...SAMPLE,
      chapterId: chapter.id,
      paragraphs: chapter.paragraphs,
      notesHtml: chapter.notesHtml,
    });
    expect(paragraphElements(root)).toHaveLength(chapter.paragraphs.length);
    paragraphElements(root).forEach((el, i) =>
      expect(el.textContent).toBe(anchorText(chapter.paragraphs[i]?.html ?? '')),
    );
  });
});

describe('markBookmarks', () => {
  test('bookmarked paragraphs carry the ribbon class; others lose it', () => {
    const root = document.createElement('main');
    renderChapter(root, SAMPLE, true);
    const marked = () =>
      paragraphElements(root)
        .filter((el) => el.classList.contains('bookmarked'))
        .map((el) => el.dataset.pid);
    markBookmarks(root, ['lubab-k01-p0002']);
    expect(marked()).toEqual(['lubab-k01-p0002']);
    markBookmarks(root, ['lubab-k01-p0001']);
    expect(marked()).toEqual(['lubab-k01-p0001']);
    markBookmarks(root, []);
    expect(marked()).toEqual([]);
  });

  test('the ribbon is drawn by CSS at the start edge, not as text', () => {
    expect(CSS).toMatch(/\[data-pid\]\.bookmarked::before\s*\{[^}]*inset-inline-start/);
    const root = document.createElement('main');
    renderChapter(root, SAMPLE, true);
    const before = root.textContent;
    markBookmarks(root, ['lubab-k01-p0002']);
    expect(root.textContent).toBe(before);
  });
});

describe('applyLook', () => {
  test('sets the CSS variables from the reading settings', () => {
    const root = document.documentElement;
    applyLook(root, { ...LOOK, arabicFont: 'amiri', fontSize: 24, lineHeight: 2, side: 40 });
    const value = (name: string) => root.style.getPropertyValue(name);
    expect(value('--font')).toContain('Amiri');
    expect(value('--size')).toBe('24px');
    expect(value('--leading')).toBe('2');
    expect(value('--side')).toBe('40px');
    expect(value('--bg')).toBe(READER_THEMES.light.bg);
    expect(value('--hl-2')).toBe(READER_THEMES.light.highlights[2]);
    expect(value('--latin-font')).toContain('NotoSerif');
  });
});

const REAL_DB = join(__dirname, '../../content/content.db');
const describeReal = existsSync(REAL_DB) ? describe : describe.skip;

describeReal('real content.db', () => {
  test('DOM text equals anchorText for every paragraph of all three books', async () => {
    const db = openNodeContentDb(REAL_DB);
    const chapters = await db.getAllAsync<{ id: string }>('SELECT id FROM chapters', []);
    let checked = 0;
    for (const { id } of chapters) {
      const chapter = await getChapter(db, id);
      if (!chapter) continue;
      const root = page({
        ...SAMPLE,
        chapterId: id,
        paragraphs: chapter.paragraphs,
        notesHtml: chapter.notesHtml,
      });
      const elements = paragraphElements(root);
      expect(elements).toHaveLength(chapter.paragraphs.length);
      elements.forEach((el, i) => {
        const text = anchorText(chapter.paragraphs[i]?.html ?? '');
        if (el.textContent !== text) throw new Error(`${chapter.paragraphs[i]?.id}: text differs`);
        checked++;
      });
    }
    db.close();
    expect(checked).toBeGreaterThan(15000);
  }, 120000);
});
