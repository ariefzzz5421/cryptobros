import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../neobank/index.html', import.meta.url), 'utf8');
const js = readFileSync(new URL('../assets/js/neobank-page.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../assets/css/style.css', import.meta.url), 'utf8');

test('Payments hero has no intro and KPIs are full-timeframe', () => {
  assert.doesNotMatch(html, /Where stablecoins are spent/);
  assert.doesNotMatch(html, /asOfLabel|hero-meta/);
  assert.match(html, /Card spend · All-time/);
  assert.match(html, /Agentic · All-time/);
  assert.doesNotMatch(html, /· Oct 2026<\/span>/);
});

test('Payments KPI headline is all-time, latest month in sub-line', () => {
  assert.match(js, /\$\('kpiCards'\)\.textContent = fmtUsdExact\(totals\.cards\.allTimeUsd\)/);
  assert.match(js, /\$\('kpiRamps'\)\.textContent = fmtUsdExact\(totals\.ramps\.allTimeUsd\)/);
  assert.match(js, /\$\('kpiCommerce'\)\.textContent = fmtUsdExact\(totals\.commerce\.allTimeUsd\)/);
  assert.match(js, /\$\('kpiAgentic'\)\.textContent = fmtNum\(totals\.agentic\.allTimeCount\)/);
  assert.match(js, /kpiCardsSub[\s\S]*totals\.cards\.octUsd/);
  assert.doesNotMatch(js, /asOfLabel/);
  assert.match(css, /\.payments-hero \.hero-kpis \{ grid-template-columns: repeat\(4/);
});
