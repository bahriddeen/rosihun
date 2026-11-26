// https://docs.expo.dev/guides/using-eslint/
const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const eslintPluginPrettierRecommended = require('eslint-plugin-prettier/recommended');

module.exports = defineConfig([
  expoConfig,
  eslintPluginPrettierRecommended,
  globalIgnores([
    'dist/*',
    'coverage/*',
    '.expo/*',
    '.superpowers/*',
    'design/*',
    'resources/*',
    '_unused/*',
  ]),
  {
    rules: {
      // Project rule: no empty catch blocks — report errors to Sentry instead.
      'no-empty': ['error', { allowEmptyCatch: false }],
    },
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      // Project rule: no `any`.
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
]);
