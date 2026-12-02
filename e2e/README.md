# End-to-end tests (Maestro)

`smoke.yaml` opens the development build, finishes Welcome in Uzbek and visits every tab, a book, a chapter in the reader and the fiqh chapters list, checking one real text on each screen.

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
4. `npm run e2e`

The test clears the app's data first (`clearState`), so it always starts at Welcome (and switches off the development "Premium preview").

- **Two emulators running:** name one, e.g. `npm run e2e -- --device emulator-5554`.
- **Metro on another port:** `npm run e2e -- -e METRO_URL=http://localhost:8082` (and `adb reverse` that port).
- Passed on 2 Dec 2026 on `Medium_Phone_API_37.0` and on `Tablet_API_37` held upright.

## Writing steps

- Tabs are tapped by ID (`tab-index`, `tab-library`, `tab-tests`, `tab-resources`, `tab-profile`, set in `TabBar` and `Rail`): their words also appear on screens, such as Home's "Kitoblar" shelf.
- Text selectors are regular expressions: escape `?` and `.` (`Biz kimmiz\?`).
- Arabic marks may be stored in another order (shadda before fatha): match with a class, `الط[َّ]+هَارَةِ`.
- The development launcher drops a link sent while it is still starting, so the flow waits for "Development Build" first. After a fresh start the development menu explains itself; the flow taps Continue and closes the menu with Back.
