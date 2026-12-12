# Rosihun — Step 1 findings and implementation plan

**Status:** Plan approved on 26 Nov 2026. **Phase 0 (Setup) is in progress:** the local setup is done and the remaining steps need your accounts. See `docs/PROGRESS.md`.
**Date:** 26 Nov 2026

Contents

1. Summary
2. Design: which format and why
3. What the design contains (screens, flows, states, business logic)
4. Source content (`resources/`)
5. Converting the content to `/content` (re-runnable script)
6. Stack review (keep / change / remove)
7. Risks and things the stack doesn't do well
8. Decisions on the open questions
9. Decisions I made (correct me if any are wrong)
10. Implementation plan (phases 0–9)
11. Accounts and store setup timeline

---

## 1. Summary

- **Design:** I'm working from the **HTML project export** (48 screens). It's the only format with the real text in all three languages, the screen logic and the full design system. The PNG and PDF exports were moved to `design/_unused/`. Nothing was deleted.
- **The books in the design are placeholders.** Nahv, Sarf, Tajvid, Aqida, Fiqh and Siyrat, with Arabic-grammar lessons, don't exist in the content folder. The real content is the **Mukhtasar al-Quduri project**:
  - the Arabic Quduri text
  - two Arabic commentaries (al-Jawhara al-Nayyira, al-Lubab)
  - a bank of **1,171 questions in Uzbek, Turkish and Arabic**
  - three fiqh chapters with exercises (Zakat, Najasat, Fasting)
- **Content formats:** Word (.docx) 20 files · Excel (.xlsx) 6 · HTML quiz apps 3 · fonts (.otf) 2 · PNG 1. **No Markdown, no PDF, no EPUB.**
- **Languages:**
  - The UI comes in Uzbek, Turkish and Arabic (right-to-left). The design's Uzbek uses the new letters ö ğ ş ç.
  - The content is in Arabic, Uzbek and Turkish. The content's Uzbek uses the current spelling oʻ gʻ sh ch; the conversion script changes it to the new letters (Q5).
  - **There is no Cyrillic anywhere.**
- **Stack:** almost everything stays. The changes:
  - Build the search index at build time instead of on the phone.
  - Drop the EPUB, PDF and RevenueCat-UI libraries.
  - Add 3 libraries the design needs: notifications, audio and SVG.
- **Decisions (§8):**
  - Premium is a one-time purchase.
  - Free: reading the Quduri, the Volume 1 tests and the Zakat chapter.
  - Uzbek content is converted to the new letters.
  - The Resources tab shows the fiqh flashcards and tables.
- **Still needed from you:** account names, 12 testers for the Google Play closed test, confirmation of the app IDs, and the client's confirmation of rights.

---

## 2. Design: which format and why

### Formats found in `design/`

| Format | What it is | Status |
|---|---|---|
| **HTML project** (`Rosihun App Design Resources as .html — Mobile & Tablet-project /`) | 48 artboards as `.dc.html` pages, plus `canvas.json` (layout and section notes), 2 font files and a small runtime | ✅ **Source of truth** |
| PNG folder | 48 flat images of the same artboards | Moved to `design/_unused/` |
| PDF (17 MB) | 48 pages, each one picture of the same artboards | Moved to `design/_unused/` |
| `logos/` | Logo crops (Rosihun, Irşod Madrasasi, rail icon) | Left in place. These are brand assets for the app icon and splash screen, not a design format |

### Why the HTML project

- **Real text.** It's the only format where the text exists as text: every label in Uzbek, plus the Arabic and Turkish versions where they were designed.
- **Behaviour.** It contains the screen logic: what is selected, how counts are calculated, when buttons are disabled, the correct/wrong colours, and the links between screens (these links define the flows).
- **Exact values.** Colours, font sizes, spacing and corner radius are all exact.
- **A full design system.** Light and dark tokens, the sepia reader theme, state colours, highlight colours for each reader theme, a type scale for Latin and Arabic, right-to-left rules, and search rules.
- **The client's font.** It includes the client's Uthman Taha font files, byte-identical to `resources/additional-fonts/`.

The PNG and PDF exports show the same 48 artboards as pictures only. I checked them one-to-one against the HTML.

> The folders were originally named `design resources/` and `content-resources/`. They were renamed to `design/` and `resources/`, as in the brief (Q16). Only the two folder names changed; nothing inside them did.
> There is also an empty `app/` folder. Expo Router uses `app/` for screens, so it will be used.

---

## 3. What the design contains

### 3.1 Screens

**Phone — library and reading (390 × 844)**

| # | Screen | Contents |
|---|---|---|
| 01 | Welcome | Language picker (UZ / TR / AR), logo, verse, tagline, "Start" |
| 02 | Home | Premium chip and search at the top. Greeting. "Continue reading" card (book, lesson, %). Stats: day streak, questions solved, % correct. "Topic test — review 14 wrong questions" card. Row of books with lock badges. Tab bar |
| 03 | Library | Free list (progress or "not started") and Premium list ("unlocks with Premium", "Unlock all") |
| 04 | Book detail | Free badge; counts of lessons, questions and notes; progress; "Continue reading" and "Test" buttons. Tabs: Lessons / Notes / Bookmarks. Each lesson row shows done / current / not started, "X / Y solved" and an "N questions" chip that opens a test. The rule is "each lesson = one test topic" |
| 05 | Reader | Header: back, title, "Aa", bookmark, notes and contents. Chapter text with Arabic blocks and inline Arabic. Highlights in 4 colours, with a note marker. Selection toolbar: 4 colours, Note, Copy. Bottom bar: previous / next lesson, progress slider, "page 24 / 58", "Test on this lesson" |
| 06 | Reader display settings (bottom sheet) | Theme (Light / Sepia / Dark). Arabic font (4 choices, "for this book"). Latin font (2 choices). Line spacing (3 steps). Text size. "Show harakat" switch. Link to the default font settings |
| 07 | Notes & highlights | Filters: All / With note / Highlights / Bookmarks, each with a count. Colour filter. Items grouped by lesson; each shows the quote with context, the note, page and time, and "Go to text". Search |

**Phone — tests, premium and more**

| # | Screen | Contents |
|---|---|---|
| 08 | Test builder | Tabs: Books / Fiqh chapters. Step 1: pick books (several allowed; locked books open the paywall). Step 2: pick topics for each book, with solved progress, an "only unsolved" filter and "select all". Question count 10 / 20 / 30 / All. Mode (Practice ▾). Start button ("Start · 20 questions", or disabled with "Choose a topic") |
| 09 | Question (practice) | Progress (7 / 20), flag, topic chip, question, 4 options. Shows right / wrong immediately, then an explanation and "Read in book · lesson 2, page 24". Buttons: Skip / Next |
| 10 | Result | Score ring (80%), "Well done!", "16 of 20 correct", "+10% vs previous". Correct / wrong / skipped bar; books, mode and time taken. Score for each topic, with "Review" when it's under 70%. Buttons: "Review wrong & skipped (4)", New test, Home |
| 11 | Paywall | Restore, close. Which locked item brought you here. 4 perks. **3 plans: Monthly, Yearly ("best value") and Lifetime.** Buy button, store note, Terms, Privacy |
| 12 | Resources | Flashcards card ("review 12 words today", 8 / 20, Continue). Term of the day. Sections: Dictionary (free), Flashcards (free), Summaries (Premium), Tables (Premium) |
| 13 | Profile | Weekly goal (4 / 5 days), 7-day streak, week dots; stats (solved, % correct, lessons read); Premium banner. **App:** Language, Fonts, Intro sound (+ Listen), Daily reminder 20:00, App theme (System). **Data:** Backup (file), Restore purchases. **About:** Who we are, Email, Instagram. Version number |
| 14 | Settings → Fonts | Preview. Arabic font (Uthman Taha by default, Noto Naskh, Amiri, IBM Plex Sans Arabic). Latin font (Noto Serif, Inter). Default size in 6 steps. Note that each book can override these in the reader |
| 15 / 15b / AR6 | Who we are (UZ / TR / AR) | Long page: Bismillah, both logos, introduction, goals. The Quduri project, where each question goes "question → Quduri text → al-Jawhara commentary". List of upcoming works. Contact (email, Instagram), "Report an error", verse |

**Phone — Fiqh chapters (Tests → "Fiqh boblari")**

| # | Screen | Contents |
|---|---|---|
| Q1 | Fiqh chapters | Zakat (7 topics, calculation workshop), Fasting (6 topics, qaza and fidya), Najasat (5 topics, the rulings of three imams). Best score. Test · 6 exercises · Tables |
| Q2 | Chapter test settings | Topic tiles with emoji, select all, count 10 / 20 / 30 / 50, last result. Note: "calculation questions get new numbers every time" |
| Q3 | Chapter question | For example "400 g of gold — how much zakat?". Options, verdict, worked solution "400 ÷ 40 = 10 g" |
| Q4 | Chapter result | Score, score for each topic, "Review the table" when weak, list of wrong answers with explanations, "New questions" |
| Q5 | Exercises menu | Calculation workshop, Matching, Sorting, True / False (60 s), Flashcards, Class competition |
| Q6 | Tables | Category chips; camel and sheep zakat tables with notes |
| Q7 | Calculation workshop | Random problem (e.g. 184 camels). A +/− counter for each animal type. Check, Hint, Show solution, New problem |
| Q8 | Rulings table (Najasat) | For each issue, pick the ruling of Abu Hanifa, Abu Yusuf and Imam Muhammad; show the basis |
| Q9 | Matching | Term ↔ meaning pairs, progress, mistakes, reshuffle |
| Q10 | Sorting | Put each card into one of two groups; ✓ / ✗ log, number remaining |
| Q11 | True / False | 60-second round; score, streak, best; wrong answers cost 3 s |
| Q12 | Flashcards | Flip, Know / Again, progress, shuffle, category chips |
| Q13 | Class competition | 2–4 teams on one device, taking turns; points; 15 questions |

**Tablet (1194 × 834, landscape)**

| # | Screen | Contents |
|---|---|---|
| T1 | Home | Side rail. Search field ("book, lesson or term"). Continue card, weekly goal, grid of books. Quick actions: topic test, work on mistakes, flashcards |
| T2 | Library split view | Book list and book detail side by side; "Test on the whole book" |
| T3 | Reader + side panel | Contents, search in text, Aa, bookmark. Panel tabs: Notes / Bookmarks / Contents. New-note composer: quote, text, colour, Save |
| T4 | Test builder | Three columns: books, topics, settings. Settings: mode Practice / Exam, count, time limit (none / 10 / 20 / 30 min), only unsolved |
| T5 | Exam mode | Timer, Finish, a "come back later" flag. Question map: answered / current / unanswered / flagged. Previous / Next. Answers are shown at the end |

**Arabic UI (right-to-left):** AR1 Home, AR2 Test builder, AR3 Reader with the "Add note" sheet, AR4 Answer feedback, AR5 Settings. These mirror the Uzbek screens. AR4 shows a **multiple-answer question**, with each option marked correct / wrong / missed.

**Components and design system:**
- Components:
  - book cover (generated from a colour and the Arabic title; no images)
  - phone tab bar: Home, Books, Tests, Resources, Profile
  - tablet rail
  - chapter header (Test / Exercises / Tables) and exercise header
- Brand board.
- Colour tokens: light and dark, plus sepia for the reader only.
- Typography, spacing, radius and elevation.
- Direction rules: the app chrome follows the UI language, content blocks follow their own language, and Arabic books page right-to-left.

### 3.2 Flows (from the links between screens)

1. **First run:** Welcome → pick a language → Home. Choosing Arabic gives a right-to-left app.
2. **Read:** Home "Continue", or Library → Book → Reader. "Aa" opens display settings. Contents and Notes open from the header; on tablet they open in a side panel.
3. **Highlight and note:** select text → toolbar → pick a colour, or "Note" → the note sheet opens (a side panel on tablet). The note then appears in the Notes list, where "Go to text" jumps back.
4. **Bookmark:** the bookmark icon in the reader. Bookmarks are listed in three places: the book page tab, the Notes filter and the tablet panel.
5. **Topic test:** Tests → books → topics → count and mode → questions.
   - Practice gives feedback after every question.
   - Exam has a timer and a question map, and shows the answers at the end.

   Then: Result → review wrong / skipped · new test · home.

   Shortcuts: a lesson's "N questions" chip, the reader's "Test on this lesson", and Home's "review wrong questions".
6. **Fiqh chapter:** Tests → Fiqh chapters → chapter → Test / Exercises / Tables → result → "review the table" or "new questions".
7. **Premium:** any locked item opens the Paywall. That can be a book, a book chip in the test builder, a resource section, the Premium chip or the Profile banner. Buy or restore → go back, now unlocked.
8. **Settings:** Profile → language, fonts, intro sound, reminder, theme, backup, restore, about, email, Instagram.

### 3.3 States

**Drawn in the design:**
- locked (books, test chips, resource sections)
- not started / in progress / done (books, lessons, topics)
- disabled start buttons, and "choose at least one book"
- answered / unanswered / flagged / current
- correct / wrong / missed / timed out
- weak topic (under 70%)

**Not drawn.** I'll design these from the design tokens and show you screenshots in Phase 2:
- **Loading:** opening the content database, opening a chapter.
- **Empty:** no notes, no bookmarks, no tests yet, no results, nothing to continue on first run, no search results.
- **Error:** content fails to open, a chapter fails to load, an invalid backup file.
- **Offline:** this only matters for purchase and restore. Everything else works offline by design.
- **Purchase:** pending, failed.

### 3.4 Business logic

| Area | Rules in the design |
|---|---|
| Access | Free or Premium for each book, topic, chapter and resource section. A locked item opens the paywall, which shows what was locked |
| Reading progress | % read per book, current lesson, last position ("Continue"), lesson done / current / todo, "page X / Y" |
| Highlights and notes | 4 colours (yellow, green, blue, pink), each redefined for every reader theme. Note is optional. Counts per book; grouped by lesson; filter by type and colour; search; jump back to the text |
| Bookmarks | Toggle at a position; list per book |
| Reader display | Theme (Light / Sepia / Dark). Arabic font (default Uthman Taha) and Latin font (default Noto Serif). 6 size steps (Latin 15–26, Arabic 18–32). 3 line spacings (Latin 1.5 / 1.65 / 1.8, Arabic 1.8 / 1.9 / 2.0). Show / hide harakat. Defaults set in Settings, overridden per book in the reader |
| Search | Covers books, lessons and terms; inside a book; inside notes. It ignores harakat, alef forms (إ أ آ ا → ا) and apostrophe variants. It maps the old Uzbek spellings (oʻ gʻ sh ch) to the new letters (ö ğ ş ç). Matches are highlighted |
| Test builder | Books → topics. "Only unsolved" changes the available count. Select all / clear. Count 10 / 20 / 30 / All (fiqh: 10 / 20 / 30 / 50). Practice shows the answer and explanation immediately. Exam has a time limit (none / 10 / 20 / 30 min) and shows answers at the end. Start is disabled until a topic is chosen |
| Questions | Drawn at random from the selected topics. Skip; flag "come back later"; question map. Single-answer and multiple-answer types |
| Scoring and results | % correct; correct / wrong / skipped; score per topic. A topic under 70% is weak and gets "Review". Change since the previous attempt. Time taken. Review wrong and skipped. History ("last result", "best result") |
| Stats | Questions solved, % correct, lessons read, day streak, weekly goal (active days out of 5) |
| Fiqh engines | Question generators that use new numbers every time. Zakat: camels, cattle, sheep, crops and honey, money and gold, fitr. Fasting: qaza, fidya, kaffara. Najasat: amounts. Calculation workshop with check, hint and solution. Matching. Sorting. Rulings table. True / False with a 60 s timer and a 3 s penalty. Flashcards (know / again). Class competition for 2–4 teams |
| Flashcards | "Review N today" uses spaced repetition: 1, 3, 7, then 21 days (Q10) |
| Term of the day | One term per day |
| Premium | One purchase unlocks everything; restore; paywall shows its context |
| App settings | Language (UZ / TR / AR, with right-to-left for Arabic), fonts, intro sound when the app opens, daily reminder at a chosen time, app theme (System / Light / Dark), backup to a file, restore purchases |

**Small design inconsistencies I noticed** (my call in §9):
- The reader's size slider pairs 17 with Arabic 22, while the Fonts screen pairs 17 with Arabic 20.
- The phone test builder has no exam-mode question screen; only the tablet has one.
- Tablet portrait and phone landscape aren't designed.

---

## 4. Source content (`resources/`)

This folder is read-only. Nothing in it was changed.

### 4.1 Files and formats

| Folder | Files | Format | Language |
|---|---|---|---|
| `1 Who we are/` | "Biz kimiz" in UZ, TR and AR | Word | UZ (Latin, current spelling), TR, AR |
| `2. Tests/TEST SORULARI {ÖZBEKÇE, TÜRKÇE, ARAPÇA}/` | 4 Quduri question books each (volumes 1–4) | Word | UZ / TR / AR, with Arabic passages |
| same three folders | Zakat and Najasat question banks | Excel | UZ / TR / AR |
| `2. Tests/question-looks.png` | Client's sketch of a question: question → its text in the book → commentary | PNG | — |
| `3 ARAPÇA ORJİNAL METİN/` | Mukhtasar al-Quduri, full text with harakat | Word | Arabic |
| `4 KİTABIN ŞERHİ/` | al-Jawhara al-Nayyira; al-Lubab fi Sharh al-Kitab | Word | Arabic |
| `QUİZ uçun namuna/` | Quiz apps for Zakat, Najasat and Fasting (samples) | HTML + JavaScript | TR / UZ / AR |
| `additional-fonts/` | KFGQPC Uthman Taha Naskh, regular and bold | OTF font | — |

Totals: **Word 20 · Excel 6 · HTML 3 · fonts 2 · PNG 1.** There is **no Markdown, no PDF and no EPUB.**

### 4.2 What's inside

**Books (Arabic only)**

| Book | Size | Structure |
|---|---|---|
| Mukhtasar al-Quduri | 2,385 paragraphs, ≈ 240k letters | Word headings: 65 at level 1 (kitab) and 215 at level 2 (bab / section). Clean. A few "bab" headings sit at level 1 (e.g. under Buyuʻ); the script will fix them |
| al-Jawhara al-Nayyira (Shamela export of the 1322 AH print) | 10,595 paragraphs, ≈ 1.6M letters (7× the Quduri) | **No Word headings.** Chapters have to be detected from lines like «كِتَابُ الطَّهَارَةِ» and «(بَابُ …)». The Quduri text is quoted in brackets |
| al-Lubab fi Sharh al-Kitab (edited by Mahmud Amin al-Nawawi) | 3,413 paragraphs, ≈ 760k letters | Word headings at levels 1–3 (923 at level 3), plus the editor's footnotes |

None of the files contain printed page numbers.

**Quduri question bank.** 4 volumes in 3 languages, fully parallel:
- 292 + 245 + 256 + 378 = **1,171 questions per language** (3,513 in total).
- Each question has:
  - 4 options
  - an answer, taken from the key table at the end of each file (the keys are identical in all 3 languages)
  - "İlgili Metin": the Quduri passage (Arabic)
  - "Şerhi (el-Cevhere en-Neyyire)": the commentary excerpt (Arabic)
- Questions are grouped by kitab (about 57). Volume 1 is also grouped by bab (30).
- **Linking to the book:**
  - 1,078 of the 1,171 passages appear word-for-word in the Quduri file.
  - Most of the others are excerpts joined with "…".
  - So nearly every question can link to the exact spot in the book for "Read in book".
  - 1,155 of the commentary excerpts were found in the al-Jawhara file.

**Fiqh chapters**

| Chapter | Excel (per language) | HTML app |
|---|---|---|
| Zakat | 192 questions, 36 calculation problems, 37 matching pairs, 49 sorting items, 40 true / false, 42 flashcards | generators, workshop, tables, all exercises |
| Najasat | 127 questions, rulings table (15 issues × 3 imams), 32 amount problems, 18 matching pairs, 42 sorting items, 40 true / false, 29 flashcards | generators, rulings table, exercises |
| Fasting | — (none) | **the only source** — generators (sickness, fidya, hilal, iʻtikaf …), exercises |

Money problems use **Turkish lira (TL) in all three languages** in the client's files. Your decision on 26 Nov 2026 (replacing Q11): the app names the money **söm in Uzbek, TL in Turkish and dirham in Arabic**; the amounts stay as written.

**Who we are:** the same text as the design's About screens. The designer converted the Uzbek to the new letters.

### 4.3 Languages and scripts

- **Arabic:** all the books, the passages, and the Arabic versions of the questions and UI. Uses harakat, the Quran brackets ﴿ ﴾, the ﷺ sign and Arabic-Indic digits ٠–٩.
- **Uzbek (Latin):**
  - All client content uses the **current official spelling**: oʻ gʻ sh ch, as in "boʻlgan" and "qancha".
  - The design's UI uses the **new letters**: ö ğ ş ç, as in "Boşlaş" and "öqiş".
  - Decision (Q5): the conversion script changes all Uzbek content to the new letters.
- **Turkish (Latin):** ç ğ ı İ ö ş ü, â î û.
- **No Cyrillic** anywhere: not in the content, not in the design.
- **Emoji** are used as category icons in the fiqh banks (115 different ones). A few newer ones (such as 🫏) don't display on older Android phones.

### 4.4 Fonts and characters

| Use | Font |
|---|---|
| Latin UI (UZ / TR, including ö ğ ş ç ı İ ü â î û ʻ ʼ) | Inter |
| Latin reading | Noto Serif |
| Arabic UI | IBM Plex Sans Arabic |
| Arabic reading and questions | Noto Naskh Arabic, Amiri, Uthman Taha |
| Quran verses | KFGQPC Uthman Taha Naskh (supplied by the client) |

I checked the Uthman Taha files:
- They cover the Arabic letters, harakat, ﴿ ﴾ and ﷺ.
- They are **missing** ٱ (alef wasla), ٫ and ٬ (the Arabic decimal and thousands marks), and all Latin letters.
- The text will fall back automatically to Noto Naskh or Inter for those.

The Google fonts get checked in Phase 0. After that, `content:check` automatically verifies that every character used in the content exists in a bundled font.

---

## 5. Converting the content to `/content`

It's one command, safe to re-run: **`npm run content:build`** (TypeScript, run with Node, in `scripts/content/`). It only reads `resources/` and only writes `content/`.

### Pipeline

1. **Word → Markdown** (library: mammoth). The Quduri, al-Jawhara and al-Lubab each become one Markdown file per chapter (kitab). The script:
   - normalizes heading levels
   - detects al-Jawhara's chapters from the text
   - keeps bold text, footnotes, Quran brackets (shown in the Uthman font) and the bracketed Quduri text inside the commentaries
   - removes invisible characters
   - gives every paragraph a permanent ID
2. **Question books → JSON.** The script:
   - reads each question, its options, the key, the passage and the commentary
   - merges the 3 languages into **one record per question**, with a permanent ID
   - takes the topics from the kitab and bab headings
   - links each passage to its exact paragraph in the Quduri chapters, and each commentary excerpt to al-Jawhara, by matching the text with harakat ignored
3. **Excel → JSON** (library: exceljs). The Zakat and Najasat banks in all 3 languages: questions, problems, matching, sorting, true / false, flashcards and the rulings table.
4. **HTML quiz apps:**
   - The static data (tables, terms and all the Fasting items) is extracted to JSON.
   - The **random question makers** (e.g. "a man has 37 camels…", a new number each time): **you decided on 26 Nov 2026 to reuse the client's own code instead of rewriting it.** The build copies each app's question engine unchanged into `content/fiqh/<chapter>/engine.js`; a small layer (`src/features/fiqh/questions.ts`) picks the language and a repeatable random seed, turns their formatting into marked text, and converts Uzbek to the new letters, so the questions show in **our app's own design**, not the quiz pages' look.
   - Tests run the copies and the original HTML pages side by side with the same seeds: 17 kinds of questions × 3 languages × 100 seeds, all identical.
5. **Uzbek letters** (Q5):
   - Convert oʻ / o‘ / o' → ö, gʻ → ğ, sh → ş, ch → ç.
   - Keep the ʼ (tutuq belgisi) as it is.
   - Keep **mash** (wiping, مسح, where s and h are separate letters) and its forms (Mash, Mashga) as they are (your decision, 26 Nov 2026).
   - Keep **Mushaf** (a copy of the Quran, مصحف, s and h separate too) and its forms (Mushafda, mushaflarni) as they are (your decision, 27 Nov 2026).
   - Write a list of every changed word, for proofreading.
6. **Permanent IDs:** `content/ids.lock.json` records every ID ever issued.
   - A re-run keeps the old IDs even if the client reorders items or fixes typos. Items are matched by their text: the same text, or a clearly most similar one (identical texts keep their order).
   - Unclear matches are reported, never silently re-assigned.
   - Removed items are reported.
7. **Markdown → HTML** for the reader (markdown-it with footnote and attribute plugins), plus a plain-text copy normalized for search.
8. **`content.db`:** a read-only SQLite file that ships inside the app. It holds the chapter HTML, the questions, the fiqh data and the full-text search index. See §6.
9. **Review pages:**
   - `content/_review/*.html` are pages to open in a browser and proofread: a book chapter, or a question volume with UZ / TR / AR side by side.
   - Each re-run also writes a change report.

### Output layout (as built in Phase 1)

```
content/                        # generated by `npm run content:build`, committed (never edited by hand)
  manifest.json                 # contentVersion, source file hashes, counts
  ids.lock.json                 # every ID ever issued (append-only)
  access.json                   # what is free / Premium (Q2), from scripts/content/config/access.json
  resources-tab.json            # what the Resources tab lists: fiqh flashcard decks + tables (Q4)
  books/<book>/book.json        # titles and authors (uz/tr/ar), reading chapters
  books/<book>/chapters/k01-1.md  # one file per reading part; a long kitab has several parts
  tests/quduri/topics.json      # 56 topics = the Quduri kitabs
  tests/quduri/questions.json   # 1,171 records, three languages each, answer, links to the book
  fiqh/zakat/{questions,problems,matching,sorting,truefalse,flashcards,tables}.json
  fiqh/najasat/…                # same kinds
  fiqh/fasting/{questions,flashcards,matching,sorting,tables}.json
  fiqh/<chapter>/engine.js      # the client's question engine, copied unchanged (your decision, 26 Nov 2026)
  pages/about.{uz,tr,ar}.md
  content.db                    # git-ignored: the database the app ships (22.3 MB)
  content.db.version.json       # git-ignored: fingerprint of content.db; names the phone's copy
  _review/                      # git-ignored: proofreading pages (open index.html)
```

### Checks: `npm run content:check` (runs locally and in CI)

- Zod schemas validate every file. The same schemas are used by the build script, the check and the app.
- Every ID is unique, and nothing has been removed from the lock file.
- Every topic and every link to a book resolves.
- Every question has 4 options and a valid answer.
- All 3 languages contain the same questions.
- No text is empty.
- Every character is covered by a bundled font.

If the content has a typo, the check fails, so a bad file never reaches the app.

---

## 6. Stack review

Versions checked on npm on 26 Nov 2026.

### Core

| Item | Verdict | Reason |
|---|---|---|
| Expo SDK 58 (58.0.26 · React Native 0.88.1 · React 19.3) | **Keep** | Current stable |
| New Architecture | **Keep** | Always on in SDK 58; every library below supports it |
| TypeScript strict | **Keep** | — |
| Development builds (expo-dev-client) | **Keep** | MMKV/Nitro, RevenueCat and Sentry need native code |
| Expo Router with typed routes | **Keep** | Tabs, stacks, and deep links for "Read in book" |
| NativeWind v4 (4.2.7) + Tailwind CSS 3 | **Keep** | 4.2.7 is the npm "latest"; v5 is only a release candidate. `tailwindcss@3` must be pinned, because npm's latest Tailwind is v4. I'll verify it with Reanimated 4.7 in Phase 0; if it fails, the fallback is Uniwind (Tailwind 4) or plain StyleSheet. Use start/end spacing classes so right-to-left works |
| Reanimated 4.7, Gesture Handler 3.3, Safe Area 5.11 | **Keep** | Versions pinned by SDK 58 (`npx expo install`) |
| Zustand 5 | **Keep** | UI and app state |
| FlashList 2.3 | **Keep** | Question lists, notes, search results |
| expo-image | **Keep** | Only for logos and illustrations. Book covers are generated, not images |
| expo-font | **Keep** | Bundle Inter, Noto Serif, IBM Plex Sans Arabic, Noto Naskh Arabic, Amiri and Uthman Taha. The logo wordmarks become SVG, so the Cinzel and Kufi fonts aren't needed |
| expo-splash-screen, expo-localization | **Keep** | — |

### Content

| Item | Verdict | Reason |
|---|---|---|
| `/content`: one Markdown file per chapter, JSON for tests and resources, `manifest.json` | **Keep** | Fits this content well: Arabic paragraphs plus structured questions |
| Permanent string IDs | **Keep**, plus a lock file | Guarantees IDs never change between re-runs |
| Zod + `content:check` in CI | **Keep** | — |
| Markdown → HTML build step | **Keep** | — |
| FTS5 search index built on first launch | **Change:** build the index at build time, inside `content.db`, and ship it with the app | About 6 million characters of Arabic would make first-launch indexing slow on a cheap phone. A prebuilt index means search works instantly and gets tested in CI. SQLite's own accent removal does **not** strip Arabic harakat (I tested it), so we must index a normalized copy anyway. An updated `content.db` ships via EAS Update |
| Content fixes via EAS Update | **Keep** | — |

### User data (on the device)

| Item | Verdict | Reason |
|---|---|---|
| expo-sqlite + Drizzle ORM 0.45 (stable; 1.0 is still a release candidate) | **Changed in Phase 3: expo-sqlite with plain SQL, no Drizzle** (your decision, 6 Dec 2026) | `src/db/` reads and writes `user.db` with small typed functions and numbered migrations, the same way the app reads the books. One library fewer; users see no difference |
| MMKV v4 (4.3.2) + Nitro | **Keep** | Settings, and persistence for Zustand |
| Permanent storage location | **Keep, plus one rule** | The user database and MMKV live in the documents / files folder, which is backed up. **`content.db` goes in a cache / no-backup folder.** It's read-only and gets re-copied from the app if missing. Otherwise its size would exceed Android Auto Backup's 25 MB limit and break the user's backups |
| Android Auto Backup, iOS backup, Export / Import | **Keep** | The design already has "Backup (file)" in Profile |

### Reader

| Item | Verdict | Reason |
|---|---|---|
| WebView reader (react-native-webview 14) with our own bundled page | **Keep** | Needed for text selection, highlights, mixed Arabic and Latin, and the harakat toggle |
| Anchors: chapterId + start / end offsets + quote | **Keep**, plus a paragraph ID and a few words of context on each side | Survives edits elsewhere in the chapter. A note whose text can't be found is kept and flagged, never deleted |
| Typed postMessage messages | **Keep** | — |
| EPUB (@epubjs-react-native) | **Remove** | There are no EPUB sources |
| PDF viewer | **Remove** | There are no PDFs in the content |

### Payments

| Item | Verdict | Reason |
|---|---|---|
| react-native-purchases 11 (RevenueCat) | **Keep** | — |
| react-native-purchases-ui | **Remove** | The design has its own paywall |
| One non-consumable `premium_lifetime` → entitlement `premium` | **Keep** | One-time purchase decided (Q1). The paywall shows a single price instead of the design's three plans |
| `usePremium()`, `canAccess()`, Restore, edge cases, debug menu | **Keep** | — |
| Light obfuscation of premium content | **Not worth it** | The books are classical texts that are also available online. Obfuscation doesn't stop anyone determined, and it adds build complexity |

### Build and release

| Item | Verdict | Reason |
|---|---|---|
| EAS Build profiles; dev builds use a separate app ID | **Keep** | — |
| EAS Submit | **Keep** | — |
| EAS Update (fingerprint runtime version, one channel per profile) | **Keep** | — |
| `app.config.ts` + EAS environment variables | **Keep** | — |
| No `ios/` or `android/` folders in git; config plugins instead | **Keep** | — |
| GitHub + GitHub Actions | **Keep** | This folder isn't a git repository yet; set up in Phase 0 |

### Quality

| Item | Verdict | Reason |
|---|---|---|
| ESLint (eslint-config-expo) + Prettier | **Keep** | — |
| Jest + React Native Testing Library | **Keep** | Adding tests for search normalization, the converter's output and the fiqh generators |
| Maestro | **Keep** | Adding flows for a fiqh exercise and for switching to Arabic |
| Sentry (@sentry/react-native ~8.28, the version SDK 58 pins) | **Keep** | — |
| PostHog (anonymous, opt-out) | **Keep** | The opt-out switch isn't in the design; I'll add it under Settings → Data |
| `npx expo-doctor` after every dependency change | **Keep** | — |

### Layout, accessibility and translations

| Item | Verdict | Reason |
|---|---|---|
| Layout by window size, not device type | **Keep** | The design has phone and tablet layouts (the tablet has a rail and split panes) |
| Dark mode + reader themes | **Keep** | Tokens exist for light and dark, plus the sepia reader theme |
| Screen-reader labels, 44 pt tap targets, system font scaling | **Keep** | The design already specifies labels and 44 × 44 targets |
| i18next + react-i18next + expo-localization | **Keep** | 3 languages from day one, including right-to-left |

### Libraries to add

I'll confirm each one with you before installing.

| Library | Why |
|---|---|
| expo-notifications | Daily reminder at a chosen time. Local notifications only; no server |
| expo-audio | Intro sound when the app opens, and the "Listen" button. **Added 10 Dec 2026** (owner's OK) for the intro sound; playback only, so no microphone permission and no config plugin |
| expo-sharing, expo-document-picker | **Added in Phase 7:** the backup file out (share sheet: Files, Drive, Telegram…) and back in |
| posthog-react-native | **Added in Phase 7:** anonymous usage counts, with the off switch |
| react-native-svg | The design's icons, score rings and logos are SVG |
| expo-updates | For EAS Update, and to restart the app after switching to or from Arabic |
| Build-time only (never in the app) | mammoth, exceljs, markdown-it (+ footnote), tsx. Node's built-in SQLite builds `content.db`. (markdown-it-attrs was tried in Phase 1 and removed: it lost paragraph IDs.) |

### User data stored on the phone

Built in Phase 3 (`user.db`, `src/db/`): reading position per book and chapter, bookmarks, highlights and notes, with migration 1 and an upgrade test.

Built in Phase 4 (migration 2, `src/db/attempts.ts`, `src/db/stats.ts`):
- `attempts`: every finished test, Quduri or fiqh, practice or exam (score, wrong, skipped, time limit, timed out). Its answers are not kept one by one; the per-question stats below are.
- `question_stats`: per Quduri question, how often answered and right, "ever right" (= solved, for "only unsolved") and "last right" (0 = a mistake for "work on mistakes"). Fiqh questions are generated afresh, so they have no per-question stats.
- `activity_days`: the phone's local date with answers, right answers and reading time; the streak and the weekly goal come from it.
- `exercise_results`: best and last score per fiqh chapter and exercise.

Built in Phase 5 (migration 4, `src/db/flashcards.ts`; `user.db` is now at version 4):
- `flashcard_reviews`: one row per fiqh memory card once it has been studied in today's review: its chapter, step (how many "Know" in a row), the day it is due again, the first and the last day it was studied. "Again" brings it back tomorrow; "Know" moves it 3, then 7, then 21 days ahead (Q10). Up to 10 new cards a day per chapter. The chapter's memory-card exercise is free practice and does not change this schedule.


- **SQLite (backed up):**
  - reading position per book and chapter
  - bookmarks
  - highlights and notes
  - test attempts (scores)
  - per-question stats (solved / last answer)
  - active days (for the streak and weekly goal)
  - fiqh exercise results (best / last)
  - flashcard review schedule
- **MMKV (backed up):**
  - theme, font defaults and per-book overrides, language
  - onboarding seen
  - intro sound and reminder settings
  - analytics opt-out
  - last known premium flag (a cache only)

The schema can only change through a migration, and every release is tested by upgrading from the previous version.

---

## 7. Risks and things the stack doesn't do well

1. **Switching to or from Arabic restarts the app.** React Native applies right-to-left layout only at startup. After the user confirms, the app restarts automatically (about 1 second).
2. **The text-selection menu in the WebView**, especially on iOS. The design's custom dark toolbar has to replace the system Copy / Look Up menu. *Phase 3: done and checked on Android (no system menu; our toolbar follows the selection). iOS: checked on the iPhone simulator on 7 Dec (no system menu; our toolbar shows). A real iPhone is still to come.*
3. **Arabic search** needs our own normalization for harakat and alef forms. It will have tests.
4. **al-Jawhara is very large.** It will be split by chapter, and by section where a chapter is huge, so each reader page stays fast.
5. **NativeWind v4 with Reanimated 4.7.** I'll verify it in Phase 0, and the fallback is ready.
6. **iPhone testing is postponed (Android first).** iOS-only problems may show up late. To limit that, CI builds the iOS bundle on every push, and the code avoids platform-specific paths unless needed. EAS can only install dev builds on a physical iPhone with a paid Apple Developer account, so that account is needed before iPhone testing starts.
7. **Xcode is installed, but its command-line tools point to the wrong place.** You'll need to run one command, which asks for your password. I'll give it to you in Phase 0.
8. **Bundled premium content can be extracted** from the app file. There's no server, so this is accepted.
9. **Google Play's 12-tester / 14-day rule applies to us.** New personal accounts must run a closed test with at least 12 testers, opted in for 14 days in a row, before they can publish to production. The closed test starts at the beginning of Phase 4 (Q14). It also means some Play Console paperwork moves earlier, from Phase 8 to Phase 4: a privacy policy link, the Data safety form, the content rating and a draft store listing.
10. **Rights.** al-Lubab is a modern edited edition with the editor's notes. Since the app is paid, the client should confirm they have the rights to every text, the translations and the Uthman Taha font (Q13).
11. **New emoji in the fiqh banks** may show as empty boxes on older Android phones. I'll replace those few with icons (§9).
12. **Your contact details on the store listing.** EU rules may treat an individual who sells an in-app purchase as a "trader". Both stores then show a trader's contact details (such as address, phone and email) to EU users. We'll go through the options in Phase 6, before any purchase goes live.

---

## 8. Decisions on the open questions

On 26 Nov 2026 you chose **"use your picks"**, so every question is decided as I recommended, with one exception. For Q14b you corrected me the same day: the store accounts are personal, not an organization's. Q13–Q15 still need information from you or the client; see "Still needed from you" below.

| # | Topic | Decision |
|---|---|---|
| Q1 | Paywall model | **One-time purchase only.** The paywall shows a single price, with no monthly or yearly plans. Product ID `premium_lifetime` → entitlement `premium` |
| Q2 | What's free | **Free:** reading the Quduri text; the Volume 1 tests (Tahara → Hajj, 292 questions); the Zakat chapter with all its exercises and tables. **Premium:** tests for volumes 2–4 (879 questions); the al-Jawhara and al-Lubab books; the Fasting and Najasat chapters, with their flashcards and tables. The split lives in one access file, so the client can still change it before Phase 6 |
| Q3 | Library books in v1 | **3 books:** Mukhtasar al-Quduri (one book; its chapters are the kitabs, which are also the test topics), al-Jawhara al-Nayyira and al-Lubab. All three are Arabic only; the source has no Uzbek or Turkish translation of the Quduri |
| Q4 | Resources tab | **Flashcards and Tables** from the three fiqh chapters, plus a "card of the day" taken from the flashcards. Dictionary and Summaries stay hidden until the client supplies that content |
| Q5 | Uzbek spelling | **Convert all Uzbek content to the new letters** (ö ğ ş ç) in the conversion script. The script writes a list of every changed word for the client to proofread |
| Q6 | UI translations | **I draft** the missing Turkish and Arabic UI text; the client proofreads it |
| Q7 | Fiqh sources | **Spreadsheets** for the fixed Zakat and Najasat items (questions, true / false, flashcards, matching, sorting). **HTML apps** for the generators, the tables and all Fasting content. Only these three chapters in v1 |
| Q8 | Reader | **Vertical scrolling** with a progress slider. "Page X / Y" counts screens in the current chapter |
| Q9 | Progress rules | Solved = answered correctly at least once. "Only unsolved" = never answered correctly. Mistakes to review = the last answer was wrong. A streak day = at least 1 question answered or about 2 minutes of reading. Weekly goal = 5 days, not editable in v1 |
| Q10 | Flashcard schedule | Simple spaced repetition. "Again" brings the card back tomorrow; "Know" moves it to 3, then 7, then 21 days |
| Q11 | Currency | **Changed on 26 Nov 2026:** the money is named **söm** in Uzbek, **TL** in Turkish and **dirham** in Arabic, in the content and in generated questions; the amounts stay as written |
| Q12 | Intro sound and reminder | Sound **on by default**. It needs a short sound file from the client. **Changed in Phase 7 (your brief, 10 Dec 2026):** until the file arrives, Profile shows the row as "Soon" instead of hiding it; expo-audio is added only when the file exists. **Done 10 Dec 2026:** the client's 11-second recording plays once when the app opens; Profile → "Kiriş ovozi" turns it off. It stays quiet when the phone is on silent (or vibrate on Android); on Android it lowers other apps' sound while it plays (iOS doesn't allow that together with obeying the silent switch, so there it plays alongside). The daily reminder is **off** until the user turns it on; the notification permission is asked at that moment |
| Q14 | Store accounts | **Personal accounts in your own name**, on both Google Play and Apple; not an organization. No D-U-N-S number is needed. Because Google Play is a new personal account, we must run a closed test with at least 12 testers for 14 days in a row before production (Phase 4) |
| — | Platform order | **Android first** (your decision, 26 Nov 2026). The Apple account and iPhone testing come later. Until then, CI builds the iOS bundle on every push, so iOS-breaking changes still show up early |
| Q16 | Folder names | **Done:** renamed to `design/` and `resources/`. Only the two folder names changed |
| R1-Q1 | Unsaved notes | **A changed note asks before it is thrown away** (your decision, 9 Dec 2026, Review 1): the note sheet's close button, the dimmed area, Android's Back and the tablet card's Cancel ask "Discard your changes?" (Discard / Keep writing). An untouched note closes at once |
| R1-Q2 | Mistake reviews | **"Review mistakes" rounds are no result to compare with** (your decision, 9 Dec 2026, Review 1): they are left out of "best result", "last result" and "vs previous", and their result screen shows no comparison. Their answers still count (solved questions, mistakes, the streak) and they stay in History |

### Still needed from you

| # | What | Needed by |
|---|---|---|
| Q13 | The client's written confirmation that they have the rights to publish al-Lubab (an edited edition), al-Jawhara, the translated questions and the Uthman Taha font in a paid app | Before the first public release (Phase 8) |
| Q14a | Apple Developer Program account, enrolled as an individual. Your name is shown as the seller. **Postponed:** Android first | Before iPhone testing starts (at the latest Phase 9) |
| Q14b | Your personal Google Play developer account ($25 one time; Google verifies your identity) | Start of Phase 4 |
| Q14d | **12 testers** for the closed test: people with an Android phone and a Google account. They must opt in and stay in for 14 days in a row (friends, students, colleagues) | Start of Phase 4 |
| Q14c | Your GitHub account and repository name, and your Expo account name | Start of Phase 0 |
| Q15 | Confirm the app IDs `app.rosihun`, `app.rosihun.preview` and `app.rosihun.dev`. They are based on the rosihun.app domain; tell me if you'd prefer something else. Also tell me whether there is a website for the Privacy, Terms and support links | The IDs are used from Phase 0 and become permanent at the first Play upload (Phase 4). The privacy policy link is needed for the closed test in Phase 4; Terms and support by Phase 6 |

---

## 9. Decisions I made (correct me if any are wrong)

1. **Design format:** working from the HTML export. PNG and PDF moved to `design/_unused/`; `logos/` kept as brand assets.
2. **Text size:** the 6-step size scale from the Typography board is used everywhere. This resolves the reader / Fonts inconsistency.
3. **Phone exam mode:** adapted from the tablet's exam screen (T5). On phone, the question map opens as a bottom sheet.
4. **Undesigned layouts:** tablet portrait and phone landscape are adapted with breakpoints (phone layout; rail from 768 pt; split panes from 1024 pt). Screenshots: the Phase 2 review page (link in `docs/PROGRESS.md`).
5. **Undrawn states:** loading, empty, error, offline, locked and "soon" screens are designed with the existing tokens. Screenshots: the Phase 2 review page (link in `docs/PROGRESS.md`).
6. **Test language:** tests follow the UI language (UZ / TR / AR). Passages and commentary are always Arabic.
7. **Answer order:** options are shuffled on each attempt and re-lettered A–D. Questions the script detects as order-dependent are not shuffled.
8. **Question types:** the data format supports multiple-answer questions (design AR4), but the current content has only single-answer questions.
9. **Weak topic:** under 70%, as in the design.
10. **Analytics opt-out:** a switch under Settings → Data (required by the brief, but not in the design).
11. **Icons:** the design's own SVG icons, not an icon library. The logo wordmarks are SVG too.
12. **Book covers:** generated like the design (colour + Arabic title); no cover images needed.
13. **Search index:** prebuilt into `content.db` (§6).
14. **Emoji:** the few emoji that older Android can't display are replaced with icons.

---

## 10. Implementation plan

At the end of every phase I run the typecheck, lint and tests, give you a short summary and steps to test on your iPhone and Android phone, and **stop for your review.** This file gets updated as phases finish. Progress notes go in `docs/PROGRESS.md`.

### Phase 0 — Setup

**Status: ✅ done, approved 26 Nov 2026.** Progress notes in `docs/PROGRESS.md`.

**Your prerequisites** (I'll remind you):
- Expo account and GitHub repository.
- Android phone ready to install an APK from a link.
- Later, for the iPhone: Apple Developer account and the Xcode switch command.

**Tasks:**
- `git init`, `.gitignore`, connect to GitHub.
- Expo SDK 58 TypeScript project in the repo root; TypeScript strict; ESLint + Prettier; `@/` import paths.
- Expo Router with typed routes, and the 5 tabs as placeholders.
- NativeWind v4 + Tailwind 3 with the design tokens (light and dark). Verify Reanimated 4.7, or switch to the fallback and tell you.
- Bundled fonts, and a font-coverage check for every Google font.
- i18next with uz / tr / ar; right-to-left switching with restart.
- MMKV + Zustand persistence. Confirm the real storage folders on iOS and Android, and record them in docs.
- Sentry (DSN from EAS environment variables, `sendDefaultPii` off) with a test error.
- `eas.json` with development / preview / production profiles. `app.config.ts` with three app IDs. EAS Update channels with the fingerprint runtime version.
- Dev build installed on your Android phone (iPhone later).
- GitHub Actions: typecheck, lint, tests, `content:check` (stub for now), expo-doctor.
- `CLAUDE.md` + `AGENTS.md` (rules + architecture) and `docs/PROGRESS.md`.

**Done when:**
- The dev build opens on your Android phone and shows the 5 placeholder tabs in Uzbek and in Arabic (right-to-left), with the right fonts. The iOS bundle builds in CI.
- A test error shows up in Sentry.
- CI is green on GitHub.
- `expo-doctor` passes.

### Phase 1 — Content pipeline

**Status: ✅ done, approved 26 Nov 2026 (branch `phase-1-content`).** Task plan: `docs/plans/2026-11-26-phase-1-content.md`.

**Tasks:**
- `scripts/content/`: Word → Markdown for the 3 books (heading fixes, al-Jawhara chapter detection, paragraph IDs, footnotes, Quran brackets).
- Question books → `questions.json` (3 languages merged, answers, topics, links to book passages).
- Excel → fiqh JSON (Zakat, Najasat); extract the Fasting data and the tables from the HTML apps.
- Bring in the fiqh question makers: the client's own code, copied unchanged by the build (your decision, 26 Nov 2026), shown in our design; tests prove they match the original HTML apps output for output.
- Uzbek letter conversion (ö ğ ş ç) and its change report for the client.
- `ids.lock.json` (permanent IDs).
- Zod schemas shared by the build, the check and the app; `npm run content:check`.
- Markdown → HTML; build `content.db` (chapters, questions, fiqh data, search index over normalized text).
- App loaders (`src/content/`): open `content.db`, typed queries.
- Review pages in `content/_review/` for proofreading.

**Done when:**
- Running `content:build` twice gives identical output.
- `content:check` passes, and fails on a deliberately broken file.
- The counts match the sources (1,171 questions × 3 languages).
- At least 95% of question → passage links resolve, and the rest are listed in a report.
- **You proofread** sample chapters and 20 questions per language in the review pages, and approve the format.

### Phase 2 — Navigation and every screen, with real content (no premium yet)

**Status: ✅ done, approved 6 Dec 2026 (branch `phase-2-screens`, merged into `main`).** Task plan: `docs/plans/2026-12-02-phase-2-screens.md`; screen-by-screen check: `docs/plans/phase-2-screens-check.md`; notes in `docs/PROGRESS.md`.

**Brought forward from Phase 4 (your decision, 2 Dec 2026):** a simple practice test. You can choose topics, answer real questions (Quduri and the three fiqh chapters), see right / wrong with the passage and commentary, and get a result by topic. Nothing is saved yet.

**Tablet portrait and phone landscape:** the side rail from 768 pt wide; the two-pane screens (Library split view, side-by-side Home cards, three-column test builder) only from 1024 pt wide. A tablet in portrait uses the one-pane screens.

**Tasks:**
- Every route: Welcome / language, Home, Library, Book detail, Reader shell, Notes, Tests (builder UI), Fiqh chapters (shells), Resources, Profile / Settings, Fonts, About (3 languages).
- Phone and tablet layouts (rail, split views) in portrait and landscape.
- Dark mode. Right-to-left. All UI text through i18next.
- The undrawn states (§3.3).
- A screen-reader label on every button and icon.

**Done when:**
- Every screen in the design is reachable on phone and tablet in UZ / TR / AR with real book and test data, and looks like the design.
- A Maestro smoke test visits every tab.
- You've reviewed screenshots of the undrawn states and the undesigned layouts.

### Phase 3 — Reader

**Status: ✅ done, approved 7 Dec 2026 (branch `phase-3-reader`, merged into `main`).** Task plan: `docs/plans/2026-12-06-phase-3-reader.md`; notes in `docs/PROGRESS.md`. User data uses plain SQL on expo-sqlite, without Drizzle (your decision, 6 Dec 2026). Checked on Android emulators and the iPhone simulator; a fresh reviewer's critical and important findings are fixed.

**Tasks:**
- Test the text-selection toolbar on iOS and Android first.
- `reader-web/`: HTML / CSS / JS with the bundled fonts; themes, sizes, line spacing, harakat on / off, mixed-direction text.
- Typed app ↔ reader messages.
- Save and restore reading progress; "Continue reading".
- Bookmarks.
- Highlights in 4 colours, adjusted per theme.
- Notes: a sheet on phone, a panel on tablet.
- Notes list with filters and search.
- Table of contents.
- Search inside a book and across all content, ignoring harakat and handling both Uzbek spellings.
- "Read in book" links from questions, which open the passage with a temporary highlight.
- The user-data database (`user.db`: schema, first migration) and a migration-upgrade test.

**Done when:**
- On both phones you can open a chapter and change theme, font, size and harakat.
- You can highlight, add a note and bookmark; after closing and reopening the app it returns to the same spot.
- Search finds a word typed with or without harakat, and in either Uzbek spelling.
- "Go to text" works from Notes.
- Highlights survive a content re-build (automated test).
- The Maestro flow "open book → highlight → comment" passes.

### Phase 4 — Tests

**Status: ✅ app part done, approved 8 Dec 2026 (branch `phase-4-tests`, merged into `main`).** Task plan: `docs/plans/2026-12-07-phase-4-tests.md`; notes in `docs/PROGRESS.md`. Everything in the app is done and checked on Android emulators (phone and tablet, Uzbek and Arabic, light and dark) and the iPhone simulator. **The closed test is not live yet:** the kit is ready in `docs/play/` (listing texts, privacy policy, Data safety and content rating answers, a step-by-step guide), and it waits for your Google Play account, the privacy policy page and the 12 testers. The app icon is still Expo's placeholder (the logo icon is a Phase 8 task; decide whether to bring it forward).

**Your prerequisites:**
- Your personal Google Play developer account.
- 12 testers ready to join the closed test.

**Tasks:**
- **Closed test on Google Play**, required before production for new personal accounts. The test build is the Phase 3 app, where reading already works; testers get updates as Phase 4–5 progress.
  - First, the basic Play Console setup: a draft store listing (name, short texts, icon, a few screenshots), a privacy policy link, the Data safety form and the content rating. I'll confirm the exact list in Play Console at the time.
  - Then upload the build and invite the 12 testers. The 14 days count from when all 12 have opted in.
- **Builder:** books, topics and counts already work (Phase 2); still to do: "only unsolved" (needs saved answers), exam mode, time limit.
- **Question engine:** random selection and shuffled options already work (Phase 2); saving every answer is new.
- **Practice mode:** already works without saving (Phase 2: feedback, the Quduri passage and al-Jawhara commentary, "Read in book", the **yellow "!"** for passages not in the book files). Phase 4 saves the answers and makes "Read in book" open the passage (Phase 3 reader).
- **Report a problem** (your request, 26 Nov 2026): a button on every question screen. It opens the phone's email app, addressed to the admins, already filled in with the question's details (ID, volume and number, topic, the question and options in the user's language, the right answer, the user's answer, app version) and room for the user's own message. There is no server, so the phone's own email app sends it. The admin address is to be confirmed.
- **Exam mode:** timer and auto-finish, flags, question map.
- **Results:** score, per topic, weak topics, change vs the previous attempt, time; review wrong / skipped; history; "work on mistakes".
- **Stats:** solved, % correct, lessons read, streak, weekly goal.
- **Fiqh chapters:** tests with generators, tables, and the 6 exercises (calculation workshop, matching, sorting, true / false, flashcards, class competition); best and last result.

**Done when:**
- Unit tests pass for scoring, selection, the unsolved / mistakes rules and every generator.
- The Maestro flow "take test → see result" passes.
- You finish a practice test and an exam on both phones.
- Every fiqh exercise works in all 3 languages.
- The closed test is live with at least 12 testers opted in, so the 14-day count has started.

### Phase 5 — Resources

**Tasks** (Q4):
- Flashcards hub for the three fiqh chapters, with the review schedule (Q10).
- Tables from the three fiqh chapters.
- Card of the day, picked from the flashcards.
- Dictionary and Summaries stay hidden. Their screens get built only when the client supplies content.

**Done when:**
- "Review N today" counts correctly over several days (unit test with fake dates).
- Tables and flashcards work in all 3 languages and themes.

**Status: ✅ done, approved 10 Dec 2026 (branch `phase-5-resources`, merged into `main`).** Task plan: `docs/plans/2026-12-10-phase-5-resources.md`; notes in `docs/PROGRESS.md`. Resources has the "Review N today" card with today's progress, a study screen (turn the card, "Know" / "Again"), deck rows that open their chapter's review, the tables and the card of the day. Home's flashcards shortcut shows how many cards are due. No library added.

### Phase 6 — Premium

**Status: app part done and approved 11 Dec 2026 (branch `phase-6-premium`, merged into `main` 12 Dec 2026); not finished: the real purchase waits for your prerequisites.** Task plan: `docs/plans/2026-12-11-phase-6-premium.md`; notes in `docs/PROGRESS.md`. RevenueCat (react-native-purchases, your OK; 11.1.1 since 12 Dec 2026, because 12.x can't be built for iOS with Expo yet) with `usePremium()` remembered offline, the paywall with the store's price and every purchase outcome, Restore in the paywall and Profile, and the test-build menu (Premium preview, content version, delete data). Built and tested against a RevenueCat stand-in: **the real purchase, restore after reinstalling and airplane mode on a Play build wait for your prerequisites below** (the keys in `app.config.ts` are empty). `docs/play/` is updated for purchases.

**Your prerequisites:**
- Google Play payments profile.
- RevenueCat project.
- First build uploaded to the internal testing track.
- In-app product created with its final ID.
- You added as a license tester.

**Tasks:**
- RevenueCat SDK; `usePremium()`; `canAccess(contentId)` as the only access check.
- The paywall as designed, but with one plan and one price (Q1). It shows which locked item brought the user there.
- Restore in the paywall and in Settings.
- Cancelled, pending, failed, offline and already-owned cases.
- Dev-only debug menu: toggle premium, reset data, show content version.

**Done when:**
- On your Android phone (internal testing build), locked content opens the paywall, and a test purchase unlocks everything with no restart.
- Restore works after reinstalling.
- Premium stays unlocked in airplane mode.
- The `canAccess` unit tests pass.
- The Maestro paywall and restore flows pass.

### Phase 7 — Settings, translations, export / import, analytics, accessibility

**Tasks:**
- Language switch with the automatic restart.
- Default fonts, app theme.
- Intro sound (expo-audio); daily reminder (expo-notifications).
- **Export / Import:** a JSON file with a version number, validated on import, with a Replace or Merge choice. It must include every `user.db` table, the flashcard schedule (`flashcard_reviews`, Phase 5) too.
- **Analytics:** PostHog, anonymous; all event names in one file; the opt-out switch.
- **Translations:** full pass in uz / tr / ar, with the client proofreading.
- **Accessibility:** VoiceOver and TalkBack, large system font sizes, contrast, 44 pt targets.

**Status: ✅ done, approved 10 Dec 2026 (branch `phase-7-settings`, merged into `main`).** Task plan: `docs/plans/2026-12-10-phase-7-settings.md`; notes in `docs/PROGRESS.md`. Daily reminder, the language switch asks before the restart, backup file (save / restore, Merge or Replace), anonymous statistics with the off switch (sends nothing until you add the PostHog key), the lint rule against hard-coded text, the accessibility pass, and the proofreading sheet for the client. The intro sound is shown as "Soon" (no recording yet).

**Done when:**
- Exporting on one phone and importing on the other restores highlights, notes, bookmarks, progress and test history.
- The opt-out stops all events (checked in PostHog).
- The main flows can be completed with VoiceOver and with TalkBack.
- A lint rule blocks hard-coded UI text.

### Phase 8 — Android release

**Tasks:**
- App icon, adaptive icon and splash screen from the logo.
- Final Play listing texts and screenshots (phone and tablet).
- Support URL. Update the privacy policy, Data safety form and content rating for the finished app; their first versions were done in Phase 4 for the closed test.
- Production build; full Maestro run.
- **Apply for production access.** The closed test must have had 12 testers opted in for 14 days in a row, and Google asks a few questions about how the test went.
- Production rollout.

**Done when:**
- The app is live on Google Play (or in review).
- Crashes are monitored in Sentry.

### Phase 9 — iOS release

**Tasks:**
- App Store Connect app; Paid Apps Agreement, tax and bank details.
- In-app product, connected in RevenueCat.
- Sandbox purchase test.
- App Privacy form.
- iPhone and iPad screenshots.
- TestFlight, then App Store review.

**Done when:** the app is approved on the App Store.

---

## 11. Accounts and store setup timeline

| When | What |
|---|---|
| **Now** | Expo account (free, done). GitHub account and repository. Start finding **12 testers** for the Google Play closed test |
| Before iPhone testing | **Apple Developer Program ($99 / year)**, enrolled as an individual. Your name is shown as the seller; no D-U-N-S number is needed |
| Phase 0 | Sentry project (free): get the DSN |
| End of Phase 3 / start of Phase 4 | Personal Google Play developer account in your name ($25; Google verifies your identity). Draft store listing, privacy policy link, Data safety form, content rating. **Closed test: 12 testers opted in for 14 days in a row**, required before production for new personal accounts |
| Phase 6 | Play payments profile (merchant account). Upload a build with the billing permission to internal testing. Create the in-app product. Create the RevenueCat project and connect Play. Add the license tester |
| Phase 7 | PostHog project (free): get the API key |
| Phase 8 | Apply for production access (after the 14-day closed test). Final listing and screenshots, support URL |
| Phase 9 (or earlier) | Apple: Paid Apps Agreement, tax, bank details. App Store Connect app. In-app product. RevenueCat iOS app. App Privacy form |
