import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('SpeedCounter is one flat rAF span and locks the exact formatted value', () => {
  const js = read('assets/js/speed-counter.js');
  const css = `${read('assets/css/style.css')}\n${read('assets/css/brand-motion.css')}`;
  assert.match(js, /const DURATION_MS = 450/);
  assert.match(js, /span\.className = 'speed-value'/);
  assert.match(js, /1 - \(\(1 - progress\) \*\* 3\)/);
  assert.match(js, /state\.span\.textContent = formatted/);
  assert.match(js, /visibilitychange/);
  assert.match(js, /prefers-reduced-motion: reduce/);
  assert.doesNotMatch(js, /speed-digit|speed-stack|speed-line|createDigitCell/);
  assert.doesNotMatch(css, /\.speed-digit|\.speed-stack|\.speed-line|\.speed-cells/);
  assert.match(css, /\.speed-value \{[^}]*font-variant-numeric: tabular-nums;[^}]*white-space: nowrap;/s);
});

test('homepage global card is compact and has no duplicate dominance line', () => {
  const home = read('index.html');
  const app = read('assets/js/app.js');
  const css = read('assets/css/style.css');
  assert.match(home, /command-primary-head[\s\S]*Global market cap[\s\S]*Snapshot · CoinGecko/);
  assert.doesNotMatch(home, /heroGlobalDominance/);
  assert.doesNotMatch(app, /heroGlobalDominance|dominanceLine/);
  assert.match(css, /\.command-primary-metric \{[^}]*height: auto;[^}]*min-height: 0;[^}]*padding: 16px 16px 16px;/s);
  assert.match(css, /main\.wrap \{ padding-bottom: 96px; \}/);
  assert.match(css, /#top10 \.panel-head h2 \{[^}]*font-family: var\(--font\);[^}]*font-size: 18px;/s);
});
