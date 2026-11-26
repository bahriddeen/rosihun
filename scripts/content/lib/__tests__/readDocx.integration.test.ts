import { existsSync } from 'node:fs';

import { SOURCES } from '../../paths';
import { blockText, readDocx } from '../readDocx';

const haveResources = existsSync(SOURCES.books.lubab);
const describeIfResources = haveResources ? describe : describe.skip;
if (!haveResources) console.warn('resources/ is missing: skipping readDocx integration tests');

describeIfResources('readDocx on the client files', () => {
  it('reads every paragraph of al-Lubab with its Word style', async () => {
    const { blocks } = await readDocx(SOURCES.books.lubab);
    expect(blocks).toHaveLength(3413);
    expect(blocks.some((b) => b.inTable)).toBe(false);
    expect(blocks[1]?.style).toBe('Balk2');
    expect(blockText(blocks[0]!)).toBe('اللُّبَابُ فِي شَرْحِ الْكِتَابِ');
  });

  it("keeps al-Lubab's bold Quduri quotes and its footnotes", async () => {
    const { blocks } = await readDocx(SOURCES.books.lubab);
    const withNote = blocks.find((b) => b.inlines.some((i) => i.kind === 'note'));
    expect(withNote).toBeDefined();
    const note = withNote!.inlines.find((i) => i.kind === 'note');
    expect(note?.text.length).toBeGreaterThan(10);
    const bold = blocks.flatMap((b) => b.inlines).find((i) => i.kind === 'text' && i.bold);
    expect(bold?.kind === 'text' && bold.text.startsWith('(')).toBe(true);
  });

  it('reads the question-book styles', async () => {
    const { blocks } = await readDocx(SOURCES.questionBooks.tr[0]!);
    expect(blocks[0]?.style).toBe('KonuBal');
    expect(blockText(blocks[5]!)).toBe('1. Başı meshetmede farz olan miktar nedir?');
  });

  it('reads the Turkish answer key table cell by cell, marked inTable', async () => {
    const { blocks } = await readDocx(SOURCES.questionBooks.tr[0]!);
    const key = blocks.filter((b) => b.inTable).map(blockText);
    expect(key).toContain('219 - D');
    expect(blocks.find((b) => !b.inTable && blockText(b) === '219 - D')).toBeUndefined();
  });

  it('refuses images unless asked to skip them', async () => {
    await expect(readDocx(SOURCES.about.uz)).rejects.toThrow(/image/);
    const { blocks, skippedImages } = await readDocx(SOURCES.about.uz, { images: 'skip' });
    expect(skippedImages).toBeGreaterThan(0);
    expect(blocks.length).toBeGreaterThan(10);
  });

  it('removes invisible marks from the Quduri heading', async () => {
    const { blocks } = await readDocx(SOURCES.books.quduri);
    expect(blockText(blocks[0]!)).toBe('كِتَابُ الطَّهَارَةِ');
  });
});
