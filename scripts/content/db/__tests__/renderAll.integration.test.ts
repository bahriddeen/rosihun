import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { cleanText } from '../../../../src/content/text/clean';
import { parseChapterParagraphs } from '../../lib/readChapters';
import { CONTENT_DIR } from '../../paths';
import { renderChapter } from '../renderMarkdown';

jest.setTimeout(120_000);

const chapterFiles = ['quduri', 'jawhara', 'lubab'].flatMap((book) =>
  readdirSync(join(CONTENT_DIR, 'books', book, 'chapters')).map((file) =>
    join(CONTENT_DIR, 'books', book, 'chapters', file),
  ),
);

describe('every chapter in content/ renders to HTML without losing text', () => {
  it('finds the chapter files', () => {
    expect(chapterFiles.length).toBeGreaterThan(200);
  });

  it('gives every block its ID and exactly its text, for all chapters', () => {
    const mismatches: string[] = [];
    for (const file of chapterFiles) {
      const markdown = readFileSync(file, 'utf8');
      const rendered = renderChapter(markdown).paragraphs.map((p) => [p.id, cleanText(p.text)]);
      const expected = parseChapterParagraphs(markdown).paragraphs.map((p) => [
        p.id,
        cleanText(p.text),
      ]);
      if (JSON.stringify(rendered) !== JSON.stringify(expected)) {
        const at = rendered.findIndex((r, i) => JSON.stringify(r) !== JSON.stringify(expected[i]));
        mismatches.push(
          `${file}: block ${at + 1}: ${JSON.stringify(rendered[at])} vs ${JSON.stringify(expected[at])}`,
        );
      }
    }
    expect(mismatches).toEqual([]);
  });

  it('marks every Quran quote for the Quran font', () => {
    const missed: string[] = [];
    for (const file of chapterFiles) {
      const { html } = renderChapter(readFileSync(file, 'utf8'));
      const outside = html.replace(/<span class="quran">﴿[^﴿﴾]*﴾<\/span>/g, '');
      for (const m of outside.matchAll(/﴿[^﴾]{0,40}/g)) missed.push(`${file}: ${m[0]}`);
    }
    expect(missed).toEqual([]);
  });
});
