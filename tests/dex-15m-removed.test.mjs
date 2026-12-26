import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('first 15m rows removed from every memecoin case surface', () => {
  for (const file of ['assets/js/coin-detail.js', 'assets/js/dexscreener.js']) {
    assert.doesNotMatch(read(file), /First 15m|15-minute valuation/);
  }
});

test('DEX Screener open link icon is unboxed and larger; heatmap time hidden', () => {
  const css = read('assets/css/style.css');
  assert.match(css, /\.dex-source-link \.source-logo-wrap\{width:32px;height:32px;border:0;background:transparent/);
  assert.match(css, /\.dex-source-link \.source-logo\{width:32px;height:32px\}/);
  assert.match(css, /#heatUpdated\{display:none\}/);
  assert.match(read('assets/js/source-brands.js'), /dexscreener\.com[\s\S]*?\/assets\/img\/sources\/dexscreener\.ico/);
});
