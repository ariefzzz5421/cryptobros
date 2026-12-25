import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const data = JSON.parse(read('assets/data/memecoin-study.json'));
const html = read('cases/index.html');
const js = read('assets/js/cases-page.js');
const css = read('assets/css/style.css');

test('memecoin study dataset audit invariants', () => {
  assert.equal(data.cases.length, 217);
  assert.equal(data.asOf, '2026-12-02');
  const ids = data.cases.map((row) => row.id);
  const cgIds = data.cases.map((row) => row.coingeckoId).filter(Boolean);
  assert.equal(new Set(ids).size, ids.length, 'duplicate dataset ids');
  assert.equal(new Set(cgIds).size, cgIds.length, 'duplicate CoinGecko ids');
  const known = data.cases.filter((row) => Number.isFinite(row.peakMarketCapUsd) && row.peakMarketCapUsd > 0);
  assert.equal(known.length, 216);
  assert.equal(data.cases.filter((row) => row.peakMarketCapUsd == null).length, 1);
  const sum = known.reduce((total, row) => total + row.peakMarketCapUsd, 0);
  assert.equal(sum, 307205006693);
  const dated = known
    .map((row) => ({ row, t: Date.parse(row.peakDate.length === 7 ? `${row.peakDate}-01` : row.peakDate) }))
    .sort((a, b) => a.t - b.t);
  assert.equal(dated[0].row.peakDate, '2017-12-04');
  assert.equal(dated.at(-1).row.peakDate, '2026-09-22');
  assert.equal(dated.at(-1).row.symbol, 'GOOSE');
  // Cumulative ATH sum is monotonic by construction.
  let cum = 0;
  for (const { row } of dated) {
    const next = cum + row.peakMarketCapUsd;
    assert.ok(next > cum);
    cum = next;
  }
  assert.equal(cum, sum);
});

test('cumulative peak chart matches NFT design system', () => {
  assert.match(html, /Cumulative peak market cap/);
  assert.match(html, /not simultaneous market cap/);
  assert.match(html, /data-peak-scale="linear"/);
  assert.match(html, /data-peak-scale="log"/);
  assert.match(html, /id="peakHero"/);
  assert.match(html, /id="peakFooter"/);
  assert.doesNotMatch(html, /peakCursor|peakReadout|class="spinner"|id="kpi(?:Count|Total)"[^>]*>—</);
  assert.match(js, /Latest peak|latestPeak/);
  assert.match(js, /common\.snapshot/);
  assert.match(js, /right: 18/);
  assert.match(js, /peak-area-gradient/);
  assert.match(js, /peak-terminal-dot/);
  assert.doesNotMatch(js, /peak-live-tag|syncPeakTag|renderPeakReadout/);
  assert.match(css, /\.peak-market-panel #peakChartTitle/);
  assert.match(css, /Space Grotesk/);
  assert.match(css, /\.cases-main \{ padding-bottom: max\(6\.5rem/);
});
