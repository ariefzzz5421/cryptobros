// Snapshot-first price data for /altcoin-cases/[slug]/.
// Visitor page loads NEVER call CoinGecko/Kraken: they read the static
// per-slug JSON this script writes to assets/data/price-snapshots/<slug>.json.
// Run by .github/workflows/refresh-price-snapshots.yml (daily) or manually:
//   node scripts/refresh-price-snapshots.mjs
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const root = new URL('..', import.meta.url);
const dataset = JSON.parse(await readFile(new URL('assets/data/altcoin-cases.json', root), 'utf8'));
// Slug MUST be derived from the case itself (same slugify as
// generate-altcoin-case-pages.cjs). Pairing sitemap order with dataset
// order by index silently swapped 134/140 snapshots.
const slugify = r => (r.slug || r.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const seenSlugs = new Set();
for (const c of dataset.cases) { c._slug = slugify(c); if (seenSlugs.has(c._slug)) c._slug += '-' + c.symbol.toLowerCase(); seenSlugs.add(c._slug); }
const sleep = ms => new Promise(r => setTimeout(r, ms));
const getJson = async (url, tries = 3) => {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { accept: 'application/json' } });
      if (r.ok) return await r.json();
      if (r.status !== 429 && r.status < 500) return null;
    } catch {}
    await sleep(2000 * (i + 1));
  }
  return null;
};
// One batched markets call for current price / 24h / ATH (137 ids < 250 cap).
const ids = dataset.cases.map(c => c.coingeckoId).filter(Boolean);
const markets = await getJson(`https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${ids.join(',')}&per_page=250`);
const mkt = new Map((Array.isArray(markets) ? markets : []).map(m => [m.id, m]));
const pairMap = { BTC: 'XBTUSD', DOGE: 'XDGUSD' };
async function krakenSeries(symbol, interval) {
  const pair = pairMap[symbol] || `${symbol}USD`;
  const j = await getJson(`https://api.kraken.com/0/public/OHLC?pair=${pair}&interval=${interval}`, 2);
  const rows = j?.result && Object.values(j.result).find(Array.isArray);
  if (!rows || rows.length < 12) return null;
  return rows.map(c => ({ time: new Date(c[0] * 1000).toISOString().slice(0, 10), value: parseFloat(c[4]) }))
    .filter(p => p.value > 0);
}
await mkdir(new URL('assets/data/price-snapshots/', root), { recursive: true });
let ok = 0, empty = 0;
for (const c of dataset.cases) {
  const slug = c._slug, m = mkt.get(c.coingeckoId);
  let series = c.coingeckoId ? await krakenSeries(c.symbol, 10080) : null; // weekly, full history
  let seriesDaily = c.coingeckoId ? await krakenSeries(c.symbol, 1440) : null; // daily, ~2y
  let source = 'Kraken';
  if (!series && c.coingeckoId) { // not on Kraken: CoinGecko 365d, honest cap
    const j = await getJson(`https://api.coingecko.com/api/v3/coins/${c.coingeckoId}/market_chart?vs_currency=usd&days=365`);
    const byDay = new Map((j?.prices || []).map(([t, v]) => [new Date(t).toISOString().slice(0, 10), v]));
    seriesDaily = [...byDay].map(([time, value]) => ({ time, value }));
    series = seriesDaily.filter((_, k) => k % 7 === 0 || k === seriesDaily.length - 1);
    source = 'CoinGecko';
    await sleep(1500);
  }
  const snap = {
    slug, coingeckoId: c.coingeckoId || null, symbol: c.symbol, source,
    capturedAt: new Date().toISOString(),
    currentPriceUsd: m?.current_price ?? seriesDaily?.at(-1)?.value ?? series?.at(-1)?.value ?? null,
    change24hPct: m?.price_change_percentage_24h ?? null,
    athPriceUsd: m?.ath ?? c.athPriceUsd ?? null,
    athDate: (m?.ath_date || c.athDate || '')?.slice(0, 10) || null,
    series: series || [], seriesDaily: seriesDaily || [],
  };
  await writeFile(new URL(`assets/data/price-snapshots/${slug}.json`, root), JSON.stringify(snap));
  (snap.series.length ? ok++ : empty++);
  console.log(slug, snap.series.length, snap.seriesDaily.length, source);
}
console.log(`snapshots: ${ok} with series, ${empty} empty`);
