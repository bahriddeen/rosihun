-- content.db: the read-only content database that ships inside the app (docs/PLAN.md §5 step 8).
-- Built by scripts/content/db/buildDb.ts from content/ only. JSON columns hold records that passed
-- the Zod schemas in src/content/schema/, which the app uses again when reading them.

CREATE TABLE meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- One row per book; data = content/books/<id>/book.json
CREATE TABLE books (
  id TEXT PRIMARY KEY,
  ord INTEGER NOT NULL,
  data TEXT NOT NULL
);

-- One row per reading part (a kitab, or one part of a long kitab). Its text is in `paragraphs`;
-- the reader shows the paragraphs' HTML in order, then notes_html (the footnotes, if any).
CREATE TABLE chapters (
  id TEXT PRIMARY KEY,
  book_id TEXT NOT NULL,
  ord INTEGER NOT NULL,
  kitab_id TEXT NOT NULL,
  kitab_index INTEGER NOT NULL,
  part INTEGER NOT NULL,
  part_count INTEGER NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT,
  notes_html TEXT
);

-- Every heading and paragraph of every book, once, as its own HTML (e.g. <p id="…">…</p>).
-- seq is an explicit row number (VACUUM may renumber implicit rowids); search_paragraphs uses it.
CREATE TABLE paragraphs (
  seq INTEGER PRIMARY KEY,
  id TEXT NOT NULL UNIQUE,
  book_id TEXT NOT NULL,
  chapter_id TEXT NOT NULL,
  ord INTEGER NOT NULL,
  kind TEXT NOT NULL,
  html TEXT NOT NULL
);

-- Test topics (= Quduri kitabs); data = one record of content/tests/quduri/topics.json
CREATE TABLE topics (
  id TEXT PRIMARY KEY,
  ord INTEGER NOT NULL,
  volume INTEGER NOT NULL,
  data TEXT NOT NULL
);

-- Quduri test questions; data = one record of content/tests/quduri/questions.json
CREATE TABLE questions (
  seq INTEGER PRIMARY KEY,
  id TEXT NOT NULL UNIQUE,
  volume INTEGER NOT NULL,
  number INTEGER NOT NULL,
  topic_id TEXT NOT NULL,
  section_id TEXT,
  data TEXT NOT NULL
);

-- Fiqh exercises; data = one record of content/fiqh/<chapter>/<kind>.json
CREATE TABLE fiqh_items (
  id TEXT PRIMARY KEY,
  chapter TEXT NOT NULL,
  kind TEXT NOT NULL,
  ord INTEGER NOT NULL,
  data TEXT NOT NULL
);

-- Each fiqh chapter's reference page; data = content/fiqh/<chapter>/tables.json
CREATE TABLE fiqh_tables (
  chapter TEXT PRIMARY KEY,
  data TEXT NOT NULL
);

-- Small JSON documents: 'access' (what is free), 'resources-tab'.
CREATE TABLE documents (
  key TEXT PRIMARY KEY,
  data TEXT NOT NULL
);

-- Static pages as HTML: 'about-uz', 'about-tr', 'about-ar'.
CREATE TABLE pages (
  id TEXT PRIMARY KEY,
  html TEXT NOT NULL
);

-- Full-text search, as "contentless" indexes (no second copy of the text). Their rowid is the seq of
-- the row they index. Arabic is indexed normalized (no harakat, one alef form…; src/content/text/arabic.ts),
-- so the app normalizes the query the same way.
CREATE VIRTUAL TABLE search_paragraphs USING fts5(
  body,
  content = '',
  tokenize = 'unicode61 remove_diacritics 2'
);
CREATE VIRTUAL TABLE search_questions USING fts5(
  uz,
  tr,
  ar,
  content = '',
  tokenize = 'unicode61 remove_diacritics 2'
);

CREATE INDEX chapters_by_book ON chapters (book_id, ord);
CREATE INDEX paragraphs_by_chapter ON paragraphs (chapter_id, ord);
CREATE INDEX paragraphs_by_book ON paragraphs (book_id);
CREATE INDEX questions_by_topic ON questions (topic_id, number);
CREATE INDEX questions_by_volume ON questions (volume, number);
CREATE INDEX fiqh_items_by_kind ON fiqh_items (chapter, kind, ord);
