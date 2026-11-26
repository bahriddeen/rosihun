/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  // Same alias as tsconfig.json: `@/lib/x` → `src/lib/x`
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  testPathIgnorePatterns: ['/node_modules/', '/.superpowers/', '/design/', '/resources/'],
};
