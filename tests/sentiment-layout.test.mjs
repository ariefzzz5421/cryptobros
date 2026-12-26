import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const css = fs.readFileSync(new URL('../assets/css/style.css', import.meta.url), 'utf8');

test('sentiment layout tidy: 3 KPI columns, one-line toolbar, tidy grids', () => {
  assert.match(css, /#sectorKpis \{ grid-template-columns: repeat\(3, minmax\(0, 1fr\)\); \}/);
  assert.match(css, /\.sector-compare-row \{ grid-template-columns: minmax\(180px, 240px\) minmax\(0, 1fr\) 96px; \}/);
  assert.match(css, /#sectorChartPanel \.moment-toolbar \{ flex-wrap: nowrap; gap: 8px; \}/);
  assert.match(css, /grid-template-areas: "main value" "bar bar";/);
  assert.match(css, /\.sector-legend \{ display: grid; grid-template-columns: repeat\(auto-fill, minmax\(168px, 1fr\)\); \}/);
});
