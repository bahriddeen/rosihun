/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  // jest-expo's default list (https://docs.expo.dev/develop/unit-testing/) plus packages that ship
  // ES modules Jest must compile: all of @sentry/*, and nitro-core (a dependency of react-native-mmkv).
  transformIgnorePatterns: [
    '/node_modules/(?!(.pnpm|react-native|@react-native|@react-native-community|expo|@expo|@expo-google-fonts|react-navigation|@react-navigation|@sentry|native-base|standard-navigation|nitro-core))',
    '/node_modules/react-native-reanimated/plugin/',
    '/node_modules/@react-native/babel-preset/',
  ],
  // Same alias as tsconfig.json: `@/lib/x` → `src/lib/x`
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    // Bundled binary assets: an asset ID, as Metro gives.
    '\\.db$': '<rootDir>/__mocks__/fileAsset.js',
  },
  testPathIgnorePatterns: ['/node_modules/', '/.superpowers/', '/design/', '<rootDir>/resources/'],
};
