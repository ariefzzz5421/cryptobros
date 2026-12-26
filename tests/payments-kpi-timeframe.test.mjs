/* Payments KPI timeframe (akk 26 Dec 2026): the four headline figures
   are one full column top to bottom with a 1M/3M/6M/1Y/All filter.
   Card/ramp windows sum the published monthly totals ending at the
   latest full month (Oct 2026, never the November month-to-date);
   commerce/agentic publish no monthly series, so their window value
   is "—", never estimated. The crossed-out intro stays removed. */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (path) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');
const html = read('../neobank/index.html');
const page = read('../assets/js/neobank-page.js');
const css = read('../assets/css/style.css');
const monthly = JSON.parse(read('../assets/data/payments-monthly.json'));
const totals = JSON.parse(read('../assets/data/neobanks.json')).totals;

test('KPI list is one full column with a timeframe filter, intro removed', () => {
  assert.match(html, /id="kpiTimeframe"/);
  assert.match(html, /hero-kpis pay-kpi-list/);
  assert.equal((html.match(/pay-kpi-ico/g) || []).length, 4);
  assert.doesNotMatch(html, /Where stablecoins are spent and moved/);
  assert.match(css, /\.payments-hero \.pay-kpi-list \{ grid-template-columns: minmax\(0, 1fr\)/);
  for (const id of ['1m', '3m', '6m', '1y', 'all']) assert.match(page, new RegExp(`id: '${id}'`));
});

test('card/ramp windows sum published months ending Oct 2026', () => {
  for (const metric of ['cards', 'ramps']) {
    const series = monthly[metric];
    const end = series.months.indexOf('2026-10');
    assert.ok(end > 12, `${metric} has a full year before Oct 2026`);
    assert.equal(series.totals[end], metric === 'cards' ? 1380357117 : totals.ramps.octUsd);
    for (const months of [3, 6, 12]) {
      const sum = series.totals.slice(end - months + 1, end + 1).reduce((a, b) => a + b, 0);
      assert.ok(sum > series.totals[end], `${metric} ${months}M exceeds the single month`);
    }
  }
  assert.match(page, /function kpiWindowSum\(metric, months\)/);
  assert.match(page, /series\.months\.indexOf\(SNAPSHOT_MONTH\)/);
});

test('commerce/agentic window values are honest dashes', () => {
  assert.match(page, /\$\('kpiCommerce'\)\.textContent = '—';/);
  assert.match(page, /\$\('kpiAgentic'\)\.textContent = '—';/);
  assert.match(page, /pay\.noMonthlySeries/);
});
