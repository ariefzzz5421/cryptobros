import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../assets/css/style.css', import.meta.url), 'utf8');
const js = readFileSync(new URL('../assets/js/cases-page.js', import.meta.url), 'utf8');
const brands = readFileSync(new URL('../assets/js/chain-brands.js', import.meta.url), 'utf8');
const i18n = readFileSync(new URL('../assets/js/i18n.js', import.meta.url), 'utf8');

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

test('Long-tail chains carry a real mark, not a monogram', () => {
  for (const name of ['Kadena', 'WAX', 'Monacoin', 'Reddcoin', 'Potcoin', 'Vertcoin', 'Luckycoin', 'Bellscoin', 'Bitcoin-era']) {
    assert.match(brands, new RegExp(`^  '?${name}'?: \{ logo:`, 'm'), name);
  }
  /* Qualified own-chain spellings resolve too, label qualifier kept. */
  assert.match(brands, /'Monacoin \(own chain\)': \{ logo:/);
  assert.match(brands, /'Bitcoin-era \(own chain\)': \{ logo: '\/assets\/img\/coins\/doge\.png' \}/);
});

test('Status filter has a Still ≥$1B tier on current mcap', () => {
  assert.match(js, /\['still1b', 'still', 'below', 'dead'\]/);
  assert.match(js, /const isStill1b = \(row\) => \(row\.currentMarketCapUsd \?\? 0\) >= 1_000_000_000;/);
  assert.match(js, /status === 'still1b' \? !isStill1b\(row\)/);
  assert.equal((i18n.match(/cases\.statusStill1b/g) || []).length, 4);
});

test('Peak box reads just Peak and the peak date is bold', () => {
  assert.match(i18n, /'cases\.peakMcap': 'Peak',/);
  assert.doesNotMatch(i18n, /'cases\.peakMcap': 'Peak mcap',/);
  assert.match(css, /\.study-peak-date \{[^}]*font-weight: 700/);
  assert.match(css, /\.club-row-date \{[^}]*font-weight: 700/);
});
