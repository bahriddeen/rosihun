import { LANGS, type Lang, type Localized } from '../../../src/content/schema/common';
import { normalizeArabic } from '../../../src/content/text/arabic';
import type { ParsedBook } from './parseQuestionBook';

/**
 * Joins the three language versions of one question volume into one record per question.
 * The books are parallel, so question N is the same question in every language; anything that
 * should be identical (count, topic, section, answer) must be, or the build stops.
 * Passages and commentary are Arabic in every book; the Arabic book's copy is used.
 */

type Options4 = [string, string, string, string];
export type MergedQuestion = {
  number: number;
  topicIndex: number;
  sectionIndex: number | null;
  text: Localized;
  options: Record<Lang, Options4>;
  answer: 0 | 1 | 2 | 3;
  /** false when an option refers to the others ("all of the above", "A and B"): keep the order. */
  shuffle: boolean;
  passage: string;
  commentary: string;
};
export type MergedVolume = {
  topics: { titles: Localized; sections: Localized[] }[];
  questions: MergedQuestion[];
  /** Differences that do not stop the build but should be checked. */
  differences: string[];
};

const LATIN_POSITION = /yukarıdaki|öncekiler|yuqoridagi|bu cevaplar|\b[a-d] (ve|va) [a-d]\b/i;
const LATIN_WHOLE =
  /^(hepsi|hiçbiri|hammasi|barchasi|barçasi|hech biri|heç biri|ulardan hech biri|ulardan heç biri)[.!]?$/i;
const ARABIC_POSITION = /ما سبق|ما ذكر|^[ابجد] و ?[ابجد]$/;
const ARABIC_WHOLE = /^(الكل|جميع ما|كل ما)/;

/** Whether an answer option only makes sense in its place (it points at the other options). */
export function isOrderDependent(lang: Lang, option: string): boolean {
  if (lang === 'ar') {
    const n = normalizeArabic(option);
    return ARABIC_POSITION.test(n) || ARABIC_WHOLE.test(n);
  }
  const text = option.trim().toLocaleLowerCase(lang === 'tr' ? 'tr' : 'uz');
  return LATIN_POSITION.test(text) || LATIN_WHOLE.test(text);
}

function localized(pick: (lang: Lang) => string): Localized {
  return { uz: pick('uz'), tr: pick('tr'), ar: pick('ar') };
}

export function mergeLanguages(books: Record<Lang, ParsedBook>, where: string): MergedVolume {
  const { ar } = books;
  for (const lang of LANGS) {
    if (books[lang].questions.length !== ar.questions.length) {
      throw new Error(
        `${where}: ${books.uz.questions.length} questions in uz, ${books.tr.questions.length} in tr, ${ar.questions.length} in ar`,
      );
    }
    const shape = (b: ParsedBook) => b.topics.map((t) => t.sections.length).join(',');
    if (books[lang].topics.length !== ar.topics.length || shape(books[lang]) !== shape(ar)) {
      throw new Error(
        `${where}: the kitab and bab headings of ${lang} do not match the Arabic book`,
      );
    }
  }

  const differences: string[] = [];
  const questions = ar.questions.map((arQuestion, index): MergedQuestion => {
    const all = localizedQuestions(books, index);
    const label = `${where} question ${arQuestion.number}`;
    for (const lang of LANGS) {
      const q = all[lang];
      if (q.number !== arQuestion.number)
        throw new Error(`${label}: numbered ${q.number} in ${lang}`);
      if (q.answer !== arQuestion.answer)
        throw new Error(`${label}: the answer in ${lang} differs from the Arabic book`);
      if (q.topicIndex !== arQuestion.topicIndex || q.sectionIndex !== arQuestion.sectionIndex) {
        throw new Error(`${label}: sits under a different topic or section in ${lang}`);
      }
      if (lang === 'ar') continue;
      if (normalizeArabic(q.passage) !== normalizeArabic(arQuestion.passage)) {
        differences.push(`${label}: the ${lang} passage differs from the Arabic one`);
      }
      if (normalizeArabic(q.commentary) !== normalizeArabic(arQuestion.commentary)) {
        differences.push(`${label}: the ${lang} commentary differs from the Arabic one`);
      }
    }
    return {
      number: arQuestion.number,
      topicIndex: arQuestion.topicIndex,
      sectionIndex: arQuestion.sectionIndex,
      text: localized((lang) => all[lang].text),
      options: { uz: all.uz.options, tr: all.tr.options, ar: all.ar.options },
      answer: arQuestion.answer,
      shuffle: !LANGS.some((lang) => all[lang].options.some((o) => isOrderDependent(lang, o))),
      passage: arQuestion.passage,
      commentary: arQuestion.commentary,
    };
  });

  const topics = ar.topics.map((topic, t) => ({
    titles: localized((lang) => books[lang].topics[t]?.title ?? ''),
    sections: topic.sections.map((_, s) =>
      localized((lang) => books[lang].topics[t]?.sections[s] ?? ''),
    ),
  }));
  return { topics, questions, differences };
}

function localizedQuestions(books: Record<Lang, ParsedBook>, index: number) {
  const pick = (lang: Lang) => {
    const q = books[lang].questions[index];
    if (q === undefined) throw new Error(`question ${index + 1} missing in ${lang}`);
    return q;
  };
  return { uz: pick('uz'), tr: pick('tr'), ar: pick('ar') };
}
