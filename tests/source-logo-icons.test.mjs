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
test('media publisher icons cover named publishers and every other host',()=>{
  const brands=read('assets/js/source-brands.js');
  for(const name of ['Decrypt','The Block','DL News','Odaily','CoinDesk','Binance','Hyperliquid','Paymentscan']){
    assert.match(brands,new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
  }
  assert.match(brands,/publisher\('decrypt\.co', 'Decrypt'\)/);
  assert.match(brands,/s2\/favicons\?domain=/);
  // unknown publishers still get their own domain favicon, never icon-less
  assert.match(brands,/logo: favicon\(host\)/);
  assert.match(brands,/export function publisherIcon/);
});
