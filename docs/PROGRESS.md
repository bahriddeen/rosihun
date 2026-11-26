# Progress notes

## Phase 0 — Setup (started 26 Nov 2026, branch `phase-0-setup`)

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
| 7. Sentry | Crash reporting wired; off until a DSN is set; no personal data |
| 8. EAS | Profiles `development`, `development-simulator`, `preview`, `production`; IDs `app.rosihun.dev` / `.preview` / `app.rosihun`; update channels with fingerprint runtime |
| 9. CI + docs | GitHub Actions workflow (typecheck, lint, tests, content check, expo-doctor); `AGENTS.md`, `CLAUDE.md` |

Checks:
- 61 unit tests pass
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
- ⏳ **Android development build** on EAS (cloud) → install on the emulator and on the owner's phone.
- ⏳ **GitHub:** waiting for the owner's OK to create a private repository and push.
- ⏳ **Sentry (sentry.io):** waiting for the owner to create the project and send the DSN, organization slug and project slug. Optional for the first build; crash reporting stays off until then.

### Still to check on a real device (after the first build)

- NativeWind on SDK 58 at runtime (colours, dark mode).
- Right-to-left switch: one restart, layout mirrored.
- Fonts per language.
- Where MMKV and SQLite actually store their files on Android and iOS. They must not be in the cache folder; I'll record the paths here.
- A Sentry test event arriving.

### Known harmless warnings

- Metro: "expo-router contains an invalid package.json configuration" comes from Sentry's resolver wrapper. Bundles build fine.
- `npm audit`: moderate advisories in Expo/React Native toolchain dependencies. They are transitive; not force-fixed, because that would break SDK version pinning.
