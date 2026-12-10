import type { DocxBlock } from '../../lib/readDocx';
import { detectStructure, markQuran, splitParts, type Kitab } from '../structure';

const p = (text: string, style: string | null = null, bold = false): DocxBlock => ({
  style,
  inlines: [{ kind: 'text', text, bold }],
  inTable: false,
});
const empty: DocxBlock = { style: null, inlines: [], inTable: false };
const titles = (kitabs: Kitab[]) => kitabs.map((k) => k.title);
const kinds = (kitab: Kitab | undefined) => kitab?.blocks.map((b) => b.kind);

describe('detectStructure — quduri', () => {
  const blocks = [
    p('\u200Fكِتَابُ الطَّهَارَةِ', 'Balk1'),
    p('{فَرْضُ الْوُضُوءِ}', 'Balk2'),
    p('قَالَ اللَّهُ تَعَالَى'),
    empty,
    p('كِتَابُ الْبُيُوعِ', 'Balk1'),
    p('نص'),
    p('بَابُ خِيَارِ الشَّرْطِ', 'Balk1'),
    p('نص آخر'),
  ];
  const { kitabs } = detectStructure('quduri', blocks);

  it('makes each level-1 heading a kitab, except bab headings', () => {
    expect(titles(kitabs)).toEqual(['كِتَابُ الطَّهَارَةِ', 'كِتَابُ الْبُيُوعِ']);
    expect(kinds(kitabs[1])).toEqual(['h1', 'p', 'h2', 'p']);
  });

  it('removes the braces around headings and skips empty paragraphs', () => {
    expect(kinds(kitabs[0])).toEqual(['h1', 'h2', 'p']);
    expect(kitabs[0]?.blocks[1]?.inlines).toEqual([
      { kind: 'text', text: 'فَرْضُ الْوُضُوءِ', bold: false },
    ]);
  });

  it('has no front matter', () => {
    expect(kitabs.every((k) => !k.front)).toBe(true);
  });

  it('refuses text before the first heading', () => {
    expect(() => detectStructure('quduri', [p('نص')])).toThrow(/before the first heading/);
  });

  it('refuses tables', () => {
    expect(() => detectStructure('quduri', [{ ...p('x'), inTable: true }])).toThrow(/table/);
  });
});

describe('detectStructure — jawhara', () => {
  const blocks = [
    empty,
    p('الكتاب: الجوهرة النيرة'),
    p('المؤلف: أبو بكر'),
    p('[مُقَدِّمَة]'),
    p('بِسْمِ اللَّهِ'),
    p('كِتَابُ الطَّهَارَةِ'),
    p('(كِتَابُ الطَّهَارَةِ)'),
    p('[سُنَنُ الطَّهَارَةِ]'),
    p('نص'),
    p('[بَابُ التَّيَمُّمِ]'),
    p('(بَابُ التَّيَمُّمِ) نص'),
    p('[كِتَابُ الصَّلَاةِ]'),
    p('(كِتَابُ الصَّلَاةِ) الصَّلَاةُ فِي اللُّغَةِ هِيَ الدُّعَاءُ'),
  ];
  const { kitabs, source } = detectStructure('jawhara', blocks);

  it('keeps the Shamela details out of the text', () => {
    expect(source).toEqual(['الكتاب: الجوهرة النيرة', 'المؤلف: أبو بكر']);
  });

  it('puts the introduction in a front-matter chapter', () => {
    expect(kitabs[0]).toMatchObject({ title: 'مُقَدِّمَة', front: true });
    expect(kinds(kitabs[0])).toEqual(['h1', 'p']);
  });

  it('finds kitabs from [كتاب …] and the first plain كتاب line; (كتاب …) stays text', () => {
    expect(titles(kitabs)).toEqual(['مُقَدِّمَة', 'كِتَابُ الطَّهَارَةِ', 'كِتَابُ الصَّلَاةِ']);
    expect(kinds(kitabs[1])).toEqual(['h1', 'p', 'h3', 'p', 'h2', 'p']);
    expect(kinds(kitabs[2])).toEqual(['h1', 'p']);
  });
});

describe('detectStructure — lubab', () => {
  const { kitabs } = detectStructure('lubab', [
    p('اللُّبَابُ فِي شَرْحِ الْكِتَابِ', 'Balk1'),
    p('تَأْلِيفُ الشَّيْخِ', 'Balk2'),
    p('مقدمة المحقق'),
    p('كِتَابُ الطَّهَارَةِ', 'Balk1'),
    p('بَابُ التَّيَمُّمِ', 'Balk2'),
    p('مَسْأَلَةٌ', 'Balk3'),
    p('(فَفَرْضُ الطَّهَارَةِ)', null, true),
  ]);

  it('treats the title block as front matter and keeps three heading levels', () => {
    expect(kitabs.map((k) => k.front)).toEqual([true, false]);
    expect(kinds(kitabs[0])).toEqual(['h1', 'h2', 'p']);
    expect(kinds(kitabs[1])).toEqual(['h1', 'h2', 'h3', 'p']);
  });
});

describe('detectStructure — headings keep their footnotes and bold', () => {
  it('keeps a footnote attached to a heading, and strips the wrapping brackets around it', () => {
    const heading: DocxBlock = {
      style: null,
      inlines: [
        { kind: 'text', text: '[بَابُ التَّيَمُّمِ]', bold: false },
        { kind: 'note', text: 'حاشية' },
      ],
      inTable: false,
    };
    const { kitabs } = detectStructure('jawhara', [p('[كِتَابُ الطَّهَارَةِ]'), heading, p('نص')]);
    expect(kitabs[0]?.blocks[1]).toEqual({
      kind: 'h2',
      inlines: [
        { kind: 'text', text: 'بَابُ التَّيَمُّمِ', bold: false },
        { kind: 'note', text: 'حاشية' },
      ],
    });
  });

  it('strips Quduri braces split across bold and plain runs', () => {
    const heading: DocxBlock = {
      style: 'Balk2',
      inlines: [
        { kind: 'text', text: '{فَرْضُ ', bold: true },
        { kind: 'text', text: 'الْوُضُوءِ}', bold: false },
      ],
      inTable: false,
    };
    const { kitabs } = detectStructure('quduri', [p('كِتَابُ الطَّهَارَةِ', 'Balk1'), heading]);
    expect(kitabs[0]?.blocks[1]?.inlines).toEqual([
      { kind: 'text', text: 'فَرْضُ ', bold: true },
      { kind: 'text', text: 'الْوُضُوءِ', bold: false },
    ]);
  });
});

describe('markQuran', () => {
  it('turns {…} followed by a sura citation into Quran brackets', () => {
    expect(markQuran('قَالَ اللَّهُ تَعَالَى {ثُمَّ مَحِلُّهَا} [الحج: 33] وَقَالَ')).toBe(
      'قَالَ اللَّهُ تَعَالَى ﴿ثُمَّ مَحِلُّهَا﴾ [الحج: 33] وَقَالَ',
    );
    expect(markQuran('{هَدْيًا بَالِغَ الْكَعْبَةِ}[المائدة: 95]')).toBe('﴿هَدْيًا بَالِغَ الْكَعْبَةِ﴾[المائدة: 95]');
  });

  it('leaves other braces alone', () => {
    expect(markQuran('{أَنَّ النَّبِيَّ أَتَى} رَوَاهُ')).toBe('{أَنَّ النَّبِيَّ أَتَى} رَوَاهُ');
  });
});

describe('splitParts', () => {
  const section = (n: number) => [
    { kind: 'h2' as const, inlines: [{ kind: 'text' as const, text: `باب ${n}`, bold: false }] },
    {
      kind: 'p' as const,
      inlines: [{ kind: 'text' as const, text: 'ن'.repeat(50_000), bold: false }],
    },
  ];
  const kitab: Kitab = {
    title: 'كتاب',
    front: false,
    blocks: [
      { kind: 'h1', inlines: [{ kind: 'text', text: 'كتاب', bold: false }] },
      ...section(1),
      ...section(2),
      ...section(3),
    ],
  };

  it('splits a 150,000-character kitab into 3 parts at bab headings', () => {
    const parts = splitParts(kitab.blocks, 60_000);
    expect(parts.map((part) => part.map((b) => b.kind))).toEqual([
      ['h1', 'h2', 'p'],
      ['h2', 'p'],
      ['h2', 'p'],
    ]);
  });

  it('falls back to level-3 headings, then paragraphs, when a bab is too long', () => {
    const para = (n: number) => ({
      kind: 'p' as const,
      inlines: [{ kind: 'text' as const, text: 'ن'.repeat(n), bold: false }],
    });
    const h = (kind: 'h1' | 'h3', text: string) => ({
      kind,
      inlines: [{ kind: 'text' as const, text, bold: false }],
    });
    const blocks = [
      h('h1', 'كتاب'),
      para(40_000),
      h('h3', 'مسألة'),
      para(40_000),
      para(40_000),
      para(40_000),
    ];
    const parts = splitParts(blocks, 60_000);
    expect(parts.map((part) => part.map((b) => b.kind))).toEqual([
      ['h1', 'p'],
      ['h3', 'p'],
      ['p'],
      ['p'],
    ]);
    expect(parts.flat()).toEqual(blocks);
  });

  it('keeps a small kitab whole', () => {
    expect(splitParts(kitab.blocks.slice(0, 3), 60_000)).toHaveLength(1);
  });
});
