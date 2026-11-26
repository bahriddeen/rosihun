import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { BookSchema } from '../../../../src/content/schema/book';
import { QuestionSchema, TopicSchema } from '../../../../src/content/schema/tests';
import { buildBooks } from '../../books/buildBooks';
import { createContext, LOCK_FILE } from '../../context';
import { SOURCES } from '../../paths';
import { buildTests } from '../buildTests';

jest.setTimeout(240_000);

const haveResources = existsSync(SOURCES.questionBooks.ar[0] ?? '');
const describeIfResources = haveResources ? describe : describe.skip;
if (!haveResources) console.warn('resources/ is missing: skipping the tests integration test');

describeIfResources('Quduri questions from the real files', () => {
  const dir = join(mkdtempSync(join(tmpdir(), 'rosihun-tests-')), 'content');
  const read = (path: string): unknown => JSON.parse(readFileSync(join(dir, path), 'utf8'));
  let counts: Record<string, number> = {};

  beforeAll(async () => {
    const ctx = createContext(dir);
    await buildBooks(ctx);
    await buildTests(ctx);
    ctx.writer.writeJson(LOCK_FILE, ctx.lock);
    counts = ctx.counts;
  });

  const questions = () => QuestionSchema.array().parse(read('tests/quduri/questions.json'));
  const topics = () => TopicSchema.array().parse(read('tests/quduri/topics.json'));

  it('has 292 + 245 + 256 + 378 = 1,171 questions in every language', () => {
    expect([1, 2, 3, 4].map((v) => counts[`tests.quduri.questions.v${v}`])).toEqual([
      292, 245, 256, 378,
    ]);
    expect(questions()).toHaveLength(1171);
  });

  it('has one topic per Quduri kitab, and every topic and section resolves', () => {
    const kitabIds = new Set(
      BookSchema.parse(read('books/quduri/book.json')).chapters.map((c) => c.kitabId),
    );
    const list = topics();
    expect(list).toHaveLength(56);
    expect(list.every((t) => kitabIds.has(t.id))).toBe(true);
    const sectionIds = new Set(list.flatMap((t) => t.sections.map((s) => s.id)));
    expect(sectionIds.size).toBe(59);
    for (const q of questions()) {
      expect(list.some((t) => t.id === q.topicId)).toBe(true);
      if (q.sectionId !== null) expect(sectionIds.has(q.sectionId)).toBe(true);
    }
    expect(list.reduce((sum, t) => sum + t.questionCount, 0)).toBe(1171);
  });

  it('writes Uzbek in the new letters only', () => {
    const uzbek = questions()
      .flatMap((q) => [q.text.uz, ...q.options.uz])
      .concat(topics().flatMap((t) => [t.titles.uz, ...t.sections.map((s) => s.titles.uz)]))
      .join('\n');
    expect(uzbek).not.toMatch(/[oOgG][ʻ‘'`]|sh|ch/i);
  });

  it('keeps the option order of "all/none of the above" questions', () => {
    const q = questions().find((x) => x.options.ar.some((o) => o.includes('مِمَّا سَبَقَ')));
    expect(q?.shuffle).toBe(false);
  });

  it('gives the same IDs on a second run', async () => {
    const before = questions().map((q) => q.id);
    const ctx = createContext(dir);
    await buildBooks(ctx);
    await buildTests(ctx);
    expect(questions().map((q) => q.id)).toEqual(before);
    expect(ctx.reports.ids.every((r) => r.added.length === 0 && r.removed.length === 0)).toBe(true);
  });
});
