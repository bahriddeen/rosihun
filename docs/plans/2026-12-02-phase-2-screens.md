# Phase 2 — Navigation and every screen Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every screen of the design, on phone and tablet, in Uzbek, Turkish and Arabic, light and dark, showing the real books, questions and fiqh data from `content.db`, plus a simple practice test (brought forward from Phase 4) — so the owner can walk through the whole app on the Android phone.

**Architecture:**
- Expo Router: a root Stack holds the five tabs (`app/(tabs)/`) and every pushed screen. The tabs use Expo Router's headless tabs (`expo-router/ui`): one layout draws the design's **tab bar** on phones and the **rail** on tablets.
- Screens are thin route files in `app/`; their bodies, view models and pure logic live in `src/features/<area>/`. Shared visual pieces live in `src/components/`. Every screen reads content through `useContentQuery` (loading / error / ready), never straight from SQLite.
- Small persisted state (onboarding, reading preferences, last opened chapter, dev-only Premium preview) is in Zustand stores on MMKV; the practice test session is an in-memory store. User data that needs a database (highlights, notes, bookmarks, attempts) stays for Phases 3–4.

**Tech Stack:** Expo SDK 58, Expo Router (headless tabs), NativeWind 4 + design tokens, **react-native-svg** (new, owner's OK 2 Dec 2026), Zustand + MMKV, i18next, Jest + React Native Testing Library + `expo-router/testing-library`, Maestro (Mac-only tool, owner's OK 2 Dec 2026).

**Spec:** `docs/PLAN.md` — §3 (screens, flows, states, business logic), §8 (Q1–Q4, Q8–Q12), §9 (my calls 2–5, 11–12, 14), §10 Phase 2. Design: `design/Rosihun App Design Resources as .html — Mobile & Tablet-project /` (open with the "design" preview server in `.claude/launch.json`).

## Owner's decisions for this phase (2 Dec 2026)

- Phase 1 was fast-forwarded into `main` and pushed; this branch, `phase-2-screens`, starts from `main`.
- **react-native-svg** may be added (needs one new development build).
- **A simple practice test is brought forward from Phase 4:** "Start" opens real questions (Quduri tests and the fiqh chapter tests); tap an answer, see right / wrong and the explanation, then a result screen. Nothing is saved. Phase 4 adds saving, exam mode, history, statistics, flags and the fiqh exercises.
- **Downloads on the Mac only:** Maestro (with Android Studio's bundled Java), and the two Google fonts of the logo lettering (Cinzel, Noto Kufi Arabic) to convert "ROSIHUN" / "راسخون" into SVG once. Neither goes into the app.

## Global Constraints

- `resources/` is read-only. Never delete files: move unused ones to `_unused/`.
- Only the libraries listed above may be added. App packages via `npx expo install`; `npx expo-doctor` after every dependency change. Font packages already installed (`@expo-google-fonts/amiri`, `noto-naskh-arabic`, `noto-serif`) may now be loaded.
- No `any`, no empty `catch`. Errors go to `reportError(error, '<area>.<what>')`.
- **No hard-coded UI text.** Every string through i18next, with the same keys in `uz`, `tr` and `ar` (the existing locale test enforces it). Uzbek in the new letters ö ğ ş ç. Content text (books, questions, fiqh) comes from `content.db`.
- Text only through `<AppText>` (UI) or `<ArabicText>` (Arabic content). Colours only from the token classes / `colorsFor()`. Start/end, never left/right.
- **Layout by window width:** `phone` below 768 px (tab bar, one column); `tablet` from 768 px (rail, split views); `wide` from 1024 px (three-column test builder, reader side panel open by default). Phone landscape (e.g. 844 × 390) therefore gets the rail.
- Every screen handles **loading, empty, error, offline and locked** with the shared `StateView`. Offline matters only for purchases (Phase 6); in this phase it exists as a state and in the states preview.
- Every pressable element has `accessibilityRole` and a translated `accessibilityLabel`; tap targets at least 44 × 44.
- **Premium:** no purchases yet. `canAccess()` decides; locked items open the paywall with what was locked. A **dev-only "Premium preview" switch** (never in production builds) unlocks everything for review.
- Features of later phases are visible but marked **"soon"** (a `soon` tag, not pressable, or a `StateView` of kind `soon` naming the phase): search (3), highlights / notes / bookmarks (3), exam mode, flags, history, statistics, exercises (4), flashcard study (5), buying and restoring (6), reminder, backup, intro sound (7).
- Branch `phase-2-screens`; small commits; `npm run typecheck` before every commit; ledger in `.superpowers/sdd/2026-12-02-phase-2-screens/progress.md`.

## Review Focus

1. **Arabic (right-to-left) UI:** arrows and chevrons, progress bars and the rail mirror; check marks, clock, search and digits do not; Arabic snippets inside Uzbek / Turkish rows read correctly → `Icon.test.tsx` "mirrors directional icons in RTL only" (Task 1), `isolate.test.ts` (Task 2).
2. **Locked content never opens:** a Premium book, test volume or fiqh chapter goes to the paywall naming the item, from every entry point (Home row, Library, test builder, Q1) → `access.test.ts` "every locked entry routes to the paywall" (Task 4), plus one navigation test per screen task.
3. **First run with nothing done yet:** no reading progress, no answers → Home shows "start reading" and "start a test" cards, not empty or broken ones; Notes and Bookmarks show their empty states → `HomeScreen.test.tsx` "first run" (Task 6), `NotesScreen.test.tsx` (Task 8).
4. **Content that fails to load** (a broken row, a missing chapter ID in a link) → an error state with "Try again", never a crash or a blank screen → `useContentQuery.test.tsx` "error then retry" (Task 4), `ReaderScreen.test.tsx` "unknown chapter" (Task 8).
5. **Short screens:** phone landscape (390 px high) and large system font sizes → the rail compacts (no logo, smaller gaps) and every screen scrolls; no Arabic in a fixed-height box → `Rail.test.tsx` "compact below 560 px height" (Task 5).

---

### Task 1: SVG, icons and the logo

**Gate:** owner's OK for react-native-svg and the font download (given 2 Dec 2026).

**Files:**
- Modify: `package.json` (react-native-svg via `npx expo install react-native-svg`)
- Create: `src/components/icons.ts` (path data), `src/components/Icon.tsx`, `src/components/Logo.tsx` (mark + wordmark paths), `scripts/design/wordmark.mjs` (one-off converter, kept for reference; runs from the scratchpad where the fonts and opentype.js are installed)
- Test: `src/components/__tests__/Icon.test.tsx`, `src/components/__tests__/Logo.test.tsx`

**Interfaces — produces:**
- `ICONS: Record<IconName, { d: string; mirror?: true; strokeWidth?: number }>` — every path used in the design (24 × 24, stroke, round caps), copied from the `.dc.html` files: `home, books, tests, resources, profile, search, crown, flame, clipboard-check, target, arrow-right, chevron-right, chevron-left, chevron-down, back, close, lock, check, x, clock, warn, bookmark, notes, list, type (Aa), sun, moon, globe, bell, palette, download, refresh, mail, instagram, info, play, star, filter, plus, minus, flag, layers, grid, swap, timer, cards, users, sliders, calculator, table, link`. Arrows / chevrons / back / list are `mirror: true` (Typography board "Mirror in RTL").
- `<Icon name size? color? strokeWidth? />` — `color` defaults to the current text colour token passed by the caller; mirrored with `transform: [{ scaleX: -1 }]` when `I18nManager.isRTL` and `mirror`. Always `accessible={false}` (labels live on the button).
- `<LogoMark size />` (the three-path mark from `Home.dc.html`, the inner path filled with the current background token), `<Wordmark lang="latin" | "arabic" height color />` (SVG paths of "ROSIHUN" in Cinzel 700 and "راسخون" in Noto Kufi Arabic 500, generated by `scripts/design/wordmark.mjs` with opentype.js, Arabic shaped with its `arab` features).

- [ ] **Step 1:** `npx expo install react-native-svg`; `npm run doctor` → all checks pass. Add the package to the ledger (native change → new development build in Task 14).
- [ ] **Step 2: Failing tests:** `Icon` renders an `RNSVGPath` with `ICONS['chevron-right'].d`; "mirrors directional icons in RTL only" (`I18nManager.isRTL` mocked true → `chevron-right` has `scaleX: -1`, `check` does not; false → neither); unknown name is a type error (compile-time, no test). `Logo`: `Wordmark` renders one path per word with a non-empty `d`; `LogoMark` has 3 paths.
- [ ] **Step 3:** run `npx jest src/components` → FAIL.
- [ ] **Step 4:** In the scratchpad: `npm install @expo-google-fonts/cinzel @expo-google-fonts/noto-kufi-arabic opentype.js`; run `scripts/design/wordmark.mjs <fontDir>` → prints the two path strings and their viewBoxes; paste into `Logo.tsx`. Check visually in the browser pane against `Main.dc.html` (side-by-side page in the scratchpad) that the Arabic letters join exactly like the design.
- [ ] **Step 5:** implement `icons.ts`, `Icon.tsx`, `Logo.tsx`; run → PASS; `npm run typecheck && npm run lint`.
- [ ] **Step 6: Commit** `feat(ui): SVG icons and the Rosihun logo (react-native-svg)`.

### Task 2: Fonts, text components and reader colours

**Files:**
- Modify: `src/theme/fonts.ts`, `src/components/AppText.tsx`, `src/theme/colors.json` (add `reader` section), `src/theme/tokens.ts`
- Create: `src/components/ArabicText.tsx`, `src/lib/bidi.ts`, `src/theme/reader.ts`
- Test: extend `src/theme/__tests__/fonts.test.ts`, `src/theme/__tests__/tokens.test.ts`; create `src/components/__tests__/AppText.test.tsx`, `src/lib/__tests__/bidi.test.ts`, `src/theme/__tests__/reader.test.ts`

**Interfaces — produces:**
- `fontAssets` also loads Amiri 400 + 700, Noto Naskh Arabic 400 + 600, Noto Serif 400 + 600, and the client's Uthman Taha regular + bold from `assets/fonts/` (names `UthmanTaha_400Regular`, `UthmanTaha_700Bold`).
- `type ArabicFont = 'uthman' | 'naskh' | 'amiri' | 'plex'`, `type LatinFont = 'notoSerif' | 'inter'`; `arabicFontFamily(font, weight: 'regular' | 'bold')`, `latinReadingFamily(font, weight)`.
- `textSize(language, size: number): { fontSize: number; lineHeight: number }` — the design's rule "Arabic steps are 2 px larger with taller line height": Latin `{ size, round(size × 1.35) }`; Arabic `{ size + (size >= 15 ? 2 : 1), round(arabicSize × 1.55) }`.
- `<AppText weight size? leading? />` — `size` (the Latin px size from the design) replaces `text-[..]` classes; `leading` overrides the line-height factor.
- `<ArabicText font="naskh" | "uthman" | "amiri" | "plex" size weight? harakat?=true />` — always `writingDirection: 'rtl'`, aligned to the right edge in both UI directions (`arabicTextAlign()` = `'left'` when the UI is RTL, else `'right'`), line height × 1.9 (reading) for `uthman` / `naskh` / `amiri`; `harakat={false}` strips U+064B–U+065F, U+0670 for display.
- `isolate(text)` wraps a run in FSI … PDI (U+2068 / U+2069) for mixed-direction strings; `stripHarakat(text)`.
- `READER_THEMES: Record<'light' | 'sepia' | 'dark', { bg; ink; ink2; line; highlights: [string, string, string, string] }>` from `Tokens.dc.html` (sepia `#F3E9D2` / `#4A3B2A` / `#6B563D` / `#E6D9BA`; highlight sets light `#F8E3A0 #D6EBC8 #D3E3F5 #F6D5DC`, sepia `#EBD08A #CFDDB0 #C9D7E4 #E8C7C9`, dark `#5A4818 #2C4728 #24395A #57303B`), stored in `colors.json` → `reader`.
- `READER_SIZES = { latin: [15, 17, 18, 20, 23, 26], arabic: [18, 20, 22, 24, 28, 32] }`, `READER_SPACING = { latin: [1.5, 1.65, 1.8], arabic: [1.8, 1.9, 2.0] }` (Typography board, §9.2).

- [ ] **Step 1: Failing tests:** `fontAssets` has the 8 new families and `UthmanTaha_400Regular` points at the bundled OTF; `textSize('uz', 15)` → `{ 15, 20 }`, `textSize('ar', 15)` → `{ 17, 26 }`, `textSize('ar', 12)` → `{ 13, 20 }`; `AppText` in Arabic uses `IBMPlexSansArabic_600SemiBold` for `weight="semibold"` and size 17 for `size={15}`; `isolate('Nahv')` → `'⁨Nahv⁩'`; `stripHarakat('مَسْحِ')` → `'مسح'`; reader themes have 4 highlight colours each and the sepia values above; tokens test still passes with the new `reader` section.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement. **Step 4:** run → PASS; typecheck, lint.
- [ ] **Step 5: Commit** `feat(ui): reading fonts, text sizes for Arabic, reader colours`.

### Task 3: Component kit and test helpers

**Files:**
- Create in `src/components/`: `Pressable.tsx` (`Tap`: Pressable with required label + role, 44 pt hit slop), `Button.tsx`, `IconButton.tsx`, `Card.tsx`, `Chip.tsx` (incl. `SoonTag`, `PremiumTag`, `FreeTag`), `ProgressBar.tsx` (mirrors in RTL), `ProgressRing.tsx` (SVG; score ring of Result / Q4), `Segmented.tsx`, `ListRow.tsx`, `Toggle.tsx` (RN `Switch` in token colours), `Screen.tsx` (safe area + `bg-bg` + optional scroll + max content width on tablets), `ScreenHeader.tsx` (back + title + subtitle + actions), `SectionHeader.tsx`, `Sheet.tsx` (bottom sheet on `Modal`, sheet radius 24, side sheet on tablets), `StateView.tsx`, `Cover.tsx`
- Create: `src/test-utils/render.tsx`, `src/test-utils/fixtureDb.ts`, `src/test-utils/a11y.ts` (not in `__tests__/`)
- Move: `src/components/PlaceholderScreen.tsx` → `_unused/src/components/` (in Task 5, once no tab uses it)
- Test: `src/components/__tests__/{Button,StateView,Cover,Sheet,Segmented,ProgressBar}.test.tsx`

**Interfaces — produces:**
- `<Button label variant="primary" | "secondary" | "tint" | "ghost" size="md" | "lg" icon? disabled? onPress />` — md: height 44, radius 10; lg: height 52, radius 14 (design start buttons).
- `<IconButton icon label onPress variant="plain" | "outline" | "tint" />` — 44 × 44 round.
- `<StateView kind="loading" | "empty" | "error" | "offline" | "locked" | "soon" title? body? icon? action?={ label, onPress } compact? />` — default titles/bodies from `states.<kind>.*` keys; `loading` shows an `ActivityIndicator` in `primary` plus a skeleton-free text; `locked` uses the neutral state colours with the lock icon (Tokens "Locked / queued").
- `<Cover bookId width />` — the design's generated cover (`Cover.dc.html`): height = width × 1.4, radius 3.5 % / 6.3 %, spine 6 % darker, two gold frames at 8 % / 10.5 %, crescent, Arabic title in Amiri Bold at 20 % of width, Latin label (UZ/TR UI only) when width ≥ 70. Colours and labels from `BOOK_STYLES` (Task 4).
- `renderWithProviders(ui, { db?, language?: Language, layout?: { width, height } })` — wraps i18n (switches language), `ContentDbContext`, `SafeAreaProvider` with fixed metrics, and a `useWindowDimensions` override; `fixtureContentDb()` builds the Phase 1 fixture `content.db` once per test file (as `queries.test.ts` does) and returns `openNodeContentDb(file)`; `expectEveryPressableLabelled(screen)` fails listing any `button` / `link` / `tab` / `radio` / `switch` without an accessible name.

- [ ] **Step 1: Failing tests:** `Button` calls `onPress`, is not pressable when `disabled` and says so (`accessibilityState.disabled`); `StateView kind="error"` with an action shows the default error title and calls the action; `kind="soon"` shows `states.soon.title`; `Cover` for `quduri` at width 96 shows «القدوري» and the Latin label in UZ, not in AR, not below width 70; `Sheet` renders children only when `visible` and closes on the backdrop; `Segmented` reports the tapped value with `accessibilityState.selected`; `ProgressBar` value 0.42 → inner width `42%`, clamps to 0…1.
- [ ] **Step 2:** run → FAIL (and confirms NativeWind + RNTL work together in Jest; if `className` breaks rendering, add NativeWind's Jest setup and note it in `AGENTS.md`).
- [ ] **Step 3:** implement, matching the design's measures (cards radius 20 / 16, borders `border-line`, pills radius 18, 4 pt spacing, screen padding 20).
- [ ] **Step 4:** run → PASS; typecheck, lint. **Step 5: Commit** `feat(ui): component kit, states and test helpers`.

### Task 4: Data hooks, access rules and small stores

**Files:**
- Create: `src/content/ContentDbContext.ts`, `src/content/useContentQuery.ts`, `src/content/QueryView.tsx`, `src/features/library/bookStyles.ts`, `src/features/library/library.ts`, `src/features/premium/access.ts`, `src/features/premium/usePremium.ts`, `src/stores/devPremium.ts`, `src/stores/readingRecent.ts`
- Modify: `src/content/ContentProvider.tsx` (bridges `useSQLiteContext()` into `ContentDbContext`), `src/stores/settings.ts` (onboarding + reading preferences, persist version 2)
- Test: `src/content/__tests__/useContentQuery.test.tsx`, `src/features/library/__tests__/library.test.ts`, `src/features/premium/__tests__/access.test.ts`, extend `src/stores/__tests__/settings.test.ts`, create `src/stores/__tests__/readingRecent.test.ts`

**Interfaces — produces:**
- `ContentDbContext`, `useContentDb(): ContentDb` (throws a clear error outside a provider).
- `useContentQuery<T>(key: string, load: (db: ContentDb) => Promise<T>): QueryState<T>`, `QueryState<T> = { status: 'loading' } | { status: 'error'; retry(): void } | { status: 'ready'; data: T }`. Results are cached by key for the session (books and topics never change at run time); errors are reported once (`content.query`) and not cached. `clearContentQueryCache()` for tests. `<QueryView state render loadingTitle? />` renders `StateView` for loading / error.
- `BOOK_STYLES: Record<BookId, { color: string; arabicShort: string; latinShort: Localized }>` — quduri `#0E5A47` «القدوري»; jawhara `#1F3A5F` «الجوهرة النيرة»; lubab `#7A2E2A` «اللباب» (design cover palette, §9.12; my call, listed for the owner).
- `type Lesson = { kitabId; number: number | null (null = introduction k00); arabicTitle; title: Localized | null (Quduri: the topic's titles); firstChapterId; chapterIds: string[]; topicId: string | null; questionCount }`; `lessonsOf(book: Book, topics: Topic[]): Lesson[]` — one per kitab in book order.
- `type LibraryBook = { book: Book; tier: Tier; locked: boolean; lessons: Lesson[]; questionCount: number }`; `buildLibrary(books, access, topics, premium): LibraryBook[]`; `loadLibrary(db, premium)`.
- `type AccessItem = { kind: 'book'; id: BookId } | { kind: 'volume'; volume: 1 | 2 | 3 | 4 } | { kind: 'fiqh'; chapter: FiqhChapter }`; `canAccess(access, item, premium): boolean`; `paywallHref(item)` → `/paywall?item=book:jawhara` (also `volume:2`, `fiqh:najasat`); `parseAccessItem(param): AccessItem | null`.
- `usePremium(): boolean` — `false` in production builds; in other builds the persisted dev switch (`useDevPremium`, default off).
- Settings v2 adds `onboarded: boolean` (false) and `reading: ReadingDefaults` + `bookReading: Partial<Record<BookId, Partial<ReadingDefaults>>>`, `ReadingDefaults = { arabicFont: ArabicFont ('uthman'); latinFont: LatinFont ('notoSerif'); size: 0–5 (1 = 17 / 20, Typography default); spacing: 0–2 (1); theme: 'light' | 'sepia' | 'dark' (follows app theme until changed: `null`); harakat: boolean (true) }`; setters `setOnboarded`, `setReadingDefault(key, value)`, `setBookReading(bookId, key, value)`, `resetBookReading(bookId)`; `readingFor(state, bookId): ReadingDefaults`. `sanitizeSettings` drops unknown keys and out-of-range values; a v1 record migrates with `onboarded: true` when it has a language (existing installs skip Welcome).
- `useReadingRecent`: `{ last: { bookId; chapterId } | null; byBook: Partial<Record<BookId, string>>; open(bookId, chapterId) }`, persisted and sanitized (Phase 3 replaces it with real reading progress).

- [ ] **Step 1: Failing tests:** query: loading → ready with data; second hook with the same key is ready at once (cache); a throwing loader → error (reported once) → `retry()` → ready; library on the fixture db: 3 books in order, Quduri lessons carry topic titles and question counts, al-Lubab's `k00` lesson has `number: null`; `buildLibrary` locks jawhara and lubab when `premium` is false, nothing when true; "every locked entry routes to the paywall": `paywallHref` round-trips through `parseAccessItem` for all 10 items, unknown → null; settings: v1 `{ language: 'ar', theme: 'dark' }` → `onboarded: true`, `size: 9` → 1, unknown font → default; `readingFor` merges book overrides over defaults; readingRecent sanitizes an unknown book ID away. Plus one test on the **real** `content/content.db` (skipped with a message if missing): 3 books, 56 Quduri lessons with questions summing to 1,171.
- [ ] **Step 2–4:** run → FAIL; implement; run → PASS; typecheck, lint.
- [ ] **Step 5: Commit** `feat(app): content queries with states, access rules, reading settings`.

### Task 5: Navigation shell — tabs, rail, Welcome

**Files:**
- Create: `src/lib/layout.ts`, `src/components/TabBar.tsx`, `src/components/Rail.tsx`, `src/features/welcome/WelcomeScreen.tsx`, `app/welcome.tsx`, route files for every screen as stubs rendering `StateView kind="soon"` until their task replaces them: `app/book/[bookId].tsx`, `app/reader/[chapterId].tsx`, `app/notes.tsx`, `app/practice/index.tsx`, `app/practice/result.tsx`, `app/fiqh/[chapter]/index.tsx`, `app/fiqh/[chapter]/exercises.tsx`, `app/fiqh/[chapter]/tables.tsx`, `app/paywall.tsx`, `app/settings/fonts.tsx`, `app/about.tsx`, `app/search.tsx`, `app/dev/states.tsx`
- Modify: `app/_layout.tsx` (Stack screens, paywall as modal, onboarding guard), `app/(tabs)/_layout.tsx` (headless tabs), `src/lib/i18n/locales/*.json` (`tabs.*` short rail labels, `welcome.*`, `common.*`, `states.*`)
- Test: `src/lib/__tests__/layout.test.ts`, `src/components/__tests__/{TabBar,Rail}.test.tsx`, `src/features/welcome/__tests__/WelcomeScreen.test.tsx`, `app/__tests__/navigation.test.tsx` (`renderRouter`)

**Interfaces — produces:**
- `layoutFor(width, height): { kind: 'phone' | 'tablet'; wide: boolean; compactHeight: boolean }` (768 / 1024 / height < 560); `useLayout()`.
- `TABS = [{ name: 'index', icon: 'home' }, { name: 'library', icon: 'books' }, { name: 'tests', icon: 'tests' }, { name: 'resources', icon: 'resources' }, { name: 'profile', icon: 'profile' }]`; labels `tabs.*` (Arabic 5th tab «الإعدادات», as AR5). Tab bar: height 84 incl. safe area, active pill 56 × 30 `bg-primary-tint`, label 11 px (12 px Arabic). Rail: width 96, logo, items 80 wide with 56 × 34 pill, Premium crown button at the bottom (hidden while `usePremium()`); compact when `compactHeight` (no logo, gap 2, no Premium button).
- Headless tabs from `expo-router/ui` (`Tabs`, `TabSlot`, `TabList`, `TabTrigger`; check the SDK 58 `.d.ts` first). Fallback if they cannot place the rail: React Navigation tabs with a custom `tabBar` and `tabBarPosition: 'left'`.
- Onboarding: `Stack.Protected guard={!onboarded}` for `welcome`, `guard={onboarded}` for the rest (check SDK 58 docs). Welcome (`Main.dc.html`): UZ / TR / AR segmented at the top end (calls `switchLanguage`, which restarts for Arabic — Welcome shows again, now in Arabic, until "Start"), mark + both wordmarks, verse «وَالرَّاسِخُونَ فِي الْعِلْمِ» in Uthman Taha, tagline, primary "Start" (`setOnboarded(true)` → Home), Irşod Madrasasi line at the bottom.

- [ ] **Step 1: Failing tests:** `layoutFor(390, 844)` phone; `(844, 390)` tablet + compactHeight; `(1194, 834)` tablet + wide; `(834, 1194)` tablet, not wide; TabBar marks the active tab selected and every tab has its label; Rail "compact below 560 px height" (no logo, no Premium button); Welcome: tapping TR calls `switchLanguage('tr')` and keeps `onboarded` false, "Start" sets it true; navigation (`renderRouter` with the real route files): not onboarded → `/welcome`; onboarded → `/`; `/paywall?item=book:jawhara` opens as a modal route. `expectEveryPressableLabelled` on TabBar, Rail and Welcome.
- [ ] **Step 2–4:** run → FAIL; implement (move `PlaceholderScreen` to `_unused/`; keep the Profile tab's language/theme/Sentry controls working until Task 12); run → PASS; typecheck, lint.
- [ ] **Step 5:** Metro + Android emulator (dev build from Task 14 if ready, otherwise after it): tab bar on the phone, rail in landscape, Welcome in all 3 languages. Screenshot to the ledger folder.
- [ ] **Step 6: Commit** `feat(nav): tab bar, tablet rail, Welcome screen and every route`.

### Task 6: Home (phone and tablet)

**Design:** `Home.dc.html` (02), `Tab-Home.dc.html` (T1), `AR-Home.dc.html` (AR1).

**Files:** Create `src/features/home/{HomeScreen,ContinueCard,StatsRow,WeeklyGoalCard,BooksRow,QuickActions}.tsx`, `src/features/home/home.ts`. Modify `app/(tabs)/index.tsx`, locales (`home.*`). Test `src/features/home/__tests__/{home.test.ts,HomeScreen.test.tsx}`.

**Interfaces:**
- Consumes `loadLibrary`, `useReadingRecent`, `usePremium`, `canAccess`, `paywallHref`, `Cover`.
- `continueTarget(library, recent): { bookId; chapterId; lessonLabel; progress: number } | { start: { bookId: 'quduri'; chapterId } }` — progress = (index of the last chapter + 1) / chapter count of that book; first run → start Quduri at its first chapter.
- Greeting `home.greeting` + headline `home.headline`; header: phone = mark + wordmark, Premium chip (→ `/paywall` without an item, hidden while premium), search button (→ `/search`, a `soon` screen); tablet = greeting left, search field (opens `/search`) + Premium chip right.
- Stats (streak, solved, % correct) show 0 / 0 / "—" with caption `home.statsSoon` until Phase 4; the "Topic test" card says `home.topicTestStart` ("choose topics and start") → Tests tab. Tablet adds the weekly-goal card (0 / 5, seven day dots, `soon` tag) and the quick actions (topic test → Tests; work on mistakes → `soon`; flashcards → Resources).
- Books row (phone: horizontal, 96 wide covers; tablet: grid, 6 per row when `wide`, else 4), lock badge on locked books; tap: free → `/book/<id>` (tablet: `/library?book=<id>`), locked → paywall.

- [ ] **Step 1: Failing tests:** `continueTarget` first run → start Quduri; after `open('quduri', <its 3rd chapter>)` → Quduri, progress = 3 / the book's chapter count; HomeScreen "first run" shows the start-reading card and the start-a-test card, no percentage; locked jawhara cover navigates to `/paywall?item=book:jawhara`, with Premium preview on it navigates to the book; tablet layout shows the weekly-goal card and 3 quick actions; Arabic renders without errors and labels are Arabic; every pressable labelled.
- [ ] **Step 2–4:** FAIL → implement → PASS; typecheck, lint. **Step 5: Commit** `feat(home): Home on phone and tablet with real books`.

### Task 7: Library and Book detail

**Design:** `Library.dc.html` (03), `BookDetail.dc.html` (04), `Tab-Library.dc.html` (T2).

**Files:** Create `src/features/library/{LibraryScreen,BookList,BookDetail,LessonRow}.tsx`. Modify `app/(tabs)/library.tsx`, `app/book/[bookId].tsx`, locales (`library.*`, `book.*`). Test `src/features/library/__tests__/{LibraryScreen,BookDetail}.test.tsx`.

**Interfaces:**
- Library: header "Kitoblar" + search button (`soon`); section "Free" with rows (cover 44, title, author, progress or `library.notStarted`) and section "Premium" with `library.unlocksWithPremium` and "Unlock all" (→ `/paywall`). Tablet: split view — list (width 360) + `BookDetail` of `?book=` (default the first free book); selected row outlined in `primary`.
- `BookDetail({ bookId, embedded })`: back (phone), cover 88, Free/Premium tag, title, author, counts (lessons, questions, notes 0), progress, buttons "Continue reading" (→ reader at `byBook` chapter or the first) and "Test" (Quduri only: → Tests with the book's volumes preselected via `/tests?volume=1`; other books: hidden), tabs Lessons / Notes / Bookmarks (`Segmented`). Lessons: `LessonRow` = number circle (or "—" for the introduction), title (Quduri: topic title in the UI language with the Arabic title under it; other books: Arabic title, right-aligned `ArabicText`), `book.solved` "0 / N" and the "N questions" chip (→ `/tests?topic=<topicId>`) for Quduri. Notes / Bookmarks: empty `StateView` (`book.notesEmpty`, `book.bookmarksEmpty`, Phase 3 note). `/book/<id>` on a tablet replaces itself with `/library?book=<id>`; a locked or unknown book shows `StateView kind="locked"` (button → paywall) or `error`.

- [ ] **Step 1: Failing tests:** library lists Quduri under Free and jawhara + lubab under Premium; tapping lubab → paywall; with Premium preview → `/book/lubab`; tablet shows list + detail of `?book=quduri` side by side; BookDetail for quduri shows one row per kitab of the fixture with the first row's topic title, its question chip routes to `/tests?topic=…`; the Notes tab shows the empty state; unknown book ID → error state; locked book opened directly → locked state; labels present.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5: Commit** `feat(library): Library and Book detail, split view on tablets`.

### Task 8: Reader shell, display settings and Notes

**Design:** `Reader.dc.html` (05), `ReaderSettings.dc.html` (06), `Notes.dc.html` (07), `Tab-Reader.dc.html` (T3), `AR-Reader.dc.html` (AR3).

**Files:** Create `src/features/reader/{ReaderScreen,ReaderHeader,ReaderBottomBar,ParagraphView,DisplaySheet,ReaderSidePanel,ContentsList}.tsx`, `src/features/reader/paragraphs.ts`, `src/features/notes/NotesScreen.tsx`. Modify `app/reader/[chapterId].tsx`, `app/notes.tsx`, locales (`reader.*`, `notes.*`). Test `src/features/reader/__tests__/{paragraphs.test.ts,ReaderScreen.test.tsx,DisplaySheet.test.tsx}`, `src/features/notes/__tests__/NotesScreen.test.tsx`.

**Interfaces:**
- `toDisplayBlocks(chapter: ChapterContent): { id; kind: 'h1' | 'h2' | 'h3' | 'p'; text: string }[]` — plain text via `htmlToPlainText`, footnote marks removed, empty blocks dropped; footnotes (`notesHtml`) become one trailing `notes` block. (Phase 3 replaces this native view with the WebView reader that keeps bold, Quran font, highlights and selection.)
- Reader: `?paragraph=<id>` scrolls to that block (FlatList `scrollToIndex`, retry after `onScrollToIndexFailed`). Header: back, kitab number + title, "Aa" (opens `DisplaySheet`), bookmark (`soon`), notes (→ `/notes?book=`), contents (phone: `Sheet` with `ContentsList`; tablet: side panel tab). Body: `ArabicText` per block with `readingFor(bookId)` (font, size, spacing, harakat) on the reader theme's background. Bottom bar: previous / next chapter, `ProgressBar` of scroll position, `reader.page` "page X / Y" (screens of the current chapter, §8 Q8), "Test on this lesson" (Quduri: → `/tests?topic=`). Opening a chapter calls `useReadingRecent.open`. Locked book → locked state; unknown chapter → error state.
- `DisplaySheet`: theme Light / Sepia / Dark, Arabic font (4, "for this book"), Latin font (2), spacing (3), size (6 steps, with 17 / 20 style label "17 · arabcha 22" from `READER_SIZES`), harakat switch, link "Default fonts in Settings" (→ `/settings/fonts`). Writes `setBookReading(bookId, …)`.
- Tablet: `ReaderSidePanel` (width 340) with tabs Notes / Bookmarks / Contents; Notes and Bookmarks empty states; open by default when `wide`, toggled by the header button otherwise.
- Notes screen: header with book title, filter chips All / With note / Highlights / Bookmarks with count 0, colour filter dots (4 highlight colours of the light reader theme), empty `StateView` (`notes.empty`, Phase 3), search field `soon`.

- [ ] **Step 1: Failing tests:** `toDisplayBlocks` drops footnote marks and keeps headings' kinds; reader on the fixture chapter shows its first paragraph text; with `harakat: false` the text has no harakat; next/previous move between the book's chapters and record `useReadingRecent`; "unknown chapter" → error state with retry; locked jawhara chapter → locked state; DisplaySheet changes the size step and the reader re-renders with `READER_SIZES.arabic[3]`; Notes "empty" state and four filter chips with 0; tablet shows the side panel when wide; labels.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5:** emulator: a long al-Jawhara chapter scrolls smoothly; record the time to open the longest chapter in the ledger. **Step 6: Commit** `feat(reader): reader shell with display settings, Notes, tablet side panel`.

### Task 9: Test builder and fiqh chapters list

**Design:** `TestBuilder.dc.html` (08), `Tab-Tests.dc.html` (T4), `AR-TestBuilder.dc.html` (AR2), `Q-Boblar.dc.html` (Q1).

**Files:** Create `src/features/tests/{TestsScreen,BuilderPhone,BuilderTablet,VolumePicker,TopicPicker,BuilderSettings,FiqhChapterList}.tsx`, `src/features/tests/builder.ts`. Modify `app/(tabs)/tests.tsx`, locales (`tests.*`, `fiqh.chapters.*`). Test `src/features/tests/__tests__/{builder.test.ts,TestsScreen.test.tsx}`.

**Interfaces:**
- The builder's "books" step lists the **four Quduri test volumes** (my call: Quduri is the only book with questions, and access is per volume, §8 Q2): mini cover + `tests.volume` "1-jild" + topic range; volume 1 free, 2–4 locked → paywall `volume:N`.
- `type BuilderState = { volumes: number[]; topicIds: string[]; count: 10 | 20 | 30 | 'all'; onlyUnsolved: boolean }`; `initialBuilderState(params: { volume?: string; topic?: string }, topics)`; `toggleVolume`, `toggleTopic`, `selectAllTopics(volume)`, `clearTopics(volume)`; `availableQuestions(state, topics): number` (only-unsolved changes nothing until Phase 4: nothing is solved yet); `startCount(state, topics): number` (= min(count, available), all → available); `canStart(state)` (at least one topic).
- Screen: segmented Books / Fiqh chapters (`?tab=fiqh`). Step 1 volumes, step 2 topics grouped by volume with "0 / N solved" bars, "select all", "only unsolved" switch; count 10 / 20 / 30 / All; mode: Practice selected, Exam with `soon` tag; tablet adds the time-limit row (`soon`). Start button `tests.start` "Start · {{count}} questions" or disabled `tests.chooseTopic`. Start → `usePractice.startQuduri(...)` (Task 10) → `/practice`.
- Tablet: `wide` → three columns (volumes 280 / topics flex / settings 320); otherwise two (volumes + topics stacked / settings).
- `FiqhChapterList` (Q1): three cards (Zakat, Fasting, Najasat in the design's order) with Arabic title, `fiqh.chapters.<c>.meta` (topic count from `testCategories`), tier tag, actions Test / Exercises / Tables; locked → paywall `fiqh:<c>`.

- [ ] **Step 1: Failing tests:** builder: `?topic=<id>` preselects its volume and topic; `startCount` with 20 of 12 available → 12; 'all' → available; no topic → `canStart` false; screen: volume 2 tap → paywall `volume:2`; Start disabled with "Choose a topic", enabled after a topic and shows "· 10"; Fiqh tab lists 3 chapters, Najasat locked → paywall; tablet wide shows three columns; Arabic labels; every pressable labelled.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5: Commit** `feat(tests): test builder for the Quduri volumes and the fiqh chapters list`.

### Task 10: Practice test — questions and result (brought forward from Phase 4)

**Design:** `Question.dc.html` (09), `Result.dc.html` (10), `AR-Question.dc.html` (AR4), `Q-Savol.dc.html` (Q3), `Q-Natija.dc.html` (Q4).

**Files:** Create `src/features/practice/{practice.ts,fiqhSession.ts,PracticeScreen,OptionButton,ExplanationCard,RichTextView,ResultScreen,ScoreRing}.tsx` (`.ts` for the two logic files), `src/stores/practice.ts`. Modify `src/features/fiqh/questions.ts` (add `testCategories`), `app/practice/index.tsx`, `app/practice/result.tsx`, locales (`practice.*`, `result.*`). Test `src/features/practice/__tests__/{practice.test.ts,fiqhSession.test.ts,PracticeScreen.test.tsx,ResultScreen.test.tsx}`, extend `src/features/fiqh/__tests__/questions.test.ts`.

**Interfaces:**
- `type PracticeQuestion = { id; source: 'quduri' | 'fiqh'; topic: { id; label: string; icon: string | null }; text: RichText; options: RichText[]; answer: number; explanation: RichText | null; passage: { text: string; link: PassageLink | null } | null; commentary: same | null }`.
- `quduriPracticeQuestions(pool: Question[], topics: Topic[], lang, count: number, rng): PracticeQuestion[]` — random sample without repeats; options shuffled with `rng` unless `shuffle: false`; `answer` follows the shuffle; text wrapped as one `RichText` part.
- `testCategories(chapter, lang): QuestionCategory[]` — the engine's `CAT_IC` keys in order (Zakat includes `kimler`, which has only fixed questions), names from `UI[lang].cats`.
- `fiqhPracticeQuestions(chapter, categoryKeys, lang, count, rng)` — the client's `buildQs` (`Zekat_Quiz_Uygulamasi.html`): categories in turn; a category without a question maker, or with fixed questions left and `rng() < 0.25`, takes the next fixed question (`engine.concepts()`, through `runEngine`); otherwise a generated one; no question text twice; right option (index 0) shuffled into place.
- `scorePractice(questions, answers: (number | null)[])` → `{ correct; wrong; skipped; total; percent (rounded); byTopic: { id; label; icon; correct; total; percent; weak: percent < 70 }[] }` (§9.9).
- `usePractice` (memory only): `{ session: { kind: 'quduri' | 'fiqh'; chapter?; title; questions; answers; index; startedAt; finishedAt } | null; startQuduri(questions, meta); startFiqh(chapter, keys, count); choose(i); skip(); next(); reviewMistakes() }`.
- Practice screen: progress "7 / 20" + bar, close (confirm sheet "end the test?"), topic chip, question (UI language; fiqh `RichTextView` with bold / Arabic / figure parts), options A–D (B–D letters `أ ب ج د` in Arabic), after choosing: correct / wrong / missed colours (Tokens states), explanation card with "Correct answer: …", the Quduri passage and the al-Jawhara commentary in `ArabicText` (naskh), "Read in book" (→ `/reader/<chapterId>?paragraph=<first id>`) or the **yellow "!"** with `practice.notInBook` when the link is null (owner's decision, 26 Nov); buttons Skip / Next (Finish on the last).
- Result screen: `ScoreRing` (SVG, percent), message by band (≥ 80 `result.great`, ≥ 50 `result.good`, else `result.keepGoing`), "16 of 20 correct", correct / wrong / skipped bar, time taken, per-topic rows with "Review" when weak (Quduri → reader at the topic's first chapter; fiqh → `/fiqh/<c>/tables`), buttons "Review wrong & skipped (N)" (`reviewMistakes`, hidden when 0), New test (→ Tests), Home. "+10 % vs previous" and history are Phase 4 (not shown).

- [ ] **Step 1: Failing tests:** same seed → same questions; no repeats; "keeps order when shuffle is false" (fixture question with `shuffle: false`); `answer` points at the right text after shuffling; count larger than the pool → the whole pool; `testCategories('zakat','uz')` has 7 entries ending with `kimler` and Uzbek names in the new letters; `fiqhPracticeQuestions` 20 for Zakat with all 7 keys → 20 distinct texts, some fixed `kimler` ones, every answer index valid; score: 3 right / 1 wrong / 1 skipped → 60 %, the weak topic flagged; screen: choosing a wrong option marks it wrong and the right one correct, shows the passage, "Read in book" routes to the reader; a question without a link shows the yellow "!" label; Skip counts as skipped; the last Next opens the result; result shows the per-topic weak row with "Review" and the mistakes button with the right count.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5: Commit** `feat(practice): answer real questions and see the result (practice mode, not saved)`.

### Task 11: Fiqh chapter screens and Resources

**Design:** `QHead.dc.html`, `QExHead.dc.html`, `Q-Test.dc.html` (Q2), `Q-Mashqlar.dc.html` (Q5), `Q-Jadval.dc.html` (Q6), `Resources.dc.html` (12).

**Files:** Create `src/features/fiqh/{ChapterHeader,ChapterTestScreen,ExercisesScreen,TablesScreen,FiqhTableView}.tsx`, `src/features/fiqh/emoji.ts`, `src/features/resources/{ResourcesScreen,cardOfTheDay}.ts(x)`. Modify `app/fiqh/[chapter]/*.tsx`, `app/(tabs)/resources.tsx`, locales (`fiqh.*`, `resources.*`). Test `src/features/fiqh/__tests__/{emoji.test.ts,ChapterTestScreen.test.tsx,TablesScreen.test.tsx}`, `src/features/resources/__tests__/{cardOfTheDay.test.ts,ResourcesScreen.test.tsx}`.

**Interfaces:**
- `ChapterHeader({ chapter, active: 'test' | 'exercises' | 'tables' })` — back, chapter title + Arabic title, three tabs as in `QHead`.
- Chapter test (Q2): topic tiles from `testCategories` (emoji + name, selected = `primary` outline + check), "select all" / "clear", note `fiqh.newNumbers`, count 10 / 20 / 30 / 50, "last result" card `soon` (Phase 4), Start → `usePractice.startFiqh` → `/practice`. Locked chapter → locked state.
- Exercises (Q5): the six cards (calculation workshop, matching, sorting, true / false 60 s, flashcards, class competition) with their icons and descriptions; each opens a `StateView kind="soon"` sheet naming Phase 4.
- Tables (Q6): category chips (one per table title), `FiqhTableView` (header row on `surface2`, rows with `border-line`, horizontal scroll when wider than the screen, cell text in the UI language, Arabic cells right-aligned), notes under each table, intro paragraphs.
- `safeEmoji(emoji, androidApi: number | null): string` — replaces emoji newer than the device can draw (Android only) with an older look-alike: table `EMOJI_FALLBACKS` built from the content's 82 emoji (`content:check` list) with their Unicode version → minimum Android API (13 → 30, 14 → 33, 15 → 34), e.g. 🫏 → 🐴, 🪙 → 💰 (§9.14; my call: older emoji instead of drawn icons, listed for the owner).
- Resources (12): header + intro, "card of the day" (`cardOfTheDay(decks, date)` — a stable pick from the free decks' flashcards by day number since 2026-01-01; front, back, chapter), flashcards card (deck counts, button `soon` Phase 5), sections: Flashcards (3 decks, tier tags), Tables (3 chapters → `/fiqh/<c>/tables`, locked → paywall). Dictionary and Summaries stay hidden (§8 Q4).

- [ ] **Step 1: Failing tests:** `safeEmoji('🫏', 30)` → `'🐴'`, `('🫏', 34)` → `'🫏'`, `('🐪', 21)` unchanged, `null` (iOS) unchanged; every emoji in `content/` either renders on API 24 or has a fallback (reads the real content files); `cardOfTheDay` is the same all day, changes the next day, never picks a locked deck; Q2: "select all" selects 7 Zakat tiles, Start disabled when none, Start routes to `/practice`; Tables shows the Zakat camel table's first header cell in Uzbek and Arabic; Najasat tables locked → locked state; Resources lists 3 decks and 3 tables and opens Zakat tables; labels.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5: Commit** `feat(fiqh): chapter test settings, exercises menu, tables; Resources tab`.

### Task 12: Profile, settings, Fonts, About and Paywall

**Design:** `Profile.dc.html` (13), `AR-Settings.dc.html` (AR5), `Fonts.dc.html` (14), `About.dc.html` / `About-TR.dc.html` / `AR-About.dc.html` (15), `Paywall.dc.html` (11).

**Files:** Create `src/features/profile/{ProfileScreen,LanguageSheet,ThemeSheet}.tsx`, `src/features/settings/FontsScreen.tsx`, `src/features/about/{AboutScreen,htmlBlocks.ts}`, `src/features/premium/PaywallScreen.tsx`, `src/features/dev/StatesPreviewScreen.tsx`. Modify `app/(tabs)/profile.tsx`, `app/settings/fonts.tsx`, `app/about.tsx`, `app/paywall.tsx`, `app/dev/states.tsx`, locales (`profile.*`, `fonts.*`, `about.*`, `paywall.*`, `dev.*`). Test `src/features/profile/__tests__/ProfileScreen.test.tsx`, `src/features/settings/__tests__/FontsScreen.test.tsx`, `src/features/about/__tests__/{htmlBlocks.test.ts,AboutScreen.test.tsx}`, `src/features/premium/__tests__/PaywallScreen.test.tsx`.

**Interfaces:**
- Profile: weekly goal card (0 / 5, 7 dots, `soon`), stats row 0 / — / 0, Premium banner (→ `/paywall`, hidden while premium). App: Language (current name → `LanguageSheet`, uses `switchLanguage`), Fonts (→ `/settings/fonts`, shows the default Arabic font name), Intro sound (hidden until the client sends the sound, §8 Q12), Daily reminder (`soon`), App theme (→ `ThemeSheet`, System / Light / Dark). Data: Backup (`soon`), Restore purchases (`soon`). About: Who we are (→ `/about`), Email and Instagram (open `mailto:` / the Instagram profile with `expo-linking`; addresses from the About page content), version (`Constants.expoConfig.version`). Non-production builds only: "Premium preview" switch, "States preview" (→ `/dev/states`), Sentry test button (kept from Phase 0).
- Fonts (14): preview card (Arabic sample with harakat, Latin sample), Arabic font list (4, each in its own font, Uthman Taha "default" tag), Latin font (2), default size (6 steps), note "each book can change these in the reader". Writes `setReadingDefault`.
- `htmlToBlocks(html): { kind: 'h1' | 'h2' | 'h3' | 'p' | 'li'; text: string; arabic: boolean }[]` for the About pages (`getAboutHtml(lang)`); Arabic paragraphs (the opening praise, Bismillah) detected by script. About screen: the design's chrome (Bismillah in Uthman Taha, both logos: Rosihun mark + wordmark and the Irşod Madrasasi mark, title) + the blocks + contact card (email, Instagram, "Report an error" → mail) + closing verse.
- Paywall (11, one plan per §8 Q1): close, "Restore" (`soon`), what brought the user here (`paywall.item.<kind>` with the item's title from `parseAccessItem`), title, 4 perks, **one** lifetime plan card with price "—" and `paywall.priceLater`, Buy button disabled with `paywall.notYet` ("purchases are switched on in a later version"), store note, Terms / Privacy (`soon` until the website exists, Q15).
- States preview (dev only): every `StateView` kind, the content error screen, a locked row and a `soon` row, in the current language and theme — for the owner's screenshots.

- [ ] **Step 1: Failing tests:** Profile: tapping Language opens the sheet and choosing TR calls `switchLanguage('tr')`; theme sheet sets `dark`; production build hides the dev rows; Fonts: choosing Amiri sets `reading.arabicFont = 'amiri'`, the size step updates the preview; `htmlToBlocks` of the fixture About page keeps heading levels and marks the Bismillah line Arabic; About shows its first heading in each language; Paywall for `item=book:jawhara` names al-Jawhara, has exactly one plan, the Buy button is disabled with the not-yet note, no or unknown item → generic headline; labels.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5: Commit** `feat(profile): Profile, settings, Fonts, About and the paywall`.

### Task 13: Search placeholder, polish pass against the design

**Files:** Modify `app/search.tsx` (a real header with the search field that says `soon`), screens as found. Create `docs/plans/phase-2-screens-check.md` (a checklist: each of the 48 artboards → route, phone / tablet / AR status, and what differs from the design on purpose).

- [ ] **Step 1:** For every artboard in `canvas.json`, open the design in the browser pane and the same screen on the emulator (phone, then tablet AVD), light and dark, UZ / TR / AR; fix spacing, sizes, colours and wording until they match. Record each artboard's status and every intentional difference (book names instead of the placeholder books, one plan in the paywall, `soon` items) in the checklist.
- [ ] **Step 2:** run the full suite; typecheck, lint. **Step 3: Commit** `fix(ui): match the design; screen checklist`.

### Task 14: Development build, Maestro smoke test, screenshots, docs, phase end

**Files:** Create `e2e/smoke.yaml`, `e2e/README.md`. Modify `package.json` (`e2e` script), `AGENTS.md`, `docs/PLAN.md`, `docs/PROGRESS.md`, `.github/workflows/ci.yml` only if new checks are added.

- [ ] **Step 1:** EAS development build for Android (react-native-svg is native): `npx eas-cli@latest build --profile development --platform android --non-interactive` (queued right after Task 1 so it is ready for the emulator checks; this step records the link). Install on the emulator.
- [ ] **Step 2:** Tablet emulator: create `Tablet_API_37` (Pixel Tablet, the installed android-37 image) with `avdmanager`, using Android Studio's bundled Java (`JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"`).
- [ ] **Step 3:** Install Maestro (owner's OK) with the same Java; `e2e/smoke.yaml`: open the dev client on `localhost:8081`, finish Welcome, visit every tab by its label (Home, Books, Tests, Resources, Profile), open a book, a chapter, the Fiqh chapters list; assert one real text per screen (e.g. «مختصر القدوري»). `npm run e2e` → passes on the phone emulator.
- [ ] **Step 4: Screenshots for the owner** (phone + tablet emulators, `adb exec-out screencap`): every undrawn state from the States preview (light / dark, UZ / AR), tablet portrait and phone landscape of Home, Library, Reader and Tests. Publish them as one private review page (Artifact) and link it in `docs/PROGRESS.md`.
- [ ] **Step 5:** docs: `AGENTS.md` (architecture: `src/features/*`, `src/components/*`, layout rule, `soon` convention, test helpers, gotchas found), `docs/PLAN.md` (Phase 2 status, the brought-forward practice test, Phase 4 list adjusted), `docs/PROGRESS.md` (what exists, checks, device check).
- [ ] **Step 6:** full checks: `npm run typecheck && npm run lint && npm test && npm run content:check && npm run doctor`, plus `npx expo export --platform ios` and `--platform android`.
- [ ] **Step 7:** summary for the owner: **what the build shows and what it doesn't** (said first), how to test on the Android phone (new development build link, `npm start` on the Mac, same Wi-Fi, skip "Sign in" in the launcher), what to try in each language, the screenshot page, my calls to confirm. iPhone: not testable yet (no iPhone); CI builds the iOS bundle. **Stop for review.**
