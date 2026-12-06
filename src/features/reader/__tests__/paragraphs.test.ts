import { chapterNeighbours } from '../paragraphs';

describe('chapterNeighbours', () => {
  const chapters = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  test('previous and next chapter of the book, null at the ends', () => {
    expect(chapterNeighbours(chapters, 'b')).toEqual({ previous: 'a', next: 'c' });
    expect(chapterNeighbours(chapters, 'a')).toEqual({ previous: null, next: 'b' });
    expect(chapterNeighbours(chapters, 'c')).toEqual({ previous: 'b', next: null });
  });
});
