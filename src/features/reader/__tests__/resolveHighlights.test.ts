import { findMatches, normalizeForSearch } from '@/content/text/match';
import type { Highlight } from '@/db/highlights';

import { makeAnchor } from '../anchor';
import { resolveChapterHighlights } from '../resolveHighlights';

// The real functions, counted: finding highlights again must not clean up the whole chapter per highlight.
jest.mock('@/content/text/match', () => {
  const actual = jest.requireActual<typeof import('@/content/text/match')>('@/content/text/match');
  return {
    ...actual,
    normalizeForSearch: jest.fn(actual.normalizeForSearch),
    // findMatches cleans up the text it searches.
    findMatches: jest.fn(actual.findMatches),
  };
});
const normalize = jest.mocked(normalizeForSearch);
const find = jest.mocked(findMatches);

const WORDS = ['غَسْلُ', 'الْوَجْهِ', 'وَمَسْحُ', 'الرَّأْسِ', 'الْيَدَيْنِ', 'الرِّجْلَيْنِ'];
/** A long chapter: 40 paragraphs of 30 words. */
const chapter = Array.from({ length: 40 }, (_, i) => ({
  id: `p${i}`,
  text: Array.from({ length: 30 }, (_, j) => WORDS[(i * 7 + j) % WORDS.length]).join(' ') + ` ${i}`,
}));

function highlight(i: number): Highlight {
  const text = chapter[i]!.text;
  return {
    id: `h${i}`,
    bookId: 'quduri',
    chapterId: 'c1',
    anchor: makeAnchor(
      chapter,
      { paragraphId: `p${i}`, offset: 0 },
      { paragraphId: `p${i}`, offset: text.indexOf(' ', 20) },
    ),
    color: 1,
    note: null,
    orphaned: false,
    createdAt: i,
    updatedAt: i,
  };
}

test('after a harakat update, many highlights are found again with the chapter cleaned up once', () => {
  const highlights = Array.from({ length: 20 }, (_, i) => highlight(i * 2));
  // The update drops the harakat of every word: no quote is found as it was saved.
  const updated = chapter.map((p) => ({
    id: p.id,
    text: normalizeForSearch(p.text, 'arabic').text,
  }));
  normalize.mockClear();
  find.mockClear();
  const { draw, changes } = resolveChapterHighlights('c1', highlights, updated, new Map());
  expect(draw).toHaveLength(20);
  expect(changes).toHaveLength(20);
  const cleanups = [
    ...normalize.mock.calls.map(([text]) => text),
    ...find.mock.calls.map(([text]) => text),
  ].filter((text) => text.length > 1000);
  expect(cleanups).toHaveLength(1);
});
