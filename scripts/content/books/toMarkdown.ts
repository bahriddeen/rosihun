import type { DocxInline } from '../lib/readDocx';
import type { BlockKind } from './structure';

/**
 * Writes one reading chapter as Markdown: front matter, then one block per paragraph, each ending
 * with its permanent ID (` {#id}`, moved onto the block when rendered), bold as `<strong>…</strong>`, footnotes as `[^n]`.
 */

export type MarkdownBlock = { id: string; kind: BlockKind; inlines: DocxInline[] };
export type MarkdownChapter = { id: string; title: string; blocks: MarkdownBlock[] };

const HEADING: Record<BlockKind, string> = { h1: '# ', h2: '## ', h3: '### ', p: '' };

/** Escapes everything Markdown would otherwise read as formatting (braces too, so text can never look like an ID). */
export function escapeMarkdown(text: string): string {
  return text
    .replace(/[\\*_[\]{}<>`#|~&]/g, (c) => `\\${c}`)
    .replace(/^(\d+)([.)])/gm, '$1\\$2')
    .replace(/^([-+=>])/gm, '\\$1');
}

/**
 * Bold is written as <strong>…</strong>, not **…**: al-Lubab bolds quoted words glued to a letter before
 * a bracket («وَ**(…)**»), where Markdown does not read ** as bold. Text can never contain a real tag,
 * because escapeMarkdown escapes every "<". Spaces at either end stay outside the tags.
 */
function bold(text: string): string {
  const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(text);
  const [, lead = '', core = '', trail = ''] = match ?? [];
  return core === '' ? text : `${lead}<strong>${core}</strong>${trail}`;
}

/** A paragraph's inline content as Markdown; footnote texts are appended to `notes` and referenced as `[^n]`. */
export function inlinesToMarkdown(inlines: readonly DocxInline[], notes: string[]): string {
  const text = inlines
    .map((inline) => {
      if (inline.kind === 'note') {
        notes.push(inline.text);
        return `[^${notes.length}]`;
      }
      const escaped = escapeMarkdown(inline.text);
      return inline.bold ? bold(escaped) : escaped;
    })
    .join('')
    .replace(/[ \t]+/g, ' ')
    .trim();
  // A line break inside a paragraph (poetry, lists in the source) is a Markdown hard break.
  return text.replace(/ *\n */g, '\\\n');
}

export function chapterMarkdown(chapter: MarkdownChapter): string {
  const notes: string[] = [];
  const lines = ['---', `id: ${chapter.id}`, `title: ${JSON.stringify(chapter.title)}`, '---', ''];
  for (const block of chapter.blocks) {
    lines.push(
      `${HEADING[block.kind]}${inlinesToMarkdown(block.inlines, notes)} {#${block.id}}`,
      '',
    );
  }
  notes.forEach((note, index) =>
    lines.push(`[^${index + 1}]: ${escapeMarkdown(note).replace(/\n/g, ' ')}`, ''),
  );
  return lines.join('\n');
}
