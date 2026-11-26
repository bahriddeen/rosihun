# Phase 0 — Setup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An Expo SDK 58 app skeleton (5 placeholder tabs in UZ / TR / AR with right-to-left, the design's colours and fonts, persisted settings, Sentry, EAS profiles, CI) that installs as a dev build on the owner's Android phone and iPhone.

**Architecture:**
- Expo Router (typed routes) holds the screens in `app/`; all app code lives in `src/`.
- Settings (language, theme) are a Zustand store persisted in MMKV. The UI direction is applied at startup from the stored language, with one guarded restart when it changes.
- Design colours exist twice: in `src/theme/tokens.ts` for JavaScript, and as CSS variables in `global.css` for NativeWind. A test keeps the two in sync.

**Tech Stack:** Expo SDK 58 (React Native 0.88, React 19.3, New Architecture), TypeScript strict, Expo Router, NativeWind 4.2 + Tailwind CSS 3, Reanimated 4.7, Zustand 5, react-native-mmkv 4 + Nitro, i18next + react-i18next + expo-localization, @sentry/react-native, expo-dev-client, expo-updates, Jest (jest-expo) + React Native Testing Library, ESLint (eslint-config-expo) + Prettier, EAS Build / Update.

**Spec:** `docs/PLAN.md` — §6 (stack), §8 (decisions), §10 Phase 0, plus the owner's brief (rules while coding).

## Global Constraints

- Expo SDK 58 (`expo@58.0.x`). Install native packages with `npx expo install`. Run `npx expo-doctor` after every dependency change.
- TypeScript `strict: true`, plus `noUncheckedIndexedAccess`. No `any`. No empty `catch` blocks; report errors to Sentry.
- No `ios/` or `android/` folders in git (Continuous Native Generation).
- App IDs: production `app.rosihun`, preview `app.rosihun.preview`, development `app.rosihun.dev`. Display names: "Rosihun", "Rosihun (Preview)", "Rosihun (Dev)".
- `runtimeVersion: { policy: "fingerprint" }`; one EAS Update channel per build profile (`development`, `preview`, `production`).
- UI languages are exactly `uz`, `tr`, `ar`. `ar` is right-to-left. Uzbek UI text uses the new letters ö ğ ş ç.
- Sentry: `sendDefaultPii: false`. The DSN comes from `EXPO_PUBLIC_SENTRY_DSN`; it is disabled when unset.
- Fonts: Inter (UI, Latin), IBM Plex Sans Arabic (UI, Arabic), Noto Serif, Noto Naskh Arabic, Amiri, KFGQPC Uthman Taha (copied from `resources/additional-fonts/`, never modified in place).
- Colours: exact hex values from the design board `Tokens.dc.html` (light and dark).
- Never delete files without asking; move unused things to `_unused/`.
- Small commits with clear messages, on branch `phase-0-setup`.

## Review Focus

1. **Switching to Arabic and back:** the app restarts once into the correct direction, and never loops restarting if the direction can't be applied → `direction.test.ts` "does not reload twice for the same language".
2. **Unsupported device language** (e.g. Russian, English): the app opens in Uzbek → `languages.test.ts` "falls back to uz".
3. **App theme vs system theme:** the "Light" setting stays light when the phone is in dark mode, and vice versa → `tokens.test.ts` "explicit preference wins over system".
4. **No Sentry DSN** (local dev, CI): Sentry stays off and the app runs → `sentry.test.ts` "disabled without DSN".
5. **Unknown stored settings** (a value written by a newer version, or corrupted): fall back to defaults instead of crashing → `settings.test.ts` "sanitizes unknown language and theme".

---

### Task 1: Repository baseline

**Files:** Create `.gitignore`, `.easignore`.

- [ ] `git init -b main`.
- [ ] `.gitignore`: node_modules, `.expo/`, `ios/`, `android/`, `dist/`, `web-build/`, `.env*.local`, `*.log`, `.DS_Store`, `coverage/`, `expo-env.d.ts`.
- [ ] `.easignore`: the same as `.gitignore`, plus `design/`, `resources/` and `docs/`, so EAS uploads stay small.
- [ ] Commit the existing material (`docs/`, `design/`, `resources/`) as "chore: baseline — design export, source content, Step 1 plan". Then `git switch -c phase-0-setup`.

### Task 2: Expo SDK 58 scaffold and tooling

**Files:**
- Create from the `blank-typescript` template (scaffolded in the scratchpad, then copied in): `package.json`, `tsconfig.json`, `assets/`.
- Create: `eslint.config.js`, `.prettierrc.json`, `jest.config.js`, `src/__tests__/smoke.test.ts`.

**Interfaces — produces these npm scripts:** `typecheck` (`tsc --noEmit`), `lint` (`expo lint`), `test` (`jest`), `format`, `doctor` (`expo-doctor`), `content:check` (stub until Phase 1).

- [ ] Scaffold, copy into the repo root, then run `npm install`.
- [ ] `tsconfig.json`: extend `expo/tsconfig.base`; set `strict`, `noUncheckedIndexedAccess`, and paths `@/*` → `./src/*`.
- [ ] ESLint flat config: `eslint-config-expo/flat` + Prettier. Rules: `@typescript-eslint/no-explicit-any: error`, `no-empty: [error, { allowEmptyCatch: false }]`.
- [ ] Jest with the `jest-expo` preset. Smoke test: `expect(1 + 1).toBe(2)` → run `npm test`, expect PASS.
- [ ] Verify: `npm run typecheck && npm run lint && npm test`, all exit 0. Commit.

### Task 3: Expo Router with 5 placeholder tabs

**Files:** Create `app/_layout.tsx`, `app/(tabs)/_layout.tsx` and `app/(tabs)/{index,library,tests,resources,profile}.tsx`. Remove the template `App.tsx` / `index.ts` (move them to `_unused/`).

**Interfaces — produces these routes:** `/` (home), `/library`, `/tests`, `/resources`, `/profile`.

- [ ] `npx expo install expo-router react-native-screens react-native-safe-area-context expo-linking expo-constants expo-status-bar`. Set `"main": "expo-router/entry"`; turn on typed routes.
- [ ] Each tab screen renders its translated title (Task 6). Until then, a literal title.
- [ ] Verify: `npx expo export --platform android` bundles without errors. Commit.

### Task 4: Design tokens, NativeWind, theme

**Files:**
- Create: `src/theme/tokens.ts`, `global.css`, `tailwind.config.js`, `nativewind-env.d.ts`, `src/theme/__tests__/tokens.test.ts`.
- Modify: `babel.config.js`, `metro.config.js`.

**Interfaces — produces:**
- `lightColors`, `darkColors: Record<ColorToken, string>`, `type ColorToken`
- `type ThemePreference = 'system' | 'light' | 'dark'`
- `resolveColorScheme(pref: ThemePreference, system: 'light' | 'dark' | null | undefined): 'light' | 'dark'`
- Tailwind colour classes `bg-bg`, `bg-surface`, `text-ink`, `text-ink-2`, `border-line`, `bg-primary`, … mapped to the CSS variables `--color-*`

**Token values (light / dark):**

| Token | Light | Dark |
|---|---|---|
| bg | `#FAF7F0` | `#111514` |
| surface | `#FFFFFF` | `#1A1F1D` |
| surface2 | `#F3EFE5` | `#222826` |
| ink | `#1F2421` | `#E6E2D8` |
| ink2 | `#5A615C` | `#A9A79F` |
| line | `#E2DCCD` | `#2E3532` |
| lineStrong | `#8F978F` | `#6B7570` |
| primary | `#0E5A47` | `#4DB08F` |
| onPrimary | `#FFFFFF` | `#06231B` |
| primaryTint | `#E4EFEA` | `#173A30` |
| accent | `#B08A3E` | `#D1AE62` |
| accentInk | `#7A5C1F` | `#D1AE62` |
| correctBg | `#EEF6D9` | `#22301A` |
| correctInk | `#3F5C0E` | `#C6E38A` |
| correctLine | `#6A9422` | `#9BC24A` |
| wrongBg | `#FBE9E7` | `#3A1F1C` |
| wrongInk | `#9A2A1E` | `#F2B3A9` |
| wrongLine | `#C8513F` | `#E07A6C` |
| missedBg | `#FDF1D8` | `#3A2D14` |
| missedInk | `#7A4F00` | `#F2CE85` |
| missedLine | `#B07400` | `#E0A93A` |
| neutralBg | `#EEF0EF` | `#252B29` |
| neutralInk | `#4E5752` | `#B4BBB7` |
| neutralLine | `#8A938E` | `#6B7570` |
| focus | `#1F6FD1` | `#6FA8F0` |

- [ ] Failing tests in `tokens.test.ts`:
  - "light and dark define the same tokens": `Object.keys(darkColors)` equals `Object.keys(lightColors)`.
  - "matches the design board": `lightColors.primary === '#0E5A47'` and `darkColors.primary === '#4DB08F'`.
  - "explicit preference wins over system": `resolveColorScheme('light', 'dark') === 'light'` and `resolveColorScheme('dark', 'light') === 'dark'`.
  - "system preference follows the device, light when unknown": `resolveColorScheme('system', 'dark') === 'dark'` and `resolveColorScheme('system', null) === 'light'`.
  - "global.css matches tokens.ts": parse every `--color-<kebab-token>` triplet in `:root` and in the dark block, convert to hex, compare with both maps.
- [ ] Implement, then install: `npx expo install nativewind react-native-reanimated react-native-worklets` and `npm i -D tailwindcss@3` (+ `prettier-plugin-tailwindcss`). Wire Babel (`jsxImportSource: 'nativewind'`, `nativewind/babel`) and Metro (`withNativeWind(..., { input: './global.css' })`) as in the NativeWind 4.2 docs bundled in `node_modules`.
- [ ] Verify: tests PASS; `npx expo export --platform ios` bundles. Commit.

### Task 5: Fonts and AppText

**Files:**
- Create: `src/theme/fonts.ts`, `src/components/AppText.tsx`, `assets/fonts/UthmanTaha-Regular.otf`, `assets/fonts/UthmanTaha-Bold.otf` (copied), `src/theme/__tests__/fonts.test.ts`.
- Modify: `app/_layout.tsx` (load fonts and keep the splash screen until they are ready).

**Interfaces — produces:**
- `type FontWeight = 'regular' | 'medium' | 'semibold' | 'bold'`
- `uiFontFamily(lang: Language, weight: FontWeight): string`
- `fontAssets: Record<string, number>` for `useFonts`
- `<AppText weight? className? …TextProps>`

- [ ] Failing tests in `fonts.test.ts`:
  - `uiFontFamily('uz', 'semibold') === 'Inter_600SemiBold'`
  - `uiFontFamily('ar', 'regular') === 'IBMPlexSansArabic_400Regular'`
  - `uiFontFamily('tr', 'bold') === 'Inter_700Bold'`
  - every family `uiFontFamily` can return is a key of `fontAssets`
- [ ] Install `@expo-google-fonts/inter`, `@expo-google-fonts/ibm-plex-sans-arabic`, `@expo-google-fonts/noto-serif`, `@expo-google-fonts/noto-naskh-arabic`, `@expo-google-fonts/amiri`, `expo-font` and `expo-splash-screen`. Implement.
- [ ] One-off coverage check (scratch script, result recorded in `docs/PROGRESS.md`): every character of the 3 locale files and the content inventory's character set is in the chosen fonts.
- [ ] Verify: tests PASS. Commit.

### Task 6: i18n, language, right-to-left, settings store

**Files:**
- Create:
  - `src/lib/i18n/languages.ts`, `src/lib/i18n/index.ts`, `src/lib/i18n/locales/{uz,tr,ar}.json`
  - `src/lib/storage/mmkv.ts`, `src/stores/settings.ts`, `src/lib/direction.ts`
  - tests: `languages.test.ts`, `locales.test.ts`, `settings.test.ts`, `direction.test.ts`
- Modify: `app/_layout.tsx` (initialize i18n and the direction before the first render), `app/(tabs)/profile.tsx` (temporary language switcher, used for the Phase 0 check).

**Interfaces — produces:**
- `LANGUAGES = ['uz','tr','ar'] as const`, `type Language`, `isLanguage(v: unknown): v is Language`, `isRTL(lang: Language): boolean`
- `detectInitialLanguage(deviceLanguageCodes: readonly string[]): Language`
- `initI18n(lang: Language): void`, `changeLanguage(lang: Language): Promise<void>`
- `storage` (one MMKV instance with id `rosihun`), `zustandStorage: StateStorage`
- `useSettings` with state `{ language: Language | null; theme: ThemePreference }` and actions `setLanguage(lang)` and `setTheme(pref)`. Persist key `settings`, version 1.
- `sanitizeSettings(raw: unknown): { language: Language | null; theme: ThemePreference }`
- `needsDirectionChange(currentIsRTL: boolean, lang: Language): boolean`, `applyDirection(lang: Language): Promise<'unchanged' | 'reloading' | 'gave-up'>`

**Tab labels:**

| Tab | uz | tr | ar |
|---|---|---|---|
| home | Boş sahifa | Ana Sayfa | الرئيسية |
| books | Kitoblar | Kitaplar | الكتب |
| tests | Testlar | Testler | الاختبارات |
| resources | Manbalar | Kaynaklar | المصادر |
| profile | Profil | Profil | الإعدادات |

- [ ] Failing tests:
  - "falls back to uz": `detectInitialLanguage(['ru','en']) === 'uz'`
  - `detectInitialLanguage(['en','ar']) === 'ar'`
  - `isRTL('ar') === true` and `isRTL('uz') === false`
  - "every locale has the same keys": deep key sets of `uz`, `tr` and `ar` are equal, and no value is an empty string
  - "sanitizes unknown language and theme": `sanitizeSettings({ language: 'ru', theme: 'blue' })` equals `{ language: null, theme: 'system' }`
  - "keeps valid values": `sanitizeSettings({ language: 'ar', theme: 'dark' })` keeps both
  - `needsDirectionChange(false, 'ar') === true` and `needsDirectionChange(true, 'ar') === false`
  - "does not reload twice for the same language": with `I18nManager` mocked so the direction never changes, the first `applyDirection('ar')` returns `'reloading'` and the second returns `'gave-up'`
- [ ] Install `i18next react-i18next expo-localization react-native-mmkv react-native-nitro-modules zustand expo-updates`. Implement. The reload guard remembers the language it last reloaded for in MMKV, under key `direction.lastReloadFor`.
- [ ] Verify: tests PASS; typecheck; export bundles. Commit.

### Task 7: Sentry

**Files:**
- Create: `src/lib/sentry.ts`, `src/lib/__tests__/sentry.test.ts`.
- Modify: `app/_layout.tsx` (`Sentry.wrap`), `metro.config.js` (`getSentryExpoConfig`), `app.config.ts` (the Sentry plugin).

**Interfaces — produces:** `buildSentryOptions(dsn: string | undefined, environment: string)` and `initSentry(): void`.

- [ ] Failing tests:
  - "disabled without DSN": `buildSentryOptions(undefined, 'development').enabled === false`
  - "never sends PII": `buildSentryOptions('https://x@o0.ingest.sentry.io/0', 'production').sendDefaultPii === false`, and `enabled === true`
- [ ] `npx expo install @sentry/react-native`, then implement. A dev-only "Send test error" button on the Profile tab, hidden when the variant is `production`.
- [ ] Verify: tests PASS. Commit.

### Task 8: App config and EAS

**Files:**
- Create: `app.config.ts`, `eas.json`, `src/__tests__/app.config.test.ts`.
- Remove: the template `app.json` (move to `_unused/`).

**Interfaces — produces:**
- `APP_VARIANTS = ['development','preview','production'] as const`
- default export `({ config }) => ExpoConfig`, reading `process.env.APP_VARIANT` (default `development`)
- `extra.appVariant`

- [ ] Failing tests:
  - variant `production` → `ios.bundleIdentifier === 'app.rosihun'` and `android.package === 'app.rosihun'`
  - variant `development` → `'app.rosihun.dev'` and name `'Rosihun (Dev)'`
  - `runtimeVersion` deep-equals `{ policy: 'fingerprint' }`
- [ ] Implement:
  - `orientation: 'default'`, `ios.supportsTablet: true`, `userInterfaceStyle: 'automatic'`, `android.allowBackup: true`
  - plugins: expo-router, expo-localization (with RTL support), expo-font, expo-splash-screen (background `#FAF7F0`), Sentry
  - `eas.json` profiles: `development` (dev client, internal, channel `development`, APP_VARIANT `development`), `development-simulator` (extends development, `ios.simulator: true`), `preview` (internal, Android APK, channel `preview`), `production` (channel `production`, `autoIncrement`); `appVersionSource: remote`
  - `extra.eas.projectId` and `updates.url` get filled in by `eas init` (Task 11)
- [ ] Verify: tests PASS; `npx expo config --type public` prints the dev IDs; `npx expo-doctor` passes. Commit.

### Task 9: CI and project docs

**Files:**
- Create: `.github/workflows/ci.yml`, `scripts/content-check.mjs` (stub), `AGENTS.md`, `CLAUDE.md`, `docs/PROGRESS.md`.
- Modify: `docs/PLAN.md` (status line).

- [ ] CI runs on push and pull request, on ubuntu with Node 24: `npm ci` → typecheck → lint → test → `content:check` → `npx expo-doctor`.
- [ ] `AGENTS.md`: the owner's rules while coding, the architecture and folder map, commands, and the phase workflow. `CLAUDE.md` imports `@AGENTS.md` and adds the project memory pointers.
- [ ] Verify all four checks locally. Commit.

### Task 10: Accounts, dev builds, on-device check (needs the owner)

- [ ] Owner: `npx eas-cli@latest login`. I then run `eas init` (writes the projectId), `eas update:configure`, and `eas build --profile development --platform android`.
- [ ] Install the APK on the emulator. Check: tabs in UZ, switch to AR → one restart → right-to-left; colours and fonts; MMKV and SQLite paths (`adb shell run-as app.rosihun.dev ls files`) → record them in `docs/PROGRESS.md`; the Sentry test error arrives (once the owner has created the Sentry project and set the DSN with `eas env:create`).
- [ ] Owner installs the Android build from the EAS link. iOS: register the iPhone (`eas device:create`) and build once the Apple account exists.
- [ ] GitHub: create the private repo (owner's OK), push, CI green.
- [ ] Phase review: summary, test steps, then stop.
