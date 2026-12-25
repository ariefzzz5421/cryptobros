import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const idx = readFileSync(new URL('../assets/js/nft-index.js', import.meta.url), 'utf8');
const api = readFileSync(new URL('../server/public-api.mjs', import.meta.url), 'utf8');
const svc = readFileSync(new URL('../server/market-service.mjs', import.meta.url), 'utf8');
test('CURRENT FLOOR renders above PEAK FLOOR', () => {
  const cur = idx.indexOf('currentFloorRow(item)');
  const peak = idx.indexOf("el('div', { class: 'nftf-peak' }");
  assert.ok(cur > 0 && peak > cur);
});
test('batched floors endpoint + MAYC in server set', () => {
  assert.match(api, /\/api\/v1\/nfts\/floors/);
  assert.match(api, /s-maxage=300, stale-while-revalidate=600/);
  assert.match(svc, /slug: 'mutant-ape-yacht-club'/);
  assert.match(svc, /isSnapshot: age > 60_000/);
});
test('one batched client fetch, no per-tap refetch', () => {
  assert.match(idx, /fetchNftFloors\(\{ force: liveFloorsPasses > 0, slugs \}\)/);
  assert.equal((idx.match(/loadLiveFloors\(\)/g) || []).length >= 2, true);
});
