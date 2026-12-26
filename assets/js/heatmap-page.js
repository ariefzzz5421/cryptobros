/* ============================================================
   heatmap-page.js — halaman /heatmap/
   Visualisasi heatmap memecoin (ubin treemap + legenda + tabel +
   kartu insight) dipindah dari section #meme beranda ke rute
   sendiri, dirender dari modul treemap.js yang sama. Beranda kini
   hanya menyimpan baris statistik + komposisi pasar dan sebuah
   tautan pintu ke sini.
   ============================================================ */

import { fetchMemecoins } from './datasource.js';
import { renderTreemap, renderDivLegend, renderCoinTable, CHANGE_FIELDS } from './treemap.js';
import { tokenDetailHref } from './token-registry.js';
import { fmtUsd, fmtPct, el, debounce } from './utils.js';
import { t } from './i18n.js';

const $ = (id) => document.getElementById(id);

const state = {
  coins: [],
  changeField: '24h',
  memeView: 'map',
  metric: 'vol',
  count: 40,
  refreshing: false,
};

/* Pages no longer render a status bar (the readiness line lives in the
   backend now); the machinery stays, it just no-ops without one. */
function status(text, kind = 'busy', source = '') {
  const textEl = $('statusText');
  if (!textEl) return;
  textEl.textContent = text;
  const sourceEl = $('statusSource');
  if (sourceEl) sourceEl.textContent = source;
  const dotEl = $('statusDot');
  if (dotEl) dotEl.className = `dot ${kind}`;
}

function renderHeatmap() {
  const coins = state.coins;
  if (!coins.length) return;

  renderDivLegend($('memeLegend'), state.changeField);
  renderHeatKpis(coins);
  const sub = $('heatSub');
  if (sub) sub.textContent = state.metric === 'mcap'
    ? t('heat.subMcap', 'Area = market cap. Color = price change.')
    : t('heat.subVol', 'Area = 24h volume. Color = price change.');

  if (state.memeView === 'map') {
    $('treemap').hidden = false;
    $('memeTable').hidden = true;
    renderTreemap($('treemap'), coins, {
      tooltip: $('memeTip'),
      changeField: state.changeField,
      limit: state.count,
      metric: state.metric,
      onSelect: (coin) => { location.href = tokenDetailHref(coin); },
    });
  } else {
    $('treemap').hidden = true;
    $('memeTable').hidden = false;
    renderCoinTable($('memeTable'), coins, state.count, {
      onSelect: (coin) => { location.href = tokenDetailHref(coin); },
      hrefFor: tokenDetailHref,
    });
  }

  renderMemeInsights(coins);
}


/* KPI strip above the legend: breadth + extremes for the visible
   basket, all from the same fetched rows (no extra requests). */
function renderHeatKpis(coins) {
  const g = $('memeKpis');
  if (!g) return;
  const field = CHANGE_FIELDS[state.changeField];
  const top = coins.slice(0, state.count);
  const withCh = top.filter((c) => Number.isFinite(c[field.key]));
  const gainers = withCh.filter((c) => c[field.key] > 0);
  const losers = withCh.filter((c) => c[field.key] < 0);
  const sorted = [...withCh].sort((a, b) => b[field.key] - a[field.key]);
  const best = sorted[0];
  const worst = sorted[sorted.length - 1];
  const totalVol = top.reduce((sum, c) => sum + (c.vol || 0), 0);
  const upPct = withCh.length ? (gainers.length / withCh.length) * 100 : 0;
  g.innerHTML = '';
  const card = (label, value, sub, coin) => {
    const node = el(coin ? 'button' : 'div', { class: 'heat-kpi', type: coin ? 'button' : null },
      el('span', { class: 'heat-kpi-label' }, label),
      el('strong', { class: 'heat-kpi-value num' }, value),
      el('span', { class: 'heat-kpi-sub num' }, sub));
    if (coin) node.addEventListener('click', () => { location.href = tokenDetailHref(coin); });
    return node;
  };
  g.append(
    card(t('heat.totalVol', 'Total 24h volume'), fmtUsd(totalVol), `Top ${top.length}`),
    card(t('heat.breadth', 'Breadth'), `${gainers.length}↑ · ${losers.length}↓`,
      `${upPct.toFixed(0)}% ${t('heat.up', 'up')} · ${t(field.labelKey, field.label)}`),
    card(t('heat.topGainer', 'Top gainer'), best ? best.sym : '—',
      best ? fmtPct(best[field.key], 1) : '—', best),
    card(t('heat.topLoser', 'Top loser'), worst ? worst.sym : '—',
      worst ? fmtPct(worst[field.key], 1) : '—', worst),
  );
  const bar = el('div', { class: 'heat-breadth-bar', 'aria-hidden': 'true' },
    el('span', { style: { width: `${upPct}%` } }));
  g.append(bar);
}

/* Kartu insight di bawah heatmap — dipindah dari app.js apa adanya. */
function renderMemeInsights(coins) {
  const g = $('memeInsights');
  if (!g) return;
  g.innerHTML = '';
  const field = CHANGE_FIELDS[state.changeField];
  const fieldLabel = t(field.labelKey, field.label);
  const top = coins.slice(0, state.count);
  const totalVol = top.reduce((s, c) => s + c.vol, 0);
  const totalMcap = top.reduce((s, c) => s + (c.mcap || 0), 0);
  const leader = top[0];
  const withCh = top.filter((c) => Number.isFinite(c[field.key]));
  const gainers = withCh.filter((c) => c[field.key] > 0).length;
  const turnover = totalMcap > 0 ? totalVol / totalMcap : 0;
  const top3Share = totalVol > 0 ? top.slice(0, 3).reduce((s, c) => s + c.vol, 0) / totalVol : 0;

  const cards = [
    { tag: t('home.memeVolTag'), big: fmtUsd(totalVol), sub: t('home.topCoins').replace('{count}', String(top.length)),
      body: t('home.memeVolBody')
        .replace('{pct}', (turnover * 100).toFixed(1))
        .replace('{total}', fmtUsd(totalMcap)) },
    { tag: t('home.largestVolTag'), big: leader.sym, sub: fmtUsd(leader.vol),
      body: t('home.largestVolBody')
        .replace('{name}', leader.name)
        .replace('{pct}', ((leader.vol / totalVol) * 100).toFixed(1))
        .replace('{top3}', (top3Share * 100).toFixed(0)) },
    { tag: t('home.coinsUpTag'), big: `${gainers}/${withCh.length}`, sub: t('home.overField').replace('{field}', fieldLabel),
      body: t('home.coinsUpBody')
        .replaceAll('{gainers}', String(gainers))
        .replace('{total}', String(withCh.length))
        .replace('{field}', fieldLabel) },
  ];

  for (const c of cards) {
    g.append(el('article', { class: 'insight' },
      el('span', { class: 'insight-tag' }, c.tag),
      el('p', { class: 'insight-big' }, c.big),
      el('p', { class: 'insight-sub' }, c.sub),
      el('p', { class: 'insight-body' }, c.body),
    ));
  }
}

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

function wireControls() {
  /* v8 §7.1: the change period is a compact dropdown box, not a pill
     row — the select carries the same three windows the seg buttons
     did, and changing it re-renders with the new field. */
  const changeSelect = $('changeSelect');
  if (changeSelect) {
    changeSelect.value = state.changeField;
    changeSelect.addEventListener('change', () => {
      state.changeField = changeSelect.value;
      renderHeatmap();
    });
  }

  document.querySelectorAll('[data-metric]').forEach((b) => {
    b.addEventListener('click', () => {
      state.metric = b.dataset.metric;
      document.querySelectorAll('[data-metric]').forEach((x) => x.classList.toggle('is-on', x === b));
      renderHeatmap();
    });
  });

  const countSelect = $('countSelect');
  if (countSelect) {
    countSelect.value = String(state.count);
    countSelect.addEventListener('change', () => {
      state.count = Number(countSelect.value) || 40;
      renderHeatmap();
    });
  }

  $('heatRefresh')?.addEventListener('click', () => refreshHeatmap());

  document.querySelectorAll('[data-view]').forEach((b) => {
    b.addEventListener('click', () => {
      state.memeView = b.dataset.view;
      document.querySelectorAll('[data-view]').forEach((x) => x.classList.toggle('is-on', x === b));
      renderHeatmap();
    });
  });

  observeWidth($('treemap'), () => {
    if (state.coins.length && state.memeView === 'map') {
      renderTreemap($('treemap'), state.coins, {
        tooltip: $('memeTip'), changeField: state.changeField, limit: state.count, metric: state.metric,
        onSelect: (coin) => { location.href = tokenDetailHref(coin); },
      });
    }
  });
}

function stampUpdated() {
  const node = $('heatUpdated');
  if (node) node.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

async function refreshHeatmap() {
  if (state.refreshing) return;
  state.refreshing = true;
  $('heatRefresh')?.classList.add('is-spinning');
  try {
    const coins = await fetchMemecoins({ limit: 100, force: true });
    if (coins.length) { state.coins = coins; renderHeatmap(); stampUpdated(); }
  } catch (e) {
    console.warn('memecoin refresh failed, keeping last good data', e);
  } finally {
    state.refreshing = false;
    $('heatRefresh')?.classList.remove('is-spinning');
  }
}

async function boot() {
  status(t('home.loadingMarketData'), 'busy');
  try {
    state.coins = await fetchMemecoins({ limit: 100 });
  } catch (e) {
    console.warn('memecoin request failed', e);
    state.coins = [];
  }
  if (state.coins.length) stampUpdated();
  setInterval(() => { if (!document.hidden) refreshHeatmap(); }, 60000);
  if (state.coins.length) {
    renderHeatmap();
    status(t('home.marketDataReady'), 'ok');
  } else {
    $('treemap').innerHTML = `<p class="error">${t('home.memecoinUnavailable')}</p>`;
    status(t('home.marketDataReady'), 'ok');
  }
}

function init() {
  wireControls();
  boot().catch((e) => {
    console.error(e);
    status(t('home.marketDataReady'), 'ok');
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

window.addEventListener('localechange', () => {
  if (state.coins.length) renderHeatmap();
});
