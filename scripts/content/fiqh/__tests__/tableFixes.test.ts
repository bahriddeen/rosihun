import { applyTableFixes, type TableFix } from '../tableFixes';
import type { RefPage } from '../refTables';

const page = (header: string[] | null): RefPage => ({
  title: 't',
  intro: [],
  tables: [
    { title: 'Deve', header: ['a', 'b'], rows: [['1', '2']], notes: [] },
    { title: 'İnek', header, rows: [['3', '4']], notes: [] },
  ],
});
const FIX: TableFix = {
  chapter: 'zakat',
  lang: 'ar',
  table: 2,
  header: ['العدد', 'عند الصاحبين'],
  why: 'no header row',
};

describe('applyTableFixes', () => {
  it('fills a missing header and reports it for the client', () => {
    const pages = { uz: page(['x', 'y']), tr: page(['x', 'y']), ar: page(null) };
    const notes = applyTableFixes('zakat', pages, [FIX]);
    expect(pages.ar.tables[1]?.header).toEqual(['العدد', 'عند الصاحبين']);
    expect(notes).toEqual([
      'zakat table 2 (ar): no header row — filled in by the build, please confirm: العدد | عند الصاحبين',
    ]);
  });

  it('reports a confirmed fill-in as confirmed', () => {
    const pages = { uz: page(['x', 'y']), tr: page(['x', 'y']), ar: page(null) };
    expect(applyTableFixes('zakat', pages, [{ ...FIX, confirmed: 'the owner on 26 Nov 2026' }])).toEqual([
      'zakat table 2 (ar): no header row — filled in by the build, confirmed by the owner on 26 Nov 2026: العدد | عند الصاحبين',
    ]);
  });

  it('says so when the source has been fixed and the fill-in is no longer needed', () => {
    const pages = {
      uz: page(['x', 'y']),
      tr: page(['x', 'y']),
      ar: page(['العدد', 'عند الصاحبين']),
    };
    expect(applyTableFixes('zakat', pages, [FIX])).toEqual([
      'zakat table 2 (ar): the source now has this header; remove the fix from scripts/content/fiqh/tableFixes.ts',
    ]);
  });

  it('ignores fixes for other chapters', () => {
    const pages = { uz: page(null), tr: page(null), ar: page(null) };
    expect(applyTableFixes('fasting', pages, [FIX])).toEqual([]);
    expect(pages.ar.tables[1]?.header).toBeNull();
  });
});
