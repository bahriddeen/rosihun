# The client's quiz apps — what the content build takes from them

Source: `resources/QUİZ uçun namuna/{Zekat,Necaset,Oruc}_Quiz_Uygulamasi.html` (read-only). Each file has
two inline scripts: an **engine** (`var ZK = (function(){ … return {…}; })()`, no browser needed) and a
**UI** script. `loadQuizApp.ts` runs both in a Node sandbox; the UI script runs without its last line
(`setLang(LANG);`, which draws the page). Languages are switched with `ZK.setLang('tr' | 'ar' | 'uz')`,
randomness with `ZK.setRng(fn)`.

Q7 (docs/PLAN.md): the spreadsheets are the source of the fixed Zakat and Najasat exercises; the apps are
the source of the generators, the reference tables and all Fasting content.

## Taken as content (`content/fiqh/<chapter>/`)

| App | Data | How it is read | Output |
|---|---|---|---|
| Zakat | Reference page (5 tables: camel, cow, sheep, crops/ushr, fitr) | UI constant `REF` (HTML per language) | `tables.json` |
| Najasat | Rulings table (15 issues × Abu Hanifa / Abu Yusuf / Muhammad) and the two definitions | engine `refHTML()` per language (built from `ITEMS`, `HK`, `MUG`, `MUH`) | `tables.json`; cross-checked cell by cell with the spreadsheet's rulings sheet (identical) |
| Fasting | Reference page (6 tables) | UI constant `REF` | `tables.json` |
| Fasting | 36 concept questions (`CONCEPT_TEST` + `CONCEPT_EXTRA`); the first option is the right one | engine `concepts()` | `questions.json`, and `flashcards.json` (front = question, back = right answer, as the app's card mode does) |
| Fasting | Fixed matching sets: Terms, Hilal testimony, Who does what | engine `matchSets()`, sets without `gen` | `matching.json` |
| Fasting | Sorting sets: Does it break the fast?, Intention deadline, Iʻtikaf rulings, What is due? | engine `sortSets()` (fixed in every run) | `sorting.json` |

Five header rows missing in some languages are filled in by `tableFixes.ts`, using the apps' own wording,
and listed in the review report for the client to confirm.

## Generator data (ported with the generators, Tasks 11–13 — not content)

- **Zakat:** `genCamel`, `genCow`, `genSheep`, `genCrop`, `genCash`, `genFitre` (exposed as `ZK.GENS`), the
  calculation workshop (`calcNew` in the UI script), the random matching sets "camel count → zakat" and
  "sheep count → zakat"; data `TERM`, `EMO`, `CROPS`, `VEG`, `RAIN`, `EFF`, `PROD`, `ABL`, `CORDER`, `WORDER`.
- **Najasat:** `genHukm`, `genWho`, `genReason`, `genType`, `genAmount`, `genMix` (`ZK.GENS`), the random
  "ruling ↔ reason" matching set and the rulings matrix exercise (`matrixSets()`); data `ITEMS`, `HK`, `IM`,
  `IMG`, `MUG`, `MUH`, `TYP`, `VER`, `FRS`, `DIR`, `CODES`.
- **Fasting:** `genBozan`, `genNiyet`, `genHilal`, `genFidye`, `genSick`, `genMesail`, `genItikaf` (`ZK.GENS`),
  the calculation workshop (`calcNew`), the random matching sets "act ↔ ruling" and "fidya"; data `CODE`,
  `WHY`, `ACTS`, `NTYPES`, `NTIMES`, `WIT`, `FOODS`, `ICODE`, `IACTS`, `HALF`, `SA`.
- **True/false** in all three apps is generated from the questions at random (`tfItem`); the spreadsheets'
  fixed true/false items cover Zakat and Najasat, and the app will generate Fasting's the same way (Phase 4).

## UI only (not needed)

`UI` (app strings; only `UI[lang].cats` is used, for the Fasting topic names), `QZ`, `MT`, `SR`, `CA`, `MX`,
`TF`, `CD`, `RC`, `TCOL`, `TAB`, `CATKEYS`, `CALCCATS`, and Fasting's `TERMS` (a leftover copy of Zakat's).
