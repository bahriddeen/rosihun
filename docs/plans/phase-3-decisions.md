# Phase 3 — decisions made during the work

Every decision taken while building Phase 3 where the plan left a choice, in the order they were made, copied from the progress ledger. Each one says what it costs if it was the wrong call. Tell me any you want changed.

## Decisions

- **Task 1:** `injectedMessages` moves to Task 3 (it decodes `toPageScript`, defined there); the mock puts its injectJavaScript jest.fn on the rendered View as a prop, so tests read it by testID, no ref — cost if wrong: none (test helper only).
- **Task 1:** toolbar colours (colors.json reader.swatches / reader.toolbar, plus shadow #00000040 = the design's rgba(0,0,0,0.25)) and a presentational `SelectionToolbar` made now instead of Task 7 — the lab must show the design's real toolbar on the device; Task 7 adds the edit form and `toolbarPosition` — cost if wrong: small rework in Task 7.
- **Task 1:** `src/features/reader/web/typedWebView.ts` exports `TypedWebView = WebView<object>` — WebView 14's class type `WebViewProps & P` with P = undefined is `never` under TypeScript 6; every web view uses TypedWebView — cost if wrong: none at run time.
- **Task 1:** strings `reader.toolbar.{label,highlight,note,copy}` (design labels "Sariq bilan belgilaş", "Izoh", "Nusxa oliş") added now; colour names reuse `notes.<colour>`.
- **Task 1:** Step 6 (device check) runs when the two EAS builds finish; Task 2 starts meanwhile (no shared code) — cost if wrong: none.
- **Task 2:** user.db opens just before content.db (UserDbProvider wraps ContentProvider), not in parallel — a provider renders its children only once open, and user.db opens in milliseconds; the splash waits for fonts + user.db + content.db (or a user.db failure) — cost if wrong: a few ms of splash.
- **Task 2:** `userDb.tooNew` is two strings, `userDb.tooNewTitle` / `tooNewBody`; ContentErrorScreen takes optional `title`, `body`, `onRetry` (no Retry when absent) instead of a second screen — cost if wrong: none.
- **Task 2:** `useUserDb()` lives in src/db/userQuery.ts (re-exported from UserDbProvider.tsx); test helper `emptyMemoryUserDb()` (no tables) added next to `memoryUserDb()` for migration tests; render options gained `userDb` through a shared `Databases` wrapper.
- **Task 3:** page tests run in a second Jest project (`reader-web`, jsdom, plain babel-jest): jest-expo's setup throws "Cannot redefine property: window" under `@jest-environment jsdom` — cost if wrong: none.
- **Task 3:** esbuild target `chrome69` + `safari15` instead of `chrome61` + `safari13` — esbuild cannot lower destructuring for those; iOS 15.1 is RN 0.88's minimum, Android WebView updates from the Play Store — cost if wrong: the page fails on a WebView older than 2018.
- **Task 3:** `anchorText` trims whitespace outside the paragraph's element (stored HTML ends with "\n", which is not text in the page) — found by the fixture test.
- **Task 3:** `load` also carries `footnotesTitle` (translated title over the footnotes) and `ReaderLook.accent` (the lesson line's colour) — the page has no translations or app tokens of its own.
- **Task 3:** `Anchor` (+ Zod `AnchorSchema`) defined in bridge.ts now (page messages need it); Task 7's anchor.ts imports it from there.
- **Task 3:** the page logic is `reader-web/src/reader.ts` (`createReader(win, post)`), main.ts only wires it to the web view — so tests can drive it.
- **Task 3:** `--latin-font` applies to `.latin` runs only; Arabic fonts carry Latin glyphs and a unicode-range split would also move brackets and punctuation inside Arabic text to the Latin font. The book text has no Latin runs today.
- **Task 4:** `preparePage(files: PageFiles)` takes the file operations (like `prepareContentDb`), `appPageFiles()` is the real cache folder and `preparedPage()` the once-per-session memo the screen uses (tests mock it) — cost if wrong: none.
- **Task 4:** the page side of `mark` was missing from Task 3: reader.ts adds `.flash` (background `--hl-0`) to the marked paragraphs and removes it after 2.5 s (CSS fades it); page test added — cost if wrong: none.
- **Task 4:** `find` stays null and `highlight` is not read until Tasks 11 / 9 (no half features).
- **Task 4:** the reader is keyed by book, not chapter; the chapter loads over the same web view (an overlay shows loading / not-found / error with Retry while a chapter loads); position reports are kept per chapter.
- **Task 4:** the web view restarts itself (new key) when the system ends its process (`onRenderProcessGone`, `onContentProcessDidTerminate`): without a handler Android crashes the app; iOS would show a blank page — cost if wrong: none.
- **Task 4:** SizeStepper's dots became an "adjustable" element (label "Matn ölçami", value "3 / 6", swipe up/down changes the size).
- **Task 4:** ParagraphView.tsx, the full old paragraphs.ts and its test moved to `_unused/src/features/reader/`; live paragraphs.ts keeps only `chapterNeighbours`; jest ignores `<rootDir>/_unused/`.
- **Task 4:** release-mode speed check uses a TEMPORARY local `usePremium() → true` (al-Jawhara is Premium; the developer switch is hidden in --no-dev bundles because isProductionBuild fails closed) and temporary timing logs; both reverted before the commit.
- **Task 5:** the saved place is read once per chapter (`useSavedPosition`), not through `useUserQuery` — every save notifies user-data listeners, and a live read would send a new `load` and jump the page while scrolling — cost if wrong: none.
- **Task 5:** a failed read of the saved place opens the chapter at the top; a failed reading-summary read shows books as not started (both reported). Reading matters more than the percentages — cost if wrong: a broken user.db shows 0% instead of an error.
- **Task 5:** the library list shows books as not started for the moment the summary is read (no nested loading state inside the list); Home and the book page wait for it (QueryView) — cost if wrong: a brief "Boşlanmagan" flash on the library tab.
- **Task 5:** lesson meta line follows the design: done "Öqildi · 0 / N yeçilgan", current "Hozir öqilmoqda · 0 / N yeçilgan", todo "Hali boşlanmagan" (the solved count arrives in Phase 4); commentary lessons (no tests) show the state alone; the row's screen-reader label ends with the state.
- **Task 5:** added `bookReading(entry, summary)` in readingStatus.ts (last chapter + percent, null = not started) so Home, library and book page decide "started" the same way; `bookProgress` (chapter-index based) is gone.
- **Task 5:** `importRecentOnce` runs in UserDbProvider after opening user.db; a failure is reported ('userDb.importRecent') and the app still opens.
- **Task 6:** `bookmarks` left `PageChapterLoad`; ReaderWebView takes a `bookmarks` prop, puts it into `load` and sends a `bookmarks` message when only they change (no reload) — cost if wrong: none.
- **Task 6:** the in-text ribbon (no design for it) is a 9×15 pt notched mark in the page's gold accent (`--accent`, the lesson line's colour), in the start margin; the header button uses the design's accent fill. `Icon` gained a `filled` option.
- **Task 6:** the header button is disabled until the page has reported what is on screen; removing takes away every bookmark on screen (the button showed them as one); `reader.bookmark` ("… (tez orada)") replaced by `reader.bookmarkAdd` / `reader.bookmarkRemove` in uz/tr/ar.
- **Task 6:** `listBookmarks` leaves out rows whose book id this version does not know (kept in the database).
- **Task 7:** highlights are found again in the APP before the chapter goes to the page (`useChapterHighlights` → `resolveChapterHighlights`), not by the page with a `resolved` message (removed from bridge.ts): the app has every paragraph's text, it is testable in Jest and needs no round trip. The page only draws exact anchors — cost if wrong: none (anchor.ts is page-safe if ever needed there).
- **Task 7:** a highlight not found in its chapter whose start paragraph now lives in another chapter (new query `chaptersOfParagraphs`) moves to that chapter instead of being marked lost; it is found when that chapter opens. Lost highlights are kept (`orphaned = 1`).
- **Task 7:** Latin normalization applies `toNewUzbek` word by word with a two-pointer letter map (sh → ş → s), then strips accents per letter; İ/I/ı → i; apostrophes dropped. Arabic marks list fixed to U+064B–U+065F, U+0670 (see the normalizeArabic finding).
- **Task 7:** the note mark follows the design's look (20 pt circle, 12 pt note icon in the gold accent) on `--line`, not `--ar-ink` as the brief said (Reader.dc.html shows the gold #7A5C1F) — cost if wrong: a colour tweak.
- **Task 7:** Note in the toolbar is not shown until Task 8 wires it (one task away; no half feature). Delete asks first (system dialog) only when the highlight has a note. No bin icon in the design: an outline bin in the same style was added (`trash`).
- **Task 7:** the Task 1 selection lab (screen, route, test, `dev.selection*` strings) moved to `_unused/`; Profile's developer group no longer links it.
- **Task 7:** toolbar below a selection leaves 28 pt (not 8) — Android draws its selection handles under the text (about 23 pt) and they covered the toolbar's top edge — costs 20 pt more distance on iOS, where the handles are small.
- **Task 7:** no "Copied" note on Android 13+ (API 33) — the phone shows its own copy preview there and Android's guidance says apps should not repeat it; iOS and older Android keep the note (copyNotice.ts) — if wrong, Android 13+ users see only the system preview.
- **Task 8:** the phone header's search button waits for Task 11 (search) — a button that does nothing for two tasks helps no one — the header changes once more in Task 11.
- **Task 8:** the phone header drops its separate Notes button; the list opens one sheet with Notes / Bookmarks / Contents (on Contents), and the panel's "All notes" opens /notes?book= — the plan's "list opens ReaderPanel as a sheet" — costs one more tap to reach the notes list from the reader.
- **Task 8:** Cancel only in the tablet card; on the phone the sheet's close button and the backdrop cancel — AR-Reader.dc.html has Save only, and Cancel pushed Save onto a second row on a 412 pt phone.
- **Task 8:** the editor's Delete always asks (Alert), reusing reader.deleteTitle / deleteBody (body only when there is a note); no notes.deleteConfirm key — one wording for both deletes.
- **Task 8:** new bridge message tapNote {id}: a tap on the note mark opens the note; a tap on the highlighted text opens the toolbar (which also has Note) — the brief left the mark's tap unspecified.
- **Task 8:** the quote bar sits on the quote's own start side (right for Arabic in an Uzbek UI), not the UI's start — otherwise the bar stood across the sheet from the text.
- **Task 8:** panel cards show "Bugun, 14:20" / "Keça, …" / 30.11.2026, without the design's "24-bet" (our page numbers change with text size) and without month names (Hermes' Intl month names are uncertain for Uzbek).
- **Task 8:** the note field's border is drawn by a wrapping View — on the New Architecture a TextInput with its own border keeps Android's underline whatever underlineColorAndroid says (seen on the emulator).
- **Task 8:** notes.emptyBody (all three languages) now says how to highlight instead of "comes in the next update".
- **Task 9:** NoteCard context is the stored anchor prefix/suffix (32 letters each, set in Task 7), not 40 — the anchor is what is stored; re-reading the chapter for 8 more letters costs a content read per card — cost if wrong: slightly shorter context.
- **Task 9:** ReaderPanel keeps its own compact cards instead of NoteCard — the 360 pt panel needs the dense design of Tab-Reader.dc.html and taps scroll in place rather than "Go to text"; shares formatWhen — cost if wrong: two card designs to keep in step.
- **Task 9:** Go to text flashes the highlight's first paragraph (existing mark) rather than a new highlight-only flash — reuses the page's flash; the highlight itself stays drawn — cost if wrong: a paragraph-wide flash instead of the words.
- **Task 9:** the book page's Notes tab lists every highlight of the book (with or without a note), Bookmarks its bookmarks, newest first, plus an "All notes" link to the filtered notes screen — the tab count "N izoh" counts those — cost if wrong: owner may want only highlights with a note in that tab.
- **Task 10:** "no nested VirtualizedList" is tested structurally (no RCTScrollView above the contents list in the sheet) instead of a console.error spy — Jest's ScrollView mock never prints that warning, so a spy would pass even when nested; the structural check failed before the fix (watched) — cost if wrong: none found.
- **Task 10:** the reader panel scrolls itself in both variants (Contents: its FlatList; Notes/Bookmarks: a ScrollView), the phone sheet gets scroll={false} — keeps one scroller per screen area — cost if wrong: sheet height changes with the tab (as before).
- **Task 10:** the open chapter is marked "current" even when it was read before; section headings are indented on the Arabic (right) side whatever the UI language — headings are Arabic and right-aligned; a start-side indent was invisible (seen on the emulator) — cost if wrong: small visual.
- **Task 11:** searchAll takes `premium` in its options (not in the brief's signature) — term locks need it and guessing it from the library is fragile — cost if wrong: none.
- **Task 11:** the one-book scope leaves out terms (they belong to no book) and the scope chips show only when Search is opened from a book (`?book=`) — cost if wrong: owner may want terms in the book scope too.
- **Task 11:** an open term shows front and back as a plain row (not pressable); a locked term shows its front with a Premium tag and opens the paywall of its fiqh chapter — flashcard study is Phase 5 — cost if wrong: small.
- **Task 11:** a Latin query does not search the books' Arabic text (it cannot match); lessons in an Arabic UI match only Arabic titles — cost if wrong: none.
- **Task 11:** search results are cached for the session by useContentQuery like other content reads — content never changes while the app runs — cost if wrong: a little memory per distinct query.
- **Task 11:** the reader page now bundles match.ts (and the Uzbek converter): 16 → 19 KB — one matcher on both sides — cost if wrong: 3 KB.
- **Task 12:** page count "N-bet / M" stays stale after the side panel opens until the next scroll (6 → 20 on the first swipe) — not fixed in Phase 3 — cost if wrong: a wrong total for a moment after opening the panel. *(Superseded by the final review: the page now reports again when its width changes, so the count follows.)*
- **Final review:** a selection of only the line break between two paragraphs — the page already sends it with no anchor (empty text), so only Copy is offered; a guard test was added, no code change — cost if wrong: none.

## Final review (fresh reviewer, 7 Dec 2026)

Fixed, each with a test that failed first: a highlight at a paragraph break saved again without end (critical); the reading place lost when the width changes; the Arabic toolbar on the wrong side; highlights found again slowly after a content update; a page restarted by Android going back to where the chapter was opened.

## Small things left for later

- the development tools button covers the tablet reader's Notes button (development builds only).
- the reader's side panel lists notes and bookmarks without a virtualized list and redraws them while scrolling (only noticeable with very many highlights on a wide tablet).
- extra web view hardening: a content security policy on the page, and a stricter check of the page's address.
- a failed save (note, bookmark, highlight) is reported to Sentry but the reader is not told.
- bookmarks are not moved to their new chapter after a content update (highlights are).
- the selection toolbar does not follow the text while it is scrolled.
- moving a highlight after a content update marks its note as edited just now.
- a selection that starts or ends between paragraphs (not inside one) can only be copied.
- the development tools button covers the tablet reader's Notes button (development builds only).
