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
import { fmtUsd, fmtClock, el, debounce } from './utils.js';
import { t } from './i18n.js';

const $ = (id) => document.getElementById(id);

const state = {
  coins: [],
  changeField: '24h',
  memeView: 'map',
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

  if (state.memeView === 'map') {
    $('treemap').hidden = false;
    $('memeTable').hidden = true;
    renderTreemap($('treemap'), coins, {
      tooltip: $('memeTip'),
      changeField: state.changeField,
      limit: 40,
      onSelect: (coin) => { location.href = tokenDetailHref(coin); },
    });
  } else {
    $('treemap').hidden = true;
    $('memeTable').hidden = false;
    renderCoinTable($('memeTable'), coins, 60, {
      onSelect: (coin) => { location.href = tokenDetailHref(coin); },
      hrefFor: tokenDetailHref,
    });
  }

  renderMemeInsights(coins);
}

/* Kartu insight di bawah heatmap — dipindah dari app.js apa adanya. */
function renderMemeInsights(coins) {
  const g = $('memeInsights');
  if (!g) return;
  g.innerHTML = '';
  const field = CHANGE_FIELDS[state.changeField];
  const fieldLabel = t(field.labelKey, field.label);
  const top = coins.slice(0, 40);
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
        tooltip: $('memeTip'), changeField: state.changeField, limit: 40,
        onSelect: (coin) => { location.href = tokenDetailHref(coin); },
      });
    }
  });
}

async function boot() {
  status(t('home.loadingMarketData'), 'busy');
  try {
    state.coins = await fetchMemecoins({ limit: 100 });
  } catch (e) {
    console.warn('memecoin request failed', e);
    state.coins = [];
  }
  if (state.coins.length) {
    renderHeatmap();
    status(t('home.marketDataReady'), 'ok');
  } else {
    $('treemap').innerHTML = `<p class="error">${t('home.memecoinUnavailable')}</p>`;
    status(t('home.marketDataReady'), 'ok');
  }
  const updated = $('updatedAt');
  if (updated) updated.textContent = fmtClock(Date.now());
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
