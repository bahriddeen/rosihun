import type { FiqhChapter } from '@/content/schema/fiqh';

import { createRng } from '../../rng';
import { plainText } from '../../richText';
import { hintFor, rulingsSets, workshopCategories, workshopProblem } from '../../questions';
import { exercisesOf } from '../data';

const LANGS = ['uz', 'tr', 'ar'] as const;
const CHAPTERS: FiqhChapter[] = ['zakat', 'fasting', 'najasat'];
const OLD_UZBEK = /[oOgG][ʻ‘'`]|sh|ch/i;

describe('exercisesOf', () => {
  test('Zakat and Fasting: the workshop first; Najasat: the rulings table in its place', () => {
    const rest = ['matching', 'sorting', 'truefalse', 'flashcards', 'competition'];
    expect(exercisesOf('zakat')).toEqual(['workshop', ...rest]);
    expect(exercisesOf('fasting')).toEqual(['workshop', ...rest]);
    expect(exercisesOf('najasat')).toEqual(['rulings', ...rest]);
  });
});

describe('every exercise of every chapter builds in all three languages, Uzbek without oʻ gʻ', () => {
  test.each(LANGS)('workshop problems and hints (%s)', (lang) => {
    for (const chapter of CHAPTERS) {
      const categories = workshopCategories(chapter);
      expect(categories.length > 0).toBe(exercisesOf(chapter).includes('workshop'));
      for (const category of categories) {
        const hint = hintFor(chapter, category, lang);
        expect(hint.length).toBeGreaterThan(10);
        for (let seed = 1; seed <= 15; seed++) {
          const { question, work } = workshopProblem(chapter, category, lang, createRng(seed));
          expect(question.category).toBe(category);
          if (work.type === 'herd') {
            expect(work.keys.length).toBeGreaterThan(0);
            expect(work.solutions.length).toBeGreaterThan(0);
          } else {
            expect(work.unit.length).toBeGreaterThan(0);
          }
          if (lang === 'uz') {
            const text = [plainText(question.text), plainText(question.explanation), hint];
            if (work.type === 'num') text.push(work.unit);
            expect(text.join(' ')).not.toMatch(OLD_UZBEK);
            expect(text.join(' ')).not.toMatch(/\bTL\b/);
          }
        }
      }
    }
  });

  test.each(LANGS)('the Najasat rulings table (%s)', (lang) => {
    const sets = rulingsSets(lang);
    expect(sets).toHaveLength(3);
    for (const set of sets) {
      expect(set.items.length).toBeGreaterThan(3);
      for (const item of set.items) {
        expect(item.groups.length).toBeGreaterThan(0);
        for (const group of item.groups) {
          expect(group.options[group.answer]).toBeTruthy();
          expect(group.imam.length).toBeGreaterThan(0);
        }
        if (lang === 'uz') {
          const text = [
            set.name,
            item.word,
            item.why,
            ...item.groups.flatMap((g) => [g.imam, ...g.options]),
          ];
          expect(text.join(' ')).not.toMatch(OLD_UZBEK);
        }
      }
    }
  });

  test('a chapter without a workshop has no workshop problems', () => {
    expect(workshopCategories('najasat')).toEqual([]);
    expect(() => workshopProblem('najasat', 'kan', 'uz', createRng(1))).toThrow();
  });
});
