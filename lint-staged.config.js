module.exports = {
  '**/*.{js,jsx,ts,tsx}': ['oxlint --fix', 'oxfmt'],
  'src/translations/*.json': ['node scripts/lint-translations.mjs --fix'],
};
