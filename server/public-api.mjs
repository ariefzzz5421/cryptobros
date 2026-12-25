// Public read-only API v1. Wraps the site's researched static datasets and
// the existing live market resources behind stable per-route endpoints.
import { TOKENOMICS_RESEARCH, RESEARCH_AS_OF } from './tokenomics-research.mjs';
export const API_ROUTES = [
  { path: '/api/v1', page: '/developers/', description: 'API index and endpoint catalog' },
  { path: '/api/v1/routes', page: '/', description: 'Every public page route and its API endpoint' },
  { path: '/api/v1/openapi.json', page: '/developers/', description: 'OpenAPI 3.1 description' },
  { path: '/api/v1/market', page: '/', description: 'Live market overview (globe/home)' },
  { path: '/api/v1/ticker', page: '/heatmap/', description: 'Live ticker / heatmap data' },
  { path: '/api/v1/cases', page: '/cases/', description: 'Memecoin case studies; ?limit=&offset=&search=' },
  { path: '/api/v1/cases/{slug}', page: '/cases/', description: 'One memecoin case by id/slug' },
  { path: '/api/v1/airdrops', page: '/airdrops/', description: 'Airdrop case studies; ?limit=&offset=&search=' },
  { path: '/api/v1/airdrops/{slug}', page: '/airdrops/', description: 'One airdrop by slug' },
  { path: '/api/v1/projects', page: '/projects/', description: 'Project revenue ranking; ?limit=&offset=&search=' },
  { path: '/api/v1/projects/{slug}', page: '/projects/', description: 'One project by slug' },
  { path: '/api/v1/launchpads', page: '/launchpads/', description: 'Live launchpad data' },
  { path: '/api/v1/sentiment', page: '/sentiment/', description: 'Sector sentiment series and players' },
  { path: '/api/v1/sentiment/{sector}', page: '/sentiment/', description: 'One sector by id' },
  { path: '/api/v1/neobank', page: '/neobank/', description: 'Crypto neobank dataset' },
  { path: '/api/v1/moment', page: '/moment/', description: 'Crypto moment events and BTC price points' },
  { path: '/api/v1/nft', page: '/nft/', description: 'NFT market-cap history; ?live=1 for live floors' },
  { path: '/api/v1/nfts/floors', page: '/nft/', description: 'Batched live NFT floors for every Peak-floor card collection; ?slugs=a,b' },
  { path: '/api/v1/2026-memecoins', page: '/2026-memecoins/', description: 'Live 2026 memecoin board' },
  { path: '/api/v1/tokenomics', page: '/tokenomics/', description: 'Top 100 by market cap excluding stablecoins (CoinGecko live); ?search=' },
  { path: '/api/v1/tokenomics/{id}', page: '/tokenomics/{id}/', description: 'One token: live breakdown, CoinGecko profile, curated tokenomics research with sources (research: null when unverified)' },
  { path: '/api/v1/btc-halving', page: '/btc-halving/', description: 'BTC halving page route metadata' },
];
const STATIC = {
  cases: ['memecoin-study.json', 'cases'], airdrops: ['airdrops.json', 'cases'],
  projects: ['projects-revenue.json', 'projects'], sentiment: ['sector-sentiment.json', 'sectors'],
  neobank: ['neobanks.json', null], moment: ['moments.json', 'events'], nft: ['nft-market-cap.json', null],
};
const LIVE = { market: 'overview', ticker: 'ticker', launchpads: 'launchpads', '2026-memecoins': 'meme2026' };
const cache = new Map();
async function loadStatic(origin, file, fetchJson) {
  if (!cache.has(file)) cache.set(file, fetchJson(`${origin}/assets/data/${file}`));
  try { return await cache.get(file); } catch (e) { cache.delete(file); throw e; }
}
function page(items, url) {
  const q = (url.searchParams.get('search') || '').toLowerCase();
  let out = q ? items.filter((i) => JSON.stringify(i).toLowerCase().includes(q)) : items;
  const total = out.length;
  const offset = Math.max(0, Number(url.searchParams.get('offset')) || 0);
  const limit = Math.min(500, Math.max(1, Number(url.searchParams.get('limit')) || total || 1));
  return { data: out.slice(offset, offset + limit), meta: { total, offset, limit, returned: Math.min(limit, Math.max(0, total - offset)) } };
}
const ok = (data, meta = {}, cacheControl = 'public, s-maxage=3600, stale-while-revalidate=86400') =>
  ({ status: 200, cacheControl, payload: { ok: true, apiVersion: 'v1', ...meta, data } });
const err = (status, error) => ({ status, cacheControl: 'public, s-maxage=60', payload: { ok: false, apiVersion: 'v1', error } });

export async function getPublicApiPayload(urlLike, deps = {}) {
  const url = urlLike instanceof URL ? urlLike : new URL(urlLike, 'http://localhost');
  const origin = deps.origin || url.origin;
  const fetchJson = deps.fetchJson || (async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`Dataset fetch ${r.status}`); return r.json(); });
  const parts = (deps.path ? `/api/v1/${deps.path}` : url.pathname).replace(/\/+$/, '').split('/').filter(Boolean); // api v1 ...
  if (parts[0] !== 'api' || parts[1] !== 'v1') return err(404, 'Unknown API route');
  const [resource, slug] = parts.slice(2);
  try {
    if (!resource) return ok(API_ROUTES, { documentation: `${origin}/developers/`, openapi: `${origin}/api/v1/openapi.json` });
    if (resource === 'routes') return ok(API_ROUTES.map((r) => ({ ...r, endpoint: origin + r.path, pageUrl: origin + r.page })));
    if (resource === 'openapi.json') return ok(openApi(origin));
    if (resource === 'tokenomics') {
      const data = await loadTokenomics(fetchJson, deps.fetchImpl);
      const withEndpoint = (t) => ({ ...t, endpoint: `${origin}/api/v1/tokenomics/${t.id}`, page: `${origin}/tokenomics/${t.id}/`, hasResearch: Boolean(TOKENOMICS_RESEARCH[t.id]) });
      if (slug) {
        const key = decodeURIComponent(slug).toLowerCase();
        const t = data.tokens.find((x) => x.id === key || x.symbol.toLowerCase() === key);
        if (!t) return err(404, `token '${slug}' not in the current tokenomics list`);
        const rawDays = url.searchParams.get('days');
        const days = rawDays === 'max' ? 'max'
          : [1, 7, 30, 90, 365, 1825].includes(Number(rawDays)) ? Number(rawDays) : 30;
        const [profile, priceHistory] = await Promise.all([
          loadCoinProfile(t.id, fetchJson).catch(() => null),
          loadPriceHistory(t.id, days, fetchJson, { symbol: t.symbol, priceUsd: t.priceUsd, fetchImpl: deps.fetchImpl }).catch(() => null),
        ]);
        return ok(
          { ...withEndpoint(t), profile, priceHistory, research: TOKENOMICS_RESEARCH[t.id] || null },
          { page: `${origin}/tokenomics/${t.id}/`, asOf: data.asOf, source: data.source, researchAsOf: RESEARCH_AS_OF },
          'public, s-maxage=300, stale-while-revalidate=900',
        );
      }
      const { data: rows, meta } = page(data.tokens.map(withEndpoint), url);
      return ok(rows, { page: `${origin}/tokenomics/`, asOf: data.asOf, source: data.source, totalMarketCapUsd: data.totalMarketCapUsd, excludedStablecoins: data.excludedStablecoins, researchAsOf: RESEARCH_AS_OF, meta }, 'public, s-maxage=300, stale-while-revalidate=900');
    }
    if (resource === 'btc-halving') return ok({ page: `${origin}/btc-halving/`, note: 'Interactive page; no static dataset is published for this route yet.' });
    if (LIVE[resource] && !slug) {
      const getMarket = deps.getMarketPayload || (await import('./market-service.mjs')).getMarketPayload;
      const u = new URL(url); u.searchParams.set('resource', LIVE[resource]);
      const data = await getMarket(u);
      return { status: data.status || 200, cacheControl: 'public, s-maxage=30, stale-while-revalidate=300', payload: { ok: data.ok !== false, apiVersion: 'v1', page: `${origin}${API_ROUTES.find((r) => r.path === `/api/v1/${resource}`).page}`, data } };
    }
    if (resource === 'nfts' && slug === 'floors') {
      const getMarket = deps.getMarketPayload || (await import('./market-service.mjs')).getMarketPayload;
      const u = new URL(url); u.searchParams.set('resource', 'nft');
      const data = await getMarket(u);
      return ok(data, { page: `${origin}/nft/`, source: data.source || null, asOf: data.fetchedAt ? new Date(data.fetchedAt).toISOString() : null },
        data.partial ? 'public, s-maxage=60, stale-while-revalidate=300' : 'public, s-maxage=300, stale-while-revalidate=600');
    }
    if (STATIC[resource]) {
      if (resource === 'nft' && url.searchParams.get('live') === '1') {
        const getMarket = deps.getMarketPayload || (await import('./market-service.mjs')).getMarketPayload;
        const u = new URL(url); u.searchParams.set('resource', 'nft');
        const data = await getMarket(u);
        return ok(data, { page: `${origin}/nft/` },
          data.partial ? 'public, s-maxage=60, stale-while-revalidate=300' : 'public, s-maxage=300, stale-while-revalidate=600');
      }
      const [file, key] = STATIC[resource];
      const raw = await loadStatic(origin, file, fetchJson);
      const { $comment, ...rest } = raw;
      if (!key) return ok(rest, { page: `${origin}/${resource}/`, source: raw.source || null, asOf: raw.asOf || null });
      const items = raw[key] || [];
      if (slug) {
        const item = items.find((i) => [i.slug, i.id].includes(decodeURIComponent(slug)));
        return item ? ok(item, { page: `${origin}/${resource}/` }) : err(404, `${resource} '${slug}' not found`);
      }
      const { data, meta } = page(items, url);
      let extra = {};
      if (resource === 'moment') extra = { prices: await loadStatic(origin, 'moment-prices.json', fetchJson).catch(() => null) };
      return ok(data, { page: `${origin}/${resource}/`, asOf: raw.asOf || raw.researchCutoff || null, meta, ...extra });
    }
    return err(404, `Unknown resource '${resource}'. See /api/v1`);
  } catch (e) { return err(502, e?.message || 'API data unavailable'); }
}
function openApi(origin) {
  const paths = {};
  for (const r of API_ROUTES) paths[r.path] = { get: { summary: r.description, responses: { 200: { description: 'JSON response' }, 404: { description: 'Not found' } } } };
  return { openapi: '3.1.0', info: { title: 'Crypto Bros Public API', version: '1.0.0', description: 'Read-only public data behind cryptobros-maps.vercel.app. No key required; CORS enabled for GET.' }, servers: [{ url: origin }], paths };
}
export const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400',
};

/* Lightweight in-process cache: TTL + in-flight dedupe + stale-on-error.
   Serverless instances are ephemeral, so this only avoids duplicate
   upstream calls inside a warm instance; HTTP s-maxage remains the
   shared cache. Bounded to keep memory flat. */
const ttlCache = new Map();
async function cached(key, ttlMs, loader, staleMs = ttlMs * 12) {
  const now = Date.now();
  const hit = ttlCache.get(key);
  if (hit?.value !== undefined && now - hit.at < ttlMs) return hit.value;
  if (hit?.promise) return hit.promise;
  const promise = (async () => {
    try {
      const value = await loader();
      ttlCache.set(key, { at: Date.now(), value });
      if (ttlCache.size > 256) ttlCache.delete(ttlCache.keys().next().value);
      return value;
    } catch (error) {
      if (hit?.value !== undefined && Date.now() - hit.at < staleMs) {
        ttlCache.set(key, hit);
        return hit.value;
      }
      ttlCache.delete(key);
      throw error;
    }
  })();
  ttlCache.set(key, { ...hit, promise });
  return promise;
}
const finitePositive = (n) => typeof n === 'number' && Number.isFinite(n) && n > 0;

/* Official Hyperliquid spot price for HYPE. Used only when CoinGecko
   omits HYPE or its price, so the token never renders a missing price
   while its own venue is reachable. */
export async function hyperliquidSpotPrice(fetchImpl = fetch) {
  const response = await fetchImpl('https://api.hyperliquid.xyz/info', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ type: 'spotMetaAndAssetCtxs' }),
  });
  if (!response.ok) throw new Error(`Hyperliquid ${response.status}`);
  const [meta, contexts] = await response.json();
  const hype = meta?.tokens?.find((t) => t.name === 'HYPE');
  const usdc = meta?.tokens?.find((t) => t.name === 'USDC');
  const pair = meta?.universe?.find((u) => u?.tokens?.[0] === hype?.index && u?.tokens?.[1] === usdc?.index);
  const pairIndex = pair?.index;
  const price = Number(contexts?.[pairIndex]?.midPx ?? contexts?.[pairIndex]?.markPx);
  if (!finitePositive(price)) throw new Error('Hyperliquid HYPE price unavailable');
  return price;
}

export async function loadTokenomics(fetchJson, fetchImpl = fetch) {
  return cached('tokenomics:list', 300000, async () => {
    const cg = 'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=250&page=1&sparkline=false';
    const [markets, stables] = await Promise.all([fetchJson(cg), fetchJson(cg + '&category=stablecoins').catch(() => [])]);
    const stableIds = new Set((Array.isArray(stables) ? stables : []).map((c) => c.id));
    const excluded = markets.filter((c) => stableIds.has(c.id)).map((c) => c.symbol.toUpperCase());
    let candidates = markets.filter((c) => !stableIds.has(c.id) && c.market_cap > 0);
    /* Pin HYPE: if it ever drops out of the fetched window, fetch it
       directly and let market cap decide its place in the top 100. */
    if (!candidates.some((c) => c.id === 'hyperliquid')) {
      const hype = await fetchJson('https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=hyperliquid&sparkline=false').catch(() => []);
      if (Array.isArray(hype) && hype[0]?.id === 'hyperliquid' && hype[0]?.market_cap > 0) candidates = [...candidates, hype[0]].sort((a, b) => b.market_cap - a.market_cap);
    }
    const top = candidates.slice(0, 100);
    const total = top.reduce((a, c) => a + c.market_cap, 0);
    const tokens = top.map((c, i) => {
      /* Audit missing prices: derive only from same-row mcap/supply and
         flag it; otherwise leave null so the UI honestly shows —. */
      const derivedPrice = !finitePositive(c.current_price) && finitePositive(c.market_cap) && finitePositive(c.circulating_supply)
        ? c.market_cap / c.circulating_supply : null;
      return { rank: i + 1, id: c.id, symbol: c.symbol.toUpperCase(), name: c.name, image: c.image,
        priceUsd: finitePositive(c.current_price) ? c.current_price : derivedPrice,
        priceSource: finitePositive(c.current_price) ? 'CoinGecko' : derivedPrice ? 'Derived: market cap / circulating supply' : null,
        marketCapUsd: c.market_cap, shareOfTop100Pct: +(c.market_cap / total * 100).toFixed(4),
        volume24hUsd: c.total_volume, volumeToMarketCapPct: c.market_cap ? +(c.total_volume / c.market_cap * 100).toFixed(3) : null,
        change24hPct: c.price_change_percentage_24h, circulatingSupply: c.circulating_supply, totalSupply: c.total_supply, maxSupply: c.max_supply,
        circulatingOfMaxPct: c.max_supply ? +(c.circulating_supply / c.max_supply * 100).toFixed(2) : null,
        fullyDilutedValuationUsd: c.fully_diluted_valuation, fdvToMarketCap: c.fully_diluted_valuation && c.market_cap ? +(c.fully_diluted_valuation / c.market_cap).toFixed(3) : null,
        athUsd: c.ath, athChangePct: c.ath_change_percentage, lastUpdated: c.last_updated,
        derived: ['shareOfTop100Pct','volumeToMarketCapPct','circulatingOfMaxPct','fdvToMarketCap', ...(derivedPrice ? ['priceUsd'] : [])] };
    });
    const hype = tokens.find((t) => t.id === 'hyperliquid');
    if (hype && !finitePositive(hype.priceUsd)) {
      const price = await hyperliquidSpotPrice(fetchImpl).catch(() => null);
      if (finitePositive(price)) { hype.priceUsd = price; hype.priceSource = 'Hyperliquid API'; }
    }
    return { asOf: new Date().toISOString(), source: 'CoinGecko coins/markets + stablecoins category exclusion', totalMarketCapUsd: total, excludedStablecoins: excluded, tokens };
  }, 86400000);
}

/* Per-token CoinGecko profile, cached 1h with dedupe + stale fallback. */
export async function loadCoinProfile(id, fetchJson) {
  return cached(`profile:${id}`, 3600000, async () => {
    const c = await fetchJson(
      `https://api.coingecko.com/api/v3/coins/${encodeURIComponent(id)}?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false&sparkline=false`,
    );
    const strip = (html) => (html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() || null;
    const md = c.market_data || {};
    return {
      source: 'CoinGecko coins/{id}',
      descriptionEn: strip(c.description?.en),
      genesisDate: c.genesis_date || null,
      categories: c.categories || [],
      hashingAlgorithm: c.hashing_algorithm || null,
      links: {
        homepage: (c.links?.homepage || []).filter(Boolean),
        blockchainSites: (c.links?.blockchain_site || []).filter(Boolean).slice(0, 5),
        officialForum: (c.links?.official_forum_url || []).filter(Boolean),
        subreddit: c.links?.subreddit_url || null,
      },
      athDate: md.ath_date?.usd || null,
      atlUsd: md.atl?.usd ?? null,
      atlDate: md.atl_date?.usd || null,
      priceChangePct: {
        '7d': md.price_change_percentage_7d ?? null,
        '30d': md.price_change_percentage_30d ?? null,
        '1y': md.price_change_percentage_1y ?? null,
      },
    };
  }, 86400000);
}

function historyValue(source, days, raw) {
  const pointsAll = raw.filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && finitePositive(p[1]))
    .sort((a, b) => a[0] - b[0]);
  if (pointsAll.length < 2) return null;
  const step = Math.max(1, Math.ceil(pointsAll.length / 180));
  const points = pointsAll.filter((_, i) => i % step === 0 || i === pointsAll.length - 1);
  const first = points[0][1], last = points[points.length - 1][1];
  return { source, days, points, changePct: +(((last - first) / first) * 100).toFixed(2), derived: ['changePct'] };
}

/* Binance public-data fallback for ranges CoinGecko rate-limits or
   omits (api.binance.com is geo-blocked from the deployment region). */
async function binanceHistory(symbol, days, priceUsd, fetchJson) {
  if (!symbol || !/^[A-Z0-9]{2,15}$/.test(symbol)) return null;
  const interval = days === 1 ? '15m' : days <= 7 ? '4h' : days <= 90 ? '1d' : '1w';
  const limit = days === 1 ? 96 : days <= 7 ? 42 : days <= 30 ? 30 : days <= 90 ? 90
    : days === 'max' ? 1000 : days > 365 ? 261 : 53;
  const rows = await fetchJson(`https://data-api.binance.vision/api/v3/klines?symbol=${symbol}USDT&interval=${interval}&limit=${limit}`);
  if (!Array.isArray(rows) || rows.length < 2) return null;
  const points = rows.map((r) => [Number(r[0]), Number(r[4])]);
  /* Wrong-asset guard: a same-symbol Binance pair for another token
     would end far from the token's current price. */
  const last = points[points.length - 1][1];
  if (finitePositive(priceUsd) && finitePositive(last) && (last < priceUsd / 3 || last > priceUsd * 3)) return null;
  return historyValue('Binance klines (CoinGecko range unavailable)', days, points);
}

/* Official Hyperliquid candles for HYPE ranges. */
async function hyperliquidHistory(days, fetchImpl = fetch) {
  const endTime = Date.now();
  const interval = days === 1 ? '15m' : days <= 7 ? '4h' : days === 'max' || days > 365 ? '1w' : '1d';
  const startTime = days === 'max' ? 0 : endTime - days * 86400000;
  const response = await fetchImpl('https://api.hyperliquid.xyz/info', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ type: 'candleSnapshot', req: { coin: '@107', interval, startTime, endTime } }),
  });
  if (!response.ok) return null;
  const rows = await response.json();
  if (!Array.isArray(rows)) return null;
  return historyValue('Hyperliquid candleSnapshot', days, rows.map((r) => [Number(r.t), Number(r.c)]));
}

/* Price history cached per token+range (1D 5m, up to 1Y 1h, 5Y/All
   6h; empty results 5m, stale up to 24h on upstream failure).
   CoinGecko first up to 1Y — its public API rejects longer ranges
   (error 10012), so 5Y/All go straight to Hyperliquid (HYPE) or a
   price-validated Binance pair. */
export async function loadPriceHistory(id, days, fetchJson, { symbol = null, priceUsd = null, fetchImpl = fetch } = {}) {
  const key = `history:${id}:${days}`;
  const hit = ttlCache.get(key);
  if (hit?.value === null && Date.now() - hit.at < 300000) return null;
  const ttl = days === 1 ? 300000 : days === 'max' || days > 365 ? 21600000 : 3600000;
  const fallback = async () => {
    if (id === 'hyperliquid') {
      const fromHl = await hyperliquidHistory(days, fetchImpl).catch(() => null);
      if (fromHl) return fromHl;
    }
    return binanceHistory(symbol, days, priceUsd, fetchJson).catch(() => null);
  };
  return cached(key, ttl, async () => {
    if (days === 'max' || days > 365) return fallback();
    const cg = await fetchJson(
      `https://api.coingecko.com/api/v3/coins/${encodeURIComponent(id)}/market_chart?vs_currency=usd&days=${days}`,
    ).catch(() => null);
    const fromCg = historyValue('CoinGecko coins/{id}/market_chart', days, Array.isArray(cg?.prices) ? cg.prices : []);
    if (fromCg) return fromCg;
    return fallback();
  }, 86400000);
}
