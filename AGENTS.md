# Rosihun — guide for AI coding agents

Read this before changing anything. It is the shared guide for every AI session on this repo (Claude Code reads it through `CLAUDE.md`).

## What this is

- **Rosihun** is an offline-first Expo app (iOS + Android, phones + tablets, portrait + landscape) for studying *Mukhtasar al-Quduri*: a reader with highlights and notes, topic tests, fiqh-chapter exercises, and a one-time Premium unlock. No backend, no login; all content ships inside the app.
- The **owner does not write code**. Agents write all of it. Prefer simple, conventional, well-documented solutions over clever ones, and explain things in plain language.
- **Source of truth for what to build:** `docs/PLAN.md` (findings, §8 decisions, §10 phases). The current phase's task plan is in `docs/plans/`. Progress notes are in `docs/PROGRESS.md`.
- **Design:** `design/Rosihun App Design Resources as .html — Mobile & Tablet-project /`. The HTML export (48 screens) is the source of truth. `design/_unused/` holds the PNG/PDF renders and is not in git.
- **Source content:** `resources/` is the client's material. **Read-only: never edit, rename or delete anything inside it.** Don't confuse it with the app's "Resources" tab.

## The owner's rules

1. Install Expo-compatible packages with `npx expo install`. **Before adding any library**, tell the owner why and confirm it supports the New Architecture and Expo SDK 58. Run `npx expo-doctor` after every dependency change.
2. **Never delete files without asking.** Move unused things to an `_unused/` folder instead.
3. One feature at a time; small commits with clear messages; progress notes in `docs/`.
4. Every screen handles **loading, empty, error, offline and locked** states.
5. **No `any`, no empty `catch` blocks.** Report errors with `reportError(error, context)`, which sends them to Sentry.
6. **No hard-coded UI text.** All strings go through i18next, in Uzbek, Turkish and Arabic.
7. At the end of each phase: run typecheck, lint and tests; give the owner a short summary and steps to test on their iPhone and Android phone; then **stop and wait for review**.
8. Keep `AGENTS.md`, `CLAUDE.md` and `docs/PLAN.md` up to date as things change.
9. No secrets in code. RevenueCat public SDK keys and the Sentry DSN are fine; tokens go in EAS secrets.

## Expo SDK 58 — don't trust memory

Expo changes APIs every SDK. Before touching an Expo, EAS or React Native API, read the versioned docs at <https://docs.expo.dev/versions/v58.0.0/> (append `.md` to any docs URL for markdown) and the corrections in <https://docs.expo.dev/llms.txt>. For library APIs, read the `.d.ts` files in `node_modules`. Stack: Expo 58.0.x, React Native 0.88.1, React 19.3.0, TypeScript 6, New Architecture always on.

## Commands

| Command | What it does |
|---|---|
| `npm start` | Dev server for the development build (dev client, not Expo Go) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint (eslint-config-expo + Prettier) over the whole repo |
| `npm test` | Jest (jest-expo) |
| `npm run format` / `format:check` | Prettier |
| `npm run doctor` | `npx expo-doctor` |
| `npm run content:check` | Content validation (a stub until Phase 1) |
| `npx eas-cli@latest build --profile development --platform android` | Cloud dev build (profiles: `development`, `development-simulator`, `preview`, `production`) |

`APP_VARIANT` (`development` / `preview` / `production`) selects the app variant. EAS sets it per profile in `eas.json`; it defaults to `development` locally.

## Architecture

```
app/                      routes (Expo Router, typed routes)
  _layout.tsx             startup: Sentry → splash → bootstrap() → fonts → theme + navigation
  (tabs)/                 index (home), library, tests, resources, profile
src/components/           AppText, PlaceholderScreen (temporary)
src/lib/                  bootstrap, direction (RTL), i18n/, reportError, sentry, storage/mmkv
src/stores/               Zustand stores persisted in MMKV (settings)
src/theme/                colors.json (design tokens), tokens.ts, fonts.ts, navigationTheme.ts
src/types/                ambient declarations
__mocks__/                Jest stand-ins for native-only packages (Nitro, Sentry)
app.config.ts             variants (IDs, names, schemes) and plugins; tested in src/__tests__
eas.json                  build profiles, update channels, EAS environments
```

Planned, from `docs/PLAN.md`: `src/features/{reader,tests,resources,premium,settings}`, `src/db/` (expo-sqlite + Drizzle), `src/content/` (loaders + Zod schemas), `content/` (generated), `reader-web/` (WebView reader), `scripts/` (content build and check), `e2e/` (Maestro).

## Conventions

- **Text:** always `<AppText weight="regular|medium|semibold|bold">`, never React Native's `<Text>`. Don't use `font-bold` / `font-semibold` classes: each weight is a separate font family (Inter for UZ/TR, IBM Plex Sans Arabic for AR), so the weight must come from `weight`.
- **Colours:**
  - Use the token classes: `bg-bg`, `bg-surface`, `bg-surface2`, `text-ink`, `text-ink2`, `border-line`, `border-line-strong`, `bg-primary`, `text-on-primary`, `bg-primary-tint`, `text-accent`, `text-accent-ink`, `bg-correct-bg`, `text-correct-ink`, `border-correct-line` (and the same for wrong / missed / neutral), `focus`.
  - Colours are defined only in `src/theme/colors.json`. Never hard-code hex values in components; for raw values use `colorsFor(scheme)` from `tokens.ts`.
- **Light / dark:**
  - `useResolvedColorScheme()` returns the active scheme: the app-theme setting, or the device's when it is "System".
  - The root layout applies it with NativeWind `vars()`; components just use the token classes.
- **Right-to-left:**
  - Use start/end (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`), never left/right.
  - Wrap mixed-direction snippets as the design does (Latin inside Arabic and the reverse).
  - Switching to or from Arabic restarts the app once (`src/lib/direction.ts`); `switchLanguage()` handles it.
- **Settings and small state:** Zustand stores persisted through `zustandStorage` (MMKV). Always sanitize persisted data, because it may come from another app version.
- **Translations:**
  - Keys are typed from `src/lib/i18n/locales/uz.json`. Add every key to `uz`, `tr` and `ar`; a test enforces that all three have the same keys.
  - Uzbek uses the new letters ö ğ ş ç (a test rejects oʻ gʻ sh ch).
  - The owner's client proofreads the Turkish and Arabic.
- **Errors:** `reportError(error, 'context')`. Never `catch {}`.
- **Tests:**
  - Write the failing test first. Tests live next to the code in `__tests__/`.
  - Native-only packages are stubbed in `__mocks__/`. Jest compiles the ESM packages listed in `jest.config.js`.

## Gotchas found so far (Phase 0)

- `npx expo install` can't edit `app.config.ts` (dynamic config): add the plugins it prints by hand.
- `npx expo install … -- --dev` put dev tools in `dependencies`. Use `npm install --save-dev pkg@version` for dev-only tools.
- `react-dom` is pinned to SDK 58's `19.3.0`. Expo Router's web tabs need it as a peer; otherwise npm resolves 19.3.1 and conflicts with `react@19.3.0`.
- Expo Router vendors React Navigation: import `ThemeProvider`, `DarkTheme`, `DefaultTheme` and `Theme` from `expo-router`. `@react-navigation/native` is not installed.
- TypeScript 6: `compilerOptions.types` must list `jest` and `node`. Side-effect CSS imports need `src/types/css.d.ts`.
- NativeWind 4.2.7's docs mention SDK 57. On SDK 58 it bundles fine on both platforms; check behaviour on device.
- `Updates.reloadAsync()` doesn't work in development builds, so `direction.ts` uses `DevSettings.reload()` there.
- Metro warns that `expo-router contains an invalid package.json configuration`. It comes from Sentry's resolver wrapper and is harmless (resolution falls back to the same files).
- Fonts: one family per weight. SDK 58's multi-weight families load only the regular face below Android 10.
- Use the per-weight font imports (e.g. `@expo-google-fonts/inter/600SemiBold`) so only the needed files are bundled.

## Working through a phase

Phases are listed in `docs/PLAN.md` §10.
1. Write the phase's task plan in `docs/plans/`.
2. Work task by task on a phase branch (e.g. `phase-0-setup`), test-first, one or more commits per task.
3. Record progress and decisions in the git-ignored ledger at `.superpowers/sdd/<plan>/progress.md`. After a context reset, trust the ledger and `git log`.
4. Finish with the full checks, update `docs/PROGRESS.md` and `docs/PLAN.md`, then stop for the owner's review.
