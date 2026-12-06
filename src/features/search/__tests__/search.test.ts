import { fixtureContentDb } from '@/test-utils/fixtureDb';

import { type LibraryBook, loadLibrary } from '../../library/library';
import { searchAll, snippet, termLine } from '../search';

const db = fixtureContentDb();
afterAll(() => db.close());
let library: LibraryBook[];
beforeAll(async () => {
  library = await loadLibrary(db, false);
});

const textHits = (results: Awaited<ReturnType<typeof searchAll>>) =>
  results.text.flatMap((group) => group.hits.map((hit) => hit.paragraphId));

describe('snippet', () => {
  const long = `${'كَلِمَةٌ '.repeat(30)}عِلْمٌ نَافِعٌ ${'وَعَمَلٌ '.repeat(30)}`;

  test('keeps the match whole, with text on both sides, at most 120 letters in all', () => {
    const { before, match, after } = snippet(long, 'علم', 'arabic');
    expect(match).toBe('عِلْمٌ');
    expect(before.length).toBeGreaterThan(0);
    expect(after.length).toBeGreaterThan(0);
    expect(before.length + match.length + after.length).toBeLessThanOrEqual(120);
    expect(long).toContain(`${before.replace(/^…/, '')}${match}${after.replace(/…$/, '')}`);
    expect(before.startsWith('…')).toBe(true);
    expect(after.endsWith('…')).toBe(true);
  });

  test('a short text is shown whole; no match shows its start', () => {
    expect(snippet('مَسْحُ الرَّأْسِ', 'مسح', 'arabic')).toEqual({
      before: '',
      match: 'مَسْحُ',
      after: ' الرَّأْسِ',
    });
    expect(snippet('مَسْحُ الرَّأْسِ', 'غسل', 'arabic')).toEqual({
      before: '',
      match: '',
      after: 'مَسْحُ الرَّأْسِ',
    });
  });
});

describe('searchAll', () => {
  test('a word typed with or without harakat finds the same paragraphs', async () => {
    const plain = await searchAll(db, library, 'مقدار', 'uz');
    const marked = await searchAll(db, library, 'مِقْدَارُ', 'uz');
    expect(textHits(plain)).toEqual(['quduri-k01-p0003']);
    expect(textHits(marked)).toEqual(textHits(plain));
    expect(plain.text[0]?.book.book.id).toBe('quduri');
  });

  test('every book, in library order, or only the chosen book', async () => {
    const all = await searchAll(db, library, 'الطهارة', 'uz');
    expect(all.text.map((group) => group.book.book.id)).toEqual(['quduri', 'jawhara', 'lubab']);
    const one = await searchAll(db, library, 'الطهارة', 'uz', { bookId: 'jawhara' });
    expect(one.text.map((group) => group.book.book.id)).toEqual(['jawhara']);
    expect(one.text[0]?.book.locked).toBe(true);
    expect(one.lessons.every((hit) => hit.book.book.id === 'jawhara')).toBe(true);
  });

  test('lessons by their title in the app language, old Uzbek letters too, or in Arabic', async () => {
    const uz = await searchAll(db, library, 'tahorat', 'uz');
    expect(uz.lessons.map((hit) => [hit.book.book.id, hit.lesson.number])).toContainEqual([
      'quduri',
      1,
    ]);
    const tr = await searchAll(db, library, 'tahare', 'tr');
    expect(tr.lessons.length).toBeGreaterThan(0);
    const ar = await searchAll(db, library, 'كتاب الطهارة', 'uz');
    expect(ar.lessons.map((hit) => hit.book.book.id)).toEqual(['quduri', 'jawhara', 'lubab']);
  });

  test("terms: the flashcards' front and back in the app language, locked by their chapter", async () => {
    const results = await searchAll(db, library, 'old', 'uz');
    expect(results.terms.map((term) => [term.chapter, term.front, term.back, term.locked])).toEqual(
      [
        ['zakat', 'zakat: old', 'Orqa', false],
        ['najasat', 'najasat: old', 'Orqa', true],
        ['fasting', 'fasting: old', 'Orqa', true],
      ],
    );
    expect((await searchAll(db, library, 'orqa', 'uz')).terms).toHaveLength(3);
    const unlocked = await searchAll(db, library, 'old', 'uz', { premium: true });
    expect(unlocked.terms.map((term) => term.locked)).toEqual([false, false, false]);
    // Terms are not in a book: the one-book scope leaves them out.
    expect((await searchAll(db, library, 'old', 'uz', { bookId: 'quduri' })).terms).toEqual([]);
  });

  test('fewer than 2 letters searches nothing; Latin letters do not search the Arabic text', async () => {
    const empty = { lessons: [], text: [], terms: [] };
    expect(await searchAll(db, library, ' م ', 'uz')).toEqual(empty);
    expect(await searchAll(db, library, '', 'uz')).toEqual(empty);
    expect((await searchAll(db, library, 'masx', 'uz')).text).toEqual([]);
  });
});

describe('termLine', () => {
  test('an Uzbek line that starts with an Arabic word keeps reading left to right', () => {
    const line = 'العامل عليها ga qança beriladi?';
    expect(termLine(line, 'uz')).toBe(`\u200E${line}`);
    expect(termLine('Zakot kimga beriladi?', 'uz')).toBe('Zakot kimga beriladi?');
  });

  test('an Arabic line stays right to left, even in the Uzbek app', () => {
    expect(termLine('الْعَامِلُ عَلَيْهَا', 'ar')).toBe('الْعَامِلُ عَلَيْهَا');
    expect(termLine('Zakat (الزكاة)', 'ar')).toBe('\u200FZakat (الزكاة)');
  });
});
