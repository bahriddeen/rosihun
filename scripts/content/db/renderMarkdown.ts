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

export type RenderedChapter = {
  frontMatter: { id: string; title: string };
  html: string;
  paragraphs: { id: string; kind: BlockKind; text: string }[];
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

export function renderChapter(markdown: string): RenderedChapter {
  const front = /^---\nid: ([a-z0-9-]+)\ntitle: (".*")\n---\n/.exec(markdown);
  if (front === null) throw new Error('chapter Markdown has no front matter');
  const frontMatter = { id: front[1] ?? '', title: JSON.parse(front[2] ?? '""') as string };
  const body = markdown.slice(front[0].length);

  const env = {};
  const tokens = md.parse(body, env);
  const paragraphs: RenderedChapter['paragraphs'] = [];
  let insideFootnotes = 0;
  tokens.forEach((token, index) => {
    if (token.type === 'footnote_block_open') insideFootnotes++;
    if (token.type === 'footnote_block_close') insideFootnotes--;
    if (insideFootnotes > 0 || (token.type !== 'heading_open' && token.type !== 'paragraph_open'))
      return;
    const rawId = token.attrGet('id');
    const id = rawId === null ? null : String(rawId);
    if (id === null)
      throw new Error(
        `${frontMatter.id}: a block without an ID near "${tokens[index + 1]?.content.slice(0, 40) ?? ''}"`,
      );
    const kind: BlockKind = token.type === 'paragraph_open' ? 'p' : (token.tag as BlockKind);
    paragraphs.push({ id, kind, text: inlineText(tokens[index + 1]?.children ?? []) });
  });

  const html = md.renderer
    .render(tokens, md.options, env)
    .replace(QURAN, '<span class="quran">﴿$1﴾</span>');
  return { frontMatter, html, paragraphs };
}
