# Progress notes

## Phase 0 — Setup (started 26 Nov 2026, branch `phase-0-setup`)

**✅ Approved by the owner on 26 Nov 2026.**

Task plan: `docs/plans/2026-11-26-phase-0-setup.md`.

### Done (local, no accounts needed)

| Task | What exists now |
|---|---|
| 1. Repository | Git repo; `main` holds the baseline (design, source content, plan). The 30 MB PNG/PDF renders in `design/_unused/` stay on disk but out of git |
| 2. Tooling | Expo SDK 58 (58.0.26), RN 0.88.1, React 19.3, TypeScript 6 strict (+ `noUncheckedIndexedAccess`), ESLint + Prettier (no `any`, no empty catch), Jest |
| 3. Navigation | Expo Router with typed routes; 5 placeholder tabs |
| 4. Design system | All light + dark colour tokens from the design board in `src/theme/colors.json`, as NativeWind classes; navigation themed; System / Light / Dark app theme |
| 5. Fonts | Inter (UZ/TR) and IBM Plex Sans Arabic (AR), 4 weights each; `AppText`; splash screen until fonts load; client's Uthman Taha fonts in `assets/fonts/` |
| 6. Languages | UZ / TR / AR UI strings (Uzbek in the new letters); device-language detection; settings saved in MMKV; right-to-left for Arabic with one guarded restart |
| 7. Sentry | Crash reporting wired to neco-uz / rosihun; no personal data |
| 8. EAS | Profiles `development`, `development-simulator`, `preview`, `production`; IDs `app.rosihun.dev` / `.preview` / `app.rosihun`; update channels with fingerprint runtime |
| 9. CI + docs | GitHub Actions workflow (typecheck, lint, tests, content check, expo-doctor); `AGENTS.md`, `CLAUDE.md` |

Checks:
- 68 unit tests pass (locally and in GitHub CI)
- typecheck and lint are clean
- `expo-doctor` passes 20 of 20 checks
- the JavaScript bundle builds for iOS and Android

### Font coverage (checked against all UI text, the design and the client content)

- **UI:** Inter covers all Latin characters (including ö ğ ş ç ı İ ü â î û). IBM Plex Sans Arabic covers all Arabic UI characters.
- **Arabic content:** Noto Naskh Arabic, Amiri and IBM Plex Sans Arabic cover all 64 Arabic characters used.
  - Uthman Taha lacks only ٫ and ٬ (the Arabic decimal and thousands marks, used in quiz numbers, not in verses).
- **Latin content:** Noto Serif lacks four arrows and symbols (← → ↔ ≈). These fall back to the system font automatically.

### Task 10 — accounts and first build

- ✅ **Expo:** logged in. Project `@bahriddenn/rosihun` created and linked (project ID and update URL in `app.config.ts`).
- ✅ **Android first** (owner, 26 Nov): iPhone testing and the Apple account come later. CI builds the iOS bundle on every push in the meantime.
- ✅ **Android development build** (EAS, 26 Nov): <https://expo.dev/accounts/bahriddenn/projects/rosihun/builds/4de01e86-f1dd-45f5-9d9a-701fc8273b98>. Signing key created and stored by EAS. Installed on the emulator (Android 17, arm64).
- ✅ **Android preview build** (EAS, 26 Nov): <https://expo.dev/accounts/bahriddenn/projects/rosihun/builds/e95b1a58-eb26-4d74-aba0-8fa9c680a407>. A standalone app (`app.rosihun.preview`, "Rosihun (Preview)") that installs next to the development build. Checked on the emulator with the dev server stopped: it starts, shows all tabs, and switching to Arabic and back restarts once each way through `Updates.reloadAsync()`, the path store builds use. The APK is about 100 MB because it carries every processor type; the Play Store build (AAB) will be much smaller per phone.
- ✅ **Sentry (sentry.io):** organization `neco-uz`, project `rosihun` (US region). The DSN is the default in `src/lib/sentry.ts`; `EXPO_PUBLIC_SENTRY_DSN=""` turns Sentry off. Source-map upload waits for the owner to add `SENTRY_AUTH_TOKEN` as an EAS secret.
- ✅ **GitHub** (owner's OK, 26 Nov): private repository <https://github.com/bahriddeen/rosihun>, with `main` and `phase-0-setup` pushed. The first CI run on `phase-0-setup` passed every step: typecheck, lint, tests, content check, iOS + Android bundles, expo-doctor.

Development-build note: on first launch, the development launcher (not the store app) asks for "nearby devices" access to find dev servers on the network. "Don't allow" is fine.

### Device check — Android emulator (Android 17, arm64), development build, 26 Nov 2026

| Check | Result |
|---|---|
| NativeWind on SDK 58 at runtime | ✅ Design colours render (paper background, ink, primary green) |
| Dark mode | ✅ Dark tokens everywhere, including the tab bar; the setting survives a restart |
| Fonts | ✅ Inter for Uzbek, IBM Plex Sans Arabic for Arabic |
| Switch to Arabic | ✅ Exactly one restart; tab bar and button rows mirrored (right-to-left) |
| Switch back to Uzbek | ✅ Exactly one restart; left-to-right again |
| Settings storage (MMKV) | ✅ `/data/user/0/app.rosihun.dev/files/mmkv/rosihun`: the permanent files folder, not the cache, and included in Android Auto Backup |
| Database storage (SQLite) | ✅ Phase 3 (7 Dec 2026): `user.db` is in the app's own files folder (`files/SQLite`), which Android backs up; `content.db` stays in the cache folder |
| Sentry | ✅ Test event "Rosihun: Sentry test error (Phase 0)" arrived in neco-uz / rosihun |
| iOS | ⏳ Later (Android first); CI builds the iOS bundle on every push |

Expected for now:
- Tab icons are placeholder boxes until Phase 2.
- The blue gear button is the development menu and only exists in development builds.

### Known harmless warnings

- Metro: "expo-router contains an invalid package.json configuration" comes from Sentry's resolver wrapper. Bundles build fine.
- `npm audit`: moderate advisories in Expo/React Native toolchain dependencies. They are transitive; not force-fixed, because that would break SDK version pinning.

## Phase 1 — Content pipeline (started 26 Nov 2026, branch `phase-1-content`)

**✅ Approved by the owner on 26 Nov 2026.**

Task plan: `docs/plans/2026-11-26-phase-1-content.md`. One command, `npm run content:build`, turns the client's files into checked content, the app's database and proofreading pages.

### What exists now

| Part | Result |
|---|---|
| Libraries | Build only: tsx, mammoth, exceljs, markdown-it + footnote. In the app: expo-sqlite, expo-file-system, zod. markdown-it-attrs was installed and then removed (it lost paragraph IDs) |
| Books | Quduri: 56 kitabs, 1,752 paragraphs (corrected file, 1 Dec). al-Jawhara: 65 kitabs, 10,585 paragraphs. al-Lubab: 65 kitabs + introduction, 3,413 paragraphs, all 129 footnotes. 229 reading parts of at most 60,000 characters |
| Questions | 1,171 (292 / 245 / 256 / 378), each in Uzbek, Turkish and Arabic. 56 topics (= the Quduri kitabs), 59 sections. "Read in book": 98.7% of passages linked to their Quduri paragraphs, 96.4% of commentary excerpts to al-Jawhara (after the independent review, 27 Nov) |
| Fiqh | Zakat and Najasat from the spreadsheets (questions, problems, matching, sorting, true/false, flashcards). Fasting from its quiz app. 12 reference tables. The client's question engines are copied unchanged (your decision) and proven to make the same questions as the quiz pages (17 kinds × 3 languages × 100 seeds) |
| Uzbek | All content in the new letters ö ğ ş ç (every changed word is listed for proofreading); web addresses and the tutuq belgisi ʼ are left alone |
| Permanent IDs | Every paragraph, question and exercise has an ID that survives the client's edits (`content/ids.lock.json`, append-only) |
| `content.db` | 22.3 MB (after the corrected Quduri file): books, questions, fiqh, About pages and a full-text search index; byte-identical on every build |
| In the app | Opens `content.db` from the cache folder under a versioned file name; typed, checked queries; an error screen with "Try again"; the splash screen waits for the content |
| `content:check` | Schemas, IDs, lock file, links, counts, Uzbek letters, edits after the build, and a font for every character. Runs in CI |
| Proofreading pages | `content/_review/index.html` (open with `npm run content:build`, then the file, or the "review-pages" preview) |
| CI | Rebuilds the content from the client's files and fails if it differs from what is committed; builds `content.db` before bundling |

### Decided after the first proofreading (owner, 26 Nov 2026)

- The five table header rows the build added (the Arabic sheep table's "due" column reads «الواجب إخراجه», the owner's wording) (Zakat cows AR; Zakat sheep UZ + AR; Fasting excuse holders UZ + AR) are confirmed.
- The money is named söm in Uzbek, TL in Turkish and dirham in Arabic (replacing Q11); the amounts stay as written.
- The 15 Quduri passages and 38 commentary excerpts that are not found in the book files are the teachers' own wording and are all approved: the app will show a yellow "!" instead of "Read in book" (Phase 4).
- Uzbek: *mash* (wiping) and its forms keep their spelling; the 15 words with ʼ after o or g stay as written.
- New for Phase 4: a "Report a problem" button on every question screen that opens the phone's email app with the question's details (admin address to be confirmed).
- Still open for Phase 2: 82 emoji are used in the fiqh chapters; a few recent ones (such as 🫏) show as boxes on older Android phones and get icons.

### Device check — Android emulator (Android 17), development build, 26 Nov 2026

Build: <https://expo.dev/accounts/bahriddenn/projects/rosihun/builds/b47b8c8d-714b-4323-953a-3a2c93288303> (new native modules expo-sqlite and expo-file-system).

| Check | Result |
|---|---|
| App opens with content | ✅ 3 books and 1,171 questions read from `content.db` |
| Search on the phone | ✅ «مسح» finds the same first paragraph as on the Mac |
| Generated questions under Hermes | ✅ "80.000 TL" (TR), "80 000 söm" (UZ), "٨٠٬٠٠٠ درهم" (AR), the same as in Node |
| Database location | ✅ one 23 MB copy in the cache folder (`cache/content/content-<version>.db`), no leftover temporary copy |

### Checks at the end of Phase 1

- 390 tests pass; typecheck and lint are clean; `content:check` passes; the build is byte-identical on a second run.
- `expo-doctor`: 19 of 20. Expo released SDK 58 patch updates on 26 Nov (e.g. `expo` 58.1.0); updating them needs a new build, so it waits for the owner's OK.

### Independent review and fixes (27 Nov 2026)

A separate session reviewed Phase 0 and Phase 1. With the owner's OK, these were fixed (not yet committed):

- **Commentary links:** 4 commentary excerpts are only a few common words (e.g. «وَقَدْ بَيَّنَّا ذَلِكَ») that appear in many places in al-Jawhara, so their "Read in book" link pointed at a random place. They now have no link (qd-0419, qd-0792, qd-1145, qd-1154), like the 38 approved before: 42 in all, shown with the yellow "!" in Phase 4. One more link (qd-0651) now opens at the right paragraph instead of 9 paragraphs too early. Passage links are unchanged.
- **Uzbek:** *Mushaf* (a copy of the Quran, مصحف) and its forms keep "sh", like *mash* (owner, 27 Nov). 4 questions changed: qd-0068, qd-0917, qd-1056, qd-1101.
- **Expo patch updates** (`expo` 58.1.0, expo-dev-client, expo-file-system, expo-router, expo-splash-screen, expo-updates, jest-expo): `expo-doctor` passes 20 of 20 again, so CI can go green. These include native code: the next phone test needs a new development build.
- **EAS builds use Node 24.14.1** (as on the Mac and in CI). EAS builds content.db with Node's built-in SQLite; the build images' default is Node 22. Confirmed on 29 Nov in [development build b29675ce](https://expo.dev/accounts/bahriddenn/projects/rosihun/builds/b29675ce-45a5-4bc5-a032-4ab5288280a3): Node 24.14.1 was installed and built content.db.
- Checks: 394 tests pass; typecheck, lint and `content:check` are clean; iOS and Android bundles build; `content:build` is byte-identical on a second run.

**The phone's copy of content.db (fixed 29 Nov, not yet checked on a phone or emulator):**

- The copy is now named after a fingerprint of the database file itself (`content/content.db.version.json`, written by `content:db`), so any change to the database replaces the old copy, also when the text did not change.
- It is copied under a temporary name and renamed only when complete. An existing copy is opened directly, so Android no longer rewrites 23 MB at every start. A copy that will not open is closed, and "Try again" makes a fresh one.
- 401 tests pass; typecheck, lint, `content:check` and `expo-doctor` are clean; both bundles build.
- **To check in the next development build:** first start shows the content; second start writes no new copy; one database file in `cache/content/`.

**Corrected Quduri file (1 Dec 2026):** the client's first file held its last quarter twice: the 21 kitabs from «كِتَابُ الْعَتَاقِ» to the end of al-Faraʼid (623 paragraphs) came again, word for word and without headings, so the app showed them a second time inside al-Faraʼid. The corrected file was checked before use: its 1,762 paragraphs are identical to the old file's first 1,762 (text, headings, bold, footnotes), only the repeat is gone, plus one empty line at the end. The old file is in `_unused/resources/…/KUDURİ HAREKELİ TAM METNİ (with repeated part).docx`; the three chapter files of the repeat (`k56-2…4.md`) are in `_unused/content/`. The 623 repeated paragraphs' IDs are marked removed in the lock; every other ID is unchanged. The links of 9 al-Faraʼid questions (qd-1163…1171) now name chapter `quduri-k56-1` (al-Faraʼid is one part again), with the same paragraphs. A test now fails if any Quduri paragraph appears twice.

## Phase 2 — Navigation and every screen (started 2 Dec 2026, branch `phase-2-screens`)

**✅ Approved by the owner on 6 Dec 2026**, after trying the preview build on their Android phone. Merged into `main` the same day.

Task plan: `docs/plans/2026-12-02-phase-2-screens.md`. Screen-by-screen check against the design: `docs/plans/phase-2-screens-check.md`. **Screenshots for review** (tablet both ways, phone on its side, every state in Uzbek and Arabic, light and dark): <https://claude.ai/artifact/KRaEu8rNYPu3qBHpmFs96m> (a private page: only the owner can open it until they share it).

### What exists now

| Part | Result |
|---|---|
| Navigation | Five tabs: the bottom tab bar on phones, the side rail on tablets (from 768 pt wide). Welcome with the language choice on the first start. Every route of the design opens |
| Home | Greeting, "continue" card (or "start" on the first run), stats (0 until Phase 4, with a note), topic test, the book shelf; tablet: search and the cards side by side |
| Library and book page | Free and Premium books with their covers; the book page lists the lessons (Quduri: 56 kitabs, each with its test topic and question count). Split view on wide tablets |
| Reader | The Arabic text of every chapter, page colours (light, sepia, night), Arabic fonts, six text sizes, line spacing, hide harakat, contents, previous / next chapter; tablet side panel (notes, highlights, contents). Highlights and notes come in Phase 3 |
| Tests | Builder for the four Quduri test volumes (choose topics and a count) and the three fiqh chapters |
| Practice test (brought forward from Phase 4) | Answer real questions: right / wrong at once, the Quduri passage and the al-Jawhara commentary, the yellow "!" for the teachers' own wording, a result by topic. Nothing is saved yet |
| Fiqh chapters | Zakat, Fasting, Najasat: test settings, the exercises menu (exercises open in Phase 4), reference tables |
| Resources | Flashcard decks and the card of the day (studying them comes in Phase 5) |
| Profile and settings | Language, theme, default fonts, About in three languages, contact; daily reminder, backup and restore purchases marked "Soon" |
| Premium | Free: Quduri, test volume 1, Zakat. Everything else shows the Premium tag and opens the paywall (one lifetime plan; buying comes in Phase 6). Development builds have a "Premium preview" switch on Profile |
| States | Every screen shows loading, empty, error (with Retry), offline, locked and "soon" the same way; the development-only "States preview" page shows them all |
| Kit | Shared components in `src/components/` (text, buttons, cards, chips, sheets, tabs, rail, states, icons as SVG) |
| Libraries | react-native-svg 15.16.0 (owner's OK, 2 Dec): icons, logo, score rings. Maestro (Mac only, not in the app) |
| Languages | All UI text in Uzbek, Turkish and Arabic; Arabic is right to left; mixed Uzbek / Arabic lines keep their direction |
| Smoke test | `npm run e2e` (Maestro): Welcome, every tab, a book, a chapter, the fiqh chapters. See `e2e/README.md` |

### Device check — Android emulators, development build, 2 Dec 2026

Build: <https://expo.dev/accounts/bahriddenn/projects/rosihun/builds/b31b3baf-7a48-4b38-a42a-403ee02ea346> (react-native-svg is native, so Phase 2 needed a new development build). APK: <https://expo.dev/artifacts/eas/whb0nG9IQ6XB487VdcG6-0v8Z0ktOvR3LOikdT_PH6Q.apk>. New development build after Expo's patch updates (6 Dec): <https://expo.dev/artifacts/eas/7jPJYyiH0Y02SsdCEeRdGo0xbwjD4s00tzED3LyBRd4.apk>. First preview build (release mode, what store users get), 6 Dec: <https://expo.dev/artifacts/eas/LfZ19ae6oTY28YDQI5fdL8CX5khsBpxr1KDN6L_AX_A.apk>.

| Check | Result |
|---|---|
| Phone (Medium Phone, API 37), portrait | ✅ every screen compared with the design side by side; differences fixed or listed in the checklist |
| Dark mode, Turkish, Arabic | ✅ spot-checked on the phone (tests, chapter test, book page, Profile, About) |
| Tablet (`Tablet_API_37`, Pixel Tablet, new), landscape | ✅ Home, Library split view, reader with side panel, three-column test builder, as the tablet designs |
| Tablet in Arabic, landscape | ✅ the screen mirrors: rail on the right, list and side panel swap sides |
| Tablet portrait and phone landscape (not in the design) | ✅ one-pane screens; fixed the cut-off buttons and cramped columns found (screenshots on the review page) |
| Smoke test (Maestro 2.13.0) | ✅ passes on the phone and on the tablet held upright |
| content.db copy (left from Phase 1) | ✅ first start shows the content; a restart does not rewrite the copy; one database file in `cache/content/` |

### Checks at the end of Phase 2

- 727 tests pass (104 files); typecheck, lint and Prettier are clean; `content:check` passes.
- The iOS and Android bundles build (`npx expo export`). The iPhone itself is not tested yet (no iPhone); CI builds the iOS bundle on every push.
- Maestro smoke test passes on the phone and tablet emulators (again after the review fixes).
- `expo-doctor` 20 of 20 since 6 Dec. Expo released patch updates on 2 Dec while this phase was finishing; with the owner's OK they are installed (`expo` 58.1.1, `expo-file-system` 58.0.16, `expo-router` 58.0.34) and every check above passed again. `expo-file-system` has native code, so the phone needs the new development build made the same day.

### Independent review and fixes (2 Dec 2026)

A fresh reviewer read the whole branch: no critical problems. Fixed, each with a test that failed first:

- **Second copy of the app:** the book page's Test button, a lesson's question chip and the reader's "Test on this lesson" stacked a second copy of the tabs (Back then led through both). They now return to the one tab bar.
- **Older Android phones:** the practice test now uses the same emoji look-alikes as the tables (🪙, 🤲 and the family pictures showed as empty boxes on Android 7–10).
- **Reader speed:** scrolling no longer rebuilds the whole chapter at every page change (would stutter on slow phones).
- **Premium preview switch:** shows only in development and preview builds, checked in a way that fails closed, so a wrongly published update can never unlock Premium in the store app.
- **Short screens and large text:** Welcome and the side rail scroll (Start was out of reach on a phone held sideways with large text); cover lettering and fiqh badges keep their size; the reader header can grow. Checked on the emulator at the largest system text size.
- **Double taps:** a quick second tap on Start (Quduri builder, fiqh chapter test) no longer opens a second test; an error in the fiqh question maker is reported instead of closing the app.
- **Home "Lessons" button** on an upright tablet or a phone on its side opens the book page again (it showed the book list).

### Speed check (6 Dec 2026)

The owner found taps slow on their phone (2–3 s to switch tabs or open pages, in the development build). Measured on the phone emulator, from tap to the next drawn frame, in a development bundle and in a release bundle (`expo start --no-dev --minify`, what store users get):

| | Development | Release |
|---|---|---|
| Switching tabs, later visits | 0.10–0.18 s | 0.05–0.11 s |
| Switching tabs, first visit | 0.15–2 s | 0.06–0.23 s |
| Profile rows, Premium, Tests options, Start | — | 0.06–0.21 s |
| Book page (before the fix) | — | 1.0 s first, 0.33–0.38 s after |
| Book page (after the fix) | — | 0.24 s first, 0.13–0.26 s after |

- **Most of the delay is the development build itself:** it runs unoptimised code with extra checks, and on its first launch fetches fonts from the computer. A real phone is slower than the emulator, so 2–3 s there is expected in development. Judge speed in a preview build.
- **Fixed:** the book page drew all of its lessons (56 to 101) before it could appear. It is now one scrolling list that draws only what is on screen (`BookDetail.tsx`, tests in `BookDetail.test.tsx`).
- Home's first query takes about 0.36 s while the first screen draws (the data is small: 3 books, 56 topics); acceptable for now.

## Phase 3 — Reader (started 6 Dec 2026, branch `phase-3-reader`)

**✅ Approved by the owner on 7 Dec 2026**, after the final review and the iPhone simulator check. Merged into `main` the same day. Task plan: `docs/plans/2026-12-06-phase-3-reader.md`.

### What exists now

| Part | Result |
|---|---|
| Reader | The book text in a web page inside the app (`reader-web/`): page colours (light, sepia, night), Arabic and Latin fonts per book, six sizes, line spacing, harakat on / off, footnotes, previous / next chapter on the same page, a progress slider ("5-bet / 13") |
| Selection toolbar | Long-press a word: the design's dark toolbar instead of the phone's own menu: four highlight colours, Note, Copy; drag the handles to select more |
| Highlights and notes | Four colours, readable in every page colour; a note on a highlight (a sheet on phones, a card on tablets); tap a highlight or its note mark to change or delete it. Saved on the phone; kept when the book files are rebuilt (automated test) |
| Bookmarks | The header's bookmark button, a ribbon in the margin |
| Reading position | Saved as you read; a chapter reopens where you stopped, also after the app is closed; Home's "Continue reading" and the book's progress use it |
| Notes list | All highlights, notes and bookmarks, or one book's: filters (all / with a note / highlights only / bookmarks), colours, search in your notes, "Go to text" (opens the chapter at the highlight and flashes it). The book page's Notes and Bookmarks tabs list them too |
| Contents | Chapters with read / current marks and each chapter's section headings; opens at the chapter you are reading |
| Search | Across all books or inside one: book text (with or without harakat), lessons (in the app's language) and fiqh terms (both Uzbek spellings, oʻ / ö etc.); a text result opens the reader there with the words marked; locked books and terms open Premium |
| "Read in book" | From a practice question: opens the passage and flashes it |
| User data | `user.db` on the phone (plain SQL on expo-sqlite, no Drizzle, owner's decision): reading position, bookmarks, highlights and notes; numbered migrations with an upgrade test |
| Libraries | react-native-webview 14.0.1, expo-clipboard ~58.0.4, expo-asset ~58.0.21, esbuild (Mac only, builds the reader page); owner's OK on 6 Dec |
| Maestro | `npm run e2e:reader`: open a book → highlight → note → find it on the book page → back to the text |

### Device check — Android emulators, development build, 6–7 Dec 2026

Development build (6 Dec, with the WebView: **the phone needs this one**): <https://expo.dev/artifacts/eas/wEVW6rZ6zYAQBzQ3kHJ3hf37bzr6RddXox23BELBuXI.apk>. Nothing native changed after it.

| Check | Result |
|---|---|
| Selection toolbar replaces the phone's menu | ✅ no system Copy / Share bar; our toolbar follows the selection and the handles |
| Highlights, notes, bookmarks | ✅ all four colours in light, sepia and night; note sheet; survives an app restart |
| Close and reopen the app | ✅ the chapter reopens at the same page (5 / 13) |
| Tablet upright: sepia + largest size, night + side panel | ✅ |
| Arabic interface (tablet) | ✅ book page and reader mirror; the saved page is restored |
| Contents, search ("zakot", "omil": lessons and terms with Premium tags) | ✅ |
| Maestro smoke and reader flows | ✅ both pass on the phone and on the tablet held upright |
| user.db location | ✅ `files/SQLite/user.db` (backed up) |
| Not checked on the emulator | typing Arabic in search (the emulator cannot type Arabic letters) and the note sheet above a docked keyboard (the emulator's keyboard floats): both checked on the iPhone simulator below |

### Device check — iPhone 17 simulator (iOS 26), development build, 7 Dec 2026

| Check | Result |
|---|---|
| Welcome, Home, reader with its fonts | ✅ |
| Selection toolbar replaces the iPhone's menu | ✅ a long press shows our dark toolbar and no Copy / Look Up menu |
| Highlight, note, note mark | ✅ the note sheet stays above the docked keyboard with Save visible; the note is saved (checked in `user.db`) and its mark opens it again |
| Night theme, Amiri font | ✅ |
| Search | ✅ "tahorat" finds the lesson; Arabic "مقدار" typed **without** harakat finds the text with harakat, and a result opens the reader at that page (15 / 19) with both words marked |
| Close and reopen the app | ✅ "Continue" opens the lesson at the same page (15 / 19) |
| Turn the phone sideways and back | ✅ the same paragraph stays at the top (after the review fix below); the page count follows (24 / 31 sideways) |
| Small things seen | the search field starts with a capital letter, and the note field autocorrects (iPhone defaults; Phase 3 leaves them) |

A real iPhone still needs the Apple Developer account (PLAN.md Q14a).

### Final review, 7 Dec 2026

A fresh reviewer read the whole branch. It found one critical problem and four important ones, now fixed, each with a test that failed first:

- **Critical:** a highlight ending exactly at the start of the next paragraph (or starting at the end of one) was never found "in place", so the phone saved it again and again while its chapter was open (battery, no visible sign). Fixed.
- The reading place is kept when the screen changes width: turning the phone, the tablet's side panel, the note editor.
- In the Arabic interface the selection toolbar appeared on the opposite side of the selection. Fixed.
- After a content update, finding many highlights again could freeze the screen for seconds on a slow phone; the chapter is now prepared once instead of once per highlight.
- After Android closes the reader page in the background, coming back opens it where you were, not where the chapter was first opened.

Seven small points are left for later (listed in `docs/plans/phase-3-decisions.md`).

### Speed (release mode, phone emulator, 6 Dec 2026)

| | Measured | Target |
|---|---|---|
| Book page → a 44-page al-Jawhara chapter on screen | 0.94 s | ≤ 1.0 s |
| Next chapter | 0.16–0.24 s | ≤ 0.6 s |
| Page colour, text size | 0.05–0.15 s | ≤ 0.3 s |
| Search results | under 4 s on the emulator (the development build takes ~26 s); on the computer 13 ms (Latin) and 269 ms (Arabic) | — |

Preview build (release mode, what store users get), 7 Dec: <https://expo.dev/artifacts/eas/YegebWIBzNuhpInXc-ptvxPvdF7JcV_0WIjBqVRiYbA.apk>. Checked on the tablet emulator: the reader opens, a note saves, search finds the lesson.

### Checks at the end of Phase 3

- 973 tests pass (140 files, in two Jest projects: the app and the reader page); typecheck, lint and Prettier are clean; `content:check` passes; `expo-doctor` 20 of 20.
- `npm run reader:build` gives the committed reader page byte for byte.
- The iOS and Android bundles build (`npx expo export`). Checked on the iPhone simulator (above); a real iPhone waits for the Apple account. CI builds the iOS bundle on every push.
- Maestro smoke and reader flows pass on the phone and tablet emulators.


## Phase 4 — Tests (started 7 Dec 2026, approved 8 Dec 2026, branch `phase-4-tests` merged into `main`)

**Built; waiting for the owner's review.** Task plan: `docs/plans/2026-12-07-phase-4-tests.md`.

### What exists now

| Part | Result |
|---|---|
| Saved answers | Every finished test is saved on the phone (`user.db`, migration 2): score, wrong, skipped, time, mode. Each Quduri question remembers whether it was ever answered right ("solved") and whether the last answer was right |
| Test builder | "Only unsolved", practice or exam mode, exam time limit (none, 10, 20, 30 minutes); the count on Start never promises more questions than exist |
| Exam | A clock (counted from the start time, so it keeps running while the app is in the background and finishes the exam when time is up), flags, the question map (a sheet on phones, beside the question on wide tablets), "Finish?" with the number unanswered |
| Result | Score ring, right / wrong / skipped, time, change from the previous attempt, by topic with "Review" links into the book or the tables, the wrong and skipped answers, "New test", "New questions" |
| History and stats | Profile → "Natijalar tarixi"; Home's streak, solved and % right; the weekly-goal card with lessons read |
| Work on mistakes | Home starts a test from the questions whose last answer was wrong |
| Report a problem | On every question: the phone's mail app opens with the question's details (ID, place, topic, options, right answer, the user's answer unless in an exam, app version). The admins' address is still to come; until then the "Who we are" e-mail is used |
| Fiqh chapters | Each chapter's test saves its result (last result on the chapter page, best score on the chapter list); the exercises page shows each exercise's best |
| Fiqh exercises | Calculation workshop (zakat, fasting), the Najasat rulings table (three imams), matching, sorting, true or false (60-second round), memory cards (flip, know / again, shuffle, topics), class competition (2–4 teams on one phone) |
| Maestro | `npm run e2e:test`: a 10-question test → result → Home's streak |
| Libraries | none added |

### Device check — Android emulators, development build, 7 Dec 2026

The Phase 3 development build works for Phase 4 (nothing native changed).

| Check | Result |
|---|---|
| Maestro test, smoke and reader flows | ✅ all three pass on the phone and on the tablet held upright |
| Every fiqh exercise, Uzbek, light (phone) | ✅ workshop with "Show solution", matching, sorting, true or false, memory cards (flip), competition |
| Arabic interface, dark (phone) | ✅ all exercises and the rulings table mirror; numbers like "1 / 10" stay in order |
| Exam with a 10-minute limit | ✅ the answer and the clock (9:51) are kept after leaving the app and coming back; "Finish?" counts the unanswered; the result matches the answer given |
| History, work on mistakes | ✅ the exam is listed; Home offers "1 ta xato savolni takrorlang" and opens the mistakes test |
| Report a problem | ✅ opens the mail app (on the emulator Gmail's first-run tour, as it has no account) |
| Development-only obstacle | Expo's floating dev-tools gear covers Welcome's language buttons and the exam's Finish button in development builds; store builds don't have it |

### Device check — iPhone 17 simulator (iOS 26), development build, 7 Dec 2026

| Check | Result |
|---|---|
| Home stats, Tests, fiqh chapter list | ✅ |
| Memory cards | ✅ the card turns over |
| Workshop, number answer | ✅ typing 10000 for 400 000 söm and Check gives "Töğri!" with the working |

### Final review, 8 Dec 2026

A fresh reviewer read the whole branch. No critical problems. Six points were fixed, each with a test that failed first:

- **Crash reports and the privacy text:** Sentry no longer sends a report at every launch, records no taps (an answer button's label is the answer) and attaches no user. The privacy policy and Data safety now mention the random installation ID Sentry may add.
- **Exam speed:** the exam screen no longer redraws itself every second while the clock ticks.
- **Workshop numbers:** answers typed with Arabic digits (٤٠٠), the Arabic decimal mark or commas between thousands (37,500) are accepted.
- A test ended without a single answer is no longer saved as 0%.
- A fiqh chapter test no longer changes Home's Quduri card.
- A broken topic list is reported to Sentry instead of being silently ignored.

Eight small points are left for later (listed in the owner summary; the main one to check on a real Android phone is "Report a problem").

### Checks at the end of Phase 4

- 1166 tests pass (163 files, two Jest projects); typecheck, lint and Prettier are clean; `content:check` passes; `expo-doctor` 20 of 20.
- `npm run reader:build` gives the committed reader page byte for byte; the iOS and Android bundles build (`npx expo export`).
- Maestro test, smoke and reader flows pass on the phone and tablet emulators.
- Preview build (release mode, for the owner's Android phone): <https://expo.dev/accounts/bahriddenn/projects/rosihun/builds/da042f15-e873-45c2-8fd0-fc196cc3e014>; install file: <https://expo.dev/artifacts/eas/y5PteMWidrDQYup8JyiGABwWOShz7NvaHXpjhEeWvPk.apk>.
- Production build (the `.aab` for Google Play): <https://expo.dev/accounts/bahriddenn/projects/rosihun/builds/8e6b43a9-c992-415e-be24-ec5bed2ec8cc>; file: <https://expo.dev/artifacts/eas/8w3Qe4M3gaDEb5kN6YskXQf20wsnofybHYarDY4VxS0.aab>. This first production build created the app's upload key, kept in the Expo account.

### Re-check, 8 Dec 2026

The owner asked for a second look at the fixes and a run on both simulators. Found and fixed, each with a test that failed first:

- **Workshop numbers (a slip in the review fix):** "2,375" was read as 2375. A comma or dot now counts as a decimal mark, and also as a thousands mark when it is followed by exactly three digits ("37,500", "37.500"), so Uzbek and Turkish ways of writing both work.
- **Start that found nothing:** with "only unsolved" on, Start could do nothing. It now says every question is solved.
- **Saving a result failed:** the result page now has a Retry button.
- **Leaving a test:** the "no test" screen no longer flashes for a moment.
- **Reading time:** the screens are told about new reading time only after it is written.
- **iPhone workshop:** the number keypad no longer covers the answer, and dragging the page puts it away (the keypad has no Done key).
- **Test builder on phones (both platforms):** the summary ("1 mavzu tanlandi · 90 ta savol mavjud") was hidden and the Start label was cut off. The bottom panel now runs edge to edge with the design's sizes.
- **Exam header on phones:** Finish now keeps the 20 pt page margin.

Results: 1176 tests pass (164 files); typecheck, lint, Prettier, `content:check` and `expo-doctor` (20 of 20) are clean. The Maestro smoke, reader and test flows pass on the Android phone emulator. On the iPhone 17 simulator these were checked by hand: Home; the leave sheet; an exam with a 10-minute limit (the clock, the Finish sheet, the result page with wrong answers, Home's streak and its mistakes card); the zakat workshop keypad; and the builder footer.

**Note:** the preview build listed below was made before this re-check, so it does not have these fixes. A new preview build is needed to try them on a phone.

### Closed test on Google Play

**Not live yet.** The kit is ready in `docs/play/`: listing texts in Uzbek, Turkish and Arabic, the privacy policy (English, Uzbek, Turkish, Arabic), Data safety and content rating answers checked against Google's help pages, and `closed-test.md`, a step-by-step guide. Waiting for the owner's Google Play account, the privacy policy page, the 12 testers and a decision on the app icon (still Expo's placeholder).

**10 Dec 2026:** the privacy policy is online at <https://sites.google.com/view/rosihun> (the owner's Google Sites page; reports are kept 30 days, the Sentry Developer plan). The app links to it from Profile → About us → Privacy policy and from the Premium page. The owner checked Sentry: IP addresses are not stored, a scrubbing rule removes city and country, and Android reports have no taps. One iPhone report had a tap record from Sentry's native part, which skips the app's filter; the app now turns that part's taps off (`enableAutoBreadcrumbTracking: false`). Still waiting for the Google Play account, the 12 testers and the icon decision. A new preview build is needed for one last Sentry check (`docs/play/data-safety.md`).

## Review 1 — quality pass over Phases 0–4 (8–9 Dec 2026, approved 9 Dec 2026, branch `review-1` merged into `main`)

A full review of the code, the saved data and every screen against the design; the findings, their fixes and what is left are in `docs/reviews/2026-12-08-review.md`.

- **No critical problems.** 13 important ones fixed: lessons opening in the middle, the reader slider jumping, a search that could spin for minutes, two saves at once tangling, the workshop counting a problem twice, exercise scores lost when the app was closed from the background, chapter tests promising more questions than they had, the topic list ignoring "only unsolved", the exam map's colours swapped, square tab pills on Android, invisible switches in dark mode, a sideways phone's camera covering the cards, and sheets turning a sideways iPhone or iPad upright.
- 6 minor ones fixed (the last page's number, Arabic fractions, reading time on other screens, damaged settings and a failed database open reported to Sentry, True/False colours). The rest are listed in the review for later.
- The owner answered both questions (9 Dec), and both are done: a changed note asks before it is thrown away, and "review mistakes" rounds are left out of best, last and "vs previous" (their answers still count). user.db is now at version 3 (a review mark on saved tests).

Results: 1207 tests pass (167 files); typecheck, lint, Prettier and `content:check` are clean. The Maestro smoke, reader and test flows pass on the Android phone emulator. Fixes were also checked by hand on the Android phone and tablet emulators and the iPhone 17 simulator (screenshots in `docs/reviews/2026-12-08-screens/`). `expo-doctor` passes 19 of 20: Expo has published small package updates since Phase 4; updating them needs a new development build and waits for the owner's OK.

**Expo patch updates (9 Dec 2026, owner's OK, branch `expo-updates`):** `expo` 58.1.2, `expo-file-system` 58.0.17, `expo-router` 58.0.35, `expo-status-bar` 58.0.6, `react-native-screens` 4.31.0. `expo-doctor` passes 20 of 20 again; typecheck, lint, Prettier, `content:check`, the 1207 tests and the iOS / Android bundles pass. New development builds (native code changed): [Android](https://expo.dev/accounts/bahriddenn/projects/rosihun/builds/03e15ac8-7c9d-463b-b17f-ce2d9e41b8ae), [iPhone simulator](https://expo.dev/accounts/bahriddenn/projects/rosihun/builds/e8ff024c-3916-4cfb-9c79-33f1d1da6f9e). Checked on them: the Maestro smoke, reader and test flows on the phone emulator (the reader flow failed once on the build's first start and passed on the re-run); Home, the lessons page and Back on the tablet; Home, the reader, the back swipe, the tabs and a sheet on the iPhone 17 simulator. Your phone needs the new development build (or a new preview build) before it loads this code.

**React Native 0.88.2 (10 Dec 2026, owner's OK, branch `rn-0.88.2`):** Expo now recommends React Native 0.88.2, so GitHub's expo-doctor check failed on 0.88.1. `expo-doctor` passes 20 of 20 again; typecheck, lint, Prettier, `content:check`, the 1211 tests and the iOS / Android bundles pass. New development builds: [Android](https://expo.dev/accounts/bahriddenn/projects/rosihun/builds/4a4cc404-5c26-4220-8e64-2371e84493f4), [iPhone simulator](https://expo.dev/accounts/bahriddenn/projects/rosihun/builds/6732436f-169c-4b61-9896-322ba028cf9b). Checked on them: the Maestro smoke, reader and test flows on the phone emulator (the reader flow again failed once on the build's first start and passed on the re-run); Home, the reader at the saved page, the back swipe and the tabs on the iPhone 17 simulator. Your phone needs the new development build (or a new preview build) before it loads this code.

## Phase 5 — Resources (started 10 Dec 2026, approved 10 Dec 2026, branch `phase-5-resources` merged into `main`)

**✅ Approved by the owner on 10 Dec 2026.** Task plan: `docs/plans/2026-12-10-phase-5-resources.md`.

### What exists now

| Part | Result |
|---|---|
| Review schedule | Each fiqh memory card studied in today's review remembers when it is due again (`user.db` version 4, `flashcard_reviews`): "Again" brings it back tomorrow, "Know" moves it 3, then 7, then 21 days ahead (Q10). Up to 10 new cards a day per chapter. Dates are the phone's own days, so the count turns at midnight, also with the app left open |
| Resources tab | The "Review N today" card with today's progress ("3 / 13") and Start / Continue; when everything is done, "Today's cards are reviewed" (it stops being a button). Each deck row shows its count for today and opens that chapter's review; a locked chapter opens the Premium page and its cards are not counted |
| Study screen | Turn the card, then "Know" or "Again"; "Again" takes the card out of today's pile (it comes back tomorrow). Each answer is saved at once, so leaving half-way loses nothing. At the end: "Practise all cards" opens the chapter's memory-card exercise (free practice, which does not change the schedule) |
| Home | The flashcards shortcut shows "Review N today" and opens the review |
| Tables and card of the day | As before; the tables page now shows loading and errors through the shared screen, and its chips grow with large text |
| Design details | Resources section icons in light chapter-colour squares; the card pile's softer border |
| Maestro | `npm run e2e:resources`: Resources → today's review → "Know" → the count goes down by one |
| Libraries | none added |

### Device check — development build, 10 Dec 2026

The development build from 9 Dec works for Phase 5 (nothing native changed).

| Check | Result |
|---|---|
| Maestro resources, smoke, reader and test flows | ✅ all four pass on the Android phone emulator and on the tablet held upright |
| Android tablet, Uzbek, light | ✅ Home's shortcut ("Bugun 10 ta takrorlaş"), Resources with the rail, the study screen |
| Android phone, Uzbek, light and dark | ✅ Resources, the study screen (both sides of a card), the done state, a deck done with "Practise all cards", the exercise it opens |
| Android phone, Arabic, light | ✅ Resources mirrors; "8 / 20" keeps its order |
| iPhone 17 simulator, Arabic | ✅ Resources, the study screen (front and back), "Know" → 1 / 10, the back swipe → Resources shows 9 left and «تابع», the Zakat tables page |
| Development-only obstacle | After a cold boot, Android showed "System UI isn't responding" over the dev launcher; every flow failed at its first step until "Wait" was tapped |

### Final review, 10 Dec 2026

A fresh reviewer read the whole branch. No critical problems. Two points were fixed, each with a test that failed first:

- **Double tap:** "Know" and "Again" stay in place when the next card appears, so a quick double tap answered the next card too, unseen (it then disappeared for 3 days). Answers in the first 0.4 s after a card appears are now ignored.
- **Screen readers:** the deck rows (and the table rows) read only "Zakot bobi kartoçkalari, Bepul"; they now also read their counts ("42 ta kartoçka · bugun 10 ta").

Six small points are left for later (listed in the owner summary). The main one is wording: when every card has been learned and nothing is due for some days, Resources still says the next cards come tomorrow.

### Checks at the end of Phase 5

- 1249 tests pass (172 files, two Jest projects); typecheck, lint and Prettier are clean; `content:check` passes; `expo-doctor` 20 of 20.
- Maestro resources, smoke, reader and test flows pass on the phone and tablet emulators (the resources flow again on the tablet after the review fixes).
- Your phones need a new preview build to try Phase 5 (nothing native changed, so the development build from 9 Dec still loads it from Metro).

## Phase 7 — Settings, translations, export / import, analytics, accessibility (started 10 Dec 2026, approved 10 Dec 2026, branch `phase-7-settings` merged into `main`)

**✅ Approved by the owner on 10 Dec 2026.** Task plan: `docs/plans/2026-12-10-phase-7-settings.md`.

### What exists now

| Part | Result |
|---|---|
| Daily reminder | Profile → "Kunlik eslatma": Off, or a time from 05:00 to 23:00. The phone asks for notification permission only when a time is picked. If notifications are blocked, the sheet says so and offers the phone's settings; the row then reads "Bloklangan" instead of a time. The notification text follows the app language and is re-scheduled when the language changes. Android shows it up to an hour late (see "Decisions") |
| Language | Picking a language asks first ("The app restarts"), then restarts; nothing changes on Cancel |
| Backup file | Profile → "Zaxira nusxa (fayl)": Save opens the share sheet with `rosihun-backup-YYYY-MM-DD.json` (Files, Drive, Telegram…). Restore picks a file, checks it fully before touching anything, shows what it holds (notes, marks, bookmarks, tests, cards), then **Merge** (keeps what's on this phone, adds the file's) or **Replace** (asks again, then wipes and writes the file's). Every `user.db` table is in the file, the flashcard schedule too. A damaged or foreign file, or one from a newer app, is refused with a message and changes nothing; the restore runs in one transaction |
| Anonymous statistics | PostHog, EU server: one event per finished action (a test, an exercise, a backup, a reminder, a language change) and screen names as patterns (`/reader/[bookId]`). No text the user wrote, no IDs of their notes, no location. Profile → "Anonim statistika" turns it off at once (nothing is sent afterwards, queued events included). Sends nothing yet: there is no PostHog key, and development builds never send |
| Intro sound | Shown as "Tez orada" (no recording from the client yet) |
| Lint rule | `rosihun/no-hardcoded-ui-text` fails the lint when a screen has text written straight into it instead of a translation |
| Accessibility | Every pressable labelled (tests); "soon" rows read as one item ("title, subtitle, Tez orada"); the reader's selection buttons reach 44 pt; all 14 text / background colour pairs pass 4.5:1 in light and dark; at very large text a row's value (the e-mail, the Instagram handle) moves under the title |
| Proofreading | `npm run i18n:sheet` writes `docs/translations/proofreading.md`: every app text in Uzbek, Turkish and Arabic side by side, for the client |
| Maestro | `npm run e2e:settings`: reminder at 20:00 (allows notifications), then the statistics switch off and on |
| Libraries | expo-notifications, expo-sharing, expo-document-picker, posthog-react-native (owner's OK, 10 Dec 2026) |

### Device check — new development builds, 10 Dec 2026

| Check | Result |
|---|---|
| Maestro smoke, reader, test, resources and settings flows | ✅ all five pass on the Android phone and tablet emulators |
| Android phone: reminder | ✅ permission asked, the alarm is set for 20:00 (Android's inexact daily alarm, window +1 h) |
| Android phone at the largest text size (200%) | ✅ Home, Profile, backup sheet; the e-mail and Instagram rows were squeezed — fixed (value under the title) |
| Backup across devices | ✅ saved on the iPhone simulator, restored on the Android tablet with Replace (asks first; History then shows the iPhone's two tests and Home its reading progress) |
| Android tablet, Arabic, dark | ✅ Home and Profile mirror; the reminder, intro sound "قريبًا" and the statistics switch read correctly |
| iPhone 17 simulator | ✅ reminder with permission refused (blocked message, row stays Off), backup share sheet and Save to Files, restore with Merge, Arabic restart (asks first), dark mode |
| TalkBack (emulator) | ✅ rows focus as one item, every Profile item has a full spoken label. adb cannot drive TalkBack's gestures, so a full walk-through is on your phone checklist |
| Not seen | iOS large text (the simulator ignored the text-size setting); VoiceOver walk-through |

### Final review, 10 Dec 2026

A fresh reviewer read the whole branch. No critical problems; the backup, reminder, language and accessibility work was found correct. Three points were fixed, each with a test on the real PostHog library that failed first:

- **Turning statistics off** stopped new events, but events already waiting in PostHog's queue (up to 1000 after a long time offline) would still have been sent. Turning off now empties that queue.
- **Turning statistics on again after a restart** never sent anything (the new connection read the old "off" saved on the phone). It now switches back on.
- **Time zone:** PostHog adds the phone's time zone to each event, a rough location the privacy text rules out. It is now removed before sending. The privacy page (all four languages) and the Data safety notes now list what is really sent: no phone model, but the screen size and the phone's language setting (such as `uz-UZ`).

Eleven small points are left for later (listed in the owner summary). The main ones: a restore shows no progress while it runs; a photo picked as a backup on iOS gets the general error message; on Android, muting only the reminder's notification channel still shows the time on the row.

### Checks at the end of Phase 7

- 1359 tests pass (185 files, two Jest projects); typecheck, lint and Prettier are clean; `content:check` passes.
- `expo-doctor`: 19 of 20 on the branch (React Native 0.88.1 vs 0.88.2). After the approval the `rn-0.88.2` update was merged into `main` too (owner's OK): 20 of 20, and the 1359 tests, typecheck, lint, Prettier and `content:check` pass on the combined code.
- Maestro smoke, reader, test, resources and settings flows pass on the phone and tablet emulators.
- Your phones need **new development or preview builds** for Phase 7 (new native libraries: notifications, sharing, file picker, PostHog).

### After the approval (10 Dec 2026, branch `phase-7-followups`, approved and merged into `main` the same day)

- **PostHog key** (EU Cloud, project 392725) is in `app.config.ts`: preview and store builds now send the anonymous statistics while the switch is on. "Discard client IP data" is on. The updated privacy page is live (all four languages) and the Data safety form has "App interactions" (owner, 10 Dec 2026).
- **Intro sound:** the client's 11-second recording (`assets/sounds/intro.mp3`) plays once when the app opens; Profile → "Kiriş ovozi" turns it off (on by default, Q12). Quiet when the phone is on silent (or vibrate on Android); on Android other apps' sound is lowered while it plays (iOS refuses that together with the silent switch, which the iPhone check showed, so there it plays alongside). Library: expo-audio (owner's OK), playback only, so no microphone permission (the Android build asks only for MODIFY_AUDIO_SETTINGS). Checked on new development builds: on the iPhone 17 simulator the 11 s sound plays in full when the app opens and not at all with the switch off; on the Android phone emulator it plays when the app opens and not when the phone is on silent.

## Leftovers 1 — small fixes from the Phase 5 and Phase 7 reviews (10 Dec 2026, approved 11 Dec 2026, branch `leftovers-1` merged into `main`)

**✅ Approved by the owner on 11 Dec 2026.**

Task plan: `docs/plans/2026-12-10-leftovers-1.md`. Each fix has a test that failed first. No new libraries; nothing native changed for Android (the iOS push entitlement goes away at the next iOS build).

| # | Fix |
|---|---|
| 1 | Restoring a backup shows "Zaxira nusxa tiklanmoqda…" with a spinner and no buttons; the sheet can't be closed until it ends (closing it then showed "restored" the next time) |
| 2 | A photo, video or sound, a file over 20 MB, or one that isn't text is "not a backup" (without reading it, and without an error report) |
| 3 | A restore that worked always says so: the announcement and the count come after it, and `track()` can no longer throw |
| 4 | Flashcards send one event per review sitting with the counts (`flashcards_reviewed { know, again }`), not one per card |
| 5 | The reminder's code note says Android may show it up to about an hour late |
| 6 | Android: muting only the "Kunlik eslatma" channel reads as blocked (Profile row, and picking a time shows the blocked message) |
| 7 | iOS no longer gets the push entitlement (local notifications only) |
| 8 | The hard-coded-text lint rule also reads `a ? 'x' : 'y'`, `a && 'x'` and `a ?? 'x'`; it found the reader's "أ / Aa" display icon, marked as a letter sample |
| 9 | Invisible characters in code are written as escapes (13 files, not only `sheet.ts`); a test keeps raw ones out |
| 10 | Two reminder updates at once (start-up and a language change) run one after the other: always exactly one notification |
| 11 | `backup_saved` is now `backup_shared`: the phone's share sheet doesn't tell the app whether the file was saved, so only "opened" can be counted |
| 12 | Back while the first flashcard answer is still saving: the answer is still announced, so Resources shows the new count |
| 13 | "Today" keeps turning at midnight even if its timer fired early (the clock was set back) |
| 14 | Jest runs in a time zone with summer time (Europe/Berlin), so the daylight-saving test really crosses a change on every machine |
| 15 | When nothing is due tomorrow, Resources and the study screen say "Keyingi kartoçkalar 3 kundan keyin keladi." instead of "tomorrow" |
| 16 | The study screen left open past midnight switches to the new day's pile (without the cards answered before midnight) |

### Checks at the end of Leftovers 1

- 1394 tests pass (187 files, two Jest projects); typecheck, lint and Prettier are clean; `content:check` passes; `expo-doctor` 20 of 20.
- Maestro smoke, reader, test, resources and settings flows pass on the Android phone and tablet emulators (development build from 10 Dec 20:30, the one with the intro sound; Metro from this branch).
- Development-only obstacles: the phone emulator, running with a window on a busy Mac, took over 2 minutes to load the bundle and the flows failed before the app opened; restarted without a window, everything passed. The tablet still had an older development build without the intro-sound library ("Cannot find native module 'ExpoAudio'"); with the current build installed, everything passed.
- Not checked on a device: the iOS push entitlement change (needs the next iOS build), a muted Android notification channel (covered by tests), the midnight turn of the study screen (covered by tests).

## Phase 6 — Premium (started 11 Dec 2026, app part approved 11 Dec 2026, branch `phase-6-premium` merged into `main` 12 Dec 2026; not finished: the real purchase waits for your prerequisites)

Task plan: `docs/plans/2026-12-11-phase-6-premium.md`. New library: react-native-purchases 12.1.0, changed to 11.1.1 on 12 Dec 2026, see below (RevenueCat; your OK on 11 Dec 2026; `expo-doctor` 20 of 20). It has native code, so **phones need a new development build** before purchases can be tried (the current builds still run: without a key the app never calls RevenueCat).

Your prerequisites (Play payments profile, the `premium_lifetime` product, the RevenueCat project, the internal testing build, you as a license tester) were still in progress, so everything was built and tested with a RevenueCat stand-in. The keys in `app.config.ts` → `extra.revenueCat` are empty: until they are filled in, the paywall says "Xaridlar keyingi versiyada yoqiladi" and Buy stays off.

### What exists now

| Part | What it does |
|---|---|
| Premium state | The store's answer (RevenueCat's `premium` entitlement) is kept on the phone, so Premium stays open offline and after a restart; only a fresh answer changes it (a refund locks again). Test builds still have the Premium preview switch |
| Start-up | RevenueCat starts when the build has a key and follows every answer: at start, and whenever it changes (a pending payment that completes, a refund) |
| Keys per build | The development app uses RevenueCat's Test Store key when there is one (test purchases with no Play account); preview and store builds use only the Google Play key, never the test key (RevenueCat stops a release build that has one) |
| Paywall | The store's price in the phone's currency ("…" while it loads; "—" with the reason and "Qayta urinib köriş" when offline); Buy; a message for a pending payment, no internet, purchases not allowed on the phone, or a failure; nothing for a cancel; "Premium oçildi" with "Davom etiş" once Premium is open (bought, restored, already owned, or a pending payment completing while the page is open) |
| Restore | In the paywall's header and in Profile → "Xaridni tiklaş" (was "soon"): asks the store and says what it found |
| Test-build menu | Profile's test group also shows the content version and "Ma’lumotlarimni öçiriş" (asks first; empties notes, marks, results and cards; settings and Premium stay) |
| Statistics | `premium_purchase { result }` (bought / pending / failed) and `premium_restore { found }`; no price, no IDs |
| Store texts | Privacy policy (all four languages), Data safety, content rating ("digital purchases: yes") and store listing updated in `docs/play/` |
| Maestro | `npm run e2e:paywall` (a locked book opens the paywall naming it) and `npm run e2e:restore` (Profile → "Xaridni tiklaş" answers) |

### Review, 11 Dec 2026

A fresh whole-branch review (Opus) found nothing critical and one important problem, fixed test-first: the Test Store key was chosen by the build's name alone, so an update published without that name could have handed it to the store app, which RevenueCat would then crash at start. It now also needs a real development build. Minor findings fixed: a slow first answer from RevenueCat could undo a purchase made before it arrived; "already bought" now says "no internet" when offline and counts one event; the "delete my data" warning names reading places and statistics; the store texts mention the purchase statistics. Left as is: the Restore sheet in Profile closes without the slide-down animation (it opens fresh, and asks the store again, each time).

### Checks at the end of Phase 6

- 1450 tests pass (191 files); typecheck, lint and Prettier are clean; `content:check` passes; `expo-doctor` 20 of 20.
- Maestro: the new `paywall` and `restore` flows pass on the Android tablet emulator (development build from 10 Dec, without a RevenueCat key; Metro from this branch).

### Not checked yet (waits for your prerequisites)

- A real purchase on your Android phone, and Premium opening everywhere right after it (the tests check this with the stand-in, including a locked fiqh chapter opening without a restart).
- The price from Google Play in your currency.
- Restore after reinstalling the app, and Premium staying open in airplane mode on a Play build (the tests check the remembered state offline).
- RevenueCat's Test Store dialog in the development build (needs the Test Store key and a new development build).
- Your contact details for EU users ("trader" status, PLAN.md §9 point 12): decide before the first purchase goes live.

### Expo updates and the RevenueCat version (12 Dec 2026, branch `expo-updates-2`, approved and merged into `main` the same day)

- **Updates** (your OK): `expo` 58.1.3, `expo-router` 58.1.0, `expo-dev-client` 58.0.23, `expo-file-system` 58.0.18, `expo-sqlite` 58.0.19. `expo-doctor` passes 20 of 20 again (CI on `main` was red only for this).
- **RevenueCat is now 11.1.1, not 12.1.0.** The first iOS build since Phase 6 failed: version 12 needs Swift Package Manager on iOS, which Expo supports only as a preview; RevenueCat says to stay on 11.x until then. Same library, no change in our code. iOS builds from `main` between the Phase 6 merge and this one fail.
- **Found, not fixed:** Android's `launchMode` is `singleTask`; RevenueCat warns that a purchase can be cancelled when the buyer switches to a banking app to confirm it. To do before the first real purchase (see AGENTS.md, Phase 6 gotchas).
- **Checks:** 1450 tests, typecheck, lint, Prettier, `content:check` and both bundles pass. New development builds: [Android](https://expo.dev/accounts/bahriddenn/projects/rosihun/builds/33a1238f-0986-4df2-a565-ab93c1c939a0), [iPhone simulator](https://expo.dev/accounts/bahriddenn/projects/rosihun/builds/994d57b1-3ee3-4c02-88da-2301a6f6f1d6).
- **On the devices:** all seven Maestro flows pass on the tablet emulator held upright (`restore.yaml` tapped a spot the window covers there: fixed in the script). On the iPhone 17e simulator, by hand: Welcome → Home, the Premium page, the reader, the back swipe, Profile. Not checked: the phone emulator and real phones.

### Fixes from the external check (18 Dec 2026, branch `report-fixes`, merged into `main` with your OK the same day)

The check (14–18 Dec, on `6fbf82b`) listed its findings by ID; these four are fixed:

- **R1:** books didn't open on Android 7.0–7.1. Below Android 8, expo-file-system renames a folder by copying it empty, so the reader page was missing. The reader now writes its folder in place, with the page last.
- **R2:** Android's `launchMode` is now `singleTop`, so a purchase survives a switch to a banking app. The generated manifest keeps both deep-link schemes.
- **S3:** the template permissions "draw over other apps" and the old storage ones are removed.
- **S9:** development bundles send no Sentry reports by default.
- **Checks:** 1454 tests, typecheck, lint and Prettier pass; the store manifest checked with `expo config --type introspect`. `expo-doctor` fails on six newer Expo patch versions (same on `main` before this).
- **Not checked:** R1 on an Android 7 device (you skipped the emulator); R2 needs a new development build (deep links) and a real purchase with a banking-app switch.

### Smaller fixes from the external check (18 Dec 2026, branch `report-fixes-2`, merged into `main` with your OK the same day)

- **R3:** the reader checks its page at every opening and makes it again if the system cleared the cache; a page that fails to load shows Retry.
- **R4:** an exercise score whose save failed is saved again on the next chance.
- **R5:** Home's figures are read again when the day turns while the app stays open.
- **R6:** backup files leave the cache at the next backup or app start; the picked file's copy right after reading.
- **R7:** a locked Premium book shows only the words found in search, not 120 letters of its text.
- **R8:** the result list is headed "Xato va ötkazilganlar" (wrong and skipped).
- **R9:** "kun ketma‑ket" on Home no longer wraps at its hyphen.
- **R10:** not fixable in our code: the warning comes from NativeWind 4.2.7 (see AGENTS.md).
- **S5:** CI is read-only and its actions are pinned to commits (same versions as before).
- **S7:** the reader page has a security policy: its own fonts only, no requests or file reads.
- **L5:** a Licences page (Profile → Litsenziyalar) with the five open fonts and the SIL Open Font License. Usmon Toha is not listed (L1 is open).
- **Checks:** 1463 tests, typecheck, lint, Prettier and `content:check` pass. On the Android phone emulator (dev build, API 37): the reader opens with its Uthman Taha font loaded and a script's file read blocked; Home's label; the Licences page. Not checked: iPhone, Android 7.
- **Not done:** S6 (tool updates, need your OK per library), M2 (needs a Terms page), R11 (memory on a release build).

### Expo patch updates (18 Dec 2026, branch `expo-updates-3`, merged into `main` with your OK the same day)

- `expo` 58.1.4, `expo-notifications` 58.1.12, `expo-router` 58.1.1, `expo-updates` 58.0.24, `react-native-worklets` 0.13.3, `jest-expo` 58.0.17. `expo-doctor` passes 20 of 20 again.
- **Checks** (together with the fixes above): 1463 tests, typecheck, lint, Prettier, `content:check` and both release bundles pass.
- **Not checked:** a new development build. Three of these packages have native parts, and R2 (singleTop) and S3 (permissions) only take effect in a new build.
