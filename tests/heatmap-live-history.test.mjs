import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('heatmap modes lenses sheet',()=>{const h=read('heatmap/index.html'),j=read('assets/js/heatmap-page.js'),t=read('assets/js/treemap.js');
for(const x of ['Live Now','Case History','Vol/MCap','vs ATH','vs BTC','Excl. DOGE/SHIB','All Eras','heatSheet'])assert.ok(h.includes(x)||j.includes(x),x);
assert.ok(j.includes('Archive view: Area = individual peak mcap'));
assert.ok(j.includes('Top Turnover / Outlier'));assert.ok(j.includes('Then vs Now'));
assert.ok(t.includes("metric === 'turnover'"));});
test('audit labels',()=>{assert.ok(read('index.html').includes('Full category'));assert.ok(read('assets/js/i18n.js').includes('Vol/MCap ratio: {pct}% (24h turnover)'));
assert.ok(read('assets/js/app.js').includes('Math.max(Number.isFinite(total)'));});
