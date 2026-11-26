import type { Lang } from '@/content/schema/common';
import { toNewUzbek } from '@/content/text/uzbek';

/**
 * The client's question makers write a little HTML: <b> for emphasis, <span class="ar"> for Arabic
 * quotes, and a <div class="fam"> family picture made of emoji. Our screens style text the app's own way,
 * so the HTML becomes plain text parts that only say what they are: bold, Arabic or a figure.
 * Uzbek is converted to the new letters (Arabic parts are left alone).
 */

export type TextPart = { text: string; bold?: true; arabic?: true; figure?: true };
export type RichText = TextPart[];

type Mark = 'bold' | 'arabic' | 'figure' | 'other';

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};
const VOID_TAGS = new Set(['br', 'hr', 'img', 'input', 'wbr']);
const TOKEN = /<(\/?)([a-z][a-z0-9]*)\b([^>]*)>|([^<]+|<)/gi;

function decode(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity: string, name: string) => {
    if (/^#x/i.test(name)) return String.fromCodePoint(parseInt(name.slice(2), 16));
    if (name.startsWith('#')) return String.fromCodePoint(Number(name.slice(1)));
    return ENTITIES[name.toLowerCase()] ?? entity;
  });
}

function markOf(tag: string, attrs: string): Mark {
  if (tag === 'b' || tag === 'strong') return 'bold';
  if (tag === 'span' && /class="ar"/.test(attrs)) return 'arabic';
  if (tag === 'div' && /class="fam"/.test(attrs)) return 'figure';
  return 'other';
}

const sameMarks = (a: TextPart, b: TextPart) =>
  a.bold === b.bold && a.arabic === b.arabic && a.figure === b.figure;

export function toRichText(html: string, lang: Lang): RichText {
  const parts: RichText = [];
  const open: Mark[] = [];
  const push = (text: string) => {
    const part: TextPart = { text };
    if (open.includes('bold')) part.bold = true;
    if (open.includes('arabic')) part.arabic = true;
    if (open.includes('figure')) part.figure = true;
    const last = parts[parts.length - 1];
    if (last !== undefined && sameMarks(last, part)) last.text += text;
    else parts.push(part);
  };
  for (const [, closing, tag, attrs = '', text] of html.matchAll(TOKEN)) {
    if (text !== undefined) push(decode(text));
    else if (tag !== undefined) {
      const name = tag.toLowerCase();
      if (name === 'br') push('\n');
      else if (closing === '/') open.pop();
      else if (!VOID_TAGS.has(name) && !attrs.endsWith('/')) open.push(markOf(name, attrs));
    }
  }
  const first = parts[0];
  const last = parts[parts.length - 1];
  if (first !== undefined) first.text = first.text.trimStart();
  if (last !== undefined) last.text = last.text.trimEnd();
  return parts
    .filter((part) => part.text !== '')
    .map((part) =>
      lang === 'uz' && part.arabic !== true ? { ...part, text: toNewUzbek(part.text).text } : part,
    );
}

/** The text without its marks, e.g. for accessibility labels and comparisons. */
export function plainText(parts: RichText): string {
  return parts.map((part) => part.text).join('');
}
