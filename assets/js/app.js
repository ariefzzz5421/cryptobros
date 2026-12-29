/* ============================================================
   app.js — orkestrasi halaman
   ============================================================ */

import {
  fetchExchanges, fetchBtcPrice, fetchMemecoins, fetchGlobal, fetchMemeMarket,
  fetchWorldTopo,
} from './datasource.js';
import { aggregateJurisdictions } from './analytics.js';
import { WorldMap, escapeHtml } from './worldmap.js';
import { renderGlobeVolume, updateFullviewExchangeSheet } from './globe-map.js';
import { renderDivLegend } from './treemap.js';
import { MARKETCAP_SNAPSHOT } from './marketcap-snapshot.js';
import { renderMarketCapTreemap, renderMarketCapTop10, dominanceOf, fmtDom } from './marketcap-treemap.js';
import {
  fmtUsd, fmtPct, fmtNum, fmtPrice,
  pad2, el, debounce, seqColor, perceptual,
} from './utils.js';
import { startAutoRefresh } from './autorefresh.js';
import { setSpeedValue } from './speed-counter.js';
import { flagImage } from './country-flags.js';
import { localeTag, t } from './i18n.js';
import { initBtcLiveTicker } from './btc-live-ticker.js';

const $ = (id) => document.getElementById(id);
const coverageLabel = (value) => {
  const text = String(value || '');
  const top = /^tracked top (\d+) basket$/i.exec(text);
  if (top) return t('home.coverageTopBasket').replace('{count}', top[1]);
  if (/^tracked basket$/i.test(text)) return t('home.coverageTrackedBasket');
  return text;
};


/* Real geographic silhouettes per region (simplified continent /
   archipelago outlines, filled) for the Regional distribution list. */
const REGION_ICONS = {
  'Asia-Pacific': '<path d="M2.5 8 4 5l3-1.5L10 3l4 .8 3 1.7 2 2.5-1.5 1.8-2.7-.3-1.3 2.3-2.5-1.8-1.5 1.3L7.8 9 5 10 3 9.5Z"/><path d="m7.6 10.6 2.6.4-1.4 4Z"/><path d="m12.8 12.8 2.2.4-.8 3.6-1.4-2Z"/><path d="m13.6 18.4 4.6-1.2 2.6 1.6-1.6 2.2h-4.4l-1.8-1.2Z"/><circle cx="19.6" cy="6.6" r="1"/><circle cx="21" cy="4.8" r=".8"/>',
  'Europe': '<path d="m6.5 6 1.8-2.4L11 3l3.4.8L17 5.6l1.6 2.4-2 1.4 1.8 2.2-2.6.8-.8 2.6-2.2-1.6-1 3-1.8-2.8-2.6-.6L5.4 10l1.8-1.6Z"/><path d="m3.6 5.4 2-1.4.6 3-2 1.2Z"/><path d="m12.8 15 2.2.8-.8 3.4-1.8-2.2Z"/>',
  'North America': '<path d="M2.4 7.4 4.4 4.6 8 3.4l4.6.4 3.8 1.8 2.2 2.8-2.4 1.6-.6 2.8-2.4-.8-.8 2.8-2-1.8-2.2.4-1-2.6-2.8-.6Z"/><path d="m10.4 15.8 2 .2-.6 2.8-1.6-1.4Z"/><path d="m17.8 3.2 3.4-.4-.8 3-2.6-1Z"/><path d="m2 5.2 2.4-1.2.2 2.8-2.4.2Z"/>',
  'Latin America': '<path d="m2.6 5.4 4.8-1.2 2.4 2.6-2.6 2-3.4-.8Z"/><path d="m7.4 8.8 2.2.6-.8 2-2-.8Z"/><path d="m9.2 11.4 3.8-2 3.2 2.4-.6 3.8-2.8 5-2-3.8-1.2-3.4Z"/>',
  'Middle East & Africa': '<path d="m14.8 3.8 4.4.8-1 4-3.4-1.2Z"/><path d="m7.4 8.2 4.8-1.4 4 1.8.4 3.4-2 4.4-2.4 4-2.6-4.2-2.8-4Z"/><path d="m17.4 14.8 1.8.8-1.6 3.6Z"/>',
  'Offshore / islands': '<path d="m3.4 8.4 3.4-2.2 1.2 2.8-3.2 2Z"/><path d="m10.6 5.2 3.4-1.2 1 2.8-3.2 1.2Z"/><path d="m15.8 11 4-1.2 1 2.8-3.8 1.4Z"/><path d="m6.6 15.2 4-1.2 1.2 2.8-4 1.4Z"/><path d="m13.8 18.4 3.2-1.2 1 2.8-3.2 1.2Z"/>',
};
function regionIcon(region) {
  const span = el('span', { class: 'region-ico', 'aria-hidden': 'true' });
  span.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${REGION_ICONS[region] || REGION_ICONS['Asia-Pacific']}</svg>`;
  return span;
}

let detailRow = null;

const state = {
  agg: null,
  coins: [],
  global: null,
  memeMarket: null,
  overviewStamp: '',
  exchangeStamp: 0,
};

let map = null;

/* ============================================================
   Status & toast
   ============================================================ */

/* Pages no longer render a status bar (the readiness line lives in the
   backend now); the machinery stays, it just no-ops without one. */
function status(text, kind = 'busy', source = '') {
  const textEl = $('statusText');
  if (!textEl) return;
  textEl.textContent = text;
  const sourceEl = $('statusSource');
  if (sourceEl) sourceEl.textContent = source;
  const dot = $('statusDot');
  if (dot) dot.className = `dot ${kind}`;
}

/* ============================================================
   Jam berjalan
   ============================================================ */

function tickClock() {
  const now = new Date();
  const wib = new Date(now.getTime() + 7 * 3600 * 1000);
  $('clockWib').textContent = `${pad2(wib.getUTCHours())}:${pad2(wib.getUTCMinutes())}:${pad2(wib.getUTCSeconds())} WIB`;
  $('clockUtc').textContent = `${pad2(now.getUTCHours())}:${pad2(now.getUTCMinutes())} UTC`;
}

/* ============================================================
   Bagian 1 — Peta
   ============================================================ */

function renderMapSection() {
  const agg = state.agg;
  if (!agg) return;

  map.setData(agg);
  $('mapLoading').hidden = true;

  renderGlobeVolume($('mapLegend'), { total: agg.knownTotal, label: t('map.reportedVolume') });

  /* Peringkat */
  const list = $('rankList');
  list.innerHTML = '';
  agg.rows.slice(0, 12).forEach((r, i) => {
    const li = el('li', { class: 'rank-item', tabindex: '0', role: 'button' },
      el('span', { class: 'rank-n' }, String(i + 1)),
      flagImage(r.name) || el('span', { class: 'rank-dot', style: { background: seqColor(0.55) } }),
      el('span', { class: 'rank-name' }, r.name),
      el('span', { class: 'rank-val num' }, fmtUsd(r.volUsd, 1)),
      el('span', { class: 'rank-share num' }, `${(r.share * 100).toFixed(1)}%`),
    );
    const go = () => map.focus(r.name);
    li.addEventListener('click', go);
    li.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    list.append(li);
  });

  /* Kawasan */
  const rl = $('regionList');
  rl.innerHTML = '';
  const rmax = agg.regions[0]?.volUsd || 1;
  for (const g of agg.regions) {
    rl.append(el('div', { class: 'region-row' },
      el('div', { class: 'region-top' },
        el('span', { class: 'region-name' }, regionIcon(g.region), el('span', {}, g.region)),
        el('span', { class: 'num' }, `${(g.share * 100).toFixed(1)}%`),
      ),
      el('div', { class: 'region-bar' },
        el('span', { style: { width: `${(g.volUsd / rmax) * 100}%`, background: seqColor(0.25 + 0.6 * perceptual(g.volUsd, rmax)) } }),
      ),
      el('div', { class: 'region-meta muted' },
        t('home.regionMeta')
          .replace('{volume}', fmtUsd(g.volUsd, 1))
          .replace('{places}', String(g.places))
          .replace('{exchanges}', fmtNum(g.count))),
    ));
  }

  /* Tabel lengkap */
  renderJurisdictionTable(agg);
}

function renderJurisdictionTable(agg) {
  const holder = $('jurTable');
  holder.innerHTML = '';
  const table = el('table', { class: 'data-table' });
  table.append(el('caption', {}, t('home.jurisdictionsAcross')
    .replace('{count}', String(agg.rows.length))
    .replace('{exchanges}', fmtNum(agg.exchangeCount))));
  table.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, '#'),
    el('th', { scope: 'col' }, t('table.jurisdiction')),
    el('th', { scope: 'col' }, t('table.region')),
    el('th', { scope: 'col', class: 'r' }, t('common.volume24h')),
    el('th', { scope: 'col', class: 'r' }, t('table.share')),
    el('th', { scope: 'col', class: 'r' }, t('table.exchanges')),
    el('th', { scope: 'col', class: 'r' }, t('home.average')),
    el('th', { scope: 'col', class: 'r' }, t('home.median')),
    el('th', { scope: 'col' }, t('home.largestExchange')),
  )));
  const tb = el('tbody');
  agg.rows.forEach((r, i) => {
    const tr = el('tr', { class: 'clickable', tabindex: '0' },
      el('td', { class: 'muted' }, String(i + 1)),
      el('td', {}, el('span', { class: 'country-cell' }, flagImage(r.name), el('strong', {}, r.name))),
      el('td', { class: 'muted' }, r.region),
      el('td', { class: 'r num' }, fmtUsd(r.volUsd)),
      el('td', { class: 'r num' }, `${(r.share * 100).toFixed(2)}%`),
      el('td', { class: 'r num' }, fmtNum(r.count)),
      el('td', { class: 'r num' }, fmtUsd(r.avgUsd)),
      el('td', { class: 'r num' }, fmtUsd(r.medianUsd)),
      el('td', { class: 'muted' }, r.top?.name || '—'),
    );
    const go = () => { map.focus(r.name); document.getElementById('map').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    tr.addEventListener('click', go);
    tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    tb.append(tr);
  });
  table.append(tb);

  if (agg.unknownUsd > 0) {
    table.append(el('tfoot', {}, el('tr', {},
      el('td', {}, ''),
      el('td', { colspan: '2' }, t('home.unregistered')),
      el('td', { class: 'r num' }, fmtUsd(agg.unknownUsd)),
      el('td', { class: 'r num' }, `${((agg.unknownUsd / agg.grandTotal) * 100).toFixed(2)}%`),
      el('td', { class: 'r num' }, fmtNum(agg.unknownCount)),
      el('td', { colspan: '3' }, ''),
    )));
  }
  holder.append(table);
}

/* Mirror the globe selection in the homepage ranking: highlight the
   matching row and reveal it inside the list if it is out of view. */
function syncRankSelection(name) {
  const list = $('rankList');
  if (!list) return;
  list.querySelectorAll('.rank-item').forEach((item) => {
    const match = name != null && item.querySelector('.rank-name')?.textContent === name;
    item.classList.toggle('is-selected', match);
    if (!match) return;
    const box = list.getBoundingClientRect();
    const rect = item.getBoundingClientRect();
    if (rect.top < box.top || rect.bottom > box.bottom) {
      item.scrollIntoView({
        block: 'nearest',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    }
  });
}

function renderDetail(row) {
  const card = $('detailCard');
  if (!row) { card.hidden = true; card.innerHTML = ''; detailRow = null; syncRankSelection(null); updateFullviewExchangeSheet(document.getElementById('mapCanvas')?.parentElement, null); return; }
  detailRow = row;
  const agg = state.agg;
  const rank = agg.rows.indexOf(row) + 1;

  card.innerHTML = '';
  card.append(
    el('div', { class: 'detail-head' },
      flagImage(row.name),
      el('div', { class: 'detail-title' },
        el('h3', {}, el('span', { class: 'detail-rank-num' }, `#${rank}`), ` ${row.name}`),
        el('span', { class: 'detail-region' }, (() => { const i = el('span', { class: 'detail-region-icon', 'aria-hidden': 'true' }); i.innerHTML = '<svg class="detail-stat-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a15 15 0 0 1 0 18"/><path d="M12 3a15 15 0 0 0 0 18"/></svg>'; return i; })(), el('span', { class: 'detail-rank-word' }, 'RANK'), ` · ${row.region}`),
      ),
      (() => {
        const btn = el('button', { class: 'detail-close-btn', type: 'button', 'aria-label': t('common.close'), title: t('common.close'), onclick: () => map.reset() });
        btn.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
        return btn;
      })(),
    ),
    el('div', { class: 'detail-stats' },
      stat(t('common.volume24h'), fmtUsd(row.volUsd), '<svg class="detail-stat-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/></svg>'),
      stat(t('map.mappedShare'), `${(row.share * 100).toFixed(2)}%`, '<svg class="detail-stat-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-9-9v9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/></svg>'),
      stat(t('table.exchanges'), fmtNum(row.count), '<svg class="detail-stat-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/><path d="M16 9h2a2 2 0 0 1 2 2v10"/><path d="M2 21h20"/><path d="M8 7h2M8 11h2M8 15h2"/></svg>'),
      stat(t('map.avgPerExchange'), fmtUsd(row.avgUsd), '<svg class="detail-stat-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8"/><path d="M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/></svg>'),
      stat(t('map.medianPerExchange'), fmtUsd(row.medianUsd), '<svg class="detail-stat-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 18V6"/><path d="M9 18V9"/><path d="M14 18V4"/><path d="M19 18v-8"/></svg>'),
      stat(t('home.timeZone'), row.tz != null ? `UTC${row.tz >= 0 ? '+' : '−'}${Math.abs(row.tz)}` : '—', '<svg class="detail-stat-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'),
    ),
    el('h4', {}, t('home.exchangesRegisteredIn').replace('{name}', row.name)),
    exchangeTable(row),
  );
  card.hidden = false;
  updateFullviewExchangeSheet(document.getElementById('mapCanvas')?.parentElement, row, rank, state.btcPrice);
  syncRankSelection(row.name);
}

function stat(label, value, icon) {
  const labelEl = el('span', { class: 'stat-l' });
  if (icon) { const i = el('span', { class: 'detail-stat-icon-wrap', 'aria-hidden': 'true' }); i.innerHTML = icon; labelEl.append(i); }
  labelEl.append(label);
  return el('div', { class: 'stat' },
    labelEl,
    el('span', { class: 'stat-v num' }, value),
  );
}

function exchangeTable(row) {
  const btc = state.btcPrice || 0;
  const table = el('table', { class: 'data-table compact' });
  table.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, t('table.exchange')),
    el('th', { scope: 'col', class: 'r' }, t('common.volume24h')),
    el('th', { scope: 'col', class: 'r' }, t('home.localShare')),
    el('th', { scope: 'col', class: 'r' }, t('home.trust')),
    el('th', { scope: 'col', class: 'r' }, t('pay.founded')),
  )));
  const tb = el('tbody');
  for (const ex of row.exchanges.slice(0, 15)) {
    const v = ex.volBtc * btc;
    const image = /^https?:\/\//i.test(ex.image || '') ? ex.image : '';
    const logoFallback = el(
      'span',
      { class: 'exchange-logo-fallback', 'aria-hidden': 'true' },
      (ex.name || '?').slice(0, 1).toUpperCase(),
    );
    const exchangeLogo = image
      ? el('img', {
        class: 'exchange-logo',
        src: image,
        alt: '',
        width: '28',
        height: '28',
        loading: 'lazy',
        onerror: (event) => {
          event.currentTarget.hidden = true;
          logoFallback.hidden = false;
        },
      })
      : null;
    logoFallback.hidden = Boolean(exchangeLogo);
    const exchangeName = ex.url
      ? el('a', {
        class: 'exchange-name-link',
        href: ex.url,
        target: '_blank',
        rel: 'noreferrer',
        title: t('home.openExchange').replace('{name}', ex.name),
      }, ex.name)
      : el('strong', {}, ex.name);
    tb.append(el('tr', {},
      el('td', {}, el('span', { class: 'exchange-cell' },
        exchangeLogo,
        logoFallback,
        exchangeName,
      )),
      el('td', { class: 'r num' }, fmtUsd(v)),
      el('td', { class: 'r num' }, `${((v / row.volUsd) * 100).toFixed(1)}%`),
      el('td', { class: 'r num' }, ex.trust != null ? String(ex.trust) : '—'),
      el('td', { class: 'r num muted' }, ex.year || '—'),
    ));
  }
  table.append(tb);
  return table;
}

/* ============================================================
   Bagian 2b — Dominasi kapitalisasi pasar (snapshot)
   API pasar tidak menyediakan resource koin teratas berdasarkan
   kapitalisasi, jadi panel ini dirender dari snapshot bertanggal di
   marketcap-snapshot.js dan dilabeli apa adanya; tidak ada fetch yang
   bisa gagal di sini, sehingga panel tidak pernah kosong.
   ============================================================ */

function snapshotDate() {
  return new Intl.DateTimeFormat(localeTag(), {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(MARKETCAP_SNAPSHOT.fetchedAt));
}

function snapshotStamp() {
  return `${t('common.snapshot')} ${snapshotDate()} · ${t('common.source')}: ${MARKETCAP_SNAPSHOT.source}`;
}

/* The command deck leads with the global market, and the market API has
   no market-cap resource — so, exactly like the dominance panel below
   it, the deck renders the dated CoinGecko snapshot and labels it as
   one. Dominance and shares are computed from the snapshot at render
   time, never stored as second copies of its numbers. */
function renderGlobalDeck() {
  const snap = MARKETCAP_SNAPSHOT;
  const total = snap.totalMcapUsd;
  if (!Number.isFinite(total) || total <= 0) return;
  const bySym = (sym) => snap.coins.find((coin) => coin.sym === sym);
  const shareOf = (coins) => coins.reduce((sum, coin) => sum + (coin?.mcap || 0), 0) / total * 100;
  const ranked = [...snap.coins].sort((a, b) => b.mcap - a.mcap);
  const btcDom = dominanceOf(bySym('BTC'), total);
  const ethDom = dominanceOf(bySym('ETH'), total);

  const set = (id, text) => { const node = $(id); if (node) node.textContent = text; };
  /* v12 §6.3: the deck's five hero numerals roll as speed counters;
     the composed dominance sentence and the source stamp stay plain. */
  const setSpeed = (id, text) => { const node = $(id); if (node) setSpeedValue(node, text, { animateMount: true }); };
  setSpeed('heroGlobalMarketCap', fmtUsd(total));
  setSpeed('heroBtcDominance', fmtDom(btcDom));
  setSpeed('heroEthDominance', fmtDom(ethDom));
  setSpeed('commandBtcDominance', fmtDom(btcDom));
  setSpeed('commandEthDominance', fmtDom(ethDom));
  setSpeed('commandTopTenShare', fmtDom(shareOf(ranked.slice(0, 10))));
  setSpeed('commandStableShare', fmtDom(shareOf(['USDT', 'USDC'].map(bySym))));
}

function renderCapSection() {
  const holder = $('capTreemap');
  if (!holder) return;
  const stamp = $('capSnapshotStamp');
  if (stamp) stamp.textContent = snapshotStamp();
  const top10Stamp = $('top10Stamp');
  if (top10Stamp) top10Stamp.textContent = snapshotStamp();
  renderMarketCapTop10($('capTop10'), MARKETCAP_SNAPSHOT);
  renderDivLegend($('capLegend'), '24h');
  renderMarketCapTreemap(holder, MARKETCAP_SNAPSHOT.coins, {
    tooltip: $('capTip'),
    readout: $('capReadout'),
    totalMcapUsd: MARKETCAP_SNAPSHOT.totalMcapUsd,
    limit: 16,
  });
}

/* ============================================================
   Bagian 3 — Memecoin
   ============================================================ */

function renderMemeMarketShare() {
  const market = state.memeMarket;
  const holder = $('memeMarketShare');
  if (!holder || !market) return;
  const total = market.marketCapUsd;
  const ranked = [...state.coins]
    .filter((coin) => Number.isFinite(coin.mcap) && coin.mcap > 0)
    .sort((a, b) => b.mcap - a.mcap)
    .slice(0, 6);
  const covered = ranked.reduce((sum, coin) => sum + coin.mcap, 0);
  const rest = Number.isFinite(total) ? Math.max(total - covered, 0) : 0;
  const segments = [
    ...ranked.map((coin) => ({ label: coin.sym, value: coin.mcap })),
    ...(rest > 0 ? [{ label: t('home.rest'), value: rest }] : []),
  ];
  const denominator = Math.max(Number.isFinite(total) && total > 0 ? total : 0, covered); /* normalize: never >100% */

  $('heroMemeMarketCap').textContent = fmtUsd(total);
  $('heroMemeMarketChange').textContent = Number.isFinite(market.change24h)
    ? `${fmtPct(market.change24h, 1)} · 24h`
    : coverageLabel(market.coverage);
  $('heroMemeMarketChange').classList.toggle('up', Number.isFinite(market.change24h) && market.change24h >= 0);
  $('heroMemeMarketChange').classList.toggle('down', Number.isFinite(market.change24h) && market.change24h < 0);
  $('commandMemeVolume').textContent = fmtUsd(market.volume24hUsd); $('commandMemeVolume').title = market.isCategoryTotal ? 'Full category volume (CoinGecko)' : 'Tracked basket volume';
  $('commandMemeShare').textContent = Number.isFinite(market.shareOfCrypto)
    ? `${market.shareOfCrypto.toFixed(2)}%`
    : t('common.unavailable');
  $('memeMarketCoverage').textContent = market.isCategoryTotal
    ? t('home.categoryTotalNote')
    : `${t('home.partialPrefix')} · ${coverageLabel(market.coverage)}`;
  $('heroMarketSource').textContent = market.isCategoryTotal
    ? t('home.categoryStamp')
    : t('home.coverageFallbackStamp')
      .replace('{coverage}', coverageLabel(market.coverage));

  holder.replaceChildren(
    el('div', { class: 'market-share-bar', role: 'img', 'aria-label': t('home.shareBarAria') },
      ...segments.map((segment, index) => el('span', {
        class: `market-share-segment market-share-${Math.min(index + 1, 7)}`,
        style: `--share:${denominator > 0 ? (segment.value / denominator) * 100 : 0}%`,
        title: `${segment.label}: ${fmtUsd(segment.value)}`,
      })),
    ),
    el('div', { class: 'market-share-legend' },
      ...segments.map((segment, index) => el('span', {},
        el('i', { class: `market-share-key market-share-${Math.min(index + 1, 7)}` }),
        el('strong', {}, segment.label),
        el('small', { class: 'num' }, `${denominator > 0 ? ((segment.value / denominator) * 100).toFixed(1) : '0.0'}%`),
      )),
    ),
  );
}

/* ============================================================
   KPI atas — the deck's global figures come from the dated
   snapshot (renderGlobalDeck, beside the dominance panel); the
   live global fetch still runs, but only as the change-detection
   stamp below, since the deck no longer presents it as a quote.
   ============================================================ */

function overviewStamp() {
  return [
    state.global?.mcapUsd || 0,
    state.coins[0]?.price || 0,
    state.memeMarket?.marketCapUsd || 0,
    state.exchangeStamp || 0,
  ].join(':');
}

/* ============================================================
   Boot
   ============================================================ */

async function boot({ force = false } = {}) {
  status(t('home.loadingMarketData'), 'busy');

  /* Peta bisa digambar segera setelah geometri siap */
  const geoP = fetchWorldTopo()
    .then((topo) => { map.setTopology(topo); })
    .catch((e) => {
      $('mapLoading').innerHTML = `<span class="error">${t('home.mapGeometryError')}: ${escapeHtml(e.message)}</span>`;
      throw e;
    });

  const marketP = (async () => {
    const [btc, exchanges] = await Promise.all([
      fetchBtcPrice({ force }),
      fetchExchanges({ pages: 2, force }),
    ]);
    state.btcPrice = btc;
    state.exchangeStamp = exchanges[0]?.volBtc || 0;
    state.agg = aggregateJurisdictions(exchanges, btc);
  })();

  const coinsP = fetchMemecoins({ limit: 100, force })
    .then((c) => { state.coins = c; })
    .catch((e) => { console.warn('memecoin request failed', e); state.coins = []; });

  const globalP = fetchGlobal({ force })
    .then((g) => { state.global = g; })
    .catch(() => { state.global = null; });
  const memeMarketP = fetchMemeMarket({ force })
    .then((market) => { state.memeMarket = market; })
    .catch(() => { state.memeMarket = null; });

  try {
    await Promise.all([geoP, marketP]);
    renderMapSection();
  } catch (e) {
    console.error(e);
    status(`${t('home.someMarketDataFailed')}: ${e.message}`, 'err');
  }

  await Promise.allSettled([coinsP, globalP, memeMarketP]);
  if (state.coins.length) {
    renderMemeMarketShare();
  }

  state.overviewStamp = overviewStamp();
  status(t('home.marketDataReady'), 'ok', `BTC ${fmtPrice(state.btcPrice)}`);
}

/* ============================================================
   Kontrol
   ============================================================ */

function wireControls() {

  /* Grafik digambar ulang saat wadahnya berubah lebar. ResizeObserver dipakai
     karena perubahan bisa datang dari media query atau layout yang baru
     selesai — bukan hanya dari resize window. */
  observeWidth($('capTreemap'), () => renderCapSection());
}

/**
 * Panggil `fn` saat lebar elemen berubah nyata (>2px).
 * Dipasang lewat ResizeObserver *dan* window.resize: yang pertama menangkap
 * perubahan yang tidak mengubah viewport, yang kedua tetap bekerja di
 * lingkungan yang tidak mengirim callback ResizeObserver. Penjaga lebar
 * membuat pemicu ganda ini tidak menggambar dua kali.
 */
function observeWidth(node, fn) {
  if (!node) return;
  let lastW = node.clientWidth;
  const run = debounce(() => {
    const w = node.clientWidth;
    if (w < 2 || Math.abs(w - lastW) < 2) return;
    lastW = w;
    fn();
  }, 120);

  new ResizeObserver(run).observe(node);
  window.addEventListener('resize', run);
}

/* ============================================================
   Mulai
   ============================================================ */

function init() {
  map = new WorldMap($('mapCanvas'), {
    tooltip: $('mapTip'),
    onSelect: renderDetail,
    /* Play first: drag rotates, pinch/wheel zooms, tap selects a country
       and flies to it in place. The Open chip below is the door to
       /globe/; the top country/largest pills stay off the homepage. */
    showSelectedPill: false,
  });
  wireControls();
  renderGlobalDeck();
  initBtcLiveTicker();
  renderCapSection();
  tickClock();
  setInterval(tickClock, 1000);
  boot().catch((e) => {
    console.error(e);
    status(`${t('home.couldNotLoad')}: ${e.message}`, 'err');
  });

  /* Pembaruan senyap di latar. Jarak tiap sumber dipisah agar batas rate
     CoinGecko gratis tidak tertabrak. Analisa jam tidak lagi tinggal di
     halaman ini, jadi tidak ada refresh kline berkala dari beranda. */
  startAutoRefresh([
    {
      every: 10 * 1000,
      run: async () => {
        const [g, coins, market, btc, exchanges] = await Promise.all([
          fetchGlobal({ force: true }),
          fetchMemecoins({ limit: 100, force: true }),
          fetchMemeMarket({ force: true }),
          fetchBtcPrice({ force: true }),
          fetchExchanges({ pages: 2, force: true }),
        ]);
        const nextStamp = `${g?.mcapUsd || 0}:${coins[0]?.price || 0}:${market?.marketCapUsd || 0}:${exchanges[0]?.volBtc || 0}`;
        if (state.overviewStamp === nextStamp) return;
        state.overviewStamp = nextStamp;
        state.global = g;
        state.coins = coins;
        state.memeMarket = market;
        state.btcPrice = btc;
        state.exchangeStamp = exchanges[0]?.volBtc || 0;
        state.agg = aggregateJurisdictions(exchanges, btc);
        renderMemeMarketShare();
        renderMapSection();
      },
    },
  ]);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

window.addEventListener('localechange', () => {
  renderGlobalDeck();
  renderCapSection();
  if (state.coins.length) {
    renderMemeMarketShare();
  }
  if (state.agg) {
    renderMapSection();
    const fresh = detailRow && state.agg.rows.find((r) => r.name === detailRow.name);
    if (fresh) renderDetail(fresh);
  }
});
