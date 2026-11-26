import mammoth from 'mammoth';

import { cleanText } from '../../../src/content/text/clean';

/**
 * Reads a Word file into a simple list of paragraphs, keeping only what the content needs:
 * the Word style (Balk1, Balk2, KonuBal …), bold text and footnotes.
 * Uses mammoth's document tree (`transformDocument`), read before mammoth turns it into HTML.
 * Tables (the answer keys of some question books) are read cell by cell, row by row, and their
 * paragraphs are marked `inTable`. Images stop the build unless the caller passes `images: 'skip'`
 * (the About pages carry only the logo, which the app has as SVG); skipped images are counted.
 */

export type DocxInline =
  { kind: 'text'; text: string; bold: boolean } | { kind: 'note'; text: string };
export type DocxBlock = { style: string | null; inlines: DocxInline[]; inTable: boolean };
export type ReadDocxOptions = { images?: 'reject' | 'skip' };

/** Counts images skipped with `images: 'skip'`. */
type ReadState = { notes: MammothNotes; images: 'reject' | 'skip'; skippedImages: number };

/** The parts of mammoth's (untyped) document tree this reader uses. */
type MammothElement = {
  type: string;
  children?: unknown[];
  body?: unknown[];
  value?: string;
  isBold?: boolean;
  styleId?: string | null;
  noteType?: string;
  noteId?: string;
  breakType?: string;
};
type MammothNotes = {
  resolve(reference: { noteType?: string; noteId?: string }): MammothElement | null;
};
type MammothDocument = MammothElement & { notes: MammothNotes };

function isElement(value: unknown): value is MammothElement {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { type?: unknown }).type === 'string'
  );
}

function children(element: MammothElement): MammothElement[] {
  return (element.children ?? []).filter(isElement);
}

/** Plain text of note bodies and other nested elements. */
function plainText(elements: readonly MammothElement[]): string {
  return elements
    .map((element) => {
      if (element.type === 'text') return element.value ?? '';
      if (element.type === 'tab') return ' ';
      if (element.type === 'break') return element.breakType === 'line' ? '\n' : ' ';
      const text = plainText(children(element));
      return element.type === 'paragraph' ? `${text}\n` : text;
    })
    .join('');
}

function collectInlines(
  element: MammothElement,
  bold: boolean,
  state: ReadState,
  where: string,
  out: DocxInline[],
): void {
  for (const child of children(element)) {
    switch (child.type) {
      case 'run':
        collectInlines(child, child.isBold === true, state, where, out);
        break;
      case 'text':
        out.push({ kind: 'text', text: child.value ?? '', bold });
        break;
      case 'tab':
        out.push({ kind: 'text', text: ' ', bold });
        break;
      case 'break':
        out.push({ kind: 'text', text: child.breakType === 'line' ? '\n' : ' ', bold });
        break;
      case 'noteReference': {
        const note = state.notes.resolve({ noteType: child.noteType, noteId: child.noteId });
        if (note === null) throw new Error(`${where}: footnote ${child.noteId ?? '?'} has no text`);
        out.push({ kind: 'note', text: cleanText(plainText((note.body ?? []).filter(isElement))) });
        break;
      }
      case 'image':
        rejectOrSkipImage(state, where);
        break;
      case 'bookmarkStart':
      case 'commentReference':
      case 'checkbox':
        break;
      default:
        collectInlines(child, bold, state, where, out);
    }
  }
}

function rejectOrSkipImage(state: ReadState, where: string): void {
  if (state.images === 'reject') {
    throw new Error(`${where}: contains an image, which this content does not support`);
  }
  state.skippedImages++;
}

/** Joins neighbouring text pieces with the same weight; spaces join whatever comes before them. */
function mergeInlines(inlines: readonly DocxInline[]): DocxInline[] {
  const merged: DocxInline[] = [];
  for (const inline of inlines) {
    const last = merged[merged.length - 1];
    if (
      inline.kind === 'text' &&
      last?.kind === 'text' &&
      (last.bold === inline.bold || inline.text.trim() === '')
    ) {
      merged[merged.length - 1] = { ...last, text: last.text + inline.text };
    } else if (inline.kind === 'note' || inline.text !== '') {
      merged.push(inline);
    }
  }
  return merged;
}

export async function readDocx(
  path: string,
  options: ReadDocxOptions = {},
): Promise<{ blocks: DocxBlock[]; skippedImages: number }> {
  const captured: { root: MammothDocument | null } = { root: null };
  const result = await mammoth.convertToHtml(
    { path },
    {
      transformDocument: (document: unknown) => {
        captured.root = document as MammothDocument;
        return document;
      },
    },
  );
  const errors = result.messages.filter((m) => m.type === 'error');
  if (errors.length > 0) throw new Error(`${path}: ${errors.map((e) => e.message).join('; ')}`);
  const document = captured.root;
  if (document === null) throw new Error(`${path}: mammoth returned no document`);

  const state: ReadState = {
    notes: document.notes,
    images: options.images ?? 'reject',
    skippedImages: 0,
  };
  const blocks: DocxBlock[] = [];
  const visit = (element: MammothElement, inTable: boolean): void => {
    const where = `${path} block ${blocks.length}`;
    if (element.type === 'paragraph') {
      const inlines: DocxInline[] = [];
      collectInlines(element, false, state, where, inlines);
      blocks.push({ style: element.styleId ?? null, inlines: mergeInlines(inlines), inTable });
    } else if (
      element.type === 'table' ||
      element.type === 'tableRow' ||
      element.type === 'tableCell'
    ) {
      for (const child of children(element)) visit(child, true);
    } else if (element.type === 'image') {
      rejectOrSkipImage(state, where);
    } else {
      throw new Error(`${where}: is a ${element.type}; only paragraphs and tables are supported`);
    }
  };
  for (const element of children(document)) visit(element, false);
  return { blocks, skippedImages: state.skippedImages };
}

/** The cleaned plain text of a paragraph, without its footnotes. */
export function blockText(block: DocxBlock): string {
  return cleanText(block.inlines.map((i) => (i.kind === 'text' ? i.text : '')).join(''));
}
