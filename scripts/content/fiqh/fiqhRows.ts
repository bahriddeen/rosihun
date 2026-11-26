import { LANGS, type Lang, type Localized } from '../../../src/content/schema/common';
import type { FiqhItem, FiqhKind } from '../../../src/content/schema/fiqh';
import { answerIndex, toNumber } from '../lib/letters';

/**
 * Turns one spreadsheet row, in its three language versions, into one fiqh record (without its ID).
 * Columns that must be the same in every language (numbers, answer letters, true/false) are checked;
 * a mismatch or an empty text cell stops the build and names the sheet and row.
 */

export type LangRow = Record<Lang, readonly string[]>;
export type FiqhRecord<K extends FiqhKind> = Omit<FiqhItem<K>, 'id'>;

/** The Turkish header row of each sheet kind, as the client's files have it; a change stops the build. */
export const TR_HEADERS: Record<FiqhKind | 'rulings', readonly string[]> = {
  question: ['No', 'Konu', 'Soru', 'A', 'B', 'C', 'D', 'Doğru', 'Açıklama'],
  problem: ['No', 'Konu', 'Problem', 'Cevap', 'Çözüm'],
  matching: ['Set', 'Sol', 'Sağ'],
  sorting: ['Set', 'Öğe', 'Doğru grup'],
  truefalse: ['No', 'Konu', 'Soru', 'Önerilen cevap', 'Doğru mu?', 'Doğru cevap', 'Açıklama'],
  flashcard: ['No', 'Konu', 'Ön yüz', 'Arka yüz', 'Açıklama'],
  rulings: ['Mesele', 'Ebû Hanîfe', 'Ebû Yûsuf', 'İmam Muhammed', 'Gerekçe'],
};

const TRUE_WORDS = new Set(['doğru', 'togri', 'صح']);
const FALSE_WORDS = new Set(['yanlış', 'notogri', 'خطأ']);

class Row {
  constructor(
    private readonly row: LangRow,
    private readonly where: string,
  ) {}

  fail(why: string): never {
    throw new Error(`${this.where}: ${why}`);
  }

  cell(lang: Lang, column: number): string {
    return this.row[lang][column] ?? '';
  }

  /** A text column in all three languages; none may be empty. */
  text(column: number): Localized {
    const pick = (lang: Lang) => {
      const value = this.cell(lang, column);
      return value === '' ? this.fail(`column ${column + 1} is empty in ${lang}`) : value;
    };
    return { uz: pick('uz'), tr: pick('tr'), ar: pick('ar') };
  }

  /** A column that must give the same value in every language. */
  same<T>(column: number, what: string, read: (value: string, lang: Lang) => T | null): T {
    const values = LANGS.map((lang) => read(this.cell(lang, column), lang));
    const [first] = values;
    if (first === null || first === undefined)
      return this.fail(`unreadable ${what} "${this.cell('uz', column)}"`);
    if (values.some((v) => v !== first)) {
      return this.fail(
        `the ${what} differs between languages (${LANGS.map((l) => this.cell(l, column)).join(' / ')})`,
      );
    }
    return first;
  }

  number(column: number): number {
    return this.same(column, 'number', (value) => {
      const n = toNumber(value);
      return Number.isNaN(n) ? null : n;
    });
  }
}

function truth(value: string): boolean | null {
  const word = value
    .trim()
    .toLocaleLowerCase('tr')
    .replace(/[ʻ‘'`’]/g, '');
  if (TRUE_WORDS.has(word)) return true;
  if (FALSE_WORDS.has(word)) return false;
  return null;
}

const MAPPERS: { [K in FiqhKind]: (row: Row) => FiqhRecord<K> } = {
  question: (row) => {
    const options = [3, 4, 5, 6].map((c) => row.text(c));
    const opts = (lang: Lang) => options.map((o) => o[lang]) as [string, string, string, string];
    return {
      number: row.number(0),
      topic: row.text(1),
      text: row.text(2),
      options: { uz: opts('uz'), tr: opts('tr'), ar: opts('ar') },
      answer: row.same(7, 'answer', answerIndex),
      explanation: row.text(8),
    };
  },
  problem: (row) => ({
    number: row.number(0),
    topic: row.text(1),
    text: row.text(2),
    answer: row.text(3),
    solution: row.text(4),
  }),
  matching: (row) => ({ set: row.text(0), left: row.text(1), right: row.text(2) }),
  sorting: (row) => ({ set: row.text(0), item: row.text(1), group: row.text(2) }),
  truefalse: (row) => ({
    number: row.number(0),
    topic: row.text(1),
    question: row.text(2),
    proposed: row.text(3),
    isTrue: row.same(4, 'true/false', truth),
    correct: row.text(5),
    explanation: row.text(6),
  }),
  flashcard: (row) => ({
    number: row.number(0),
    topic: row.text(1),
    front: row.text(2),
    back: row.text(3),
    explanation: row.text(4),
  }),
};

export function mapRow<K extends FiqhKind>(kind: K, row: LangRow, where: string): FiqhRecord<K> {
  return MAPPERS[kind](new Row(row, where));
}
