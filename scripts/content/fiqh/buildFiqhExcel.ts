import { LANGS, type Lang } from '../../../src/content/schema/common';
import { FIQH_FILES, FIQH_ITEM_SCHEMAS, type FiqhKind } from '../../../src/content/schema/fiqh';
import type { BuildContext } from '../context';
import { assignIds, finishIds } from '../lib/ids';
import { convertUzbekFields } from '../lib/uzbekFields';
import { SOURCES } from '../paths';
import { type FiqhRecord, mapRow, TR_HEADERS } from './fiqhRows';
import { readSheets, type Sheet } from './readSheets';

/** The sheets of each workbook, in order (the same in all three languages). */
export const SHEET_KINDS = {
  zakat: ['question', 'problem', 'matching', 'sorting', 'truefalse', 'flashcard'],
  najasat: ['question', 'rulings', 'problem', 'matching', 'sorting', 'truefalse', 'flashcard'],
} as const satisfies Record<string, readonly (FiqhKind | 'rulings')[]>;
export type SheetChapter = keyof typeof SHEET_KINDS;

const pad = (n: number) => String(n).padStart(3, '0');

/** The Arabic text that identifies an item for its permanent ID. */
function idText<K extends FiqhKind>(kind: K, record: FiqhRecord<K>): string {
  const r = record as Record<string, { ar: string | string[] } | number | boolean>;
  const ar = (key: string) => {
    const value = r[key];
    return typeof value === 'object' ? [value.ar].flat().join(' | ') : '';
  };
  switch (kind) {
    case 'question':
      return `${ar('text')} | ${ar('options')}`;
    case 'problem':
      return ar('text');
    case 'matching':
      return `${ar('set')} | ${ar('left')}`;
    case 'sorting':
      return `${ar('set')} | ${ar('item')}`;
    case 'truefalse':
      return `${ar('question')} | ${ar('proposed')}`;
    default:
      return ar('front');
  }
}

/** Reads one chapter's three workbooks and checks they have the same sheets, headers and row counts. */
export async function readChapterSheets(
  ctx: BuildContext,
  chapter: SheetChapter,
): Promise<Record<Lang, Sheet[]>> {
  const books = {} as Record<Lang, Sheet[]>;
  for (const lang of LANGS)
    books[lang] = await readSheets(ctx.useSource(SOURCES.fiqhSheets[chapter][lang]));
  const kinds = SHEET_KINDS[chapter];
  for (const lang of LANGS) {
    if (books[lang].length !== kinds.length) {
      throw new Error(
        `${chapter} (${lang}): ${books[lang].length} sheets, expected ${kinds.length}`,
      );
    }
  }
  kinds.forEach((kind, i) => {
    const tr = books.tr[i];
    if (tr === undefined || tr.header.join('|') !== TR_HEADERS[kind].join('|')) {
      throw new Error(
        `${chapter} sheet ${i + 1} ("${tr?.name ?? '?'}"): unexpected columns ${JSON.stringify(tr?.header)}`,
      );
    }
    for (const lang of LANGS) {
      const sheet = books[lang][i];
      if (sheet?.header.length !== tr.header.length) {
        throw new Error(
          `${chapter} sheet "${sheet?.name ?? '?'}" (${lang}): ${sheet?.header.length} columns, expected ${tr.header.length}`,
        );
      }
      if (sheet.rows.length !== tr.rows.length) {
        throw new Error(
          `${chapter} sheet "${sheet.name}" (${lang}): ${sheet.rows.length} rows, the Turkish one has ${tr.rows.length}`,
        );
      }
    }
  });
  return books;
}

/** Fiqh step 1: the Zakat and Najasat spreadsheets → `content/fiqh/<chapter>/<kind>.json`. */
export async function buildFiqhExcel(ctx: BuildContext): Promise<void> {
  for (const chapter of Object.keys(SHEET_KINDS) as SheetChapter[]) {
    const books = await readChapterSheets(ctx, chapter);
    for (const [i, kind] of SHEET_KINDS[chapter].entries()) {
      // The Najasat rulings table comes from the HTML app (Q7); the fiqh HTML step cross-checks it with this sheet.
      if (kind === 'rulings') continue;
      const sheet = (lang: Lang) => books[lang][i] ?? { name: '?', header: [], rows: [] };
      const records = sheet('tr').rows.map((row, r) =>
        mapRow(
          kind,
          {
            uz: sheet('uz').rows[r]?.cells ?? [],
            tr: row.cells,
            ar: sheet('ar').rows[r]?.cells ?? [],
          },
          `${chapter} sheet "${sheet('tr').name}" row ${row.number}`,
        ),
      );
      const { ids, report } = assignIds(
        ctx.lock,
        `${chapter}:${kind}`,
        (n) => `${chapter}-${kind}-${pad(n)}`,
        records.map((record) => idText(kind, record)),
      );
      finishIds([report]);
      ctx.reports.ids.push(report);
      const items = records.map((record, r) => {
        const id = ids[r] ?? '';
        return FIQH_ITEM_SCHEMAS[kind].parse(
          convertUzbekFields({ id, ...record }, (text) => ctx.uzbek(text, id)),
        );
      });
      ctx.writer.writeJson(`fiqh/${chapter}/${FIQH_FILES[kind]}.json`, items);
      ctx.counts[`fiqh.${chapter}.${FIQH_FILES[kind]}`] = items.length;
    }
  }
}
