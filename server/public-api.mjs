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
      const data = await loadTokenomics(fetchJson);
      const withEndpoint = (t) => ({ ...t, endpoint: `${origin}/api/v1/tokenomics/${t.id}`, page: `${origin}/tokenomics/${t.id}/`, hasResearch: Boolean(TOKENOMICS_RESEARCH[t.id]) });
      if (slug) {
        const key = decodeURIComponent(slug).toLowerCase();
        const t = data.tokens.find((x) => x.id === key || x.symbol.toLowerCase() === key);
        if (!t) return err(404, `token '${slug}' not in the current tokenomics list`);
        const days = [7, 30, 90, 365].includes(Number(url.searchParams.get('days')))
          ? Number(url.searchParams.get('days')) : 30;
        const [profile, priceHistory] = await Promise.all([
          loadCoinProfile(t.id, fetchJson).catch(() => null),
          loadPriceHistory(t.id, days, fetchJson).catch(() => null),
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
    if (STATIC[resource]) {
      if (resource === 'nft' && url.searchParams.get('live') === '1') {
        const getMarket = deps.getMarketPayload || (await import('./market-service.mjs')).getMarketPayload;
        const u = new URL(url); u.searchParams.set('resource', 'nft');
        return ok(await getMarket(u), { page: `${origin}/nft/` }, 'public, s-maxage=300, stale-while-revalidate=1800');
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

let tokenomicsCache = null;
export async function loadTokenomics(fetchJson) {
  if (tokenomicsCache && Date.now() - tokenomicsCache.at < 300000) return tokenomicsCache.value;
  const cg = 'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=250&page=1&sparkline=false';
  const [markets, stables] = await Promise.all([fetchJson(cg), fetchJson(cg + '&category=stablecoins').catch(() => [])]);
  const stableIds = new Set((Array.isArray(stables) ? stables : []).map((c) => c.id));
  const excluded = markets.filter((c) => stableIds.has(c.id)).map((c) => c.symbol.toUpperCase());
  const top = markets.filter((c) => !stableIds.has(c.id) && c.market_cap > 0).slice(0, 100);
  const total = top.reduce((a, c) => a + c.market_cap, 0);
  const tokens = top.map((c, i) => ({ rank: i + 1, id: c.id, symbol: c.symbol.toUpperCase(), name: c.name, image: c.image,
    priceUsd: c.current_price, marketCapUsd: c.market_cap, shareOfTop100Pct: +(c.market_cap / total * 100).toFixed(4),
    volume24hUsd: c.total_volume, volumeToMarketCapPct: c.market_cap ? +(c.total_volume / c.market_cap * 100).toFixed(3) : null,
    change24hPct: c.price_change_percentage_24h, circulatingSupply: c.circulating_supply, totalSupply: c.total_supply, maxSupply: c.max_supply,
    circulatingOfMaxPct: c.max_supply ? +(c.circulating_supply / c.max_supply * 100).toFixed(2) : null,
    fullyDilutedValuationUsd: c.fully_diluted_valuation, fdvToMarketCap: c.fully_diluted_valuation && c.market_cap ? +(c.fully_diluted_valuation / c.market_cap).toFixed(3) : null,
    athUsd: c.ath, athChangePct: c.ath_change_percentage, lastUpdated: c.last_updated, derived: ['shareOfTop100Pct','volumeToMarketCapPct','circulatingOfMaxPct','fdvToMarketCap'] }));
  const value = { asOf: new Date().toISOString(), source: 'CoinGecko coins/markets + stablecoins category exclusion', totalMarketCapUsd: total, excludedStablecoins: excluded, tokens };
  tokenomicsCache = { at: Date.now(), value }; return value;
}

/* Per-token CoinGecko profile (description, links, genesis, categories).
   Cached for an hour; any failure returns null so the endpoint still
   serves the live breakdown and curated research. */
const profileCache = new Map();
export async function loadCoinProfile(id, fetchJson) {
  const hit = profileCache.get(id);
  if (hit && Date.now() - hit.at < 3600000) return hit.value;
  const c = await fetchJson(
    `https://api.coingecko.com/api/v3/coins/${encodeURIComponent(id)}?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false&sparkline=false`,
  );
  const strip = (html) => (html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() || null;
  const md = c.market_data || {};
  const value = {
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
  profileCache.set(id, { at: Date.now(), value });
  return value;
}

/* Real price history from CoinGecko market_chart, cached 1h per
   token+range. Points are [timestampMs, priceUsd]; downsampled to at
   most ~180 points so the simple chart stays light. Failure -> null,
   the endpoint still serves breakdown + research. */
const historyCache = new Map();
export async function loadPriceHistory(id, days, fetchJson) {
  const key = `${id}:${days}`;
  const hit = historyCache.get(key);
  if (hit && Date.now() - hit.at < 3600000) return hit.value;
  const c = await fetchJson(
    `https://api.coingecko.com/api/v3/coins/${encodeURIComponent(id)}/market_chart?vs_currency=usd&days=${days}`,
  );
  const raw = (Array.isArray(c?.prices) ? c.prices : [])
    .filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]) && p[1] > 0);
  if (!raw.length) return null;
  const step = Math.max(1, Math.ceil(raw.length / 180));
  const points = raw.filter((_, i) => i % step === 0 || i === raw.length - 1);
  const first = points[0][1], last = points[points.length - 1][1];
  const value = {
    source: 'CoinGecko coins/{id}/market_chart',
    days,
    points,
    changePct: first ? +(((last - first) / first) * 100).toFixed(2) : null,
    derived: ['changePct'],
  };
  historyCache.set(key, { at: Date.now(), value });
  return value;
}
