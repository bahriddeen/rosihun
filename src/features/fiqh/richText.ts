import type { Lang } from '@/content/schema/common';
import { decodeEntities } from '@/content/text/html';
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

const VOID_TAGS = new Set(['br', 'hr', 'img', 'input', 'wbr']);
const TOKEN = /<(\/?)([a-z][a-z0-9]*)\b([^>]*)>|([^<]+|<)/gi;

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
    if (text !== undefined) push(decodeEntities(text));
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

const ARABIC = '\\u0600-\\u06FF\\u0750-\\u077F\\u08A0-\\u08FF\\uFB50-\\uFDFF\\uFE70-\\uFEFF';
const ARABIC_RUN = new RegExp(`[${ARABIC}]+(?:\\s+[${ARABIC}]+)*`, 'g');

/** Plain content text (a flashcard) with its Arabic words marked, so they can be set in Naskh. */
export function markArabic(text: string): RichText {
  const parts: RichText = [];
  let at = 0;
  for (const match of text.matchAll(ARABIC_RUN)) {
    if (match.index > at) parts.push({ text: text.slice(at, match.index) });
    parts.push({ text: match[0], arabic: true });
    at = match.index + match[0].length;
  }
  if (at < text.length) parts.push({ text: text.slice(at) });
  return parts;
}
