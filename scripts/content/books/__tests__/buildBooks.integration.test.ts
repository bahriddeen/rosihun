import { existsSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { BookSchema } from '../../../../src/content/schema/book';
import { IdsLockSchema } from '../../../../src/content/schema/idsLock';
import { createContext, LOCK_FILE } from '../../context';
import { buildPages } from '../../pages/buildPages';
import { SOURCES } from '../../paths';
import { buildBooks } from '../buildBooks';
import { MAX_PART_CHARS } from '../books.config';

jest.setTimeout(180_000);

const haveResources = existsSync(SOURCES.books.quduri);
const describeIfResources = haveResources ? describe : describe.skip;
if (!haveResources) console.warn('resources/ is missing: skipping the books integration test');

async function buildInto(dir: string) {
  const ctx = createContext(dir);
  await buildBooks(ctx);
  await buildPages(ctx);
  ctx.writer.writeJson(LOCK_FILE, IdsLockSchema.parse(ctx.lock));
  return ctx;
}

function readAll(dir: string): Record<string, string> {
  const files = readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) =>
    e.isFile(),
  );
  return Object.fromEntries(
    files.map((e) => [
      join(e.parentPath, e.name),
      readFileSync(join(e.parentPath, e.name), 'utf8'),
    ]),
  );
}

describeIfResources('books and About pages from the real files', () => {
  const dir = join(mkdtempSync(join(tmpdir(), 'rosihun-books-')), 'content');
  let counts: Record<string, number> = {};

  beforeAll(async () => {
    counts = (await buildInto(dir)).counts;
  });

  const book = (id: string) =>
    BookSchema.parse(JSON.parse(readFileSync(join(dir, 'books', id, 'book.json'), 'utf8')));
  const chapterText = (id: string) =>
    readdirSync(join(dir, 'books', id, 'chapters'))
      .map((f) => readFileSync(join(dir, 'books', id, 'chapters', f), 'utf8'))
      .join('\n');

  it('keeps every non-empty paragraph of each book', () => {
    // The client's corrected Quduri file (1 Dec 2026): 1,763 paragraphs, 11 of them empty.
    expect(counts['books.quduri.paragraphs']).toBe(1763 - 11);
    expect(counts['books.jawhara.paragraphs']).toBe(10595 - 5 - 5);
    expect(counts['books.lubab.paragraphs']).toBe(3413);
  });

  // The first Quduri file held its last quarter twice (1,762 paragraphs, then 623 of them again).
  it('has no paragraph of the Quduri twice', () => {
    const paragraphs = chapterText('quduri')
      .split('\n')
      .map((line) => line.replace(/\s*\{#[a-z0-9-]+\}$/, '').trim())
      .filter((line) => line.split(/\s+/).length >= 8);
    expect(paragraphs.length).toBeGreaterThan(1000);
    expect(paragraphs.length - new Set(paragraphs).size).toBe(0);
  });

  it('finds 56 Quduri kitabs (65 level-1 headings minus 9 bab headings) and 65 in each commentary', () => {
    expect(counts['books.quduri.kitabs']).toBe(56);
    expect(counts['books.jawhara.kitabs']).toBe(65);
    expect(counts['books.lubab.kitabs']).toBe(65);
  });

  it('keeps every reading part under the size limit', () => {
    for (const id of ['quduri', 'jawhara', 'lubab']) {
      expect(book(id).chapters.every((c) => c.charCount <= MAX_PART_CHARS)).toBe(true);
    }
  });

  it("keeps al-Lubab's 129 footnotes and marks al-Jawhara's Quran quotes", () => {
    expect(chapterText('lubab').match(/^\[\^\d+\]: /gm)).toHaveLength(129);
    expect((chapterText('jawhara').match(/﴿/g) ?? []).length).toBeGreaterThanOrEqual(366);
  });

  it("puts al-Jawhara's Shamela header in book.json, not in the text", () => {
    expect(book('jawhara').source[0]).toBe('الكتاب: الجوهرة النيرة');
    expect(chapterText('jawhara')).not.toContain('عدد الأجزاء');
  });

  it('writes the Uzbek About page in the new letters and keeps the Instagram handle', () => {
    const about = readFileSync(join(dir, 'pages', 'about.uz.md'), 'utf8');
    expect(about).toContain('# Biz kimmiz?');
    expect(about).toContain('/irshodmadrasasi');
    expect(about.replace('/irshodmadrasasi', '')).not.toMatch(/[oOgG][ʻ‘']|sh|ch/i);
  });

  it('gives identical files on a second run', async () => {
    const first = readAll(dir);
    await buildInto(dir);
    expect(readAll(dir)).toEqual(first);
  });
});
