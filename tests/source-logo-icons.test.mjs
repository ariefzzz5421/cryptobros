import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=(p)=>readFileSync(new URL(`../${p}`,import.meta.url),'utf8');
test('chart source footers carry official source logos',()=>{
  assert.match(read('assets/js/cases-page.js'),/chart-source-logo.*coingecko\.svg/);
  const nft=read('assets/js/nft-index.js');
  assert.match(nft,/chart-source-logo.*coingecko\.svg/);
  assert.match(nft,/chart-source-logo.*opensea\.svg/);
  assert.match(read('assets/css/style.css'),/\.chart-source-logo \{ width: 16px; height: 16px;/);
});
