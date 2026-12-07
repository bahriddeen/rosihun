# Phase 4 — Tests Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tests that remember. Every answer is saved, so "only unsolved", "work on mistakes", results history, "+10 % vs previous", the solved counts and the streak / weekly goal become real. Exam mode (timer, flags, question map, answers at the end) joins practice mode. A "Report a problem" button opens the phone's email app on every question. The fiqh chapters get their six exercises and their saved results. And the Google Play closed test is prepared.

**Architecture:**
- **Saved results (`src/db/`, migration 2):**
  - four tables: test attempts, per-question stats (Quduri questions only: fiqh questions are generated and have no stable ID), active days (answers and reading time per local day) and exercise results;
  - written only through typed functions, like Phase 3.
- **One session store, two modes:**
  - `usePractice` (memory) gains `mode: 'practice' | 'exam'`, a time limit, flags and free movement between questions;
  - `/practice` shows the practice screen or the exam screen by mode;
  - the result screen saves the finished session exactly once.
- **Statistics are computed from the tables when a screen asks for them** (a few hundred rows at most). Nothing is cached in MMKV.
- **The fiqh exercises:**
  - native screens, under `/fiqh/<chapter>/exercise/<kind>`;
  - the data comes from `content/fiqh/<chapter>/*.json` (matching, sorting, flashcards, fixed true / false) and from the client's engines through `src/features/fiqh/questions.ts` (generated questions, workshop data, Najasat's rulings sets, hints);
  - the rules copy the client's quiz apps (`resources/QUİZ uçun namuna/*_Quiz_Uygulamasi.html`).
- **Report a problem:** `Linking.openURL('mailto:…')` with the details in the body; when no email app can open it, a sheet shows the text with Copy (expo-clipboard, already in the app).

**Tech Stack:** Expo SDK 58, React Native 0.88, expo-sqlite (user.db), Zustand + MMKV, react-native-reanimated (already in the app; card flip), expo-clipboard (already in the app), React Native `Linking` (email), i18next, Jest + RNTL, Maestro. **No new libraries, so no new development build.**

**Spec:** `docs/PLAN.md`:
- §3.1 screens 08–10, Q1–Q13, T4, T5;
- §3.2 flows 5–6;
- §3.3 states;
- §3.4 rows: Test builder, Questions, Scoring and results, Stats, Fiqh engines;
- §6 "User data stored on the phone";
- §7 risk 9;
- §8 Q2, Q9, Q14;
- §9 decisions 3, 7, 8, 9;
- §10 Phase 4.

Design: `TestBuilder.dc.html` (08), `Tab-Tests.dc.html` (T4), `Question.dc.html` (09), `Tab-Question.dc.html` (T5), `Result.dc.html` (10), `Home.dc.html` / `Tab-Home.dc.html` (stats, mistakes card), `Profile.dc.html` (weekly goal, stats), `Q-Boblar` (Q1), `Q-Test` (Q2), `Q-Natija` (Q4), `Q-Mashqlar` (Q5), `Q-Hisob` (Q7), `Q-Hukm` (Q8), `Q-Moslash` (Q9), `Q-Saralash` (Q10), `Q-TF` (Q11), `Q-Karta` (Q12), `Q-Musobaqa` (Q13).

## Owner's decisions for this phase (to confirm before Task 1)

- **No new libraries.** Email goes through the phone's own email app (`mailto:`). If a phone has no email app, the text is shown with a Copy button.
- **"Report a problem" address:**
  - until you give the admins' address, it uses the email on the "Who we are" page (the client's text);
  - one constant, `REPORT_EMAIL_FALLBACK`, changes it.
- **Google Play closed test** (Task 13) needs from you:
  - your personal Google Play developer account;
  - 12 testers' Gmail addresses;
  - **a web address for the privacy policy.** I write the policy text in 3 languages; it needs a public page, for example the madrasa's website or a free Google Sites page.

  The app work does not wait for these.
- **My calls** (from PLAN.md §8 Q9 and the client's apps; tell me if any is wrong):
  - "Solved" counts Quduri questions answered right at least once. "% correct" counts every saved answer, Quduri and fiqh.
  - A streak day = at least 1 question answered, or 2 minutes of reading. The week starts on Monday; the goal is 5 days.
  - "+X % vs previous" compares with the previous attempt of the same kind (Quduri, or the same fiqh chapter).
  - History lists past attempts (date, score, mode, time). Only the attempt just finished can be reviewed question by question.
  - Exam mode: no feedback until the end, and answers can be changed until Finish.
  - When time runs out, the test finishes by itself. Unanswered questions count as skipped.
  - The fiqh exercises follow the client's apps:
    - true / false mixes generated questions with the spreadsheets' true / false items;
    - flashcards in the exercises use the chapter's cards with Know / Again for that sitting only (the spaced-repetition schedule is Phase 5, in Resources);
    - the competition has 2–4 teams with 3 / 5 / 8 / 10 questions each.
  - Najasat has no calculation workshop: its first exercise is the rulings table (design Q8), as in the client's app.
  - Multiple-answer questions (design AR4) are not built: the content has none (PLAN.md §9.8).
- **Phase 2 leftovers taken here:**
  - Back leaves a test without asking (Task 4);
  - Quduri Start shows nothing on a loading error (Task 3);
  - "Test whole book" opens with nothing chosen (Task 3);
  - the fiqh Start label can promise more questions than it gives (Task 9);
  - the exercise tiles say "soon" only visually (Task 9 replaces them).

## Global Constraints

- `resources/` is read-only. Never delete files: move unused ones to `_unused/` (with their tests).
- **No new dependencies.** If one turns out to be needed: stop, explain why, and get the owner's OK (New Architecture + SDK 58), then `npx expo install`, then `npm run doctor`.
- No `any`, no empty `catch`. Errors go to `reportError(error, '<area>.<what>')`: `tests.save`, `tests.stats`, `tests.report`, `fiqh.exercise`, `reader.readingTime`.
- **No hard-coded UI text.** Every string goes through i18next with the same keys in `uz`, `tr`, `ar` (Uzbek in ö ğ ş ç). Content stays content:
  - question, option, explanation and hint text comes from `content.db`, `content/fiqh/*` or the engines;
  - engine text in Uzbek goes through `toNewUzbek`, and money through `localizeMoney`, both already in `questions.ts`.
- `<AppText>` / `<ArabicText>` only. Colours only from `colors.json` token classes (correct / wrong / missed / neutral for answers). Use start/end, never left/right. Numbers and "7 / 20" inside right-to-left text go through `isolate()`.
- Layout: `phone` < 768 pt, `tablet` ≥ 768 (rail), `wide` ≥ 1024 (three-column builder, exam map beside the question). On a phone the exam map is a bottom sheet (§9.3). Content is capped at `MAX_CONTENT_WIDTH`.
- Every screen handles **loading, empty, error, offline and locked** through `QueryView` / `StateView`:
  - locked volumes and chapters keep opening the paywall (Q2: volumes 2–4, Fasting, Najasat);
  - empty states cover no attempts yet, no mistakes, and "only unsolved" with nothing left.
- Every pressable has a role and a translated label (`expectEveryPressableLabelled`). Targets are ≥ 44 pt.
- **User data:**
  - only through `src/db/`; every write calls `notifyUserDataChanged()`;
  - times in ms since 1970; days as the phone's local date `YYYY-MM-DD`;
  - the schema changes only by adding migration 2, with sample rows in `migrations.test.ts`.
- The fiqh engines are called only through `src/features/fiqh/questions.ts` (it sets language and seed).
- Use `router.dismissTo(…)` for links into a tab from a pushed screen. Long lists (history, answers review) use `FlatList`.
- Speed is judged in release mode. Branch `phase-4-tests`, small commits, `npm run typecheck` before every commit. Ledger: `.superpowers/sdd/2026-12-07-phase-4-tests/progress.md`.

## Review Focus

1. **Leaving mid-test:**
   - the expected behaviour:
     - Back or the close button asks before discarding;
     - the app sent to the background keeps the exam clock true;
     - a finished test is saved exactly once, even when the result screen re-renders or is opened twice;
   - tests:
     - `ExamScreen.test.tsx` "Back asks before leaving" (Task 4);
     - `ResultScreen.test.tsx` "the attempt is saved once" (Task 5).
2. **Exam time running out while the app is in the background:**
   - the expected behaviour: on return, the exam finishes as timed out and the answers given so far are scored;
   - test: `practiceStore.test.ts` "an exam whose time ran out finishes on the next tick as timed out" (Task 4).
3. **Day boundaries:**
   - the expected behaviour:
     - answers just before and after midnight fall on two days;
     - a streak stays alive until the end of a day without activity;
     - a device clock set backwards breaks nothing;
   - test: `stats.test.ts` "streak counts back from yesterday when today has no activity yet" and "a day in the future is ignored" (Task 1).
4. **Nothing to ask:**
   - the expected behaviour:
     - "only unsolved" with every question solved, and "work on mistakes" with no mistakes, show an explanation and disable Start;
     - a session never starts with 0 questions;
   - tests:
     - `builder.test.ts` "only unsolved subtracts solved questions; all solved → Start disabled" (Task 3);
     - `HomeScreen.test.tsx` "no mistakes → the card says so and is not pressable" (Task 7).
5. **Arabic UI and the three languages:**
   - the expected behaviour:
     - the exam map, timers, team scoreboard and "7 / 20" mirror correctly;
     - every exercise opens with content in uz / tr / ar, with Uzbek in the new letters;
   - tests:
     - `ExamScreen.test.tsx` "Arabic: the map and counter read right to left" (Task 4);
     - `exercises.test.ts` "every exercise of every chapter builds in all three languages, Uzbek without oʻ gʻ" (Task 9).

---

### Task 1: Saved answers and statistics (`src/db/`, migration 2)

**Files:**
- Create: `src/db/attempts.ts`, `src/db/stats.ts`, `src/db/localDay.ts`
- Modify: `src/db/migrations.ts` (version 2), `src/db/userDb.ts` (doc comment)
- Test: `src/db/__tests__/migrations.test.ts` (sample rows v2), `src/db/__tests__/attempts.test.ts`, `src/db/__tests__/stats.test.ts`

**Interfaces — produces:** migration 2:
```sql
CREATE TABLE attempts (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('quduri','fiqh')),
  chapter TEXT,                          -- fiqh chapter, null for Quduri
  mode TEXT NOT NULL CHECK (mode IN ('practice','exam')),
  topic_ids TEXT NOT NULL,               -- JSON array, in the order chosen
  total INTEGER NOT NULL, correct INTEGER NOT NULL, wrong INTEGER NOT NULL, skipped INTEGER NOT NULL,
  percent INTEGER NOT NULL,
  time_limit_ms INTEGER, timed_out INTEGER NOT NULL DEFAULT 0,
  started_at INTEGER NOT NULL, finished_at INTEGER NOT NULL);
CREATE INDEX attempts_by_scope ON attempts (kind, chapter, finished_at);
CREATE TABLE question_stats (            -- Quduri questions only
  question_id TEXT PRIMARY KEY, topic_id TEXT NOT NULL,
  answered INTEGER NOT NULL, correct INTEGER NOT NULL,
  ever_correct INTEGER NOT NULL, last_correct INTEGER NOT NULL, last_answered_at INTEGER NOT NULL);
CREATE INDEX question_stats_by_topic ON question_stats (topic_id);
CREATE TABLE activity_days (
  day TEXT PRIMARY KEY,                  -- local date YYYY-MM-DD
  answered INTEGER NOT NULL DEFAULT 0, correct INTEGER NOT NULL DEFAULT 0,
  reading_ms INTEGER NOT NULL DEFAULT 0);
CREATE TABLE exercise_results (
  chapter TEXT NOT NULL, exercise TEXT NOT NULL,
  best INTEGER NOT NULL, last INTEGER NOT NULL, updated_at INTEGER NOT NULL,
  PRIMARY KEY (chapter, exercise));
```
- `localDay(ms: number): string` — the phone's local date.
- `type AnswerRecord = { questionId: string; topicId: string; source: 'quduri' | 'fiqh'; outcome: 'correct' | 'wrong' | 'skipped' }`.
- `type NewAttempt = { kind; chapter: FiqhChapter | null; mode; topicIds: string[]; total; correct; wrong; skipped; percent; timeLimitMs: number | null; timedOut: boolean; startedAt; finishedAt }`. `Attempt = NewAttempt & { id: string }`.
- `saveAttempt(db, attempt: NewAttempt, answers: readonly AnswerRecord[]): Promise<string>` does all of this in one transaction:
  - inserts the attempt;
  - Quduri answers that are not skipped update `question_stats`: answered +1, correct +1 if right, `ever_correct = max(…)`, `last_correct`;
  - adds the day's `answered` / `correct` (skipped answers count nowhere);
  - notifies.
- `listAttempts(db, { limit?: number }): Promise<Attempt[]>` (newest first).
- `lastAttempt(db, scope: { kind; chapter: FiqhChapter | null }): Promise<Attempt | null>`.
- `bestAttempt(db, scope): Promise<Attempt | null>` (highest percent, newest on a tie).
- `previousAttempt(db, scope, beforeId: string): Promise<Attempt | null>`.
- `solvedQuestionIds(db): Promise<Set<string>>` (`ever_correct = 1`).
- `solvedByTopic(db): Promise<Map<string, number>>`.
- `mistakeQuestionIds(db): Promise<string[]>` (`last_correct = 0`, newest first).
- `addReadingTime(db, ms: number, now = Date.now()): Promise<void>` (quiet: no notify, like the position saver).
- `saveExerciseResult(db, chapter, exercise: ExerciseKind, score: number)` (best = max).
- `exerciseResults(db, chapter): Promise<Map<ExerciseKind, { best; last }>>`.
- `type UserStats = { streak: number; solved: number; percent: number | null; lessonsRead: number; week: { day: string; active: boolean }[]; activeThisWeek: number }`.
- `userStats(db, now = Date.now()): Promise<UserStats>`:
  - a day is active when `answered ≥ 1` or `reading_ms ≥ 120 000`;
  - the streak counts back from today if today is active, else from yesterday;
  - days after today are ignored;
  - `week` runs Monday–Sunday of the current week;
  - `percent` = round(Σcorrect / Σanswered × 100), null when nothing has been answered;
  - `lessonsRead` = chapters with `max_progress ≥ READ_THRESHOLD` (0.95, `src/features/library/readingStatus.ts`).

- [ ] **Step 1: Failing tests:**
  - migration 2: a version-1 database with sample rows migrates and keeps them, and the new tables have the columns above.
  - `saveAttempt`:
    - right then wrong → `answered 2, correct 1, ever_correct 1, last_correct 0`;
    - a skipped answer changes no stats;
    - fiqh answers count in `activity_days`, not in `question_stats`;
    - one transaction (a failing insert leaves nothing).
  - Scope queries:
    - `previousAttempt` skips other kinds and chapters;
    - `bestAttempt` breaks a tie by recency.
  - `solvedByTopic` and `mistakeQuestionIds` follow Q9.
  - Streak:
    - active on 4, 5 and 6 Dec, read at noon on 7 Dec → streak 3 ("counts back from yesterday when today has no activity yet");
    - also active on 7 Dec → 4;
    - a gap on 5 Dec → 1;
    - a row dated 9 Dec when today is 7 Dec → ignored;
    - 119 999 ms of reading → not active, 120 000 → active.
  - `week` for Sunday 13 Dec 2026 runs from Mon 7 to Sun 13.
  - `percent` is null with no answers.
  - `exerciseResults` keeps the best.
- [ ] **Step 2–4:** `npx jest src/db` → FAIL; implement; → PASS; typecheck, lint.
- [ ] **Step 5: Commit** `feat(db): saved test attempts, question stats, active days`.

### Task 2: One session store for practice and exam

**Files:**
- Modify: `src/stores/practice.ts`, `src/features/practice/practice.ts` (`answerRecords`)
- Test: `src/stores/__tests__/practiceStore.test.ts` (new or extended), `src/features/practice/__tests__/practice.test.ts`

**Interfaces — produces:**
- `PracticeSession` gains these fields:
  - `id: string` (`newId()`);
  - `mode: 'practice' | 'exam'`;
  - `topicIds: string[]`;
  - `timeLimitMs: number | null`;
  - `flags: boolean[]`;
  - `timedOut: boolean`;
  - `savedAttemptId: string | null`.
- `startQuduri(questions, options: { mode; topicIds; timeLimitMs: number | null })`.
- `startFiqh(chapter, keys, count, lang, rng?, mode = 'practice')`.
- New actions:
  - `answer(option)`: practice keeps the first choice (as now); exam replaces the choice;
  - `goTo(index)`: exam only;
  - `toggleFlag()`;
  - `tick(now = Date.now())`: finishes an exam with `timedOut: true` once `now - startedAt ≥ timeLimitMs`;
  - `markSaved(attemptId)`.
- `choose` stays as an alias of `answer` for the existing screens.
- `remainingMs(session, now): number | null`.
- `answerRecords(session): AnswerRecord[]` (skipped = null answer).

- [ ] **Step 1: Failing tests:**
  - exam `answer(1)` then `answer(2)` keeps 2, while practice keeps 1;
  - `goTo(5)` in an exam moves the index and in practice does nothing;
  - `toggleFlag` twice → false;
  - `tick(startedAt + limit - 1)` keeps the exam running, and `tick(startedAt + limit)` finishes it with `timedOut` (**"an exam whose time ran out finishes on the next tick as timed out"**);
  - with no limit, `tick` never finishes;
  - `reviewMistakes` keeps the mode practice;
  - `answerRecords` marks unanswered questions skipped.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5: Commit** `feat(practice): sessions with exam mode, flags and a time limit`.

### Task 3: Test builder — only unsolved, exam mode, time limit (08, T4, AR2)

**Files:**
- Modify: `src/features/tests/builder.ts`, `useBuilder.ts`, `BuilderSettings.tsx` (phone + tablet), `TopicPicker.tsx` (solved counts), `VolumePicker.tsx`, `TestsScreen.tsx`, `src/features/library/` book page ("Test whole book" preselects the book's topics; the lesson row's "X / Y solved"), locales (`tests.*`)
- Test: `src/features/tests/__tests__/builder.test.ts`, `TestsScreen.test.tsx`, `src/features/library/__tests__/…` (book page)

**Interfaces:**
- Consumes `solvedQuestionIds`, `solvedByTopic` (Task 1) and `startQuduri` (Task 2).
- `BuilderState` gains `mode: 'practice' | 'exam'` and `timeLimit: 0 | 10 | 20 | 30` (minutes; 0 = none; shown only in exam mode).
- `availableQuestions(state, topics, solved?: ReadonlySet<string>, questionsByTopic?: …)`: subtracts solved questions when `onlyUnsolved` is on.
- `startCount` follows. `canStart(state, available)` is false at 0.
- The builder's Start draws from the topics' unsolved questions when the filter is on.
- Topic rows show "X / N solved".
- The Mode chooser offers Practice and Exam (no Soon tag); Time limit appears with Exam.
- A loading error on Start shows `StateView kind="error"` with Retry (Phase 2 leftover).
- `?volume=` from "Test whole book" selects every open topic of that volume (Phase 2 leftover).

- [ ] **Step 1: Failing tests:**
  - "only unsolved subtracts solved questions; all solved → Start disabled": a topic with 10 questions and 4 solved → 6 available; all solved → 0 and the label says why (`tests.allSolved`);
  - exam + 20 min → `startQuduri` gets `{ mode: 'exam', timeLimitMs: 1 200 000 }`;
  - the time limit is hidden in practice mode;
  - the book page shows "3 / 12 solved" for a lesson after saved answers;
  - "Test whole book" opens the builder with that volume's topics selected;
  - Start with a failing content read shows the error state with Retry;
  - Arabic: the builder mirrors;
  - labels.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5: Commit** `feat(tests): only unsolved, exam mode and time limit in the builder`.

### Task 4: Exam screen (T5; phone per §9.3)

**Files:**
- Create: `src/features/practice/ExamScreen.tsx`, `src/features/practice/QuestionMap.tsx`, `src/features/practice/useExamClock.ts`, `src/features/practice/LeaveTestSheet.tsx`
- Modify: `src/features/practice/PracticeScreen.tsx` (exam sessions → `ExamScreen`; Back / close asks through `LeaveTestSheet`), `app/practice/index.tsx`, locales (`exam.*`)
- Test: `src/features/practice/__tests__/ExamScreen.test.tsx`, `PracticeScreen.test.tsx`

**Interfaces:**
- Consumes the session store (Task 2).
- The header has the title (mode · books), the clock and Finish:
  - the clock counts down "12:48" with a limit, or counts up without one;
  - it is announced every minute, not every second;
  - it turns `wrong` colour under 1 minute.
- The body has the question number, the topic chip, "Come back later" (flag), the options (chosen = primary outline, no right/wrong) and the note "answers are shown at the end".
- Previous / Next at the bottom.
- The question map: a grid of numbers in four states (answered / current / unanswered / flagged, the design's legend). It is beside the question on `wide`, and a bottom sheet behind a "Questions" button otherwise. Tapping a number goes there.
- `useExamClock(session)` re-renders every second, calls `tick()`, and also ticks when the app returns to the foreground (AppState).
- Finish asks "N unanswered — finish?" and then calls `finish()`; time running out finishes by itself.
- Back (hardware or header) in practice or exam opens `LeaveTestSheet` ("Leave the test? Your answers are lost") with Leave / Keep going.

- [ ] **Step 1: Failing tests:**
  - an exam session renders the map with 20 numbers;
  - answering 3 marks them answered;
  - a flag marks the number;
  - tapping 12 shows question 12;
  - no correct / wrong state appears after answering;
  - Finish with 17 unanswered asks first, and confirm → `/practice/result`;
  - the clock with a 10-min limit at `startedAt + 9:59.5` shows "0:01"; at the limit the screen goes to the result, marked timed out;
  - AppState `active` after the limit passed → the result;
  - **"Back asks before leaving"** in both modes; Keep going stays;
  - phone: "Questions" opens the map sheet; wide: the map is inline;
  - **"Arabic: the map and counter read right to left"** (isolated "8 / 20"; the map's first number at the start edge);
  - labels.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5: Commit** `feat(practice): exam mode with timer, flags and question map`.

### Task 5: Results saved, compared and reviewed (10, Q4)

**Files:**
- Create: `src/features/practice/useSaveAttempt.ts`, `src/features/practice/AnswersList.tsx`, `src/features/practice/AnswersScreen.tsx`, `app/practice/answers.tsx`
- Modify: `src/features/practice/ResultScreen.tsx`, locales (`result.*`)
- Test: `src/features/practice/__tests__/ResultScreen.test.tsx`, `AnswersScreen.test.tsx`

**Interfaces:**
- Consumes `saveAttempt`, `previousAttempt` (Task 1) and `answerRecords` / `markSaved` (Task 2).
- `useSaveAttempt(session)`: when `finishedAt` is set and `savedAttemptId` is null, it calls `saveAttempt` once. A module-level set of session IDs guards against two mounts. On failure: `reportError(…, 'tests.save')` and a quiet "not saved" line.
- The result adds:
  - "+X % vs previous" / "−X %" / nothing when there is no previous attempt;
  - the mode (Practice / Exam) and "time ran out" for a timed-out exam;
  - a list of wrong answers (`AnswersList`: question, "Your answer", "Right answer", explanation; the first 2, then "Show N more"), as Q-Natija;
  - for an exam, a button "See all answers" → `/practice/answers` (`FlatList`: every question with its options marked correct / wrong / missed, and "Read in book" where there is a passage).
- Fiqh: "Review the table" on a weak topic → the chapter's Tables page (already linked by Phase 2's "Review"); "New questions" starts the same chapter test again.

- [ ] **Step 1: Failing tests:**
  - **"the attempt is saved once"**: rendering the result twice and re-rendering → one row in `attempts`;
  - a second attempt at 80 % after one at 70 % shows "+10 %";
  - the first attempt shows no comparison;
  - a fiqh result lists its wrong answers with the right answer and explanation, "Show 2 more" reveals the rest;
  - an exam result has "See all answers" and that screen marks a missed right option;
  - "time ran out" shows for a timed-out exam;
  - a save failure reports `tests.save` and the result still shows;
  - labels.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5: Commit** `feat(practice): results saved, compared with the previous attempt, answers reviewed`.

### Task 6: Statistics on Home and Profile, reading time, history

**Files:**
- Create: `src/features/stats/useUserStats.ts`, `src/features/stats/HistoryScreen.tsx`, `app/history.tsx`, `src/features/reader/useReadingTimer.ts`
- Modify: `src/features/home/StatsRow.tsx`, `WeeklyGoalCard.tsx` (no Soon tag; real week dots and streak chip), `src/features/profile/ProfileScreen.tsx` (stats row: solved, % correct, lessons read; "Results history" row → `/history`), `src/features/reader/ReaderScreen.tsx` (uses the timer), `src/navigation/AppStack.tsx` (`history` in `STACK_SCREENS`), locales (`stats.*`, `history.*`)
- Test: `src/features/home/__tests__/HomeScreen.test.tsx`, `src/features/profile/__tests__/ProfileScreen.test.tsx`, `src/features/stats/__tests__/HistoryScreen.test.tsx`, `src/features/reader/__tests__/useReadingTimer.test.tsx`

**Interfaces:**
- Consumes `userStats`, `listAttempts`, `addReadingTime` (Task 1).
- `useUserStats(): QueryState<UserStats>` (`useUserQuery('stats', userStats)`).
- `useReadingTimer(active: boolean)` adds the time spent with the reader open and the app in the foreground:
  - every 30 s, on leaving the reader and on going to the background;
  - at most 60 s per piece, so a phone left open on the table does not count hours.
- The history list:
  - each row shows the date, Quduri / fiqh chapter name, mode, score %, "16 / 20" and the time;
  - empty → `StateView kind="empty"` with "Start a test";
  - tapping does nothing (my call above).
- The Home stats lose the "saved from the next update" line.

- [ ] **Step 1: Failing tests:**
  - with 2 saved attempts and active days 6–7 Dec, Home shows a streak of 2, solved = distinct right Quduri questions, and % correct;
  - with no data: "0", "0", "—";
  - Profile shows lessons read (a chapter at 0.96 counts, 0.94 does not) and the weekly goal "2 / 5" with today's dot;
  - the reading timer:
    - 70 s in the foreground saves 60 s at most per piece;
    - the background stops it;
    - unmounting flushes;
  - history lists newest first; empty state;
  - labels.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5: Commit** `feat(stats): streak, weekly goal, solved and history from saved results`.

### Task 7: Work on mistakes (Home card, tablet quick action)

**Files:**
- Modify: `src/features/home/HomeScreen.tsx` (the "Topic test — review N wrong questions" card), `QuickActions.tsx` (no Soon tag), `src/features/tests/useBuilder.ts` or a new `src/features/practice/startMistakes.ts`, locales
- Test: `src/features/home/__tests__/HomeScreen.test.tsx`, `src/features/practice/__tests__/startMistakes.test.ts`

**Interfaces:**
- Consumes `mistakeQuestionIds` (Task 1) and `startQuduri` (Task 2).
- `startMistakes(db, contentDb, lang, premium): Promise<number>` starts a practice of up to 20 mistakes from open volumes (locked volumes are left out), and returns how many.
- The card reads "Review N wrong questions". With N = 0 it reads "No mistakes to review" and is not pressable. It is shown only when at least one attempt exists; otherwise the existing "Topic test" card stays.

- [ ] **Step 1: Failing tests:**
  - after an attempt with 3 wrong answers the card says 3, and pressing it opens `/practice` with those 3 questions;
  - answering one right again → the card says 2;
  - **"no mistakes → the card says so and is not pressable"**;
  - a mistake from volume 2 without Premium is not offered;
  - tablet quick action does the same;
  - labels.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5: Commit** `feat(tests): work on mistakes from Home`.

### Task 8: Report a problem

**Files:**
- Create: `src/features/report/reportProblem.ts`, `src/features/report/ReportButton.tsx`, `src/features/report/ReportFallbackSheet.tsx`
- Modify: `PracticeScreen.tsx`, `ExamScreen.tsx`, `AnswersScreen.tsx` (button on each question), locales (`report.*`)
- Test: `src/features/report/__tests__/reportProblem.test.ts`, `ReportButton.test.tsx`

**Interfaces:**
- `REPORT_EMAIL_FALLBACK` is null; the address is the "Who we are" email from `useAbout()` (`parts.contacts.email`) until the owner confirms one.
- `reportText(question: PracticeQuestion, ctx: { chosen: number | null; lang; appVersion; details: QuestionDetails | null }): { subject: string; body: string }`, translated through i18next. The body has:
  - question ID;
  - for Quduri: volume and number (from `content.db`'s question row);
  - for fiqh: the chapter and topic;
  - topic;
  - the question and the options lettered A–D in the user's language (plain text);
  - the right answer;
  - the user's answer (or "not answered");
  - app version and platform;
  - an empty line "Your message:".
- `openReport(to, text): Promise<'opened' | 'fallback'>` tries `Linking.canOpenURL` / `openURL('mailto:<to>?subject=…&body=…')` (encoded); otherwise returns `'fallback'` and the button shows `ReportFallbackSheet` (the address, the text, Copy).
- In an exam the button does not reveal the right answer: the body says "(exam: not shown)" until the exam has finished.

- [ ] **Step 1: Failing tests:**
  - `reportText` for a Quduri question contains its ID, "2-jild, 57-savol", the 4 lettered options, the right answer and the chosen one;
  - Arabic UI → Arabic labels;
  - a fiqh question names the chapter and topic;
  - an exam in progress hides the right answer;
  - the mailto URL encodes `&`, `#` and Arabic;
  - `canOpenURL` false → the fallback sheet with Copy (`Clipboard.setStringAsync` called with the body);
  - labels.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5: Commit** `feat(report): report a problem on every question by email`.

### Task 9: Fiqh chapters — saved results, exercise data, workshop and rulings table (Q1, Q2, Q5, Q7, Q8)

**Files:**
- Create:
  - `src/features/fiqh/exercises/data.ts`;
  - `src/features/fiqh/exercises/ExerciseScreen.tsx` (shell: chapter header, back to Exercises, `QueryView`, locked → paywall);
  - `WorkshopExercise.tsx`, `workshop.ts`, `RulingsExercise.tsx`;
  - `app/fiqh/[chapter]/exercise/[kind].tsx`.
- Modify: `src/features/fiqh/questions.ts` (`workshopProblem`, `hintFor`, `rulingsSets`), `ExercisesScreen.tsx` (tiles open the exercises; Najasat's first tile = Rulings table; best result under each tile), `ChapterTestScreen.tsx` (real "Last result" with "View" → history; Start label = the real count, Phase 2 leftover), `src/features/tests/FiqhChapterList.tsx` (best score per chapter), locales (`fiqh.exercise.*`, workshop animal names from the client's `TERMS` in three languages)
- Test: `src/features/fiqh/exercises/__tests__/exercises.test.ts`, `workshop.test.ts`, `WorkshopExercise.test.tsx`, `RulingsExercise.test.tsx`, `src/features/fiqh/__tests__/ChapterTestScreen.test.tsx`, `ExercisesScreen.test.tsx`

**Interfaces:**
- `type ExerciseKind = 'workshop' | 'rulings' | 'matching' | 'sorting' | 'truefalse' | 'flashcards' | 'competition'`.
- `exercisesOf(chapter): ExerciseKind[]`:
  - Zakat and Fasting: workshop, matching, sorting, truefalse, flashcards, competition;
  - Najasat: rulings in place of workshop.
- `type Workshop = { type: 'herd'; keys: string[]; solutions: Record<string, number>[] } | { type: 'num'; value: number | null; unit: string }`.
- `workshopProblem(chapter, category, lang, rng): { question: GeneratedQuestion; work: Workshop }` asks the engine until it returns `work`. The categories with work are Zakat (all 6) and Fasting (`ozur`, `mesail`).
- `checkWorkshop(work, answer: { counts: Record<string, number> } | { value: string; none: boolean }): boolean` uses the client's rule:
  - herd: any solution equal on every key;
  - num: `value === null` ⇒ "none" chosen; otherwise |v − value| < 0.011, with comma decimals accepted.
- `hintFor(chapter, category, lang): string` (engine `UI[lang].hints[category]`, Uzbek converted).
- `rulingsSets(lang): { name; items: { word; icon; why; groups: { imam; options: string[]; answer: number }[] }[] }[]` (Najasat `matrixSets`).
- Workshop screen (Q7):
  - category chips (one at a time) and the problem;
  - herd: a −/+ counter per animal (`fiqh.exercise.animals.<key>`);
  - num: a number field with the unit and a "No zakat / none" chip;
  - Check, Hint, Show solution, New problem;
  - solved → the explanation.
- Rulings screen (Q8):
  - set chips, then for each issue one row of options per imam;
  - a wrong tap marks it and stays open; a right one locks it;
  - "Show basis" reveals `why`;
  - a progress line.
- Exercise results: workshop = problems solved in the sitting; rulings = rulings right. Saved with `saveExerciseResult` when the screen closes.

- [ ] **Step 1: Failing tests:**
  - **"every exercise of every chapter builds in all three languages, Uzbek without oʻ gʻ"** (data for each `exercisesOf` entry, uz / tr / ar, no old letters in uz);
  - `checkWorkshop` with the client's examples: 35 camels → 1 Bint maxoz right, 1 Bint labun wrong; `value: null` needs "none"; "12,5" equals 12.5;
  - the workshop screen: + / − counters, Check right → explanation, Hint shows the category's hint;
  - Najasat's exercises list starts with the Rulings table;
  - rulings: a wrong option is marked, the right one locks, the basis is shown;
  - the chapter test shows the last result "16 / 20" after a saved fiqh attempt, and Start says the real count;
  - the chapters list shows the best score;
  - a locked chapter's exercise opens the paywall;
  - labels.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5: Commit** `feat(fiqh): saved chapter results, calculation workshop and rulings table`.

### Task 10: Matching and sorting (Q9, Q10)

**Files:**
- Create: `src/features/fiqh/exercises/MatchingExercise.tsx`, `matching.ts`, `SortingExercise.tsx`, `sorting.ts`
- Modify: `data.ts` (sets from `content/fiqh/<chapter>/matching.json` and `sorting.json` grouped by `set`), locales
- Test: `src/features/fiqh/exercises/__tests__/matching.test.ts`, `sorting.test.ts`, `MatchingExercise.test.tsx`, `SortingExercise.test.tsx`

**Interfaces:**
- `matchingSets(chapter, lang): { name; pairs: { id; left; right }[] }[]`.
- `sortingSets(chapter, lang): { name; bins: string[]; items: { id; text; bin: number }[] }[]`. Bins are the set's distinct `group` values in first-seen order; Fasting has 3-bin sets.
- Matching state (`matching.ts`, pure):
  - `{ left: string[]; right: string[] (shuffled); selected: string | null; done: Set<string>; mistakes: number }`;
  - `pickLeft`, `pickRight` (right pair → done; wrong → mistakes +1, selection cleared);
  - `reshuffle`.
- Matching screen: set chips, help line, "✓ 3 / 6 matched · ✗ 1 mistake", two columns of tappable cards, "Reshuffle". A finished set shows "All matched" or "Flawless".
- Sorting state: items shuffled, one card at a time, `choose(bin)` → log ✓ / ✗ with the right bin, `left`.
- Sorting screen: set chips, "✓ ok · ✗ bad · Left: N", the card, one button per bin, the log. Finished → summary.
- Results: matching = sets finished without mistakes; sorting = % right in the last set.

- [ ] **Step 1: Failing tests:**
  - every chapter has at least one set in each language, and pairs / items keep their IDs across languages;
  - matching: wrong pick +1 mistake and no pair, right pick → done, all done → finished, reshuffle keeps done pairs;
  - sorting: a Fasting set has 3 bins, the wrong bin logs ✗ with the right bin, `left` counts down;
  - screens drive the state; Arabic mirrors (columns swap sides);
  - labels.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5: Commit** `feat(fiqh): matching and sorting exercises`.

### Task 11: True / false and flashcards (Q11, Q12)

**Files:**
- Create: `src/features/fiqh/exercises/TrueFalseExercise.tsx`, `trueFalse.ts`, `FlashcardsExercise.tsx`, `flashcards.ts`
- Modify: `data.ts`, locales
- Test: `src/features/fiqh/exercises/__tests__/trueFalse.test.ts`, `flashcards.test.ts`, `TrueFalseExercise.test.tsx`, `FlashcardsExercise.test.tsx`

**Interfaces:**
- `trueFalseItem(chapter, lang, rng): { question: RichText; proposed: RichText; isTrue: boolean; right: RichText; explanation: RichText; topic }`. It follows the client's `tfItem`: a generated or fixed question with a coin flip between its right option and a random wrong one. Where `truefalse.json` exists (Zakat, Najasat), one item in three comes from it.
- Round state: 60 s; right → score +1, streak +1, best streak kept; wrong → streak 0, −3 s, the item goes to the missed list; it ends at 0.
- The clock uses `Date.now()` differences, like the exam.
- The screen:
  - Start screen with help, then the round: time, score, streak, topic, question, "Proposed answer: …", True / False;
  - the end: score, best streak, Play again, the missed items with the right answer and explanation;
  - the best round score is saved.
- `flashcardDeck(chapter, lang, categories?: string[]): { id; topic; icon; front; back; explanation }[]` from `flashcards.json`.
- Cards state: index, flipped, known count, `again` (moves the card to the end), `know`, `shuffle`, category chips.
- The flip uses a Reanimated rotation. With reduced motion on, it is an instant swap.
- "12 / 36 · 4 known". Saved result = cards known in the sitting.

- [ ] **Step 1: Failing tests:**
  - with a seeded rng, `trueFalseItem` gives both true and false items over 20 draws and never an empty proposed text;
  - in a Fasting round no fixed items are drawn (none exist);
  - the round:
    - wrong costs 3 s;
    - at 0 s the round ends;
    - the best streak is kept;
    - missed items are listed;
  - flashcards:
    - Again puts the card at the end;
    - Know counts;
    - category chips filter;
    - shuffle keeps the count;
    - the flip shows the back;
  - labels.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5: Commit** `feat(fiqh): true / false round and flashcards`.

### Task 12: Class competition (Q13)

**Files:**
- Create: `src/features/fiqh/exercises/CompetitionExercise.tsx`, `competition.ts`
- Modify: locales
- Test: `src/features/fiqh/exercises/__tests__/competition.test.ts`, `CompetitionExercise.test.tsx`

**Interfaces:**
- Setup: teams 2 / 3 / 4, questions per team 3 / 5 / 8 / 10 (Q13's "15 questions" = 3 × 5), topic chips (at least one).
- Questions come from `fiqhPracticeQuestions(chapter, keys, lang, teams × perTeam, rng)`.
- State: `{ questions; index; points: number[]; answered: number | null }`. The team whose turn it is = `index % teams`. A right answer gives that team +1. Feedback shows the right option and the explanation. "To team N" moves on.
- The end shows the winner, or "Tie" when the highest score is shared, the scoreboard, Play again and Back.
- Team colours come from `colors.json` tokens (primary, blue, red, accent); no hex.
- Nothing is saved (a class game, not the user's own result).

- [ ] **Step 1: Failing tests:**
  - 3 teams × 5 → 15 questions;
  - turns go 1, 2, 3, 1…;
  - a right answer scores for the current team only;
  - a tie is reported as a tie;
  - Start is disabled with no topic;
  - the scoreboard mirrors in Arabic;
  - labels.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5: Commit** `feat(fiqh): class competition`.

### Task 13: Google Play closed test kit, Maestro flow, docs, phase end

**Files:**
- Create:
  - `docs/play/store-listing.md` (name, short and full description in uz / tr / ar; screenshot list);
  - `docs/play/privacy-policy.md` (uz / tr / ar: no account, no server, data stays on the phone, crash reports through Sentry, purchases through Google Play from Phase 6);
  - `docs/play/data-safety.md` (the form's answers);
  - `docs/play/content-rating.md`;
  - `docs/play/closed-test.md` (step-by-step for the owner);
  - `e2e/test.yaml`.
- Modify: `package.json` (`"e2e:test": "maestro test e2e/test.yaml"`), `e2e/README.md`, `AGENTS.md`, `docs/PLAN.md`, `docs/PROGRESS.md`

- [ ] **Step 1: Maestro "take test → see result":** Tests → volume 1 → first topic → 10 → Start → answer every question (tap the first option, Next) → the result shows "10 ta savoldan" → Close → Home's streak shows 1. Run `npm run e2e:test`, `npm run e2e` and `npm run e2e:reader` on the phone and on the tablet emulator held upright.
- [ ] **Step 2: Emulator checks** (phone and tablet; uz and ar; light and dark):
  - a practice test, then an exam with a 10-min limit: send the app to the background past the limit and return → the result;
  - only unsolved; work on mistakes; history; the streak after 2 minutes of reading;
  - Report a problem opens Gmail with the text;
  - every fiqh exercise in all three chapters, in uz, tr and ar;
  - iPhone simulator: the same essentials.
- [ ] **Step 3: Closed-test kit:**
  - the listing texts, privacy policy, Data safety and content-rating answers, checked against Play Console's current forms;
  - a production Android build (`npx eas-cli@latest build --profile production --platform android --non-interactive`, AAB) for the first manual upload;
  - `closed-test.md` walks the owner through creating the app, the listing, the closed track, uploading the AAB, adding the 12 testers and sharing the opt-in link.
  - **Gate:** the owner's account, testers and privacy-policy page. Without them, the kit is ready and the "closed test live" item stays open.
- [ ] **Step 4: Docs:**
  - `AGENTS.md`: architecture (`src/db/` attempts/stats, `src/features/stats`, `src/features/report`, `src/features/fiqh/exercises`), commands, gotchas;
  - `docs/PLAN.md`: Phase 4 status, §6 user data as built;
  - `docs/PROGRESS.md`: what exists, device checks, the closed-test state.
- [ ] **Step 5: Full checks:** `npm run typecheck && npm run lint && npm run format:check && npm test && npm run content:check && npm run doctor`, `npm run reader:build` with no diff, `npx expo export --platform ios` and `--platform android`; a **preview build** for the owner's phone.
- [ ] **Step 6:** summary for the owner. First what the build shows and what it doesn't, then how to test on the phone, what to try in each language, and my calls to confirm. **Stop for review.**
