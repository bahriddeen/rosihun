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
| Database storage (SQLite) | ⏳ Checked in Phase 3, when expo-sqlite arrives |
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
