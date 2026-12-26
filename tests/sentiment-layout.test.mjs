import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const css = fs.readFileSync(new URL('../assets/css/style.css', import.meta.url), 'utf8');

test('sentiment layout tidy: 3 KPIs stacked top-to-bottom on phone, one-line toolbar, tidy grids', () => {
  assert.match(css, /#sectorKpis \{ grid-template-columns: repeat\(3, minmax\(0, 1fr\)\); \}/);
  assert.match(css, /\.sector-compare-row \{ grid-template-columns: minmax\(180px, 240px\) minmax\(0, 1fr\) 96px; \}/);
  assert.match(css, /#sectorChartPanel \.moment-toolbar \{ flex-wrap: nowrap; gap: 8px; \}/);
  assert.match(css, /grid-template-areas: "main value" "bar bar";/);
  assert.match(css, /\.sector-legend \{ display: grid; grid-template-columns: repeat\(auto-fill, minmax\(168px, 1fr\)\); \}/);
});

test('sentiment KPIs stack as 3 full-width rows on phone', () => {
  assert.match(css, /#sectorKpis \{ grid-template-columns: minmax\(0, 1fr\); width: 100%;/);
  assert.match(css, /grid-template-areas: "label value" "sub value";/);
  assert.match(css, /#sectorKpis \.kpi-val \{ grid-area: value; font-size: 21px; text-align: right;/);
});
