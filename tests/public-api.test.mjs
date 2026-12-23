import test from 'node:test';
import assert from 'node:assert/strict';
import { getPublicApiPayload, API_ROUTES } from '../server/public-api.mjs';

const datasets = {
  'memecoin-study.json': { asOf: '2026-12-02', cases: [{ id: 'doge', name: 'Dogecoin' }, { id: 'pepe', name: 'Pepe' }] },
  'moments.json': { events: [{ id: 'x' }] }, 'moment-prices.json': { points: [] },
};
const deps = { origin: 'https://example.test', fetchJson: async (u) => datasets[u.split('/').pop()] };

test('index lists routes', async () => {
  const r = await getPublicApiPayload('https://example.test/api/v1', deps);
  assert.equal(r.status, 200); assert.equal(r.payload.data.length, API_ROUTES.length);
});
test('cases pagination, search, detail, 404', async () => {
  let r = await getPublicApiPayload('https://example.test/api/v1/cases?limit=1', deps);
  assert.equal(r.payload.meta.total, 2); assert.equal(r.payload.data.length, 1);
  r = await getPublicApiPayload('https://example.test/api/v1/cases?search=pepe', deps);
  assert.equal(r.payload.data[0].id, 'pepe');
  r = await getPublicApiPayload('https://example.test/api/v1/cases/doge', deps);
  assert.equal(r.payload.data.name, 'Dogecoin');
  r = await getPublicApiPayload('https://example.test/api/v1/cases/nope', deps);
  assert.equal(r.status, 404);
});
test('unknown resource 404 JSON', async () => {
  const r = await getPublicApiPayload('https://example.test/api/v1/wat', deps);
  assert.equal(r.status, 404); assert.equal(r.payload.ok, false);
});
test('openapi generated', async () => {
  const r = await getPublicApiPayload('https://example.test/api/v1/openapi.json', deps);
  assert.equal(r.payload.data.openapi, '3.1.0');
});

test('HYPE price and ranges fall back to Hyperliquid; missing CG range uses validated Binance', async () => {
  const { loadPriceHistory, hyperliquidSpotPrice } = await import('../server/public-api.mjs');
  const fetchImpl = async (url, opts) => ({ ok: true, json: async () => {
    const body = JSON.parse(opts.body);
    if (body.type === 'spotMetaAndAssetCtxs') return [{ tokens: [{ name: 'HYPE', index: 150 }, { name: 'USDC', index: 0 }], universe: [{ tokens: [150, 0], name: '@107', index: 107 }] }, Array.from({ length: 108 }, (_, i) => i === 107 ? { midPx: '65.5' } : { midPx: '1' })];
    return [{ t: 1000, c: '60' }, { t: 2000, c: '66' }];
  }});
  assert.equal(await hyperliquidSpotPrice(fetchImpl), 65.5);
  const hype = await loadPriceHistory('hyperliquid', 365, async () => { throw new Error('cg down'); }, { symbol: 'HYPE', priceUsd: 65.5, fetchImpl });
  assert.match(hype.source, /Hyperliquid/); assert.equal(hype.points.length, 2);
  const btc = await loadPriceHistory('bitcoin', 365, async (u) => u.includes('binance') ? [[1000,0,0,0,'40000'],[2000,0,0,0,'46500']] : { prices: [] }, { symbol: 'BTC', priceUsd: 46503 });
  assert.match(btc.source, /Binance/);
});
