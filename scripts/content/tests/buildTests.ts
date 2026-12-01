import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { BookSchema } from '../../../src/content/schema/book';
import { LANGS, type Lang } from '../../../src/content/schema/common';
import {
  type Question,
  QuestionSchema,
  type Topic,
  TopicSchema,
} from '../../../src/content/schema/tests';
import { normalizeArabic } from '../../../src/content/text/arabic';
import type { BuildContext } from '../context';
import { assignIds, finishIds, type IdReport } from '../lib/ids';
import { readBookParagraphs } from '../lib/readChapters';
import { readDocx } from '../lib/readDocx';
import { SOURCES } from '../paths';
import { flattenBook, linkPassage } from './linkPassages';
import { mergeLanguages, type MergedVolume } from './mergeLanguages';
import { parseQuestionBook, type ParsedBook } from './parseQuestionBook';
import TOPIC_MAP from './topic-map.json';

const VOLUMES = [1, 2, 3, 4] as const;
const pad = (n: number, width: number) => String(n).padStart(width, '0');

/** Quduri kitab IDs by normalized Arabic title, read from the books step's output. */
function quduriKitabs(contentDir: string): Map<string, string> {
  const book = BookSchema.parse(
    JSON.parse(readFileSync(join(contentDir, 'books/quduri/book.json'), 'utf8')),
  );
  return new Map(
    book.chapters.filter((c) => c.part === 1).map((c) => [normalizeArabic(c.title), c.kitabId]),
  );
}

function topicId(arTitle: string, kitabs: Map<string, string>): string {
  const mapped = (TOPIC_MAP as Record<string, string>)[arTitle];
  const id = mapped ?? kitabs.get(normalizeArabic(arTitle));
  if (id === undefined) {
    throw new Error(
      `Test topic "${arTitle}" matches no Quduri kitab title. Add it to scripts/content/tests/topic-map.json.`,
    );
  }
  return id;
}

/** Tests step: the 12 Quduri question books → `content/tests/quduri/{questions,topics}.json`. */
export async function buildTests(ctx: BuildContext): Promise<void> {
  const kitabs = quduriKitabs(ctx.writer.dir);
  const volumes: MergedVolume[] = [];
  for (const volume of VOLUMES) {
    const books = {} as Record<Lang, ParsedBook>;
    for (const lang of LANGS) {
      const path = ctx.useSource(SOURCES.questionBooks[lang][volume - 1] ?? '');
      books[lang] = parseQuestionBook((await readDocx(path)).blocks, lang, path);
    }
    const merged = mergeLanguages(books, `volume ${volume}`);
    ctx.reports.notes.push(...merged.differences);
    volumes.push(merged);
  }

  // IDs: one scope for all questions, one per topic for its sections.
  const all = volumes.flatMap((v, i) =>
    v.questions.map((q) => ({ volume: VOLUMES[i] ?? 1, q, v })),
  );
  const questionIds = assignIds(
    ctx.lock,
    'quduri:questions',
    (n) => `qd-${pad(n, 4)}`,
    all.map(({ q }) => [q.text.ar, ...q.options.ar].join(' | ')),
  );
  const reports: IdReport[] = [questionIds.report];

  const topics: Topic[] = [];
  const topicIdsByVolume = volumes.map((v, i) =>
    v.topics.map((topic, t) => {
      const id = topicId(topic.titles.ar, kitabs);
      if (topics.some((t) => t.id === id)) throw new Error(`Two test topics match the kitab ${id}`);
      const sections = assignIds(
        ctx.lock,
        `${id}:sections`,
        (n) => `${id}-s${pad(n, 2)}`,
        topic.sections.map((s) => s.ar),
      );
      reports.push(sections.report);
      topics.push({
        id,
        order: topics.length + 1,
        volume: VOLUMES[i] ?? 1,
        titles: { ...topic.titles, uz: ctx.uzbek(topic.titles.uz, `topic ${id}`) },
        sections: topic.sections.map((titles, s) => ({
          id: sections.ids[s] ?? '',
          titles: { ...titles, uz: ctx.uzbek(titles.uz, `topic ${id}`) },
        })),
        questionCount: v.questions.filter((q) => q.topicIndex === t).length,
      });
      return id;
    }),
  );
  finishIds(reports);
  ctx.reports.ids.push(...reports);

  const questions: Question[] = all.map(({ volume, q }, index) => {
    const id = questionIds.ids[index] ?? '';
    const topicIds = topicIdsByVolume[volume - 1] ?? [];
    const tId = topicIds[q.topicIndex] ?? '';
    const topic = topics.find((t) => t.id === tId);
    return QuestionSchema.parse({
      id,
      volume,
      number: q.number,
      topicId: tId,
      sectionId: q.sectionIndex === null ? null : (topic?.sections[q.sectionIndex]?.id ?? null),
      text: { ...q.text, uz: ctx.uzbek(q.text.uz, id) },
      options: { ...q.options, uz: q.options.uz.map((o) => ctx.uzbek(o, id)) },
      answer: q.answer,
      shuffle: q.shuffle,
      passage: { text: q.passage, link: null },
      commentary: { text: q.commentary, link: null },
    });
  });

  // "Read in book": link each passage to the Quduri (topic kitab first) and each commentary excerpt to al-Jawhara.
  // A commentary excerpt that fits several places in al-Jawhara (e.g. «وَقَدْ بَيَّنَّا ذَلِكَ») gets no link
  // rather than a guess (owner, 27 Nov 2026).
  const quduri = flattenBook(readBookParagraphs(ctx.writer.dir, 'quduri'));
  const jawhara = flattenBook(readBookParagraphs(ctx.writer.dir, 'jawhara'));
  for (const q of questions) {
    q.passage.link = linkPassage(q.passage.text, quduri, q.topicId);
    q.commentary.link = linkPassage(q.commentary.text, jawhara, null, { onlyIfUnique: true });
    if (q.passage.link === null)
      ctx.reports.links.push({ questionId: q.id, kind: 'passage', text: q.passage.text });
    if (q.commentary.link === null) {
      ctx.reports.links.push({ questionId: q.id, kind: 'commentary', text: q.commentary.text });
    }
  }
  ctx.counts['tests.quduri.links.passage'] = questions.filter(
    (q) => q.passage.link !== null,
  ).length;
  ctx.counts['tests.quduri.links.commentary'] = questions.filter(
    (q) => q.commentary.link !== null,
  ).length;

  ctx.writer.writeJson(
    'tests/quduri/topics.json',
    topics.map((t) => TopicSchema.parse(t)),
  );
  ctx.writer.writeJson(
    'tests/quduri/questions.json',
    questions.map((q) => QuestionSchema.parse(q)),
  );
  for (const volume of VOLUMES) {
    ctx.counts[`tests.quduri.questions.v${volume}`] = questions.filter(
      (q) => q.volume === volume,
    ).length;
  }
  ctx.counts['tests.quduri.questions'] = questions.length;
  ctx.counts['tests.quduri.topics'] = topics.length;
  ctx.counts['tests.quduri.sections'] = topics.reduce((sum, t) => sum + t.sections.length, 0);
}
