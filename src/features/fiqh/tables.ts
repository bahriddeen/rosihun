import type { Lang, Localized } from '@/content/schema/common';

const ARABIC_LETTER = /[ء-يٮ-ۓۺ-ۿ]/u;
/** An Arabic run at the end of a title: Arabic letters, marks and spaces (e.g. "Tuya الإبل"). */
const TRAILING_ARABIC = /\s+([؀-ۿ][؀-ۿ\s]*)$/u;

/**
 * A table title for the UI language: the Latin titles end with the Arabic name ("Tuya الإبل"), which
 * the design shows on the side in Naskh. In the Arabic UI the Arabic title stands alone.
 */
export function splitTitle(
  title: Localized | null,
  lang: Lang,
): { main: string | null; arabic: string | null } {
  if (title === null) return { main: null, arabic: null };
  if (lang === 'ar') return { main: title.ar, arabic: null };
  const text = title[lang];
  const match = TRAILING_ARABIC.exec(text);
  if (!match || match[1] === undefined) return { main: text, arabic: null };
  return { main: text.slice(0, match.index).trim(), arabic: match[1].trim() };
}

/** Whether a cell reads right to left: its first letter (after emoji, digits, marks) is Arabic. */
export function isArabicCell(text: string): boolean {
  const firstLetter = /[\p{L}]/u.exec(text);
  return firstLetter !== null && ARABIC_LETTER.test(firstLetter[0]);
}

type Cell = Localized;
const sameCell = (a: Cell | undefined, b: Cell | undefined) =>
  a !== undefined && b !== undefined && a.uz === b.uz && a.tr === b.tr && a.ar === b.ar;
const isEmptyRow = (row: readonly Cell[]) =>
  row.every((cell) => cell.uz.trim() === '' && cell.tr.trim() === '' && cell.ar.trim() === '');

/**
 * The source sets one long table in two halves side by side (header "Soni, Beriladi, Soni, Beriladi").
 * The design shows it as one list: the right half continues below the left. Other tables are unchanged.
 */
export function unfoldRepeatedColumns(
  header: readonly Cell[] | null,
  rows: readonly (readonly Cell[])[],
): { header: readonly Cell[] | null; rows: readonly (readonly Cell[])[] } {
  const half = (header?.length ?? 0) / 2;
  const repeated =
    header !== null &&
    Number.isInteger(half) &&
    half >= 2 &&
    header.slice(0, half).every((cell, i) => sameCell(cell, header[half + i]));
  if (!repeated) return { header, rows };
  const left = rows.map((row) => row.slice(0, half));
  const right = rows.map((row) => row.slice(half, half * 2)).filter((row) => !isEmptyRow(row));
  return { header: header.slice(0, half), rows: [...left, ...right] };
}
