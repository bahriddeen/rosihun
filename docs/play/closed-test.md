# Starting the Google Play closed test

What you do in Play Console, in order. Google's rule for new personal accounts: **at least 12 testers, opted in for 14 days in a row**, before you can apply for production (Google Play Console Help, "App testing requirements for new personal developer accounts"). A tester who leaves and joins again starts their 14 days again.

Rough time: 1–2 hours of forms, then Google's review of the first release (often a few days), then the 14 days.

## What you need first

- [ ] **Google Play developer account** in your own name (play.google.com/console, $25 once). Google checks your identity; this can take a few days. Google may also ask you to confirm you have an Android phone, through the Play Console app.
- [ ] **12 or more testers** (more is safer, in case someone drops out): people with an Android phone and a Google account (Gmail). Collect their Gmail addresses.
- [ ] **The privacy policy on a public web page** (step 2).
- [ ] **The production build file** (`.aab`), which I make with EAS (step 6).

## 1. Create the app

Play Console → **All apps → Create app**:

- **App name:** `Rosihun` (the full listing name comes in step 4).
- **Default language:** Uzbek if listed, otherwise Turkish (see `store-listing.md`).
- **App or game:** App. **Free or paid:** Free. (Premium is bought inside the app, which still counts as "Free". A free app can never be changed to paid, which is what we want.)
- Tick the declarations (Google's policies, US export laws) yourself, then **Create app**.

**Important:** the package name of the first uploaded build becomes permanent: `app.rosihun` (`docs/PLAN.md` Q15). If you want a different one, tell me before step 6.

## 2. Put the privacy policy online

Google wants a normal, public web page (not a PDF), open everywhere without a login. Simple free options:

- **Google Sites** (sites.google.com): new site → paste the text → Publish. The easiest.
- A page on the madrasa's website, if there is one.

**Done (10 Dec 2026):** <https://sites.google.com/view/rosihun>. The app links to it from Profile → About us → Privacy policy and from the Premium page. Paste the same address into Play Console (App content → Privacy policy). If the policy changes, update the page and `privacy-policy.md` together.

## 3. Sentry settings (5 minutes)

**Done (10 Dec 2026)**, apart from one last check with the new preview build: see `data-safety.md` → "Before you submit".

## 4. Store listing

**Grow users → Store presence → Main store listing.** Copy the name, short and full description from `store-listing.md`, then add the Turkish and Arabic translations. Upload the graphics listed there.

**Missing:** the app icon (512 × 512) and the feature graphic (1024 × 500). The app still has Expo's placeholder icon; the Rosihun logo icon is planned for Phase 8. Decide with me whether to make the icon now (testers then see the real icon from day one).

## 5. App content

**Policy → App content.** Fill in each item using `content-rating.md` (privacy policy, ads, app access, target audience, content rating) and `data-safety.md` (Data safety).

## 6. The build

I run `npx eas-cli@latest build --profile production --platform android`. EAS makes the `.aab` file and keeps the signing key safe in your Expo account. The build page on expo.dev has a **Download** button.

This build is the store app: developer tools are off, so the Premium preview can't be switched on, and testers see the locked books and chapters with their Premium tag.

## 7. Closed test track and first release

**Test and release → Testing → Closed testing:**

1. Open the closed track (Play Console creates one, usually called "Closed testing – Alpha"), or **Create track**.
2. **Countries / regions:** add the countries your testers live in (for example Uzbekistan, Türkiye), or all.
3. **Testers** tab → **Create email list** → name it (e.g. "Rosihun testers") → paste the Gmail addresses → Save. Tick the list. Fill in **Feedback URL or e-mail** with your e-mail.
4. **Create new release.** The first time, Play Console asks about **Play App Signing**: accept (Google keeps the app signing key; EAS's key becomes the upload key).
5. **Upload** the `.aab` from step 6. Release name: leave Google's suggestion. Release notes (Uzbek):

   ```text
   Sinov versiyasi: öqiş, belgilaş va izohlar, testlar, natijalar tarixi va fiqh boblari maşqlari.
   ```

6. **Next → Save → Go to overview.** Play Console lists anything still missing (forms from steps 4–5). When nothing is missing: **Send changes for review** (Publishing overview).

Google reviews the first release; this can take from a few hours to several days.

## 8. Testers join

When the release shows **Published** (Google shows the opt-in link only then):

1. **Closed testing → Testers** tab → **Copy link** ("How testers join your test").
2. Send the link to the testers. On their Android phone, signed in with the Gmail you listed, they open it, tap **Become a tester**, then **Download it on Google Play**.
3. Ask them to **stay in the test and keep the app** for at least 14 days, and to open it now and then. Google asks about the test (how many testers, what feedback) when you apply for production.

Note the day the 12th tester joined: the 14 days count from then.

## 9. During the test

New versions reach testers as updates. Small changes (screens, texts) can also arrive by EAS Update without a new upload; changes to native parts need a new `.aab` (I'll say which).

## 10. After 14 days

**Dashboard → Apply for production** (Phase 8). Google asks a few questions about the test; review usually takes up to a week.

## Checklist

- [ ] Developer account ready
- [x] Privacy policy page online; address sent to me
- [x] Sentry: IP addresses off, city/country removed, retention checked (30 days)
- [ ] Preview build: one test report checked in Sentry
- [ ] App created (`app.rosihun`)
- [ ] Store listing texts in uz, tr, ar (client proofread tr and ar)
- [ ] Icon and feature graphic
- [ ] App content forms: privacy policy, ads, app access, target audience, content rating, data safety
- [ ] `.aab` uploaded to the closed track, sent for review
- [ ] Published; opt-in link sent to 12+ testers
- [ ] 12 testers opted in (date: ______ ); 14 days end on: ______
