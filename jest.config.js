// Every test runs in a time zone with summer time (29 Mar / 25 Oct 2026), so date code meets a
// daylight-saving change wherever the tests run. Set before Jest starts its workers.
process.env.TZ = 'Europe/Berlin';

// Same alias as tsconfig.json: `@/lib/x` → `src/lib/x`
const alias = { '^@/(.*)$': '<rootDir>/src/$1' };

/** The app: React Native components and logic, with jest-expo. */
const app = {
  displayName: 'app',
  preset: 'jest-expo',
  // jest-expo's default list (https://docs.expo.dev/develop/unit-testing/) plus packages that ship
  // ES modules Jest must compile: all of @sentry/*, nitro-core (a dependency of react-native-mmkv) and
  // RevenueCat (react-native-purchases and its @revenuecat/* helpers).
  transformIgnorePatterns: [
    '/node_modules/(?!(.pnpm|react-native|@react-native|@react-native-community|expo|@expo|@expo-google-fonts|react-navigation|@react-navigation|@sentry|native-base|standard-navigation|nitro-core|react-native-purchases|@revenuecat))',
    '/node_modules/react-native-reanimated/plugin/',
    '/node_modules/@react-native/babel-preset/',
  ],
  moduleNameMapper: {
    ...alias,
    // Bundled binary assets: an asset ID, as Metro gives.
    '\\.(db|mp3)$': '<rootDir>/__mocks__/fileAsset.js',
  },
  testPathIgnorePatterns: [
    '/node_modules/',
    '/.superpowers/',
    '/design/',
    '<rootDir>/resources/',
    '<rootDir>/reader-web/',
    // Code put aside (never deleted): not part of the app.
    '<rootDir>/_unused/',
  ],
};

/**
 * The reader page (reader-web/), which runs in a web view: tested in a simulated browser (jsdom).
 * jest-expo's setup cannot run there, so it is a separate project with plain Babel.
 */
const readerPage = {
  displayName: 'reader-web',
  testEnvironment: 'jsdom',
  roots: ['<rootDir>/reader-web'],
  moduleNameMapper: alias,
  transform: { '\\.[jt]sx?$': 'babel-jest' },
};

/** @type {import('jest').Config} */
module.exports = { projects: [app, readerPage] };
