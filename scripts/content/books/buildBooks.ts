import { BookSchema, type ChapterRef } from '../../../src/content/schema/book';
import type { BuildContext } from '../context';
import { assignIds, finishIds } from '../lib/ids';
import { blockText, readDocx } from '../lib/readDocx';
import { SOURCES } from '../paths';
import { BOOKS, MAX_PART_CHARS } from './books.config';
import { detectStructure, splitParts, type StructBlock } from './structure';
import { chapterMarkdown, type MarkdownBlock } from './toMarkdown';

const pad = (n: number, width: number) => String(n).padStart(width, '0');

function plainText(block: StructBlock): string {
  return block.inlines.map((i) => (i.kind === 'text' ? i.text : '')).join('');
}

/** Books step: the three Arabic books → `content/books/<book>/book.json` + one Markdown file per reading part. */
export async function buildBooks(ctx: BuildContext): Promise<void> {
  for (const config of BOOKS) {
    const book = config.id;
    const { blocks } = await readDocx(ctx.useSource(SOURCES.books[book]));
    const { source, kitabs } = detectStructure(book, blocks);

    const fronts = kitabs.filter((k) => k.front);
    if (fronts.length > 1) throw new Error(`${book}: more than one front-matter section`);
    const real = kitabs.filter((k) => !k.front);
    const kitabIds = assignIds(
      ctx.lock,
      `${book}:chapters`,
      (n) => `${book}-k${pad(n, 2)}`,
      real.map((k) => k.title),
    );
    const paraIds = kitabs.map((kitab, index) => {
      const kitabId = kitab.front ? `${book}-k00` : (kitabIds.ids[real.indexOf(kitab)] ?? '');
      return {
        kitabId,
        index,
        ...assignIds(
          ctx.lock,
          `${kitabId}:paras`,
          (n) => `${kitabId}-p${pad(n, 4)}`,
          kitab.blocks.map(plainText),
        ),
      };
    });
    const reports = [kitabIds.report, ...paraIds.map((p) => p.report)];
    finishIds(reports);
    ctx.reports.ids.push(...reports);

    const chapters: ChapterRef[] = [];
    let paragraphs = 0;
    kitabs.forEach((kitab, index) => {
      const { kitabId, ids } = paraIds[index] ?? { kitabId: '', ids: [] };
      const withIds: MarkdownBlock[] = kitab.blocks.map((block, i) => ({
        ...block,
        id: ids[i] ?? '',
      }));
      const parts = splitParts(withIds, MAX_PART_CHARS);
      parts.forEach((part, partIndex) => {
        const number = partIndex + 1;
        const key = `${kitabId.slice(book.length + 1)}-${number}`;
        const id = `${kitabId}-${number}`;
        ctx.writer.writeText(
          `books/${book}/chapters/${key}.md`,
          chapterMarkdown({ id, title: kitab.title, blocks: part }),
        );
        const first = part[0];
        chapters.push({
          id,
          kitabId,
          key,
          kitabIndex: kitab.front ? 0 : real.indexOf(kitab) + 1,
          part: number,
          partCount: parts.length,
          title: kitab.title,
          subtitle:
            number > 1 && first !== undefined
              ? blockText({ style: null, inlines: first.inlines, inTable: false })
              : null,
          paragraphCount: part.length,
          charCount: part.reduce((sum, b) => sum + plainText(b).length, 0),
        });
      });
      paragraphs += kitab.blocks.length;
    });

    ctx.writer.writeJson(
      `books/${book}/book.json`,
      BookSchema.parse({
        id: book,
        titles: config.titles,
        authors: config.authors,
        source,
        chapters,
      }),
    );
    ctx.counts[`books.${book}.kitabs`] = real.length;
    ctx.counts[`books.${book}.chapters`] = chapters.length;
    ctx.counts[`books.${book}.paragraphs`] = paragraphs;
  }
}
