/* Payments trend (akk 26 Dec 2026): tap pins a total-volume box,
   double-tap closes it back to the plain bar chart,
   Monthly | Yearly aggregates the full published series by calendar
   year with partial years labelled, and the month plot scrolls
   sideways at a minimum band instead of crushing its labels. */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (path) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');
const chart = read('../assets/js/payments-chart.js');
const page = read('../assets/js/neobank-page.js');
const css = read('../assets/css/style.css');
const monthly = JSON.parse(read('../assets/data/payments-monthly.json'));

test('yearly bars are calendar-year sums of the published months', () => {
  for (const metric of ['cards', 'ramps']) {
    const series = monthly[metric];
    const byYear = new Map();
    series.months.forEach((month, index) => {
      const year = month.slice(0, 4);
      byYear.set(year, (byYear.get(year) || 0) + series.totals[index]);
    });
    assert.deepEqual([...byYear.keys()], ['2023', '2024', '2025', '2026']);
    /* Segment sums reconcile with the year total (Other is the
       published residual, so the stack is exact). */
    for (const [year, total] of byYear) {
      const segmentSum = series.segments.reduce((sum, segment) => sum
        + segment.values.reduce((acc, value, index) => acc + (series.months[index].startsWith(year) ? value : 0), 0), 0);
      assert.ok(Math.abs(segmentSum - total) < 10, `${metric} ${year} segments reconcile`);
    }
  }
  assert.match(chart, /function yearly\(metric\)/);
  assert.match(chart, /partial year|pay\.partialYear/);
  assert.match(chart, /meta\.months === 12 && prevMeta\.months === 12/);
});

test('tapping a bar pins the total-volume box and value label', () => {
  assert.match(chart, /state\.pinned = true/);
  assert.match(chart, /chart-tip-total-head/);
  assert.match(chart, /pay-bar-value/);
  assert.match(css, /\.chart-hover-card \.chart-tip-total-head \{ display: grid;/);
});

test('month plot keeps a minimum band and scrolls sideways', () => {
  assert.match(chart, /const minBand = yearlyView \? 64 : 30;/);
  assert.match(chart, /pay-chart-inner/);
  assert.match(css, /#paymentsTrend \.interactive-chart-stage \{ overflow-x: auto;/);
});

test('founded is a small top-right column, not a footer line', () => {
  assert.match(page, /badge: foundedBadge\(program\)/);
  assert.match(page, /badge: foundedBadge\(provider\)/);
  assert.doesNotMatch(page, /footer: foundedLine/);
  assert.match(css, /\.rank-card-head \.rank-card-founded \{ margin-left: auto;/);
});

test('issuer and currency marks are visible in both themes', () => {
  assert.match(page, /is-light-backed/);
  assert.match(page, /currencyMark\(currency\.symbol\)/);
  assert.match(page, /conceptMark\('issuers'/);
  assert.match(css, /#neobankGrid \.airdrop-card-stats \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);
});

test('double-tap closes the pinned box back to the bar chart', () => {
  assert.match(chart, /const closePinnedBox = \(\) => \{/);
  assert.match(chart, /if \(state\.pinned && isDoubleTap\(index\)\) \{ closePinnedBox\(\); return; \}/);
  assert.match(chart, /overlay\.addEventListener\('dblclick', closePinnedBox\)/);
  assert.match(chart, /tip\.addEventListener\('dblclick', closePinnedBox\)/);
  /* Hover must not instantly reopen the box under a still mouse. */
  assert.match(chart, /state\.suppressTip = true;/);
  assert.match(chart, /if \(state\.suppressTip\) \{ tip\.hidden = true; return; \}/);
});
