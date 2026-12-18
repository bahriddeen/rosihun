# Rosihun — guide for AI coding agents

Read this before changing anything. It is the shared guide for every AI session on this repo (Claude Code reads it through `CLAUDE.md`).

## What this is

- **Rosihun** is an offline-first Expo app (iOS + Android, phones + tablets, portrait + landscape) for studying *Mukhtasar al-Quduri*: a reader with highlights and notes, topic tests, fiqh-chapter exercises, and a one-time Premium unlock. No backend, no login; all content ships inside the app.
- The **owner does not write code**. Agents write all of it. Prefer simple, conventional, well-documented solutions over clever ones, and explain things in plain language.
- **Source of truth for what to build:** `docs/PLAN.md` (findings, §8 decisions, §10 phases). The current phase's task plan is in `docs/plans/`. Progress notes are in `docs/PROGRESS.md`.
- **Design:** `design/Rosihun App Design Resources as .html — Mobile & Tablet-project /`. The HTML export (48 screens) is the source of truth. `design/_unused/` holds the PNG/PDF renders and is not in git.
- **Source content:** `resources/` is the client's material. **Read-only: never edit, rename or delete anything inside it.** Don't confuse it with the app's "Resources" tab.

## The owner's rules

1. Install Expo-compatible packages with `npx expo install`. **Before adding any library**, tell the owner why and confirm it supports the New Architecture and Expo SDK 58. Run `npx expo-doctor` after every dependency change.
2. **Never delete files without asking.** Move unused things to an `_unused/` folder instead.
3. One feature at a time; small commits with clear messages; progress notes in `docs/`.
4. Every screen handles **loading, empty, error, offline and locked** states.
5. **No `any`, no empty `catch` blocks.** Report errors with `reportError(error, context)`, which sends them to Sentry.
6. **No hard-coded UI text.** All strings go through i18next, in Uzbek, Turkish and Arabic.
7. At the end of each phase: run typecheck, lint and tests; give the owner a short summary and steps to test on their iPhone and Android phone; then **stop and wait for review**.
8. Keep `AGENTS.md`, `CLAUDE.md` and `docs/PLAN.md` up to date as things change.
9. No secrets in code. RevenueCat public SDK keys and the Sentry DSN are fine; tokens go in EAS secrets.

## Expo SDK 58 — don't trust memory

Expo changes APIs every SDK. Before touching an Expo, EAS or React Native API, read the versioned docs at <https://docs.expo.dev/versions/v58.0.0/> (append `.md` to any docs URL for markdown) and the corrections in <https://docs.expo.dev/llms.txt>. For library APIs, read the `.d.ts` files in `node_modules`. Stack: Expo 58.0.x, React Native 0.88.1, React 19.3.0, TypeScript 6, New Architecture always on.

## Commands

| Command | What it does |
|---|---|
| `npm start` | Dev server for the development build (dev client, not Expo Go) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint (eslint-config-expo + Prettier) over the whole repo |
| `npm test` | Jest (jest-expo) |
| `npm run format` / `format:check` | Prettier |
| `npm run doctor` | `npx expo-doctor` |
| `npm run e2e` | Maestro smoke test on a running emulator (setup in `e2e/README.md`) |
| `npm run e2e:reader` | Maestro reader flow: highlight → note → book page → back to the text |
| `npm run e2e:test` | Maestro test flow: 10-question practice test → result → Home's streak |
| `npm run e2e:resources` | Maestro flashcards flow: today's review → "Bilaman" → one card fewer |
| `npm run e2e:settings` | Maestro settings flow: daily reminder at 20:00 (allows notifications) → the statistics switch off and on |
| `npm run e2e:paywall` | Maestro paywall flow: a locked book in the Library → the paywall names it → Close |
| `npm run e2e:restore` | Maestro restore flow: Profile → "Xaridni tiklaş" → the store's answer → Close |
| `npm run i18n:sheet` | Writes `docs/translations/proofreading.md`: every app text in uz / tr / ar side by side, for the client |
| `npm run content:build` | Rebuilds `content/` from `resources/` (Stage 1), then `content/content.db` (Stage 2) and the proofreading pages in `content/_review/` (~15 s) |
| `npm run content:db` | Rebuilds only `content/content.db` (and `content.db.version.json`) from `content/` (needed once after cloning, before `npm start`) |
| `npm run content:check` | Proves `content/` is complete and consistent (schemas, IDs, lock, links, Uzbek letters, fonts…); CI runs it |
| `npm run reader:build` | Bundles the reader page (`reader-web/`) into `src/features/reader/web/readerPage.generated.ts` (run after changing `reader-web/` or `fontFaces.ts`; CI fails if it differs) |
| `npx eas-cli@latest build --profile development --platform android` | Cloud dev build (profiles: `development`, `development-simulator`, `preview`, `production`) |

`APP_VARIANT` (`development` / `preview` / `production`) selects the app variant. EAS sets it per profile in `eas.json`; it defaults to `development` locally.

## Architecture

```
app/                      routes only (Expo Router, typed routes): each file renders a screen from src/features
  _layout.tsx             startup: Sentry → splash → bootstrap() → fonts + (user.db, then content.db) → theme + AppStack
  (tabs)/                 index (home), library, tests, resources, profile
  book/ reader/ fiqh/ (chapter, exercises, exercise/[kind], tables) practice/ (index, result,
                          answers) flashcards history about notes paywall search settings/fonts welcome dev/states
src/navigation/           AppStack (stack + onboarding guard, STACK_SCREENS, inside the left / right safe area),
                          tabs.ts (the five tabs)
src/components/           the kit: AppText, ArabicText, Button, Card, Chip (+ SoonTag, PremiumTag), Cover, Icon
                          (+ icons.ts), IconButton, ListRow, Logo, MadrasaMark, PillTabs, Pressable (Tap),
                          ProgressBar/Ring, Rail, TabBar, Screen, ScreenHeader, SectionHeader, Segmented, Sheet,
                          ChoiceSheet, RadioDot, StateView (loading/empty/error/offline/locked/soon), Toggle
src/features/             one folder per area, screens + their logic + __tests__:
                          home, library (book page), reader (WebView reader: header, panel, contents, selection
                          toolbar, display sheet; web/ = the page's host), notes (list, editor), tests (builder:
                          only unsolved, exam mode, time limit; fiqh chapter list with best scores), practice
                          (practice and exam screens, result, answers review, mistakes, saving attempts), fiqh
                          (chapter pages, tables, the client's engines via questions.ts; exercises/ = workshop,
                          rulings, matching, sorting, true/false, flashcards, class competition), stats (history,
                          useUserStats), report (Report a problem by e-mail), flashcards (today's review: schedule.ts
                          = Again / Know days, todayPlan; useFlashcardPlan, useToday, the study screen),
                          resources (flashcards card, decks, tables, card of the day), profile (+ LanguageSheet: asks before the restart), settings (fonts),
                          intro (introSound.ts: the client's recording once at start, expo-audio),
                          reminder (daily reminder: reminder.ts schedules through expo-notifications, useReminderSync,
                          ReminderSheet), backup (BackupSheet: save / restore a file, Merge or Replace; backupFile.ts =
                          share and pick), about, premium (access rules: `canAccess` is the only check; purchases.ts = RevenueCat: keys per build,
                          start-up, loadOffer / buyPremium / restorePremium with an outcome per case; usePremium;
                          paywall; RestoreSheet), search
                          (books, lessons, terms), welcome, dev (states preview, development builds only)
src/lib/                  bootstrap, direction (RTL), bidi (isolate, direction marks), layout (breakpoints),
                          i18n/, reportError, sentry, storage/mmkv, analytics/ (PostHog: events.ts = every event
                          name and its fields, track(), useScreenTracking; off in development and without a key)
src/stores/               Zustand stores persisted in MMKV: settings, devPremium, premium (the store's last answer,
                          kept offline); practice (session)
src/theme/                colors.json (design tokens), tokens.ts, fonts.ts, reader.ts, useColors, SchemeScope
src/test-utils/           renderWithProviders, renderRoutes (Expo Router), fixtureContentDb, memoryUserDb, purchases
                          (a RevenueCat stand-in: fakeStore, customerInfo, storeError, offerings), WebView
                          helpers (sendFromPage, injectedMessages), expectEveryPressableLabelled
src/types/                ambient declarations
src/db/                   user.db (expo-sqlite, plain SQL, no ORM): migrations, highlights, bookmarks, reading
                          progress, flashcards (review schedule per card), attempts (tests, per-question stats, exercise results; mistake reviews are
                          marked and left out of best / last / vs previous), stats (solved, %, streak, weekly
                          goal from activity_days), backup.ts (the versioned backup file: export, Zod check,
                          Replace / Merge in one transaction), UserDbProvider, useUserQuery (re-reads after
                          notifyUserDataChanged)
src/content/              schema/ (Zod, shared with the build), text/ (Arabic normalization, Uzbek letters, HTML,
                          match.ts = search/highlight matching with a map back to the original text),
                          queries.ts (typed reads of content.db), ContentProvider, useContentQuery, QueryView
reader-web/               the reader page shown in the WebView (TypeScript + CSS, no framework): drawing,
                          positions, selection, highlights, find marks; bundled by reader:build into
                          src/features/reader/web/readerPage.generated.ts; tests run in Jest's jsdom project
scripts/content/          the content build (build.ts), db/ (content.db), check/ (content:check), review/
scripts/i18n/             the proofreading sheet (i18n:sheet) → docs/translations/proofreading.md
eslint/                   the project's own lint rule: no-hardcoded-ui-text (tested in src/__tests__)
content/                  GENERATED by content:build and committed (never edit by hand); content.db and
                          _review/ are git-ignored; fiqh/<chapter>/engine.js = the client's quiz engines, unchanged
e2e/                      Maestro flows: smoke, reader, test, resources, settings, paywall, restore (see e2e/README.md)
docs/play/                Google Play closed-test kit: listing, privacy policy, Data safety, content rating, guide
__mocks__/                Jest stand-ins for native-only packages (Nitro, Sentry, expo-audio) and binary assets
app.config.ts             variants (IDs, names, schemes) and plugins; tested in src/__tests__
eas.json                  build profiles, update channels, EAS environments
```

User data is plain SQL on expo-sqlite; Drizzle was not added (owner's decision, 6 Dec 2026).

## Conventions

- **Text:** always `<AppText weight="regular|medium|semibold|bold">`, never React Native's `<Text>`. Don't use `font-bold` / `font-semibold` classes: each weight is a separate font family (Inter for UZ/TR, IBM Plex Sans Arabic for AR), so the weight must come from `weight`.
- **Colours:**
  - Use the token classes: `bg-bg`, `bg-surface`, `bg-surface2`, `text-ink`, `text-ink2`, `border-line`, `border-line-strong`, `bg-primary`, `text-on-primary`, `bg-primary-tint`, `text-accent`, `text-accent-ink`, `bg-correct-bg`, `text-correct-ink`, `border-correct-line` (and the same for wrong / missed / neutral), `focus`.
  - Colours are defined only in `src/theme/colors.json`. Never hard-code hex values in components; for raw values use `colorsFor(scheme)` from `tokens.ts`.
- **Light / dark:**
  - `useResolvedColorScheme()` returns the active scheme: the app-theme setting, or the device's when it is "System".
  - The root layout applies it with NativeWind `vars()`; components just use the token classes.
- **Right-to-left:**
  - Use start/end (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`), never left/right.
  - Wrap mixed-direction snippets as the design does (Latin inside Arabic and the reverse).
  - Switching to or from Arabic restarts the app once (`src/lib/direction.ts`); `switchLanguage()` handles it.
- **Settings and small state:** Zustand stores persisted through `zustandStorage` (MMKV). Always sanitize persisted data, because it may come from another app version.
- **Translations:**
  - Keys are typed from `src/lib/i18n/locales/uz.json`. Add every key to `uz`, `tr` and `ar`; a test enforces that all three have the same keys.
  - Uzbek uses the new letters ö ğ ş ç (a test rejects oʻ gʻ sh ch).
  - The owner's client proofreads the Turkish and Arabic (`npm run i18n:sheet` makes the sheet).
  - The lint rule `rosihun/no-hardcoded-ui-text` rejects text written straight into a screen. A decorative word that is the same in every language gets an `eslint-disable-next-line` comment saying why.
- **Errors:** `reportError(error, 'context')`. Never `catch {}`.
- **Analytics:** call `track('event', fields)` from `src/lib/analytics`; add the event and its fields to `events.ts` first. `track()` never throws (a failing send is reported), so call it after the action has worked, outside its `try`. Never send text the user wrote, names, IDs of their notes, or anything that identifies them. One event per finished action (a test, a restore), never per tap.
- **Content** (`docs/PLAN.md` §5):
  - `content/` is generated: change `resources/` or `scripts/content/` and run `npm run content:build`, never edit `content/` by hand. CI rebuilds it and fails if it differs from git.
  - IDs are permanent: `content/ids.lock.json` is append-only (entries are only ever marked `removed`). An unclear match stops the build; decide it by editing the lock.
  - Uzbek content is converted to the new letters by the build (`toNewUzbek`); web addresses and handles are left alone; ʼ is never changed.
  - The fiqh question generators are the client's own quiz engines, copied unchanged (owner's decision, 26 Nov 2026). Always call them through `src/features/fiqh/questions.ts`, which sets language and seed and returns marked text for our design.
  - The app reads content only through `src/content/queries.ts` inside `ContentProvider`.
- **Layout** (`src/lib/layout.ts`, `useLayout()`):
  - `phone` under 768 pt wide: bottom tab bar. `tablet` from 768: the side rail instead.
  - `wide` from 1024 (tablet landscape): split views and side-by-side cards, as the tablet designs. A tablet in portrait (768–1023) or a phone on its side keeps the rail but uses the one-pane screens.
  - Content is capped at `MAX_CONTENT_WIDTH` (720) and centred.
- **"Soon":** a feature from a later phase is shown, not hidden, with `SoonTag` or `StateView kind="soon"` and text naming the phase ("Results are saved from Phase 4"). Its button is disabled and labelled for screen readers.
- **States:** every screen goes through `QueryView` (loading / error with Retry) and shows empty, offline and locked with `StateView`. The development-only `/dev/states` screen shows them all.
- **Screen readers:** every pressable has a label (`Tap label=…`); tests call `expectEveryPressableLabelled(screen)`.
- **Links into a tab from a pushed screen** (book page, reader, practice, fiqh pages) use `router.dismissTo(…)`: `push`, `navigate` and `<Redirect>` stack a second copy of the whole tab shell.
- **Short screens and large text:** a screen that can be taller than a phone on its side scrolls (Welcome, the rail); decorative text inside a fixed-size box (cover lettering, fiqh badges) has `maxFontSizeMultiplier={1}`; bars grow (`minHeight`, not `height`).
- **Developer tools** (Profile's developer group, the Premium preview, `/dev/states`) show only when `isProductionBuild()` is false: a development bundle, or an installed app on the development / preview update channel. It fails closed, so an update published without `APP_VARIANT` cannot unlock Premium in the store app.
- **Tests:**
  - Write the failing test first. Tests live next to the code in `__tests__/` (only test files there: Jest treats every file in `__tests__/` as a test).
  - `renderWithProviders(ui, { language, layout })` for components; `renderRoutes(routes, { db, language, layout, initialUrl })` for screens with navigation (`await fireEvent.press(…)`, then `toHavePathname`); `fixtureContentDb()` is a small content.db built from fixtures. Tests on the real `content/content.db` use `describeReal` (skipped when it is missing).
  - Native-only packages are stubbed in `__mocks__/`. Jest compiles the ESM packages listed in `jest.config.js`.
  - Jest has no layout engine and does not turn NativeWind classes into style values: check layout on the emulator, and set a colour a test must see through `style` (`useColors()`).
  - Jest runs in the `Europe/Berlin` time zone (`jest.config.js` sets `TZ`), so date code meets a summer-time change (29 Mar / 25 Oct 2026) on every machine; CI's UTC has none.

## Gotchas found so far (Phase 0)

- `npx expo install` can't edit `app.config.ts` (dynamic config): add the plugins it prints by hand.
- `npx expo install … -- --dev` put dev tools in `dependencies`. Use `npm install --save-dev pkg@version` for dev-only tools.
- `react-dom` is pinned to SDK 58's `19.3.0`. Expo Router's web tabs need it as a peer; otherwise npm resolves 19.3.1 and conflicts with `react@19.3.0`.
- Expo Router vendors React Navigation: import `ThemeProvider`, `DarkTheme`, `DefaultTheme` and `Theme` from `expo-router`. `@react-navigation/native` is not installed.
- TypeScript 6: `compilerOptions.types` must list `jest` and `node`. Side-effect CSS imports need `src/types/css.d.ts`.
- NativeWind 4.2.7's docs mention SDK 57. On SDK 58 it bundles fine on both platforms; check behaviour on device.
- `Updates.reloadAsync()` doesn't work in development builds, so `direction.ts` uses `DevSettings.reload()` there.
- Metro warns that `expo-router contains an invalid package.json configuration`. It comes from Sentry's resolver wrapper and is harmless (resolution falls back to the same files).
- Fonts: one family per weight. SDK 58's multi-weight families load only the regular face below Android 10.
- Use the per-weight font imports (e.g. `@expo-google-fonts/inter/600SemiBold`) so only the needed files are bundled.

## Gotchas found so far (Phase 1)

- `content.db` is not in git: after cloning run `npm run content:db` (or `content:build`) before `npm start`; EAS runs it in the `eas-build-post-install` hook, CI in `content:build`.
- markdown-it-attrs drops a block's `{#id}` after an odd number of `"` marks; the build uses its own 15-line rule instead (`scripts/content/db/renderMarkdown.ts`).
- Markdown `**` is not bold between a letter and a bracket («وَ**(…)**»): chapter Markdown writes bold as `<strong>`.
- SQLite `VACUUM` may renumber implicit rowids: tables that a search index points at need an explicit `INTEGER PRIMARY KEY` (`seq`).
- On Android, expo-asset first copies a bundled file into the cache (`ExponentAsset-<id>.<ext>`); `ContentProvider` deletes that copy and older content versions after opening.
- Don't give `SQLiteProvider` an `assetSource`: it writes straight to the final file name (a copy cut short stays broken) and on Android rewrites the asset copy at every start. `prepareContentDb` copies to a temporary name and renames, only when the database is missing. It uses `importDatabaseFromAssetAsync`, which expo-sqlite exports but does not document: check it after SDK upgrades.
- The phone's copy is named after `content/content.db.version.json` (a fingerprint of the database file), not the content's version, so layout or formatting changes replace it too.
- expo-sqlite reuses an open connection to the same path: close a broken database before retrying.
- expo-sqlite's `SQLiteProvider` calls `onError` while rendering, and its suspense mode caches a failed open: use the non-suspense mode, defer state changes, retry by remounting.
- The client's files have surprises: Word tables (the Turkish answer keys), a logo in "Biz kimiz", headings in square brackets (al-Jawhara), header rows missing in some languages (filled in by `scripts/content/fiqh/tableFixes.ts`, listed for the client).
- Node's built-in SQLite prints an "experimental" warning; harmless.
- The Android emulator can hang at boot on a crash-report dialog from an earlier crash: start it with `-crash-report-mode never` (add `-no-window` to run it without a window). In the dev launcher, type `localhost:8081` after `adb reverse tcp:8081 tcp:8081`.

## Gotchas found so far (Phase 2)

- `Chip` is `self-start`: inside a `flex-row` it sticks to the top of the row. Wrap a tag in a plain `<View>` there.
- Android measures text in a flex row too narrow in some cases (Arabic especially): the last word wraps onto a line that is then cut off, so it "disappears". Give the text its own `flex-1` View, or `numberOfLines={1}` for short samples.
- Android and iOS take a paragraph's direction from its first letter: an Uzbek line starting with an Arabic word reads backwards. `paragraphDirectionMark()` (`src/lib/bidi.ts`) adds the invisible mark; `RichTextView` uses it.
- Numbers and "1 / 10" inside right-to-left text get reordered: wrap them with `isolate()`.
- `ArabicText` has no default colour (the reader sets the theme's): always give it a colour, or it is black in dark mode.
- NativeWind drops a function `style` when `className` is set: `Tap` takes a plain style; pressed dimming is `active:opacity-70`.
- RNTL does not find text hidden from screen readers with `getByText` (StateView's loading text): query it by its label.
- Jest's `testPathIgnorePatterns` are regexes: anchor them (`<rootDir>/resources/`), or `/resources/` also hides `src/features/resources` tests.
- In the content, Arabic marks may be stored in another order (shadda before fatha): match Arabic text in tests loosely.
- The development build opens straight from Metro with `rosihun-dev://expo-development-client/?url=http%3A%2F%2Flocalhost%3A8081` (after `adb reverse tcp:8081 tcp:8081`). On a fresh install the launcher asks for "nearby devices" (not needed: decline) and shows the developer-menu intro once.
- Android Studio's Java is at `/Applications/Android Studio.app/Contents/jbr/Contents/Home` (for `avdmanager` and Maestro). Emulators: `Medium_Phone_API_37.0`, `Tablet_API_37` (Pixel Tablet).
- `.easignore` lists what cloud builds leave out. Root folders must be anchored (`/resources/`, `/design/`, `/docs/`): an unanchored `resources/` also dropped `src/features/resources`. Development builds load code from Metro, so only release (preview / production) builds fail. A test checks this; `npx eas-cli build:inspect --platform android --profile preview --stage archive --output <dir>` shows exactly what is uploaded.
- **Speed:** a development build is several times slower than a release build (unoptimised code, extra checks, assets fetched from Metro). Judge speed with `npx expo start --no-dev --minify` or a preview build. Long lists (a book's lessons, more than about 20 rows) use `FlatList`, never `.map()` inside a `ScrollView`: drawing all 56 lessons made the book page take 1 s on the emulator.
- Maestro text selectors are regular expressions (escape `?`), and words repeat across screens: tap tabs by their test IDs (`tab-library` …). The dev launcher drops a link sent while it is still starting. Details in `e2e/README.md`.

## Gotchas found so far (Phase 3)

- **WebView props per platform:** `dataDetectorTypes="none"` is iOS-only, and RN 0.88 aborts natively on Android when it receives it (a crash with `RawValue.h castValue`). `pagePlatformProps()` (`src/features/reader/web/platformProps.ts`) gives each platform only its own settings.
- The reader page (`reader-web/`) is bundled into `readerPage.generated.ts` by `npm run reader:build`; its tests run in a second Jest project (jsdom), because jest-expo's setup breaks under `@jest-environment jsdom`.
- **Quiet saves:** the reading position is saved about once a second without announcing a user-data change (`notifyUserDataChanged`); announcing every save made the reader re-read and re-send its bookmarks and highlights each second. Leaving a chapter, the reader or the app announces.
- Lists sent to the web page must keep their identity while equal (`useSameValue`), or every render sends them again.
- A highlight is found again in the app before the chapter goes to the page (`resolveChapterHighlights`); the page only draws. A re-render of the chapter (harakat switched) must redraw bookmarks, highlights and search marks.
- Android draws its text-selection handles under the text: a toolbar below a selection leaves 28 pt. Android 13+ shows its own "copied" preview, so the app shows no "Copied" note there.
- On the New Architecture an Android `TextInput` with its own border keeps the system underline whatever `underlineColorAndroid` says: draw the border on a wrapping `View`.
- Deep links (`rosihun-dev://reader/…`) sent to the development build drop it to its launcher: navigate inside the app on the emulator instead. `adb shell input text` cannot type ş, ö or Arabic letters. The emulator's Gboard floats, so a docked keyboard can't be checked there.
- A list inside a `Sheet` must be its only scroller: pass `scroll={false}` (the content then scrolls itself). Jest's ScrollView mock never prints "VirtualizedLists should never be nested", so test the structure (no `RCTScrollView` above the list) instead.
- RNTL 14: `fireEvent`, `act`, `rerender` and `unmount` must be awaited; there is no `UNSAFE_getByType` (use test IDs). Jest has no `onTestFinished` (use try/finally). Mock `Platform.Version` with `jest.spyOn(Platform, 'Version', 'get')` (`jest.replaceProperty` fails on getters).
- Arabic text in a terminal shows ranges and mixed lines reordered (right-to-left display): check characters by their bytes or code points before calling a regex wrong.

## Gotchas found so far (Phase 4)

- **Reanimated 4 does not load in Jest** ("loadUnpackersWithCode"). Small animations (the flashcard flip) use React Native's own `Animated`, created with `useState(() => new Animated.Value(0))` (a `useRef(...).current` trips the react-hooks/refs lint rule).
- `Segmented` draws a radiogroup View that RNTL can't find by role: query its options with `getAllByRole('radio', { name })`.
- `listFiqhItems` kinds are singular (`'flashcard'`, not `'flashcards'`). `fixtureContentDb()` has no matching, sorting or true/false items: tests for those screens pass items in directly.
- Code that uses randomness takes an `rng`; screens make one with `randomRng()` (`src/features/fiqh/rng.ts`). Tests pin `Math.random` (`jest.spyOn(Math, 'random').mockReturnValue(x)`) and rebuild the same sequence with `createRng`.
- "Solved" counts Quduri questions answered right at least once; Home's "savol yeçildi" is that count, not the number answered.
- Saving answers announces a user-data change once per finished test or exercise sitting (`useExerciseScore` saves on leaving), never per tap.
- **Development builds only:** Expo's floating dev-tools gear sits in the top-right corner, over Welcome's language buttons and the exam's Finish button. Maestro then opens the developer menu instead: switch language from Profile, tap Finish by a point, or close the menu with Back. Store builds have no gear.
- On the emulator, "Report a problem" opens Gmail's first-run tour (no account set up); that is the mail app working.
- Maestro's `takeScreenshot` saves under `~/.maestro/tests/<run>/`, not the current folder.

## Gotchas found so far (Review 1)

- **Android flattens a plain view out of its native tree** (New Architecture): a `View` with a corner radius but no background, given a background later (the selected tab's pill), loses its radius and turns square. Give such a view `collapsable={false}`.
- **expo-sqlite transactions are not exclusive:** a second `withTransactionAsync` started while the first awaits fails at BEGIN, and its ROLLBACK undoes the first. `userDb.transaction` runs them one after another (`oneAtATime`); never start a transaction inside another.
- **A search index joined to a filtered table:** SQLite may walk the filtered rows and re-run MATCH on each (minutes for «ال»). `CROSS JOIN` keeps the index first (`searchBooks`).
- React Native's `locationX` is measured from the view under the finger, a child included: a slider that reads it needs `pointerEvents="box-only"`.
- **iOS shows a React Native `Modal` upright only by default:** without `supportedOrientations`, opening it turns a sideways iPhone or iPad upright. `Sheet` passes every orientation.
- **Safe areas:** the app's stack sits in a `SafeAreaView` for the left and right sides (`AppStack`), so screens pad only top and bottom and the rail adds no side padding. Insets are physical sides (left / right, not start / end). A `Modal` sits outside that frame and pads itself (`Sheet`).
- Every Arabic translation with two numbers around a slash is wrapped in U+2068 … U+2069 (written `\u2068` in `ar.json`; a test checks), so "1 / 13" keeps its order.
- `renderRoutes` shows one screen at a time (a `Slot`): opening another screen removes the one below. To test focus (`useIsFocused`), pass a `_layout` with a `<Stack />`.
- Some fiqh topics run out of new questions (Najasat's "Other" makes 14): the chapter test and the class competition build the test on the settings screen with the seed Start uses, so the number shown is the real one.
- On the emulator a development build takes seconds to react to a tap; `adb shell input tap` taps queue and land late. Take a screenshot after each tap before the next one.

## Gotchas found so far (Phase 5)

- **"Today" changes while the app is open:** a screen that depends on the date reads it through `useToday()` (`src/features/flashcards/useToday.ts`), which turns at local midnight (a timer) and when the app comes back to the front. Dates are the phone's local `YYYY-MM-DD` (`localDay`, `addDays` counts from noon, so daylight-saving days don't skip or repeat a date).
- **Overlapping `act()` breaks the rest of the file:** `Promise.all([fireEvent.press(a), fireEvent.press(a)])` made every later test in the file time out. To test a double tap, hold the first save open (a user db whose write waits on a promise), press twice one after the other, then release.
- **Invisible characters** (direction marks, U+2066–U+2069 isolates, zero-width spaces, soft hyphens) are written as `\u` escapes in code, never raw: a test (`src/__tests__/sourceText.test.ts`) fails on a raw one.
- **Rewriting `ar.json` with a JSON tool loses the `\u2068` escapes** (they come back as invisible raw characters and the escape test fails). Add keys by editing the text.
- **`renderRoutes` turns on Jest's fake clock** (expo-router's `renderRouter` calls `jest.useFakeTimers()`): `Date.now()` stands still in screen tests, and a `jest.spyOn(Date, 'now')` made before rendering is replaced. Move time with `jest.setSystemTime(Date.now() + ms)`.
- **Buttons that stay in place when the next item appears** (Know / Again) take the second touch of a double tap as an answer to the next item: ignore answers for a moment after it appears (`ANSWER_GAP_MS` in the study screen).
- **A pressable row is read by its label, not its text:** put the row's details (counts, status) into the label too.
- **A pipe hides the exit code:** `npm run typecheck | tail` reports `tail`'s success. Check `$?` of the command itself (or redirect to a file and read it).
- After an emulator is cold-booted, Android may show "System UI isn't responding" over the dev launcher, and every Maestro flow then fails at its first step. Tap Wait (or wait a minute) before running the flows.

## Gotchas found so far (Phase 7)

- **iOS drops a `Modal` opened while another is closing:** a follow-up question (notifications blocked, "the app restarts") replaces the sheet's own content instead of opening a second sheet.
- **Android's daily reminder is an inexact alarm:** expo-notifications' DAILY trigger can fire up to about an hour late (`dumpsys alarm` shows `window=+1h`). Exact alarms need `SCHEDULE_EXACT_ALARM` (the user must allow it on Android 14+) or `USE_EXACT_ALARM` (Play allows it only for alarm and calendar apps). iOS is on time.
- **Maestro and permissions:** `launchApp` with `permissions: { all: allow, notifications: unset }` leaves the notification question for the flow to answer. With `all: deny` the dev launcher's "nearby devices" question blocks the flow.
- **The iOS simulator's share sheet and file picker take 1–3 s to appear** in a development build: take another screenshot before calling it broken.
- `xcrun simctl ui <udid> content_size …` did not change the text size of the app (nor of the home screen): check iOS large text on a real iPhone. Android: `adb shell settings put system font_scale 2.0`. In tests: `renderWithProviders(ui, { fontScale: 2 })`.
- **adb taps bypass TalkBack's gestures** (a tap activates directly), so TalkBack can't be driven from adb. Check labels with `adb shell uiautomator dump` (the `content-desc` values are what TalkBack reads), and walk through on a real phone.
- To restore a backup on an emulator, `adb push` the file to `/sdcard/Download/` first; the picker opens on "Recent" (menu → Downloads).
- **Every emulator needs the current development build** after a native library is added: an older build on the other emulator fails with "Cannot find native module 'ExpoAudio'", then "Cannot read property 'ErrorBoundary' of undefined" (a route failed to load). Check `adb shell dumpsys package app.rosihun.dev | grep lastUpdateTime`.
- **A windowed emulator on a busy Mac** can take minutes to load the bundle, and Maestro fails before the app opens: start it with `-no-window -no-snapshot-load`.
- PostHog: the key goes in `app.config.ts` → `extra.posthogKey`; without it, and in development, `track()` sends nothing. Before adding it, follow `docs/play/data-safety.md` → "Before adding the PostHog key".
- **expo-audio on iOS refuses `playsInSilentMode: false` together with `interruptionMode: 'duckOthers'`** (`ERR_INVALID_AUDIO_MODE`): a sound that obeys the silent switch can only mix with other audio there. Jest can't catch this (expo-audio is stubbed in `__mocks__/`); check sound on the simulator.
- Checking sound without speakers: on Android `adb shell dumpsys audio` lists each player with `u/pid:<app uid>/<pid> state:started`; on the iPhone simulator `xcrun simctl spawn <udid> log show --predicate 'process == "RosihunDev"'` shows the audio queue's times. `adb shell cmd audio set-ringer-mode SILENT` takes a moment to show in `settings get global mode_ringer`.

## Gotchas found so far (Phase 6)

- **RevenueCat's Test Store key crashes a release build on purpose.** `purchasesKey()` gives it only to a real development build (a Metro bundle, or an installed app on the development channel), never by `APP_VARIANT` alone: an update published without it says "development".
- **Stay on react-native-purchases 11.x.** Version 12 dropped CocoaPods, which Expo still uses for our iOS builds: Android builds, the iOS bundle and every test pass, but the iOS build fails at "Install pods" (`PurchasesHybridCommon` not found). Move to 12 only when every native library here builds with Swift Package Manager. **After adding or updating a native library, make an iOS build too**: CI only bundles the JavaScript.
- **Android's `launchMode` is `singleTop`** (`withSingleTopActivity` in `app.config.ts`), not Expo's default `singleTask`: RevenueCat warns that `singleTask` cancels a purchase when the buyer switches to a banking app to confirm it. Expo's scheme plugin looks for `singleTask`, so after an SDK upgrade check that `npx expo config --type introspect` still shows the scheme filters on `.MainActivity`.
- **Without a key the app never calls RevenueCat's native code**, so builds made before react-native-purchases still run (importing it is safe; only `configure` needs the native module).
- Jest compiles RevenueCat's ES modules: `react-native-purchases` and `@revenuecat` are in `transformIgnorePatterns` (`jest.config.js`).
- **Premium state:** only an answer from RevenueCat changes it (true or false); offline or a failed read keeps the last one. A slow start-up read is ignored once a newer answer (a purchase) has arrived.
- Zustand's `persist` saves on every `setState`: a test that "restarts" must put the saved value back before `persist.rehydrate()`.
- The `react-hooks/set-state-in-effect` lint rule rejects `useEffect(reload)` when `reload` sets state first: load in the effect, and let the Retry button set "loading".
- Maestro lives in `~/.maestro/bin`, which a non-login shell may not have on its PATH.

## Gotchas found so far (external check, Dec 2026)

- **Never rename a folder with expo-file-system:** below Android 8 its `rename` copies the folder empty (Kotlin's `copyTo`), so the reader page was blank on Android 7. Renaming a single file works everywhere. The reader writes its folder in place and `index.html` last (`preparePage.ts`).
- `android.blockedPermissions` removes the Expo template's `SYSTEM_ALERT_WINDOW` and old storage permissions; check the result with `APP_VARIANT=production npx expo config --type introspect --json`.
- `ExpoConfig.plugins` takes only names, not plugin functions: apply a local plugin by wrapping the config it returns.
- Sentry sends nothing from a development bundle unless `EXPO_PUBLIC_SENTRY_DSN` is set; Profile's "Sentry test error" works in a preview build.
- **The reader page has a Content Security Policy** (`reader-web/index.html`): inline script and styles, fonts from `file:`, nothing else (no fetch, no images). Content with images would need `img-src`. `allowFileAccessFromFileURLs` stays on Android for the `@font-face` files; check on a device after changing either (`document.fonts` through `chrome://inspect`, the dev build has WebView debugging on).
- `preparedPage()` checks the page's files at every reader opening (the system may clear the cache while the app runs); a page that fails to load shows the error state, whose Retry makes it again.
- The "ImageBackground is deprecated" warning in development comes from NativeWind 4.2.7 (`react-native-css-interop` registers the component at start). The app never uses `ImageBackground`; it goes away with NativeWind 5.
- Backup files stay in the cache until the next backup or app start (`removeOldBackups`): deleting right after the share sheet closes could break an upload (Google Drive) still reading it.
- Home's figures are keyed by `useToday()`, so they are read again when the day turns.

## Working through a phase

Phases are listed in `docs/PLAN.md` §10.
1. Write the phase's task plan in `docs/plans/`.
2. Work task by task on a phase branch (e.g. `phase-0-setup`), test-first, one or more commits per task.
3. Record progress and decisions in the git-ignored ledger at `.superpowers/sdd/<plan>/progress.md`. After a context reset, trust the ledger and `git log`.
4. Finish with the full checks, update `docs/PROGRESS.md` and `docs/PLAN.md`, then stop for the owner's review.
