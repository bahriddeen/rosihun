# Data safety form: answers

Play Console → your app → **Policy → App content → Data safety**. Google requires it for closed, open and production tracks (Google Play Console Help, "Provide information for Google Play's Data safety section").

## What the app sends off the phone (end of Phase 4)

| What | Where | Counts for the form? |
|---|---|---|
| Reading position, highlights, notes, bookmarks, test results, statistics, settings | Stays on the phone (SQLite and MMKV files) | **No.** Google: data processed only on the device is not "collected" |
| Crash and error reports | Sentry (`src/lib/sentry.ts`): sent only when an error happens (no launch-time sessions), without taps (an answer button's label is the answer) and without a user; `sendDefaultPii: false`. Sentry's own Android / iOS code may still add a random installation ID to native crashes | **Yes: collected.** Google counts data sent by an SDK as collected, "irrespective of whether data is transmitted to you or a third-party server". Sentry works on our behalf, so it is not "shared" |
| "Report a problem" e-mail | The user's own mail app, sent only if the user sends it | **No** (our reading). The app hands a draft to another app; the user decides to send it. Google's exemption for "a specific user-initiated action, where the user reasonably expects the data to be shared" fits. The page doesn't mention this case by name |
| Purchases | None yet (Phase 6) | — |

## The answers

**Data collection and security**

| Question | Answer |
|---|---|
| Does your app collect or share any of the required user data types? | **Yes** |
| Is all of the user data collected by your app encrypted in transit? | **Yes** (Sentry is reached over HTTPS only) |
| Do you provide a way for users to request that their data is deleted? | **No.** (Sentry deletes reports by itself; see the note below) |

**Data types:** tick only **App info and performance → Crash logs**, **App info and performance → Diagnostics** and **Device or other IDs** (the random installation ID Sentry may add). Leave everything else unticked (location, personal info, financial info, messages, photos, files, contacts, app activity, web browsing).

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

## Update in Phase 6

Google Play purchases (Premium) and RevenueCat bring new data (purchase history, an app user ID). The form and the privacy policy change then.
