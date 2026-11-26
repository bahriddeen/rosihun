# Progress notes

## Phase 0 — Setup (started 26 Nov 2026, branch `phase-0-setup`)

**✅ Approved by the owner on 26 Nov 2026.**

Task plan: `docs/plans/2026-11-26-phase-0-setup.md`.

### Done (local, no accounts needed)

| Task | What exists now |
|---|---|
| 1. Repository | Git repo; `main` holds the baseline (design, source content, plan). The 30 MB PNG/PDF renders in `design/_unused/` stay on disk but out of git |
| 2. Tooling | Expo SDK 58 (58.0.26), RN 0.88.1, React 19.3, TypeScript 6 strict (+ `noUncheckedIndexedAccess`), ESLint + Prettier (no `any`, no empty catch), Jest |
| 3. Navigation | Expo Router with typed routes; 5 placeholder tabs |
| 4. Design system | All light + dark colour tokens from the design board in `src/theme/colors.json`, as NativeWind classes; navigation themed; System / Light / Dark app theme |
| 5. Fonts | Inter (UZ/TR) and IBM Plex Sans Arabic (AR), 4 weights each; `AppText`; splash screen until fonts load; client's Uthman Taha fonts in `assets/fonts/` |
| 6. Languages | UZ / TR / AR UI strings (Uzbek in the new letters); device-language detection; settings saved in MMKV; right-to-left for Arabic with one guarded restart |
| 7. Sentry | Crash reporting wired to neco-uz / rosihun; no personal data |
| 8. EAS | Profiles `development`, `development-simulator`, `preview`, `production`; IDs `app.rosihun.dev` / `.preview` / `app.rosihun`; update channels with fingerprint runtime |
| 9. CI + docs | GitHub Actions workflow (typecheck, lint, tests, content check, expo-doctor); `AGENTS.md`, `CLAUDE.md` |

Checks:
- 68 unit tests pass (locally and in GitHub CI)
- typecheck and lint are clean
- `expo-doctor` passes 20 of 20 checks
- the JavaScript bundle builds for iOS and Android

### Font coverage (checked against all UI text, the design and the client content)

- **UI:** Inter covers all Latin characters (including ö ğ ş ç ı İ ü â î û). IBM Plex Sans Arabic covers all Arabic UI characters.
- **Arabic content:** Noto Naskh Arabic, Amiri and IBM Plex Sans Arabic cover all 64 Arabic characters used.
  - Uthman Taha lacks only ٫ and ٬ (the Arabic decimal and thousands marks, used in quiz numbers, not in verses).
- **Latin content:** Noto Serif lacks four arrows and symbols (← → ↔ ≈). These fall back to the system font automatically.

### Task 10 — accounts and first build

- ✅ **Expo:** logged in. Project `@bahriddenn/rosihun` created and linked (project ID and update URL in `app.config.ts`).
- ✅ **Android first** (owner, 26 Nov): iPhone testing and the Apple account come later. CI builds the iOS bundle on every push in the meantime.
- ✅ **Android development build** (EAS, 26 Nov): <https://expo.dev/accounts/bahriddenn/projects/rosihun/builds/4de01e86-f1dd-45f5-9d9a-701fc8273b98>. Signing key created and stored by EAS. Installed on the emulator (Android 17, arm64).
- ✅ **Android preview build** (EAS, 26 Nov): <https://expo.dev/accounts/bahriddenn/projects/rosihun/builds/e95b1a58-eb26-4d74-aba0-8fa9c680a407>. A standalone app (`app.rosihun.preview`, "Rosihun (Preview)") that installs next to the development build. Checked on the emulator with the dev server stopped: it starts, shows all tabs, and switching to Arabic and back restarts once each way through `Updates.reloadAsync()`, the path store builds use. The APK is about 100 MB because it carries every processor type; the Play Store build (AAB) will be much smaller per phone.
- ✅ **Sentry (sentry.io):** organization `neco-uz`, project `rosihun` (US region). The DSN is the default in `src/lib/sentry.ts`; `EXPO_PUBLIC_SENTRY_DSN=""` turns Sentry off. Source-map upload waits for the owner to add `SENTRY_AUTH_TOKEN` as an EAS secret.
- ✅ **GitHub** (owner's OK, 26 Nov): private repository <https://github.com/bahriddeen/rosihun>, with `main` and `phase-0-setup` pushed. The first CI run on `phase-0-setup` passed every step: typecheck, lint, tests, content check, iOS + Android bundles, expo-doctor.

Development-build note: on first launch, the development launcher (not the store app) asks for "nearby devices" access to find dev servers on the network. "Don't allow" is fine.

### Device check — Android emulator (Android 17, arm64), development build, 26 Nov 2026

| Check | Result |
|---|---|
| NativeWind on SDK 58 at runtime | ✅ Design colours render (paper background, ink, primary green) |
| Dark mode | ✅ Dark tokens everywhere, including the tab bar; the setting survives a restart |
| Fonts | ✅ Inter for Uzbek, IBM Plex Sans Arabic for Arabic |
| Switch to Arabic | ✅ Exactly one restart; tab bar and button rows mirrored (right-to-left) |
| Switch back to Uzbek | ✅ Exactly one restart; left-to-right again |
| Settings storage (MMKV) | ✅ `/data/user/0/app.rosihun.dev/files/mmkv/rosihun`: the permanent files folder, not the cache, and included in Android Auto Backup |
| Database storage (SQLite) | ⏳ Checked in Phase 3, when expo-sqlite arrives |
| Sentry | ✅ Test event "Rosihun: Sentry test error (Phase 0)" arrived in neco-uz / rosihun |
| iOS | ⏳ Later (Android first); CI builds the iOS bundle on every push |

Expected for now:
- Tab icons are placeholder boxes until Phase 2.
- The blue gear button is the development menu and only exists in development builds.

### Known harmless warnings

- Metro: "expo-router contains an invalid package.json configuration" comes from Sentry's resolver wrapper. Bundles build fine.
- `npm audit`: moderate advisories in Expo/React Native toolchain dependencies. They are transitive; not force-fixed, because that would break SDK version pinning.
