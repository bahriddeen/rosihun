import type { Lang } from '../../../src/content/schema/common';
import { blockText, type DocxBlock } from '../lib/readDocx';

/**
 * Reads one Quduri question book (one language, one volume). The books are strictly laid out:
 *   KonuBal (book title), a few intro lines, then for each kitab a Balk1 heading, optional Balk2 bab
 *   headings, and questions: "N. text", four options "A) …" (Arabic: "أ) …"), the marker "İlgili Metin"
 *   followed by the Quduri passage, the marker "Şerhi (el-Cevhere en-Neyyire)" followed by the commentary.
 *   The book ends with an answer-key heading and a table of "N - C" lines.
 * Any line that fits none of this stops the build with its position, so nothing is skipped silently.
 */

export type ParsedQuestion = {
  number: number;
  topicIndex: number;
  sectionIndex: number | null;
  text: string;
  options: [string, string, string, string];
  answer: 0 | 1 | 2 | 3;
  passage: string;
  commentary: string;
};
export type ParsedBook = {
  topics: { title: string; sections: string[] }[];
  questions: ParsedQuestion[];
};

const KEY_HEADINGS: Record<Lang, string> = {
  uz: 'Javoblar kaliti',
  tr: 'Cevap Anahtarı',
  ar: 'مِفْتَاحُ الْإِجَابَاتِ',
};
const PASSAGE_MARKER = 'İlgili Metin';
const COMMENTARY_MARKER = 'Şerhi (el-Cevhere en-Neyyire)';

const NUMBER = '(\\d+|[٠-٩]+)';
const QUESTION = new RegExp(`^${NUMBER}\\.\\s+(.+)$`, 's');
const OPTION = /^([A-D]|[أبجد])\)\s*(.+)$/s;
const KEY_LINE = new RegExp(`^${NUMBER}\\s*-\\s*([A-D]|[أبجد])$`);
const LETTERS: Record<string, 0 | 1 | 2 | 3> = { A: 0, B: 1, C: 2, D: 3, أ: 0, ب: 1, ج: 2, د: 3 };

function toNumber(digits: string): number {
  return Number(digits.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)));
}

type Draft = Omit<ParsedQuestion, 'options' | 'answer' | 'passage' | 'commentary'> & {
  options: string[];
  passage: string[];
  commentary: string[];
};
type Mode = 'intro' | 'questions' | 'options' | 'passage' | 'commentary' | 'key';

export function parseQuestionBook(
  blocks: readonly DocxBlock[],
  lang: Lang,
  where: string,
): ParsedBook {
  const topics: ParsedBook['topics'] = [];
  const drafts: Draft[] = [];
  const answers = new Map<number, 0 | 1 | 2 | 3>();
  let mode: Mode = 'intro';

  blocks.forEach((block, index) => {
    const text = blockText(block);
    if (text === '') return;
    const fail = (why: string): never => {
      throw new Error(`${where} block ${index}: ${why}: "${text.slice(0, 80)}"`);
    };
    const current = drafts[drafts.length - 1];

    if (block.style === 'KonuBal') return;
    if (mode === 'key' || block.inTable) {
      const match = KEY_LINE.exec(text);
      if (match === null) return fail('expected an answer-key line');
      answers.set(
        toNumber(match[1] ?? ''),
        LETTERS[match[2] ?? ''] ?? fail('unknown answer letter'),
      );
      mode = 'key';
      return;
    }
    if (block.style === 'Balk1') {
      if (current !== undefined && current.options.length !== 4)
        fail(`question ${current.number} has ${current.options.length} options`);
      if (text === KEY_HEADINGS[lang]) mode = 'key';
      else {
        topics.push({ title: text, sections: [] });
        mode = 'questions';
      }
      return;
    }
    if (block.style === 'Balk2') {
      const topic = topics[topics.length - 1] ?? fail('a section heading before the first kitab');
      topic.sections.push(text);
      mode = 'questions';
      return;
    }
    if (mode === 'intro') return; // the volume number and the list of kitabs under the title

    const question = QUESTION.exec(text);
    if (question !== null && (mode === 'questions' || mode === 'commentary')) {
      if (current !== undefined && current.options.length !== 4)
        fail(`question ${current.number} has ${current.options.length} options`);
      const number = toNumber(question[1] ?? '');
      if (number !== drafts.length + 1) fail(`expected question ${drafts.length + 1}`);
      const topic = topics[topics.length - 1] ?? fail('a question before the first kitab');
      drafts.push({
        number,
        topicIndex: topics.length - 1,
        sectionIndex: topic.sections.length > 0 ? topic.sections.length - 1 : null,
        text: question[2] ?? '',
        options: [],
        passage: [],
        commentary: [],
      });
      mode = 'options';
      return;
    }
    if (current === undefined) return fail('unexpected line before the first question');
    if (mode === 'options') {
      const option = OPTION.exec(text);
      if (option !== null && LETTERS[option[1] ?? ''] === current.options.length) {
        current.options.push(option[2] ?? '');
        return;
      }
      if (text === PASSAGE_MARKER && current.options.length === 4) {
        mode = 'passage';
        return;
      }
      return fail(
        `question ${current.number}: expected option ${'ABCD'[current.options.length] ?? '?'}`,
      );
    }
    if (mode === 'passage') {
      if (text === COMMENTARY_MARKER) mode = 'commentary';
      else current.passage.push(text);
      return;
    }
    if (mode === 'commentary') {
      current.commentary.push(text);
      return;
    }
    return fail('unexpected line');
  });

  const questions = drafts.map((draft): ParsedQuestion => {
    const answer = answers.get(draft.number);
    if (answer === undefined)
      throw new Error(`${where}: no answer for question ${draft.number} in the key`);
    if (draft.options.length !== 4)
      throw new Error(`${where}: question ${draft.number} has ${draft.options.length} options`);
    if (draft.passage.length === 0 || draft.commentary.length === 0) {
      throw new Error(`${where}: question ${draft.number} has no passage or no commentary`);
    }
    const [a = '', b = '', c = '', d = ''] = draft.options;
    return {
      ...draft,
      options: [a, b, c, d],
      answer,
      passage: draft.passage.join('\n'),
      commentary: draft.commentary.join('\n'),
    };
  });
  if (answers.size !== questions.length) {
    throw new Error(
      `${where}: the key has ${answers.size} answers for ${questions.length} questions`,
    );
  }
  return { topics, questions };
}
