import { LANGS, type Lang, type Localized } from '../../../src/content/schema/common';
import { cleanText } from '../../../src/content/text/clean';

/**
 * Reads the quiz apps' reference pages ("Özet tablolar") into tables. The client's apps write them as
 * simple HTML: an <h2> title, intro paragraphs, then for each table an <h3> title, the <table> and
 * optional <div class="note"> notes. Anything else on the page stops the build, so nothing is lost.
 */

export type RefTable = {
  title: string | null;
  header: string[] | null;
  rows: string[][];
  notes: string[];
};
export type RefPage = { title: string; intro: string[]; tables: RefTable[] };

/** A table cell in three languages; it may be empty, but then in every language. */
export type LocalizedCell = Localized;
export type MergedRefPage = {
  title: Localized;
  intro: Localized[];
  tables: {
    title: Localized | null;
    header: LocalizedCell[] | null;
    rows: LocalizedCell[][];
    notes: Localized[];
  }[];
};

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

/** The text of an HTML fragment: tags dropped, <br> as a line break, entities decoded, spaces tidied. */
export function htmlToText(html: string): string {
  const text = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity: string, name: string) => {
      if (name.startsWith('#x') || name.startsWith('#X'))
        return String.fromCodePoint(parseInt(name.slice(2), 16));
      if (name.startsWith('#')) return String.fromCodePoint(Number(name.slice(1)));
      const decoded = ENTITIES[name.toLowerCase()];
      if (decoded === undefined) throw new Error(`unknown HTML entity ${entity}`);
      return decoded;
    });
  return cleanText(text);
}

function parseTable(html: string, where: string): Pick<RefTable, 'header' | 'rows'> {
  const rows = [...html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)].map((row) =>
    [...(row[1] ?? '').matchAll(/<(t[hd])\b([^>]*)>([\s\S]*?)<\/t[hd]>/g)].map((cell) => {
      if (/colspan|rowspan/.test(cell[2] ?? ''))
        throw new Error(`${where}: a table uses colspan/rowspan`);
      return { th: cell[1] === 'th', text: htmlToText(cell[3] ?? '') };
    }),
  );
  const [first, ...rest] = rows;
  if (first === undefined) throw new Error(`${where}: an empty table`);
  const hasHeader = first.every((cell) => cell.th);
  return {
    header: hasHeader ? first.map((cell) => cell.text) : null,
    rows: (hasHeader ? rest : rows).map((row) => row.map((cell) => cell.text)),
  };
}

const BLOCK =
  /<h2>([\s\S]*?)<\/h2>|<h3>([\s\S]*?)<\/h3>|<p\b[^>]*>([\s\S]*?)<\/p>|<div class="note">([\s\S]*?)<\/div>|<table>([\s\S]*?)<\/table>/g;

export function parseRefHtml(html: string, where: string): RefPage {
  let title: string | null = null;
  let pendingTitle: string | null = null;
  const intro: string[] = [];
  const tables: RefTable[] = [];
  for (const match of html.matchAll(BLOCK)) {
    const [, h2, h3, p, note, table] = match;
    if (h2 !== undefined) {
      if (title !== null) throw new Error(`${where}: more than one <h2> title`);
      title = htmlToText(h2);
    } else if (h3 !== undefined) {
      if (pendingTitle !== null)
        throw new Error(`${where}: the heading "${pendingTitle}" has no table`);
      pendingTitle = htmlToText(h3);
    } else if (table !== undefined) {
      tables.push({ title: pendingTitle, ...parseTable(table, where), notes: [] });
      pendingTitle = null;
    } else {
      const text = htmlToText(p ?? note ?? '');
      const last = tables[tables.length - 1];
      if (last === undefined) intro.push(text);
      else last.notes.push(text);
    }
  }
  if (pendingTitle !== null)
    throw new Error(`${where}: the heading "${pendingTitle}" has no table`);
  if (title === null) throw new Error(`${where}: no <h2> title`);
  const leftover = htmlToText(html.replace(BLOCK, '').replace(/<\/?div\b[^>]*>/g, ''));
  if (leftover !== '')
    throw new Error(`${where}: text outside the known blocks: "${leftover.slice(0, 60)}"`);
  return { title, intro, tables };
}

function same<T>(
  pages: Record<Lang, RefPage>,
  read: (page: RefPage) => T,
  what: string,
  where: string,
): T {
  const values = LANGS.map((lang) => read(pages[lang]));
  if (values.some((v) => JSON.stringify(v) !== JSON.stringify(values[0]))) {
    throw new Error(
      `${where}: ${what} differ between languages (${values.map((v) => JSON.stringify(v)).join(' / ')})`,
    );
  }
  return values[0] as T;
}

function localized(
  pages: Record<Lang, RefPage>,
  read: (page: RefPage) => string,
  where: string,
): Localized {
  const value = { uz: read(pages.uz), tr: read(pages.tr), ar: read(pages.ar) };
  const empty = LANGS.filter((lang) => value[lang] === '');
  if (empty.length > 0 && empty.length < LANGS.length)
    throw new Error(`${where}: empty in ${empty.join(', ')} only`);
  return value;
}

/** Joins the three language versions of a reference page; their shapes must match exactly. */
export function mergeRefPages(pages: Record<Lang, RefPage>, where: string): MergedRefPage {
  same(pages, (p) => p.intro.length, 'the intro paragraph counts', where);
  same(pages, (p) => p.tables.length, 'the table counts', where);
  return {
    title: localized(pages, (p) => p.title, `${where}: title`),
    intro: pages.ar.intro.map((_, i) =>
      localized(pages, (p) => p.intro[i] ?? '', `${where}: intro ${i + 1}`),
    ),
    tables: pages.ar.tables.map((table, t) => {
      const at = `${where}: table ${t + 1}`;
      const tableIn = (p: RefPage) =>
        p.tables[t] ?? { title: null, header: null, rows: [], notes: [] };
      same(pages, (p) => tableIn(p).title === null, 'whether it has a title', at);
      same(pages, (p) => tableIn(p).header?.length ?? -1, 'the header', at);
      same(pages, (p) => tableIn(p).rows.map((r) => r.length), 'the rows', at);
      same(pages, (p) => tableIn(p).notes.length, 'the notes', at);
      return {
        title:
          table.title === null
            ? null
            : localized(pages, (p) => tableIn(p).title ?? '', `${at} title`),
        header:
          table.header === null
            ? null
            : table.header.map((_, c) =>
                localized(pages, (p) => tableIn(p).header?.[c] ?? '', `${at} header cell ${c + 1}`),
              ),
        rows: table.rows.map((row, r) =>
          row.map((_, c) =>
            localized(
              pages,
              (p) => tableIn(p).rows[r]?.[c] ?? '',
              `${at} row ${r + 1} cell ${c + 1}`,
            ),
          ),
        ),
        notes: table.notes.map((_, n) =>
          localized(pages, (p) => tableIn(p).notes[n] ?? '', `${at} note ${n + 1}`),
        ),
      };
    }),
  };
}
