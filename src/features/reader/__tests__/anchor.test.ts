import { makeAnchor, resolveAnchor, segments } from '../anchor';

const P = (id: string, text: string) => ({ id, text });
const chapter = [
  P('p1', 'قَالَ اللَّهُ تَعَالَى'),
  P('p2', 'فَفَرْضُ الطَّهَارَةِ غَسْلُ الْأَعْضَاءِ الثَّلَاثَةِ'),
  P('p3', 'وَمَسْحُ الرَّأْسِ'),
];
const quoteOf = (paragraphs: { id: string; text: string }[], a: ReturnType<typeof makeAnchor>) => {
  const start = paragraphs.find((p) => p.id === a.startParagraphId)!;
  const end = paragraphs.find((p) => p.id === a.endParagraphId)!;
  if (start === end) return start.text.slice(a.startOffset, a.endOffset);
  return `${start.text.slice(a.startOffset)}\n${end.text.slice(0, a.endOffset)}`;
};

describe('makeAnchor', () => {
  test('quote and 32 letters of context, across the join between paragraphs', () => {
    const anchor = makeAnchor(
      chapter,
      { paragraphId: 'p2', offset: 0 },
      { paragraphId: 'p2', offset: 8 },
    );
    expect(anchor).toMatchObject({
      startParagraphId: 'p2',
      startOffset: 0,
      endParagraphId: 'p2',
      endOffset: 8,
      quote: 'فَفَرْضُ',
    });
    expect(anchor.prefix).toBe(`${chapter[0]!.text}\n`.slice(-32));
    expect(anchor.suffix).toBe(chapter[1]!.text.slice(8, 40));
  });

  test('a selection over two paragraphs quotes both, joined by a line break', () => {
    const anchor = makeAnchor(
      chapter,
      { paragraphId: 'p2', offset: 41 },
      { paragraphId: 'p3', offset: 8 },
    );
    expect(anchor.quote).toBe(`${chapter[1]!.text.slice(41)}\n${chapter[2]!.text.slice(0, 8)}`);
  });

  test('a selection ending at the very start of the next paragraph is found exactly again', () => {
    const anchor = makeAnchor(
      chapter,
      { paragraphId: 'p2', offset: 22 },
      { paragraphId: 'p3', offset: 0 },
    );
    expect(anchor).toMatchObject({ endParagraphId: 'p2', quote: chapter[1]!.text.slice(22) });
    expect(resolveAnchor(anchor, chapter)).toEqual({ status: 'exact', anchor });
  });

  test('a selection starting at the very end of a paragraph is found exactly again', () => {
    const anchor = makeAnchor(
      chapter,
      { paragraphId: 'p1', offset: chapter[0]!.text.length },
      { paragraphId: 'p2', offset: 8 },
    );
    expect(anchor).toMatchObject({ startParagraphId: 'p2', startOffset: 0, quote: 'فَفَرْضُ' });
    expect(resolveAnchor(anchor, chapter)).toEqual({ status: 'exact', anchor });
  });

  test('a selection of only the line break between two paragraphs quotes nothing', () => {
    const anchor = makeAnchor(
      chapter,
      { paragraphId: 'p1', offset: chapter[0]!.text.length },
      { paragraphId: 'p2', offset: 0 },
    );
    expect(anchor.quote).toBe('');
  });
});

describe('resolveAnchor', () => {
  const ghasl = makeAnchor(
    chapter,
    { paragraphId: 'p2', offset: 22 },
    { paragraphId: 'p2', offset: 28 },
  );

  test('exact: the same paragraphs say the same thing', () => {
    expect(resolveAnchor(ghasl, chapter)).toEqual({ status: 'exact', anchor: ghasl });
  });

  test('a word fixed before the quote: moved, with the new offsets', () => {
    const fixed = [chapter[0]!, P('p2', `وَ${chapter[1]!.text}`), chapter[2]!];
    const result = resolveAnchor(ghasl, fixed);
    expect(result.status).toBe('moved');
    if (result.status === 'orphaned') throw new Error('not found');
    expect(result.anchor).toMatchObject({ startParagraphId: 'p2', startOffset: 24, endOffset: 30 });
    expect(quoteOf(fixed, result.anchor)).toBe(ghasl.quote);
  });

  test('the quote now in the next paragraph (paragraphs split): moved there', () => {
    const text = chapter[1]!.text;
    const split = [chapter[0]!, P('p2', text.slice(0, 21)), P('p2b', text.slice(22)), chapter[2]!];
    const result = resolveAnchor(ghasl, split);
    if (result.status === 'orphaned') throw new Error('not found');
    expect(result).toMatchObject({
      status: 'moved',
      anchor: { startParagraphId: 'p2b', startOffset: 0 },
    });
    expect(quoteOf(split, result.anchor)).toBe(ghasl.quote);
  });

  test('harakat changed inside the quote: found through the normalized text', () => {
    const changed = [chapter[0]!, P('p2', chapter[1]!.text.replace('غَسْلُ', 'غَسلُ')), chapter[2]!];
    const result = resolveAnchor(ghasl, changed);
    if (result.status === 'orphaned') throw new Error('not found');
    expect(result.status).toBe('moved');
    expect(quoteOf(changed, result.anchor)).toBe('غَسلُ');
  });

  test('two identical quotes: the one whose context matches', () => {
    const twice = [P('a', 'قَالَ زَيْدٌ'), P('b', 'ثُمَّ قَالَ عَمْرٌو')];
    const second = makeAnchor(
      twice,
      { paragraphId: 'b', offset: 5 },
      { paragraphId: 'b', offset: 10 },
    );
    // A content update renames the paragraphs: only the context tells the two apart.
    const renamed = [P('a2', 'قَالَ زَيْدٌ'), P('b2', 'ثُمَّ قَالَ عَمْرٌو')];
    const result = resolveAnchor(second, renamed);
    expect(result).toMatchObject({
      status: 'moved',
      anchor: { startParagraphId: 'b2', startOffset: 5 },
    });
  });

  test('a quote ending in a line break (saved by an earlier build) settles after one move', () => {
    const old = {
      ...makeAnchor(chapter, { paragraphId: 'p2', offset: 22 }, { paragraphId: 'p2', offset: 28 }),
    };
    old.quote = `${chapter[1]!.text.slice(22)}\n`;
    old.endOffset = chapter[1]!.text.length;
    const first = resolveAnchor(old, chapter);
    if (first.status === 'orphaned') throw new Error('not found');
    expect(resolveAnchor(first.anchor, chapter)).toEqual({ status: 'exact', anchor: first.anchor });
  });

  test('paragraph and quote gone: orphaned', () => {
    expect(resolveAnchor(ghasl, [chapter[0]!, chapter[2]!])).toEqual({ status: 'orphaned' });
  });
});

describe('segments', () => {
  test('overlapping highlights split into pieces; the newest is on top', () => {
    const pieces = segments(20, [
      { id: 'old', start: 0, end: 10, createdAt: 1 },
      { id: 'new', start: 5, end: 15, createdAt: 2 },
    ]);
    expect(pieces).toEqual([
      { start: 0, end: 5, top: 'old' },
      { start: 5, end: 15, top: 'new' },
    ]);
  });

  test('an older highlight inside a newer one shows only the newer; pieces stay inside the text', () => {
    expect(
      segments(8, [
        { id: 'big', start: 0, end: 30, createdAt: 5 },
        { id: 'small', start: 2, end: 4, createdAt: 1 },
      ]),
    ).toEqual([{ start: 0, end: 8, top: 'big' }]);
    expect(segments(8, [{ id: 'x', start: 3, end: 3, createdAt: 1 }])).toEqual([]);
  });

  test('an older highlight on top of nothing keeps its parts on both sides of a newer one', () => {
    expect(
      segments(30, [
        { id: 'a', start: 0, end: 20, createdAt: 1 },
        { id: 'b', start: 5, end: 10, createdAt: 2 },
      ]),
    ).toEqual([
      { start: 0, end: 5, top: 'a' },
      { start: 5, end: 10, top: 'b' },
      { start: 10, end: 20, top: 'a' },
    ]);
  });
});
