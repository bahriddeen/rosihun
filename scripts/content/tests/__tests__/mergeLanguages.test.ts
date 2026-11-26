import { isOrderDependent, mergeLanguages } from '../mergeLanguages';
import type { ParsedBook, ParsedQuestion } from '../parseQuestionBook';

const question = (over: Partial<ParsedQuestion> = {}): ParsedQuestion => ({
  number: 1,
  topicIndex: 0,
  sectionIndex: null,
  text: 'q',
  options: ['a', 'b', 'c', 'd'],
  answer: 2,
  passage: 'وَالْمَفْرُوضُ',
  commentary: 'شَرْحٌ',
  ...over,
});
const book = (questions: ParsedQuestion[], titles = ['t']): ParsedBook => ({
  topics: titles.map((title) => ({ title, sections: [] })),
  questions,
});

describe('mergeLanguages', () => {
  it('merges the same question in three languages into one record', () => {
    const merged = mergeLanguages(
      {
        uz: book(
          [question({ text: 'savol', options: ['a1', 'b1', 'c1', 'd1'] })],
          ['Tahorat kitobi'],
        ),
        tr: book(
          [question({ text: 'soru', options: ['a2', 'b2', 'c2', 'd2'] })],
          ["Kitâbü't-Tahâre"],
        ),
        ar: book([question({ text: 'سُؤَالٌ', options: ['أ', 'ب', 'ج', 'د'] })], ['كِتَابُ الطَّهَارَةِ']),
      },
      'v1',
    );
    expect(merged.questions).toEqual([
      {
        number: 1,
        topicIndex: 0,
        sectionIndex: null,
        text: { uz: 'savol', tr: 'soru', ar: 'سُؤَالٌ' },
        options: {
          uz: ['a1', 'b1', 'c1', 'd1'],
          tr: ['a2', 'b2', 'c2', 'd2'],
          ar: ['أ', 'ب', 'ج', 'د'],
        },
        answer: 2,
        shuffle: true,
        passage: 'وَالْمَفْرُوضُ',
        commentary: 'شَرْحٌ',
      },
    ]);
    expect(merged.topics[0]?.titles).toEqual({
      uz: 'Tahorat kitobi',
      tr: "Kitâbü't-Tahâre",
      ar: 'كِتَابُ الطَّهَارَةِ',
    });
  });

  it('throws when the answers differ between languages', () => {
    expect(() =>
      mergeLanguages(
        { uz: book([question()]), tr: book([question({ answer: 1 })]), ar: book([question()]) },
        'v1',
      ),
    ).toThrow(/v1 question 1.*answer/);
  });

  it('throws when the question counts differ', () => {
    expect(() =>
      mergeLanguages({ uz: book([question()]), tr: book([]), ar: book([question()]) }, 'v1'),
    ).toThrow(/v1.*1 questions in uz.*0 in tr/);
  });

  it('throws when a question sits under a different topic in one language', () => {
    expect(() =>
      mergeLanguages(
        {
          uz: book([question()], ['a', 'b']),
          tr: book([question({ topicIndex: 1 })], ['a', 'b']),
          ar: book([question()], ['a', 'b']),
        },
        'v1',
      ),
    ).toThrow(/v1 question 1.*topic/);
  });

  it('takes the Arabic passage and reports a passage that differs in another language', () => {
    const merged = mergeLanguages(
      {
        uz: book([question({ passage: 'نَصٌّ آخَرُ' })]),
        tr: book([question()]),
        ar: book([question()]),
      },
      'v1',
    );
    expect(merged.questions[0]?.passage).toBe('وَالْمَفْرُوضُ');
    expect(merged.differences).toEqual([
      'v1 question 1: the uz passage differs from the Arabic one',
    ]);
  });
});

describe('isOrderDependent', () => {
  it.each([
    ['tr', 'Öncekilerin hepsi adı söylenmeden dahil olur'],
    ['tr', 'Hepsi'],
    ['tr', 'A ve B'],
    ['uz', 'yuqoridagilarning hech biri'],
    ['uz', 'ulardan hech biri'],
    ['ar', 'لَا شَيْءَ مِمَّا سَبَقَ'],
    ['ar', 'جَمِيعُ مَا سَبَقَ يَدْخُلُ بِلَا تَسْمِيَةٍ'],
  ] as const)('%s "%s" refers to the other options', (lang, option) => {
    expect(isOrderDependent(lang, option)).toBe(true);
  });

  it.each([
    ['tr', 'Hepsi eşittir'],
    ['uz', 'ikkalasi sajda qiladi'],
    ['tr', 'Hiçbiri boş olmaz'],
    ['ar', 'يَمْلِكُهُ مَنْ سَبَقَ إِلَيْهِ'],
  ] as const)('%s "%s" does not', (lang, option) => {
    expect(isOrderDependent(lang, option)).toBe(false);
  });
});
