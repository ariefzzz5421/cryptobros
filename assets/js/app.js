/* ============================================================
   app.js — orkestrasi halaman
   ============================================================ */

import { MEME_BASKET, MAJOR_BASKET, TIMEFRAMES } from './config.js';
import {
  fetchExchanges, fetchBtcPrice, fetchMemecoins, fetchGlobal, fetchMemeMarket,
  fetchCandleSet, fetchWorldTopo,
} from './datasource.js';
import { aggregateJurisdictions, mergeHourly, analyzeHours } from './analytics.js';
import { WorldMap, escapeHtml } from './worldmap.js';
import { renderHourProfile, renderHourMatrix, renderSeqLegend } from './hours.js';
import { renderTreemap, renderDivLegend, renderCoinTable, CHANGE_FIELDS } from './treemap.js';
import { MARKETCAP_SNAPSHOT } from './marketcap-snapshot.js';
import { renderMarketCapTreemap, renderMarketCapTop10, dominanceOf, fmtDom } from './marketcap-treemap.js';
import { tokenDetailHref } from './token-registry.js';
import {
  fmtUsd, fmtUsdShort, fmtPct, fmtNum, fmtPrice, fmtClock,
  pad2, hourRange, DOW_ID, el, debounce, seqColor, perceptual,
} from './utils.js';
import { startAutoRefresh } from './autorefresh.js';
import { flagImage } from './country-flags.js';
import { localeTag, t } from './i18n.js';

const $ = (id) => document.getElementById(id);
const coverageLabel = (value) => {
  const text = String(value || '');
  const top = /^tracked top (\d+) basket$/i.exec(text);
  if (top) return t('home.coverageTopBasket').replace('{count}', top[1]);
  if (/^tracked basket$/i.test(text)) return t('home.coverageTrackedBasket');
  return text;
};

let detailRow = null;

const state = {
  agg: null,
  coins: [],
  global: null,
  memeMarket: null,
  overviewStamp: '',
  exchangeStamp: 0,
  basket: 'meme',
  timeframe: '30d',
  changeField: '24h',
  memeView: 'map',
  hourly: null,
  analysis: null,
  candleProvider: null,
  candleFailed: [],
  loadingHours: false,
  hoursActivated: false,
};

let map = null;

/* ============================================================
   Status & toast
   ============================================================ */

function status(text, kind = 'busy', source = '') {
  $('statusText').textContent = text;
  $('statusSource').textContent = source;
  const dot = $('statusDot');
  dot.className = `dot ${kind}`;
}

let toastTimer;
function toast(msg, kind = 'info') {
  const t = $('toast');
  t.textContent = msg;
  t.className = `toast ${kind}`;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 6000);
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

  renderSeqLegend($('mapLegend'), {
    min: 0,
    max: agg.rows[0]?.volUsd || 0,
    label: t('common.volume24h'),
    fmt: fmtUsdShort,
  });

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
        el('span', {}, g.region),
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
  if (!row) { card.hidden = true; card.innerHTML = ''; detailRow = null; syncRankSelection(null); return; }
  detailRow = row;
  const agg = state.agg;
  const rank = agg.rows.indexOf(row) + 1;

  card.innerHTML = '';
  card.append(
    el('div', { class: 'detail-head' },
      flagImage(row.name),
      el('h3', {}, row.name),
      el('span', { class: 'pill' }, t('map.rankPill').replace('{rank}', String(rank))),
      el('span', { class: 'pill ghost' }, row.region),
      el('button', { class: 'btn sm ghost', type: 'button', onclick: () => map.reset() }, t('common.close')),
    ),
    el('div', { class: 'detail-stats' },
      stat(t('common.volume24h'), fmtUsd(row.volUsd)),
      stat(t('map.mappedShare'), `${(row.share * 100).toFixed(2)}%`),
      stat(t('table.exchanges'), fmtNum(row.count)),
      stat(t('map.avgPerExchange'), fmtUsd(row.avgUsd)),
      stat(t('map.medianPerExchange'), fmtUsd(row.medianUsd)),
      stat(t('home.timeZone'), row.tz != null ? `UTC${row.tz >= 0 ? '+' : '−'}${Math.abs(row.tz)}` : '—'),
    ),
    el('h4', {}, t('home.exchangesRegisteredIn').replace('{name}', row.name)),
    exchangeTable(row),
  );
  card.hidden = false;
  syncRankSelection(row.name);
}

function stat(label, value) {
  return el('div', { class: 'stat' },
    el('span', { class: 'stat-l' }, label),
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
   Bagian 2 — Jam aktif
   ============================================================ */

function buildTimeframeButtons() {
  const g = $('tfGroup');
  g.innerHTML = '';
  for (const tf of TIMEFRAMES) {
    const b = el('button', {
      class: `seg-btn${tf.key === state.timeframe ? ' is-on' : ''}`,
      type: 'button', 'data-tf': tf.key,
    }, tf.label);
    b.addEventListener('click', () => {
      if (state.timeframe === tf.key) return;
      state.timeframe = tf.key;
      g.querySelectorAll('.seg-btn').forEach((x) => x.classList.toggle('is-on', x.dataset.tf === tf.key));
      loadHours();
    });
    g.append(b);
  }
}

async function loadHours({ force = false } = {}) {
  if (state.loadingHours) return;
  state.hoursActivated = true;
  state.loadingHours = true;

  const basket = state.basket === 'meme' ? MEME_BASKET : MAJOR_BASKET;
  const tf = TIMEFRAMES.find((t) => t.key === state.timeframe) || TIMEFRAMES[2];

  $('hourProfile').innerHTML = `<div class="chart-loading"><span class="spinner"></span> ${t('home.loadingCandles')}</div>`;
  status(t('home.loadingTfCandles').replace('{tf}', tf.label.toLowerCase()), 'busy');

  try {
    const { provider, series, failed, cached } = await fetchCandleSet(basket, tf.hours, {
      force,
      onProgress: (done, total, label) => status(t('home.candlesProgress')
        .replace('{label}', label)
        .replace('{done}', String(done))
        .replace('{total}', String(total)), 'busy'),
    });

    state.candleProvider = provider;
    state.candleFailed = failed;
    state.hourly = mergeHourly(series);
    state.analysis = analyzeHours(state.hourly, tf.hours);

    renderHourSection();
    status(t('home.dataReady'), 'ok',
      `${t('home.candlesSource').replace('{provider}', provider)}${cached ? ` ${t('home.fromCache')}` : ''}${failed.length ? ` · ${t('home.coinsSkipped').replace('{count}', String(failed.length))}` : ''}`);
    if (failed.length) {
      toast(t('home.skippedToast').replace('{coins}', failed.map((f) => f.key).join(', ')).replace('{provider}', provider), 'warn');
    }
  } catch (err) {
    /* Presentation rule (owner, round #10): a failed candle load renders
       no error line anywhere — the section simply stays empty. The error
       still goes to the console, and the status bar returns to the page's
       resting state instead of reporting the failure. */
    console.error(err);
    $('hourProfile').innerHTML = '';
    $('hourMatrix').innerHTML = '';
    $('hourInsights').innerHTML = '';
    status(t('home.marketDataReady'), 'ok');
  } finally {
    state.loadingHours = false;
  }
}

function renderHourSection() {
  const an = state.analysis;
  if (!an) return;

  renderHourProfile($('hourProfile'), an, { tooltip: $('hourTip') });
  fixHourProfileAria();
  renderHourMatrix($('hourMatrix'), an, { tooltip: $('hourTip') });
  renderCoverageNote(an);

  renderSeqLegend($('matrixLegend'), {
    min: 0, max: an.matrixMax, label: t('home.avgVolume'), fmt: fmtUsdShort,
  });

  /* Legenda sesi */
  const ls = $('hourLegendSessions');
  ls.innerHTML = '';
  ls.append(el('span', { class: 'legend-title' }, t('home.marketSessions')));
  for (const s of an.sessions) {
    ls.append(el('span', { class: 'legend-item' },
      el('span', { class: 'legend-swatch', style: { background: s.color } }),
      `${s.label} (${pad2(s.wibStart)}–${pad2(s.wibEnd)} WIB)`,
    ));
  }

  renderHourInsights(an);
  renderSessionTable(an);
  renderCoinHourTable(an);
  renderHourTable(an);
  updateHourKpi(an);
}

/* Sumber candle punya batas histori berbeda (OKX berhenti di 1.440 lilin 1 jam
   ≈ 60 hari). Kalau jendela yang benar-benar terambil lebih pendek dari yang
   diminta, katakan apa adanya — jangan biarkan label tombol berbohong. */
function renderCoverageNote(an) {
  const tf = TIMEFRAMES.find((t) => t.key === state.timeframe) || TIMEFRAMES[2];
  const holder = $('hourProfile');
  holder.querySelector('.coverage-note')?.remove();

  const gotDays = an.days;
  const wantDays = tf.hours / 24;
  const short = gotDays < wantDays * 0.95;

  const text = short
    ? t('home.coverageShort')
      .replaceAll('{tf}', tf.label.toLowerCase())
      .replaceAll('{days}', String(Math.round(gotDays)))
      .replace('{provider}', state.candleProvider)
      .replace('{hours}', String(an.hours))
    : t('home.coverageWindow')
      .replace('{days}', String(Math.round(gotDays)))
      .replace('{hours}', String(an.hours))
      .replace('{provider}', state.candleProvider)
      .replace('{time}', fmtClock(an.to));

  holder.append(el('p', { class: `note coverage-note${short ? ' warn' : ''}` }, text));
}

function renderHourInsights(an) {
  const g = $('hourInsights');
  g.innerHTML = '';

  const peakWibRange = hourRange(an.peak.wib);
  const peakUtcRange = hourRange(an.peak.utc);
  const blockWib = `${pad2(an.bestBlock.startWib)}:00–${pad2((an.bestBlock.startWib + 3) % 24)}:00`;
  const blockUtc = `${pad2(an.bestBlock.startUtc)}:00–${pad2((an.bestBlock.startUtc + 3) % 24)}:00`;
  const quietWib = hourRange(an.quiet.wib);
  const topSession = an.sessions[0];
  const wkDelta = an.weekendAvg > 0 ? (an.weekdayAvg / an.weekendAvg - 1) * 100 : 0;

  const cards = [
    {
      tag: t('home.peakHour'),
      big: `${peakWibRange} WIB`,
      sub: `${peakUtcRange} UTC`,
      body: t('home.peakHourBody')
        .replace('{avg}', fmtUsd(an.peak.avg))
        .replace('{pct}', fmtPct(an.peak.vsAvg * 100, 0)),
      accent: true,
    },
    {
      tag: t('home.bestBlock'),
      big: `${blockWib} WIB`,
      sub: `${blockUtc} UTC`,
      body: t('home.bestBlockBody').replace('{avg}', fmtUsd(an.bestBlock.avg)),
    },
    {
      tag: t('home.avgVolume'),
      big: `${fmtUsd(an.avgPerHour)}`,
      sub: t('home.perHour'),
      body: t('home.avgVolumeBody')
        .replace('{total}', fmtUsd(an.totalVol))
        .replace('{days}', String(Math.round(an.days)))
        .replace('{perDay}', fmtUsd(an.avgPerHour * 24)),
    },
    {
      tag: t('home.quietHour'),
      big: `${quietWib} WIB`,
      sub: `${hourRange(an.quiet.utc)} UTC`,
      body: t('home.quietBody')
        .replace('{avg}', fmtUsd(an.quiet.avg))
        .replace('{ratio}', an.peakRatio.toFixed(1)),
    },
    {
      tag: t('home.topSession'),
      big: topSession.label.replace(' session', ''),
      sub: `${pad2(topSession.wibStart)}:00–${pad2(topSession.wibEnd)}:00 WIB`,
      body: t('home.topSessionBody')
        .replace('{share}', (topSession.share * 100).toFixed(0))
        .replace('{avg}', fmtUsd(topSession.avg)),
    },
    {
      tag: t('home.topDay'),
      big: DOW_ID[an.bestDay.dow],
      sub: `${fmtUsd(an.bestDay.avg)} ${t('home.perHourSuffix')}`,
      body: wkDelta >= 0
        ? t('home.weekdaysVs').replace('{pct}', fmtPct(wkDelta, 0))
        : t('home.weekendsVs').replace('{pct}', fmtPct(-wkDelta, 0)),
    },
  ];

  for (const c of cards) {
    g.append(el('article', { class: `insight${c.accent ? ' accent' : ''}` },
      el('span', { class: 'insight-tag' }, c.tag),
      el('p', { class: 'insight-big' }, c.big),
      el('p', { class: 'insight-sub' }, c.sub),
      el('p', { class: 'insight-body' }, c.body),
    ));
  }
}

function renderSessionTable(an) {
  const h = $('sessionTable');
  h.innerHTML = '';
  const t = el('table', { class: 'data-table compact' });
  t.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, t('home.session')),
    el('th', { scope: 'col' }, 'WIB'),
    el('th', { scope: 'col' }, 'UTC'),
    el('th', { scope: 'col', class: 'r' }, t('home.avgPerHour')),
    el('th', { scope: 'col', class: 'r' }, t('table.share')),
  )));
  const tb = el('tbody');
  for (const s of an.sessions) {
    tb.append(el('tr', {},
      el('td', {},
        el('span', { class: 'legend-swatch', style: { background: s.color } }),
        ' ', s.label),
      el('td', { class: 'num' }, `${pad2(s.wibStart)}:00–${pad2(s.wibEnd)}:00`),
      el('td', { class: 'num muted' }, `${pad2(s.utcStart)}:00–${pad2(s.utcEnd)}:00`),
      el('td', { class: 'r num' }, fmtUsd(s.avg)),
      el('td', { class: 'r num' }, `${(s.share * 100).toFixed(1)}%`),
    ));
  }
  t.append(tb);
  h.append(t,
    el('p', { class: 'note' }, t('home.sessionOverlapNote')));
}

function renderCoinHourTable(an) {
  const h = $('coinHourTable');
  h.innerHTML = '';
  const t = el('table', { class: 'data-table compact' });
  t.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, t('home.coin')),
    el('th', { scope: 'col' }, t('home.peakHourWib')),
    el('th', { scope: 'col' }, 'UTC'),
    el('th', { scope: 'col', class: 'r' }, t('home.avgPerHour')),
    el('th', { scope: 'col', class: 'r' }, t('common.total')),
  )));
  const tb = el('tbody');
  for (const c of an.perCoin) {
    tb.append(el('tr', {},
      el('td', {}, el('strong', {}, c.key)),
      el('td', { class: 'num' }, hourRange(c.peakWib)),
      el('td', { class: 'num muted' }, hourRange(c.peakUtc)),
      el('td', { class: 'r num' }, fmtUsd(c.avgPerHour)),
      el('td', { class: 'r num' }, fmtUsd(c.total)),
    ));
  }
  t.append(tb);
  h.append(t);

  if (state.candleFailed.length) {
    h.append(el('p', { class: 'note' }, t('home.unavailableOn')
      .replace('{provider}', state.candleProvider)
      .replace('{coins}', state.candleFailed.map((f) => f.key).join(', '))));
  }
}

function renderHourTable(an) {
  const h = $('hourTable');
  h.innerHTML = '';
  const t = el('table', { class: 'data-table compact' });
  t.append(el('caption', {}, t('home.hourTableCaption')));
  t.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, 'WIB'),
    el('th', { scope: 'col' }, 'UTC'),
    el('th', { scope: 'col', class: 'r' }, t('home.average')),
    el('th', { scope: 'col', class: 'r' }, t('home.median')),
    el('th', { scope: 'col', class: 'r' }, t('home.high')),
    el('th', { scope: 'col', class: 'r' }, t('home.vsAverage')),
    el('th', { scope: 'col', class: 'r' }, t('table.share')),
  )));
  const tb = el('tbody');
  for (let wib = 0; wib < 24; wib++) {
    const p = an.profile.find((x) => x.wib === wib);
    const isPeak = p.utc === an.peak.utc;
    tb.append(el('tr', { class: isPeak ? 'is-peak' : null },
      el('td', { class: 'num' }, hourRange(wib)),
      el('td', { class: 'num muted' }, hourRange(p.utc)),
      el('td', { class: 'r num' }, fmtUsd(p.avg)),
      el('td', { class: 'r num' }, fmtUsd(p.med)),
      el('td', { class: 'r num' }, fmtUsd(p.max)),
      el('td', { class: `r num ${p.vsAvg >= 0 ? 'up' : 'down'}` }, fmtPct(p.vsAvg * 100, 0)),
      el('td', { class: 'r num' }, `${(p.share * 100).toFixed(1)}%`),
    ));
  }
  t.append(tb);
  h.append(t);
}

function updateHourKpi(an) {
  $('kpiPeakHour').textContent = `${hourRange(an.peak.wib)} WIB`;
  $('kpiPeakSub').textContent = t('home.peakSub')
    .replace('{utc}', hourRange(an.peak.utc))
    .replace('{avg}', fmtUsd(an.peak.avg))
    .replace('{pct}', fmtPct(an.peak.vsAvg * 100, 0));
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
  set('heroGlobalMarketCap', fmtUsd(total));
  set('heroGlobalDominance', t('home.dominanceLine')
    .replace('{btc}', fmtDom(btcDom))
    .replace('{eth}', fmtDom(ethDom)));
  set('heroGlobalSource', snapshotStamp());
  set('commandBtcDominance', fmtDom(btcDom));
  set('commandEthDominance', fmtDom(ethDom));
  set('commandTopTenShare', fmtDom(shareOf(ranked.slice(0, 10))));
  set('commandStableShare', fmtDom(shareOf(['USDT', 'USDC'].map(bySym))));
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
    totalMcapUsd: MARKETCAP_SNAPSHOT.totalMcapUsd,
    limit: 16,
  });
}

/* ============================================================
   Bagian 3 — Memecoin
   ============================================================ */

function renderMemeSection() {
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
  const denominator = Number.isFinite(total) && total > 0 ? total : covered;

  $('heroMemeMarketCap').textContent = fmtUsd(total);
  $('heroMemeMarketChange').textContent = Number.isFinite(market.change24h)
    ? `${fmtPct(market.change24h, 1)} · 24h`
    : coverageLabel(market.coverage);
  $('heroMemeMarketChange').classList.toggle('up', Number.isFinite(market.change24h) && market.change24h >= 0);
  $('heroMemeMarketChange').classList.toggle('down', Number.isFinite(market.change24h) && market.change24h < 0);
  $('commandMemeVolume').textContent = fmtUsd(market.volume24hUsd);
  $('commandMemeShare').textContent = Number.isFinite(market.shareOfCrypto)
    ? `${market.shareOfCrypto.toFixed(2)}%`
    : t('common.unavailable');
  $('memeMarketCoverage').textContent = market.isCategoryTotal
    ? t('home.categoryTotalNote')
    : `${t('home.partialPrefix')} · ${coverageLabel(market.coverage)}`;
  $('heroMarketSource').textContent = market.isCategoryTotal
    ? t('home.categoryStamp').replace('{time}', fmtClock(market.updatedAt || Date.now()))
    : t('home.coverageFallbackStamp')
      .replace('{coverage}', coverageLabel(market.coverage))
      .replace('{time}', fmtClock(market.updatedAt || Date.now()));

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

function initHoursWhenVisible() {
  const holder = $('hourProfile');
  const section = holder?.closest('.panel');
  if (!holder || !section) return;
  holder.replaceChildren(el('p', { class: 'lazy-data-note' }, t('home.lazyCandlesNote')));

  const activate = () => {
    if (state.hoursActivated) return;
    state.hoursActivated = true;
    loadHours().catch((error) => console.warn('hourly candles:', error.message));
  };

  if (!('IntersectionObserver' in window)) {
    const schedule = window.requestIdleCallback || ((callback) => setTimeout(callback, 800));
    schedule(activate);
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    activate();
  }, { rootMargin: '480px 0px' });
  observer.observe(section);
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
    renderMemeSection();
    renderMemeMarketShare();
  }
  else $('treemap').innerHTML = `<p class="error">${t('home.memecoinUnavailable')}</p>`;

  $('footUpdated').textContent = fmtClock(Date.now());
  state.overviewStamp = overviewStamp();
  status(t('home.marketDataReady'), 'ok', `BTC ${fmtPrice(state.btcPrice)}`);
}

/* ============================================================
   Kontrol
   ============================================================ */

function wireControls() {
  $('btnZoomIn').addEventListener('click', () => map.zoom(1.4));
  $('btnZoomOut').addEventListener('click', () => map.zoom(1 / 1.4));
  $('btnMapReset').addEventListener('click', () => map.reset());
  $('chkLabels').addEventListener('change', (e) => {
    map.showLabels = e.target.checked;
    map.render();
  });

  document.querySelectorAll('[data-basket]').forEach((b) => {
    b.addEventListener('click', () => {
      if (state.basket === b.dataset.basket) return;
      state.basket = b.dataset.basket;
      document.querySelectorAll('[data-basket]').forEach((x) => x.classList.toggle('is-on', x === b));
      loadHours();
    });
  });

  document.querySelectorAll('[data-change]').forEach((b) => {
    b.addEventListener('click', () => {
      state.changeField = b.dataset.change;
      document.querySelectorAll('[data-change]').forEach((x) => x.classList.toggle('is-on', x === b));
      renderMemeSection();
    });
  });

  document.querySelectorAll('[data-view]').forEach((b) => {
    b.addEventListener('click', () => {
      state.memeView = b.dataset.view;
      document.querySelectorAll('[data-view]').forEach((x) => x.classList.toggle('is-on', x === b));
      renderMemeSection();
    });
  });

  /* Grafik digambar ulang saat wadahnya berubah lebar. ResizeObserver dipakai
     karena perubahan bisa datang dari media query atau layout yang baru
     selesai — bukan hanya dari resize window. */
  observeWidth($('hourProfile'), () => {
    if (!state.analysis) return;
    renderHourProfile($('hourProfile'), state.analysis, { tooltip: $('hourTip') });
    fixHourProfileAria();
    renderCoverageNote(state.analysis); // render ulang grafik menghapus catatan
  });

  observeWidth($('treemap'), () => {
    if (state.coins.length && state.memeView === 'map') {
      renderTreemap($('treemap'), state.coins, {
        tooltip: $('memeTip'), changeField: state.changeField, limit: 40,
        onSelect: (coin) => { location.href = tokenDetailHref(coin); },
      });
    }
  });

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
    /* The homepage globe is the door to the full playground: a plain tap
       or click (dragging still rotates the teaser) opens /globe/. */
    onTap: () => { location.href = '/globe/'; },
  });
  buildTimeframeButtons();
  wireControls();
  renderGlobalDeck();
  renderCapSection();
  initHoursWhenVisible();
  tickClock();
  setInterval(tickClock, 1000);
  boot().catch((e) => {
    console.error(e);
    status(`${t('home.couldNotLoad')}: ${e.message}`, 'err');
  });

  /* Pembaruan senyap di latar. Jarak tiap sumber dipisah agar batas rate
     CoinGecko gratis tidak tertabrak; kline jauh lebih jarang karena
     analisa jam memakai jendela 30 hari yang praktis tidak berubah. */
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
        renderMemeSection();
        renderMemeMarketShare();
        renderMapSection();
        $('footUpdated').textContent = fmtClock(Date.now());
      },
    },
    {
      every: 10 * 60 * 1000,
      run: () => state.hoursActivated ? loadHours({ force: true }) : Promise.resolve(),
    },
  ]);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

/* hours.js owns the profile SVG and its English aria-label; the label
   is re-applied from the dictionary after every profile render so a
   locale switch never leaves the English original behind. */
function fixHourProfileAria() {
  $('hourProfile')?.querySelector('svg')?.setAttribute('aria-label', t('home.hourProfileAria'));
}

window.addEventListener('localechange', () => {
  renderGlobalDeck();
  renderCapSection();
  if (state.coins.length) {
    renderMemeSection();
    renderMemeMarketShare();
  }
  if (state.agg) {
    renderMapSection();
    const fresh = detailRow && state.agg.rows.find((r) => r.name === detailRow.name);
    if (fresh) renderDetail(fresh);
  }
  if (state.analysis) renderHourSection();
});
