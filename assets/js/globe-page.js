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
import { GlobeMap, attachFullscreenToggle } from './globe-map.js';
import { renderSeqLegend } from './hours.js';
import { fmtUsd, fmtUsdShort, fmtNum, fmtClock, el, seqColor } from './utils.js';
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
  $('updatedAt').textContent = fmtClock(state.fetchedAt || Date.now());
}

function renderMapData(exchanges, btc) {
  btcPrice = btc;
  aggregate = aggregateJurisdictions(exchanges, btc);
  map.setData(aggregate);
  renderSeqLegend($('mapLegend'), {
    min: 0,
    max: aggregate.rows[0]?.volUsd || 0,
    label: t('map.reportedVolume'),
    fmt: fmtUsdShort,
  });
  renderRankings();
  renderTable();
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
    renderRankings();
    return;
  }
  const rank = aggregate.rows.indexOf(row) + 1;
  card.replaceChildren(
    el('div', { class: 'detail-head' },
      flagImage(row.name),
      el('h3', {}, row.name),
      el('span', { class: 'pill' }, t('map.rankPill').replace('{rank}', String(rank))),
      el('span', { class: 'pill ghost' }, row.region),
      el('button', {
        class: 'btn sm ghost', type: 'button', onclick: () => {
          map.selectedName = null;
          map.render();
          renderDetail(null);
        },
      }, t('common.close')),
    ),
    el('div', { class: 'detail-stats' },
      stat(t('common.volume24h'), fmtUsd(row.volUsd)),
      stat(t('map.mappedShare'), `${(row.share * 100).toFixed(2)}%`),
      stat(t('table.exchanges'), fmtNum(row.count)),
      stat(t('map.avgPerExchange'), fmtUsd(row.avgUsd)),
    ),
    exchangeTable(row),
  );
  card.hidden = false;
  renderRankings();
  syncRankingSelection();
}

function stat(label, value) {
  return el('div', { class: 'stat' },
    el('span', { class: 'stat-l' }, label),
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
  $('topLocation').textContent = top?.name || '—';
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
  $('btnZoomIn').addEventListener('click', () => map.zoom(1.18));
  $('btnZoomOut').addEventListener('click', () => map.zoom(1 / 1.18));
  $('btnMapReset').addEventListener('click', () => map.reset());
  $('chkLabels').addEventListener('change', (event) => {
    map.showLabels = event.target.checked;
    map.render();
  });
  $('chkSpin').addEventListener('change', (event) => map.setAutoRotate(event.target.checked));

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
  renderSourceState();
  const selected = aggregate.rows.find((row) => row.name === map?.selectedName);
  if (selected) renderDetail(selected);
});
