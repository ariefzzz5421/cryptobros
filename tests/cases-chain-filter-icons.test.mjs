import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../assets/css/style.css', import.meta.url), 'utf8');
const js = readFileSync(new URL('../assets/js/cases-page.js', import.meta.url), 'utf8');

test('Cases chain filter is an icon listbox, not a native select', () => {
  assert.match(js, /import \{ chainIcon \} from '\.\/chain-icons\.js'/);
  assert.match(js, /function buildChainSelect/);
  assert.match(js, /role: 'listbox'/);
  assert.match(js, /role: 'option', 'aria-selected'/);
  assert.match(js, /buildChainSelect\(\{\s+value: state\.filters\.chain/);
  /* Era/Status keep the shared native select box. */
  assert.match(js, /buildSelect\(\{\s+value: state\.filters\.era/);
  assert.match(js, /buildSelect\(\{\s+value: state\.filters\.status/);
});

test('Every chain row carries its mark; qualifiers strip for lookup only', () => {
  assert.match(js, /chainIcon\(option\.name\.replace\(/);
  assert.match(js, /study-chain-all-ico/);
  assert.match(css, /\.study-chain-option \.chain-ico[^{]*\{ width: 22px; height: 22px/);
  assert.match(css, /\.study-chain-list \{[^}]*max-height: min\(320px, 52dvh\)[^}]*overflow-y: auto/);
  assert.match(css, /\.study-chain-option\.is-selected \{/);
});

test('Cases list shows the peak date under the peak mcap value', () => {
  assert.match(js, /study-peak-cell/);
  assert.match(js, /row\.peakDate \? el\('small', \{ class: 'study-peak-date' \}, fmtDate\(row\.peakDate\)\)/);
  assert.match(css, /\.study-peak-date \{[^}]*color: var\(--muted\)[^}]*white-space: nowrap/);
});
