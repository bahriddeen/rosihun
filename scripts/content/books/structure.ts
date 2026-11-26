import { normalizeArabic } from '../../../src/content/text/arabic';
import { blockText, type DocxBlock, type DocxInline } from '../lib/readDocx';

/**
 * Finds the chapters (kitabs) and headings of each book. Each book marks them differently:
 * - Quduri: Word heading 1 = kitab, heading 2 = bab (in braces). Nine bab headings under al-Buyuʻ
 *   are wrongly at level 1; they become level 2.
 * - al-Jawhara (Shamela export, no Word headings): a whole paragraph in square brackets is a heading,
 *   `[كتاب …]` = kitab, `[باب …]` = level 2, anything else (`[مسألة]`, `[شروط …]`) = level 3.
 *   The first kitab line has no brackets. `(كتاب …)` lines are the quoted Quduri text, not headings.
 *   The Shamela details before the first heading go to `source`.
 * - al-Lubab: Word heading 1 = kitab, 2 = bab, 3 = sub-heading. Footnotes are kept.
 * Text before the first kitab becomes a front-matter chapter.
 */

export type BookKey = 'quduri' | 'jawhara' | 'lubab';
export type BlockKind = 'h1' | 'h2' | 'h3' | 'p';
export type StructBlock = { kind: BlockKind; inlines: DocxInline[] };
/** A kitab; `blocks[0]` is always its own title, as `h1`. */
export type Kitab = { title: string; front: boolean; blocks: StructBlock[] };
export type BookStructure = { source: string[]; kitabs: Kitab[] };

type Wrap = readonly [open: string, close: string];
/** What a paragraph is; for headings, `text` is the plain title and `wrap` the brackets around it in the source. */
type Role = { kind: 'kitab' | 'h2' | 'h3' | 'p' | 'source'; text?: string; wrap?: Wrap };

function isWrapped(text: string, [open, close]: Wrap): boolean {
  const trimmed = text.trim();
  return trimmed.startsWith(open) && trimmed.endsWith(close);
}

function stripWrapping(text: string, wrap: Wrap): string {
  return isWrapped(text, wrap) ? text.trim().slice(1, -1).trim() : text.trim();
}

type TextInline = Extract<DocxInline, { kind: 'text' }>;

/** Removes the brackets from the first and last text pieces, keeping bold runs and footnotes. */
function stripInlineWrapping(inlines: readonly DocxInline[], wrap: Wrap | undefined): DocxInline[] {
  if (wrap === undefined) return [...inlines];
  const [open, close] = wrap;
  const out = inlines.map((i) => ({ ...i }));
  const texts = out.filter((i): i is TextInline => i.kind === 'text');
  const first = texts[0];
  const last = texts[texts.length - 1];
  if (first !== undefined) first.text = first.text.trimStart().replace(open, '').trimStart();
  if (last !== undefined) {
    const trimmed = last.text.trimEnd();
    last.text = (trimmed.endsWith(close) ? trimmed.slice(0, -close.length) : trimmed).trimEnd();
  }
  return out.filter((i) => i.kind === 'note' || i.text !== '');
}

const BRACES: Wrap = ['{', '}'];
const SQUARE: Wrap = ['[', ']'];

function startsWithWord(text: string, word: string): boolean {
  const normalized = normalizeArabic(text);
  return normalized === word || normalized.startsWith(`${word} `);
}

function quduriRole(block: DocxBlock, text: string): Role {
  if (block.style === 'Balk1')
    return startsWithWord(text, 'باب') ? { kind: 'h2', text } : { kind: 'kitab', text };
  if (block.style === 'Balk2') {
    const wrap = isWrapped(text, BRACES) ? BRACES : undefined;
    return { kind: 'h2', text: stripWrapping(text, BRACES), wrap };
  }
  return { kind: 'p' };
}

function jawharaRole(text: string, seenHeading: boolean, seenKitab: boolean): Role {
  if (/^\[[^\]]+\]$/.test(text)) {
    const inner = stripWrapping(text, SQUARE);
    if (startsWithWord(inner, 'كتاب')) return { kind: 'kitab', text: inner, wrap: SQUARE };
    return { kind: startsWithWord(inner, 'باب') ? 'h2' : 'h3', text: inner, wrap: SQUARE };
  }
  // The first kitab heading of the Shamela export has no brackets: «كِتَابُ الطَّهَارَةِ».
  if (!seenKitab && /^كتاب \S+$/.test(normalizeArabic(text)) && !text.startsWith('(')) {
    return { kind: 'kitab', text };
  }
  return seenHeading ? { kind: 'p' } : { kind: 'source' };
}

function lubabRole(block: DocxBlock, text: string): Role {
  if (block.style === 'Balk1') return { kind: 'kitab', text };
  if (block.style === 'Balk2') return { kind: 'h2', text };
  if (block.style === 'Balk3') return { kind: 'h3', text };
  return { kind: 'p' };
}

export function detectStructure(book: BookKey, blocks: readonly DocxBlock[]): BookStructure {
  const source: string[] = [];
  const kitabs: Kitab[] = [];
  let seenHeading = false;
  let seenKitab = false;

  blocks.forEach((block, index) => {
    if (block.inTable)
      throw new Error(`${book} block ${index}: books are not expected to contain a table`);
    const text = blockText(block);
    const hasNote = block.inlines.some((i) => i.kind === 'note');
    if (text === '' && !hasNote) return;

    const role =
      book === 'quduri'
        ? quduriRole(block, text)
        : book === 'jawhara'
          ? jawharaRole(text, seenHeading, seenKitab)
          : lubabRole(block, text);

    if (role.kind === 'source') {
      source.push(text);
      return;
    }
    if (role.kind === 'p' && kitabs.length === 0) {
      throw new Error(
        `${book} block ${index}: text before the first heading: "${text.slice(0, 60)}"`,
      );
    }
    seenHeading = true;
    // A kitab heading starts a chapter; so does any heading before the first kitab (front matter).
    if (role.kind === 'kitab' || kitabs.length === 0) {
      const title = role.text ?? text;
      const isKitab = role.kind === 'kitab' && startsWithWord(title, 'كتاب');
      kitabs.push({
        title,
        front: !isKitab && !seenKitab,
        blocks: [{ kind: 'h1', inlines: stripInlineWrapping(block.inlines, role.wrap) }],
      });
      seenKitab ||= isKitab;
      return;
    }
    const kitab = kitabs[kitabs.length - 1];
    if (kitab === undefined) return;
    if (role.kind === 'h2' || role.kind === 'h3') {
      kitab.blocks.push({
        kind: role.kind,
        inlines: stripInlineWrapping(block.inlines, role.wrap),
      });
    } else {
      kitab.blocks.push({
        kind: 'p',
        inlines: book === 'jawhara' ? block.inlines.map(markQuranInline) : block.inlines,
      });
    }
  });

  return { source, kitabs };
}

/** al-Jawhara writes Quran quotes as `{…}` followed by a citation like `[البقرة: 255]`. */
export function markQuran(text: string): string {
  return text.replace(
    /\{([^{}]+)\}(\s*\[[^\]\d٠-٩]{2,30}:\s*[\d٠-٩]+(?:\s*[-–]\s*[\d٠-٩]+)?\])/g,
    '﴿$1﴾$2',
  );
}

function markQuranInline(inline: DocxInline): DocxInline {
  return inline.kind === 'text' ? { ...inline, text: markQuran(inline.text) } : inline;
}

function blockLength(block: StructBlock): number {
  return block.inlines.reduce((sum, i) => sum + i.text.length, 0);
}

/** Groups blocks into sections, each starting at a block of `kind` (the first section may not). */
function sectionsAt<T extends StructBlock>(blocks: readonly T[], kind: BlockKind | null): T[][] {
  const sections: T[][] = [];
  for (const block of blocks) {
    const current = sections[sections.length - 1];
    if (current === undefined || kind === null || block.kind === kind) sections.push([block]);
    else current.push(block);
  }
  return sections;
}

const sectionLength = (blocks: readonly StructBlock[]) =>
  blocks.reduce((sum, b) => sum + blockLength(b), 0);

/** Split points, best first: bab headings, then sub-headings, then any paragraph. */
const SPLIT_LEVELS: readonly (BlockKind | null)[] = ['h2', 'h3', null];

/**
 * Splits a long kitab into reading parts of at most `maxChars` characters, so each reader page stays
 * fast (docs/PLAN.md §7.4). It splits at bab headings; a bab that is still too long is split at its
 * sub-headings, and then between paragraphs. A single paragraph longer than `maxChars` stays whole.
 */
export function splitParts<T extends StructBlock>(
  blocks: readonly T[],
  maxChars: number,
  level = 0,
): T[][] {
  const kind = SPLIT_LEVELS[level];
  if (kind === undefined || sectionLength(blocks) <= maxChars) return [[...blocks]];
  const parts: T[][] = [];
  let size = 0;
  for (const section of sectionsAt(blocks, kind)) {
    const length = sectionLength(section);
    const pieces = length > maxChars ? splitParts(section, maxChars, level + 1) : [section];
    for (const piece of pieces) {
      const pieceLength = sectionLength(piece);
      const current = parts[parts.length - 1];
      if (current === undefined || size + pieceLength > maxChars) {
        parts.push([...piece]);
        size = pieceLength;
      } else {
        current.push(...piece);
        size += pieceLength;
      }
    }
  }
  return parts;
}
