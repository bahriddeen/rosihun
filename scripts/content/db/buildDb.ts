/**
 * `npm run content:db` — builds content/content.db (Stage 2) from content/ only, so EAS and CI can build it
 * without resources/. Every record is checked against its schema on the way in. Re-running gives a
 * byte-identical file. The app opens it read-only (src/content/).
 *
 * Beside it, `content.db.version.json` holds a fingerprint of the file itself. The app names its copy on the
 * phone after it, so any change to the database (content, layout or formatting) replaces the old copy.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { z } from 'zod';

import { AccessSchema } from '../../../src/content/schema/access';
import { BookSchema } from '../../../src/content/schema/book';
import { type Lang, LANGS } from '../../../src/content/schema/common';
import {
  FIQH_FILES,
  FIQH_ITEM_SCHEMAS,
  FiqhChapterSchema,
  type FiqhKind,
  FiqhTablesSchema,
  ResourcesTabSchema,
} from '../../../src/content/schema/fiqh';
import { ManifestSchema } from '../../../src/content/schema/manifest';
import { QuestionSchema, TopicSchema } from '../../../src/content/schema/tests';
import { normalizeArabic } from '../../../src/content/text/arabic';
import { CONTENT_DIR } from '../paths';
import { renderChapter, renderPage } from './renderMarkdown';

const BOOK_ORDER = ['quduri', 'jawhara', 'lubab'] as const;
export const SCHEMA_VERSION = 1;

function readSchema<S extends z.ZodType>(contentDir: string, path: string, schema: S): z.infer<S> {
  const result = schema.safeParse(JSON.parse(readFileSync(join(contentDir, path), 'utf8')));
  if (!result.success) throw new Error(`${path}: ${z.prettifyError(result.error)}`);
  return result.data;
}

export type BuildDbResult = { file: string; bytes: number; counts: Record<string, number> };

export function buildDb(contentDir: string, outFile: string): BuildDbResult {
  const temp = `${outFile}.building`;
  rmSync(temp, { force: true });
  const db = new DatabaseSync(temp);
  const counts: Record<string, number> = {};
  const bump = (key: string) => {
    counts[key] = (counts[key] ?? 0) + 1;
  };
  try {
    db.exec(readFileSync(join(__dirname, 'schema.sql'), 'utf8'));
    db.exec('BEGIN');
    const insert = (sql: string) => db.prepare(sql);
    const meta = insert('INSERT INTO meta (key, value) VALUES (?, ?)');
    const book = insert('INSERT INTO books (id, ord, data) VALUES (?, ?, ?)');
    const chapter = insert(
      'INSERT INTO chapters (id, book_id, ord, kitab_id, kitab_index, part, part_count, title, subtitle, notes_html) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    );
    const paragraph = insert(
      'INSERT INTO paragraphs (seq, id, book_id, chapter_id, ord, kind, html) VALUES (?, ?, ?, ?, ?, ?, ?)',
    );
    const topic = insert('INSERT INTO topics (id, ord, volume, data) VALUES (?, ?, ?, ?)');
    const question = insert(
      'INSERT INTO questions (seq, id, volume, number, topic_id, section_id, data) VALUES (?, ?, ?, ?, ?, ?, ?)',
    );
    const fiqhItem = insert(
      'INSERT INTO fiqh_items (id, chapter, kind, ord, data) VALUES (?, ?, ?, ?, ?)',
    );
    const fiqhTables = insert('INSERT INTO fiqh_tables (chapter, data) VALUES (?, ?)');
    const document = insert('INSERT INTO documents (key, data) VALUES (?, ?)');
    const page = insert('INSERT INTO pages (id, html) VALUES (?, ?)');
    const searchParagraph = insert('INSERT INTO search_paragraphs (rowid, body) VALUES (?, ?)');
    const searchQuestion = insert(
      'INSERT INTO search_questions (rowid, uz, tr, ar) VALUES (?, ?, ?, ?)',
    );
    let paragraphSeq = 0;

    const manifest = readSchema(contentDir, 'manifest.json', ManifestSchema);
    meta.run('contentVersion', manifest.contentVersion);
    meta.run('schemaVersion', String(SCHEMA_VERSION));

    BOOK_ORDER.filter((id) => existsSync(join(contentDir, 'books', id, 'book.json'))).forEach(
      (id, bookOrd) => {
        const data = readSchema(contentDir, `books/${id}/book.json`, BookSchema);
        book.run(id, bookOrd + 1, JSON.stringify(data));
        bump('books');
        data.chapters.forEach((ref, ord) => {
          const path = `books/${id}/chapters/${ref.key}.md`;
          const rendered = renderChapter(readFileSync(join(contentDir, path), 'utf8'));
          if (rendered.frontMatter.id !== ref.id)
            throw new Error(`${path}: has ID ${rendered.frontMatter.id}, book.json says ${ref.id}`);
          chapter.run(
            ref.id,
            id,
            ord + 1,
            ref.kitabId,
            ref.kitabIndex,
            ref.part,
            ref.partCount,
            ref.title,
            ref.subtitle,
            rendered.notesHtml,
          );
          bump('chapters');
          rendered.paragraphs.forEach((p, pOrd) => {
            paragraphSeq++;
            paragraph.run(paragraphSeq, p.id, id, ref.id, pOrd + 1, p.kind, p.html);
            searchParagraph.run(paragraphSeq, normalizeArabic(p.text));
            bump('paragraphs');
          });
        });
      },
    );

    for (const t of readSchema(contentDir, 'tests/quduri/topics.json', TopicSchema.array())) {
      topic.run(t.id, t.order, t.volume, JSON.stringify(t));
      bump('topics');
    }
    readSchema(contentDir, 'tests/quduri/questions.json', QuestionSchema.array()).forEach(
      (q, index) => {
        const seq = index + 1;
        question.run(seq, q.id, q.volume, q.number, q.topicId, q.sectionId, JSON.stringify(q));
        bump('questions');
        const text = (lang: Lang) => [q.text[lang], ...q.options[lang]].join(' ');
        searchQuestion.run(seq, text('uz'), text('tr'), normalizeArabic(text('ar')));
      },
    );

    for (const fiqhChapter of FiqhChapterSchema.options) {
      for (const kind of Object.keys(FIQH_FILES) as FiqhKind[]) {
        const path = `fiqh/${fiqhChapter}/${FIQH_FILES[kind]}.json`;
        if (!existsSync(join(contentDir, path))) continue;
        readSchema(contentDir, path, z.array(FIQH_ITEM_SCHEMAS[kind])).forEach((item, ord) => {
          fiqhItem.run(item.id, fiqhChapter, kind, ord + 1, JSON.stringify(item));
          bump('fiqhItems');
        });
      }
      const tablesPath = `fiqh/${fiqhChapter}/tables.json`;
      if (existsSync(join(contentDir, tablesPath))) {
        fiqhTables.run(
          fiqhChapter,
          JSON.stringify(readSchema(contentDir, tablesPath, FiqhTablesSchema)),
        );
        bump('fiqhTables');
      }
    }

    document.run('access', JSON.stringify(readSchema(contentDir, 'access.json', AccessSchema)));
    document.run(
      'resources-tab',
      JSON.stringify(readSchema(contentDir, 'resources-tab.json', ResourcesTabSchema)),
    );
    for (const lang of LANGS) {
      page.run(
        `about-${lang}`,
        renderPage(readFileSync(join(contentDir, `pages/about.${lang}.md`), 'utf8')),
      );
    }

    db.exec('COMMIT');
    db.exec('VACUUM');
  } catch (error) {
    db.close();
    rmSync(temp, { force: true });
    throw error;
  }
  db.close();
  renameSync(temp, outFile);
  const version = createHash('sha256').update(readFileSync(outFile)).digest('hex').slice(0, 16);
  writeFileSync(`${outFile}.version.json`, `${JSON.stringify({ version })}\n`);
  return { file: outFile, bytes: statSync(outFile).size, counts };
}

if (require.main === module) {
  try {
    const result = buildDb(CONTENT_DIR, join(CONTENT_DIR, 'content.db'));
    console.log(
      `content:db — ${result.file}: ${(result.bytes / 1024 / 1024).toFixed(1)} MB`,
      result.counts,
    );
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
