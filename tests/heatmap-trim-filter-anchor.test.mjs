import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../assets/css/style.css', import.meta.url), 'utf8');
const js = readFileSync(new URL('../assets/js/heatmap-page.js', import.meta.url), 'utf8');
test('insight KPI cards trimmed, no dead band before footer', () => {
  assert.match(css, /#heatmap \.insight-grid\{gap:8px;margin:12px 0 0\}/);
  assert.match(css, /#heatmap \.insight\{padding:12px 14px\}/);
  assert.match(css, /body:has\(#heatmap\) \.site-foot\{margin-top:12px\}/);
});
test('filter popup anchored to Filter button, not bottom sheet', () => {
  assert.match(js, /positionFilter/);
  assert.match(js, /filterBtn\.getBoundingClientRect\(\)/);
  assert.match(css, /\.heat-filter-sheet\{box-sizing:border-box;left:auto;right:auto;bottom:auto;transform:none;transform-origin:top right/);
});
