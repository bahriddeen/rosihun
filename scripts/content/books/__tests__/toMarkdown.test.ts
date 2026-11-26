import { chapterMarkdown, escapeMarkdown } from '../toMarkdown';

describe('escapeMarkdown', () => {
  it('escapes characters Markdown would read as formatting', () => {
    expect(escapeMarkdown('*a* _b_ [c] #d {e} <f> `g` |h ~i &j \\k')).toBe(
      '\\*a\\* \\_b\\_ \\[c\\] \\#d \\{e\\} \\<f\\> \\`g\\` \\|h \\~i \\&j \\\\k',
    );
  });

  it('escapes list and quote markers at the start of a line', () => {
    expect(escapeMarkdown('1. first')).toBe('1\\. first');
    expect(escapeMarkdown('2) second')).toBe('2\\) second');
    expect(escapeMarkdown('- dash')).toBe('\\- dash');
    expect(escapeMarkdown('+ plus')).toBe('\\+ plus');
    expect(escapeMarkdown('> quote')).toBe('\\> quote');
  });

  it('leaves Arabic-Indic numbering and parentheses alone', () => {
    expect(escapeMarkdown('١. (قَالَ)')).toBe('١. (قَالَ)');
  });
});

describe('chapterMarkdown', () => {
  it('writes front matter, headings, paragraphs with IDs, bold and footnotes', () => {
    const md = chapterMarkdown({
      id: 'lubab-k01-1',
      title: 'كِتَابُ الطَّهَارَةِ',
      blocks: [
        {
          id: 'lubab-k01-p0001',
          kind: 'h1',
          inlines: [{ kind: 'text', text: 'كِتَابُ الطَّهَارَةِ', bold: false }],
        },
        {
          id: 'lubab-k01-p0002',
          kind: 'h2',
          inlines: [{ kind: 'text', text: 'بَابُ التَّيَمُّمِ', bold: false }],
        },
        {
          id: 'lubab-k01-p0003',
          kind: 'p',
          inlines: [
            { kind: 'text', text: '(فَفَرْضُ الطَّهَارَةِ) ', bold: true },
            { kind: 'text', text: 'يَعْنِي: الْوَجْهَ', bold: false },
            { kind: 'note', text: 'النَّصُّ: وَهُوَ الْآيَةُ' },
          ],
        },
      ],
    });
    expect(md).toBe(
      [
        '---',
        'id: lubab-k01-1',
        'title: "كِتَابُ الطَّهَارَةِ"',
        '---',
        '',
        '# كِتَابُ الطَّهَارَةِ {#lubab-k01-p0001}',
        '',
        '## بَابُ التَّيَمُّمِ {#lubab-k01-p0002}',
        '',
        '<strong>(فَفَرْضُ الطَّهَارَةِ)</strong> يَعْنِي: الْوَجْهَ[^1] {#lubab-k01-p0003}',
        '',
        '[^1]: النَّصُّ: وَهُوَ الْآيَةُ',
        '',
      ].join('\n'),
    );
  });

  it('writes line breaks inside a paragraph as hard breaks', () => {
    const md = chapterMarkdown({
      id: 'x-k01-1',
      title: 't',
      blocks: [
        {
          id: 'x-k01-p0001',
          kind: 'p',
          inlines: [{ kind: 'text', text: 'بيت أول\nبيت ثان', bold: false }],
        },
      ],
    });
    expect(md).toContain('بيت أول\\\nبيت ثان {#x-k01-p0001}');
  });
});
