import { findMatches, normalizeForSearch } from '../match';

describe('normalizeForSearch (Arabic)', () => {
  test('drops harakat, unifies letter forms and digits, and maps back to the original', () => {
    const { text, map } = normalizeForSearch('أَحْمَدُ', 'arabic');
    expect(text).toBe('احمد');
    expect(map).toEqual([0, 2, 4, 6]);
  });

  test('punctuation becomes one space; spaces collapse; the ends are trimmed', () => {
    expect(normalizeForSearch(' قَالَ: «نَعَمْ»، ٣ ', 'arabic').text).toBe('قال نعم 3');
    expect(normalizeForSearch('مَدْرَسَةٌ إِلَى', 'arabic').text).toBe('مدرسه الي');
    expect(normalizeForSearch('سُؤَالٌ قَائِمٌ', 'arabic').text).toBe('سوال قايم');
  });
});

describe('normalizeForSearch (Latin)', () => {
  test('old Uzbek spellings, accents, dotted and dotless i, case and apostrophes', () => {
    expect(normalizeForSearch('Oʻqish', 'latin').text).toBe(normalizeForSearch('öqiş', 'latin').text);
    expect(normalizeForSearch('Şart', 'latin').text).toBe('sart');
    expect(normalizeForSearch('İLİM ılım', 'latin').text).toBe('ilim ilim');
    expect(normalizeForSearch('Qur’on', 'latin').text).toBe('quron');
  });

  test('the map points at the original letters, also after a two-letter old spelling', () => {
    const original = 'chiroyli shahar';
    const { text, map } = normalizeForSearch(original, 'latin');
    expect(text).toBe('ciroyli sahar');
    expect(original.slice(map[8], (map[12] ?? 0) + 1)).toBe('shahar');
  });
});

describe('findMatches', () => {
  test('finds a word without harakat in text with harakat, including its last marks', () => {
    expect(findMatches('عِلْمٌ نَافِعٌ', 'علم', 'arabic')).toEqual([{ start: 0, end: 6 }]);
  });

  test('every occurrence, in order; an empty query finds nothing', () => {
    expect(findMatches('الْعِلْمُ عِلْمَانِ', 'علم', 'arabic')).toEqual([
      { start: 3, end: 9 },
      { start: 10, end: 16 },
    ]);
    expect(findMatches('عِلْمٌ', '  ', 'arabic')).toEqual([]);
  });

  test('Latin: a query in the old spelling finds the new one', () => {
    const text = 'Tahorat kitobi. Öqiş va yoziş';
    const [match] = findMatches(text, 'oʻqish', 'latin');
    expect(text.slice(match!.start, match!.end)).toBe('Öqiş');
  });
});

describe('the Typography board (Bidi isolation and search)', () => {
  const finds = (text: string, query: string, script: 'arabic' | 'latin') =>
    findMatches(text, query, script).length > 0;

  test('"öqiş" and the old spellings find each other', () => {
    for (const text of ['o‘qish', "o'qish", 'oqish', 'oʻqish'])
      expect([text, finds(text, 'öqiş', 'latin')]).toEqual([text, true]);
    expect(finds('öqiş', "o'qish", 'latin')).toBe(true);
  });

  test('"istanbul" finds İstanbul, ISTANBUL and ıstanbul', () => {
    for (const text of ['İstanbul', 'ISTANBUL', 'ıstanbul'])
      expect([text, finds(text, 'istanbul', 'latin')]).toEqual([text, true]);
  });

  test('«علم» finds «عِلْم»; «اسلام» finds every alef form', () => {
    expect(finds('عِلْم', 'علم', 'arabic')).toBe(true);
    for (const text of ['إسلام', 'أسلام', 'آسلام'])
      expect([text, finds(text, 'اسلام', 'arabic')]).toEqual([text, true]);
  });
});
