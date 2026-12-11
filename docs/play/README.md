# Google Play kit (closed test)

Everything Google Play asks for before the closed test can start. Google requires it from new personal developer accounts: at least **12 testers opted in for 14 days in a row** before the app can go to production (`docs/PLAN.md` §8, decision 9).

| File | What it is |
|---|---|
| [closed-test.md](closed-test.md) | Step by step: create the app, fill in the forms, upload the build, add the testers, share the link |
| [store-listing.md](store-listing.md) | Name, short and full description in Uzbek, Turkish and Arabic; the graphics Google asks for |
| [privacy-policy.md](privacy-policy.md) | The privacy policy text (English, Uzbek, Turkish, Arabic), ready to put on a public web page |
| [data-safety.md](data-safety.md) | Answers for the Data safety form |
| [content-rating.md](content-rating.md) | Answers for the content rating questionnaire and the other "App content" declarations |

Checked against Google's Play Console Help pages on 7 Dec 2026. Google changes these forms from time to time: if a question in Play Console doesn't match these notes, ask before answering.

**What only you can do:** create the Google Play developer account (in your name), put the privacy policy on a public web page, and find the 12 testers. The client proofreads the Turkish and Arabic texts.

**Update these files when the app changes.** Phase 6 (Premium through Google Play and RevenueCat) is written in: the Data safety form, the privacy policy, the content rating and the store listing. Publish the new privacy page and update the forms before the first build with a RevenueCat key.
