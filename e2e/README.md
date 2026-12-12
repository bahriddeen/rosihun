# End-to-end tests (Maestro)

`smoke.yaml` opens the development build, finishes Welcome in Uzbek and visits every tab, a book, a chapter in the reader and the fiqh chapters list, checking one real text on each screen.

`reader.yaml` (Phase 3) opens lesson 1 of al-Quduri in the reader, long-presses a word, adds a note from the selection toolbar, finds the note on the book page's Notes tab and goes back to the text with "Matnga ötiş". Run it with `npm run e2e:reader`.

`test.yaml` (Phase 4) builds a 10-question practice test from the first topic of volume 1 ("Tahorat kitobi"), answers every question with its first option, checks the result ("10 ta savoldan …"), closes it and finds the day on Home's streak ("1 kun ketma-ket"). Run it with `npm run e2e:test`.

`resources.yaml` (Phase 5) opens Resources on a fresh install, checks "Bugun 10 ta kartoçkani takrorlang" and "0 / 10", opens today's review, flips the first card, answers "Bilaman", sees "1 / 10", goes back and finds 9 left on the card and on the first deck row. Run it with `npm run e2e:resources`.

`settings.yaml` (Phase 7) opens Profile on a fresh install, sets the daily reminder to 20:00 (allowing notifications when Android asks), checks the row says 20:00, then turns "Anonim statistika" off and on (its switch has the test ID `analytics-switch`). Run it with `npm run e2e:settings`.

`paywall.yaml` (Phase 6) taps the Premium book al-Jawhara in the Library, checks the paywall names it ("«al-Javhara an-Nayyira» kitobi va uning testlari Premium tarkibida") with the lifetime plan, "Umrbod oçiş" and "Xaridni tiklaş", then closes it. Run it with `npm run e2e:paywall`.

`restore.yaml` (Phase 6) taps Profile → "Xaridni tiklaş" and waits for the answer (without a RevenueCat key: "Xaridlar keyingi versiyada yoqiladi"; with one: nothing found, Premium open, or offline), then closes the sheet. Run it with `npm run e2e:restore`. Buying itself is not automated: the store's own payment sheet (or RevenueCat's Test Store dialog) is outside the app.

## One-time setup (Mac)

1. Maestro: unzip the release from <https://github.com/mobile-dev-inc/maestro/releases> into `~/.maestro` (so the command is `~/.maestro/bin/maestro`).
2. Maestro needs Java. Use the one inside Android Studio:

   ```bash
   export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
   export PATH="$HOME/.maestro/bin:$PATH"
   ```

## Run

1. Start an emulator with the development build installed (`Medium_Phone_API_37.0` or `Tablet_API_37`).
2. Start Metro: `npm start` (port 8081).
3. Let the emulator reach it: `adb reverse tcp:8081 tcp:8081`.
4. `npm run e2e` (smoke), `npm run e2e:reader` (reader), `npm run e2e:test` (test), `npm run e2e:resources` (flashcards) and `npm run e2e:settings` (reminder and statistics), `npm run e2e:paywall` and `npm run e2e:restore` (Premium)

The test clears the app's data first (`clearState`), so it always starts at Welcome (and switches off the development "Premium preview").

- **Two emulators running:** name one, e.g. `npm run e2e -- --device emulator-5554`.
- **Metro on another port:** `npm run e2e -- -e METRO_URL=http://localhost:8082` (and `adb reverse` that port).
- Passed on 2 Dec 2026 (smoke) and 7 Dec 2026 (smoke, reader and test) on `Medium_Phone_API_37.0` and on `Tablet_API_37` held upright (`adb shell settings put system accelerometer_rotation 0`, then `user_rotation 1`). Sideways, `settings.yaml` fails: its swipe lands beside the side sheet and closes it.
- **The emulator needs the Phase 3 development build** (with the WebView and clipboard): an older build stops at "Cannot find native module 'ExpoClipboard'".
- **A slow Mac:** a busy emulator shows "System UI isn't responding" and the flow fails at its first step. Start the emulator without a window (`-no-window -no-snapshot-load`) and wait until it settles before running.

## Writing steps

- Tabs are tapped by ID (`tab-index`, `tab-library`, `tab-tests`, `tab-resources`, `tab-profile`, set in `TabBar` and `Rail`): their words also appear on screens, such as Home's "Kitoblar" shelf.
- Text selectors are regular expressions: escape `?` and `.` (`Biz kimmiz\?`).
- Arabic marks may be stored in another order (shadda before fatha): match with a class, `الط[َّ]+هَارَةِ`.
- A practice question's answers have the IDs `option-0` … `option-3`, by their place.
- Home's figures are read by their screen-reader labels ("1 kun ketma-ket"). "Savol yeçildi" counts questions answered right, so a test that taps the first answer can't know it in advance.
- The selection toolbar's Note button has the ID `toolbar-note`. A long-press can land between words, so `reader.yaml` retries it.
- The development launcher drops a link sent while it is still starting, so the flow waits for "Development Build" first. After a fresh start the development menu explains itself; the flow taps Continue and closes the menu with Back.
