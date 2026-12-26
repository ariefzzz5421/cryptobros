import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../heatmap/index.html', import.meta.url), 'utf8');
const js = fs.readFileSync(new URL('../assets/js/heatmap-page.js', import.meta.url), 'utf8');
test('total memecoin mcap chart sits above heatmap with live mark', () => {
  assert.ok(html.indexOf('heatMcapPanel') < html.indexOf('id="heatmap"'));
  assert.match(html, /Total memecoin market cap/);
  assert.match(html, /data-heat-mcap-scale="log"/);
  assert.match(js, /fetchMemeMarket/);
  assert.match(js, /memecoin-market-cap\.json/);
  assert.match(js, /heat-mcap-mark-dot/);
  assert.match(js, /heat-mcap-chip-text/);
  assert.match(js, /Dogecoin-only proxy/);
});
