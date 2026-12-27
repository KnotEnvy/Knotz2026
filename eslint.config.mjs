import globals from 'globals';

const rules = {
  'no-undef': 'error',
  'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none', ignoreRestSiblings: true }],
  'no-dupe-keys': 'error',
  'no-dupe-class-members': 'error',
  'no-const-assign': 'error',
  'no-import-assign': 'error',
  'no-unreachable': 'error',
  'no-self-assign': 'error',
  eqeqeq: 'error',
};

export default [
  { files: ['src/**/*.js'], languageOptions: { globals: globals.browser }, rules },
  { files: ['*.mjs', 'scripts/**/*.mjs', 'test/**/*.mjs', 'art/**/*.mjs'], languageOptions: { globals: { ...globals.node, ...globals.browser } }, rules },
  { files: ['qa/**/*.mjs'], rules: { ...rules, 'no-undef': 'off' } },
];
