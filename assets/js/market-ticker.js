import { startAutoRefresh } from './autorefresh.js';
import { localeTag } from './i18n.js';
import { TICKER_SNAPSHOT } from './market-snapshot.js';

const ICONS = {
  bitcoin: '/assets/img/coins/majors/btc.png',
  ethereum: '/assets/img/coins/majors/eth.png',
  /* SOL and BNB run the projects' official logo artwork from CoinGecko's
     coin-image CDN — the same images the market data itself carries. The
     previous local files were hand-redrawn approximations (gradient bars
     and yellow diamonds on a black disc) that read as generic marks at
     22px. The local redraws stay on as the failure fallback below. */
  solana: 'https://coin-images.coingecko.com/coins/images/4128/large/solana.png?1718769756',
  binancecoin: 'https://coin-images.coingecko.com/coins/images/825/large/bnb-icon2_2x.png?1696501970',
  hyperliquid: '/assets/img/coins/majors/hype.png',
  zcash: '/assets/img/coins/majors/zec.png',
  sp500: '/assets/img/coins/majors/spx.svg',
};

/* Shown only if the official CDN mark cannot be fetched. */
const ICON_FALLBACKS = {
  solana: '/assets/img/coins/majors/sol.svg',
  binancecoin: '/assets/img/coins/majors/bnb.svg',
};

const root = document.querySelector('[data-market-ticker]');
let latest = null;

/* An index is quoted in points, not dollars. Formatting the S&P 500 as
   currency would state a price no one pays. */
function price(value, asset = {}) {
  if (!Number.isFinite(value)) return '—';
  if (asset.unit === 'points') {
    return new Intl.NumberFormat(localeTag(), { maximumFractionDigits: 2 }).format(value);
  }
  const maximumFractionDigits = value >= 1_000 ? 0 : value >= 1 ? 2 : value >= 0.01 ? 4 : 7;
  return new Intl.NumberFormat(localeTag(), {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits,
  }).format(value);
}

function item(asset, duplicate = false) {
  const change = Number.isFinite(asset.change24h) ? asset.change24h : null;
  const node = document.createElement('span');
  node.className = 'market-tape-item';
  node.dataset.tickerKey = `${asset.id}:${duplicate ? 'b' : 'a'}`;
  node.title = `${asset.name} · ${asset.source}`;
  node.setAttribute('aria-hidden', duplicate ? 'true' : 'false');
  const fallback = ICON_FALLBACKS[asset.id];
  node.innerHTML = `
    <span class="market-tape-logo"><img src="${ICONS[asset.id] || ''}" alt="" width="22" height="22" decoding="async"${fallback ? ` onerror="this.onerror=null;this.src='${fallback}'"` : ''}></span>
    <strong>${asset.symbol}</strong>
    <span class="market-tape-price num">${price(asset.price, asset)}</span>
    <span class="market-tape-change num ${change == null ? '' : change >= 0 ? 'up' : 'down'}">${change == null ? '—' : `${change >= 0 ? '+' : ''}${change.toFixed(2)}%`}</span>
  `;
  return node;
}

function group(assets, duplicate = false) {
  const node = document.createElement('span');
  node.className = 'market-tape-group';
  node.setAttribute('aria-hidden', duplicate ? 'true' : 'false');
  node.replaceChildren(...assets.map((asset) => item(asset, duplicate)));
  return node;
}

function render(data) {
  latest = data;
  const message = root.querySelector('[data-ticker-error]');
  if (message) message.hidden = true;
  root.setAttribute('aria-label', data.snapshot
    ? 'Crypto prices — snapshot, live update pending'
    : 'Live crypto prices, updated automatically');
  root.dataset.state = data.snapshot ? 'snapshot' : data.partial ? 'partial' : 'ready';
  root.querySelector('.market-tape-track')?.replaceChildren(
    group(data.assets),
    group(data.assets, true),
  );
  const stamp = root.querySelector('[data-ticker-updated]');
  if (stamp) {
    stamp.textContent = data.snapshot
      ? 'Snapshot seed — live update pending'
      : new Intl.DateTimeFormat(localeTag(), {
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
      }).format(new Date(data.fetchedAt));
  }
}

async function refresh() {
  const bucket = Math.floor(Date.now() / 10_000);
  const response = await fetch(`/api/market/?resource=ticker&t=${bucket}`, {
    headers: { accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`Ticker HTTP ${response.status}`);
  const data = await response.json();
  if (!data?.ok || !Array.isArray(data.assets) || !data.assets.length) {
    throw new Error(data?.error || 'Ticker unavailable');
  }
  render(data);
}

function init() {
  if (!root) return;
  /* Seed first paint from the deterministic snapshot so the tape never
     opens on skeletons or an error; the live fetch replaces it in place. */
  render(TICKER_SNAPSHOT);
  refresh().catch(() => {
    if (latest?.snapshot) {
      /* Live data has not landed yet: keep the snapshot on screen and let
         the state label carry the news. The error element is reserved for
         a failure after live data was already shown. */
      root.dataset.state = 'snapshot';
      return;
    }
    root.dataset.state = 'error';
    const message = root.querySelector('[data-ticker-error]');
    if (message) message.hidden = false;
  });
  startAutoRefresh([{ every: 10_000, run: refresh }]);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
