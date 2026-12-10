# Phase 5 — Resources Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The Resources tab becomes a place to study. The three fiqh chapters' flashcards get a review schedule ("Review N today", 1 / 3 / 7 / 21 days), a study screen, and per-deck counts. The tables and the card of the day stay as they are, cleaned up to the design. Dictionary and Summaries stay hidden.

**Architecture:**
- **What already exists (reuse, don't rebuild):** the Resources tab (`src/features/resources/ResourcesScreen.tsx`) with the card of the day (`cardOfTheDay.ts`), the deck list and the table rows that open `/fiqh/<chapter>/tables`; the memory-cards exercise (`src/features/fiqh/exercises/FlashcardsExercise.tsx`, `flashcards.ts`), which is free practice for one sitting.
- **Saved schedule (`src/db/flashcards.ts`, user.db migration 4):** one row per studied card: its step, the day it is next due, the day it was first and last studied. Written only through typed functions; the db layer never announces changes (Phase 4 ruling), the screen does.
- **Schedule rules are pure functions (`src/features/flashcards/schedule.ts`):** `nextReview` (Again → tomorrow; Know → 3, then 7, then 21 days) and `todayPlan` (due cards, then up to 10 new cards per deck per day). Unit-tested over several days with fake dates.
- **One study screen (`/flashcards`, optional `?chapter=`):** takes a snapshot of today's pile when it opens, saves every answer at once without announcing it, and announces once when it closes or the app goes to the background (Phase 4 rule: never per tap). It reuses the exercise's card, extracted into `FlashcardCard`.
- **One hook (`useFlashcardPlan`)** gives the Resources tab, the study screen and the tablet Home shortcut the same decks, saved reviews and today's plan. "Today" is the phone's local date, read again when the app comes back to the front or the screen is focused.

**Tech Stack:** Expo SDK 58, React Native 0.88, expo-sqlite (user.db), React Native `Animated` (card flip, already used), i18next, Jest + RNTL, Maestro. **No new libraries, so no new development build.**

**Spec:** `docs/PLAN.md` §3.1 screen 12 and T1, §3.4 rows "Flashcards" and "Term of the day", §6 "User data stored on the phone", §8 Q2, Q4, Q10, §10 Phase 5. Design: `Resources.dc.html` (12), `Q-Karta.dc.html` (Q12), `Tab-Home.dc.html` (T1 quick actions). Review leftovers: `docs/reviews/2026-12-08-review.md` "Minor — left for later" → "Resources" design details, T8, and T4 for the tables screen.

## Owner's decisions for this phase (my calls, listed in the end-of-phase summary)

- **Schedule (Q10):** Again → the card comes back tomorrow and starts over. Know → 3 days, the next Know 7 days, then 21 days, then every 21 days.
- **New cards per day:** at most **10 new cards per chapter deck per day** (a free user sees 10 Zakat cards a day; Premium up to 30). Without a limit the first day would say "Review 107".
- **"Review N today"** = cards due today + today's new cards. The bar beside it = cards studied today / (studied today + still to do), like the design's "8 / 20".
- **In the study screen Again takes the card out of today's pile** (it comes back tomorrow). The chapter exercise "Memory cards" keeps the client's rule (Again sends the card to the end of the pile) and does **not** change the schedule: it stays free practice.
- **Deck rows open that chapter's review.** When today's cards are done there, "Practise all cards" opens the chapter exercise.
- **Locked decks don't count**, but their saved schedule is kept (it counts again once Premium is on).
- **Card of the day:** unchanged (one card from the free decks per day, going through all of them).
- **Tablet Home's flashcards shortcut** says "Review N today" (design T1) and opens the review; when nothing is left it opens Resources.
- **Export / import (Phase 7)** must include the schedule table: noted in PLAN.md.

## Global Constraints

- `resources/` is read-only; `content/` is never edited by hand; the client's fiqh engines are not changed. Never delete files: move unused ones to `_unused/` (with their tests).
- **No new dependencies.** If one turns out to be needed: stop and get the owner's OK first.
- No `any`, no empty `catch`. Errors go to `reportError(error, '<area>.<what>')`: `flashcards.save`, `flashcards.load`.
- **No hard-coded UI text.** Same keys in `uz`, `tr`, `ar` (Uzbek in ö ğ ş ç; Turkish and Arabic drafted by me for the client to proofread). Every Arabic string with two numbers around a slash is wrapped in `⁨ … ⁩`; in code, numbers like "8 / 20" go through `isolate()`.
- `<AppText>` / `<ArabicText>` only; colours only from token classes (`colorsFor(scheme)` for raw values); start / end, never left / right.
- Every screen: loading and error through `QueryView`; empty, locked and offline through `StateView` (everything here works offline). Every pressable has a label; tests call `expectEveryPressableLabelled(screen)`.
- user.db changes only through a new migration (version 4), with sample rows in `src/db/__tests__/migrations.test.ts`.
- Saving announces a user-data change once per study sitting (on leaving or going to the background), never per tap.
- Test first: write the test, watch it fail, make it pass. Commit after each task (small commits, clear messages).
- Ledger: `.superpowers/sdd/2026-12-10-phase-5-resources/progress.md` (git-ignored).

## Review Focus

- **Midnight passes while the app is open or in the background:** coming back to the app (or to the tab) must show the new day's count, not yesterday's. → Task 3, `useToday` test.
- **A content update removes or renames a card:** saved rows for unknown cards are ignored, never counted or shown. → Task 2, `todayPlan` test.
- **Double tap on Know or Again:** one save and one step forward, never two. → Task 3, screen test.
- **Leaving mid-way (Back, swipe the app away):** answers already given stay saved, and Resources shows the new count on return. → Task 3, screen test (answers saved before leaving; one announcement on unmount).
- **Premium switched off after studying a Premium deck:** that deck's cards are neither counted nor shown; Zakat still is. → Task 3, `useFlashcardPlan` test.

---

### Task 1: Saved flashcard schedule (user.db version 4)

**Files:**
- Modify: `src/db/migrations.ts` (add version 4)
- Create: `src/db/flashcards.ts`
- Test: `src/db/__tests__/flashcards.test.ts`, `src/db/__tests__/migrations.test.ts` (sample rows for version 4)

**Interfaces:**
- Produces:
  - `type CardReview = { cardId: string; chapter: FiqhChapter; step: number; dueDay: string; firstDay: string; lastDay: string }` (days are local `YYYY-MM-DD`, from `localDay`)
  - `listCardReviews(db: UserDb): Promise<CardReview[]>` — rows with an unknown chapter or a negative step are left out (another app version)
  - `saveCardReview(db: UserDb, review: CardReview, now: number): Promise<void>` — insert or replace by `cardId`

- [ ] **Step 1: Write the failing tests**
  - `flashcards.test.ts`: `saveCardReview` then `listCardReviews` returns the same review; saving the same `cardId` again replaces it (one row); a row with `chapter = 'other'` written by SQL is left out.
  - `migrations.test.ts`: a version-3 database with sample rows upgrades to 4 and keeps its attempts; a `flashcard_reviews` sample row inserts at version 4.
- [ ] **Step 2: Run** `npx jest src/db` — expected FAIL (no module `../flashcards`, no table).
- [ ] **Step 3: Implement.** Migration 4:

```sql
CREATE TABLE flashcard_reviews (
  card_id TEXT PRIMARY KEY,         -- the content's permanent card ID
  chapter TEXT NOT NULL,            -- zakat / najasat / fasting
  step INTEGER NOT NULL,            -- "Know" answers in a row (0 after "Again")
  due_day TEXT NOT NULL,            -- local date the card is next due, YYYY-MM-DD
  first_day TEXT NOT NULL,          -- local date it was first studied (the daily new-card limit)
  last_day TEXT NOT NULL,           -- local date it was last studied ("studied today")
  updated_at INTEGER NOT NULL
);
```

  Then `src/db/flashcards.ts` with the two functions (`INSERT OR REPLACE`, columns aliased to the type's names, `FiqhChapterSchema.safeParse` for the chapter).
- [ ] **Step 4: Run** `npx jest src/db` — expected PASS.
- [ ] **Step 5: Commit** `feat(flashcards): user.db version 4 keeps each card's review schedule`.

### Task 2: Schedule rules and today's plan

**Files:**
- Create: `src/features/flashcards/schedule.ts`
- Test: `src/features/flashcards/__tests__/schedule.test.ts`

**Interfaces:**
- Consumes: `CardReview` (Task 1); `Deck` from `src/features/resources/cardOfTheDay.ts`; `addDays` from `src/db/localDay.ts`.
- Produces:
  - `KNOW_DAYS = [3, 7, 21] as const`, `NEW_CARDS_PER_DECK = 10`
  - `type Answer = 'know' | 'again'`
  - `nextReview(previous: CardReview | null, card: { id: string; chapter: FiqhChapter }, answer: Answer, today: string): CardReview`
    - again → `step 0`, `dueDay = addDays(today, 1)`; know → `dueDay = addDays(today, KNOW_DAYS[min(step, 2)])`, `step + 1`; `firstDay` kept (today when new); `lastDay = today`.
  - `type PlannedCard = { chapter: FiqhChapter; card: FiqhFlashcard }`
  - `type TodayPlan = { queue: PlannedCard[]; done: number; total: number }`
  - `todayPlan(decks: readonly Deck[], reviews: readonly CardReview[], today: string): TodayPlan`
    - only unlocked decks; reviews of cards not in an open deck are ignored;
    - `done` = reviews with `lastDay === today`;
    - queue = due cards (`dueDay <= today` and not studied today), oldest due first, then deck order; then each deck's never-studied cards in content order, at most `NEW_CARDS_PER_DECK` minus the deck's cards with `firstDay === today`;
    - `total = done + queue.length`.

- [ ] **Step 1: Write the failing tests** (decks built in the test: Zakat 42 cards, Najasat 29, with ids `z-01…`):
  - `nextReview`: new + know → due in 3 days, step 1; then know → 7, then 21, then 21 again; again at step 3 → due tomorrow, step 0, `firstDay` unchanged.
  - **Several days with fake dates** (`today = '2026-12-10'`, then `addDays`): day 1 Zakat open only → queue 10, done 0; answer 7 Know + 3 Again with `nextReview` → queue 0, done 10, total 10. Day 2 → the 3 Again cards + 10 new = 13. Day 4 (`+3`) → the 7 Know cards are due again, plus 10 new (if day 2 and 3 were skipped). After all 42 have been seen and answered Know, a day with nothing due → queue 0, done 0.
  - Across a month boundary and a daylight-saving date (`'2026-03-28'` → `'2026-03-31'`) the due day is right.
  - A locked deck adds nothing; a review whose `cardId` is not in any deck is not counted in `done`.
  - Per-deck plans add up: `todayPlan([zakat])` queue + `todayPlan([najasat])` queue = `todayPlan([zakat, najasat])` queue length.
- [ ] **Step 2: Run** `npx jest src/features/flashcards` — expected FAIL (no module).
- [ ] **Step 3: Implement** `schedule.ts` as specified above.
- [ ] **Step 4: Run** `npx jest src/features/flashcards` — expected PASS.
- [ ] **Step 5: Commit** `feat(flashcards): review schedule (1 / 3 / 7 / 21 days) and today's pile`.

### Task 3: The study screen (`/flashcards`)

**Files:**
- Create: `src/features/fiqh/exercises/FlashcardCard.tsx` (the card face, flip and its animation, moved out of `FlashcardsExercise.tsx`)
- Modify: `src/features/fiqh/exercises/FlashcardsExercise.tsx` (uses `FlashcardCard`; behaviour unchanged)
- Create: `src/features/flashcards/useToday.ts`, `src/features/flashcards/decks.ts`, `src/features/flashcards/useFlashcardPlan.ts`, `src/features/flashcards/FlashcardReviewScreen.tsx`, `app/flashcards.tsx`
- Modify: `src/navigation/AppStack.tsx` (`{ name: 'flashcards' }` in `STACK_SCREENS`), `src/lib/i18n/locales/{uz,tr,ar}.json` (`flashcards.*`)
- Test: `src/features/flashcards/__tests__/useToday.test.tsx`, `useFlashcardPlan.test.tsx`, `FlashcardReviewScreen.test.tsx`; existing `FlashcardsExercise.test.tsx` must still pass unchanged.

**Interfaces:**
- Consumes: Tasks 1–2; `canAccess`, `usePremium`; `useUserQuery`, `notifyUserDataChanged`; `flashcardDeck` (`fiqh/exercises/flashcards.ts`); `ChapterAccess` (`fiqh/ChapterPage.tsx`); `FIQH_ORDER`.
- Produces:
  - `FlashcardCard({ card, flipped, onFlip }: { card: Flashcard; flipped: boolean; onFlip: () => void })`
  - `useToday(): string` — `localDay(Date.now())`, read again when the app becomes `active` and when the screen gains focus
  - `loadDecks(db: ContentDb): Promise<{ access: Access; decks: { chapter: FiqhChapter; cards: FiqhFlashcard[] }[] }>` — the decks listed in `resources-tab.json`, in `FIQH_ORDER` (moved from `ResourcesScreen.loadResources`)
  - `useFlashcardPlan(chapter?: FiqhChapter): QueryState<{ decks: Deck[]; reviews: CardReview[]; plan: TodayPlan }>` — `decks` = every deck with `locked` set (one chapter only when given); `plan` from the open ones
  - Route `/flashcards` with optional `chapter` param.

- [ ] **Step 1: Write the failing tests**
  - `useToday`: with `jest.useFakeTimers({ now: new Date(2026, 11, 10, 23, 59) })`, it returns `'2026-12-10'`; set the clock to the next day and fire AppState `change` → `'active'`: it returns `'2026-12-11'`.
  - `useFlashcardPlan` (fixture content.db, memory user.db): free → only Zakat open, queue 1 (fixture has one card per deck); with `useDevPremium` on → queue 3; a saved Najasat review due today, Premium off → not counted.
  - `FlashcardReviewScreen` (`renderRoutes` with `flashcards`, `resources`, `fiqh/[chapter]/exercise/[kind]`):
    - shows "1 / …" progress and the Zakat card's front; tapping the card shows the back (`Orqa`);
    - Know saves a row with `step 1` due in 3 days (read with `listCardReviews`), then the done state ("today's cards are done") shows;
    - two quick presses of Know save one row with `step 1` (busy guard);
    - leaving the screen (unmount) announces one change (`useUserDataVersion` goes up by 1), and none per answer;
    - `?chapter=najasat` without Premium shows the locked state; `?chapter=nope` shows the not-found state with Back;
    - `?chapter=zakat` done state has "Practise all cards" → `/fiqh/zakat/exercise/flashcards`;
    - renders in `ar` and `tr` (the card's Arabic / Turkish front shows); `expectEveryPressableLabelled(screen)`.
- [ ] **Step 2: Run** `npx jest src/features/flashcards src/features/fiqh` — expected FAIL (new modules missing).
- [ ] **Step 3: Implement.**
  - Screen layout as `Q-Karta.dc.html` without topic chips and Shuffle: header (`ScreenHeader`, title "Kartoçkalar", subtitle the chapter name or "Barça boblar"; Back → `router.back()` or `router.dismissTo('/resources')`), a progress bar with `isolate('done / total')`, `FlashcardCard`, then Again / Know (`Button size="lg"`, as in the exercise).
  - The pile is a snapshot taken when the screen opens (`useState` initializer in a child rendered by `QueryView`). Each answer: `saveCardReview(db, nextReview(...), Date.now())`, with `today = localDay(Date.now())` at that moment; on failure `reportError(error, 'flashcards.save')` and a one-line "Could not save" note, the card stays.
  - On unmount and on AppState `background`: `notifyUserDataChanged()` if anything was saved (same shape as `useExerciseScore`).
  - Done state (a `correct` card like the exercise's): title, "New cards come tomorrow", and with a chapter "Practise all cards".
- [ ] **Step 4: Run** `npx jest src/features/flashcards src/features/fiqh src/navigation src/lib/i18n` — expected PASS.
- [ ] **Step 5: Commit** `feat(flashcards): study today's cards, saved with their schedule`.

### Task 4: Resources tab and Home's flashcards shortcut

**Files:**
- Modify: `src/features/resources/ResourcesScreen.tsx`, `src/features/home/QuickActions.tsx`, `src/lib/i18n/locales/{uz,tr,ar}.json` (remove `resources.studySoon`; add the new keys)
- Test: `src/features/resources/__tests__/ResourcesScreen.test.tsx` (replace the "soon" test), `src/features/home/__tests__/` (QuickActions test, where Home's tablet tests live)

**Interfaces:**
- Consumes: `useFlashcardPlan()`, `loadDecks` (Task 3).

- [ ] **Step 1: Write the failing tests**
  - Resources, fresh user.db: the flashcards card says "Bugun 1 ta kartoçkani takrorlang" and "0 / 1"; its button is "Boşlaş" and opens `/flashcards`.
  - With the one Zakat card answered today (saved review with `lastDay` today): the card says today's cards are done, "1 / 1", no Start button.
  - A Zakat deck row opens `/flashcards?chapter=zakat`; a Najasat row opens the paywall (`item: 'fiqh:najasat'`); a row's text includes today's count ("bugun 1 ta").
  - The "Takrorlaş 5-bosqiçda qöşiladi" text is gone; card of the day and tables tests keep passing.
  - Tablet Home quick action: "Bugun 1 ta takrorlaş" and opens `/flashcards`; with nothing left → opens `/resources`.
- [ ] **Step 2: Run** `npx jest src/features/resources src/features/home` — expected FAIL.
- [ ] **Step 3: Implement.**
  - The flashcards card is one `Tap` (label: today's title + the button word), with the design's progress bar and the green pill drawn inside (`Resources.dc.html`); hidden button and plain title when no deck is open.
  - Deck rows: pressable, subtitle "42 ta kartoçka · bugun 10 ta" (or "· bugungisi tayyor"); locked rows show Premium and open the paywall.
  - Design details from the review: row icons on light tint squares (`bg-primary-tint`/`primary` Zakat, `bg-blue-tint`/`blueInk` Fasting, `bg-red-tint`/`redInk` Najasat); the front card of the pile has `border-line`, not `border-line-strong`.
- [ ] **Step 4: Run** `npx jest src/features/resources src/features/home src/lib/i18n` — expected PASS.
- [ ] **Step 5: Commit** `feat(resources): "Review N today", deck rows open their review; design details`.

### Task 5: Tables through `QueryView` (review T8, T4)

**Files:**
- Modify: `src/features/fiqh/TablesScreen.tsx`, `src/features/fiqh/ChapterPage.tsx`
- Test: `src/features/fiqh/__tests__/TablesScreen.test.tsx`

- [ ] **Step 1: Write the failing test:** the tables screen in `tr` and `ar` shows the fixture table's header (`Adet` / `العدد`); a chapter whose tables are missing (`getFiqhTables` returns null, mocked) shows the empty state. (Run first; if they already pass, they guard the refactor.)
- [ ] **Step 2: Run** `npx jest src/features/fiqh/__tests__/TablesScreen.test.tsx`.
- [ ] **Step 3: Implement:** `Tables` and `ChapterAccess` render their loading / error through `QueryView` (same behaviour); the table chips use `minHeight: 36` instead of `height` (large text).
- [ ] **Step 4: Run** `npx jest src/features/fiqh` — expected PASS.
- [ ] **Step 5: Commit** `refactor(fiqh): tables and chapter access through QueryView; chips grow with large text`.

### Task 6: Maestro flow and device checks

**Files:**
- Create: `e2e/resources.yaml`
- Modify: `package.json` (`"e2e:resources"`), `e2e/README.md`

- [ ] **Step 1: Write the flow:** open the app, `tab-resources`, assert `Bugun \d+ ta kartoçkani takrorlang`, open the card, tap the card face, tap "Bilaman", go back, assert the Resources count went down by one (or "done" when it was the last).
- [ ] **Step 2: Run** `npm run e2e:resources`, `npm run e2e`, `npm run e2e:reader`, `npm run e2e:test` on `Medium_Phone_API_37.0` and `Tablet_API_37` — all pass.
- [ ] **Step 3: By hand**, with screenshots: Resources, the study screen and a table in Uzbek and Arabic, light and dark, on the phone and the tablet emulators, and on the iPhone 17 simulator (iOS Simulator tool).
- [ ] **Step 4: Commit** `test(e2e): Resources flashcards flow`.

### Task 7: End of phase

- [ ] Run `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run content:check`, `npm test`, `npm run doctor`; all clean.
- [ ] A fresh whole-branch review (`main…phase-5-resources`); fix critical and important findings test-first.
- [ ] Update `docs/PROGRESS.md` (Phase 5 section), `docs/PLAN.md` (§6 user data, §10 Phase 5 status, the export note for Phase 7), `AGENTS.md` (architecture lines for `src/features/flashcards`, new gotchas), and the review file's leftovers taken here.
- [ ] Stop and give the owner the plain-words summary; wait for approval before merging and before Phase 7.
