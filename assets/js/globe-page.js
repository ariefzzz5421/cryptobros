/* globe-page.js — the dedicated /globe/ playground.
   Same data flow as maps-page.js by design: the same exchange and BTC
   price fetches, the same jurisdiction aggregation, the same GlobeMap
   renderer. The difference is presentation only — on this page the globe
   is the whole experience, staged at hero size. */

import {
  fetchExchanges,
  fetchBtcPrice,
  fetchWorldTopo,
  getExchangeSourceState,
} from './datasource.js';
import { aggregateJurisdictions } from './analytics.js';
import { GlobeMap, attachFullscreenToggle, renderGlobeVolume, updateFullviewExchangeSheet } from './globe-map.js';
import { fmtUsd, fmtNum, el, seqColor } from './utils.js';
import { startAutoRefresh } from './autorefresh.js';
import { t } from './i18n.js';
import { flagImage } from './country-flags.js';

const $ = (id) => document.getElementById(id);
let map;
let aggregate;
let btcPrice = 0;

/* Pages no longer render a status bar (the readiness line lives in the
   backend now); the machinery stays, it just no-ops without one. */
function setStatus(text, kind = 'busy') {
  const textEl = $('statusText');
  const dotEl = $('statusDot');
  if (!textEl || !dotEl) return;
  textEl.textContent = text;
  dotEl.className = `dot ${kind}`;
}

function renderSourceState() {
  const state = getExchangeSourceState();
  const source = state.source || t('map.exchangeSource');
  const text = state.preserved
    ? `${t('map.globeReady')} · ${t('map.retainedCoverage').replace('{count}', String(state.coverage.countries))}`
    : `${t('map.globeReady')} · ${source}`;
  setStatus(text, 'ok');
}

function renderMapData(exchanges, btc) {
  btcPrice = btc;
  aggregate = aggregateJurisdictions(exchanges, btc);
  map.setData(aggregate);
  renderGlobeVolume($('mapLegend'), { total: aggregate.knownTotal, label: t('map.reportedVolume') });
  renderRankings();
  renderTable();
  renderTopExchanges(exchanges);
  renderSourceState();
}

/* Keep the ranking in step with the globe selection: if the selected
   row sits outside the list's visible box, scroll the list itself just
   enough to reveal it (the page is not scrolled). */
function syncRankingSelection() {
  const list = $('rankList');
  const item = list?.querySelector('.rank-item.is-selected');
  if (!list || !item) return;
  const box = list.getBoundingClientRect();
  const rect = item.getBoundingClientRect();
  if (rect.top < box.top || rect.bottom > box.bottom) {
    item.scrollIntoView({
      block: 'nearest',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  }
}

function renderDetail(row) {
  const card = $('detailCard');
  if (!row) {
    card.hidden = true;
    card.replaceChildren();
    updateFullviewExchangeSheet(document.getElementById('mapCanvas')?.parentElement, null);
    renderRankings();
    return;
  }
  const rank = aggregate.rows.indexOf(row) + 1;
  card.replaceChildren(
    el('div', { class: 'detail-head' },
      flagImage(row.name),
      el('div', { class: 'detail-title' },
        el('h3', {}, el('span', { class: 'detail-rank-num' }, `#${rank}`), ` ${row.name}`),
        el('span', { class: 'detail-region' }, (() => { const i = el('span', { class: 'detail-region-icon', 'aria-hidden': 'true' }); i.innerHTML = '<svg class="detail-stat-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a15 15 0 0 1 0 18"/><path d="M12 3a15 15 0 0 0 0 18"/></svg>'; return i; })(), el('span', { class: 'detail-rank-word' }, 'RANK'), ` · ${row.region}`),
      ),
      (() => {
        const btn = el('button', {
          class: 'detail-close-btn', type: 'button', 'aria-label': t('common.close'), title: t('common.close'), onclick: () => {
            map.selectedName = null;
            map.render();
            renderDetail(null);
          },
        });
        btn.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
        return btn;
      })(),
    ),
    el('div', { class: 'detail-stats' },
      stat(t('common.volume24h'), fmtUsd(row.volUsd), '<svg class="detail-stat-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/></svg>'),
      stat(t('map.mappedShare'), `${(row.share * 100).toFixed(2)}%`, '<svg class="detail-stat-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-9-9v9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/></svg>'),
      stat(t('table.exchanges'), fmtNum(row.count), '<svg class="detail-stat-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/><path d="M16 9h2a2 2 0 0 1 2 2v10"/><path d="M2 21h20"/><path d="M8 7h2M8 11h2M8 15h2"/></svg>'),
      stat(t('map.avgPerExchange'), fmtUsd(row.avgUsd), '<svg class="detail-stat-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8"/><path d="M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/></svg>'),
    ),
    exchangeTable(row),
  );
  card.hidden = false;
  updateFullviewExchangeSheet(document.getElementById('mapCanvas')?.parentElement, row, rank, btcPrice);
  renderRankings();
  syncRankingSelection();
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
  const table = el('table', { class: 'data-table compact' });
  table.append(el('thead', {}, el('tr', {},
    el('th', {}, t('table.exchange')),
    el('th', { class: 'r' }, t('common.volume24h')),
    el('th', { class: 'r' }, t('table.trustScore')),
  )));
  const body = el('tbody');
  for (const exchange of row.exchanges.slice(0, 10)) {
    const image = /^https?:\/\//i.test(exchange.image || '') ? exchange.image : '';
    const fallback = el(
      'span',
      { class: 'exchange-logo-fallback', 'aria-hidden': 'true' },
      (exchange.name || '?').slice(0, 1).toUpperCase(),
    );
    const logo = image
      ? el('img', {
        class: 'exchange-logo',
        src: image,
        alt: '',
        width: '28',
        height: '28',
        loading: 'lazy',
        onerror: (event) => {
          event.currentTarget.hidden = true;
          fallback.hidden = false;
        },
      })
      : null;
    fallback.hidden = Boolean(logo);
    const name = exchange.url
      ? el('a', {
        class: 'exchange-name-link',
        href: exchange.url,
        target: '_blank',
        rel: 'noreferrer',
      }, exchange.name)
      : el('strong', {}, exchange.name);
    body.append(el('tr', {},
      el('td', {}, el('span', { class: 'exchange-cell' }, logo, fallback, name)),
      el('td', { class: 'r num' }, fmtUsd(exchange.volBtc * btcPrice)),
      el('td', { class: 'r num' }, exchange.trust ?? '—'),
    ));
  }
  table.append(body);
  return el('div', { class: 'table-scroll' }, table);
}

function renderRankings() {
  if (!aggregate) return;
  const top = aggregate.rows.find((row) => row.lat != null && row.lon != null) || aggregate.rows[0];
  const topLocation = $('topLocation');
  topLocation.replaceChildren();
  if (top) { const flag = flagImage(top.name); if (flag) topLocation.append(flag); topLocation.append(top.name); }
  else topLocation.textContent = '—';
  $('topVolume').textContent = top ? fmtUsd(top.volUsd) : '—';
  $('topShare').textContent = top ? t('map.ofMappedVolume').replace('{share}', `${(top.share * 100).toFixed(1)}%`) : '—';
  $('mapCoverage').textContent = t('map.coverageLine')
    .replace('{exchanges}', fmtNum(aggregate.exchangeCount))
    .replace('{jurisdictions}', String(aggregate.rows.length));

  const list = $('rankList');
  list.replaceChildren();
  aggregate.rows.slice(0, 15).forEach((row, index) => {
    const item = el('li', {
      class: `rank-item${map?.selectedName === row.name ? ' is-selected' : ''}`,
      tabindex: '0', role: 'button', 'aria-label': t('map.focusOnGlobe').replace('{name}', row.name),
    },
      el('span', { class: 'rank-n' }, String(index + 1)),
      flagImage(row.name) || el('span', { class: 'rank-dot', style: { background: index === 0 ? 'var(--warn)' : seqColor(0.55) } }),
      el('span', { class: 'rank-name' }, row.name),
      el('span', { class: 'rank-val num' }, fmtUsd(row.volUsd, 1)),
      el('span', { class: 'rank-share num' }, `${(row.share * 100).toFixed(1)}%`),
    );
    const focus = () => map.focus(row.name);
    item.addEventListener('click', focus);
    item.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        focus();
      }
    });
    list.append(item);
  });
}

function renderTable() {
  const table = el('table', { class: 'data-table' });
  table.append(el('thead', {}, el('tr', {},
    el('th', {}, '#'),
    el('th', {}, t('table.jurisdiction')),
    el('th', {}, t('table.region')),
    el('th', { class: 'r' }, t('common.volume24h')),
    el('th', { class: 'r' }, t('table.share')),
    el('th', { class: 'r' }, t('table.exchanges')),
  )));
  const body = el('tbody');
  aggregate.rows.forEach((row, index) => {
    const tr = el('tr', { class: 'clickable', tabindex: '0' },
      el('td', { class: 'muted' }, String(index + 1)),
      el('td', {}, el('span', { class: 'country-cell' }, flagImage(row.name), el('strong', {}, row.name))),
      el('td', { class: 'muted' }, row.region),
      el('td', { class: 'r num' }, fmtUsd(row.volUsd)),
      el('td', { class: 'r num' }, `${(row.share * 100).toFixed(2)}%`),
      el('td', { class: 'r num' }, fmtNum(row.count)),
    );
    const focus = () => map.focus(row.name);
    tr.addEventListener('click', focus);
    tr.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        focus();
      }
    });
    body.append(tr);
  });
  table.append(body);
  $('jurTable').replaceChildren(table);
}

async function load({ force = false } = {}) {
  setStatus(t('map.statusLoading'), 'busy');
  $('mapLoading').hidden = false;

  const topology = await fetchWorldTopo();
  map.setTopology(topology);
  $('mapLoading').hidden = true;
  map.render();

  let btc;
  let exchanges;
  try {
    [btc, exchanges] = await Promise.all([
      fetchBtcPrice({ force }),
      fetchExchanges({ pages: 2, force }),
    ]);
  } catch (err) {
    console.error(err);
    setStatus(`${t('map.volumeUnavailable')} (${err.message})`, 'err');
    return;
  }
  renderMapData(exchanges, btc);
}

function init() {
  map = new GlobeMap($('mapCanvas'), {
    tooltip: $('mapTip'),
    viewLabel: $('globeViewLabel'),
    onSelect: renderDetail,
  });
  attachFullscreenToggle(document.querySelector('.globe-holder'), document.querySelector('.map-route-panel'));

  load().catch((error) => {
    console.error(error);
    $('mapLoading').innerHTML = `<span class="error">${t('map.globeLoadError')}: ${error.message}</span>`;
    setStatus(t('map.someDataFailed'), 'err');
  });

  /* The browser checks the same-origin backend every ten seconds. The globe
     geometry remains local; only market data is refreshed. */
  startAutoRefresh([
    {
      every: 10 * 1000,
      run: async () => {
        const [btc, exchanges] = await Promise.all([
          fetchBtcPrice({ force: true }),
          fetchExchanges({ pages: 2, force: true }),
        ]);
        renderMapData(exchanges, btc);
      },
    },
  ]);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

window.addEventListener('localechange', () => {
  if (!aggregate) return;
  renderRankings();
  renderTable();
  renderTopExchanges(exchanges);
  renderSourceState();
  const selected = aggregate.rows.find((row) => row.name === map?.selectedName);
  if (selected) renderDetail(selected);
});

/* Top 20 exchanges by volume with a real timeframe dropdown: 24H from
   the same live CoinGecko set that feeds the globe; 7D/30D from
   CoinPaprika's adjusted_volume_7d/30d (real reported windows, matched
   back to the live set by name for logo/country/flag). */
let lastExchanges = [];
let topExTimeframe = '24h';
let paprikaCache = null;
const normName = (name) => String(name || '').toLowerCase().replace(/[^a-z0-9]/g, '');

async function fetchPaprikaVolumes() {
  if (paprikaCache) return paprikaCache;
  const res = await fetch('https://api.coinpaprika.com/v1/exchanges');
  if (!res.ok) throw new Error(`CoinPaprika ${res.status}`);
  paprikaCache = await res.json();
  return paprikaCache;
}

function renderTopExRows(rows, totalUsd) {
  const list = $('topExList');
  const maxUsd = rows[0]?.volUsd || 1;
  const totalValue = $('topExTotalValue');
  if (totalValue) totalValue.textContent = fmtUsd(totalUsd, 2);
  const totalLabel = $('topExTotalLabel');
  if (totalLabel) totalLabel.textContent = `Total volume · ${topExTimeframe.toUpperCase()}`;
  const title = $('topExchangesTitle');
  if (title) title.textContent = `Top 20 exchanges by global ${topExTimeframe.toUpperCase()} volume`;
  list.replaceChildren(...rows.map((ex, i) => {
    const image = /^https?:\/\//i.test(ex.image || '') ? ex.image : '';
    const fallback = el('span', { class: 'exchange-logo-fallback top-ex-logo', 'aria-hidden': 'true' }, (ex.name || '?').slice(0, 1).toUpperCase());
    const logo = image ? el('img', { class: 'exchange-logo top-ex-logo', src: image, alt: '', width: '34', height: '34', loading: 'lazy',
      onerror: (e) => { e.currentTarget.hidden = true; fallback.hidden = false; } }) : null;
    fallback.hidden = Boolean(logo);
    const name = ex.url
      ? el('a', { class: 'exchange-name-link top-ex-name', href: ex.url, target: '_blank', rel: 'noreferrer' }, ex.name)
      : el('strong', { class: 'top-ex-name' }, ex.name);
    const bar = el('span', { class: 'top-ex-bar', 'aria-hidden': 'true' });
    bar.append(el('span', { style: { width: `${Math.max(1.5, (ex.volUsd / maxUsd) * 100)}%` } }));
    const sub = el('span', { class: 'top-ex-sub num' });
    if (ex.country) { const flag = flagImage(ex.country); if (flag) sub.append(flag); sub.append(`${ex.country} · `); }
    sub.append(`${totalUsd ? ((ex.volUsd / totalUsd) * 100).toFixed(2) : '—'}% share`);
    return el('li', { class: `top-ex-row${i < 3 ? ' is-podium' : ''}` },
      el('span', { class: 'top-ex-rank num' }, String(i + 1)),
      logo, fallback,
      el('span', { class: 'top-ex-main' }, name, sub, bar),
      el('span', { class: 'top-ex-vol num' }, fmtUsd(ex.volUsd, 2)),
    );
  }));
}

async function renderTopExchanges(exchanges) {
  const list = $('topExList');
  if (!list) return;
  if (exchanges?.length) lastExchanges = exchanges;
  const select = $('topExTimeframe');
  if (select && !select.dataset.bound) {
    select.dataset.bound = 'true';
    select.addEventListener('change', () => {
      topExTimeframe = select.value;
      renderTopExchanges(lastExchanges);
    });
  }
  if (topExTimeframe === '24h') {
    const ranked = [...lastExchanges]
      .filter((ex) => Number.isFinite(ex.volBtc) && ex.volBtc > 0)
      .sort((a, b) => b.volBtc - a.volBtc);
    const totalUsd = ranked.reduce((sum, ex) => sum + ex.volBtc, 0) * btcPrice;
    renderTopExRows(ranked.slice(0, 20).map((ex) => ({ ...ex, volUsd: ex.volBtc * btcPrice })), totalUsd);
    return;
  }
  const key = topExTimeframe === '7d' ? 'adjusted_volume_7d' : 'adjusted_volume_30d';
  try {
    const paprika = await fetchPaprikaVolumes();
    if (topExTimeframe === '24h') return;
    const byName = new Map(lastExchanges.map((ex) => [normName(ex.name), ex]));
    const ranked = paprika
      .map((ex) => ({ name: ex.name, volUsd: Number(ex.quotes?.USD?.[key]) || 0 }))
      .filter((ex) => ex.volUsd > 0)
      .sort((a, b) => b.volUsd - a.volUsd);
    const totalUsd = ranked.reduce((sum, ex) => sum + ex.volUsd, 0);
    renderTopExRows(ranked.slice(0, 20).map((ex) => {
      const match = byName.get(normName(ex.name)) || {};
      return { ...ex, image: match.image, url: match.url, country: match.country };
    }), totalUsd);
  } catch {
    const totalValue = $('topExTotalValue');
    if (totalValue) totalValue.textContent = '—';
  }
}
