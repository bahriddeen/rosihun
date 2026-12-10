# Phase 7 — Settings, export / import, analytics, accessibility Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Profile's settings become complete: a daily reminder, a backup file you can restore on another phone (Replace or Merge), anonymous usage counts with an off switch, a confirmed language switch, the intro sound shown as "soon", a lint rule against hard-coded text, an accessibility pass, and a proofreading sheet for the client.

**Architecture:**
- **Already there (reuse, don't rebuild):** Profile (`src/features/profile/ProfileScreen.tsx`) with Language (`LanguageSheet`), Fonts (`/settings/fonts`) and Theme (`ThemeSheet`); `switchLanguage` + `direction.ts` (restart on a direction change); the settings store (`src/stores/settings.ts`, MMKV, sanitized); user.db (`src/db/`, 9 tables, version 4, `userDb.transaction` runs one at a time); `isProductionBuild()`; `ChoiceSheet`, `Sheet`, `Toggle`, `SoonTag`, `StateView`.
- **Reminder (`src/features/reminder/`):** the settings store holds the chosen time (or off); `syncReminder` makes the phone's scheduled notification match it (cancel, then one daily notification in the current language). It runs at start-up and whenever the time or the language changes. Permission is asked only when a time is chosen.
- **Backup (`src/db/backup.ts` + `src/features/backup/`):** a versioned JSON file of every user.db table, validated with Zod on import. Replace or Merge run inside one transaction; Merge keeps the newer of each item and is idempotent (the same file twice changes nothing). The file is shared through the system share sheet and picked back with the system file picker.
- **Analytics (`src/lib/analytics/`):** one PostHog client, created only in release builds that have a project key and only while the switch is on. Every event name and its properties are typed in one file (`events.ts`); no free text, no person profiles, no touch capture, screen names are route patterns (no IDs).
- **Lint rule:** a small rule written in the repo (`eslint/no-hardcoded-ui-text.js`), no new dependency.

**Tech Stack:** Expo SDK 58, React Native 0.88, expo-notifications ~58.1.11, expo-sharing ~58.0.24, expo-document-picker ~58.0.5, posthog-react-native 5.x (all approved by the owner on 10 Dec 2026), expo-file-system (installed), Zod, i18next, Jest + RNTL, ESLint `RuleTester`, Maestro.

**Spec:** `docs/PLAN.md` §3.1 screen 13 (Profile) and §3.4 "App settings", §6 (PostHog, libraries to add, user data), §7.1 (language restart after the user confirms), §8 Q12 (intro sound, reminder), §10 Phase 7. Design: `Profile.dc.html`, `AR-Settings.dc.html`. Review leftovers: `docs/reviews/2026-12-08-review.md` N8 (language switch asks first). Phase 5 deferred minor: the decorative «عِلْمٌ» on the Resources card pile at large text.

## Owner's decisions for this phase (my calls, listed in the end-of-phase summary)

- **Reminder:** off until the user picks a time; times every hour from 05:00 to 23:00, 20:00 first (the design's value). One notification a day in the app's language ("Rosihun" / "Bugungi darsingizni unutmang"). It arrives within a few minutes of the time (no exact-alarm permission: Google Play restricts it). If notifications are blocked, the sheet says so and offers the phone's settings.
- **Language:** switching between Uzbek and Turkish happens at once; switching to or from Arabic first asks ("The app will restart"), as PLAN §7.1 says.
- **Backup file:** every user.db table (reading places, bookmarks, highlights and notes, tests, per-question stats, active days, exercise scores, flashcard schedule). Not the settings (language, fonts, theme): they stay as each phone has them. File name `rosihun-backup-YYYY-MM-DD.json`.
- **Restore:** shows what the file holds, then "Merge" (keep both, newer wins per item) or "Replace" (asks again: current data is removed). A file from a newer app version is refused, and nothing is changed.
- **Merge rules (idempotent):** reading place: the newer row, furthest point = the larger; bookmarks: added unless the same one or the same paragraph exists; highlights and notes: the newer edit; tests: added unless already there; question stats: answers and right answers = the larger count, solved if either says so, last answer from the newer; active days: the larger of each number; exercise scores: best = the larger, last from the newer; flashcard schedule: the newer.
- **Analytics:** on by default with an off switch (PLAN: "anonymous, opt-out"), in Profile → Data. Sent only by preview and store builds once the owner's PostHog key is in `app.config.ts` (EU server); never from a development bundle. Until the key arrives the switch is shown and works, but nothing is sent.
- **Intro sound:** a "soon" row (no recording from the client yet, §8 Q12), as the owner asked.
- **Proofreading:** `npm run i18n:sheet` writes `docs/translations/proofreading.md` (every text in uz / tr / ar) for the client.
- **Privacy texts:** `docs/play/` privacy policy and Data safety are updated for analytics; the owner must update the online privacy page before a build with a PostHog key is released.

## Global Constraints

- `resources/` is read-only; `content/` is never edited by hand; the client's fiqh engines are not changed. Never delete files: move unused ones to `_unused/`.
- Only the four approved libraries are added (`npx expo install`, then `npm run doctor`). Anything else: stop and ask the owner.
- Read the SDK 58 docs before each Expo API (`https://docs.expo.dev/versions/v58.0.0/sdk/<name>.md`) and the `.d.ts` files in `node_modules`.
- No `any`, no empty `catch`; errors go to `reportError(error, '<area>.<what>')`: `reminder.sync`, `reminder.permission`, `backup.export`, `backup.import`, `analytics.init`.
- No hard-coded UI text: same keys in `uz`, `tr`, `ar` (Uzbek in ö ğ ş ç); Arabic strings with two numbers around a slash are wrapped in `⁨ … ⁩` (escapes, never raw characters: edit `ar.json` as text).
- `<AppText>` only; colours only from tokens; start / end, never left / right.
- Every screen and sheet: loading and error through `QueryView` where it reads data; empty, error and offline through `StateView`. Every pressable has a label; tests call `expectEveryPressableLabelled(screen)`.
- User data changes are announced once per action (`notifyUserDataChanged`), never per row.
- Settings stay sanitized (`sanitizeSettings`): new fields fall back to defaults when missing or damaged.
- Test first: write the test, watch it fail, make it pass. Small commits; check `git branch --show-current` in the same command as every commit (other sessions share this folder).
- Ledger: `.superpowers/sdd/2026-12-10-phase-7-settings/progress.md`.

## Review Focus

- **A backup from an older or newer app:** a format-1 file missing a table (written before Phase 5) restores what it has; a file with a higher format number is refused with a message and changes nothing. → Task 5 tests.
- **A damaged or wrong file:** a truncated file, a random JSON file or a photo is refused before anything is written; a failure half-way through a restore leaves the old data untouched (one transaction). → Task 5 tests.
- **The same backup merged twice:** no duplicate notes, tests or bookmarks; counts and scores unchanged. → Task 5 test.
- **Notifications blocked, or turned off later in the phone's settings:** choosing a time says so instead of pretending; the row does not claim a reminder the phone won't show. → Task 3 tests.
- **The switch turned off:** no event is sent afterwards, including events captured just before; turning it on again resumes. → Task 6 test.

---

### Task 1: The approved libraries, native setup and new development builds

**Files:**
- Modify: `package.json`, `package-lock.json`, `app.config.ts`, `src/__tests__/app.config.test.ts`
- Create (only if jest-expo has no stand-in): `__mocks__/expo-notifications.ts`, `__mocks__/expo-sharing.ts`, `__mocks__/expo-document-picker.ts`

**Interfaces:**
- Produces: the four packages importable in app code and in Jest; `app.config.ts` lists the `expo-notifications` plugin.

- [ ] **Step 1: Failing test** in `src/__tests__/app.config.test.ts`: `expect(pluginNames(config)).toContain('expo-notifications')`.
- [ ] **Step 2: Run** `npx jest src/__tests__/app.config.test.ts` — Expected: FAIL.
- [ ] **Step 3:** `npx expo install expo-notifications expo-sharing expo-document-picker posthog-react-native`; add `['expo-notifications', { color: '#0E5A47' }]` to `plugins` by hand (expo install can't edit `app.config.ts`); `npm run doctor`.
- [ ] **Step 4: Run** the test and `npx jest` on one screen test that imports nothing new — Expected: PASS; doctor reports only the known React Native 0.88.2 patch line (if any).
- [ ] **Step 5:** Start new development builds in the background (`npx eas-cli@latest build --profile development --platform android --non-interactive`, `--profile development-simulator --platform ios`), install them when ready.
- [ ] **Step 6: Commit** `chore(deps): reminder, backup file and analytics libraries (owner's OK)`.

### Task 2: Settings for the reminder and the analytics switch

**Files:**
- Modify: `src/stores/settings.ts`, `src/stores/__tests__/settings.test.ts`

**Interfaces:**
- Produces: `type ReminderTime = { hour: number; minute: number }`; `SettingsValues.reminder: ReminderTime | null` (default `null`); `SettingsValues.analytics: boolean` (default `true`); `setReminder(time: ReminderTime | null)`, `setAnalytics(on: boolean)`.

- [ ] **Step 1: Failing tests:** defaults (`reminder: null`, `analytics: true`); `sanitizeSettings({ reminder: { hour: 20, minute: 0 }, analytics: false })` keeps both; `{ hour: 24 }`, `{ hour: 7.5 }`, `'20:00'` → `null`; `analytics: 'no'` → `true`; the setters persist through `partialize`.
- [ ] **Step 2: Run** `npx jest src/stores` — Expected: FAIL.
- [ ] **Step 3:** Add the fields, checks (`hour` 0–23, `minute` 0–59, integers), setters and `partialize` entries.
- [ ] **Step 4: Run** — Expected: PASS.
- [ ] **Step 5: Commit** `feat(settings): reminder time and analytics switch, sanitized`.

### Task 3: The daily reminder

**Files:**
- Create: `src/features/reminder/reminder.ts`, `src/features/reminder/useReminderSync.ts`, `src/features/reminder/ReminderSheet.tsx`, `src/features/reminder/__tests__/reminder.test.ts`, `src/features/reminder/__tests__/ReminderSheet.test.tsx`
- Modify: `app/_layout.tsx` (call `useReminderSync()` once the app is ready), `src/features/profile/ProfileScreen.tsx`, `src/features/profile/__tests__/ProfileScreen.test.tsx`, locales

**Interfaces:**
- Consumes: Task 2's `reminder`, `setReminder`.
- Produces: `REMINDER_TIMES: readonly ReminderTime[]` (05:00…23:00); `formatTime(time): string` ("20:00"); `type ReminderDeps` (the expo-notifications calls used, injectable); `syncReminder(time: ReminderTime | null, text: { title; body; channel }, deps?): Promise<void>`; `askPermission(deps?): Promise<'granted' | 'denied'>`; `useReminderSync(): void`; `ReminderSheet({ visible, onClose })`.

- [ ] **Step 1: Failing tests (`reminder.test.ts`, fake deps):** `syncReminder(null)` cancels everything and schedules nothing; `syncReminder({20,0})` cancels, sets the Android channel `daily-reminder`, schedules one `DAILY` trigger at 20:00 with the given title and body; called twice, there is still exactly one scheduled; `askPermission` returns `'granted'` without asking when already granted, asks once otherwise, and `'denied'` when refused.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3:** Implement `reminder.ts` over `Notifications.cancelAllScheduledNotificationsAsync`, `setNotificationChannelAsync` (Android only), `scheduleNotificationAsync({ content, trigger: { type: SchedulableTriggerInputTypes.DAILY, hour, minute, channelId } })`, `getPermissionsAsync` / `requestPermissionsAsync`. `useReminderSync` re-runs `syncReminder` when the time or the language changes (errors → `reportError(e, 'reminder.sync')`).
- [ ] **Step 4: Failing tests (`ReminderSheet.test.tsx`, ProfileScreen):** the row shows "Öçiq" (off) or "20:00"; picking 20:00 with permission saves it and closes; with permission refused it shows the blocked message, keeps `reminder: null`, and its button opens the phone's settings (`Linking.openSettings`); picking "Öçiq" clears it; Turkish and Arabic labels; every pressable labelled. A language change re-schedules with the new language's text (`useReminderSync` test).
- [ ] **Step 5: Run, implement, run** — Expected: PASS.
- [ ] **Step 6: Commit** `feat(reminder): a daily reminder at a chosen time`.

### Task 4: The language switch asks before restarting (review N8)

**Files:**
- Modify: `src/features/profile/LanguageSheet.tsx`, locales
- Create: `src/features/profile/__tests__/LanguageSheet.test.tsx`

**Interfaces:**
- Consumes: `switchLanguage`, `isRtl` / direction helpers in `src/lib/direction.ts`.

- [ ] **Step 1: Failing tests:** Uzbek → Turkish calls `switchLanguage('tr')` at once; Uzbek → Arabic shows "Ilova qayta işga tuşadi" with Continue and Cancel; Cancel keeps Uzbek and doesn't switch; Continue switches.
- [ ] **Step 2: Run, implement (a `Sheet` with two `Button`s, as `LeaveTestSheet`), run** — Expected: FAIL, then PASS.
- [ ] **Step 3: Commit** `feat(profile): switching to or from Arabic asks first`.

### Task 5: Backup to a file and restore (Replace or Merge)

**Files:**
- Create: `src/db/backup.ts`, `src/db/__tests__/backup.test.ts`, `src/features/backup/backupFile.ts`, `src/features/backup/RestoreSheet.tsx`, `src/features/backup/__tests__/RestoreSheet.test.tsx`
- Modify: `src/features/profile/ProfileScreen.tsx` (+ test), locales

**Interfaces:**
- Produces: `BACKUP_FORMAT = 1`; `BackupSchema` (Zod; `{ app: 'rosihun', format: number, exportedAt: number, userDbVersion: number, tables: { chapter_progress, bookmarks, highlights, attempts, question_stats, activity_days, exercise_results, flashcard_reviews } }`, each table an array of rows, missing tables = `[]`); `type Backup`; `exportBackup(db, now): Promise<Backup>`; `parseBackup(text: string): { ok: true; backup: Backup } | { ok: false; reason: 'notBackup' | 'tooNew' | 'damaged' }`; `backupSummary(backup): { notes; highlights; bookmarks; tests; cards }`; `importBackup(db, backup, mode: 'replace' | 'merge'): Promise<void>` (one `db.transaction`); `shareBackup(db, t): Promise<void>` and `pickBackup(): Promise<string | null>` in `backupFile.ts`.

- [ ] **Step 1: Failing tests (`backup.test.ts`, `memoryUserDb` with a row in every table):** export → `JSON.stringify` → `parseBackup` → import (replace) into an empty db gives the same rows; replace removes rows the file doesn't have; merge into a db with other rows keeps both; merge of the same file twice equals merging once; each merge rule from the decisions above (one assertion per table); `parseBackup('{')` → `damaged`; `parseBackup('{"a":1}')` → `notBackup`; `format: 2` → `tooNew`; a file without `flashcard_reviews` restores the rest; an import whose 3rd insert fails leaves the db as it was.
- [ ] **Step 2: Run** `npx jest src/db/__tests__/backup.test.ts` — Expected: FAIL.
- [ ] **Step 3:** Implement `backup.ts` (plain SQL per table; merge with `INSERT … ON CONFLICT … DO UPDATE … WHERE` or `INSERT OR IGNORE` as the rules say).
- [ ] **Step 4: Run** — Expected: PASS.
- [ ] **Step 5: Failing tests (UI, mocked `expo-sharing`, `expo-document-picker`, `expo-file-system`):** "Zaxira nusxa olish" writes `rosihun-backup-<today>.json` and opens the share sheet with `application/json`; a share error shows the error message; "Zaxira nusxadan tiklaş" with a picked valid file shows the summary and Merge / Replace; Replace asks again; after either, a done message and one `notifyUserDataChanged`; a wrong file shows "Bu fayl Rosihun zaxira nusxasi emas", a newer one "Ilovani yangilang", damaged "Fayl buzilgan"; cancelling the picker does nothing; every pressable labelled.
- [ ] **Step 6: Run, implement, run** — Expected: FAIL, then PASS.
- [ ] **Step 7: Commit** `feat(backup): save your data to a file and restore it (Replace or Merge)`.

### Task 6: Anonymous analytics with an off switch

**Files:**
- Create: `src/lib/analytics/events.ts`, `src/lib/analytics/analytics.ts`, `src/lib/analytics/useScreenTracking.ts`, `src/lib/analytics/__tests__/analytics.test.ts`
- Modify: `app.config.ts` (`extra.posthogKey`, empty until the owner sends it), `app/_layout.tsx`, `src/features/profile/ProfileScreen.tsx` (+ test), the places that fire events (practice result save, `useExerciseScore`, the flashcard study screen, highlight / note save, backup, reminder, language), locales, `docs/play/privacy-policy.md`, `docs/play/data-safety.md`

**Interfaces:**
- Produces: `type AnalyticsEvents` (map of event name → properties: numbers, booleans and fixed string unions only); `track<E extends keyof AnalyticsEvents>(event: E, props: AnalyticsEvents[E]): void`; `trackScreen(pattern: string): void`; `startAnalytics(options?: { createClient?; key?; enabled? }): void`; `useScreenTracking(): void` (route pattern from `useSegments`).

- [ ] **Step 1: Failing tests (fake client factory):** without a key nothing is created and `track` does nothing; in a development bundle nothing is created; with a key and the switch on, `track('test_finished', …)` reaches the client with the exact props; switching off calls `optOut()` and later events are dropped (and the client's queue is flushed away / not sent); switching on again calls `optIn()`; the client is created with `personProfiles: 'never'`, touch capture off, screen capture off, storage on MMKV; `trackScreen` receives `/reader/[bookId]`-style patterns, never IDs.
- [ ] **Step 2: Run, implement, run** — Expected: FAIL, then PASS.
- [ ] **Step 3: Failing test (ProfileScreen):** Profile → Data shows "Anonim statistika" with a switch that flips `settings.analytics`; Turkish and Arabic labels.
- [ ] **Step 4: Run, implement, wire the events (each call site's existing test asserts one `track` call), run** — Expected: PASS.
- [ ] **Step 5:** Update `docs/play/privacy-policy.md` (all four languages in it) and Data safety for anonymous usage events (app interactions; not linked to a person; optional).
- [ ] **Step 6: Commit** `feat(analytics): anonymous usage counts with an off switch`.

### Task 7: A lint rule that blocks hard-coded UI text

**Files:**
- Create: `eslint/no-hardcoded-ui-text.js`, `src/__tests__/noHardcodedUiText.test.ts`
- Modify: `eslint.config.js`, any file the rule flags

**Interfaces:**
- Produces: rule `rosihun/no-hardcoded-ui-text` on `app/**/*.tsx` and `src/**/*.tsx` (not `__tests__`, `test-utils`, `features/dev`).

- [ ] **Step 1: Failing test (`RuleTester`):** invalid: `<AppText>Salom</AppText>`, `<AppText>{'Salom'}</AppText>`, `<Button label="Saqlaş" />`, `title="…"`, `placeholder`, `accessibilityLabel`, `accessibilityHint`, `subtitle`, `message`; valid: `{t('a.b')}`, `<AppText>{' · '}</AppText>`, `label="/"`, `<AppText>{`${n} / ${m}`}</AppText>`, `testID="x"`, `className="…"`.
- [ ] **Step 2: Run, implement, run** — Expected: FAIL, then PASS.
- [ ] **Step 3:** Turn the rule on; `npm run lint`; move each flagged text into the locales (or, for a brand mark such as the Latin wordmark, an `eslint-disable-next-line` with the reason).
- [ ] **Step 4: Run** `npm run lint` and `npx jest` — Expected: clean, PASS.
- [ ] **Step 5: Commit** `feat(lint): block hard-coded UI text`.

### Task 8: Intro sound "soon" and the accessibility pass

**Files:**
- Create: `src/theme/__tests__/contrast.test.ts`
- Modify: `src/features/profile/ProfileScreen.tsx` (+ test), components and screens the checks flag, `src/features/resources/ResourcesScreen.tsx` (card pile), locales

- [ ] **Step 1: Failing tests:** Profile shows "Kiriş ovozi" with "Ilova oçilganda ohang" and a "soon" tag, not pressable, read as "Kiriş ovozi, tez kunda"; the card pile's «عِلْمٌ» has `maxFontSizeMultiplier={1}`; `contrast.test.ts`: every text-on-background token pair the app uses (ink, ink2 on bg / surface / surface2; on-primary on primary; correct / wrong / missed / neutral ink on their bg; accent-ink on surface2) reaches 4.5:1 in light and dark; `IconButton` and the other small controls give at least 44 × 44 pt (size + `hitSlop`).
- [ ] **Step 2: Run, fix what fails (token tweaks only where a pair fails, listed for the owner), run** — Expected: FAIL, then PASS.
- [ ] **Step 3: On the emulators:** font scale 2.0 (`adb shell settings put system font_scale 2.0`) through Home, Library, the reader, a test, Resources, Profile: fix clipped or overlapping text; TalkBack (if the emulator image has it) through Welcome → a lesson → a test → its result; on the iPhone simulator, Accessibility Inspector labels on the same screens. Each fix gets a test where Jest can see it.
- [ ] **Step 4: Commit** `feat(a11y): intro sound shown as soon; contrast, touch targets and large text`.

### Task 9: The proofreading sheet for the client

**Files:**
- Create: `scripts/i18n/sheet.ts`, `scripts/i18n/__tests__/sheet.test.ts`, `docs/translations/proofreading.md` (generated)
- Modify: `package.json` (`"i18n:sheet": "tsx scripts/i18n/sheet.ts"`)

**Interfaces:**
- Produces: `buildSheet(uz, tr, ar): string` — a Markdown table, one row per key (`key | uz | tr | ar`), grouped by the key's first part, with `⁨ ⁩` shown visibly.

- [ ] **Step 1: Failing test:** three tiny locale objects → the expected table, nested keys flattened (`a.b`), a key missing in one language shown as "—".
- [ ] **Step 2: Run, implement, run; generate the sheet** — Expected: FAIL, then PASS.
- [ ] **Step 3: Commit** `docs(i18n): proofreading sheet for the client`.

### Task 10: Maestro flow and device checks

**Files:**
- Create: `e2e/settings.yaml`
- Modify: `package.json` (`"e2e:settings"`), `e2e/README.md`

- [ ] **Step 1:** Flow: fresh install → Welcome → Profile → "Kunlik eslatma" → "20:00" → allow notifications → the row shows "20:00" → "Anonim statistika" switch off → on.
- [ ] **Step 2: Run** `e2e:settings`, `e2e`, `e2e:reader`, `e2e:test`, `e2e:resources` on the phone and tablet emulators — all pass.
- [ ] **Step 3: By hand:** the scheduled alarm exists (`adb shell dumpsys alarm | grep rosihun`); backup → share sheet → save to Downloads; restore that file (Merge, then Replace) on the other emulator; the language confirm; Uzbek and Arabic, light and dark, phone, tablet and iPhone 17 simulator.
- [ ] **Step 4: Commit** `test(e2e): settings flow`.

### Task 11: End of phase

- [ ] Run `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run content:check`, `npm test`, `npm run doctor`.
- [ ] Fresh whole-branch review (review package, most capable model); fix critical and important findings test-first; ledger the minors.
- [ ] Update `docs/PROGRESS.md`, `docs/PLAN.md` (§6 settings stored, §8 Q12 note, §10 Phase 7 status), `AGENTS.md` (architecture lines for reminder, backup, analytics; new gotchas), the review file's N8.
- [ ] Stop and give the owner the plain-words summary: what was built, the decisions above, what's left (PostHog key, online privacy page, client proofreading, intro sound recording), how to test on the phones (new builds needed: native libraries were added).
