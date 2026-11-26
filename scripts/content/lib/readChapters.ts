import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { z } from 'zod';

/**
 * Reads the books step's Markdown back into plain paragraphs (ID + text), for later build steps that
 * need the book text, such as linking test questions to their passage. Markdown syntax, footnote marks
 * and footnote texts are removed; the text is what a reader sees.
 */

export type ChapterParagraphs = {
  chapterId: string;
  kitabId: string;
  paragraphs: { id: string; text: string }[];
};

const BLOCK_ID = / \{#([a-z0-9-]+)\}$/;

function plain(markdown: string): string {
  return markdown
    .replace(/^#{1,6} /, '')
    .replace(/(?<!\\)\[\^\d+\]/g, '')
    .replace(/(?<!\\)<\/?strong>/g, '')
    .replace(/\\\n/g, '\n')
    .replace(/\\([^\n])/g, '$1');
}

/** The paragraphs of one chapter file, with the chapter ID from its front matter. */
export function parseChapterParagraphs(markdown: string): {
  id: string;
  paragraphs: { id: string; text: string }[];
} {
  const front = /^---\nid: ([a-z0-9-]+)\n[\s\S]*?\n---\n/.exec(markdown);
  if (front === null) throw new Error('chapter Markdown has no front matter');
  const body = markdown.slice(front[0].length);
  const paragraphs = body
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .flatMap((block) => {
      const id = BLOCK_ID.exec(block);
      return id === null ? [] : [{ id: id[1] ?? '', text: plain(block.replace(BLOCK_ID, '')) }];
    });
  return { id: front[1] ?? '', paragraphs };
}

const BookIndexSchema = z.object({
  chapters: z.array(z.object({ id: z.string(), kitabId: z.string(), key: z.string() })),
});

/** Every reading part of a book, in book order. */
export function readBookParagraphs(contentDir: string, book: string): ChapterParagraphs[] {
  const index = BookIndexSchema.parse(
    JSON.parse(readFileSync(join(contentDir, 'books', book, 'book.json'), 'utf8')),
  );
  return index.chapters.map((chapter) => {
    const parsed = parseChapterParagraphs(
      readFileSync(join(contentDir, 'books', book, 'chapters', `${chapter.key}.md`), 'utf8'),
    );
    if (parsed.id !== chapter.id)
      throw new Error(`${book}/${chapter.key}.md has ID ${parsed.id}, expected ${chapter.id}`);
    return { chapterId: chapter.id, kitabId: chapter.kitabId, paragraphs: parsed.paragraphs };
  });
}
