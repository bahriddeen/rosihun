import MarkdownIt, { type StateCore, type Token } from 'markdown-it';
import footnote from 'markdown-it-footnote';

import type { BlockKind } from '../books/structure';

/**
 * Turns a chapter's Markdown into the HTML the reader shows, plus the plain text of every block
 * (for the search index and for checks). The only HTML in the Markdown is the writer's own
 * <strong> (every "<" of the text is escaped), so the renderer accepts inline HTML.
 * Quran quotes ﴿…﴾ get `class="quran"` for the Quran font.
 *
 * Each block ends with its permanent ID as ` {#id}`. A small rule of our own moves it onto the block
 * (markdown-it-attrs was tried first: it ignores the ID after an odd number of " marks, and reads
 * `{…}` after bold text as attributes, which would swallow text such as the Quduri's braced hadith).
 */

export type RenderedParagraph = { id: string; kind: BlockKind; text: string; html: string };
export type RenderedChapter = {
  frontMatter: { id: string; title: string };
  /** The whole chapter: every block's HTML in order, then the footnotes. */
  html: string;
  /** Every heading and paragraph: its ID, plain text, and own HTML (e.g. `<p id="…">…</p>`). */
  paragraphs: RenderedParagraph[];
  /** The footnotes section, or null when the chapter has none. */
  notesHtml: string | null;
};

const BLOCK_ID = /[ \t]*\{#([a-z0-9]+(?:-[a-z0-9]+)*)\}$/;

/** Moves the trailing ` {#id}` of every heading and paragraph onto the block as its `id`. */
function blockIds(markdownIt: InstanceType<typeof MarkdownIt>): void {
  markdownIt.core.ruler.push('rosihun_block_ids', (state: StateCore) => {
    state.tokens.forEach((open: Token, i: number) => {
      if (open.type !== 'heading_open' && open.type !== 'paragraph_open') return;
      const inline = state.tokens[i + 1];
      const last = inline?.children?.[inline.children.length - 1];
      if (inline?.type !== 'inline' || last?.type !== 'text') return;
      const match = BLOCK_ID.exec(last.content);
      if (match === null) return;
      open.attrSet('id', match[1] ?? '');
      last.content = last.content.slice(0, match.index);
      inline.content = inline.content.replace(BLOCK_ID, '');
    });
  });
}

const md = new MarkdownIt({ html: true, linkify: false, typographer: false })
  .use(footnote)
  .use(blockIds);

/** The plain text of a block's inline content: no formatting, no footnote marks. */
function inlineText(children: readonly Token[]): string {
  return children
    .map((token) => {
      if (token.type === 'text' || token.type === 'code_inline') return token.content;
      if (token.type === 'softbreak') return ' ';
      if (token.type === 'hardbreak') return '\n';
      return '';
    })
    .join('');
}

const QURAN = /﴿([^﴿﴾<]*)﴾/g;

const wrapQuran = (html: string) => html.replace(QURAN, '<span class="quran">﴿$1﴾</span>');

export function renderChapter(markdown: string): RenderedChapter {
  const front = /^---\nid: ([a-z0-9-]+)\ntitle: (".*")\n---\n/.exec(markdown);
  if (front === null) throw new Error('chapter Markdown has no front matter');
  const frontMatter = { id: front[1] ?? '', title: JSON.parse(front[2] ?? '""') as string };
  const body = markdown.slice(front[0].length);

  const env = {};
  const tokens = md.parse(body, env);
  const render = (from: number, to: number) =>
    wrapQuran(md.renderer.render(tokens.slice(from, to + 1), md.options, env));
  const paragraphs: RenderedParagraph[] = [];
  let notesHtml: string | null = null;

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token === undefined) continue;
    if (token.type === 'footnote_block_open') {
      const close = tokens.findIndex((t, j) => j > i && t.type === 'footnote_block_close');
      if (close === -1) throw new Error(`${frontMatter.id}: unclosed footnotes`);
      notesHtml = render(i, close);
      i = close;
      continue;
    }
    if (token.type !== 'heading_open' && token.type !== 'paragraph_open') {
      throw new Error(
        `${frontMatter.id}: unexpected Markdown block "${token.type}" near "${tokens[i + 1]?.content.slice(0, 40) ?? ''}"`,
      );
    }
    const inline = tokens[i + 1];
    const rawId = token.attrGet('id');
    if (rawId === null) {
      throw new Error(
        `${frontMatter.id}: a block without an ID near "${inline?.content.slice(0, 40) ?? ''}"`,
      );
    }
    const kind: BlockKind = token.type === 'paragraph_open' ? 'p' : (token.tag as BlockKind);
    paragraphs.push({
      id: String(rawId),
      kind,
      text: inlineText(inline?.children ?? []),
      html: render(i, i + 2),
    });
    i += 2;
  }

  const html = paragraphs.map((p) => p.html).join('') + (notesHtml ?? '');
  return { frontMatter, html, paragraphs, notesHtml };
}

/** A simple page (the About pages): HTML only, no IDs needed. */
export function renderPage(markdown: string): string {
  return wrapQuran(md.render(markdown));
}
