import { LANGS } from '../../../src/content/schema/common';
import type { BuildContext } from '../context';
import { escapeMarkdown, inlinesToMarkdown } from '../books/toMarkdown';
import { blockText, readDocx } from '../lib/readDocx';
import { SOURCES } from '../paths';

const HEADING: Record<string, string> = { KonuBal: '# ', Balk1: '# ', Balk2: '## ', Balk3: '### ' };

/** Pages step: "Biz kimiz" (Who we are) → `content/pages/about.<lang>.md`. The logo images are skipped. */
export async function buildPages(ctx: BuildContext): Promise<void> {
  for (const lang of LANGS) {
    const { blocks, skippedImages } = await readDocx(ctx.useSource(SOURCES.about[lang]), {
      images: 'skip',
    });
    const lines: string[] = [];
    for (const block of blocks) {
      if (block.inTable) throw new Error(`about.${lang}: tables are not supported`);
      const notes: string[] = [];
      const heading = HEADING[block.style ?? ''];
      const text =
        heading === undefined
          ? inlinesToMarkdown(block.inlines, notes)
          : escapeMarkdown(blockText(block));
      if (notes.length > 0) throw new Error(`about.${lang}: footnotes are not supported`);
      if (text === '') continue;
      lines.push(`${heading ?? ''}${lang === 'uz' ? ctx.uzbek(text, 'about.uz') : text}`, '');
    }
    ctx.writer.writeText(`pages/about.${lang}.md`, lines.join('\n'));
    ctx.counts[`pages.about.${lang}.images-skipped`] = skippedImages;
  }
}
