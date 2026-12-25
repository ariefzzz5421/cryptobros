import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../assets/js/halving.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../assets/css/style.css', import.meta.url), 'utf8');

test('halving tabs divide the bar into two equal halves', () => {
  assert.match(css, /\.halving-view-toggle \{[^}]*display: grid;[^}]*grid-template-columns: 1fr 1fr;[^}]*width: 100%;/s);
});

test('halving chart previews to 2050 first, full span behind pan', () => {
  assert.match(js, /const PREVIEW_END_MS = Date\.UTC\(2050, 0, 1\);/);
  assert.match(js, /zoom: \{ t0: WINDOW_START_MS, t1: PREVIEW_END_MS \}/);
  assert.match(js, /const WINDOW_END_MS = dateForBlock\(FINAL_BLOCK\);/);
});

test('halving metrics carry icons and BTC mark', () => {
  const html = readFileSync(new URL('../btc-halving/index.html', import.meta.url), 'utf8');
  assert.ok((html.match(/halving-metric-icon/g) || []).length >= 14);
  assert.match(html, /coins\/majors\/btc\.png/);
  assert.match(js, /cellIcons/);
  assert.match(js, /halving-btc-icon is-title/);
});

test('halving readout icons align with labels, BTC price uses BTC logo', () => {
  assert.match(css, /\.halving-readout span\.halving-metric-label \{[^}]*display: flex;[^}]*align-items: center;[^}]*gap: 6px;/s);
  assert.match(js, /label === 'BTC price at halving'[\s\S]*?halving-metric-icon is-btc[\s\S]*?coins\/majors\/btc\.png/);
  assert.match(js, /halving-metric-name/);
});

test('halving KPI and fact-grid icons align with labels', () => {
  assert.match(css, /span\.halving-metric-label,\s*\.halving-readout span\.halving-metric-label \{[^}]*display: flex;[^}]*align-items: center;[^}]*gap: 6px;/s);
});
