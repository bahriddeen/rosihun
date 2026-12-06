# Phase 3 — Reader Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A real reader: the book text in a web page inside the app (themes, fonts, sizes, line spacing, harakat on / off), the design's selection toolbar, highlights in four colours, notes, bookmarks, saved reading position with "Continue reading", a notes list, a table of contents, search across the books, and "Read in book" links that open the passage with a short highlight — all saved on the phone in a user-data database.

**Architecture:**
- **The page (`reader-web/`):** HTML, CSS and TypeScript, packed by a Mac-only tool (esbuild) into one generated file, `src/features/reader/web/readerPage.generated.ts`, committed like `content/`. At run time the app writes it and the reading fonts into the cache folder once per version and opens it in a WebView by its file address. The page has no network access and never navigates.
- **Messages:** app → page through `injectJavaScript` (`window.rosihun.receive(message)`), page → app through `window.ReactNativeWebView.postMessage`. Both directions are typed in `src/features/reader/bridge.ts`; the app checks every page message with Zod. One web view stays open while the user moves between chapters.
- **The chrome stays native:** header, bottom bar with the progress slider, the selection toolbar (drawn over the web view at the selection), the note sheet / tablet panel, footnote sheet. The page only shows text, highlights, bookmarks and marks, and reports selection, taps, position and footnotes.
- **User data (`src/db/`):** a second SQLite file, `user.db`, opened with expo-sqlite (already in the app) in its default folder (backed up by the phone). Plain SQL in small typed functions, the same way `src/content/queries.ts` reads the books; schema changes only through numbered migrations (`PRAGMA user_version`). Tests run the same functions on Node's built-in SQLite.
- **Highlights are anchored** by the permanent paragraph IDs plus letter offsets, the quoted text and 32 letters of context on each side. When the content changes, the page finds the quote again (exactly, then ignoring harakat and spacing); what it cannot find is kept and flagged, never deleted (PLAN.md §6).

**Tech Stack:** Expo SDK 58, React Native 0.88, **react-native-webview 14.0.1** (new), **expo-clipboard ~58.0.4** (new), **expo-asset ~58.0.21** (already inside the app through `expo`; listed so the app can import it), expo-sqlite, expo-file-system, Zustand + MMKV, i18next, Jest + React Native Testing Library + jsdom (already installed through jest-expo), **esbuild 0.28.2** (Mac / CI only; already on the Mac inside `tsx`), Maestro.

**Spec:** `docs/PLAN.md` — §3.1 screens 04–07, T3, AR3; §3.2 flows 2–4; §3.4 (reading progress, highlights and notes, bookmarks, reader display, search); §6 Reader and User data; §7 risk 2; §8 Q8, Q9; §10 Phase 3. Design: `Reader.dc.html` (05), `ReaderSettings.dc.html` (06), `Notes.dc.html` (07), `Tab-Reader.dc.html` (T3), `AR-Reader.dc.html` (AR3), `BookDetail.dc.html` (04, lesson states), `Typography.dc.html` ("Bidi isolation and search"), `Tokens.dc.html` (highlights per reader theme).

## Owner's decisions for this phase (to confirm before Task 1)

- **New libraries:** react-native-webview 14.0.1 (shows the book page; the version Expo SDK 58 pins; built for the New Architecture), expo-clipboard ~58.0.4 (the toolbar's Copy button; an Expo module, New Architecture), expo-asset ~58.0.21 (finds the bundled font files for the page; already part of Expo inside the app), esbuild 0.28.2 (packs the page; Mac and CI only, never in the app). WebView and Clipboard are native: **one new development build** after Task 1.
- **No Drizzle (my recommendation):** PLAN.md §6 named Drizzle for the user data. The built-in expo-sqlite already does the job with plain, tested SQL, the same way the app reads the books. One library and its setup fewer; users see no difference. If the owner prefers Drizzle, only Task 2 changes.
- **iPhone check:** needs an iPhone simulator on the Mac (see the summary message). Without it, Task 1 and Task 12 check Android only and record iOS as "not checked"; CI keeps building the iOS bundle.
- **Phase 2 leftovers** (ledger "Final: minor (deferred)"): taken into this phase because they sit in code it rebuilds — the contents sheet's nested list warning (Task 10), the size stepper not announcing its value (Task 4), `TABLET_WIDTH` repeated in `Sheet.tsx` / `Screen.tsx` (Task 8), the two comments that say purchases come in Phase 5 (Task 12). Left for Phase 4 (tests): Back leaves a practice test without asking, Quduri Start shows nothing on a loading error, "Test whole book" opens with nothing chosen, the fiqh Start label can promise too many questions, exercise tiles not saying "soon" to screen readers. Left for Phase 7 (accessibility and polish): the rail's inset in Arabic, text links under 44 pt, `textAlign: 'right'` in TopicPicker and BookList. The doubled "Ğaliza: Ğaliza:" stays with the client.

## Global Constraints

- `resources/` is read-only. Never delete files: move unused ones to `_unused/` (with their tests).
- Only the libraries above may be added: app packages with `npx expo install`, esbuild with `npm install --save-dev esbuild@0.28.2`; `npm run doctor` after every dependency change.
- No `any`, no empty `catch`. Errors go to `reportError(error, '<area>.<what>')`: `reader.page`, `reader.message`, `userDb.open`, `userDb.write`, `search.query`.
- **No hard-coded UI text.** Every string through i18next with the same keys in `uz`, `tr`, `ar` (Uzbek in ö ğ ş ç). Book text comes from `content.db`; the user's notes are shown as typed.
- `<AppText>` / `<ArabicText>` only; colours only from `colors.json` (token classes, `colorsFor()`, `READER_THEMES`); start/end, never left/right.
- Layout as in Phase 2: `phone` < 768 pt (sheets), `tablet` ≥ 768 pt (rail), `wide` ≥ 1024 pt (reader side panel open by default).
- Every screen handles **loading, empty, error, offline and locked** through `QueryView` / `StateView`. Offline only matters for purchases; locked books keep opening the paywall from every new entry point (search hits, notes of a book that became locked).
- Every pressable has a role and a translated label (`expectEveryPressableLabelled`); targets ≥ 44 pt.
- **User data:** only through the functions in `src/db/`; every write calls `notifyUserDataChanged()`; times are milliseconds since 1970 (`Date.now()`); IDs from `newId()`; the schema changes only by adding a migration. `content.db` stays read-only.
- **Reader page:** `readerPage.generated.ts` is generated by `npm run reader:build`, never edited by hand; the web view loads only that page (no network, no navigation).
- Speed is judged in release mode (`npx expo start --no-dev --minify` on the emulator, or a preview build), never in the development build. Lists longer than ~20 rows use `FlatList`.
- Branch `phase-3-reader`; small commits; `npm run typecheck` before every commit; ledger `.superpowers/sdd/2026-12-06-phase-3-reader/progress.md`.

## Review Focus

1. **Changing the look mid-chapter** (size, font, spacing, theme, harakat, rotating the tablet): the reader stays on the same paragraph and highlights stay on the same letters → `render.test.ts` "a look change keeps the top paragraph in place" (Task 3), `highlights.test.ts` (jsdom) "harakat off keeps a highlight on the same letters" (Task 7).
2. **Leaving abruptly** (Back, Home button, the phone killing the app in the background): the last position is saved → `usePositionSaver.test.tsx` "flushes on unmount and when the app goes to the background" (Task 5).
3. **Content updated under saved highlights** (a paragraph edited, moved to another chapter, removed): re-anchored, or kept and flagged — never lost, never a crash → `rebuild.test.ts` "highlights survive a content rebuild" (Task 7), `NotesScreen.test.tsx` "an orphaned note is shown with its notice and no Go to text" (Task 9).
4. **Arabic UI around the reader:** the slider fills from the right, the toolbar stays on the selection, the panel sits on the left, a note mixing Arabic and Uzbek keeps its direction → `ReaderSlider.test.tsx` "mirrors in Arabic UI" (Task 4), `NoteEditor.test.tsx` "a note starting with Arabic is right-aligned" (Task 8).
5. **Long chapters with many highlights** (al-Jawhara's 70,000-letter chapters, 200 highlights): fast and nothing lost → `highlights.test.ts` "200 highlights draw without changing the text" (Task 7), release-mode timings (Task 4).

---

### Task 1: Libraries and the selection-menu check (PLAN.md §7 risk 2)

**Gate:** the owner's OK for the four packages and "no Drizzle".

**Files:**
- Modify: `package.json`, `src/navigation/AppStack.tsx` (dev route), `src/features/profile/ProfileScreen.tsx` (developer row "Selection test"), locales (`dev.selection*`)
- Create: `__mocks__/react-native-webview.tsx`, `src/test-utils/webview.ts`, `src/features/reader/web/selectionMenu.ts`, `src/features/dev/SelectionLabScreen.tsx`, `app/dev/selection.tsx`
- Test: `src/features/reader/web/__tests__/selectionMenu.test.ts`, `src/features/dev/__tests__/SelectionLabScreen.test.tsx`

**Interfaces — produces:**
- `selectionMenuProps(os: 'ios' | 'android')` → Android `{ menuItems: [] }` (the WebView replaces the system Copy / Select all bar with an empty one); iOS `{ menuItems: [], suppressMenuItems: [...every SuppressMenuItem] }`.
- Mock `WebView` (forwardRef): renders a `View` with `testID` and the props; `ref.injectJavaScript` is a `jest.fn()`. `sendFromPage(screen, message: unknown, testID?)` calls the mock's `onMessage` with `{ nativeEvent: { data: JSON.stringify(message) } }`; `injectedMessages(ref)` decodes what the app sent.
- `/dev/selection` (development builds only, like `/dev/states`): a WebView with an inline sample page (one Quduri paragraph, one Uzbek line), whose `selectionchange` posts `{ type: 'selection', text, rect }`; a dark toolbar drawn over it (4 colours, Note, Copy) that logs what it received.

- [ ] **Step 1:** `npx expo install react-native-webview expo-clipboard expo-asset`, `npm install --save-dev esbuild@0.28.2`; `npm run doctor` → 20 / 20. Start the Android development build right away: `npx eas-cli@latest build --profile development --platform android --non-interactive`; link in the ledger.
- [ ] **Step 2: Failing tests:** `selectionMenuProps('android')` equals `{ menuItems: [] }`; iOS has `menuItems: []` and suppresses `copy`, `lookup`, `share`, `translate`, `selectAll`; the lab screen renders the web view with those props; after `sendFromPage({ type: 'selection', text: 'مَسْحِ', rect })` the toolbar shows four labelled colour buttons, Note and Copy; Copy calls `Clipboard.setStringAsync('مَسْحِ')`; a `{ type: 'selection', text: '' }` message hides the toolbar; every pressable labelled.
- [ ] **Step 3:** `npx jest src/features/reader/web src/features/dev` → FAIL. **Step 4:** implement. **Step 5:** → PASS; typecheck, lint.
- [ ] **Step 6: Device check** (Android emulator, new dev build): long-press the Arabic text and record (with screenshots in the ledger folder): (a) does any system menu appear; (b) does our toolbar appear at the selection; (c) does a colour tap keep the selection and receive the text; (d) do the drag handles move the toolbar; (e) does Copy work. **Decision in the ledger:** *A* = the design's toolbar with the system menu off (expected), or *B* = fallback: the system menu with our own labelled items ("Yellow" … "Copy") through `menuItems` / `onCustomMenuSelection`, no dark toolbar. iOS: if the owner has set up the simulator, an EAS `development-simulator` build and the same checks; otherwise "iOS not checked".
- [ ] **Step 7: Commit** `feat(reader): WebView and clipboard; selection toolbar test screen`.

### Task 2: User-data database

**Files:**
- Create: `src/db/userDb.ts`, `src/db/migrations.ts`, `src/db/ids.ts`, `src/db/UserDbProvider.tsx`, `src/db/userQuery.ts`, `src/test-utils/userDb.ts`
- Modify: `app/_layout.tsx` (opens with the fonts and content.db; the splash waits for all three), `src/test-utils/render.tsx` and `router.tsx` (option `userDb`), locales (`userDb.*`)
- Test: `src/db/__tests__/migrations.test.ts`, `src/db/__tests__/userQuery.test.tsx`, `src/db/__tests__/UserDbProvider.test.tsx`

**Interfaces — produces:**
- `type UserDb = { exec(sql: string): Promise<void>; run(sql: string, params: BindValue[]): Promise<void>; all<T>(sql, params): Promise<T[]>; first<T>(sql, params): Promise<T | null>; transaction(task: () => Promise<void>): Promise<void> }`. `openUserDb(): Promise<UserDb>` opens `user.db` with `openDatabaseAsync` (expo-sqlite's default folder: Android `files/SQLite/`, iOS `Documents/SQLite/`, both backed up), sets `PRAGMA journal_mode = WAL`, then `migrate`. `memoryUserDb()` does the same on `node:sqlite` in memory.
- `MIGRATIONS: readonly string[]` (index 0 = version 1); `migrate(db, migrations = MIGRATIONS): Promise<{ from: number; to: number }>` runs each pending one in a transaction and sets `user_version`; `UserDbTooNewError` when `user_version` > `migrations.length` (a backup from a newer app), nothing touched. Version 1:

```sql
CREATE TABLE chapter_progress (
  chapter_id TEXT PRIMARY KEY, book_id TEXT NOT NULL,
  paragraph_id TEXT, paragraph_offset REAL NOT NULL DEFAULT 0,  -- first paragraph on screen, 0–1 inside it
  progress REAL NOT NULL DEFAULT 0, max_progress REAL NOT NULL DEFAULT 0,  -- 0–1 of the chapter
  updated_at INTEGER NOT NULL);
CREATE INDEX chapter_progress_by_book ON chapter_progress (book_id, updated_at);
CREATE TABLE bookmarks (
  id TEXT PRIMARY KEY, book_id TEXT NOT NULL, chapter_id TEXT NOT NULL,
  paragraph_id TEXT NOT NULL UNIQUE, excerpt TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE INDEX bookmarks_by_book ON bookmarks (book_id, created_at);
CREATE TABLE highlights (
  id TEXT PRIMARY KEY, book_id TEXT NOT NULL, chapter_id TEXT NOT NULL,
  start_paragraph_id TEXT NOT NULL, start_offset INTEGER NOT NULL,
  end_paragraph_id TEXT NOT NULL, end_offset INTEGER NOT NULL,
  quote TEXT NOT NULL, prefix TEXT NOT NULL, suffix TEXT NOT NULL,
  color INTEGER NOT NULL CHECK (color BETWEEN 0 AND 3),  -- yellow, green, blue, rose
  note TEXT,                                             -- null = highlight only
  orphaned INTEGER NOT NULL DEFAULT 0,                   -- 1 = text not found after a content update
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE INDEX highlights_by_chapter ON highlights (chapter_id);
CREATE INDEX highlights_by_start ON highlights (start_paragraph_id);
CREATE INDEX highlights_by_book ON highlights (book_id, created_at);
```
- `newId(): string` — time in base 36 + 12 random base-36 letters.
- `<UserDbProvider onSettled>` and `useUserDb()`; an open failure shows the content error screen's layout with `userDb.errorTitle` and Retry (reopens); `UserDbTooNewError` shows `userDb.tooNew` without Retry.
- `useUserQuery<T>(key: string, load: (db: UserDb) => Promise<T>): QueryState<T>` (the same `QueryState` / `QueryView` as content); reloads when `notifyUserDataChanged()` bumps `useUserDataVersion`, keeping the old data on screen while it reloads.

- [ ] **Step 1: Failing tests:** a fresh database reaches version 1 with exactly the tables, columns and indexes above (`PRAGMA table_info`, `index_list`); `migrate` twice → second run `{ from: 1, to: 1 }`; "every migration keeps the rows of the version before it" (loop over versions: fill `SAMPLE_ROWS[v]`, migrate to the end, read them back); `user_version = 99` → `UserDbTooNewError` and the version is still 99; a migration that fails halfway leaves the version and tables as before; `useUserQuery` loading → ready, and after a write + notify shows the new data without passing through loading; provider: open error → error screen, Retry → app; too-new → message without Retry.
- [ ] **Step 2–4:** `npx jest src/db` → FAIL; implement; → PASS; typecheck, lint.
- [ ] **Step 5: Commit** `feat(db): user-data database with migrations`.

### Task 3: The reader page (`reader-web/`)

**Files:**
- Create: `reader-web/index.html` (template with CSS and script slots), `reader-web/reader.css`, `reader-web/src/main.ts`, `reader-web/src/render.ts`, `reader-web/src/look.ts`, `reader-web/src/position.ts`, `reader-web/build.ts`, `src/features/reader/web/readerPage.generated.ts` (generated), `src/features/reader/web/fontFaces.ts`, `src/features/reader/bridge.ts`, `src/features/reader/textModel.ts`
- Modify: `package.json` (`"reader:build": "tsx reader-web/build.ts"`), `.github/workflows/ci.yml` (rebuild the page and fail if it differs from git, as for `content/`), `.prettierignore` and `eslint.config.js` (the generated file), `AGENTS.md` (command table)
- Test: `reader-web/__tests__/render.test.ts` (`@jest-environment jsdom`), `src/features/reader/__tests__/textModel.test.ts`, `src/features/reader/__tests__/bridge.test.ts`

**Interfaces — produces:**
- `textModel.ts`: `anchorText(html: string): string` — a paragraph's text exactly as the page shows it with harakat: tags and footnote marks removed, entities decoded, **not** trimmed. `displayText(text: string, harakat: boolean): { text: string; toSource: number[]; toDisplay: number[] }` — harakat off drops U+064B–U+065F and U+0670 and keeps both index maps.
- `bridge.ts`:
  - `ReaderLook = { theme: ReaderTheme; colors: ReaderColors; arabicFont: ArabicFont; latinFont: LatinFont; fontSize: number; lineHeight: number; harakat: boolean; side: number }` (fontSize / lineHeight from `READER_SIZES.arabic` / `READER_SPACING.arabic`; `side` = 24 / 40 / 56 pt as Phase 2).
  - `ScrollTarget = { paragraphId: string; offset: number } | { progress: number } | { highlightId: string }`.
  - `AppToPage` = `load { chapterId; kicker; paragraphs: { id; kind; html }[]; notesHtml; look; highlights: PageHighlight[]; bookmarks: string[]; target: ScrollTarget | null; mark: string[]; find: string | null }` · `look { look }` · `highlights { highlights }` · `bookmarks { paragraphIds }` · `scrollTo { target }` · `clearSelection`. `PageHighlight = { id; color: 0–3; anchor: Anchor; createdAt; hasNote }` (`Anchor` in Task 7).
  - `PageToApp` = `ready` · `loaded { chapterId; pages }` · `position { chapterId; paragraphId; offset; progress; page; pages; visible: { first; last } }` · `selection { anchor: Anchor | null; text; rect: Rect | null }` · `tapHighlight { id; rect }` · `footnote { number; html }` · `resolved { moved: { id; anchor }[]; orphaned: string[]; found: string[] }` · `error { message }`.
  - `parsePageMessage(data: string): PageToApp | null` (Zod; junk → null and `reportError(…, 'reader.message')`); `toPageScript(message: AppToPage): string` → `window.rosihun&&window.rosihun.receive(<json>);true;` with U+2028 / U+2029 escaped.
- `READER_FONT_FACES: readonly { file: string; family: string; weight: 400 | 700 }[]` — the 12 reading font files (Uthman Taha 400 / 700, Noto Naskh 400 / 600 as 700, Amiri 400 / 700, IBM Plex Sans Arabic 400 / 700, Noto Serif 400 / 600 as 700, Inter 400 / 600 as 700). Plain data, so both the build (Node) and the app can import it; Task 4 maps each `file` to its bundled asset.
- The page: `<html dir="rtl" lang="ar">`, viewport without zoom; one element per paragraph (`data-pid`), `<strong>` kept, `span.quran` always in Uthman Taha, footnote marks as tappable `<sup>` (→ `footnote`), the notes section after the text; the look as CSS variables (`--bg`, `--ink`, `--ink2`, `--line`, `--ar-ink`, `--hl-0…3`, `--font`, `--latin-font` (Latin runs), `--size`, `--leading`, `--side`); paragraphs `unicode-bidi: plaintext` (a Latin run keeps its direction). Harakat on / off re-renders the text nodes from `displayText`. `position` throttled to 250 ms; `page` = ⌊scrollY / innerHeight⌋ + 1, `pages` = ⌈scrollHeight / innerHeight⌉. Every look change first records the top paragraph and its offset and scrolls back to it after reflow.
- `npm run reader:build`: esbuild bundles `reader-web/src/main.ts` (target `chrome61`, `safari13`), inlines it and `reader.css` into `index.html`, writes `readerPage.generated.ts` with `READER_PAGE_HTML` and `READER_PAGE_VERSION` (first 12 hex of its SHA-256). The `@font-face` rules come from `READER_FONT_FACES` (`url('fonts/<file>')`). Same output on every run.

- [ ] **Step 1: Failing tests:** `anchorText` of `<p id="x">قَالَ <strong>اللَّهُ</strong><sup class="footnote-ref"><a href="#fn1" id="fnref1">[1]</a></sup> تَعَالَى</p>` → `قَالَ اللَّهُ تَعَالَى`; `displayText('مَسْحِ', false).text` → `مسح` and its maps round-trip; page (jsdom, `fixtureContentDb()` chapter): one element per paragraph with its ID; "DOM text equals anchorText for every paragraph" (harakat on and off); and on the real `content.db` (`describeReal`) for every paragraph of all three books; the look sets the CSS variables (Amiri → its family, size 24 → `24px`); a Quran span uses the Uthman family; tapping footnote mark 1 posts `{ type: 'footnote', number: 1 }` with its text; target `{ paragraphId, offset: 0.5 }` scrolls to the paragraph's top + half its height (layout stubbed); "a look change keeps the top paragraph in place"; `parsePageMessage` rejects bad JSON, unknown types and wrong fields; `toPageScript` escapes U+2028.
- [ ] **Step 2–4:** FAIL → implement → PASS; `npm run reader:build` twice → no diff; typecheck, lint.
- [ ] **Step 5: Commit** `feat(reader): the reader page (reader-web) with typed messages`.

### Task 4: The reader screen on the page

**Files:**
- Create: `src/features/reader/web/ReaderWebView.tsx`, `src/features/reader/web/preparePage.ts`, `src/features/reader/web/fontFiles.ts`, `src/features/reader/readerLook.ts`, `src/features/reader/ReaderSlider.tsx`, `src/features/reader/FootnoteSheet.tsx`
- Modify: `src/features/reader/ReaderScreen.tsx`, `ReaderBottomBar.tsx` (slider), `SizeStepper.tsx` (announces its value), `src/features/practice/ExplanationCard.tsx` ("Read in book" passes `mark`), locales (`reader.*`)
- Move to `_unused/`: `ParagraphView.tsx`, and `toDisplayBlocks` / `pageInfo` with their tests (`paragraphs.ts` keeps `chapterNeighbours`)
- Test: `ReaderScreen.test.tsx` (rewritten), `preparePage.test.ts`, `readerLook.test.ts`, `ReaderSlider.test.tsx`, `SizeStepper.test.tsx`

**Interfaces:**
- Consumes `READER_PAGE_HTML` / `READER_PAGE_VERSION`, `bridge.ts`, `selectionMenuProps`, the mock helpers (Tasks 1, 3).
- `READER_FONT_FILES: Record<string, number>` — each `READER_FONT_FACES` file mapped to its bundled asset, from the same imports as `fontAssets` (a test checks the keys match exactly).
- `preparePage(): Promise<{ uri: string; folder: string }>` — `Paths.cache/reader/<READER_PAGE_VERSION>/index.html` + `fonts/` (fonts through `Asset.fromModule(…).downloadAsync()`), written in a temporary folder and renamed when complete; reuses a complete folder; removes other versions.
- `readerLook(reading: ReadingDefaults, appScheme: 'light' | 'dark', layout): ReaderLook`.
- `<ReaderWebView>`: `source={{ uri }}`, `originWhitelist={['file://*']}`, `onShouldStartLoadWithRequest` allows only the page itself, Android `allowFileAccess` + `allowFileAccessFromFileURLs`, iOS `allowingReadAccessToURL={folder}`, `dataDetectorTypes="none"`, `allowsLinkPreview={false}`, `setSupportMultipleWindows={false}`, `webviewDebuggingEnabled={__DEV__}`, background = the reader theme's `bg` (no white flash), Task 1's selection props. Sends `load` after `ready`; later changes send `look` / `highlights` / `bookmarks`, never a reload. A failed page preparation → error state with Retry.
- Route `/reader/[chapterId]?paragraph=&mark=&find=&highlight=`: `paragraph` = scroll target, `mark` = comma-separated paragraph IDs shown with a temporary highlight (`--hl-0`, fades out after 2.5 s), `find` (Task 11), `highlight` (Task 9). Previous / next and contents switch chapters with `router.setParams({ chapterId })` (one web view; Back still returns to the book); fallback `router.replace` if `setParams` cannot change the segment.
- `ReaderSlider({ progress, page, pages, onSeek, colors })` (Reader.dc.html): 4 pt track on `line`, fill `primary`, 16 pt thumb with a 1.5 pt `primary` border; tap or drag → `onSeek(0–1)` → page `scrollTo { progress }`; `accessibilityRole="adjustable"`, value "page X of Y", increment / decrement one page; fills from the right in Arabic UI.
- `FootnoteSheet`: the note's text in `ArabicText` (naskh) in a `Sheet`.

- [ ] **Step 1: Failing tests:** after the page's `ready` the web view received `load` with the chapter's paragraphs, the book's look and the kicker; choosing size step 4 in the display sheet sends `look` with `fontSize: 28`, not `load`; Next sends `load` for the next chapter on the **same** web view instance; a `position` message shows "page 3 / 7" and moves the slider; dragging the slider to the middle sends `scrollTo { progress: 0.5 }`; `?paragraph=X&mark=X,Y` → `load.target = { paragraphId: X, offset: 0 }`, `load.mark = [X, Y]`; "Read in book" from a practice question routes with `mark` = all its paragraph IDs; a `footnote` message opens the sheet; `preparePage` copies the 12 fonts once and reuses the folder (file system mocked); locked / unknown chapter states unchanged; `ReaderSlider` "mirrors in Arabic UI"; `SizeStepper` has `accessibilityValue` "3 / 6".
- [ ] **Step 2–4:** FAIL → implement → PASS; typecheck, lint.
- [ ] **Step 5: Speed check in release mode** (`npx expo start --no-dev --minify`, phone emulator): longest chapter `jawhara-k05-1` from the book page to text on screen ≤ 1.0 s; Next ≤ 0.6 s; theme / size change ≤ 0.3 s. Numbers in the ledger; slower → find the cause before going on.
- [ ] **Step 6: Commit** `feat(reader): the reader shows the book in the web page`.

### Task 5: Reading progress, "Continue reading", lesson states

**Files:**
- Create: `src/db/progress.ts`, `src/db/importRecent.ts`, `src/features/reader/usePositionSaver.ts`, `src/features/library/readingStatus.ts`
- Modify: `ReaderScreen.tsx` (restore and save), `src/features/home/{home.ts,HomeScreen.tsx,ContinueCard.tsx,BooksRow.tsx}`, `src/features/library/{BookList,BookDetail,LessonRow}.tsx`, locales (`book.lessonRead`, `book.lessonReading`, `book.lessonNotStarted`)
- Move to `_unused/`: `src/stores/readingRecent.ts` and its test (after the import below)
- Test: `src/db/__tests__/progress.test.ts`, `importRecent.test.ts`, `src/features/reader/__tests__/usePositionSaver.test.tsx`, `src/features/library/__tests__/readingStatus.test.ts`, and the Home / BookDetail / LessonRow / Reader tests

**Interfaces:**
- `savePosition(db, { bookId, chapterId, paragraphId, offset, progress }, now?)` — upsert, `max_progress = max(old, new)`; `getPosition(db, chapterId)`; `lastRead(db): { bookId; chapterId; updatedAt } | null`; `lastReadInBook(db, bookId)`; `progressOfBook(db, bookId): Map<string, number>` (chapter → max progress).
- `usePositionSaver(bookId, chapterId): (position) => void` — saves at most once a second; flushes on unmount, on chapter change and when `AppState` turns `background` or `inactive`.
- `bookPercent(chapterIds, progress)` = Σ max progress ÷ chapter count (each chapter counts the same); `lessonStatus(lesson, progress, lastChapterId): 'done' | 'current' | 'todo'` — done when every chapter of the lesson is ≥ 0.95; current = holds the book's last-read chapter and not done.
- `importRecentOnce(db)` — on the first Phase 3 start copies the old `reading-recent` store (last chapter, last chapter per book) into `chapter_progress` with progress 0, once (MMKV flag `reading-recent-imported`), so "Continue reading" survives the update.
- The reader opens at `?paragraph` when given, else at the saved position. Home's continue card: the last chapter read and its book's percent. Library rows: percent or "not started". Book page: percent bar; "Continue reading" → the book's last chapter; lesson dots (BookDetail.dc.html): done = `primary` fill with a white check, current = 1.5 pt `primary` ring and number, todo = 1 pt `line-strong` ring; meta "Read" / "Reading now" / "Not started yet".

- [ ] **Step 1: Failing tests:** two saves → one row with the larger max; `lastRead` is the newest; ten reports within a second → one write (fake timers); "flushes on unmount and when the app goes to the background"; a saved position becomes `load.target`; `?paragraph` wins over it; `bookPercent` / `lessonStatus` tables; Home shows the saved chapter with its percent; the three lesson states with their labels; the old store is imported once; "close and reopen returns to the same paragraph" (unmount, render again on the same database).
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5: Commit** `feat(reader): save the reading position; continue reading; lesson states`.

### Task 6: Bookmarks

**Files:**
- Create: `src/db/bookmarks.ts`
- Modify: `ReaderHeader.tsx` (the bookmark button works), `ReaderScreen.tsx`, `reader-web/src/render.ts` (a small ribbon at bookmarked paragraphs) + `npm run reader:build`, locales (`reader.bookmarkAdd`, `reader.bookmarkRemove`)
- Test: `src/db/__tests__/bookmarks.test.ts`, `ReaderScreen.test.tsx`, `reader-web/__tests__/render.test.ts`

**Interfaces:**
- `toggleBookmark(db, { bookId, chapterId, paragraphId, excerpt }): Promise<'added' | 'removed'>`, `listBookmarks(db, { bookId?, chapterId? })` newest first, `deleteBookmark(db, id)`. `excerpt` = the first 80 letters of the paragraph's `anchorText`.
- The header button is "on" (filled `accent`, Reader.dc.html) when a bookmark lies between `position.visible.first` and `.last`; tapping it then removes those, otherwise adds one at `visible.first`. Label and `accessibilityState.selected` follow.

- [ ] **Step 1: Failing tests:** add then remove; one bookmark per paragraph; header label and state switch; the page receives `bookmarks`; the page marks bookmarked paragraphs (jsdom).
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5: Commit** `feat(reader): bookmarks`.

### Task 7: Highlights — the toolbar, colours per theme, anchors that survive content updates

**Files:**
- Create: `src/features/reader/anchor.ts`, `src/content/text/match.ts`, `src/db/highlights.ts`, `src/features/reader/SelectionToolbar.tsx`, `src/features/reader/toolbarPosition.ts`, `reader-web/src/selection.ts`, `reader-web/src/highlights.ts`
- Modify: `ReaderScreen.tsx`, `reader-web/src/main.ts` + `npm run reader:build`, `src/theme/colors.json` (`reader.swatches`: `#F5D76E #9FD2AE #A9C8EC #F0B6C3`; `reader.toolbar`: bg `#1F2421`, ink `#FFFFFF`, divider `#FFFFFF2E` — Reader.dc.html), `src/theme/reader.ts`, locales (`reader.toolbar.*`, `reader.copied`)
- Move to `_unused/`: the Task 1 selection test screen and its route
- Test: `src/features/reader/__tests__/{anchor,toolbarPosition,rebuild}.test.ts`, `SelectionToolbar.test.tsx`, `src/content/text/__tests__/match.test.ts`, `src/db/__tests__/highlights.test.ts`, `reader-web/__tests__/highlights.test.ts` (jsdom)

**Interfaces — produces:**
- `Anchor = { startParagraphId; startOffset; endParagraphId; endOffset; quote; prefix; suffix }` — offsets in each paragraph's `anchorText`; the chapter text is the paragraphs' texts joined with `\n`; prefix / suffix = 32 letters around the quote in it.
- `makeAnchor(paragraphs: { id: string; text: string }[], start: { paragraphId; offset }, end): Anchor`; `resolveAnchor(anchor, paragraphs): { status: 'exact' | 'moved'; anchor: Anchor } | { status: 'orphaned' }` — exact when both paragraphs exist and the slice equals the quote; else every occurrence of the quote in the chapter text, keeping the one with the most matching prefix + suffix letters; else the same ignoring harakat and spacing (`normalizeForSearch`); else orphaned.
- `match.ts`: `normalizeForSearch(text, script: 'arabic' | 'latin'): { text: string; map: number[] }` — Arabic as `normalizeArabic` but letter by letter (marks dropped, أ إ آ ٱ → ا, ى → ي, ة → ه, ؤ → و, ئ → ي, Arabic digits → 0–9, punctuation → space, spaces collapsed); Latin: `toNewUzbek`, accents removed (ö → o, ş → s …), ı / İ / I → i, lower case, apostrophes ʻ ʼ ' ‘ ’ removed; `map[i]` = position in the original of normalized letter `i`. `findMatches(original, query, script): { start; end }[]` in original positions. (Task 11 reuses both.)
- `segments(length, ranges: { id; start; end; createdAt }[]): { start; end; top: string }[]` — non-overlapping pieces; `top` = the newest highlight covering the piece (overlaps are allowed; a tap opens the newest).
- DB: `addHighlight`, `updateHighlight(db, id, { color?, note?, anchor?, chapterId?, orphaned? })`, `deleteHighlight`, `highlightsForChapter(db, chapterId, paragraphIds)` (`chapter_id = ?` or the start paragraph is in this chapter — a paragraph moved here by a content update is found), `listHighlights(db, { bookId? })`.
- Flow (decision A): page `selection` → `SelectionToolbar` (Reader.dc.html: radius 14, padding 6, 34 pt buttons, the four swatches, divider, "Note" with its icon, Copy) at `toolbarPosition(rect, viewport, size)`: 8 pt above the selection, below it when there is no room under the header, kept 8 pt from the edges. Colour → `addHighlight` → page `highlights` + `clearSelection`. Copy → `Clipboard.setStringAsync(text)`, toolbar closes, a "Copied" line for 1.5 s and a screen-reader announcement. Note → Task 8. A selection without an anchor (inside the footnotes) shows only Copy. Android Back with a selection → `clearSelection` first. (Decision B: the same actions from the system menu's items.)
- Tap on a highlight → the toolbar in edit form: the four colours (current one ringed), Note (edit), Copy, Delete (asks first when it has a note).
- The page draws `segments` with `background: var(--hl-N)` (theme changes recolour through CSS variables only), ends a highlight that has a note with the design's small note mark (20 pt circle on `--line`, note icon in `--ar-ink`, Reader.dc.html; tapping it opens the note), maps offsets through `displayText` when harakat are off, resolves every highlight on `load` and posts `resolved`; the app saves moved anchors and chapters, sets `orphaned`, clears it for found ones.

- [ ] **Step 1: Failing tests:** `makeAnchor` context across a paragraph join; `resolveAnchor`: exact; a word fixed before the quote → moved, new offsets; the quote now in the next paragraph → moved; harakat changed inside the quote → found by the normalized search; two identical quotes → the one with matching context; paragraph and quote gone → orphaned; `segments` with overlaps; `toolbarPosition` at the top, bottom and both edges; `findMatches('عِلْمٌ نَافِعٌ', 'علم', 'arabic')` → `[{ start: 0, end: 6 }]`; **"highlights survive a content rebuild"**: fixture `content.db` A → highlights saved from anchors in A → `content.db` B built from the fixture with (1) a word changed before a quote, (2) a highlighted paragraph moved into the next chapter, (3) a highlighted paragraph removed → resolving against B: (1) moved with correct offsets, (2) found through `highlightsForChapter` of its new chapter, (3) orphaned and still in the table; jsdom: selecting text gives an anchor whose quote is the selected text, with harakat on and off; "harakat off keeps a highlight on the same letters"; "200 highlights draw without changing the text"; a theme change only changes CSS variables; screen: a colour tap saves one row and sends `highlights`; Copy fills the clipboard; Back clears the selection; every toolbar button labelled.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5:** emulator: highlight in each colour in light, sepia and dark; harakat off and on; a selection near the top and the bottom edge. **Step 6: Commit** `feat(reader): highlights in four colours that survive content updates`.

### Task 8: Notes — a sheet on the phone, the panel on tablets

**Files:**
- Create: `src/features/notes/NoteEditor.tsx`, `src/features/notes/NoteSheet.tsx`, `src/features/reader/ReaderPanel.tsx` (replaces `ReaderSidePanel.tsx`, which moves to `_unused/`)
- Modify: `src/components/Sheet.tsx` and `Screen.tsx` (take `TABLET_WIDTH` from `layout.ts`), `ReaderHeader.tsx` (phone: search, Aa, bookmark, list — the list opens `ReaderPanel` as a sheet), `ReaderScreen.tsx`, locales (`notes.add`, `notes.edit`, `notes.placeholder`, `notes.save`, `notes.cancel`, `notes.delete`, `notes.deleteConfirm`)
- Test: `src/features/notes/__tests__/{NoteEditor,NoteSheet}.test.tsx`, `src/features/reader/__tests__/ReaderPanel.test.tsx`, `ReaderScreen.test.tsx`

**Interfaces:**
- `<NoteEditor quote color note onSave(color, note) onCancel onDelete? />` (AR-Reader.dc.html): the quote in `ArabicText` (naskh) with a 3 pt `accent` bar on the start side, a multi-line field (84 pt, radius 12, at most 2,000 letters, aligned by its first letter), four colour radios (34 pt; selected = 2 pt page-colour ring + 4 pt `primary` ring), Save (46 pt, radius 12, `primary`, disabled while saving), Cancel, Delete when editing. An empty note saves a plain highlight.
- Phone: `NoteSheet` (a `Sheet` above the keyboard). Tablet: `ReaderPanel` opens on Notes with the editor at the top (Tab-Reader.dc.html: 1.5 pt border, "New note" title). `ReaderPanel` tabs: Notes (this chapter's highlights and notes, newest first, "All notes" → `/notes?book=`), Bookmarks (this chapter's), Contents (Task 10).

- [ ] **Step 1: Failing tests:** toolbar Note opens the sheet with the quote; typing and Save creates one highlight with the note and colour; a double tap on Save → one row; editing prefills and updates; Delete asks, then removes; Cancel saves nothing; "a note starting with Arabic is right-aligned"; wide tablet: the editor is in the panel, no sheet; the panel's tabs list this chapter's notes and bookmarks; labels.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5: Commit** `feat(notes): add and edit notes (sheet on phone, panel on tablet)`.

### Task 9: The notes list, the book page tabs, "Go to text"

**Files:**
- Create: `src/features/notes/notesList.ts`, `src/features/notes/NoteCard.tsx`, `src/features/notes/BookmarkRow.tsx`, `src/features/notes/formatWhen.ts`
- Modify: `src/features/notes/NotesScreen.tsx` (real data, working search field), `src/features/library/BookDetail.tsx` (Notes and Bookmarks tabs; the notes count), `ReaderPanel.tsx` (reuses the cards), `ReaderScreen.tsx` (`?highlight=`), locales (`notes.goToText`, `notes.orphaned`, `notes.nothingMatches`, `common.today`, `common.yesterday`)
- Test: `src/features/notes/__tests__/{notesList,formatWhen}.test.ts`, `NotesScreen.test.tsx`, `BookDetail.test.tsx`

**Interfaces:**
- `NoteItem = { kind: 'highlight'; highlight; lesson: Lesson | null; chapterId: string | null } | { kind: 'bookmark'; bookmark; lesson; chapterId }`; `loadNotes(userDb, contentDb, library, bookId?)` finds each item's current chapter in `content.db` by paragraph ID; `filterNotes(items, { filter: 'all' | 'withNote' | 'highlights' | 'bookmarks'; colors: number[]; query; })` — "highlights" = highlights without a note; the query matches quote and note with `normalizeForSearch` (harakat and old Uzbek letters ignored); `countByFilter(items)`; `groupByLesson(items)` in book order, newest first inside.
- `NoteCard` (Notes.dc.html): the quote with up to 40 letters of context on each side, on its highlight colour; the note box (`surface2`, note icon in `accent`); meta "lesson · `formatWhen`" (`Today, 14:20` / `Yesterday, 09:05` / `05.12.2026`); "Go to text" → `/reader/<chapterId>?highlight=<id>` (scrolls to the highlight and flashes it). Orphaned: `notes.orphaned` ("this passage changed in an update; your note is kept") and no "Go to text". Locked book: the card opens the paywall.
- `/notes?book=<id>` for one book; without `book` all books, with the book in each group title.

- [ ] **Step 1: Failing tests:** filters, counts and colour filter on fixture rows; the search ignores harakat and finds a note written "öqiş" when typing "o'qish"; grouping order; "Go to text" routes with the highlight ID and the reader's `load.target` is `{ highlightId }`; "an orphaned note is shown with its notice and no Go to text"; empty states ("No notes yet", "Nothing matches"); the book page tabs list that book's notes and bookmarks; `formatWhen` today / yesterday / older; loading and error; labels.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5: Commit** `feat(notes): notes list with filters, search and go to text`.

### Task 10: Table of contents

**Files:**
- Modify: `src/features/reader/ContentsList.tsx`, `ReaderPanel.tsx`, `src/components/Sheet.tsx` (`scroll={false}` for content that scrolls itself)
- Test: `src/features/reader/__tests__/ContentsList.test.tsx`

**Interfaces:** the lessons with Task 5's done / current marks; the current chapter expanded to its section headings (`h2`, `h3` of the loaded chapter); a heading → page `scrollTo { paragraphId, offset: 0 }`; another chapter → chapter switch (Task 4). In a sheet the list is the sheet's only scroller (fixes Phase 2's nested-list warning).

- [ ] **Step 1: Failing tests:** the current chapter's headings in order; a heading sends `scrollTo`; another chapter switches; done / current marks; no "VirtualizedLists should never be nested" error (`console.error` spy).
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5: Commit** `feat(reader): table of contents with sections`.

### Task 11: Search

**Files:**
- Create: `src/features/search/search.ts`, `src/features/search/SearchResults.tsx`
- Modify: `src/features/search/SearchScreen.tsx` (real search), `ReaderHeader.tsx` (search → `/search?book=<id>`), `reader-web/src/highlights.ts` (`find` marks) + `npm run reader:build`, locales (`search.*`)
- Test: `src/features/search/__tests__/{search.test.ts,SearchScreen.test.tsx}`, `src/content/text/__tests__/match.test.ts`, `reader-web/__tests__/highlights.test.ts`

**Interfaces:**
- Consumes `normalizeForSearch` / `findMatches` (Task 7), `searchBooks` (`src/content/queries.ts`).
- `searchAll(db, library, query, lang, { bookId? }): Promise<SearchResults>`; `SearchResults = { lessons: { lesson; book }[]; text: { book: LibraryBook; hits: BookSearchHit[] }[]; terms: { chapter; front; back; locked }[] }` — lessons: titles in the UI language and in Arabic; text: `searchBooks` (50 hits in one-book scope, 20 per book otherwise); terms: the fiqh flashcards' front and back. At least 2 letters; the screen waits 250 ms after typing.
- `snippet(text, query, script): { before; match; after }` — ≤ 120 letters around the first match.
- Screen: field focused; scope chips "All books" / "<this book>" with `?book=`; sections Lessons, In the books (per book, mini cover), Terms; a text hit = lesson label + snippet with the match on `--hl-0`'s colour → `/reader/<chapterId>?paragraph=<id>&find=<query>`; locked book → paywall; a term shows front and back in place (flashcard study is Phase 5); states: hint (nothing typed), loading, no results, error with Retry. Questions are not searched (design §3.4: books, lessons, terms).
- The page marks `find` matches in the target chapter (`<mark class="find">` around the original letters, harakat included) and scrolls to the first one in `paragraph`.

- [ ] **Step 1: Failing tests:** the Typography board's table: "öqiş" ↔ texts written o‘qish / o'qish / oqish; "istanbul" ↔ İstanbul / ISTANBUL / ıstanbul; «علم» → «عِلْم»; «اسلام» → «إسلام» «أسلام» «آسلام»; on the fixture database a word typed with and without harakat gives the same paragraphs; one-book scope returns only that book; a locked book's hit routes to the paywall; `snippet` keeps the match whole; jsdom: `find` wraps the original letters; screen states; labels.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5: Commit** `feat(search): search books, lessons and terms`.

### Task 12: Device checks, Maestro reader flow, docs, phase end

**Files:**
- Create: `e2e/reader.yaml`
- Modify: `package.json` (`"e2e:reader": "maestro test e2e/reader.yaml"`), `e2e/README.md`, `AGENTS.md`, `docs/PLAN.md`, `docs/PROGRESS.md`, the two "Phase 5" comments in `src/stores/devPremium.ts` and `src/features/premium/PaywallScreen.tsx` (→ Phase 6)

- [ ] **Step 1:** Maestro "open book → highlight → comment": Library → Quduri → lesson 1 → long-press a word → toolbar Note (`toolbar-note`) → type "Maestro izoh" → Save → Back → the book's Notes tab shows "Maestro izoh" → "Go to text" opens the reader. `npm run e2e:reader` and `npm run e2e` pass on the phone and the upright tablet emulator.
- [ ] **Step 2: Emulator checks** (phone + tablet; Uzbek and Arabic; light, sepia, dark; largest system text): theme, font, size, harakat; highlight, note, bookmark; close the app from the recent-apps list and reopen → same spot; search with and without harakat and in both Uzbek spellings; "Go to text"; "Read in book" from a practice question. Database location: `adb shell run-as app.rosihun.dev ls files/SQLite` lists `user.db` (inside Android's backup); closes PROGRESS.md's Phase 0 "⏳ Database storage". iOS simulator: the same checks if available, else "not checked".
- [ ] **Step 3:** release-mode timings again (Task 4 targets); a **preview build** for the owner's phone (`npx eas-cli@latest build --profile preview --platform android --non-interactive`); a new development build only if native code changed after Task 1.
- [ ] **Step 4: Docs:** `AGENTS.md` (architecture: `reader-web/`, `src/db/`; `reader:build`; gotchas found), `docs/PLAN.md` (Phase 3 status; no Drizzle; §6 user data as built; §7 risk 2 outcome), `docs/PROGRESS.md` (what exists, checks, device check, timings).
- [ ] **Step 5: Full checks:** `npm run typecheck && npm run lint && npm run format:check && npm test && npm run content:check && npm run doctor`, `npm run reader:build` with no diff, `npx expo export --platform ios` and `--platform android`.
- [ ] **Step 6:** summary for the owner — **first what the build shows and what it doesn't**, then how to test on the Android phone (preview build link; development build + `npm start` if they want), what to try in each language, my calls to confirm. **Stop for review.**
