import { sanitizeReadingRecent, useReadingRecent } from '../readingRecent';

describe('sanitizeReadingRecent', () => {
  test('keeps valid entries', () => {
    expect(
      sanitizeReadingRecent({
        last: { bookId: 'quduri', chapterId: 'quduri-k02-1' },
        byBook: { quduri: 'quduri-k02-1' },
      }),
    ).toEqual({
      last: { bookId: 'quduri', chapterId: 'quduri-k02-1' },
      byBook: { quduri: 'quduri-k02-1' },
    });
  });

  test('drops unknown books and broken values', () => {
    expect(
      sanitizeReadingRecent({
        last: { bookId: 'hidaya', chapterId: 'x' },
        byBook: { hidaya: 'x', lubab: 7, jawhara: 'jawhara-k01-1' },
      }),
    ).toEqual({ last: null, byBook: { jawhara: 'jawhara-k01-1' } });
  });

  test('survives garbage', () => {
    expect(sanitizeReadingRecent('corrupt')).toEqual({ last: null, byBook: {} });
  });
});

describe('useReadingRecent', () => {
  test('remembers the last chapter opened, overall and per book', () => {
    useReadingRecent.getState().open('lubab', 'lubab-k03-1');
    useReadingRecent.getState().open('quduri', 'quduri-k05-2');
    const state = useReadingRecent.getState();
    expect(state.last).toEqual({ bookId: 'quduri', chapterId: 'quduri-k05-2' });
    expect(state.byBook).toEqual({ lubab: 'lubab-k03-1', quduri: 'quduri-k05-2' });
  });
});
