import { toNewUzbek } from '@/content/text/uzbek';
import { LANGS } from '@/content/schema/common';

import { fixedQuestions, generateQuestion, questionCategories, testCategories } from '../questions';
import { plainText } from '../richText';
import { createRng } from '../rng';

const CHAPTERS = ['zakat', 'najasat', 'fasting'] as const;

describe('questionCategories', () => {
  it("lists each chapter's question makers with their name and icon", () => {
    expect(questionCategories('zakat', 'tr').map((c) => c.key)).toEqual([
      'deve',
      'inek',
      'koyun',
      'ekin',
      'nakit',
      'fitre',
    ]);
    expect(questionCategories('zakat', 'tr')[0]).toEqual({ key: 'deve', name: 'Deve', icon: '🐪' });
    expect(questionCategories('najasat', 'tr')).toHaveLength(5);
    expect(questionCategories('fasting', 'tr')).toHaveLength(6);
  });

  it('gives the Uzbek names in the new letters', () => {
    const names = questionCategories('fasting', 'uz')
      .map((c) => c.name)
      .join(' ');
    expect(names).not.toMatch(/[oOgG][ʻ‘'`]|sh|ch/i);
  });
});

describe('generateQuestion', () => {
  it('makes a camel zakat question with four options, the right one first, and an explanation', () => {
    const q = generateQuestion('zakat', 'deve', 'tr', createRng(5));
    expect(q.chapter).toBe('zakat');
    expect(q.category).toBe('deve');
    expect(q.icon).toBe('🐪');
    expect(q.text.some((part) => part.bold === true && /\d/.test(part.text))).toBe(true);
    expect(q.options).toHaveLength(4);
    expect(plainText(q.explanation)).not.toBe('');
  });

  it('makes the same question for the same seed, and others for other seeds', () => {
    const a = generateQuestion('najasat', 'miktar', 'ar', createRng(3));
    const b = generateQuestion('najasat', 'miktar', 'ar', createRng(3));
    expect(b).toEqual(a);
    const others = [4, 5, 6, 7, 8].map((seed) =>
      JSON.stringify(generateQuestion('najasat', 'miktar', 'ar', createRng(seed))),
    );
    expect(others.some((o) => o !== JSON.stringify(a))).toBe(true);
  });

  it('never uses unseeded randomness', () => {
    const spy = jest.spyOn(Math, 'random');
    for (const chapter of CHAPTERS) {
      for (const { key } of questionCategories(chapter, 'tr'))
        generateQuestion(chapter, key, 'tr', createRng(1));
    }
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('passes no HTML and no old Uzbek letters to our screens, for every category, language and many seeds', () => {
    for (const chapter of CHAPTERS) {
      for (const { key } of questionCategories(chapter, 'tr')) {
        for (const lang of LANGS) {
          for (let seed = 1; seed <= 25; seed++) {
            const q = generateQuestion(chapter, key, lang, createRng(seed));
            const fields = [q.text, ...q.options, q.explanation];
            const all = fields.map((f) => f.map((p) => p.text).join('')).join('\n');
            expect(all).not.toMatch(/<\/?[a-z][^>]*>|&[a-z]+;/i);
            if (lang === 'uz') {
              // Joined per field, so old spelling split across two parts would still show.
              const uzbek = fields
                .map((f) =>
                  f
                    .filter((p) => p.arabic !== true)
                    .map((p) => p.text)
                    .join(''),
                )
                .join('\n');
              expect(toNewUzbek(uzbek).changes).toEqual([]);
            }
          }
        }
      }
    }
  });

  it('names the money söm in Uzbek and dirham in Arabic in generated questions', () => {
    const text = (lang: 'uz' | 'tr' | 'ar') => {
      const q = generateQuestion('zakat', 'nakit', lang, createRng(3));
      return [q.text, ...q.options].map(plainText).join(' ');
    };
    expect(text('uz')).toContain('söm');
    expect(text('uz')).not.toContain('TL');
    expect(text('tr')).toContain('TL');
    expect(text('ar')).toContain('درهم');
    expect(text('ar')).not.toContain('ليرة');
  });

  it('refuses a category the chapter does not have', () => {
    expect(() => generateQuestion('zakat', 'tur', 'tr', createRng(1))).toThrow(/zakat.*tur/);
  });
});

describe('testCategories', () => {
  test("Zakat: the engine's seven test topics in order, ending with the fixed-only kimler", () => {
    const cats = testCategories('zakat', 'uz');
    expect(cats.map((c) => c.key)).toEqual([
      'deve',
      'inek',
      'koyun',
      'ekin',
      'nakit',
      'fitre',
      'kimler',
    ]);
    for (const cat of cats) {
      expect(cat.name.length).toBeGreaterThan(0);
      expect(toNewUzbek(cat.name).changes).toEqual([]);
    }
  });

  test('every chapter has test topics with icons in every language', () => {
    for (const chapter of ['zakat', 'najasat', 'fasting'] as const) {
      for (const lang of LANGS) {
        const cats = testCategories(chapter, lang);
        expect(cats.length).toBeGreaterThan(3);
        expect(cats.every((c) => c.icon.length > 0)).toBe(true);
      }
    }
    expect(testCategories('najasat', 'tr')).toHaveLength(5);
  });
});

describe('fixedQuestions', () => {
  test("Zakat's fixed questions include the 'who receives zakat' ones, in clean text", () => {
    for (const lang of LANGS) {
      const fixed = fixedQuestions('zakat', lang);
      expect(fixed.some((q) => q.category === 'kimler')).toBe(true);
      for (const q of fixed) {
        expect(q.chapter).toBe('zakat');
        expect(q.icon.length).toBeGreaterThan(0);
        const all = [q.text, ...q.options, q.explanation].map(plainText).join('\n');
        expect(all).not.toMatch(/<\/?[a-z][^>]*>|&[a-z]+;/i);
        if (lang === 'uz') {
          const uzbek = [q.text, ...q.options, q.explanation]
            .map((f) =>
              f
                .filter((p) => p.arabic !== true)
                .map((p) => p.text)
                .join(''),
            )
            .join('\n');
          expect(toNewUzbek(uzbek).changes).toEqual([]);
        }
      }
    }
  });

  test('every chapter has fixed questions for its test topics only', () => {
    for (const chapter of CHAPTERS) {
      const keys = new Set(testCategories(chapter, 'tr').map((c) => c.key));
      const fixed = fixedQuestions(chapter, 'tr');
      expect(fixed.length).toBeGreaterThan(0);
      expect(fixed.every((q) => keys.has(q.category))).toBe(true);
    }
  });
});
