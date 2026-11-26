import { LANGS, type Lang, type Localized } from '../../../src/content/schema/common';
import type { FiqhRecord } from './fiqhRows';
import type { QuizApp } from './loadQuizApp';
import { htmlToText } from './refTables';

/**
 * The Fasting chapter's fixed exercises, read from its HTML app (the only Fasting source, Q7):
 * the concept questions (also used as its flashcards, as the app does), and the matching and
 * sorting sets that are not randomly generated. Random sets are app logic, ported with the generators.
 */

type Concept = { cat: string; q: string; o: string[]; e: string };
type MatchSet = { name: string; pairs: [string, string][]; gen?: boolean };
type SortSet = { name: string; bins: string[]; items: [string, number][] };

function perLang<T>(app: QuizApp, read: () => T): Record<Lang, T> {
  const out = {} as Record<Lang, T>;
  for (const lang of LANGS) {
    app.setLang(lang);
    out[lang] = read();
  }
  return out;
}

function sameLength(values: Record<Lang, readonly unknown[]>, where: string): number {
  const lengths = LANGS.map((lang) => values[lang].length);
  if (lengths.some((n) => n !== lengths[0]))
    throw new Error(`${where}: ${lengths.join(' / ')} items in uz / tr / ar`);
  return lengths[0] ?? 0;
}

const text = (html: string) => htmlToText(html);

/** A fixed random function, so the random parts of the app's set builders are repeatable (and then dropped). */
function fixedRng(): () => number {
  let state = 42;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

export function fastingConcepts(app: QuizApp): {
  questions: FiqhRecord<'question'>[];
  flashcards: FiqhRecord<'flashcard'>[];
} {
  const concepts = perLang(app, () => app.call('concepts') as Concept[]);
  const ui = JSON.parse(JSON.stringify(app.engine.UI)) as Record<
    Lang,
    { cats: Record<string, string> }
  >;
  const count = sameLength(concepts, 'fasting concepts');
  const questions: FiqhRecord<'question'>[] = [];
  const flashcards: FiqhRecord<'flashcard'>[] = [];
  for (let i = 0; i < count; i++) {
    const at = (lang: Lang): Concept => {
      const c = concepts[lang][i];
      if (c === undefined || c.o.length !== 4)
        throw new Error(`fasting concept ${i + 1} (${lang}) needs 4 options`);
      if (c.cat !== concepts.ar[i]?.cat)
        throw new Error(`fasting concept ${i + 1}: category differs in ${lang}`);
      return c;
    };
    const loc = (read: (c: Concept, lang: Lang) => string): Localized => ({
      uz: read(at('uz'), 'uz'),
      tr: read(at('tr'), 'tr'),
      ar: read(at('ar'), 'ar'),
    });
    const topic = loc((c, lang) => {
      const name = ui[lang].cats[c.cat];
      if (name === undefined)
        throw new Error(`fasting: no ${lang} name for the category "${c.cat}"`);
      return name;
    });
    const options = (lang: Lang) => at(lang).o.map(text) as [string, string, string, string];
    // In the app the first option is always the right one; options are shuffled when shown.
    questions.push({
      number: i + 1,
      topic,
      text: loc((c) => text(c.q)),
      options: { uz: options('uz'), tr: options('tr'), ar: options('ar') },
      answer: 0,
      explanation: loc((c) => text(c.e)),
    });
    flashcards.push({
      number: i + 1,
      topic,
      front: loc((c) => text(c.q)),
      back: loc((c) => text(c.o[0] ?? '')),
      explanation: loc((c) => text(c.e)),
    });
  }
  return { questions, flashcards };
}

export function fastingMatching(app: QuizApp): FiqhRecord<'matching'>[] {
  const sets = perLang(app, () => {
    app.setRng(fixedRng());
    return (app.call('matchSets') as MatchSet[]).filter((set) => set.gen !== true);
  });
  sameLength(sets, 'fasting matching sets');
  return sets.ar.flatMap((set, s) => {
    const inLang = (lang: Lang) => sets[lang][s] ?? { name: '', pairs: [] };
    sameLength(
      { uz: inLang('uz').pairs, tr: inLang('tr').pairs, ar: set.pairs },
      `fasting matching set ${s + 1}`,
    );
    const name: Localized = {
      uz: text(inLang('uz').name),
      tr: text(inLang('tr').name),
      ar: text(set.name),
    };
    return set.pairs.map((_, p) => {
      const side = (k: 0 | 1): Localized => ({
        uz: text(inLang('uz').pairs[p]?.[k] ?? ''),
        tr: text(inLang('tr').pairs[p]?.[k] ?? ''),
        ar: text(set.pairs[p]?.[k] ?? ''),
      });
      return { set: name, left: side(0), right: side(1) };
    });
  });
}

export function fastingSorting(app: QuizApp): FiqhRecord<'sorting'>[] {
  const sets = perLang(app, () => {
    app.setRng(fixedRng());
    return app.call('sortSets') as SortSet[];
  });
  sameLength(sets, 'fasting sorting sets');
  return sets.ar.flatMap((set, s) => {
    const inLang = (lang: Lang) => sets[lang][s] ?? { name: '', bins: [], items: [] };
    sameLength(
      { uz: inLang('uz').items, tr: inLang('tr').items, ar: set.items },
      `fasting sorting set ${s + 1}`,
    );
    const name: Localized = {
      uz: text(inLang('uz').name),
      tr: text(inLang('tr').name),
      ar: text(set.name),
    };
    return set.items.map(([, bin], i) => {
      for (const lang of LANGS) {
        if (inLang(lang).items[i]?.[1] !== bin)
          throw new Error(`fasting sorting set ${s + 1} item ${i + 1}: group differs in ${lang}`);
      }
      const pick = (lang: Lang, read: (s: SortSet) => string) => text(read(inLang(lang)));
      const loc = (read: (s: SortSet) => string): Localized => ({
        uz: pick('uz', read),
        tr: pick('tr', read),
        ar: pick('ar', read),
      });
      return {
        set: name,
        item: loc((x) => x.items[i]?.[0] ?? ''),
        group: loc((x) => x.bins[bin] ?? ''),
      };
    });
  });
}
