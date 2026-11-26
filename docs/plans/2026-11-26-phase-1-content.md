# Phase 1 — Content pipeline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One re-runnable command (`npm run content:build`) turns the client's Word, Excel and HTML files in `resources/` into checked, permanent-ID content in `content/` and a read-only `content.db` the app opens, plus review pages the owner and client proofread.

**Architecture:**
- Two stages. **Stage 1** (`content:build`, `scripts/content/`) reads `resources/` and writes text files to `content/` (Markdown chapters, JSON), which are committed to git so every content change shows up as a readable diff. **Stage 2** (`content:db`) reads only `content/` and writes `content/content.db` (git-ignored), so EAS and CI can build the database without `resources/`.
- Zod schemas in `src/content/schema/` are shared by the build, `content:check` and the app. Text helpers shared with the app (Arabic normalization for search) live in `src/content/text/`; build-only helpers live in `scripts/content/lib/`.
- The app opens `content.db` through `expo-sqlite`'s `SQLiteProvider` from a bundled asset, copied into the cache folder (not backed up) under a file name that contains the content version.
- The fiqh random generators are app code (`src/features/fiqh/generators/`), ported by hand from the HTML apps and proven equal to the originals by running both with the same seed.

**Tech Stack:** Node 24 (built-in `node:sqlite`, FTS5 confirmed working on Arabic), tsx, mammoth, exceljs, markdown-it + markdown-it-footnote (all build-time, devDependencies; markdown-it-attrs was installed, then removed in Task 9); zod, expo-sqlite, expo-file-system (in the app); Jest.

**Spec:** `docs/PLAN.md` — §4 (source content), §5 (conversion), §6 Content / User data, §8 Q2–Q5, Q7, Q11, §9.6–9.8, §10 Phase 1.

## Global Constraints

- `resources/` is read-only. Stage 1 only reads `resources/` and only writes `content/`. Stage 2 only reads `content/`.
- Libraries need the owner's OK before installing (Task 2). Build-time libraries go in `devDependencies` (`npm install --save-dev pkg@version`), never in the app bundle. App libraries via `npx expo install`; run `npx expo-doctor` after.
- Output is deterministic: no timestamps, no random values, stable ordering, JSON written with 2-space indent and a trailing newline. Two runs → byte-identical `content/` and `content.db`.
- IDs are permanent. `content/ids.lock.json` is append-only: entries are never deleted, only marked `removed: true`. An unclear match fails the build; it is never silently re-assigned.
- Every question exists in all 3 languages: 292 + 245 + 256 + 378 = **1,171** per language. Passages and commentary are Arabic only.
- Uzbek content is converted to the new letters: oʻ/o‘/o'/o\` → ö, gʻ → ğ, sh → ş, ch → ç (capitals too); ʼ (U+02BC, tutuq belgisi) is kept.
- Money problems keep Turkish lira (TL) in all languages (Q11).
- Access split (Q2), in one file `content/access.json`: free = Quduri book, test volume 1, Zakat chapter; premium = al-Jawhara, al-Lubab, test volumes 2–4, Najasat, Fasting.
- `content.db` lives in the cache folder at runtime (excluded from backups); the user database (Phase 3) does not.
- TypeScript strict, no `any`, no empty `catch`. App code reports errors with `reportError(error, context)`. Scripts throw `Error`s whose message names the file and the item, and exit with code 1.
- At least 95% of question → Quduri passage links resolve; the rest are listed in a report.
- Branch `phase-1-content`; small commits; ledger in `.superpowers/sdd/2026-11-26-phase-1-content/progress.md`.

## Review Focus

1. **Invisible characters** (U+200F at the start of the Quduri's first heading, U+200B, U+FEFF, U+061C) break heading detection and text matching → `clean.test.ts` "strips invisible marks before matching" (Task 1).
2. **Arabic text that looks like Markdown** (`*`, `_`, `[`, `#`, a line starting `١.` or `1.`) turns into lists or emphasis → `markdown.test.ts` "round-trips special characters unchanged" (Task 9).
3. **The client edits a source file** (typo fix, a question inserted mid-volume, two identical paragraphs) → unchanged items keep their IDs, identical items keep their order → `ids.test.ts` "insertion keeps neighbours' IDs", "typo fix keeps ID", "duplicates keep order" (Task 3).
4. **Uzbek look-alikes:** ʼ vs ʻ, apostrophe variants, `Sh`/`SH`/`Oʻ`, and `sʼh` (separate s + h) → `uzbek.test.ts` (Task 1).
5. **An app update brings new content** while an old `content.db` copy sits in the cache → the app opens the new version → `contentDb.test.ts` "file name changes with contentVersion" (Task 15).

---

### Task 1: Text helpers (no new libraries)

**Files:**
- Create: `src/content/text/clean.ts`, `src/content/text/arabic.ts`, `scripts/content/lib/uzbek.ts`
- Test: `src/content/text/__tests__/clean.test.ts`, `src/content/text/__tests__/arabic.test.ts`, `scripts/content/lib/__tests__/uzbek.test.ts`

**Interfaces — produces:**
- `cleanText(text: string): string` — NFC; removes U+200B–U+200F, U+202A–U+202E, U+2066–U+2069, U+FEFF, U+061C, U+00AD; turns U+00A0 and tabs into spaces; collapses runs of spaces; trims.
- `normalizeArabic(text: string): string` — for matching and search only, never for display: `cleanText`, then removes harakat U+064B–U+065F, U+0670, U+06D6–U+06ED and tatweel U+0640; أ إ آ ٱ → ا; ى → ي; ة → ه; ؤ → و; ئ → ي; removes punctuation and brackets (`، ؛ ؟ . , : ; ! ? ( ) [ ] { } ﴿ ﴾ « » " - – —`); maps ٠–٩ to 0–9; collapses spaces.
- `toNewUzbek(text: string): { text: string; changes: UzbekChange[] }` with `type UzbekChange = { from: string; to: string }` (whole words). `o`/`g` + any of `ʻ ‘ ' \`` → `ö`/`ğ`; `sh` → `ş`, `ch` → `ç`; capitals: `Oʻ`→`Ö`, `Gʻ`→`Ğ`, `Sh`/`SH`→`Ş`, `Ch`/`CH`→`Ç`. U+02BC is never touched.
- `findUzbekDoubts(text: string): string[]` — words with `oʼ`/`gʼ` (U+02BC after o/g: probably a mistyped ʻ), for the proofreading report.

- [ ] **Step 1: Write the failing tests**
  - clean: `cleanText('‏كِتَابُ  الطَّهَارَةِ ')` → `'كِتَابُ الطَّهَارَةِ'`; "strips invisible marks before matching": `normalizeArabic('‏{فَرْضُ الْوُضُوءِ}') === normalizeArabic('فرض الوضوء')`.
  - arabic: `normalizeArabic('وَالْمَفْرُوضُ فِي مَسْحِ الرَّأْسِ')` → `'والمفروض في مسح الراس'`; `'إِلَى'` → `'الي'`; `'الصَّلَاةِ'` → `'الصلاه'`; `'١٢'` → `'12'`; `'﴿قُوا أَنْفُسَكُمْ﴾'` → `'قوا انفسكم'`.
  - uzbek: `'boʻlgan'`→`'bölgan'`; `"o'qish"`→`'öqiş'`; `'o‘qish'`→`'öqiş'`; `'Shoʻba'`→`'Şöba'`; `'SHAHAR'`→`'ŞAHAR'`; `'Chorshanba'`→`'Çorşanba'`; `'Mugʻira'`→`'Muğira'`; `'Qurʼon'` unchanged; `'Isʼhoq'` unchanged; `changes` for `'Roʻza kitobi'` equals `[{ from: 'Roʻza', to: 'Röza' }]`; `findUzbekDoubts('moʼmin')` → `['moʼmin']`.
- [ ] **Step 2: Run** `npx jest src/content/text scripts/content/lib` → FAIL (modules missing).
- [ ] **Step 3: Implement** the four functions as specified.
- [ ] **Step 4: Run** the same command → PASS. Then `npm run typecheck && npm run lint`.
- [ ] **Step 5: Commit** `feat(content): text helpers — clean, Arabic normalization, Uzbek new letters`.

### Task 2: Libraries and pipeline skeleton

**Gate:** the owner has approved the library list (asked when this plan was presented).

**Files:**
- Modify: `package.json` (scripts, deps), `metro.config.js` (`assetExts` += `db`), `.gitignore` (`content/content.db`, `content/_review/`), `.easignore` (`content/_review/`), `tsconfig.json` only if `scripts/` needs it.
- Create: `scripts/content/build.ts`, `scripts/content/paths.ts`, `scripts/content/lib/writeOutput.ts`, `scripts/content/lib/manifest.ts`, `src/content/schema/common.ts`, `src/content/schema/manifest.ts`, `src/content/schema/access.ts`, `scripts/content/config/access.json` (hand-edited; the build validates it and writes `content/access.json`)
- The `content:check` stub stays until Task 14 replaces it; `content:db` is added in Task 10.
- Test: `src/content/schema/__tests__/common.test.ts`, `scripts/content/lib/__tests__/writeOutput.test.ts`, `scripts/content/lib/__tests__/manifest.test.ts`

**Interfaces — produces:**
- npm scripts: `content:build` (`tsx scripts/content/build.ts`, Stage 1 then Stage 2), `content:db` (`tsx scripts/content/db/buildDb.ts`, Stage 2 only), `content:check` (`tsx scripts/content/check/cli.ts`).
- `Lang = 'uz' | 'tr' | 'ar'`; `LocalizedSchema` = `z.object({ uz, tr, ar })` of non-empty strings; `IdSchema` = `/^[a-z0-9]+(-[a-z0-9]+)*$/`.
- `ManifestSchema`: `{ schemaVersion: 1, contentVersion: string (first 16 hex of sha256 over all content files, sorted by path), sources: Record<path, sha256>, counts: Record<string, number> }`.
- `AccessSchema`: `{ books: Record<bookId, Tier>, testVolumes: Record<'1'|'2'|'3'|'4', Tier>, fiqh: Record<'zakat'|'najasat'|'fasting', Tier> }`, `Tier = 'free' | 'premium'`, values as in Global Constraints.
- `createWriter(contentDir): ContentWriter` with `writeJson(path, value)` (sorted object keys, 2 spaces, trailing newline), `writeText(path, text)` (LF, one trailing newline) and `written` (paths written so far); paths are relative to `contentDir` and anything outside it throws.
- `BuildStep = { name; run(ctx: BuildContext) }`, `BuildContext = { writer, counts, useSource(path) }` in `build.ts`; each later task adds its step to `STEPS`. The build fails if `content/` holds files the run did not write (`findStaleFiles`), instead of deleting them.
- `computeContentVersion(contentDir)`, `writeManifest(writer, sources, counts)`, `sha256File(path)` in `scripts/content/lib/manifest.ts` (Task 10 uses them).
- `paths.ts`: absolute paths of every source file used (folder names keep Turkish characters and spaces; the Uzbek question books are named "ARAPÇA …" but sit in `TEST SORULARI ÖZBEKÇE/` — the folder decides the language).

- [ ] **Step 1:** Install (exact current versions, checked on npm the same day): dev — `tsx`, `mammoth`, `exceljs`, `markdown-it`, `markdown-it-footnote`, `markdown-it-attrs`, `@types/markdown-it`; app — `npx expo install expo-sqlite expo-file-system`, `npx expo install zod`. Add the `expo-sqlite` plugin to `app.config.ts` by hand (FTS stays on, its default). Run `npm run doctor` → all checks pass.
- [ ] **Step 2: Failing tests:** `LocalizedSchema` rejects `{ uz: 'a', tr: '', ar: 'b' }`; `IdSchema` rejects `'Quduri-K01'`; `writeJson` output for `{ b: 1, a: { d: 2, c: 3 } }` is `'{\n  "a": {\n    "c": 3,\n    "d": 2\n  },\n  "b": 1\n}\n'`; `writeJson` outside `content/` throws.
- [ ] **Step 3:** Implement; `build.ts` runs the stage-1 steps in order (each later task adds its step) and then Stage 2.
- [ ] **Step 4:** `npm test`, `npm run typecheck`, `npm run lint`, `npm run content:build` (writes only `access.json` + manifest so far) → PASS.
- [ ] **Step 5: Commit** `build(content): pipeline skeleton, shared schemas, libraries`.

### Task 3: Permanent IDs

**Files:** Create `scripts/content/lib/ids.ts`, `src/content/schema/idsLock.ts`. Test `scripts/content/lib/__tests__/ids.test.ts`.

**Interfaces — produces:**
- `IdsLockSchema`: `{ version: 1, scopes: Record<scope, { next: number, entries: Record<id, { fp: string, sample: string, end: string, removed?: true }> }> }`. `fp` = first 16 hex of sha256 of `normalizeArabic`/lower-cased text; `sample` = first 60 and `end` = last 40 characters of the cleaned text.
- `assignIds(lock: IdsLock, scope: string, makeId: (n: number) => string, items: readonly string[]): { ids: string[]; report: IdReport }`, mutating `lock`. `IdReport = { scope, added: string[], changed: string[], removed: string[], unclear: { index: number, sample: string, candidates: string[] }[] }`. An unclear item gets `''`; each build step calls `finishIds` before writing output. `emptyLock()` gives a new lock.
- `class UnclearIdsError extends Error` thrown by `finishIds(reports)` when any report has `unclear` entries; message lists scope, item index and sample.

Matching, in this order:
1. Exact `fp` match with an unused, non-removed entry → reuse (equal `fp`s are taken in lock order, so duplicates keep their order).
2. For each remaining item, similarity with every unused entry = average of the Dice coefficients (character bigrams, normalized text) of its start vs `sample` and its end vs `end`: best ≥ 0.80 and second best ≤ best − 0.10 → reuse and list in `changed` (update `fp`, `sample`); best ≥ 0.80 but not clear → `unclear`.
3. Otherwise a new ID `makeId(next++)` → `added`. Entries still unused at the end → `removed: true`, listed in `removed`.

- [ ] **Step 1: Failing tests:** first run assigns `x-1..x-3`; re-run unchanged → same IDs, empty report; "insertion keeps neighbours' IDs" (insert at index 1 → old IDs kept, new item `x-4`); "typo fix keeps ID" (one letter changed → same ID, in `changed`); "duplicates keep order" (`['a','b','a']` twice → identical IDs); removed item → `removed: true` and entry still present; two near-equal candidates → `unclear` and `finishIds` throws `UnclearIdsError`.
- [ ] **Step 2–4:** run → FAIL; implement; run → PASS.
- [ ] **Step 5: Commit** `feat(content): permanent IDs with an append-only lock file`.

### Task 4: Books and About pages → Markdown

**Files:**
- Create: `scripts/content/lib/readDocx.ts`, `scripts/content/books/structure.ts`, `scripts/content/books/toMarkdown.ts`, `scripts/content/books/buildBooks.ts`, `scripts/content/books/books.config.ts`, `scripts/content/pages/buildPages.ts`, `src/content/schema/book.ts`
- Test: `scripts/content/books/__tests__/structure.test.ts`, `scripts/content/books/__tests__/toMarkdown.test.ts`, `scripts/content/books/__tests__/buildBooks.integration.test.ts`
- Output: `content/books/{quduri,jawhara,lubab}/book.json`, `content/books/<book>/chapters/<chapterKey>.md`, `content/pages/about.{uz,tr,ar}.md`

**Interfaces:**
- Consumes: `cleanText`, `normalizeArabic`, `toNewUzbek` (Task 1); `assignIds`, `finishIds` (Task 3); `writeJson`, `writeText` (Task 2).
- `readDocx(path, { images?: 'reject' | 'skip' }): Promise<{ blocks: DocxBlock[]; skippedImages: number }>`, `DocxBlock = { style: string | null; inlines: DocxInline[]; inTable: boolean }`, `DocxInline = { kind: 'text'; text; bold } | { kind: 'note'; text }` (footnotes stay where they are referenced). Built on mammoth's `transformDocument` tree. Tables are read cell by cell (`inTable`; the Turkish answer keys are tables); images throw unless skipped (only the About pages skip them: they hold the logo). `blockText(block)` = cleaned plain text.
- `detectStructure(book: BookKey, blocks: DocxBlock[]): { source: string[]; kitabs: Kitab[] }`, `Kitab = { title: string; front: boolean; blocks: StructBlock[] }` (`blocks[0]` is the `h1` title), `StructBlock = { kind: 'h1' | 'h2' | 'h3' | 'p'; inlines: DocxInline[] }`. Headings keep their original inlines (bold, footnotes); only the wrapping brackets are removed.
  - **quduri:** `Balk1` = kitab, `Balk2` = bab. A `Balk1` whose normalized text starts with `باب` becomes `h2`. Curly braces around headings are removed.
  - **jawhara:** no Word headings. A whole paragraph in square brackets is a heading: `[كتاب …]` = kitab, `[باب …]` = `h2`, anything else (`[مسألة]`, `[شروط …]`) = `h3`. The first kitab line («كِتَابُ الطَّهَارَةِ») has no brackets. `(كتاب …)` lines are the quoted Quduri text and stay paragraphs. The Shamela metadata lines before `[مُقَدِّمَة]` go into `book.json` `source`. `[مُقَدِّمَة]` starts the front matter.
  - **lubab:** `Balk1` = kitab, `Balk2` = h2, `Balk3` = h3; editor footnotes kept. The title block before the first kitab = front matter.
- `BookSchema`: `{ id, titles: Localized, authors: Localized, source: string[], chapters: { id, kitabId, key, kitabIndex, part, partCount, title: string (ar), subtitle: string | null, paragraphCount, charCount }[] }`.
- IDs: lock scope `<book>:chapters` → kitab ID `<book>-k<nn>` (front matter `<book>-k00`); scope `<kitabId>:paras` → `<kitabId>-p<nnnn>` (headings included). Every kitab has reading parts `<kitabId>-<part>` (file `chapters/k<nn>-<part>.md`); a kitab over **60,000 characters** is split at `h2`, a bab still too long at `h3`, then between paragraphs. Paragraph IDs stay scoped to the kitab, so splitting never changes them. Shared `BuildContext` (lock, reports, `uzbek(text, where)`) lives in `scripts/content/context.ts`.
- Markdown per chapter: front matter (`id`, `title`); `#` for the kitab title, `##`/`###` for headings, paragraphs; every block ends with ` {#<paragraph-id>}`; bold as `<strong>…</strong>` (Task 9: `**` is not read as bold between a letter and a bracket, e.g. «وَ**(…)**»); footnotes as `[^n]`. Text is escaped with `escapeMarkdown(text: string): string` (exported from `toMarkdown.ts`). Quran: `﴿…﴾` is kept; in al-Jawhara `{…}` directly followed by ` [<sura>: <digits>]` becomes `﴿…﴾`. Other braces (hadith in the Quduri) stay as they are.
- About pages: `Biz Kimiz` in 3 languages → `about.<lang>.md`, the Uzbek one through `toNewUzbek`.
- `books.config.ts`: titles and authors in 3 languages (Quduri: "Muxtasar al-Quduriy" / "Muhtasaru'l-Kudûrî" / "مختصر القدوري"; al-Jawhara: "al-Javhara an-Nayyira" / "el-Cevhere en-Neyyire" / "الجوهرة النيرة"; al-Lubab: "al-Lubob fi şarh al-Kitob" / "el-Lübâb fî Şerhi'l-Kitâb" / "اللباب في شرح الكتاب"), marked for the client's proofreading.

- [ ] **Step 1: Failing unit tests** (hand-made `DocxBlock[]` fixtures): quduri `Balk1` "بَابُ …" becomes `h2`; jawhara detects `كِتَابُ الطَّهَارَةِ` and `(بَابُ …)`, ignores a long paragraph that starts with كتاب; `{…} [البقرة: 255]` becomes `﴿…﴾`; a 130,000-character kitab splits into 3 parts at `h2`s; `escapeMarkdown('*a* _b_ [c] #d')` escapes all four.
- [ ] **Step 2: Failing integration test** on the real files (skipped with a clear message if `resources/` is missing): Quduri kitabs + `Balk1` headings moved to `h2` = 65, every moved heading starts with `باب`, and the total paragraph count matches the 2,385 source paragraphs minus empty ones; al-Lubab keeps its footnotes; no chapter is empty; the second build gives identical files.
- [ ] **Step 3–4:** implement; run → PASS. Run `npm run content:build`; spot-check `k01.md` of each book.
- [ ] **Step 5: Commit** code, then generated content separately: `feat(content): books and About pages to Markdown` / `content: generate books`.

### Task 5: Question books → `questions.json` and `topics.json`

**Files:**
- Create: `scripts/content/tests/parseQuestionBook.ts`, `scripts/content/tests/mergeLanguages.ts`, `scripts/content/tests/buildTests.ts`, `scripts/content/tests/topic-map.json` (only for headings that don't match by text), `src/content/schema/tests.ts`
- Test: `scripts/content/tests/__tests__/parseQuestionBook.test.ts`, `…/mergeLanguages.test.ts`, `…/buildTests.integration.test.ts`
- Output: `content/tests/quduri/questions.json`, `content/tests/quduri/topics.json`

**Interfaces:**
- Consumes: `readDocx` (Task 4), Quduri chapters (`content/books/quduri/book.json`), `assignIds`, `toNewUzbek`.
- `parseQuestionBook(blocks: DocxBlock[], lang: Lang, where: string): ParsedBook`, `ParsedBook = { topics: { title: string; sections: string[] }[]; questions: ParsedQuestion[] }`, `ParsedQuestion = { number: number; topicIndex: number; sectionIndex: number | null; text: string; options: [string, string, string, string]; answer: 0|1|2|3; passage: string; commentary: string }`.
  - `KonuBal` = book title (skipped); lines before the first `Balk1` are skipped; `Balk1` = topic (kitab); `Balk2` = section (bab).
  - Question: `^(\d+|[٠-٩]+)\.\s`; options `^[A-D]\)` or `^[أبجد]\)`; the marker line `İlgili Metin` starts the passage; `Şerhi (el-Cevhere en-Neyyire)` starts the commentary (both markers are the same in all 3 languages); a passage or commentary may span several paragraphs (joined with `\n`).
  - Answer key: a Word table after the heading `Javoblar kaliti` / `Cevap Anahtarı` / `مِفْتَاحُ الْإِجَابَاتِ`; lines `^(\d+|[٠-٩]+) - ([A-D]|[أبجد])$`, with أ ب ج د → 0 1 2 3. Questions must be numbered 1, 2, 3 … in order.
  - Any other non-empty line → throw, naming file, paragraph index and text. Never skip silently.
- `mergeLanguages(books: Record<Lang, ParsedBook>, where: string): { topics, questions: MergedQuestion[], differences: string[] }`: throws unless the 3 languages have the same question count, the same topic/section sequence and the same answers; Arabic passage and commentary come from the Arabic book (differences between languages go into the report).
- `QuestionSchema`: `{ id, volume, number, topicId, sectionId: string | null, text: Localized, options: { uz: string[4], tr: string[4], ar: string[4] }, answer: 0|1|2|3, shuffle: boolean, passage: { text: string; link: PassageLink | null }, commentary: { text: string; link: PassageLink | null } }`, `PassageLink = { chapterId: string; paragraphIds: string[] }` (links are filled by Task 6).
- `shuffle` is `false` when any language's option refers to the other options (`isOrderDependent(lang, option)`): position words (TR `yukarıdaki`, `öncekiler`; UZ `yuqoridagi`; AR `ما سبق`, `ما ذكر`), letter references (`A ve B`, `أ و ب`), or an option that is only "all"/"none" (`Hepsi`, `Hiçbiri`, `hammasi`, `ulardan hech biri`, `الكل`). Not *ikkalasi* / *Hepsi eşittir* (they name things, not options).
- `TopicSchema`: `{ id (= Quduri chapter ID of the same kitab), titles: Localized, volume, sections: { id, titles: Localized }[], questionCount }`. Topics match Quduri kitabs by `normalizeArabic` of the Arabic heading; unmatched ones must be listed in `topic-map.json` or the build fails.
- IDs: scope `quduri:questions` → `qd-<nnnn>` (fingerprint = Arabic question text + Arabic options); sections scope `<topicId>:sections` → `<topicId>-s<nn>`.

- [ ] **Step 1: Failing unit tests** with small fixtures built from the real first question in each language (shown in the TR/UZ/AR books: "1. Başı meshetmede farz olan miktar nedir?", answer C): parses text, 4 options, passage, commentary; the AR key `١ - ج` → answer 2; an unknown line throws with its paragraph index; mismatched answers across languages throw; "Hepsi" option → `shuffle: false`.
- [ ] **Step 2: Failing integration test** on the real files: 292 / 245 / 256 / 378 questions per volume, in each language; 1,171 total; every question has 4 non-empty options in all 3 languages; 59 sections (30 / 9 / 7 / 13); every topic resolves to a Quduri chapter; Uzbek text contains no `oʻ`, `gʻ`, `sh`, `ch`.
- [ ] **Step 3–4:** implement; run → PASS; `npm run content:build`.
- [ ] **Step 5: Commit** code, then content.

### Task 6: Link passages to the book

**Files:** Create `scripts/content/tests/linkPassages.ts`, `scripts/content/lib/readChapters.ts` (reads the books' Markdown back into `{ chapterId, kitabId, paragraphs: { id, text }[] }`). Test `scripts/content/tests/__tests__/linkPassages.test.ts`, `scripts/content/lib/__tests__/readChapters.test.ts`, extend `buildTests.integration.test.ts`. Output: links inside `questions.json`; unresolved passages in `reports.links` (`content/_review/reports.json`, git-ignored).

**Interfaces:**
- Consumes: Quduri and al-Jawhara chapters as `{ chapterId, paragraphs: { id, text }[] }[]` (read back from `content/books/`), `normalizeArabic`.
- `linkPassage(text, book: ChapterParagraphs[] | flattenBook(...), preferKitabId: string | null, { maxSpan = 12 }): PassageLink | null`: split the passage on `…`, `...`, `/` and line breaks; drop segments under 2 words; each segment must be a substring of one paragraph's normalized text, or of two neighbouring paragraphs when neither holds it alone. Try each occurrence of the first segment (topic kitab first); later segments must follow in order within `maxSpan` paragraphs. The link is the run from the first to the last segment's paragraph. Otherwise `null`.
- Commentary links go to al-Jawhara with `preferChapterId = null`.

- [ ] **Step 1: Failing tests:** an exact passage → one paragraph; a passage of two segments joined with `…` spanning paragraphs 3–5 → `[p3, p4, p5]`; passage with different harakat still links; unknown text → `null`.
- [ ] **Step 2: Failing integration assertions:** ≥ 95% of the 1,171 passages link to the Quduri; each linked paragraph exists; the unresolved ones are written to `links.json` with question ID and text.
- [ ] **Step 3–4:** implement; run → PASS.
- [ ] **Step 5: Commit** code, then content.

### Task 7: Excel → Zakat and Najasat JSON

**Files:** Create `scripts/content/fiqh/readSheets.ts`, `scripts/content/fiqh/fiqhRows.ts`, `scripts/content/fiqh/buildFiqhExcel.ts`, `scripts/content/lib/letters.ts`, `scripts/content/lib/uzbekFields.ts`, `src/content/schema/fiqh.ts`. Test `scripts/content/fiqh/__tests__/fiqhRows.test.ts`, `…/buildFiqhExcel.integration.test.ts`. Output `content/fiqh/{zakat,najasat}/{questions,problems,matching,sorting,truefalse,flashcards}.json`.

**Interfaces:**
- `readSheets(path): Promise<{ name; header: string[]; rows: { number (Excel row); cells: string[] }[] }[]>` (exceljs; cells as cleaned text; dates and error cells throw).
- Sheets map by **position** across languages (TR names: Zakat `Sorular, Hesap Problemleri, Eşleştirme, Sınıflandırma, Doğru-Yanlış, Ezber Kartları`; Najasat `Sorular, Hüküm Tablosu, Miktar Problemleri, Eşleştirme, Sınıflandırma, Doğru-Yanlış, Ezber Kartları`). Rows merge by position into one record with `Localized` fields; non-text columns (answers, amounts, categories) must be equal in all 3 languages or the build throws.
- Schemas (`fiqh.ts`): `FiqhQuestion { id, number, topic, text, options{uz,tr,ar: 4}, answer 0–3, explanation }`, `FiqhProblem { id, number, topic, text, answer, solution }`, `FiqhMatchingPair { id, set, left, right }`, `FiqhSortingItem { id, set, item, group }`, `FiqhTrueFalse { id, number, topic, question, proposed, isTrue, correct, explanation }`, `FiqhFlashcard { id, number, topic, front, back, explanation }` (text fields `Localized`). `mapRow(kind, { uz, tr, ar }, where)` checks number / answer letter / true-false word agree across languages and no text cell is empty. The Turkish header row of every sheet must equal `TR_HEADERS[kind]` (guards against reordered columns). `convertUzbekFields(record, convert)` converts every `uz` field. Emoji category icons are kept as data.
- The Najasat `Hüküm Tablosu` is read only to cross-check Task 8's rulings table (Q7: tables come from the HTML apps).
- IDs: scope `<chapter>:<kind>` → `<chapter>-<kind>-<nnn>` (e.g. `zakat-question-001`).

- [ ] **Step 1: Failing integration test** with the counts from the sources: Zakat 192 questions, 36 problems, 37 matching, 49 sorting, 40 true/false, 42 flashcards; Najasat 127 questions, 32 problems, 18 matching, 42 sorting, 40 true/false, 29 flashcards; every record passes its schema; Uzbek fields contain no old letters; amounts stay in TL.
- [ ] **Step 2: Failing unit test:** a row whose answer differs between TR and AR throws with sheet name and row number.
- [ ] **Step 3–4:** inspect headers, write schemas, implement; run → PASS.
- [ ] **Step 5: Commit** code, then content.

### Task 8: HTML quiz apps → static data JSON

**Files:** Create `scripts/content/fiqh/loadQuizApp.ts`, `refTables.ts`, `tableFixes.ts`, `fastingItems.ts`, `buildFiqhHtml.ts`, `quiz-apps.md` (inventory). Test `scripts/content/fiqh/__tests__/loadQuizApp.integration.test.ts`, `refTables.test.ts`, `tableFixes.test.ts`, `buildFiqhHtml.integration.test.ts`. Output `content/fiqh/{zakat,najasat,fasting}/tables.json`, `content/fiqh/fasting/{questions,flashcards,matching,sorting}.json`, `content/resources-tab.json`. (No fixed Fasting true/false or problems exist: the app generates them; Phase 4 does the same.)

**Interfaces:**
- `loadQuizApp(path, uiNames = []): QuizApp` — each app has an engine script (`var ZK = (function(){…})()`, runs without a browser) and a UI script; both run in `node:vm`, the UI script without its final `setLang(LANG);` and against an inert browser stand-in, with `;globalThis.__rosihunUi = { <uiNames> }` appended. `QuizApp = { engine; ui; setLang(lang); setRng(fn); call(name, ...args); callIn(objectName, key, ...args) }`; results come back as plain JSON data.
- `quiz-apps.md` inventory: for each app, every top-level constant (e.g. Zakat `TERM, CROPS, VEG, CONCEPT, MATCH, SORT, TERMS, REF, …`; Najasat `HK, IM, ITEMS, MUG, MUH, CONCEPT, …`; Fasting `NOKAZA, FOODS, CONCEPT_TEST, CONCEPT_EXTRA, MATCH, TERMS, …`) marked **extract** (shown as content), **generator** (used only by a generator, ported in Tasks 11–13) or **UI** (app strings, not needed).
- Tables: `parseRefHtml(html, where)` reads a reference page (`h2` title, intro `p`/notes, then `h3` + `table` + notes; anything else throws); `mergeRefPages` joins the languages (shapes must match). Zakat and Fasting pages are the UI constant `REF`, Najasat's is the engine's `refHTML()`. `tables.json` = `FiqhTablesSchema { chapter, title, intro: Localized[], tables: { id, title | null, header: Cell[] | null, rows: Cell[][], notes: Localized[] }[] }` (cells may be empty in all languages). Missing header rows are filled by `TABLE_FIXES` (client's own wording, reported for confirmation).
- Fasting fixed items use the Task 7 schemas: `concepts()` → questions (answer 0: the app's first option is the right one) and flashcards (front = question, back = right answer); `matchSets()` sets without `gen` → matching; `sortSets()` → sorting. Topic = `UI[lang].cats[cat]`.
- `resources-tab.json`: `{ flashcardDecks: { chapter, count }[], tables: { chapter, tableId }[] }` (Q4).

- [ ] **Step 1: Failing test:** `loadQuizApp` on the Zakat app returns a non-empty `CONCEPT`, and `call('genCash')` works after `setRng(() => 0.5)`.
- [ ] **Step 2:** write the inventory.
- [ ] **Step 3: Failing integration test:** the Najasat rulings table has 15 rows × 3 imams and matches the Excel `Hüküm Tablosu` (Task 7) cell by cell after cleaning (differences listed, test fails); every Fasting item passes its schema in 3 languages; no old Uzbek letters.
- [ ] **Step 4:** implement; run → PASS.
- [ ] **Step 5: Commit** code, then content.

### Task 9: Markdown → HTML

**Files:** Create `scripts/content/db/renderMarkdown.ts`. Test `scripts/content/db/__tests__/markdown.test.ts`.

**Interfaces:**
- `renderChapter(markdown: string): { frontMatter: { id: string; title: string }; html: string; paragraphs: { id: string; kind: 'h1'|'h2'|'h3'|'p'; text: string }[] }` — markdown-it (`html: true` for the writer's own `<strong>`; text `<` is always escaped, `linkify: false`, `typographer: false`) + footnote + our own `blockIds` core rule, which moves the trailing ` {#id}` onto the block (markdown-it-attrs dropped: it ignored IDs after an odd number of `"` marks and could read `{…}` after bold text as attributes). `﴿…﴾` is wrapped in `<span class="quran">`. `text` is the plain text of the block (for search and links). A real-content test renders all chapter files and compares IDs and text with `readChapters`.

- [ ] **Step 1: Failing tests:** "round-trips special characters unchanged": for blocks `'*نص* _x_ [y] #z'`, `'١. أولًا'`, `'1. first'`, `escapeMarkdown` → markdown → `renderChapter` → `paragraphs[0].text` equals the input; heading attrs give `<h2 id="quduri-k01-p0002">`; a footnote renders; Quran span present.
- [ ] **Step 2–4:** run → FAIL; implement; run → PASS.
- [ ] **Step 5: Commit** `feat(content): Markdown to HTML for the reader`.

### Task 10: Build `content.db`

**Files:** Create `scripts/content/db/schema.sql`, `scripts/content/db/buildDb.ts`, `scripts/content/lib/manifest.ts`. Test `scripts/content/db/__tests__/buildDb.test.ts` (on a small fixture `content/` folder in `scripts/content/db/__tests__/fixtures/`).

**Interfaces:**
- Consumes: everything in `content/`, `renderChapter` (Task 9), schemas (Tasks 2–8), `normalizeArabic`.
- `buildDb(contentDir, outFile): { file, bytes, counts }` (`node:sqlite`, one transaction, `VACUUM`, written to a temp file then renamed). Layout in `scripts/content/db/schema.sql`:
  - `meta(key PRIMARY KEY, value)` — `schemaVersion`, `contentVersion`
  - `books(id PRIMARY KEY, ord, data)` — `data` = the book JSON
  - `chapters(id PRIMARY KEY, book_id, ord, kitab_id, kitab_index, part, part_count, title, subtitle, notes_html)` — no text: a chapter is its paragraphs in order, then `notes_html` (footnotes)
  - `paragraphs(seq INTEGER PRIMARY KEY, id UNIQUE, book_id, chapter_id, ord, kind, html)` — every block once, as its own HTML (`renderChapter` now returns `html` per paragraph and `notesHtml`)
  - `topics(id PRIMARY KEY, ord, volume, data)`, `questions(seq INTEGER PRIMARY KEY, id UNIQUE, volume, number, topic_id, section_id, data)`
  - `fiqh_items(id PRIMARY KEY, chapter, kind, ord, data)`, `fiqh_tables(chapter PRIMARY KEY, data)` (the chapter's whole tables page)
  - `documents(key PRIMARY KEY, data)` — `access`, `resources-tab`; `pages(id PRIMARY KEY, html)` — `about-uz|tr|ar`
  - `search_paragraphs` FTS5 (`body`, contentless, rowid = `paragraphs.seq`, Arabic normalized) and `search_questions` FTS5 (`uz, tr, ar`, contentless, rowid = `questions.seq`), `tokenize='unicode61 remove_diacritics 2'`. Explicit `seq` columns because `VACUUM` may renumber implicit rowids.
  - Indexes on `chapters(book_id, ord)`, `paragraphs(chapter_id, ord)`, `paragraphs(book_id)`, `questions(topic_id, number)`, `questions(volume, number)`, `fiqh_items(chapter, kind, ord)`.
- First version stored chapter HTML, paragraph text and a full-text copy in the index: 39.7 MB. One copy of the text + contentless indexes: **22.7 MB (5.4 MB compressed)**.
- `content:build` runs `buildDb` after the manifest (Stage 2); `npm run content:db` runs it alone. `meta.contentVersion` equals the manifest's.
- Every `data` JSON is validated with its schema before insert.

- [ ] **Step 1: Failing tests** (`scripts/content/db/fixture.ts` writes a small complete content folder, reused by Task 15): row counts; book order; one HTML block per paragraph; `search_paragraphs MATCH 'مسح'` finds the paragraph with `مَسْحِ`; `search_questions` finds by `uz :`/`tr :`/`ar :` words; no `*_content` tables; `meta.contentVersion`; About pages; byte-identical second build; a broken record stops the build naming its file. Plus a real-content test: counts equal the manifest, size < 30 MB, a known search hit.
- [ ] **Step 2–4:** run → FAIL; implement; run → PASS. Run `npm run content:build` on the real content; note the `content.db` size in the ledger.
- [ ] **Step 5: Commit** `feat(content): content.db with search index`.

### Tasks 11–13: The fiqh question makers — reuse the client's code (owner's decision, 26 Nov 2026)

The owner chose to reuse the quiz apps' own question makers instead of rewriting them by hand (about 1,060 dense lines of fiqh rules and data), shown in the app's own design. Done as one task.

**Files:**
- Create: `scripts/content/fiqh/buildEngines.ts` (build step "fiqh (question engines)"), `src/features/fiqh/engineTypes.ts`, `src/features/fiqh/rng.ts`, `src/features/fiqh/richText.ts`, `src/features/fiqh/questions.ts`
- Output (generated, committed): `content/fiqh/{zakat,najasat,fasting}/engine.js` (each app's first `<script>`, byte for byte, plus a header and `module.exports = ZK;`) and `engine.d.ts` (its type)
- Move: `scripts/content/lib/uzbek.ts` → `src/content/text/uzbek.ts` (the app now converts the engines' Uzbek at runtime)
- Modify: `scripts/content/fiqh/loadQuizApp.ts` (exports `readQuizAppScripts`), `eslint.config.js` and `.prettierignore` (ignore `content/`)
- Test: `src/features/fiqh/__tests__/{rng,richText,questions}.test.ts`, `scripts/content/fiqh/__tests__/engineParity.integration.test.ts`

**Interfaces:**
- `createRng(seed): () => number` (mulberry32).
- `toRichText(html, lang): RichText`, `RichText = { text; bold?; arabic?; figure? }[]` — `<b>` → bold, `<span class="ar">` → arabic, `<div class="fam">` → figure, `<br>` → line break, other tags dropped (text kept), entities decoded; Uzbek parts converted to the new letters. `plainText(parts)`.
- `questionCategories(chapter, lang): { key, name, icon }[]` (Zakat: deve, inek, koyun, ekin, nakit, fitre; Najasat: tur, kan, hayvan, diger, miktar; Fasting: niyet, hilal, bozan, ozur, mesail, itikaf).
- `generateQuestion(chapter, category, lang, rng): { chapter, category, icon, text, options: [4 × RichText] (right one first), explanation, workshop }` — the engine output is checked with Zod; `workshop` is the calculation-workshop data (Phase 4).
- `runEngine(chapter, lang, rng, task)` — sets the engine's language and random function before every use (the engines keep both as module state); Phase 4 builds the random matching/matrix exercises through it.

- [x] Engines copied byte for byte (checked); `content:check` passes with them; the build stays byte-identical.
- [x] Tests: same seed → same question; never `Math.random`; no HTML and no old Uzbek letters reach the screens (all categories × 3 languages × 25 seeds); unknown category throws.
- [x] Parity: copies vs the original HTML apps (in `node:vm`) with the same seeds — all 17 categories × 3 languages × 100 seeds, plus `concepts`, `matchSets`, `sortSets`, `matrixSets` × 20 seeds: identical.
- [x] On the Android emulator (Task 15/17 device check): a generated question's numbers format the Turkish way (`toLocaleString('tr-TR')` under Hermes), e.g. 2.400.000 / 2 400 000 / ٢٬٤٠٠٬٠٠٠.

### Task 14: `content:check`

**Files:** Create `scripts/content/check/checkContent.ts`, `scripts/content/check/fontCoverage.ts`, `scripts/content/check/cli.ts`. Test `scripts/content/check/__tests__/checkContent.test.ts`, `…/fontCoverage.test.ts`, with broken fixtures in `…/__tests__/fixtures/`.

**Interfaces:**
- `checkContent(contentDir, { root?, fonts? }): { issues: { file, message }[]; emoji: string[] }` — reports every problem, each against its file: schemas (list files item by item, so one bad item is reported by its ID without a cascade); all three books, Quduri tests, each fiqh chapter's questions/flashcards/tables and the three About pages present; chapter Markdown renders, IDs and paragraph counts match `book.json`; IDs unique across all content; the lock: every content ID it issued has an active entry, no active entry without content, nothing marked removed still used, and each scope's numbers run 1…next−1 with no gap (so a deleted entry is caught); topics are Quduri kitabs and their question counts match; questions' topic, section and passage/commentary links resolve; Resources-tab decks and tables match; no old Uzbek spelling in any `uz` field or `about.uz.md` (via `toNewUzbek`); `contentVersion` matches the files (no edits after the build); manifest source hashes match `resources/` when it is present; every character is in a bundled font.
- `fontCodepoints(fontFile): Set<number>` — reads the OpenType `cmap` table (formats 4 and 12; no library). Fonts (`CONTENT_FONTS`): Inter, IBM Plex Sans Arabic, Noto Naskh Arabic, Amiri, Noto Serif (regular weights) and Uthman Taha. Emoji (`\p{Extended_Pictographic}` and joiners/modifiers) use the phone's emoji font and are listed instead.
- The shared fixture (`scripts/content/db/fixture.ts`) now writes all three books and fiqh chapters, a matching `ids.lock.json` and a manifest with the correct content version.
- `cli.ts` prints issues and exits 1 if any.

- [ ] **Step 1: Failing tests:** valid fixture → no issues, no emoji; a missing Turkish option (reported by ID, no cascade), an ID used twice, a broken link, a lock entry deleted, `oʻ` in an Uzbek field, a wrong topic count, a missing Resources-tab table, an edit after the build, a character in no font, a changed source file → an issue naming the file; emoji listed; `fontCodepoints(Inter Regular)` has `ö` and `ğ`, Uthman Taha has `ب` and `﴾` but not `٫`. Real content passes.
- [ ] **Step 2–4:** run → FAIL; implement; run → PASS; `npm run content:check` on real content → exits 0.
- [ ] **Step 5: Commit** `feat(content): content:check`.

### Task 15: App loaders

**Files:**
- Create: `src/content/contentDb.ts`, `src/content/ContentProvider.tsx`, `src/content/ContentErrorScreen.tsx`, `src/content/queries.ts`, `src/content/text/html.ts` (shared with `src/features/fiqh/richText.ts`), `scripts/content/db/nodeContentDb.ts` (Node SQLite adapter for tests), `__mocks__/fileAsset.js`
- Modify: `app/_layout.tsx` (splash stays until fonts **and** content are settled; screens render inside `ContentProvider`), `src/lib/i18n/locales/{uz,tr,ar}.json` (`content.errorTitle`, `content.errorBody`, `content.retry`), `jest.config.js` (`.db` → asset ID stub), `.github/workflows/ci.yml` (build `content.db` before bundling)
- Test: `src/content/__tests__/contentDb.test.ts`, `src/content/__tests__/queries.test.ts`

**Interfaces:**
- `contentDbFileName(version)` → `content-<version>.db`; `contentDbDirectory()` → `new Directory(Paths.cache, 'content')`; `staleContentFiles(names, current)`; `isBundledAssetCopy(name)` (`ExponentAsset-*.db`, expo-asset's Android cache copy); `cleanUpContentCache(current)` — after opening, deletes older versions' copies and Android's temporary asset copy (one 23 MB copy stays).
- `ContentProvider({ children, onSettled })`: `SQLiteProvider` (non-suspense) with `databaseName`, the cache folder URI, `assetSource: { assetId: require('content/content.db') }`, `onInit` = cleanup; `onError` reports (`content.open`) and shows `ContentErrorScreen` with a retry (remounts the provider). `useContentDb(): ContentDb`.
- `queries.ts` (`ContentDb = { getAllAsync<T>(sql, params), getFirstAsync<T>(sql, params) }`, which expo-sqlite's database satisfies): `listBooks`, `getBook`, `listChapters(bookId)`, `getChapter(id)` → `{ …summary, bookId, paragraphs: { id, kind, html }[], notesHtml }`, `listTopics`, `listQuestions({ volume?, topicIds?, sectionId? })`, `getQuestion`, `listFiqhItems(chapter, kind)`, `getFiqhTables(chapter)`, `getAccess`, `getResourcesTab`, `getAboutHtml(lang)`, `searchBooks(query, { bookId?, limit? })` → `{ paragraphId, chapterId, bookId, text }[]`, `searchQuestions(query, lang, limit?)`, `ftsQuery(text)` (every word quoted, last one a prefix). JSON columns are parsed with the schemas; a broken row throws `ContentDataError` naming table and row.

- [x] Tests: queries against a fixture `content.db` (built by `buildDb`) through `nodeContentDb`; "file name changes with contentVersion"; cleanup rules.
- [x] `expo export` for Android and iOS bundles the 24 MB database.
- [x] Device check moves to Task 17 (done: content loads on the emulator): expo-sqlite and expo-file-system are new native modules, so it needs a new development build.

### Task 16: Review pages and reports

**Files:** Create `scripts/content/review/buildReview.ts`, `scripts/content/review/template.ts`, `.claude/launch.json` ("review-pages": a local server for `content/_review`). Test `scripts/content/review/__tests__/buildReview.test.ts`. `content:build` writes the pages at the end of every run.

**Output** (git-ignored) `content/_review/`: `index.html` (counts, "please confirm" list, what to check, how to report a mistake by its ID, links), `book-<book>-<key>.html` (first two reading parts of each book, right to left, paragraph IDs shown), `questions-v<n>.html` (every question: uz | tr | ar side by side, right answer green, passage and commentary with "in the book" / "not found" status), `tables.html` (the fiqh tables in each language; header rows the build filled in are yellow), `uzbek.html` (every changed word with counts, and the ʼ words to check), `links.html` (passages and commentary excerpts not found in the book), `ids.html` (ID changes of the build), plus `reports.json`.

**Interfaces:** `buildReview(writer, reports): string[]` (page names). `page({ title, body, back? })`, `escapeHtml`, `textHtml` in `template.ts`; colours come from `src/theme/colors.json` (light and dark), fonts from Google Fonts (Inter, Noto Naskh Arabic, Amiri Quran). Filled-in table headers are shown with their words isolated (`<bdi>`) and Uzbek in the new letters.

- [x] Tests: index links every page; confirm list readable; three languages side by side with the right option marked; link status; RTL book pages with IDs; Uzbek counts; unresolved links; app colours in both themes; escaping.
- [x] Checked in the browser pane (index, a question page, a book page).

### Task 17: CI, EAS, determinism, docs, phase end

**Files:** Modify `.github/workflows/ci.yml`, `package.json` (`eas-build-post-install`: `npm run content:db`; check the EAS hook name in the current EAS docs first), `AGENTS.md`, `docs/PLAN.md`, `docs/PROGRESS.md`.

- [ ] **Step 1:** CI: after install, `npm run content:build` and `git diff --exit-code content/` (committed content matches the sources), then `content:check`, tests, bundles.
- [ ] **Step 2: Determinism:** run `npm run content:build` twice → `git status --porcelain content/` empty and the same sha256 of `content.db`.
- [ ] **Step 3:** EAS development build for Android → the app opens with content (no `resources/` uploaded).
- [ ] **Step 4:** docs: architecture and commands in `AGENTS.md`, gotchas found; Phase 1 status in `PLAN.md`; progress in `PROGRESS.md`.
- [ ] **Step 5:** full checks: `npm run typecheck && npm run lint && npm test && npm run content:check && npm run doctor`.
- [ ] **Step 6:** summary for the owner: what changed (almost nothing visible in the app), the review pages to proofread with the client (sample chapters and 20 questions per language), the Uzbek word list, the unresolved-links list. **Stop for review.**
