import type { Lang } from '../../../src/content/schema/common';
import type { FiqhChapter } from '../../../src/content/schema/fiqh';
import type { RefPage } from './refTables';

/**
 * Gaps found in the client's quiz apps, filled in by the build and listed in the review report so the
 * client can confirm them (or fix the source, after which the fill-in is reported as no longer needed).
 * Only the client's own wording from elsewhere in the same app is used.
 */
export type TableFix = {
  chapter: FiqhChapter;
  lang: Lang;
  table: number;
  header: string[];
  why: string;
  /** Who confirmed the filled-in words, and when; unconfirmed fixes are listed as "please confirm". */
  confirmed?: string;
};

export const TABLE_FIXES: readonly TableFix[] = [
  {
    chapter: 'zakat',
    lang: 'ar',
    table: 2,
    // «العدد» as in the app's Arabic camel table; «عند الصاحبين» is the app's own Arabic for "İmameyn'e göre".
    header: ['العدد', 'عند الصاحبين'],
    confirmed: 'the owner on 26 Nov 2026',
    why: 'the Arabic cow table has no header row (Turkish: "Adet | İmameyn\'e göre")',
  },
  {
    chapter: 'zakat',
    lang: 'uz',
    table: 3,
    // The same words as the app's Uzbek camel table header.
    header: ['Soni', 'Beriladi'],
    confirmed: 'the owner on 26 Nov 2026',
    why: 'the Uzbek sheep table has no header row (Turkish: "Adet | Verilecek")',
  },
  {
    chapter: 'zakat',
    lang: 'ar',
    table: 3,
    // «العدد» as in the app's Arabic camel table; «الواجب إخراجه» chosen by the owner (26 Nov 2026).
    header: ['العدد', 'الواجب إخراجه'],
    confirmed: 'the owner on 26 Nov 2026',
    why: 'the Arabic sheep table has no header row (Turkish: "Adet | Verilecek")',
  },
  {
    chapter: 'fasting',
    lang: 'uz',
    table: 4,
    // "kishi" as in the app's Uzbek hilal note; "Hukm" as in its Uzbek table 3 header.
    header: ['Kishi', 'Hukm'],
    confirmed: 'the owner on 26 Nov 2026',
    why: 'the Uzbek "excuse holders" table has no header row (Turkish: "Kişi | Hüküm")',
  },
  {
    chapter: 'fasting',
    lang: 'ar',
    table: 4,
    // «صاحب العذر» from the table's own Arabic title «أصحاب الأعذار»; «الحكم» as in its Arabic table 3 header.
    header: ['صاحب العذر', 'الحكم'],
    confirmed: 'the owner on 26 Nov 2026',
    why: 'the Arabic "excuse holders" table has no header row (Turkish: "Kişi | Hüküm")',
  },
];

/** Applies the fixes for `chapter` to its parsed pages; returns the notes for the review report. */
export function applyTableFixes(
  chapter: FiqhChapter,
  pages: Record<Lang, RefPage>,
  fixes: readonly TableFix[] = TABLE_FIXES,
): string[] {
  const notes: string[] = [];
  for (const fix of fixes.filter((f) => f.chapter === chapter)) {
    const status = fix.confirmed === undefined ? 'please confirm' : `confirmed by ${fix.confirmed}`;
    const table = pages[fix.lang].tables[fix.table - 1];
    const at = `${chapter} table ${fix.table} (${fix.lang})`;
    if (table === undefined) throw new Error(`${at}: the table to fix does not exist`);
    if (table.header !== null) {
      notes.push(
        `${at}: the source now has this header; remove the fix from scripts/content/fiqh/tableFixes.ts`,
      );
      continue;
    }
    table.header = [...fix.header];
    notes.push(
      `${at}: ${fix.why} — filled in by the build, ${status}: ${fix.header.join(' | ')}`,
    );
  }
  return notes;
}
