import { toNewUzbek } from '../../../../src/content/text/uzbek';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  FIQH_FILES,
  FIQH_ITEM_SCHEMAS,
  type FiqhItem,
  type FiqhKind,
} from '../../../../src/content/schema/fiqh';
import { createContext } from '../../context';
import { SOURCES } from '../../paths';
import { buildFiqhExcel } from '../buildFiqhExcel';
import { readSheets } from '../readSheets';

jest.setTimeout(120_000);

const haveResources = existsSync(SOURCES.fiqhSheets.zakat.tr);
const describeIfResources = haveResources ? describe : describe.skip;
if (!haveResources)
  console.warn('resources/ is missing: skipping the fiqh spreadsheet integration test');

const EXPECTED: Record<'zakat' | 'najasat', Record<FiqhKind, number>> = {
  zakat: { question: 192, problem: 36, matching: 37, sorting: 49, truefalse: 40, flashcard: 42 },
  najasat: { question: 127, problem: 32, matching: 18, sorting: 42, truefalse: 40, flashcard: 29 },
};

describeIfResources('readSheets on the client files', () => {
  it('reads the Turkish Zakat questions sheet with its header and Excel row numbers', async () => {
    const [questions] = await readSheets(SOURCES.fiqhSheets.zakat.tr);
    expect(questions?.name).toBe('Sorular');
    expect(questions?.header).toHaveLength(9);
    expect(questions?.rows).toHaveLength(192);
    expect(questions?.rows[0]?.number).toBe(2);
  });
});

describeIfResources('Zakat and Najasat from the real spreadsheets', () => {
  const dir = join(mkdtempSync(join(tmpdir(), 'rosihun-fiqh-')), 'content');
  const read = <K extends FiqhKind>(chapter: string, kind: K): FiqhItem<K>[] =>
    FIQH_ITEM_SCHEMAS[kind]
      .array()
      .parse(
        JSON.parse(readFileSync(join(dir, 'fiqh', chapter, `${FIQH_FILES[kind]}.json`), 'utf8')),
      ) as FiqhItem<K>[];

  beforeAll(async () => {
    await buildFiqhExcel(createContext(dir));
  });

  it.each(['zakat', 'najasat'] as const)(
    '%s: has every item of every sheet, each passing its schema',
    (chapter) => {
      for (const [kind, count] of Object.entries(EXPECTED[chapter]) as [FiqhKind, number][]) {
        expect([kind, read(chapter, kind).length]).toEqual([kind, count]);
      }
    },
  );

  it('writes Uzbek in the new letters only', () => {
    const uzbek = (['zakat', 'najasat'] as const)
      .flatMap((chapter) =>
        (Object.keys(EXPECTED[chapter]) as FiqhKind[]).map((kind) =>
          JSON.stringify(read(chapter, kind)),
        ),
      )
      .join('\n')
      .match(/"uz":("[^"]*"|\[[^\]]*\])/g)
      ?.join('\n');
    expect(uzbek).toBeDefined();
    expect(toNewUzbek(uzbek ?? '').changes).toEqual([]);
  });

  it('names the money söm in Uzbek, TL in Turkish and dirham in Arabic', () => {
    const problems = read('zakat', 'problem');
    const withMoney = problems.filter((p) => p.text.tr.includes('TL'));
    expect(withMoney.length).toBeGreaterThan(0);
    expect(withMoney.every((p) => p.text.uz.includes('söm') && !p.text.uz.includes('TL'))).toBe(true);
    const all = JSON.stringify(problems);
    expect(all).not.toContain('ليرة');
    expect(withMoney.some((p) => `${p.text.ar} ${p.answer.ar}`.includes('درهم'))).toBe(true);
  });

  it('keeps the Najasat emoji icons', () => {
    expect(read('najasat', 'sorting')[0]?.item.tr).toMatch(/^🚽 /);
  });
});
