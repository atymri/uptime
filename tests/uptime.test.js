// node:test wrapper around the existing headless harness and the locale
// key checker, so `npm test` runs everything with zero extra deps.
const { test } = require('node:test');
const assert = require('node:assert');
const { execFileSync } = require('node:child_process');
const path = require('node:path');

const root = path.join(__dirname, '..');

test('headless campaign checks pass', () => {
  const out = execFileSync('node', ['tests/headless.mjs'], { cwd: root, encoding: 'utf8' });
  assert.match(out, /all checks passed/);
});

test('locale keys are complete in both languages', () => {
  const out = execFileSync('node', ['tools/_keys.js'], { cwd: root, encoding: 'utf8' });
  assert.match(out, /missing en: \[\] missing fa: \[\]/);
});
