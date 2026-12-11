# Data safety form: answers

Play Console → your app → **Policy → App content → Data safety**. Google requires it for closed, open and production tracks (Google Play Console Help, "Provide information for Google Play's Data safety section").

## What the app sends off the phone (end of Phase 6)

| What | Where | Counts for the form? |
|---|---|---|
| Reading position, highlights, notes, bookmarks, test results, statistics, settings | Stays on the phone (SQLite and MMKV files) | **No.** Google: data processed only on the device is not "collected" |
| Crash and error reports | Sentry (`src/lib/sentry.ts`): sent only when an error happens (no launch-time sessions), without taps (an answer button's label is the answer) and without a user; `sendDefaultPii: false`. Sentry's own Android / iOS code may still add a random installation ID to native crashes | **Yes: collected.** Google counts data sent by an SDK as collected, "irrespective of whether data is transmitted to you or a third-party server". Sentry works on our behalf, so it is not "shared" |
| "Report a problem" e-mail | The user's own mail app, sent only if the user sends it | **No** (our reading). The app hands a draft to another app; the user decides to send it. Google's exemption for "a specific user-initiated action, where the user reasonably expects the data to be shared" fits. The page doesn't mention this case by name |
| Anonymous usage statistics | PostHog, EU server (`src/lib/analytics/`): typed events (a test finished and its percent, a highlight saved, a Premium purchase or restore and its result without the price, screen patterns such as `/reader/[bookId]`, app opened / closed) with the app version, OS and its version, screen size, the phone's language setting (such as `uz-UZ`) and a random ID PostHog's library makes. No person profiles, no time zone (removed before sending), no location from the IP, no touches, no free text. Sent only by preview and store builds **once a PostHog key is in `app.config.ts`**, and only while Profile → Data → "Anonim statistika" is on (on by default) | **Yes: collected**, once the key is added. PostHog works on our behalf, so not "shared" |
| Backup file | Written to the phone, then handed to the system share sheet; it goes wherever the user saves or sends it | **No.** A user-initiated action to a place the user picks (same exemption as the e-mail) |
| Daily reminder | A local notification scheduled on the phone (expo-notifications, no push server) | **No** |
| Premium purchase | Google Play takes the payment (its own data, under Google's policy). RevenueCat (`src/features/premium/purchases.ts`) receives the purchase receipt (product, time, order number, price, currency), a random app user ID made by its library, the app and OS versions, the phone's language and country, and each request's IP address. Sent only **once a RevenueCat key is in `app.config.ts`**: at start (to check Premium), and on Buy and Restore. No name, e-mail or card details | **Yes: collected.** RevenueCat works on our behalf, so not "shared" |

## The answers

**Data collection and security**

| Question | Answer |
|---|---|
| Does your app collect or share any of the required user data types? | **Yes** |
| Is all of the user data collected by your app encrypted in transit? | **Yes** (Sentry, PostHog and RevenueCat are reached over HTTPS only) |
| Do you provide a way for users to request that their data is deleted? | **No.** (Sentry deletes reports by itself; see the note below) |

**Data types:** tick only **App info and performance → Crash logs**, **App info and performance → Diagnostics** and **Device or other IDs** (the random installation ID Sentry may add). Leave everything else unticked (location, personal info, financial info, messages, photos, files, contacts, app activity, web browsing).

**Once the PostHog key is added, also tick App activity → App interactions** (the usage events). Device or other IDs is already ticked (PostHog's random ID is one too).

**Once a RevenueCat key is added (Phase 6), also tick Financial info → Purchase history:** Collected (not shared); processed ephemerally: **No**; **Required** (Premium can't be checked without it; the free part of the app sends nothing for it, but Google asks per data type); purposes: **App functionality** (unlocking and restoring Premium) and, with the PostHog key, **Analytics** (the `premium_purchase` / `premium_restore` events say whether a purchase went through). Device or other IDs is already ticked; add the purpose **App functionality** to it (RevenueCat's random app user ID).

**App interactions (only with the PostHog key):** Collected (not shared); processed ephemerally: **No**; **Optional** (users can turn it off in Profile → Data); purpose: **Analytics**.

**For each of the three (Crash logs, Diagnostics, Device or other IDs):**

| Question | Answer |
|---|---|
| Collected or shared? | **Collected** (not shared) |
| Is this data processed ephemerally? | **No** |
| Is collection required or can users choose? | **Required** (the app has no switch for it) |
| Why is this data collected? | **Analytics** (Google's description of Analytics includes diagnosing and fixing bugs and crashes) |

## Before you submit

Checked by the owner in Sentry on 10 Dec 2026 (organization neco-uz, project rosihun, Developer plan):

1. **Done. Sentry does not store IP addresses.** "Prevent Storing of IP Addresses" is on for the whole organization (Settings → Security & Privacy), so it covers rosihun.
2. **Done. No city or country.** Sentry works out a city and country from the IP address when a report arrives, even with step 1 on. A scrubbing rule removes it: Project Settings → Security & Privacy → Advanced Data Scrubbing → **[Remove] [Anything] from [$user.geo.\*\*]**. Reports from before the rule still show a city.
3. **Done. Reports are kept for 30 days** (Developer plan). The privacy policy says 30 days. If the plan changes, check the policy still matches.
4. **Taps:** the four newest reports had no IP, name or e-mail; the user was at most a random installation ID. Android reports had no taps. One iPhone report (an "App Hang") had one tap record with no label, from Sentry's native iPhone part, which skips the app's own filter. Since 10 Dec the app turns that part's taps off too (`enableAutoBreadcrumbTracking: false` in `src/lib/sentry.ts`).
5. **Still to do, with the new preview build:** install it, make one report (Profile → developer tools → "Sentry'ga sinov xatosini yuboriş"; preview builds show them), and check in Sentry that it has no city or country, no taps, and no user apart from the random ID.

**Note on the deletion question:** Google also accepts "Yes" if the app deletes or anonymizes data automatically within 90 days (Sentry deletes reports after 30). "No" is the simpler, always-true answer for now; it can change later.

## Before adding the PostHog key (Phase 7)

**Status, 10 Dec 2026:** steps 1 and 4 are done (EU Cloud, project 392725; the key is in `app.config.ts`, so preview and store builds now send). Step 2: "Discard client IP data" is on by default in the new project (owner, 10 Dec 2026). Step 3: the updated page is live (checked 10 Dec 2026: the statistics paragraph in all four languages, "Last updated: 10 December 2026"). Step 5: done by the owner in Play Console (10 Dec 2026). Still open: the check on a preview build that events arrive with no IP, no person and no free text.

1. Create a PostHog Cloud project in the **EU** region (the app sends to `https://eu.i.posthog.com`).
2. In the project settings turn on **"Discard client IP data"**, so the IP address is not stored (the privacy policy says so). The app already turns off location from the IP (`disableGeoip`).
3. Publish the updated privacy page (it describes the statistics).
4. Put the project key (it starts with `phc_`, public like Sentry's DSN) in `app.config.ts` → `extra.posthogKey`, then make a preview build and check in PostHog that events arrive with no IP, no person and no free text.
5. Update this form: tick **App interactions** as above.

## Before adding the RevenueCat key (Phase 6)

1. Publish the privacy page with the new Purchases paragraph (`privacy-policy.md`).
2. Read RevenueCat's own guide to Google Play's Data safety form (RevenueCat docs, "Google Play data safety") and compare it with the row above; if it lists more, add it here and to the policy.
3. Update this form as above (Purchase history; App functionality for Device or other IDs).
4. Put the keys in `app.config.ts` → `extra.revenueCat`: `android` (starts with `goog_`) for preview and store builds; `test` (RevenueCat's Test Store key) only if you want test purchases in the development build. All are public SDK keys, like Sentry's DSN.
