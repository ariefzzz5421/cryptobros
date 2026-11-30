/* ============================================================
   hours-page.js — halaman /hours/ (dulu section #hours di beranda)
   Seluruh pengalaman jam trading dipindah apa adanya dari app.js:
   profil volume per jam, matriks hari × jam, kontribusi sesi, dan
   tabel per koin — memakai hours.js + analytics.js yang sama.

   Bedanya satu, dan itu yang diminta pemilik situs: data candle
   TIDAK lagi diminta terus-menerus secara real time. Lapisan cache
   di bawah menyimpan hasil fetchCandleSet di localStorage selama
   30 menit; selama cache segar tidak ada satu pun request jaringan.
   ============================================================ */

import { MEME_BASKET, MAJOR_BASKET, TIMEFRAMES } from './config.js';
import { fetchCandleSet } from './datasource.js';
import { mergeHourly, analyzeHours } from './analytics.js';
import { renderHourProfile, renderHourMatrix, renderSeqLegend } from './hours.js';
import {
  fmtUsd, fmtUsdShort, fmtPct, fmtClock,
  pad2, hourRange, DOW_ID, el, debounce,
} from './utils.js';
import { t } from './i18n.js';

const $ = (id) => document.getElementById(id);

const state = {
  basket: 'meme',
  timeframe: '30d',
  hourly: null,
  analysis: null,
  candleProvider: null,
  candleFailed: [],
  loadingHours: false,
  setKey: null,   // cache key dari set candle yang sedang ditampilkan
  setData: null,  // set candle terakhir yang diterapkan (untuk ganti timeframe tanpa fetch)
};

/* ============================================================
   Status & toast (pola yang sama dengan beranda)
   ============================================================ */

function status(text, kind = 'busy', source = '') {
  $('statusText').textContent = text;
  $('statusSource').textContent = source;
  $('statusDot').className = `dot ${kind}`;
}

let toastTimer;
function toast(msg, kind = 'info') {
  const node = $('toast');
  if (!node) return;
  node.textContent = msg;
  node.className = `toast ${kind}`;
  node.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { node.hidden = true; }, 6000);
}

/* ============================================================
   Lapisan cache candle — TTL 30 menit, stale-while-revalidate

   Kunci per keranjang + bucket jam (bucket mengikuti fetchCandleSet:
   ≤720 jam atau 2160 jam), jadi ganti timeframe di dalam bucket yang
   sama tidak pernah menyentuh jaringan. Isi: { t, provider, failed,
   series } — set candle mentah per simbol plus sumbernya; profil
   dihitung ulang dari set itu secara lokal setiap render.

   - Cache segar  → render dari cache, NOL request.
   - Cache basi   → render basi seketika, refresh di latar; sukses
     mengganti tampilan, gagal membiarkan salinan basi tetap tampil
     tanpa teks error apa pun.
   - Tanpa cache  → satu putaran fetch (di-dedupe per kunci lewat
     peta in-flight, jadi klik bersamaan berbagi satu request).
   Tidak ada polling sama sekali di halaman ini.
   ============================================================ */

const HOURS_CACHE_PREFIX = 'cb-hours:v1:';
const HOURS_TTL_MS = 30 * 60 * 1000;
const inflight = new Map();

const bucketFor = (hours) => (hours > 720 ? 2160 : 720);
const cacheKeyFor = (basketKey, hours) => `${HOURS_CACHE_PREFIX}${basketKey}:${bucketFor(hours)}`;

function readHoursCache(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    if (!obj || !Number.isFinite(obj.t) || !obj.series || typeof obj.series !== 'object') return null;
    return {
      t: obj.t,
      provider: obj.provider,
      failed: Array.isArray(obj.failed) ? obj.failed : [],
      series: new Map(Object.entries(obj.series)),
    };
  } catch {
    return null;
  }
}

function writeHoursCache(key, payload) {
  const raw = JSON.stringify(payload);
  try {
    localStorage.setItem(key, raw);
  } catch {
    /* Kuota penuh: buang entri cache jam lain (bukan geo/pasar milik
       datasource), lalu coba sekali lagi. Gagal lagi pun tidak fatal —
       halaman tetap jalan tanpa cache. */
    try {
      for (const k of Object.keys(localStorage)) {
        if (k.startsWith(HOURS_CACHE_PREFIX) && k !== key) localStorage.removeItem(k);
      }
      localStorage.setItem(key, raw);
    } catch { /* abaikan */ }
  }
}

function fetchAndCache(key, basketKey, hours, { onProgress } = {}) {
  if (inflight.has(key)) return inflight.get(key);
  const coins = basketKey === 'meme' ? MEME_BASKET : MAJOR_BASKET;
  const p = (async () => {
    /* force: true — TTL 30 menit di lapisan inilah satu-satunya
       kebijakan kesegaran halaman ini, jadi saat ia kedaluwarsa
       refresh harus benar-benar menyentuh jaringan, bukan dilayani
       cache 20 menit milik datasource. */
    const res = await fetchCandleSet(coins, hours, { force: true, onProgress });
    const payload = {
      t: Date.now(),
      provider: res.provider,
      failed: res.failed || [],
      series: Object.fromEntries(res.series),
    };
    writeHoursCache(key, payload);
    return { ...payload, series: res.series };
  })();
  inflight.set(key, p);
  const clear = () => { if (inflight.get(key) === p) inflight.delete(key); };
  p.then(clear, clear);
  return p;
}

/* Refresh di latar untuk jalur stale-while-revalidate: berhasil →
   terapkan bila keranjangnya masih yang tampil; gagal → diam,
   salinan basi tetap di layar. */
function refreshInBackground(key, basketKey, hours) {
  fetchAndCache(key, basketKey, hours).then((fresh) => {
    if (state.basket === basketKey) applySet(key, fresh, { fromCache: false });
  }).catch(() => { /* salinan basi tetap tampil */ });
}

async function loadHours() {
  const basketKey = state.basket;
  const tf = TIMEFRAMES.find((x) => x.key === state.timeframe) || TIMEFRAMES[2];
  const key = cacheKeyFor(basketKey, tf.hours);

  /* Set yang sama masih di memori (mis. ganti timeframe di dalam
     bucket yang sama): hitung ulang analisa secara lokal. */
  if (state.setData && state.setKey === key) {
    applySet(key, state.setData, { fromCache: true });
    return;
  }

  const hit = readHoursCache(key);
  if (hit) {
    applySet(key, hit, { fromCache: true }); // segar maupun basi: render seketika
    if (Date.now() - hit.t >= HOURS_TTL_MS) refreshInBackground(key, basketKey, tf.hours);
    return;
  }

  if (state.loadingHours) return;
  state.loadingHours = true;
  $('hourProfile').innerHTML = `<div class="chart-loading"><span class="spinner"></span> ${t('home.loadingCandles')}</div>`;
  status(t('home.loadingTfCandles').replace('{tf}', tf.label.toLowerCase()), 'busy');

  try {
    const fresh = await fetchAndCache(key, basketKey, tf.hours, {
      onProgress: (done, total, label) => status(t('home.candlesProgress')
        .replace('{label}', label)
        .replace('{done}', String(done))
        .replace('{total}', String(total)), 'busy'),
    });
    if (state.basket === basketKey) applySet(key, fresh, { fromCache: false });
  } catch (err) {
    /* Aturan presentasi (pemilik, round #10): muat candle yang gagal
       tidak merender baris error di mana pun — bagian ini tetap kosong
       dan status kembali ke keadaan istirahat halaman. */
    console.error(err);
    $('hourProfile').innerHTML = '';
    $('hourMatrix').innerHTML = '';
    $('hourInsights').innerHTML = '';
    status(t('home.marketDataReady'), 'ok');
  } finally {
    state.loadingHours = false;
  }
}

function applySet(key, setData, { fromCache }) {
  const tf = TIMEFRAMES.find((x) => x.key === state.timeframe) || TIMEFRAMES[2];
  state.setKey = key;
  state.setData = setData;
  state.candleProvider = setData.provider;
  state.candleFailed = setData.failed || [];
  state.hourly = mergeHourly(setData.series);
  state.analysis = analyzeHours(state.hourly, tf.hours);

  renderHourSection();
  status(t('home.dataReady'), 'ok',
    `${t('home.candlesSource').replace('{provider}', setData.provider)}${fromCache ? ` ${t('home.fromCache')}` : ''}${state.candleFailed.length ? ` · ${t('home.coinsSkipped').replace('{count}', String(state.candleFailed.length))}` : ''} · ${fmtClock(setData.t)}`);
  const updated = $('updatedAt');
  if (updated) updated.textContent = fmtClock(setData.t);
  if (!fromCache && state.candleFailed.length) {
    toast(t('home.skippedToast').replace('{coins}', state.candleFailed.map((f) => f.key).join(', ')).replace('{provider}', setData.provider), 'warn');
  }
}

/* ============================================================
   Render (dipindah dari app.js)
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
  /* app.js dulu menutup render ini dengan updateHourKpi() yang menulis
     ke #kpiPeakHour/#kpiPeakSub — elemen yang tidak pernah ada di
     halaman mana pun, jadi setiap muat yang berhasil berakhir dengan
     TypeError dan catch di loadHours menghapus grafik yang baru saja
     digambar. Itulah "method error" yang dilaporkan pemilik; panggilan
     itu memang tidak punya target dan tidak dipindah ke sini. */
}

/* Sumber candle punya batas histori berbeda (OKX berhenti di 1.440 lilin 1 jam
   ≈ 60 hari). Kalau jendela yang benar-benar terambil lebih pendek dari yang
   diminta, katakan apa adanya — jangan biarkan label tombol berbohong. */
function renderCoverageNote(an) {
  const tf = TIMEFRAMES.find((x) => x.key === state.timeframe) || TIMEFRAMES[2];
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
  const table = el('table', { class: 'data-table compact' });
  table.append(el('thead', {}, el('tr', {},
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
  table.append(tb);
  h.append(table,
    el('p', { class: 'note' }, t('home.sessionOverlapNote')));
}

function renderCoinHourTable(an) {
  const h = $('coinHourTable');
  h.innerHTML = '';
  const table = el('table', { class: 'data-table compact' });
  table.append(el('thead', {}, el('tr', {},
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
  table.append(tb);
  h.append(table);

  if (state.candleFailed.length) {
    h.append(el('p', { class: 'note' }, t('home.unavailableOn')
      .replace('{provider}', state.candleProvider)
      .replace('{coins}', state.candleFailed.map((f) => f.key).join(', '))));
  }
}

function renderHourTable(an) {
  const h = $('hourTable');
  h.innerHTML = '';
  const table = el('table', { class: 'data-table compact' });
  table.append(el('caption', {}, t('home.hourTableCaption')));
  table.append(el('thead', {}, el('tr', {},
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
  table.append(tb);
  h.append(table);
}

/* hours.js owns the profile SVG and its English aria-label; the label
   is re-applied from the dictionary after every profile render so a
   locale switch never leaves the English original behind. */
function fixHourProfileAria() {
  $('hourProfile')?.querySelector('svg')?.setAttribute('aria-label', t('home.hourProfileAria'));
}

/* ============================================================
   Kontrol & boot — tanpa auto-refresh: halaman ini hanya mengambil
   data saat dibuka dan saat pemilik mengganti keranjang/timeframe.
   ============================================================ */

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
  document.querySelectorAll('[data-basket]').forEach((b) => {
    b.addEventListener('click', () => {
      if (state.basket === b.dataset.basket) return;
      state.basket = b.dataset.basket;
      document.querySelectorAll('[data-basket]').forEach((x) => x.classList.toggle('is-on', x === b));
      loadHours();
    });
  });

  observeWidth($('hourProfile'), () => {
    if (!state.analysis) return;
    renderHourProfile($('hourProfile'), state.analysis, { tooltip: $('hourTip') });
    fixHourProfileAria();
    renderCoverageNote(state.analysis); // render ulang grafik menghapus catatan
  });
}

function init() {
  buildTimeframeButtons();
  wireControls();
  loadHours().catch((error) => console.warn('hourly candles:', error.message));
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

window.addEventListener('localechange', () => {
  if (state.analysis) renderHourSection();
});
