import { toNewUzbek } from '../../../../src/content/text/uzbek';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  FiqhFlashcardSchema,
  FiqhMatchingPairSchema,
  FiqhQuestionSchema,
  FiqhSortingItemSchema,
  FiqhTablesSchema,
  ResourcesTabSchema,
} from '../../../../src/content/schema/fiqh';
import { type BuildReports, createContext } from '../../context';
import { SOURCES } from '../../paths';
import { buildFiqhExcel } from '../buildFiqhExcel';
import { buildFiqhHtml } from '../buildFiqhHtml';

jest.setTimeout(120_000);

const haveResources = existsSync(SOURCES.quizApps.fasting);
const describeIfResources = haveResources ? describe : describe.skip;
if (!haveResources) console.warn('resources/ is missing: skipping the quiz-app integration test');

describeIfResources('tables and Fasting exercises from the real quiz apps', () => {
  const dir = join(mkdtempSync(join(tmpdir(), 'rosihun-quiz-')), 'content');
  const read = (path: string): unknown => JSON.parse(readFileSync(join(dir, path), 'utf8'));
  let reports: BuildReports;

  beforeAll(async () => {
    const ctx = createContext(dir);
    await buildFiqhExcel(ctx);
    await buildFiqhHtml(ctx);
    reports = ctx.reports;
  });

  it('reads 5 Zakat, 1 Najasat and 6 Fasting reference tables', () => {
    const count = (chapter: string) =>
      FiqhTablesSchema.parse(read(`fiqh/${chapter}/tables.json`)).tables.length;
    expect([count('zakat'), count('najasat'), count('fasting')]).toEqual([5, 1, 6]);
  });

  it('has the Najasat rulings table with 15 issues × 3 imams, matching the spreadsheet exactly', () => {
    const [rulings] = FiqhTablesSchema.parse(read('fiqh/najasat/tables.json')).tables;
    expect(rulings?.header).toHaveLength(5);
    expect(rulings?.rows).toHaveLength(15);
    expect(reports.notes.filter((n) => n.startsWith('Najasat rulings'))).toEqual([]);
  });

  it('fills the five missing header rows, which the owner confirmed', () => {
    expect(reports.notes.filter((n) => n.includes('confirmed by the owner'))).toHaveLength(5);
  });

  it("has Fasting's 36 questions (right answer first), 36 flashcards, and its fixed matching and sorting sets", () => {
    const questions = FiqhQuestionSchema.array().parse(read('fiqh/fasting/questions.json'));
    expect(questions).toHaveLength(36);
    expect(questions.every((q) => q.answer === 0)).toBe(true);
    expect(FiqhFlashcardSchema.array().parse(read('fiqh/fasting/flashcards.json'))).toHaveLength(
      36,
    );
    const matching = FiqhMatchingPairSchema.array().parse(read('fiqh/fasting/matching.json'));
    expect(new Set(matching.map((m) => m.set.ar)).size).toBe(3);
    const sorting = FiqhSortingItemSchema.array().parse(read('fiqh/fasting/sorting.json'));
    expect(new Set(sorting.map((s) => s.set.ar)).size).toBe(4);
  });

  it('keeps no HTML and no old Uzbek letters in the Fasting content and tables', () => {
    const all = ['questions', 'flashcards', 'matching', 'sorting', 'tables']
      .map((file) => JSON.stringify(read(`fiqh/fasting/${file}.json`)))
      .join('\n');
    expect(all).not.toMatch(/<[a-z/][^>]*>|&[a-z]+;/i);
    const uzbek = all.match(/"uz":"[^"]*"/g)?.join('\n') ?? '';
    expect(toNewUzbek(uzbek).changes).toEqual([]);
  });

  it('lists the flashcard decks and tables for the Resources tab', () => {
    const tab = ResourcesTabSchema.parse(read('resources-tab.json'));
    expect(tab.flashcardDecks).toEqual([
      { chapter: 'zakat', count: 42 },
      { chapter: 'najasat', count: 29 },
      { chapter: 'fasting', count: 36 },
    ]);
    expect(tab.tables).toHaveLength(12);
  });
});
