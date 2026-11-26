import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { chapterMarkdown } from '../../books/toMarkdown';
import { parseChapterParagraphs, readBookParagraphs } from '../readChapters';
import { createWriter } from '../writeOutput';

const md = chapterMarkdown({
  id: 'x-k01-1',
  title: 'كتاب',
  blocks: [
    {
      id: 'x-k01-p0001',
      kind: 'h1',
      inlines: [{ kind: 'text', text: 'كِتَابُ الطَّهَارَةِ', bold: false }],
    },
    {
      id: 'x-k01-p0002',
      kind: 'p',
      inlines: [
        { kind: 'text', text: '(فَفَرْضُ) ', bold: true },
        { kind: 'text', text: 'نَصٌّ {أَنَّ} *نجمة* [قوس] <strong>لا</strong>\nسطر ثان', bold: false },
        { kind: 'note', text: 'حاشية' },
      ],
    },
  ],
});

describe('parseChapterParagraphs', () => {
  it('gives each paragraph its ID and its plain text, without Markdown, footnote marks or notes', () => {
    expect(parseChapterParagraphs(md)).toEqual({
      id: 'x-k01-1',
      paragraphs: [
        { id: 'x-k01-p0001', text: 'كِتَابُ الطَّهَارَةِ' },
        { id: 'x-k01-p0002', text: '(فَفَرْضُ) نَصٌّ {أَنَّ} *نجمة* [قوس] <strong>لا</strong>\nسطر ثان' },
      ],
    });
  });
});

describe('readBookParagraphs', () => {
  it('reads every reading part of a book, in book order', () => {
    const dir = join(mkdtempSync(join(tmpdir(), 'rosihun-read-')), 'content');
    const writer = createWriter(dir);
    writer.writeJson('books/quduri/book.json', {
      id: 'quduri',
      chapters: [
        { id: 'x-k01-1', kitabId: 'x-k01', key: 'k01-1' },
        { id: 'x-k02-1', kitabId: 'x-k02', key: 'k02-1' },
      ],
    });
    writer.writeText('books/quduri/chapters/k01-1.md', md);
    writer.writeText('books/quduri/chapters/k02-1.md', md.replace(/x-k01/g, 'x-k02'));
    const chapters = readBookParagraphs(dir, 'quduri');
    expect(chapters.map((c) => [c.chapterId, c.kitabId, c.paragraphs.length])).toEqual([
      ['x-k01-1', 'x-k01', 2],
      ['x-k02-1', 'x-k02', 2],
    ]);
  });
});
