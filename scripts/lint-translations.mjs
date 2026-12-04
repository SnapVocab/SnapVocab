import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const validateMessageSyntax = require('./i18next-syntax-validation.js');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const translationsDir = path.join(repoRoot, 'src', 'translations');
const primaryLocalePath = path.join(translationsDir, 'en.json');

function sortValue(value) {
  if (Array.isArray(value)) {
    return value.map(sortValue);
  }
  if (value !== null && typeof value === 'object') {
    const sorted = {};
    for (const key of Object.keys(value).sort()) {
      sorted[key] = sortValue(value[key]);
    }
    return sorted;
  }
  return value;
}

function collectLeaves(value, prefix = '', leaves = []) {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    for (const key of Object.keys(value)) {
      const nextPrefix = prefix ? `${prefix}.${key}` : key;
      collectLeaves(value[key], nextPrefix, leaves);
    }
  }
  else {
    leaves.push([prefix, value]);
  }
  return leaves;
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function compareKeys(expected, actual) {
  const errors = [];

  function walk(expectedObj, actualObj, prefix) {
    const expectedKeys = new Set(Object.keys(expectedObj));
    const actualKeys = new Set(Object.keys(actualObj));

    for (const key of expectedKeys) {
      const fullKey = prefix ? `${prefix}.${key}` : key;
      if (!actualKeys.has(key)) {
        errors.push(`Missing key "${fullKey}"`);
      }
      else if (isObject(expectedObj[key]) && isObject(actualObj[key])) {
        walk(expectedObj[key], actualObj[key], fullKey);
      }
      else if (isObject(expectedObj[key]) !== isObject(actualObj[key])) {
        errors.push(`Key type mismatch at "${fullKey}"`);
      }
    }

    for (const key of actualKeys) {
      if (!expectedKeys.has(key)) {
        const fullKey = prefix ? `${prefix}.${key}` : key;
        errors.push(`Extra key "${fullKey}"`);
      }
    }
  }

  walk(expected, actual, '');
  return errors;
}

function checkKeyOrder(value, prefix = '') {
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      const issue = checkKeyOrder(value[i], `${prefix}[${i}]`);
      if (issue) return issue;
    }
    return null;
  }
  if (isObject(value)) {
    const keys = Object.keys(value);
    const sortedKeys = [...keys].sort();
    for (let i = 0; i < keys.length; i += 1) {
      if (keys[i] !== sortedKeys[i]) {
        const location = prefix ? ` under "${prefix}"` : '';
        return `Keys are not sorted ascending${location} (found "${keys[i]}" before "${sortedKeys[i]}")`;
      }
      const nestedPrefix = prefix ? `${prefix}.${keys[i]}` : keys[i];
      const issue = checkKeyOrder(value[keys[i]], nestedPrefix);
      if (issue) return issue;
    }
  }
  return null;
}

const args = process.argv.slice(2);
const shouldFix = args.includes('--fix');
const inputFiles = args.filter(arg => !arg.startsWith('-'));

const targetFiles = inputFiles.length > 0
  ? inputFiles.map(file => path.resolve(process.cwd(), file))
  : fs
      .readdirSync(translationsDir)
      .filter(name => name.endsWith('.json'))
      .sort()
      .map(name => path.join(translationsDir, name));

if (!fs.existsSync(primaryLocalePath)) {
  console.error(`Primary locale file not found: ${primaryLocalePath}`);
  process.exit(1);
}

const primaryData = JSON.parse(fs.readFileSync(primaryLocalePath, 'utf8'));
let hasErrors = false;

for (const filePath of targetFiles) {
  const relPath = path.relative(repoRoot, filePath);
  const raw = fs.readFileSync(filePath, 'utf8');
  let parsed;

  try {
    parsed = JSON.parse(raw);
  }
  catch (error) {
    console.error(`[${relPath}] Invalid JSON: ${error.message}`);
    hasErrors = true;
    continue;
  }

  // 1. Validate message syntax for every leaf string
  for (const [keyPath, leafValue] of collectLeaves(parsed)) {
    if (typeof leafValue === 'string') {
      try {
        validateMessageSyntax(leafValue);
      }
      catch (error) {
        console.error(`[${relPath}] Invalid message syntax at "${keyPath}": ${error.message}`);
        hasErrors = true;
      }
    }
  }

  // 2. Validate key ordering (and auto-fix when --fix is passed)
  const sortIssue = checkKeyOrder(parsed);
  if (sortIssue) {
    if (shouldFix) {
      const eol = raw.includes('\r\n') ? '\r\n' : '\n';
      const trailingNewline = raw.endsWith('\n') ? eol : '';
      const sortedJson = JSON.stringify(sortValue(parsed), null, 2).replace(/\n/g, eol) + trailingNewline;
      if (sortedJson !== raw) {
        fs.writeFileSync(filePath, sortedJson, 'utf8');
        console.log(`[${relPath}] Sorted keys.`);
      }
    }
    else {
      console.error(`[${relPath}] ${sortIssue}. Run with --fix to sort.`);
      hasErrors = true;
    }
  }

  // 3. Validate identical keys against en.json
  if (path.resolve(filePath) !== path.resolve(primaryLocalePath)) {
    const keyErrors = compareKeys(primaryData, parsed);
    for (const err of keyErrors) {
      console.error(`[${relPath}] ${err}`);
      hasErrors = true;
    }
  }
}

if (hasErrors) {
  process.exit(1);
}
