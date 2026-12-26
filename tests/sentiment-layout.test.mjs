import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const css = fs.readFileSync(new URL('../assets/css/style.css', import.meta.url), 'utf8');
const html = fs.readFileSync(new URL('../sentiment/index.html', import.meta.url), 'utf8');
const i18n = fs.readFileSync(new URL('../assets/js/i18n.js', import.meta.url), 'utf8');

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

test('sector KPIs: distinct gradients, icons, uniform bold mono values, Since capitalised', () => {
  for (const cls of ['kpi-combined', 'kpi-largest', 'kpi-sectors', 'kpi-icon-combined', 'kpi-icon-largest', 'kpi-icon-sectors']) {
    assert.match(html, new RegExp(cls));
    assert.match(css, new RegExp('#sectorKpis \\.' + cls));
  }
  assert.match(css, /#sectorKpis \.kpi-val,#sectorKpis \.kpi-accent \.kpi-val\{color:var\(--ink\);font-family:var\(--font-mono\);font-weight:700;/);
  assert.match(css, /grid-template-areas:"icon label value" "icon sub value"/);
  assert.match(i18n, /'sector\.since': 'Since \{date\}'/);
  assert.match(i18n, /'sector\.since': 'Sejak \{date\}'/);
});

test('sector KPI labels + subs are bold full-ink (akk 27 Dec)', () => {
  assert.match(css, /#sectorKpis \.kpi h2\{font-weight:800;color:var\(--ink\)\}/);
  assert.match(css, /#sectorKpis \.kpi-sub\{font-weight:700;color:var\(--ink\)\}/);
  assert.match(html, /Inter:wght@400;500;600;700;800/);
});
