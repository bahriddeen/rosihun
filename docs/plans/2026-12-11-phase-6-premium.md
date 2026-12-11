# Phase 6 — Premium Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A real one-time Premium purchase through RevenueCat: the paywall shows the store price and buys `premium_lifetime`, Restore works in the paywall and in Profile, every purchase outcome has its own message, Premium stays unlocked offline, and test builds get a small debug menu.

**Architecture:**
- **Already there (reuse):** `canAccess(access, item, premium)` is the only access check (10 callers); every locked screen reads `usePremium()` and opens `paywallHref(item)`; content and user queries are already keyed by premium, so a change of `usePremium()` re-renders unlocked screens with no restart. `PaywallScreen` (design `Paywall.dc.html`, one lifetime plan) with Buy disabled; Profile's "Xaridni tiklaş" row marked "soon"; the developer group (`DevGroup`) with the Premium preview switch.
- **Purchases (`src/features/premium/purchases.ts`):** a small `PurchasesClient` type (the part of RevenueCat the app uses; RevenueCat's `Purchases` class fits it; tests pass a fake), the key choice, start-up (`configure`, read customer info, listen for changes), `buyPremium()` and `restorePremium()` returning plain outcomes the screens can show.
- **Premium state (`src/stores/premium.ts`):** the last known entitlement, persisted in MMKV and sanitized. Only a customer info from RevenueCat changes it (true or false); being offline changes nothing, so Premium stays unlocked in airplane mode and after a restart offline.
- **`usePremium()`:** the stored entitlement; in development and preview builds also the Premium preview switch.
- **Keys (`app.config.ts` → `extra.revenueCat`):** `android` (goog_…), `ios` (appl_…, Phase 9) and `test` (RevenueCat's Test Store). The development variant uses the Test Store key when there is one (purchases simulated by RevenueCat, no Play needed); preview and store builds use the platform key, never the test key (RevenueCat crashes a release build on purpose if it sees one). No key: purchases are "not set up yet", and the paywall says so.

**Tech Stack:** react-native-purchases 12.1.0 (owner's OK, 11 Dec 2026), Zustand + MMKV, Expo Router, Jest + RNTL, Maestro.

**Spec:** `docs/PLAN.md` §8 Q1 (one-time `premium_lifetime` → entitlement `premium`), Q2 (what's free), §10 Phase 6; the owner's Part 2 brief (11 Dec 2026). Design: `Paywall.dc.html`.

## Decisions (my calls, listed in the owner summary)

- **Outcomes and their messages:** bought → "Premium is open" with Continue (back to the locked item, now open); cancelled → nothing, the paywall stays; pending (cash, slow card) → "Payment is waiting; Premium opens as soon as it is paid" (it then opens by itself, also later); already owned → restore runs by itself; offline → "No internet connection"; not allowed on this phone (family settings) → says so; anything else → "The purchase didn't go through" with Try again (and a Sentry report). Restore: found → "Premium restored"; nothing → "No purchase found for this Google account" (iOS: "this Apple ID"); offline / failed as above.
- **Price:** the store's own price text (`priceString`, in the phone's currency); while it loads the price shows "…", and if it can't be read (offline) "—" with the reason under it, and Buy waits.
- **Already Premium:** the paywall shows the "Premium is open" state instead of the offer; Profile hides the Premium banner (as now) and its Restore row stays (it does no harm).
- **Restore in Profile:** a small sheet (one sheet, as the backup), not a trip to the paywall.
- **Debug menu (development and preview builds only):** the existing Premium preview switch, plus "Content version" (the database fingerprint) and "Delete my data" (asks first; empties user.db: notes, marks, results, cards). Settings and the store purchase are untouched.
- **Analytics:** `premium_purchase { result: 'bought' | 'pending' | 'failed' }` (a cancel is no finished action) and `premium_restore { found }`. No price, no IDs.
- **Not buildable or checkable yet** (prerequisites in progress): a real Google Play purchase, the price from Play, restore after reinstalling, airplane mode on a Play build. The Test Store key (RevenueCat dashboard → Apps and providers → Test configuration) would let the development build show RevenueCat's own test purchase dialog on the emulator.

## Global Constraints

- No other new libraries. Never delete files; `resources/` read-only; `content/` never edited by hand.
- No `any`, no empty `catch`; errors go to `reportError(error, 'premium.<what>')`; a cancelled purchase and being offline are not errors.
- Texts in `uz`, `tr`, `ar` (Uzbek ö ğ ş ç; Arabic edited as text). Every pressable labelled; tests call `expectEveryPressableLabelled`.
- Secrets: RevenueCat public SDK keys are fine in `app.config.ts` (AGENTS rule 9).
- Test first, commit per task, `git branch --show-current` = `phase-6-premium` in each commit command.

## Review Focus

- Offline start with Premium bought: still unlocked (Task 1 test: no customer info, stored true → `usePremium` true).
- A refund or revoked entitlement: a fresh customer info without `premium` locks again (Task 1 test).
- A pending payment that completes while the paywall is open, or later: Premium opens by itself (Task 3 test: listener update → done state).
- Double taps on Buy / Restore: one store call (Task 3 test).
- A development key never reaches a release build (Task 2 test on the key choice).

---

### Task 1: Premium state and `usePremium()`

**Files:** Create `src/stores/premium.ts`; Modify `src/features/premium/usePremium.ts`; Tests `src/stores/__tests__/premium.test.ts`, `src/features/premium/__tests__/usePremium.test.tsx`

**Interfaces:** `usePremiumStore` (Zustand, persisted `premium-entitlement`): `{ unlocked: boolean; setUnlocked(v: boolean): void }`, sanitized (anything but `true` → false).

- [ ] Failing tests: `stored true survives a restart (rehydrate)`; `damaged stored value → false`; `usePremium: production build follows the stored entitlement only (preview switch ignored)`; `development build: stored entitlement OR the preview switch`.
- [ ] Implement; run; commit `feat(premium): remembered entitlement behind usePremium`.

### Task 2: RevenueCat start-up and the key choice

**Files:** Create `src/features/premium/purchases.ts`; Modify `app/_layout.tsx`, `app.config.ts` (`extra.revenueCat: { android: '', ios: '', test: '' }`); `__mocks__/react-native-purchases.ts` if Jest can't load the native module; Tests `src/features/premium/__tests__/purchases.test.ts`, `src/__tests__/app.config.test.ts`

**Interfaces:**
- `ENTITLEMENT = 'premium'`, `PRODUCT_ID = 'premium_lifetime'`.
- `type PurchasesClient = Pick<typeof Purchases, 'configure' | 'getCustomerInfo' | 'getOfferings' | 'purchasePackage' | 'restorePurchases' | 'addCustomerInfoUpdateListener' | 'removeCustomerInfoUpdateListener'>`.
- `purchasesKey({ platform, variant, keys }): string` — development + test key → test; otherwise the platform key; '' when none.
- `startPurchases({ client?, key? }): () => void` — no key: nothing; else configure, then every customer info (first read and listener) sets `usePremiumStore.unlocked = ENTITLEMENT in entitlements.active`; a failed first read keeps the stored value (offline: no report; other errors reported).
- `purchasesReady(): boolean` — whether `startPurchases` configured a client.

- [ ] Failing tests: key choice (dev+test → test; preview with test only → ''; production android → goog key; ios → ios key); start with an active entitlement → unlocked; listener update without it → locked; offline first read → stored value kept, no report; no key → nothing configured.
- [ ] Implement (`useEffect(() => startPurchases(), [])` in the root layout, next to analytics); run; commit `feat(premium): RevenueCat start-up, keys per build, entitlement kept offline`.

### Task 3: Buying and restoring

**Files:** Modify `purchases.ts`, `src/lib/analytics/events.ts`; Test `purchases.test.ts`

**Interfaces:**
- `loadOffer(client?): Promise<Offer>` with `type Offer = { kind: 'ready'; price: string; pkg: PurchasesPackage } | { kind: 'notSetUp' } | { kind: 'unavailable'; offline: boolean }` (the current offering's lifetime package, or the package whose product is `premium_lifetime`).
- `buyPremium(pkg, client?): Promise<PurchaseOutcome>`, `type PurchaseOutcome = 'bought' | 'cancelled' | 'pending' | 'offline' | 'notAllowed' | 'failed'`; already owned → `restorePremium()`'s result mapped to bought / failed.
- `restorePremium(client?): Promise<RestoreOutcome>`, `type RestoreOutcome = 'restored' | 'nothing' | 'offline' | 'failed'`.
- Both update the store from the customer info they get, run once at a time (a second call while one runs returns the same promise), and track `premium_purchase` / `premium_restore`.

- [ ] Failing tests for each outcome by RevenueCat error code (1 cancelled, 20 pending, 6 already owned, 10 / 35 offline, 3 not allowed, other failed + reported), the store after bought / restored / nothing, one call for two quick taps, events sent.
- [ ] Implement; run; commit `feat(premium): buy and restore with an outcome for every case`.

### Task 4: The paywall

**Files:** Modify `src/features/premium/PaywallScreen.tsx`, locales (`paywall.*`); Test `PaywallScreen.test.tsx`, a route test (locked chapter → paywall → buy → back → open)

- [ ] Failing tests: price from the offer; "…" while loading; not set up → Buy disabled + `paywall.notYet`; offline → "—" + reason + Try again; Buy → bought → "Premium is open" + Continue (back); pending message; failed + Try again; cancelled → offer stays; Restore in the header → restored → done / nothing → message; already Premium → done state; a store update while open (pending completes) → done; locked fiqh chapter opens with no restart after buying; everything labelled.
- [ ] Implement; run; commit `feat(premium): the paywall buys and restores`.

### Task 5: Restore in Profile and the debug menu

**Files:** Create `src/features/premium/RestoreSheet.tsx`; Modify `ProfileScreen.tsx` (Restore row active; `DevGroup` rows), `src/db/backup.ts` (`clearUserData(db)`), `src/content/ContentProvider.tsx` (export the version), locales; Tests

- [ ] Failing tests: Profile → Xaridni tiklaş → restoring → each outcome's message; DevGroup shows the content version; "Delete my data" asks, then empties every user.db table and announces once; production build shows no DevGroup.
- [ ] Implement; run; commit `feat(premium): restore in Profile; debug menu with content version and data reset`.

### Task 6: Maestro, store texts, checks

- [ ] `e2e/paywall.yaml` (Tests → locked volume 2 → paywall names it → close) and `e2e/restore.yaml` (Profile → Xaridni tiklaş → a result message); `npm run e2e:paywall` / `e2e:restore`; README. The purchase steps wait for the Test Store key.
- [ ] `docs/play/`: privacy policy (Google Play takes the payment; RevenueCat receives the purchase receipt and a random app user ID; no card details), Data safety (Financial info → Purchase history), content rating / store listing (contains in-app purchases).
- [ ] Full checks; Opus whole-branch review, critical and important findings fixed test-first; PROGRESS / PLAN / AGENTS; stop for the owner.
