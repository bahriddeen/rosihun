import { chapterNeighbours, pageInfo, toDisplayBlocks } from '../paragraphs';

const chapter = {
  id: 'quduri-k01-1',
  paragraphs: [
    {
      id: 'quduri-k01-p0001',
      kind: 'h1' as const,
      html: '<h1 id="quduri-k01-p0001">كِتَابُ الطَّهَارَةِ</h1>',
    },
    {
      id: 'quduri-k01-p0002',
      kind: 'h2' as const,
      html: '<h2 id="quduri-k01-p0002">فَرْضُ الْوُضُوءِ</h2>',
    },
    {
      id: 'quduri-k01-p0003',
      kind: 'p' as const,
      html: '<p id="quduri-k01-p0003"><strong>(وَالْمَفْرُوضُ)</strong> نَصٌّ<sup class="footnote-ref"><a href="#fn1" id="fnref1">[1]</a></sup> آخَرُ &amp; تَمَّ</p>',
    },
    { id: 'quduri-k01-p0004', kind: 'p' as const, html: '<p id="quduri-k01-p0004"> </p>' },
  ],
  notesHtml:
    '<hr class="footnotes-sep">\n<section class="footnotes">\n<ol class="footnotes-list">\n<li id="fn1" class="footnote-item"><p>الْحَاشِيَةُ الْأُولَى <a href="#fnref1" class="footnote-backref">↩︎</a></p>\n</li>\n<li id="fn2" class="footnote-item"><p>الثَّانِيَةُ <a href="#fnref2" class="footnote-backref">↩︎</a></p>\n</li>\n</ol>\n</section>\n',
};

describe('toDisplayBlocks', () => {
  test('keeps the kinds of headings and paragraphs, drops footnote marks, tags and empty blocks', () => {
    const blocks = toDisplayBlocks(chapter);
    expect(blocks.map((b) => b.kind)).toEqual(['h1', 'h2', 'p', 'notes']);
    expect(blocks[2]).toEqual({
      id: 'quduri-k01-p0003',
      kind: 'p',
      text: '(وَالْمَفْرُوضُ) نَصٌّ آخَرُ & تَمَّ',
    });
  });

  test('the footnotes become one numbered block at the end, without back links', () => {
    const notes = toDisplayBlocks(chapter).at(-1);
    expect(notes).toEqual({
      id: 'quduri-k01-1-notes',
      kind: 'notes',
      text: '1. الْحَاشِيَةُ الْأُولَى\n2. الثَّانِيَةُ',
    });
  });

  test('a chapter without footnotes has no notes block', () => {
    expect(toDisplayBlocks({ ...chapter, notesHtml: null }).map((b) => b.kind)).toEqual([
      'h1',
      'h2',
      'p',
    ]);
  });
});

describe('chapterNeighbours', () => {
  const chapters = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  test('previous and next chapter of the book, null at the ends', () => {
    expect(chapterNeighbours(chapters, 'b')).toEqual({ previous: 'a', next: 'c' });
    expect(chapterNeighbours(chapters, 'a')).toEqual({ previous: null, next: 'b' });
    expect(chapterNeighbours(chapters, 'c')).toEqual({ previous: 'b', next: null });
  });
});

describe('pageInfo', () => {
  test('screens of the chapter: page X of Y and how far the reader has scrolled', () => {
    expect(pageInfo({ offset: 0, content: 3000, viewport: 700 })).toEqual({
      page: 1,
      pages: 5,
      progress: 0,
    });
    expect(pageInfo({ offset: 1400, content: 3000, viewport: 700 })).toEqual({
      page: 3,
      pages: 5,
      progress: 0.6086956521739131,
    });
    expect(pageInfo({ offset: 2300, content: 3000, viewport: 700 })).toEqual({
      page: 5,
      pages: 5,
      progress: 1,
    });
  });

  test('a chapter shorter than the screen is one page, fully read', () => {
    expect(pageInfo({ offset: 0, content: 400, viewport: 700 })).toEqual({
      page: 1,
      pages: 1,
      progress: 1,
    });
    expect(pageInfo({ offset: 0, content: 0, viewport: 0 })).toEqual({
      page: 1,
      pages: 1,
      progress: 0,
    });
  });
});
