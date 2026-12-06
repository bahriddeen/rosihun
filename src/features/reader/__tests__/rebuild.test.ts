import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { chaptersOfParagraphs, getChapter } from '@/content/queries';
import {
  highlightsForChapter,
  listHighlights,
  updateHighlight,
  addHighlight,
} from '@/db/highlights';
import { memoryUserDb, type TestUserDb } from '@/test-utils/userDb';

import { chapterMarkdown } from '../../../../scripts/content/books/toMarkdown';
import { buildDb } from '../../../../scripts/content/db/buildDb';
import { writeFixtureContent } from '../../../../scripts/content/db/fixture';
import { openNodeContentDb } from '../../../../scripts/content/db/nodeContentDb';
import { makeAnchor } from '../anchor';
import { resolveChapterHighlights } from '../resolveHighlights';
import { anchorText } from '../textModel';

type Block = { id: string; kind: 'h1' | 'p'; text: string };

const TITLE = 'كِتَابُ الطَّهَارَةِ';
const FARD = 'فَرْضُ الْوُضُوءِ غَسْلُ الْوَجْهِ';
const MASH = 'وَالْمَفْرُوضُ فِي مَسْحِ الرَّأْسِ مِقْدَارُ النَّاصِيَةِ';
const SUNAN = 'وَسُنَنُ الطَّهَارَةِ غَسْلُ الْيَدَيْنِ';
const NIYYA = 'وَالنِّيَّةُ سُنَّةٌ فِي الْوُضُوءِ';

/** The fixture content with Quduri's first kitab in two parts, built into a content.db. */
function buildContent(part1: Block[], part2: Block[]) {
  const dir = join(mkdtempSync(join(tmpdir(), 'rosihun-rebuild-')), 'content');
  writeFixtureContent(dir);
  const ref = (part: number, count: number) => ({
    id: `quduri-k01-${part}`,
    kitabId: 'quduri-k01',
    key: `k01-${part}`,
    kitabIndex: 1,
    part,
    partCount: 2,
    title: TITLE,
    subtitle: null,
    paragraphCount: count,
    charCount: 100,
  });
  const loc = (uz: string, tr: string, ar: string) => ({ uz, tr, ar });
  writeFileSync(
    join(dir, 'books/quduri/book.json'),
    JSON.stringify({
      id: 'quduri',
      titles: loc('quduri uz', 'quduri tr', 'مختصر القدوري'),
      authors: loc('muallif', 'yazar', 'المؤلف'),
      source: [],
      chapters: [ref(1, part1.length), ref(2, part2.length)],
    }),
  );
  [part1, part2].forEach((blocks, i) =>
    writeFileSync(
      join(dir, `books/quduri/chapters/k01-${i + 1}.md`),
      chapterMarkdown({
        id: `quduri-k01-${i + 1}`,
        title: TITLE,
        blocks: blocks.map((b) => ({
          ...b,
          inlines: [{ kind: 'text', text: b.text, bold: false }],
        })),
      }),
    ),
  );
  const file = join(dir, 'content.db');
  buildDb(dir, file);
  return openNodeContentDb(file);
}

async function paragraphsOf(content: ReturnType<typeof buildContent>, chapterId: string) {
  const chapter = await getChapter(content, chapterId);
  return (chapter?.paragraphs ?? []).map((p) => ({ id: p.id, text: anchorText(p.html) }));
}

let userDb: TestUserDb;
beforeEach(async () => {
  userDb = await memoryUserDb();
});
afterEach(() => userDb.close());

test('highlights survive a content rebuild', async () => {
  const a = buildContent(
    [
      { id: 'quduri-k01-p0001', kind: 'h1', text: TITLE },
      { id: 'quduri-k01-p0002', kind: 'p', text: FARD },
      { id: 'quduri-k01-p0003', kind: 'p', text: MASH },
      { id: 'quduri-k01-p0004', kind: 'p', text: SUNAN },
    ],
    [{ id: 'quduri-k01-p0005', kind: 'p', text: NIYYA }],
  );
  const inA = await paragraphsOf(a, 'quduri-k01-1');
  const at = (paragraphId: string, word: string) => {
    const text = inA.find((p) => p.id === paragraphId)!.text;
    const start = text.indexOf(word);
    return makeAnchor(
      inA,
      { paragraphId, offset: start },
      { paragraphId, offset: start + word.length },
    );
  };
  const save = (anchor: ReturnType<typeof makeAnchor>, createdAt: number) =>
    addHighlight(
      userDb,
      { bookId: 'quduri', chapterId: 'quduri-k01-1', anchor, color: 1 },
      createdAt,
    );
  const washed = await save(at('quduri-k01-p0002', 'غَسْلُ الْوَجْهِ'), 1);
  const head = await save(at('quduri-k01-p0003', 'مَسْحِ الرَّأْسِ'), 2);
  const hands = await save(at('quduri-k01-p0004', 'الْيَدَيْنِ'), 3);
  a.close();

  // The update: (1) a word changed before a quote, (2) a paragraph moved into part 2, (3) one removed.
  const b = buildContent(
    [
      { id: 'quduri-k01-p0001', kind: 'h1', text: TITLE },
      { id: 'quduri-k01-p0002', kind: 'p', text: FARD.replace('فَرْضُ', 'وَفَرَائِضُ') },
    ],
    [
      { id: 'quduri-k01-p0003', kind: 'p', text: MASH },
      { id: 'quduri-k01-p0005', kind: 'p', text: NIYYA },
    ],
  );

  // Part 1 opens first.
  const part1 = await paragraphsOf(b, 'quduri-k01-1');
  const stored1 = await highlightsForChapter(
    userDb,
    'quduri-k01-1',
    part1.map((p) => p.id),
  );
  const elsewhere = await chaptersOfParagraphs(
    b,
    stored1.map((h) => h.anchor.startParagraphId),
  );
  const first = resolveChapterHighlights('quduri-k01-1', stored1, part1, elsewhere);
  for (const { id, change } of first.changes) await updateHighlight(userDb, id, change);

  // (1) drawn with offsets that point at the same words in the new text.
  const drawn = first.draw.find((h) => h.id === washed)!;
  const p2 = part1.find((p) => p.id === 'quduri-k01-p0002')!.text;
  expect(p2.slice(drawn.anchor.startOffset, drawn.anchor.endOffset)).toBe('غَسْلُ الْوَجْهِ');
  expect(first.draw.map((h) => h.id)).toEqual([washed]);

  const rows = new Map((await listHighlights(userDb, {})).map((h) => [h.id, h]));
  expect(rows.get(washed)?.anchor.startOffset).toBe(drawn.anchor.startOffset);
  // (2) not lost: it now belongs to part 2, where its paragraph is.
  expect(rows.get(head)).toMatchObject({ chapterId: 'quduri-k01-2', orphaned: false });
  // (3) lost, but kept (the notes list still shows it).
  expect(rows.get(hands)).toMatchObject({ orphaned: true, anchor: { quote: 'الْيَدَيْنِ' } });

  // Part 2 opens: the moved paragraph's highlight is found and drawn there.
  const part2 = await paragraphsOf(b, 'quduri-k01-2');
  const stored2 = await highlightsForChapter(
    userDb,
    'quduri-k01-2',
    part2.map((p) => p.id),
  );
  const second = resolveChapterHighlights('quduri-k01-2', stored2, part2, new Map());
  expect(second.draw.map((h) => h.id)).toEqual([head]);
  expect(second.changes).toEqual([]);
  b.close();
});

describe('resolveChapterHighlights', () => {
  const paragraphs = [{ id: 'p1', text: 'قَالَ زَيْدٌ' }];
  const highlight = (
    over: Partial<Parameters<typeof resolveChapterHighlights>[1][number]> = {},
  ) => ({
    id: 'h1',
    bookId: 'quduri' as const,
    chapterId: 'c1',
    anchor: makeAnchor(
      paragraphs,
      { paragraphId: 'p1', offset: 0 },
      { paragraphId: 'p1', offset: 5 },
    ),
    color: 2 as const,
    note: 'muhim',
    orphaned: false,
    createdAt: 7,
    updatedAt: 7,
    ...over,
  });

  test('found in place: drawn as it is, nothing to save', () => {
    const result = resolveChapterHighlights('c1', [highlight()], paragraphs, new Map());
    expect(result.draw).toEqual([
      { id: 'h1', color: 2, anchor: highlight().anchor, createdAt: 7, hasNote: true },
    ]);
    expect(result.changes).toEqual([]);
  });

  test('a highlight marked lost that is found again is no longer lost', () => {
    const result = resolveChapterHighlights(
      'c1',
      [highlight({ orphaned: true })],
      paragraphs,
      new Map(),
    );
    expect(result.changes).toEqual([{ id: 'h1', change: { orphaned: false } }]);
  });

  test('a lost highlight already marked lost needs no new save', () => {
    const lost = highlight({ orphaned: true, anchor: { ...highlight().anchor, quote: 'عَمْرٌو' } });
    expect(resolveChapterHighlights('c1', [lost], paragraphs, new Map()).changes).toEqual([]);
  });
});
