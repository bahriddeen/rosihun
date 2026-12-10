import { LANGS, type Lang } from '../../../src/content/schema/common';
import {
  type FiqhChapter,
  FIQH_FILES,
  FIQH_ITEM_SCHEMAS,
  type FiqhKind,
  type FiqhTables,
  FiqhTablesSchema,
  ResourcesTabSchema,
} from '../../../src/content/schema/fiqh';
import { normalizeArabic } from '../../../src/content/text/arabic';
import type { BuildContext } from '../context';
import { assignIds, finishIds } from '../lib/ids';
import { prepareFiqhFields } from '../lib/uzbekFields';
import { SOURCES } from '../paths';
import { readChapterSheets, SHEET_KINDS } from './buildFiqhExcel';
import { fastingConcepts, fastingMatching, fastingSorting } from './fastingItems';
import type { FiqhRecord } from './fiqhRows';
import { loadQuizApp, type QuizApp } from './loadQuizApp';
import { type MergedRefPage, mergeRefPages, parseRefHtml, type RefPage } from './refTables';
import type { Sheet } from './readSheets';
import { applyTableFixes } from './tableFixes';

const CHAPTERS: readonly FiqhChapter[] = ['zakat', 'najasat', 'fasting'];
const pad = (n: number, width: number) => String(n).padStart(width, '0');

/** The reference page of an app, in one language: Zakat and Fasting keep it in the UI script, Najasat builds it. */
function refHtml(app: QuizApp, chapter: FiqhChapter, lang: Lang): string {
  if (chapter === 'najasat') {
    app.setLang(lang);
    return app.call('refHTML') as string;
  }
  const html = (app.ui.REF as Record<string, string> | undefined)?.[lang];
  if (html === undefined) throw new Error(`${chapter}: the app has no ${lang} reference page`);
  return html;
}

/** Leading emoji and spaces, as the rulings table puts icons before each issue. */
const stripIcon = (text: string) => text.replace(/^[\p{Extended_Pictographic}\u200D\uFE0F\s]+/u, '');

/**
 * Compares the Najasat rulings table from the HTML app with the spreadsheet's rulings sheet, cell by cell,
 * and returns the differences (Q7: the app is the source; the sheet is a check).
 */
export function compareRulings(
  table: MergedRefPage['tables'][number],
  sheets: Record<Lang, Sheet>,
): string[] {
  const differences: string[] = [];
  for (const lang of LANGS) {
    const sheet = sheets[lang];
    if (sheet.rows.length !== table.rows.length) {
      differences.push(
        `${lang}: ${table.rows.length} rows in the app, ${sheet.rows.length} in the spreadsheet`,
      );
      continue;
    }
    table.rows.forEach((row, r) => {
      row.forEach((cell, c) => {
        const app = c === 0 ? stripIcon(cell[lang]) : cell[lang];
        const excel = sheet.rows[r]?.cells[c] ?? '';
        const equal =
          lang === 'ar' ? normalizeArabic(app) === normalizeArabic(excel) : app === excel;
        if (!equal)
          differences.push(
            `${lang} row ${r + 1} column ${c + 1}: app "${app}" / spreadsheet "${excel}"`,
          );
      });
    });
  }
  return differences;
}

function writeItems<K extends FiqhKind>(
  ctx: BuildContext,
  chapter: FiqhChapter,
  kind: K,
  records: FiqhRecord<K>[],
  idText: (record: FiqhRecord<K>) => string,
): number {
  const { ids, report } = assignIds(
    ctx.lock,
    `${chapter}:${kind}`,
    (n) => `${chapter}-${kind}-${pad(n, 3)}`,
    records.map(idText),
  );
  finishIds([report]);
  ctx.reports.ids.push(report);
  const items = records.map((record, i) => {
    const id = ids[i] ?? '';
    return FIQH_ITEM_SCHEMAS[kind].parse(
      prepareFiqhFields({ id, ...record }, (t) => ctx.uzbek(t, id)),
    );
  });
  ctx.writer.writeJson(`fiqh/${chapter}/${FIQH_FILES[kind]}.json`, items);
  ctx.counts[`fiqh.${chapter}.${FIQH_FILES[kind]}`] = items.length;
  return items.length;
}

/** Fiqh step 2: the HTML quiz apps → reference tables (all chapters), Fasting's exercises, the Resources tab. */
export async function buildFiqhHtml(ctx: BuildContext): Promise<void> {
  const tablesByChapter = new Map<FiqhChapter, FiqhTables>();
  for (const chapter of CHAPTERS) {
    const app = loadQuizApp(
      ctx.useSource(SOURCES.quizApps[chapter]),
      chapter === 'najasat' ? [] : ['REF'],
    );
    const pages = {} as Record<Lang, RefPage>;
    for (const lang of LANGS)
      pages[lang] = parseRefHtml(refHtml(app, chapter, lang), `${chapter} tables (${lang})`);
    ctx.reports.notes.push(...applyTableFixes(chapter, pages));
    const merged = mergeRefPages(pages, `${chapter} tables`);
    const { ids, report } = assignIds(
      ctx.lock,
      `${chapter}:tables`,
      (n) => `${chapter}-table-${pad(n, 2)}`,
      merged.tables.map((t) => t.title?.ar ?? t.header?.map((h) => h.ar).join(' | ') ?? ''),
    );
    finishIds([report]);
    ctx.reports.ids.push(report);
    const doc = FiqhTablesSchema.parse(
      prepareFiqhFields(
        { chapter, ...merged, tables: merged.tables.map((t, i) => ({ id: ids[i] ?? '', ...t })) },
        (t) => ctx.uzbek(t, `${chapter} tables`),
      ),
    );
    ctx.writer.writeJson(`fiqh/${chapter}/tables.json`, doc);
    ctx.counts[`fiqh.${chapter}.tables`] = doc.tables.length;
    tablesByChapter.set(chapter, doc);

    if (chapter === 'najasat') {
      const sheets = await readChapterSheets(ctx, 'najasat');
      const index = SHEET_KINDS.najasat.indexOf('rulings');
      const rulings = { uz: sheets.uz[index], tr: sheets.tr[index], ar: sheets.ar[index] };
      const table = merged.tables[0];
      if (
        table === undefined ||
        rulings.uz === undefined ||
        rulings.tr === undefined ||
        rulings.ar === undefined
      ) {
        throw new Error('najasat: the rulings table or sheet is missing');
      }
      for (const difference of compareRulings(table, {
        uz: rulings.uz,
        tr: rulings.tr,
        ar: rulings.ar,
      })) {
        ctx.reports.notes.push(`Najasat rulings table vs spreadsheet — ${difference}`);
      }
    }

    if (chapter === 'fasting') {
      const { questions, flashcards } = fastingConcepts(app);
      writeItems(
        ctx,
        'fasting',
        'question',
        questions,
        (r) => `${r.text.ar} | ${r.options.ar.join(' | ')}`,
      );
      writeItems(ctx, 'fasting', 'flashcard', flashcards, (r) => r.front.ar);
      writeItems(
        ctx,
        'fasting',
        'matching',
        fastingMatching(app),
        (r) => `${r.set.ar} | ${r.left.ar}`,
      );
      writeItems(
        ctx,
        'fasting',
        'sorting',
        fastingSorting(app),
        (r) => `${r.set.ar} | ${r.item.ar}`,
      );
    }
  }

  ctx.writer.writeJson(
    'resources-tab.json',
    ResourcesTabSchema.parse({
      flashcardDecks: CHAPTERS.map((chapter) => ({
        chapter,
        count: ctx.counts[`fiqh.${chapter}.flashcards`] ?? 0,
      })),
      tables: CHAPTERS.flatMap((chapter) =>
        (tablesByChapter.get(chapter)?.tables ?? []).map((t) => ({ chapter, tableId: t.id })),
      ),
    }),
  );
}
