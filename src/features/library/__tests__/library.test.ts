import { existsSync } from 'node:fs';
import { join } from 'node:path';

import type { Book, ChapterRef } from '@/content/schema/book';
import type { Topic } from '@/content/schema/tests';
import { fixtureContentDb } from '@/test-utils/fixtureDb';

import { openNodeContentDb } from '../../../../scripts/content/db/nodeContentDb';
import { buildLibrary, lessonsOf, loadLibrary } from '../library';

const db = fixtureContentDb();
afterAll(() => db.close());

const chapter = (key: string, title: string): ChapterRef => {
  const [kitab = 'k00', part = '1'] = key.split('-');
  return {
    id: `lubab-${key}`,
    kitabId: `lubab-${kitab}`,
    key,
    kitabIndex: Number(kitab.slice(1)),
    part: Number(part),
    partCount: 1,
    title,
    subtitle: null,
    paragraphCount: 1,
    charCount: 10,
  };
};

const LUBAB: Book = {
  id: 'lubab',
  titles: { uz: 'al-Lubob', tr: 'el-Lübâb', ar: 'اللباب' },
  authors: { uz: 'a', tr: 'a', ar: 'a' },
  source: [],
  chapters: [
    chapter('k00-1', 'المقدمة'),
    chapter('k01-1', 'كتاب الطهارة'),
    chapter('k01-2', 'كتاب الطهارة'),
  ],
};

describe('lessonsOf', () => {
  test('one lesson per kitab, parts grouped, in book order', () => {
    const lessons = lessonsOf(LUBAB, []);
    expect(lessons.map((l) => l.kitabId)).toEqual(['lubab-k00', 'lubab-k01']);
    expect(lessons[1]).toMatchObject({
      number: 1,
      firstChapterId: 'lubab-k01-1',
      chapterIds: ['lubab-k01-1', 'lubab-k01-2'],
    });
  });

  test('the introduction (k00) has no number', () => {
    expect(lessonsOf(LUBAB, [])[0]).toMatchObject({
      number: null,
      arabicTitle: 'المقدمة',
      title: null,
      questionCount: 0,
    });
  });
});

describe('loadLibrary (fixture content)', () => {
  test('the three books in order', async () => {
    const library = await loadLibrary(db, false);
    expect(library.map((b) => b.book.id)).toEqual(['quduri', 'jawhara', 'lubab']);
  });

  test('Quduri lessons carry the topic titles and question counts', async () => {
    const [quduri] = await loadLibrary(db, false);
    expect(quduri?.lessons[0]).toMatchObject({
      kitabId: 'quduri-k01',
      topicId: 'quduri-k01',
      questionCount: 1,
      title: { uz: 'Tahorat kitobi', tr: "Kitâbü't-Tahâre" },
    });
    expect(quduri?.questionCount).toBe(1);
  });
});

describe('buildLibrary', () => {
  const access = {
    books: { quduri: 'free', jawhara: 'premium', lubab: 'premium' },
    testVolumes: { '1': 'free', '2': 'premium', '3': 'premium', '4': 'premium' },
    fiqh: { zakat: 'free', najasat: 'premium', fasting: 'premium' },
  } as const;
  const topics: Topic[] = [];

  test('without Premium, al-Jawhara and al-Lubab are locked', () => {
    const library = buildLibrary([LUBAB, { ...LUBAB, id: 'quduri' }], access, topics, false);
    expect(library.map((b) => [b.book.id, b.tier, b.locked])).toEqual([
      ['lubab', 'premium', true],
      ['quduri', 'free', false],
    ]);
  });

  test('with Premium nothing is locked', () => {
    expect(buildLibrary([LUBAB], access, topics, true)[0]?.locked).toBe(false);
  });

  test("a lesson knows its test volume, and whether that volume's tests are locked", () => {
    const volume2: Topic = {
      id: 'lubab-k01',
      order: 1,
      volume: 2,
      titles: { uz: 'Tahorat', tr: 'Tahâret', ar: 'الطهارة' },
      sections: [],
      questionCount: 4,
    };
    const free = buildLibrary([LUBAB], access, [volume2], false)[0]?.lessons;
    expect(free?.map((l) => [l.kitabId, l.volume, l.testLocked])).toEqual([
      ['lubab-k00', null, false],
      ['lubab-k01', 2, true],
    ]);
    expect(buildLibrary([LUBAB], access, [volume2], true)[0]?.lessons[1]?.testLocked).toBe(false);
  });
});

const REAL_DB = join(__dirname, '../../../../content/content.db');
const describeReal = existsSync(REAL_DB) ? describe : describe.skip;
if (!existsSync(REAL_DB)) {
  console.warn('content/content.db is missing: run `npm run content:db` to test the real library.');
}

describeReal('loadLibrary (real content.db)', () => {
  const real = existsSync(REAL_DB) ? openNodeContentDb(REAL_DB) : null;
  afterAll(() => real?.close());

  test('3 books; 56 Quduri lessons with 1,171 questions in all', async () => {
    if (!real) throw new Error('unreachable');
    const library = await loadLibrary(real, false);
    expect(library).toHaveLength(3);
    const quduri = library[0];
    expect(quduri?.lessons).toHaveLength(56);
    expect(quduri?.lessons.reduce((sum, l) => sum + l.questionCount, 0)).toBe(1171);
    expect(quduri?.lessons.every((l) => l.title !== null)).toBe(true);
  });
});
