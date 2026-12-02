# Phase 2 — screen checklist

Every artboard of the design (`design/…/canvas.json`, 48 artboards) with the app screen that draws it and what was checked. "Checked" means the design page and the app on the Android emulator (Medium Phone, API 37, development build) were compared side by side, and the differences were fixed or listed below.

- **Phone:** Android emulator, Uzbek UI, light theme; dark mode and Turkish spot-checked (2 Dec 2026).
- **Tablet:** Android emulator `Tablet_API_37` (Pixel Tablet, 2560 × 1600), Uzbek UI, light theme, held sideways and upright (2 Dec 2026, Task 14). Arabic on the tablet held sideways: Home, Library, Reader and Tests mirror correctly (rail on the right).
- **AR:** Arabic UI on the phone emulator.
- No iPhone yet: iOS is checked when the owner has one (CI still builds the iOS bundle).

## Screens

| # | Artboard | App screen (route) | Phone | Tablet | AR |
|---|---|---|---|---|---|
| — | Brand — logos, colours, type | `Logo`, `MadrasaMark`, `colors.json` | ✓ | — | ✓ |
| — | Component — Book cover | `Cover` | ✓ | ✓ | ✓ |
| — | Component — Phone tab bar | `TabBar` | ✓ | — | ✓ |
| — | Component — Tablet rail | `Rail` | — | ✓ | — |
| 01 | Welcome | `/welcome` | ✓ | ✓ | ✓ |
| 02 | Home | `/` | ✓ | — | ✓ (AR1) |
| 03 | Library | `/library` | ✓ | — | ✓ |
| 04 | Book — lessons = test topics | `/book/[bookId]` | ✓ | — | ✓ |
| 05 | Reader — highlight & comment | `/reader/[chapterId]` | ✓ (highlights: Phase 3) | — | ✓ (AR3) |
| 06 | Reader — display settings | reader "Aa" sheet | ✓ | — | ✓ |
| 07 | Notes & highlights | `/notes` | ✓ (empty until Phase 3) | — | ✓ |
| 08 | Test builder | `/tests` → Books | ✓ | — | ✓ (AR2) |
| 09 | Question — practice mode | `/practice` | ✓ | — | ✓ (AR4) |
| 10 | Result — by topic | `/practice/result` | ✓ | — | ✓ |
| 11 | Premium paywall | `/paywall` | ✓ | — | ✓ |
| 12 | Resources | `/resources` | ✓ | — | ✓ |
| 13 | Profile & progress | `/profile` | ✓ | — | ✓ (AR5) |
| T1 | Tablet — Home | `/` | — | ✓ | ✓ |
| T2 | Tablet — Library split view | `/library` | — | ✓ | ✓ |
| T3 | Tablet — Reader + notes panel | `/reader/[chapterId]` | — | ✓ (notes: Phase 3) | ✓ |
| T4 | Tablet — Test builder | `/tests` | — | ✓ | ✓ |
| T5 | Tablet — Exam mode | — | — | Phase 4 (exam mode) | — |
| 14 | Settings — default fonts | `/settings/fonts` | ✓ | — | ✓ |
| AR1–AR5 | Arabic UI | the same routes in Arabic | — | — | ✓ |
| — | System — Colour tokens | `src/theme/colors.json` | ✓ | — | — |
| — | System — Typography, layout & direction | `src/theme/fonts.ts`, `AppText`, `ArabicText` | ✓ | — | ✓ |
| 15 | Biz kimmiz? — Özbekça | `/about` | ✓ | — | — |
| 15b | Biz Kimiz? — Türkçe | `/about` (Turkish) | ✓ (tests) | — | — |
| AR6 | من نحن؟ — Arabic | `/about` (Arabic) | — | — | ✓ |
| — | Component — Chapter header / Exercise header | `ChapterHeader` | ✓ | — | ✓ |
| Q1 | Tests → Fiqh chapters | `/tests` → Fiqh chapters | ✓ | — | ✓ |
| Q2 | Chapter · Test settings | `/fiqh/[chapter]` | ✓ | — | ✓ |
| Q3 | Chapter test · answer checked | `/practice` | ✓ | — | ✓ |
| Q4 | Chapter test · result | `/practice/result` | ✓ | — | ✓ |
| Q5 | Chapter · Exercises | `/fiqh/[chapter]/exercises` | ✓ | — | ✓ |
| Q6 | Chapter · Tables | `/fiqh/[chapter]/tables` | ✓ | — | ✓ |
| Q7–Q13 | Workshop, rulings table, matching, sorting, true/false, flashcards, class competition | exercise cards open a "Phase 4" sheet | — | — | — |

## Fixed in this pass (Task 13)

- Home: stats icons and the topic-test arrow as in the design.
- Tests: "Hammasi" no longer cut off (the count choice in the phone footer sizes to its words); the mode button has its menu chevron.
- "Soon" and "Premium" tags sit in the middle of their rows (they were stuck to the top).
- Chapter test: the note's refresh icon.
- Exercises: the design's tile colours (green, blue, red, gold); two new colour pairs for light and dark (`blueTint`/`blueInk`, `redTint`/`redInk`).
- Tables: the camel table, which the source sets in two halves side by side, is shown as one list as in the design.
- Fonts: the IBM Plex sample showed only «بِسْمِ» on Android (the line wrapped and was cut off).
- Notes: the empty state no longer touches the colour filters.
- About: body text in the reading font (Noto Serif), as in the design.
- Book page: the Test button has the design's green outline; the Arabic chapter name sits at the end of the title line; Arabic chapter names were black in dark mode (invisible) — now in the theme's colour.
- Questions: an Uzbek question that starts with an Arabic word read backwards («?kim (faqir) الفقير»); now «الفقير (faqir) kim?».

## Fixed in the tablet and landscape pass (Task 14)

- The two-pane screens (Library split view, Home cards side by side) only from 1024 pt wide. A tablet held upright (800 pt) uses the one-pane screens with the rail: at 800 pt the book page beside the list was too narrow.
- Home on an upright tablet: the cards are stacked, the greeting no longer pushes the search field off the screen.
- Phone on its side: the continue card's buttons wrap instead of being cut off.
- Welcome on a tablet: the Start button keeps a comfortable width (at most 440 pt) instead of the whole screen.
- Test builder on a tablet: the count choice ("Hammasi") sizes to its words; the topics header no longer cuts off its title.
- Screenshots of these layouts and of every state: the review page linked in `docs/PROGRESS.md`.

## Intentional differences

- **Real content instead of the design's sample books:** Quduri, al-Jawhara and al-Lubab, not "Nahv asoslari"; chapter titles, table cells and About text are the client's own wording (e.g. "Bint maxoz (1 yoşli)", the goals as one paragraph).
- **Not built yet, shown as "Soon":** highlights and notes (Phase 3), search (Phase 3), saved results, streaks, weekly goal and "+10 % vs previous" (Phase 4), exam mode and time limit (Phase 4), the seven exercises (Phase 4), daily reminder, backup, restore purchases. Stats start at 0 with a note.
- **Paywall:** one lifetime plan, price "—", Buy disabled until Phase 6; Restore, Terms and Privacy are not links yet. The book title in the item line is not bold.
- **Text size:** − / + buttons with six steps instead of the design's slider (Fonts screen and reader sheet), to avoid a slider library.
- **Font names:** short names ("Noto Naskh", "IBM Plex") shared with the reader sheet, instead of "Noto Naskh Arabic", "IBM Plex Sans Arabic".
- **Fiqh chapter Arabic names** without «كتاب» («الزكاة»), because Najasat is not a كتاب.
- **Resources:** dictionary and summaries hidden (no content, PLAN §8 Q4); the card of the day replaces the term of the day; deck progress has a Soon tag.
- **Exercises:** the same subtitles in every chapter (the design's "Zakotni…" is chapter-specific); Najasat's extra-exercise note is shown in Najasat, not in Zakat.
- **Table chips** use the tables' own titles (no emoji where the source has none).
- **About:** the logo card writes "IRŞOD MADRASASI" on one line; section icons by position.
- **Book page:** no "⋯" menu (nothing to put in it before Phase 3); the Arabic chapter name is extra (the sample books have none).
- **Premium tags** are hidden while the development "Premium preview" switch is on.
