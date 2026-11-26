import { chapterMarkdown } from '../../books/toMarkdown';
import type { DocxInline } from '../../lib/readDocx';
import { renderChapter } from '../renderMarkdown';

const text = (t: string, bold = false): DocxInline => ({ kind: 'text', text: t, bold });

function roundTrip(...paragraphs: string[]) {
  const md = chapterMarkdown({
    id: 'x-k01-1',
    title: 'كِتَابُ: "الطَّهَارَةِ"',
    blocks: paragraphs.map((p, i) => ({
      id: `x-k01-p${String(i + 1).padStart(4, '0')}`,
      kind: 'p' as const,
      inlines: [text(p)],
    })),
  });
  return renderChapter(md);
}

describe('renderChapter', () => {
  it('round-trips special characters unchanged', () => {
    const inputs = [
      '*نص* _x_ [y] #z',
      '١. أولًا',
      '1. first',
      '- dash',
      '> quote',
      '{أَنَّ النَّبِيَّ} قَالَ',
      'a & b < c > d `e` |f| ~g~ \\h',
      '(فَفَرْضُ) **not bold**',
      '[^1] not a footnote',
      'صُورَتُهُ " أُخْتَانِ اشْتَرَتْ',
      '**(قَالَ)**{نص} بعد',
      'آخره {#not-an-id}',
    ];
    const { paragraphs } = roundTrip(...inputs);
    expect(paragraphs.map((p) => p.text)).toEqual(inputs);
  });

  it('reads the front matter', () => {
    expect(roundTrip('نص').frontMatter).toEqual({ id: 'x-k01-1', title: 'كِتَابُ: "الطَّهَارَةِ"' });
  });

  it('gives headings and paragraphs their permanent IDs', () => {
    const md = chapterMarkdown({
      id: 'q-k01-1',
      title: 't',
      blocks: [
        { id: 'q-k01-p0001', kind: 'h1', inlines: [text('كِتَابُ الطَّهَارَةِ')] },
        { id: 'q-k01-p0002', kind: 'h2', inlines: [text('فَرْضُ الْوُضُوءِ')] },
        { id: 'q-k01-p0003', kind: 'p', inlines: [text('نص')] },
      ],
    });
    const { html, paragraphs } = renderChapter(md);
    expect(html).toContain('<h1 id="q-k01-p0001">كِتَابُ الطَّهَارَةِ</h1>');
    expect(html).toContain('<h2 id="q-k01-p0002">فَرْضُ الْوُضُوءِ</h2>');
    expect(html).toContain('<p id="q-k01-p0003">نص</p>');
    expect(paragraphs.map((p) => [p.id, p.kind])).toEqual([
      ['q-k01-p0001', 'h1'],
      ['q-k01-p0002', 'h2'],
      ['q-k01-p0003', 'p'],
    ]);
  });

  it('renders bold, line breaks and footnotes, and leaves footnotes out of the paragraph text', () => {
    const md = chapterMarkdown({
      id: 'l-k01-1',
      title: 't',
      blocks: [
        {
          id: 'l-k01-p0001',
          kind: 'p',
          inlines: [text('(فَفَرْضُ) ', true), text('يَعْنِي\nسطر'), { kind: 'note', text: 'حاشية' }],
        },
      ],
    });
    const { html, paragraphs } = renderChapter(md);
    expect(html).toContain('<strong>(فَفَرْضُ)</strong>');
    expect(html).toContain('<br>');
    expect(html).toMatch(/<sup class="footnote-ref">/);
    expect(html).toContain('حاشية');
    expect(paragraphs[0]?.text).toBe('(فَفَرْضُ) يَعْنِي\nسطر');
  });

  it('renders bold glued to a letter before a bracket, which ** cannot express', () => {
    const md = chapterMarkdown({
      id: 'l-k01-1',
      title: 't',
      blocks: [
        {
          id: 'l-k01-p0001',
          kind: 'p',
          inlines: [text('وَ'), text('(يَعِيشُ فِي الْمَاءِ)', true), text('، أَيْ')],
        },
      ],
    });
    const { html, paragraphs } = renderChapter(md);
    expect(html).toContain('وَ<strong>(يَعِيشُ فِي الْمَاءِ)</strong>، أَيْ');
    expect(paragraphs[0]?.text).toBe('وَ(يَعِيشُ فِي الْمَاءِ)، أَيْ');
  });

  it('gives each block its own HTML, and the footnotes separately; together they are the chapter', () => {
    const md = chapterMarkdown({
      id: 'l-k01-1',
      title: 't',
      blocks: [
        { id: 'l-k01-p0001', kind: 'h1', inlines: [text('كتاب')] },
        { id: 'l-k01-p0002', kind: 'p', inlines: [text('نص'), { kind: 'note', text: 'حاشية' }] },
        { id: 'l-k01-p0003', kind: 'p', inlines: [text('﴿آية﴾')] },
      ],
    });
    const { html, paragraphs, notesHtml } = renderChapter(md);
    expect(paragraphs.map((p) => p.html.split('>')[0])).toEqual([
      '<h1 id="l-k01-p0001"',
      '<p id="l-k01-p0002"',
      '<p id="l-k01-p0003"',
    ]);
    expect(paragraphs[1]?.html).toMatch(/footnote-ref/);
    expect(paragraphs[2]?.html).toContain('<span class="quran">﴿آية﴾</span>');
    expect(notesHtml).toMatch(/^<hr class="footnotes-sep">/);
    expect(notesHtml).toContain('حاشية');
    expect(html.replace(/\n/g, '')).toBe(
      (paragraphs.map((p) => p.html).join('') + (notesHtml ?? '')).replace(/\n/g, ''),
    );
  });

  it('has no notes HTML for a chapter without footnotes', () => {
    expect(roundTrip('نص').notesHtml).toBeNull();
  });

  it('marks Quran quotes for the Quran font', () => {
    const { html } = roundTrip('قَالَ تَعَالَى ﴿قُوا أَنْفُسَكُمْ﴾ [التحريم: 6]');
    expect(html).toContain('<span class="quran">﴿قُوا أَنْفُسَكُمْ﴾</span>');
  });

  it('never lets raw HTML in the text through', () => {
    const { html } = roundTrip('<script>alert(1)</script>');
    expect(html).not.toContain('<script>');
  });
});
