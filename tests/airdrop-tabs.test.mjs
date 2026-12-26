import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('airdrop tabs icons divider lines',()=>{const j=read('assets/js/airdrops-page.js'),c=read('assets/css/airdrops-v2.css');
for(const x of ['tabIcon(entry.id)','distribution:','peak:','recipients:','year:','all:'])assert.ok(j.includes(x),x);
assert.ok(c.includes('#rankingControls .seg-btn')&&c.includes('border-right:1px solid var(--border)'));
assert.ok(c.includes('.airdrop-filter-btn')&&c.includes('.airdrop-tab-ico svg'));});
test('open distribution collapsible',()=>{const h=read('airdrops/index.html'),j=read('assets/js/airdrops-page.js'),c=read('assets/css/airdrops-v2.css');
assert.ok(h.includes('id="airdropOpenToggle"')&&h.includes('id="airdropOpenBody"'));
assert.ok(j.includes('airdropOpenToggle'));assert.ok(c.includes('.airdrop-open-head.is-closed'));});
