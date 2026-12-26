import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (rel) => fs.readFileSync(new URL(rel, import.meta.url), 'utf8');

test('heatmap upgrade: metric/count controls, KPI strip, refresh', () => {
  const page = read('../heatmap/index.html');
  assert.match(page, /data-metric="vol"/);
  assert.match(page, /data-metric="mcap"/);
  assert.match(page, /id="countSelect"/);
  assert.match(page, /id="memeKpis"/);
  assert.match(page, /id="heatRefresh"/);
  const js = read('../assets/js/heatmap-page.js');
  assert.match(js, /renderHeatKpis/);
  assert.match(js, /metric: state\.metric/);
  assert.match(js, /limit: state\.count/);
  assert.match(js, /setInterval\(\(\) => \{ if \(!document\.hidden\) refreshHeatmap\(\); \}, 60000\)/);
  const treemap = read('../assets/js/treemap.js');
  assert.match(treemap, /metricKey/);
  assert.match(treemap, /tile-rank/);
  assert.doesNotMatch(treemap, /currentTargetile/);
});
