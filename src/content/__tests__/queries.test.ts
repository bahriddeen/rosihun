import { copyFileSync, existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { buildDb } from '../../../scripts/content/db/buildDb';
import { FIXTURE_PARAGRAPH, writeFixtureContent } from '../../../scripts/content/db/fixture';
import {
  ftsQuery,
  getAboutHtml,
  getAccess,
  getBook,
  getChapter,
  getFiqhTables,
  getQuestion,
  getResourcesTab,
  listBooks,
  listChapters,
  listFiqhItems,
  listQuestions,
  listTopics,
  searchBooks,
  searchQuestions,
} from '../queries';
import { openNodeContentDb } from '../../../scripts/content/db/nodeContentDb';

const dir = join(mkdtempSync(join(tmpdir(), 'rosihun-queries-')), 'content');
writeFixtureContent(dir);
const file = join(dir, 'content.db');
buildDb(dir, file);
const db = openNodeContentDb(file);
afterAll(() => db.close());

describe('books and chapters', () => {
  it('lists the three books in order', async () => {
    expect((await listBooks(db)).map((b) => b.id)).toEqual(['quduri', 'jawhara', 'lubab']);
  });

  it('gets one book, or null', async () => {
    expect((await getBook(db, 'lubab'))?.titles.ar).toBe('اللباب في شرح الكتاب');
    expect(await getBook(db, 'missing')).toBeNull();
  });

  it("lists a book's reading chapters", async () => {
    expect(await listChapters(db, 'quduri')).toEqual([
      { id: 'quduri-k01-1', kitabId: 'quduri-k01', kitabIndex: 1, part: 1, partCount: 1, title: 'كِتَابُ الطَّهَارَةِ', subtitle: null },
    ]);
  });

  it('gets a chapter as its paragraphs’ HTML in order, with its footnotes', async () => {
    const chapter = await getChapter(db, 'quduri-k01-1');
    expect(chapter?.bookId).toBe('quduri');
    expect(chapter?.paragraphs.map((p) => [p.id, p.kind])).toEqual([
      ['quduri-k01-p0001', 'h1'],
      ['quduri-k01-p0002', 'h2'],
      ['quduri-k01-p0003', 'p'],
    ]);
    expect(chapter?.paragraphs[2]?.html).toContain('<p id="quduri-k01-p0003">');
    expect(chapter?.notesHtml).toBeNull();
    expect(await getChapter(db, 'missing')).toBeNull();
  });
});

describe('tests', () => {
  it('lists topics and questions, with filters', async () => {
    expect((await listTopics(db)).map((t) => t.id)).toEqual(['quduri-k01']);
    expect(await listQuestions(db, { volume: 1 })).toHaveLength(1);
    expect(await listQuestions(db, { volume: 2 })).toEqual([]);
    expect(await listQuestions(db, { topicIds: ['quduri-k01'] })).toHaveLength(1);
    expect(await listQuestions(db, { topicIds: [] })).toEqual([]);
    expect((await listQuestions(db, { ids: ['qd-0001', 'gone'] })).map((q) => q.id)).toEqual([
      'qd-0001',
    ]);
    expect(await listQuestions(db, { ids: [] })).toEqual([]);
  });

  it('gets one question', async () => {
    const q = await getQuestion(db, 'qd-0001');
    expect(q?.answer).toBe(2);
    expect(q?.passage.link?.paragraphIds).toEqual(['quduri-k01-p0003']);
    expect(await getQuestion(db, 'qd-9999')).toBeNull();
  });
});

describe('fiqh, documents and pages', () => {
  it("lists a chapter's items of one kind", async () => {
    expect((await listFiqhItems(db, 'zakat', 'question')).map((q) => q.id)).toEqual(['zakat-question-001']);
    expect(await listFiqhItems(db, 'fasting', 'problem')).toEqual([]);
  });

  it("gets a chapter's tables page", async () => {
    expect((await getFiqhTables(db, 'najasat'))?.tables[0]?.id).toBe('najasat-table-01');
  });

  it('reads the access file, the Resources tab and the About pages', async () => {
    expect((await getAccess(db)).books.quduri).toBe('free');
    expect((await getResourcesTab(db)).flashcardDecks).toHaveLength(3);
    expect(await getAboutHtml(db, 'ar')).toContain('<span class="quran">');
  });
});

describe('search', () => {
  it('finds a book paragraph whatever the harakat, and gives its place and text', async () => {
    expect(await searchBooks(db, 'مَسْحِ')).toEqual([
      { paragraphId: 'quduri-k01-p0003', chapterId: 'quduri-k01-1', bookId: 'quduri', text: FIXTURE_PARAGRAPH },
    ]);
  });

  it('matches the start of the last word while typing, and filters by book', async () => {
    expect(await searchBooks(db, 'مس')).toHaveLength(1);
    expect(await searchBooks(db, 'مسح', { bookId: 'lubab' })).toEqual([]);
  });

  it('treats search syntax in the query as plain text', async () => {
    expect(await searchBooks(db, '"')).toEqual([]);
    expect(await searchBooks(db, '   ')).toEqual([]);
    expect(await searchBooks(db, 'مسح OR NEAR(')).toEqual([]);
  });

  it('finds questions in the chosen language only', async () => {
    expect((await searchQuestions(db, 'barmoq', 'uz')).map((q) => q.id)).toEqual(['qd-0001']);
    expect(await searchQuestions(db, 'parmak', 'uz')).toEqual([]);
  });
});

describe('ftsQuery', () => {
  it('quotes every word and matches the start of the last one', () => {
    expect(ftsQuery('a "b" c')).toBe('"a" """b""" "c"*');
    expect(ftsQuery('  ')).toBeNull();
  });
});

describe('broken data', () => {
  it('names the row when a stored record breaks its schema', async () => {
    const copy = join(dir, 'broken.db');
    copyFileSync(file, copy);
    const writable = new DatabaseSync(copy);
    writable.prepare("UPDATE questions SET data = ? WHERE id = 'qd-0001'").run('{"id":"qd-0001"}');
    writable.close();
    const broken = openNodeContentDb(copy);
    await expect(getQuestion(broken, 'qd-0001')).rejects.toThrow(/questions qd-0001/);
    broken.close();
  });
});

const REAL_DB = join(__dirname, '../../../content/content.db');
const describeReal = existsSync(REAL_DB) ? describe : describe.skip;

describeReal('search speed (real content.db)', () => {
  const real = existsSync(REAL_DB) ? openNodeContentDb(REAL_DB) : null;
  afterAll(() => real?.close());

  it('searches a common Arabic word inside one book through the search index', async () => {
    if (!real) throw new Error('unreachable');
    // Before the fix SQLite walked every al-Jawhara paragraph (2 s here; minutes for «ال»).
    const start = Date.now();
    const hits = await searchBooks(real, 'قال', { bookId: 'jawhara' });
    expect(Date.now() - start).toBeLessThan(500);
    expect(hits).toHaveLength(50);
    expect(hits.every((hit) => hit.bookId === 'jawhara')).toBe(true);
  });
});
