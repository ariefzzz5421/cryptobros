import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../assets/css/style.css', import.meta.url), 'utf8');
const js = readFileSync(new URL('../assets/js/cases-page.js', import.meta.url), 'utf8');
const i18n = readFileSync(new URL('../assets/js/i18n.js', import.meta.url), 'utf8');

test('Cases club row top line: ticker, peak mcap beside it, date right corner', () => {
  const line = js.match(/club-row-line[\s\S]*?club-row-name/)[0];
  const sym = line.indexOf('club-row-sym');
  const peak = line.indexOf('club-row-peak');
  const date = line.indexOf('club-row-date');
  assert.ok(sym > -1 && peak > sym && date > peak, 'order sym < peak < date');
  assert.match(css, /\.club-row-date \{[^}]*margin-left: auto/);
  assert.match(css, /\.club-row-peak \{[^}]*display: inline-flex/);
});

test('Cases club row has no wrapped peak row and trimmed padding', () => {
  assert.doesNotMatch(css, /\.club-row-peak \{\s*order: 3/);
  assert.doesNotMatch(css, /\.club-row-date::before/);
  assert.match(css, /\.club-row-head \{\n  display: flex; align-items: flex-start; gap: 12px;\n  width: 100%; padding: 10px 4px;/);
});

test('Peak sits in a simple box, label is just Peak, date is bold', () => {
  const peak = css.match(/\.club-row-peak \{[^}]*\}/)[0];
  assert.match(peak, /border: 1px solid/);
  assert.match(peak, /border-radius: 999px/);
  assert.match(peak, /padding: 2px 9px/);
  assert.match(i18n, /'cases\.peakMcap': 'Peak'/);
  assert.doesNotMatch(i18n, /'cases\.peakMcap': 'Peak mcap'/i);
  assert.match(css, /\.club-row-date \{[^}]*font-weight: 800/);
});
