import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { z } from 'zod';

import { AccessSchema } from '../../../src/content/schema/access';
import { BookSchema } from '../../../src/content/schema/book';
import { LANGS } from '../../../src/content/schema/common';
import {
  FIQH_FILES,
  FIQH_ITEM_SCHEMAS,
  FiqhChapterSchema,
  type FiqhKind,
  FiqhTablesSchema,
  ResourcesTabSchema,
} from '../../../src/content/schema/fiqh';
import { IdsLockSchema } from '../../../src/content/schema/idsLock';
import { ManifestSchema } from '../../../src/content/schema/manifest';
import { QuestionSchema, TopicSchema } from '../../../src/content/schema/tests';
import { renderChapter } from '../db/renderMarkdown';
import { computeContentVersion, listContentFiles, sha256File } from '../lib/manifest';
import { toNewUzbek } from '../../../src/content/text/uzbek';
import { ROOT } from '../paths';
import { CONTENT_FONTS, uncoveredCharacters } from './fontCoverage';

/**
 * `npm run content:check` (docs/PLAN.md §5): proves the content in content/ is complete and consistent,
 * so a broken file never reaches the app. It reports every problem it finds, each against its file:
 * schemas, IDs used twice, the ID lock (append-only, nothing deleted), links, counts, old Uzbek spelling,
 * edits made after the last build, source files changed since then, and characters no bundled font has.
 */

export type CheckIssue = { file: string; message: string };
export type CheckResult = { issues: CheckIssue[]; emoji: string[] };
export type CheckOptions = {
  /** Where the manifest's source paths are relative to (default: the repository). */
  root?: string;
  fonts?: readonly string[];
};

const BOOKS = ['quduri', 'jawhara', 'lubab'] as const;
const REQUIRED_FIQH_KINDS: readonly FiqhKind[] = ['question', 'flashcard'];
const message = (error: unknown) => (error instanceof Error ? error.message : String(error));
/** A schema error on one line: "✖ Too small: expected array to have >=4 items → at options.tr". */
const schemaError = (error: z.ZodError) => z.prettifyError(error).replace(/\s*\n\s*/g, ' ');

/** Every `uz` text of every localized field, however deep. */
function uzbekTexts(value: unknown, out: string[]): string[] {
  if (Array.isArray(value)) value.forEach((item) => uzbekTexts(item, out));
  else if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const keys = Object.keys(record);
    if (keys.length === 3 && 'uz' in record && 'tr' in record && 'ar' in record) {
      for (const text of [record.uz].flat()) if (typeof text === 'string') out.push(text);
    } else Object.values(record).forEach((inner) => uzbekTexts(inner, out));
  }
  return out;
}

export function checkContent(contentDir: string, options: CheckOptions = {}): CheckResult {
  const root = options.root ?? ROOT;
  const fonts = options.fonts ?? CONTENT_FONTS;
  const issues: CheckIssue[] = [];
  const add = (file: string, text: string) => issues.push({ file, message: text });

  function read<S extends z.ZodType>(path: string, schema: S, required = true): z.infer<S> | null {
    const full = join(contentDir, path);
    if (!existsSync(full)) {
      if (required) add(path, 'missing');
      return null;
    }
    let json: unknown;
    try {
      json = JSON.parse(readFileSync(full, 'utf8'));
    } catch (error) {
      add(path, `not valid JSON (${message(error)})`);
      return null;
    }
    const result = schema.safeParse(json);
    if (!result.success) {
      add(path, schemaError(result.error));
      return null;
    }
    return result.data;
  }

  /**
   * A list file, checked item by item: a bad item is reported by its ID, and the rest still counts for
   * the other checks (so one broken question does not make all 1,171 look missing).
   */
  function readItems<S extends z.ZodType>(
    path: string,
    itemSchema: S,
    required = true,
  ): { items: z.infer<S>[]; ids: string[]; raw: Record<string, unknown>[] } {
    const items: z.infer<S>[] = [];
    const raw: Record<string, unknown>[] = [];
    (read(path, z.array(z.unknown()), required) ?? []).forEach((element, index) => {
      const record =
        element !== null && typeof element === 'object' ? (element as Record<string, unknown>) : {};
      raw.push(record);
      const result = itemSchema.safeParse(element);
      if (result.success) items.push(result.data);
      else {
        const label = typeof record.id === 'string' ? record.id : `item ${index + 1}`;
        add(path, `${label}: ${schemaError(result.error)}`);
      }
    });
    const ids = raw.map((r) => r.id).filter((id): id is string => typeof id === 'string');
    return { items, ids, raw };
  }

  // Every ID must be unique; the ones the lock issues are collected to compare with the lock.
  const owners = new Map<string, string>();
  const locked = new Map<string, string>();
  const claim = (id: string, file: string, inLock = true) => {
    const other = owners.get(id);
    if (other !== undefined) add(file, `the ID ${id} is used twice (also in ${other})`);
    else owners.set(id, file);
    if (inLock) locked.set(id, file);
  };

  // Books and their chapters.
  const partIds = new Set<string>();
  const paragraphIds = new Set<string>();
  const quduriKitabs = new Set<string>();
  for (const bookId of BOOKS) {
    const path = `books/${bookId}/book.json`;
    const book = read(path, BookSchema);
    if (book === null) continue;
    const kitabs = new Set<string>();
    for (const ref of book.chapters) {
      claim(ref.id, path, false);
      partIds.add(ref.id);
      if (!kitabs.has(ref.kitabId)) {
        kitabs.add(ref.kitabId);
        claim(ref.kitabId, path, !ref.kitabId.endsWith('-k00'));
        if (bookId === 'quduri') quduriKitabs.add(ref.kitabId);
      }
      const mdPath = `books/${bookId}/chapters/${ref.key}.md`;
      if (!existsSync(join(contentDir, mdPath))) {
        add(mdPath, 'missing');
        continue;
      }
      try {
        const rendered = renderChapter(readFileSync(join(contentDir, mdPath), 'utf8'));
        if (rendered.frontMatter.id !== ref.id)
          add(mdPath, `has the ID ${rendered.frontMatter.id}; book.json says ${ref.id}`);
        if (rendered.paragraphs.length !== ref.paragraphCount) {
          add(
            mdPath,
            `has ${rendered.paragraphs.length} paragraphs; book.json says ${ref.paragraphCount}`,
          );
        }
        for (const p of rendered.paragraphs) {
          claim(p.id, mdPath);
          paragraphIds.add(p.id);
        }
      } catch (error) {
        add(mdPath, message(error));
      }
    }
  }

  // Quduri tests: topics are kitabs; questions point at topics, sections and book paragraphs.
  const topicsPath = 'tests/quduri/topics.json';
  const questionsPath = 'tests/quduri/questions.json';
  const topics = readItems(topicsPath, TopicSchema).items;
  const questionFile = readItems(questionsPath, QuestionSchema);
  const questions = questionFile.items;
  for (const id of questionFile.ids) claim(id, questionsPath);
  const topicById = new Map(topics.map((t) => [t.id, t]));
  for (const t of topics) {
    if (!quduriKitabs.has(t.id)) add(topicsPath, `the topic ${t.id} is not a Quduri kitab`);
    for (const s of t.sections) claim(s.id, topicsPath);
    const count = questionFile.raw.filter((q) => q.topicId === t.id).length;
    if (count !== t.questionCount)
      add(
        topicsPath,
        `the topic ${t.id} says ${t.questionCount} questions, but ${count} point to it`,
      );
  }
  for (const q of questions) {
    const t = topicById.get(q.topicId);
    if (t === undefined) add(questionsPath, `${q.id}: the topic ${q.topicId} does not exist`);
    else if (q.sectionId !== null && !t.sections.some((s) => s.id === q.sectionId)) {
      add(questionsPath, `${q.id}: the section ${q.sectionId} is not in the topic ${q.topicId}`);
    }
    for (const [kind, link] of [
      ['passage', q.passage.link],
      ['commentary', q.commentary.link],
    ] as const) {
      if (link === null) continue;
      if (!partIds.has(link.chapterId))
        add(
          questionsPath,
          `${q.id}: the ${kind} links to the chapter ${link.chapterId}, which does not exist`,
        );
      for (const id of link.paragraphIds) {
        if (!paragraphIds.has(id))
          add(
            questionsPath,
            `${q.id}: the ${kind} links to the paragraph ${id}, which does not exist`,
          );
      }
    }
  }

  // Fiqh chapters.
  const tableIds = new Map<string, Set<string>>();
  const flashcards = new Map<string, number>();
  for (const chapter of FiqhChapterSchema.options) {
    for (const kind of Object.keys(FIQH_FILES) as FiqhKind[]) {
      const path = `fiqh/${chapter}/${FIQH_FILES[kind]}.json`;
      const file = readItems(path, FIQH_ITEM_SCHEMAS[kind], REQUIRED_FIQH_KINDS.includes(kind));
      for (const id of file.ids) claim(id, path);
      if (kind === 'flashcard') flashcards.set(chapter, file.raw.length);
    }
    const tablesPath = `fiqh/${chapter}/tables.json`;
    const doc = read(tablesPath, FiqhTablesSchema);
    if (doc === null) continue;
    if (doc.chapter !== chapter) add(tablesPath, `says it is the ${doc.chapter} chapter`);
    for (const table of doc.tables) claim(table.id, tablesPath);
    tableIds.set(chapter, new Set(doc.tables.map((table) => table.id)));
  }

  // Small documents and pages.
  read('access.json', AccessSchema);
  const tab = read('resources-tab.json', ResourcesTabSchema);
  for (const deck of tab?.flashcardDecks ?? []) {
    const actual = flashcards.get(deck.chapter) ?? 0;
    if (actual !== deck.count)
      add(
        'resources-tab.json',
        `the ${deck.chapter} deck says ${deck.count} flashcards, the chapter has ${actual}`,
      );
  }
  for (const entry of tab?.tables ?? []) {
    if (tableIds.get(entry.chapter)?.has(entry.tableId) !== true) {
      add('resources-tab.json', `the table ${entry.tableId} (${entry.chapter}) does not exist`);
    }
  }
  for (const lang of LANGS) {
    if (!existsSync(join(contentDir, `pages/about.${lang}.md`)))
      add(`pages/about.${lang}.md`, 'missing');
  }

  // The ID lock: append-only; every content ID it issued is there, and nothing was deleted.
  const lock = read('ids.lock.json', IdsLockSchema);
  if (lock !== null) {
    const active = new Map<string, string>();
    const removed = new Set<string>();
    for (const [scope, state] of Object.entries(lock.scopes)) {
      const numbers = new Set<number>();
      for (const [id, entry] of Object.entries(state.entries)) {
        if (entry.removed === true) removed.add(id);
        else active.set(id, scope);
        const n = Number(/(\d+)$/.exec(id)?.[1] ?? Number.NaN);
        if (!Number.isInteger(n) || n < 1 || n >= state.next) {
          add(
            'ids.lock.json',
            `scope ${scope}: ${id} does not fit its counter (next = ${state.next})`,
          );
        } else numbers.add(n);
      }
      const missing: number[] = [];
      for (let n = 1; n < state.next; n++) if (!numbers.has(n)) missing.push(n);
      if (missing.length > 0) {
        add(
          'ids.lock.json',
          `scope ${scope}: the entries numbered ${missing.slice(0, 10).join(', ')} are missing (IDs must never be deleted)`,
        );
      }
    }
    for (const [id, file] of locked) {
      if (removed.has(id)) add('ids.lock.json', `${id} is marked removed, but ${file} uses it`);
      else if (!active.has(id)) add('ids.lock.json', `${id} (in ${file}) has no entry`);
    }
    for (const [id, scope] of active) {
      if (!locked.has(id))
        add(
          'ids.lock.json',
          `${id} (scope ${scope}) is not in the content: mark it removed or re-run npm run content:build`,
        );
    }
  }

  // Uzbek in the new letters only (Q5).
  for (const file of listContentFiles(contentDir)) {
    if (file === 'ids.lock.json' || !(file.endsWith('.json') || file === 'pages/about.uz.md'))
      continue;
    const text = readFileSync(join(contentDir, file), 'utf8');
    let texts: string[];
    try {
      texts = file.endsWith('.json') ? uzbekTexts(JSON.parse(text), []) : [text];
    } catch {
      continue; // not valid JSON: already reported above
    }
    const words = new Set(texts.flatMap((t) => toNewUzbek(t).changes.map((c) => c.from)));
    if (words.size > 0)
      add(
        file,
        `old Uzbek spelling (${words.size} words), e.g. ${[...words].slice(0, 8).join(', ')}`,
      );
  }

  // The manifest: content unchanged since the last build, and (when the sources are here) sources unchanged too.
  const manifest = read('manifest.json', ManifestSchema);
  if (manifest !== null) {
    const actual = computeContentVersion(contentDir);
    if (actual !== manifest.contentVersion) {
      add(
        'manifest.json',
        `the content changed after the last build (now ${actual}, manifest ${manifest.contentVersion}): run npm run content:build`,
      );
    }
    if (existsSync(join(root, 'resources'))) {
      for (const [path, hash] of Object.entries(manifest.sources)) {
        const full = join(root, path);
        if (!existsSync(full)) add('manifest.json', `${path} no longer exists`);
        else if (sha256File(full) !== hash)
          add('manifest.json', `${path} changed since the last build: run npm run content:build`);
      }
    }
  }

  // Every character has a font (emoji use the phone's emoji font and are only listed).
  const uncovered = new Map<string, string>();
  const emoji = new Set<string>();
  for (const file of listContentFiles(contentDir)) {
    const text = readFileSync(join(contentDir, file), 'utf8');
    for (const char of uncoveredCharacters(text, fonts))
      if (!uncovered.has(char)) uncovered.set(char, file);
    for (const char of new Set(text)) if (/\p{Extended_Pictographic}/u.test(char)) emoji.add(char);
  }
  for (const [char, file] of uncovered) {
    const code = (char.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0');
    add(file, `the character "${char}" (U+${code}) is in no bundled font`);
  }

  return { issues, emoji: [...emoji].sort() };
}
