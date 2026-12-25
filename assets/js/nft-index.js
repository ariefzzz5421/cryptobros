/* ============================================================
   nft-index.js — the single NFT section's index pages.

   One section, framed by the year a collection crossed its line:
   the historical set broke 1 ETH, the 2026 cohort broke 0.1 ETH.
   The hub (/nft/) carries every year; each year route (/nft/<year>/)
   carries that year's cohort. All three panels — the total market
   cap chart, the peak-floor bar chart, this table — read the same
   unified rows, so a collection looks identical wherever it appears.

   Everything on these pages is baked research data: peak floors and
   lifetime volumes are the sourced snapshots recorded in the two
   config modules, and the market-cap series is the archived
   CoinGecko capture set in assets/data/nft-market-cap.json. The
   CURRENT FLOOR hero row is the one live floor: one batched
   same-origin fetch (CoinGecko NFT API server-side, OpenSea public
   fallback, 5-minute cache) for every collection in scope, so
   tapping bars switches with no refetch. The other live number is
   the ETH/USD spot
   price, used only for parenthesised ≈$ estimates (under Total
   volume, and under Peak floor where no verified historical USD
   exists — akk's orders, 25 Dec 2026) — labelled estimates, never
   blended into the historical ETH figures.
   ============================================================ */

import { NFT_CASES, NFT_UPDATES } from './nft-config.js';
import { CONFIRMED_NFT_2026 } from './nft-2026-config.js';
import { fetchNftFloors, fmtEthCompact, fmtMonth, fmtResearchDate } from './nft-data.js';
import { logoMatrixMarkup } from './brand-motion.js';
import { fmtUsd, fmtUsdShort, el } from './utils.js';
import { setSpeedValue } from './speed-counter.js';
import { tableScroll } from './ranking-board.js';
import { selectBox } from './select-box.js';
import { chainIcon } from './chain-icons.js';
import { t, localeTag } from './i18n.js';

const $ = (id) => document.getElementById(id);

/* The year routes that exist. generate-nft-year-pages.cjs emits
   exactly this set: every threshold-crossing year present across
   both datasets (2020, 2021, 2022, 2023, 2026) plus 2025, whose page
   is carried by the market-cap chart. 2024 has neither a crossing
   nor a chart and has no route. */
export const NFT_YEAR_ROUTES = [2020, 2021, 2022, 2023, 2025, 2026];

const PAGE_YEAR = document.body?.dataset?.nftYear || 'all';

/* Unified rows: one shape for both cohorts. The threshold is the
   line the cohort is defined by — 1 ETH for the historical set,
   0.1 ETH for the 2026 register (THRESHOLD_2026_ETH). The crossing
   year comes from the sourced thresholdBreak date, never invented. */
const ROWS = [
  ...NFT_CASES.map((item) => ({ item, threshold: '1', href: `/nft/${item.slug}/` })),
  ...CONFIRMED_NFT_2026.map((item) => ({ item, threshold: '0.1', href: `/nft-2026/${item.slug}/` })),
].map((row) => ({
  ...row,
  year: Number(String(row.item.thresholdBreak?.d || '').slice(0, 4)) || null,
})).sort((a, b) => (b.item.peakFloor?.eth ?? 0) - (a.item.peakFloor?.eth ?? 0));

const scopeRows = () => (PAGE_YEAR === 'all'
  ? ROWS
  : ROWS.filter((row) => row.year === Number(PAGE_YEAR)));

/* The collection mark with the same failure ladder as the detail
   pages: official logo, its recorded fallback, then hidden (the
   monogram behind it shows through). */
function nftMark(item, className) {
  return el('img', {
    class: className, src: item.logo, alt: '',
    loading: 'lazy', decoding: 'async',
    onerror: (event) => {
      const image = event.currentTarget;
      if (!image.dataset.localFallback) {
        image.dataset.localFallback = '1';
        image.src = item.logoFallback;
        return;
      }
      image.hidden = true;
    },
  });
}

/* The USD the peak floor was worth when it printed: the floor in
   ETH times the ETH/USD daily close recorded for that moment in
   ethPriceAtPeak (baked research data on each config record,
   matched by slug from the round-#57 research pass). Rendered as a
   muted parenthetical after the ETH figure; it inherits the
   floor's own approximation. Three records (azuki, doodles,
   clonex) carry display: false on the field — their stamped peak
   month and their own quoted USD peak disagree about the ETH
   price then, so no figure renders rather than a wrong one. */
const fmtUsdWhole = (v) => `$${new Intl.NumberFormat(localeTag(), { maximumFractionDigits: 0 }).format(Math.round(v))}`;
function peakFloorUsdText(item) {
  const at = item.ethPriceAtPeak;
  if (!at || at.display === false) return null;
  const eth = item.peakFloor?.eth;
  if (!Number.isFinite(eth) || !Number.isFinite(at.usd)) return null;
  return `(${at.approx ? '≈' : ''}${fmtUsdWhole(eth * at.usd)})`;
}

/* Live ETH/USD spot for the Total-volume USD estimate: lifetime
   volume (ETH, baked snapshot) × today's ETH price, shown as
   (≈$112.2M) under the ETH figure. CoinGecko first (the site's
   market source), Binance public data API as fallback. If both
   fail the line stays (≈—) — never a stale or invented price. */
let ethUsdLive = null;
let ethUsdRequested = false;
function volumeUsdText(item) {
  if (!Number.isFinite(item.totalVolumeEth)) return null;
  if (!Number.isFinite(ethUsdLive)) return '(≈—)';
  return `(≈${fmtUsd(item.totalVolumeEth * ethUsdLive, 1)})`;
}

/* Peak-floor USD line for the readout (akk, 25 Dec 2026): always a
   parenthetical on its own line under the ETH figure, with the peak
   month/year on the line below it. Collections with a verified
   historical figure keep it (peakFloorUsdText). The three records
   whose historical USD is withheld as conflicting (azuki, doodles,
   clonex — see nft-config.js) get an explicit estimate instead:
   peak ETH × today's ETH price, the same live basis as the volume
   estimate, labelled ≈ and titled as such. If the price fetch
   fails the line stays (≈—) — never a stale or invented price. */
function peakFloorUsdDisplay(item) {
  const historical = peakFloorUsdText(item);
  if (historical) return { text: historical, title: '' };
  const eth = item.peakFloor?.eth;
  if (!Number.isFinite(eth)) return null;
  if (!Number.isFinite(ethUsdLive)) return { text: '(≈—)', title: '' };
  return {
    text: `(≈${fmtUsdWhole(eth * ethUsdLive)})`,
    title: `Estimate at ETH ${fmtUsdWhole(ethUsdLive)} now`,
  };
}
async function loadEthUsd() {
  if (ethUsdRequested) return;
  ethUsdRequested = true;
  const sources = [
    async () => (await (await fetch('https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd')).json())?.ethereum?.usd,
    async () => Number((await (await fetch('https://data-api.binance.vision/api/v3/ticker/price?symbol=ETHUSDT')).json())?.price),
  ];
  for (const source of sources) {
    try {
      const price = await source();
      if (Number.isFinite(price) && price > 0) {
        ethUsdLive = price;
        renderFloorChart();
        return;
      }
    } catch { /* try the next source */ }
  }
}


/* ------------------------------------------------------------
   Live current floors — ONE batched fetch for every collection in
   scope (server: CoinGecko NFT API + OpenSea public fallback,
   5-minute cache, stale memo served as snapshot). The upstream
   budget only refreshes a slice per pass, so a partial payload is
   merged and re-fetched (force, past the 60s partial CDN cache)
   until the set fills or passes run out. Switching collections
   never refetches: the readout reads this map.
   ------------------------------------------------------------ */
const liveFloors = new Map();
let liveFloorsState = 'loading'; /* loading | ready | error */
let liveFloorsPasses = 0;
async function loadLiveFloors() {
  const slugs = scopeRows().map((row) => row.item.slug);
  try {
    const data = await fetchNftFloors({ force: liveFloorsPasses > 0, slugs });
    for (const [slug, value] of Object.entries(data.collections || {})) {
      if (Number.isFinite(value?.floorNative)) liveFloors.set(slug, value);
    }
    liveFloorsState = 'ready';
    renderFloorChart();
    liveFloorsPasses += 1;
    const missing = slugs.some((slug) => !liveFloors.has(slug));
    if ((data.partial || missing) && liveFloorsPasses < 6) {
      setTimeout(loadLiveFloors, 62_000);
    }
  } catch {
    if (!liveFloors.size) liveFloorsState = 'error';
    renderFloorChart();
  }
}

const fmtFloorEth = (value) => {
  const digits = value >= 10 ? 2 : value >= 1 ? 3 : 4;
  return `≈${value.toLocaleString(localeTag(), { minimumFractionDigits: 0, maximumFractionDigits: digits })} ETH`;
};
function updatedAgoText(iso) {
  const at = Date.parse(iso || '');
  if (!Number.isFinite(at)) return null;
  const mins = Math.max(0, Math.round((Date.now() - at) / 60_000));
  if (mins < 1) return t('nft.updatedNow');
  if (mins < 60) return t('nft.updatedMins').replace('{n}', mins);
  return `${t('nft.snapshot')} · ${new Intl.DateTimeFormat(localeTag(), { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(at))}`;
}

/* CURRENT FLOOR hero row — very top of the metric list, directly
   under the logo/name header and above PEAK FLOOR (akk's order).
   Live value + LIVE pill when fresh; the server's stale memo is
   shown as SNAPSHOT rather than a blank dash; while the first
   batched fetch is in flight the matrix loader holds the slot. */
function currentFloorRow(item) {
  const live = liveFloors.get(item.slug);
  const label = (pill) => el('div', { class: 'nftf-current-label' },
    el('small', { class: 'nftf-stat-label' }, t('nft.colCurrentFloor')), pill);
  if (!live) {
    const loading = liveFloorsState === 'loading';
    const slot = el('span', { class: 'nftf-current-value num' });
    if (loading) slot.innerHTML = logoMatrixMarkup(t('common.loading'), 'inline');
    else slot.textContent = t('common.unavailable');
    return el('div', { class: 'nftf-current' },
      label(el('span', { class: 'nftf-live-pill is-snapshot' }, t('nft.snapshot'))),
      el('div', { class: 'nftf-stat-value' }, slot));
  }
  const snapshot = Boolean(live.isSnapshot || live.stale);
  const peak = item.peakFloor?.eth;
  const delta = Number.isFinite(peak) && peak > 0
    ? ((live.floorNative - peak) / peak) * 100 : null;
  const usd = Number.isFinite(live.floorUsd) ? `(≈${fmtUsdWhole(live.floorUsd)})` : null;
  const updated = updatedAgoText(live.updatedAt);
  return el('div', { class: 'nftf-current' },
    label(el('span', { class: `nftf-live-pill${snapshot ? ' is-snapshot' : ''}` },
      snapshot ? t('nft.snapshot') : t('nft.live'))),
    el('div', { class: 'nftf-stat-value' },
      el('strong', { class: 'nftf-current-value num' },
        live.currency && live.currency !== 'ETH'
          ? `≈${live.floorNative.toLocaleString(localeTag(), { maximumFractionDigits: 4 })} ${live.currency}`
          : fmtFloorEth(live.floorNative)),
      (usd || delta !== null)
        ? el('small', { class: 'nftf-current-sub num' },
            usd ? `${usd} ` : '',
            delta !== null
              ? el('span', { class: delta < 0 ? 'is-down' : 'is-up' },
                  `${delta >= 0 ? '+' : ''}${delta.toFixed(1)}% ${t('nft.vsPeak')}`)
              : null)
        : null,
      updated ? el('small', { class: 'nftf-stat-sub num' }, updated) : null,
    ),
  );
}

/* ------------------------------------------------------------
   Year switch — the v12 §7.1 select box. Changing it navigates to
   the year route; the hub is "All years".
   ------------------------------------------------------------ */
function renderYearSwitch() {
  const host = $('nftYearSwitch');
  if (!host) return;
  const select = el('select', { class: 'month-select', 'aria-label': t('nft.year') });
  const options = [
    { value: '/nft/', label: t('nft.allYears') },
    ...NFT_YEAR_ROUTES.map((year) => ({ value: `/nft/${year}/`, label: String(year) })),
  ];
  select.replaceChildren(...options.map((option) => el('option', { value: option.value }, option.label)));
  select.value = PAGE_YEAR === 'all' ? '/nft/' : `/nft/${PAGE_YEAR}/`;
  select.addEventListener('change', () => { window.location.href = select.value; });
  host.replaceChildren(
    el('span', { class: 'nft-year-label' }, t('nft.year')),
    selectBox(select, 'calendar'),
  );
}

/* Chain label for THIS table only (round #58, akk's order): the
   Robinhood badge drops the word "Chain" — icon + "Robinhood" —
   because the full "Robinhood Chain" eats the column and the icon
   already identifies the chain. The override lives at this
   renderer's level: the shared chain registry keeps the canonical
   name, other sections keep "Robinhood Chain", and every other
   chain in this table keeps its full name. */
const nftChainLabel = (chain) => (chain === 'Robinhood Chain' ? 'Robinhood' : chain);

/* ------------------------------------------------------------
   The one tidy table: every collection in scope, peak-floor order,
   in the shared scroll region so no header is ever crushed.
   ------------------------------------------------------------ */
function renderBoard() {
  const host = $('nftBoard');
  if (!host) return;
  const rows = scopeRows();
  const table = el('table', { class: 'data-table nft-table' });
  table.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, '#'),
    el('th', { scope: 'col' }, t('nft.colCollection')),
    el('th', { scope: 'col' }, t('label.chain')),
    el('th', { scope: 'col' }, t('nft.year')),
    el('th', { scope: 'col' }, t('nft.colLaunched')),
    el('th', { scope: 'col' }, t('nft.colMint')),
    el('th', { scope: 'col' }, t('nft.colBroke')),
    el('th', { class: 'r', scope: 'col' }, t('nft.colPeakFloor')),
    el('th', { class: 'r', scope: 'col' }, t('nft.colVolume')),
  )));
  const body = el('tbody');
  rows.forEach((row, index) => {
    const { item } = row;
    const peakUsd = peakFloorUsdText(item);
    body.append(el('tr', {},
      el('td', { class: 'muted num' }, String(index + 1)),
      el('td', {}, el('span', { class: 'nft-name-cell' },
        nftMark(item, 'nft-name-logo'),
        el('a', { class: 'nft-name-link', href: row.href, title: item.name }, item.shortName ?? item.name),
      )),
      el('td', {}, el('span', { class: 'nft-chain-cell' },
        chainIcon(item.chain, { size: 16 }),
        el('span', {}, nftChainLabel(item.chain)),
      )),
      el('td', { class: 'num' }, row.year ? String(row.year) : '—'),
      el('td', { class: 'num' }, fmtResearchDate(item.launch, localeTag())),
      el('td', { class: 'nft-mint-cell' }, item.mint),
      el('td', { class: 'num' }, `${row.threshold} ETH · ${fmtResearchDate(item.thresholdBreak.d, localeTag())}`),
      el('td', { class: 'r num' }, item.peakFloor?.label || '—',
        peakUsd ? el('span', { class: 'nft-peak-usd' }, ` ${peakUsd}`) : null),
      el('td', { class: 'r num' }, fmtEthCompact(item.totalVolumeEth, localeTag()) || '—'),
    ));
  });
  table.append(body);
  host.replaceChildren(tableScroll(table, t('nft.tableLabel')));
}

/* Hub only: the dated, sourced update log the history page has
   always carried. Round 2026-12-25 (akk): each item leads with the
   logo of the collection it is about (a small overlapped stack when
   the story names several), and the source sits on its own row
   UNDER the text — official media favicon + name + ↗ — instead of
   trailing inline where it wrapped into a ragged right column. */
function renderUpdates() {
  const host = $('nftUpdates');
  if (!host) return;
  const bySlug = new Map(ROWS.map((row) => [row.item.slug, row.item]));
  host.replaceChildren(...NFT_UPDATES.map((update) => {
    const logos = (update.collections || [])
      .map((slug) => bySlug.get(slug))
      .filter(Boolean)
      .map((item) => {
        const mark = nftMark(item, 'nft-update-logo');
        mark.title = item.name;
        mark.alt = item.name;
        return mark;
      });
    let domain = '';
    try { domain = new URL(update.url).hostname; } catch { /* keep empty */ }
    return el('li', { class: 'doc-trigger nft-update' },
      el('time', { datetime: update.d }, fmtResearchDate(update.d, localeTag())),
      el('div', { class: 'nft-update-main' },
        logos.length ? el('span', { class: 'nft-update-logos' }, ...logos) : null,
        el('div', { class: 'nft-update-body' },
          el('p', {}, update.t),
          el('a', {
            class: 'nft-update-source', href: update.url,
            target: '_blank', rel: 'noreferrer',
          },
            domain ? el('span', { class: 'nft-update-source-icon-wrap', 'aria-hidden': 'true' },
              el('span', { class: 'nft-update-source-initial' }, update.label.slice(0, 1)),
              el('img', {
                class: 'nft-update-source-icon', alt: '', loading: 'lazy', decoding: 'async',
                src: `https://www.google.com/s2/favicons?domain=${domain}&sz=64`,
                onerror: (event) => { event.currentTarget.hidden = true; },
              }),
            ) : null,
            el('span', {}, update.label),
            el('span', { class: 'nft-update-source-arrow', 'aria-hidden': 'true' }, '↗'),
          ),
        ),
      ),
    );
  }));
}

/* ============================================================
   Total NFT market cap chart — the Moment model (pan + zoom,
   hover cursor, click-to-inspect) over CoinGecko's own chart
   series, full history from 2020-01-01 (akk, 25 Dec 2026: the
   2024→2026 window looked cut; show it from the first years).
   Daily readings from 2021, irregular through 2020 exactly as
   published; the line joins readings, it never interpolates
   values between them. The Apr 2022 peak ($17.10B, 5 Apr 2022)
   is a real point inside this series now — the data file's
   anchor field only repeats it for the footer line.
   ============================================================ */

const svgEl = (tag, attrs = {}, ...children) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value != null) node.setAttribute(key, String(value));
  }
  node.append(...children);
  return node;
};

const fmtMs = (ms) => new Intl.DateTimeFormat(localeTag(), {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
}).format(new Date(ms));

const mc = {
  data: null, // baked file
  entries: null, // [{ t, v, anchor }] ascending — points + optional anchor
  mode: 'hub', // 'hub' | 'window' | 'anchor'
  scale: 'linear', // 'linear' | 'log'
  zoom: null,
  selected: -1,
  geom: null,
  hoverLayer: null,
};
const mcPointers = new Map();
let mcGesture = null;
let mcSuppressClick = false;
let mcQueued = false;
const MC_MIN_SPAN = 26 * 7 * 86_400_000;

function mcMode() {
  return PAGE_YEAR === 'all' ? 'hub' : 'window';
}

function mcBuildEntries() {
  /* One consistent measured series: finite positive readings only,
     sorted ascending by timestamp, duplicate timestamps collapsed.
     Points ship as [timestampMs, usd] pairs (daily from 2021). */
  const byTime = new Map();
  for (const point of mc.data?.points || []) {
    const t = Array.isArray(point) ? Number(point[0]) : Date.parse(`${point.date}T00:00:00Z`);
    const v = Array.isArray(point) ? Number(point[1]) : Number(point.totalMarketCapUsd);
    if (Number.isFinite(t) && Number.isFinite(v) && v > 0) byTime.set(t, { t, v });
  }
  const points = [...byTime.values()].sort((a, b) => a.t - b.t);
  mc.mode = mcMode();
  if (mc.mode === 'hub') {
    mc.entries = points;
  } else {
    const year = Number(PAGE_YEAR);
    mc.entries = points.filter((point) => new Date(point.t).getUTCFullYear() === year);
  }
  mc.selected = mc.entries.length - 1;
}

function mcBaseWindow() {
  if (!mc.entries.length) {
    return { t0: Date.UTC(2022, 0, 1), t1: Date.UTC(2022, 11, 31) };
  }
  const first = mc.entries[0].t;
  const last = mc.entries[mc.entries.length - 1].t;
  const pad = (last - first) * 0.02;
  return { t0: first - pad, t1: last + pad };
}

function mcSetZoom(start, span) {
  const base = mcBaseWindow();
  const fullSpan = base.t1 - base.t0;
  const clampedSpan = Math.min(Math.max(span, Math.min(MC_MIN_SPAN, fullSpan)), fullSpan);
  const clampedStart = Math.min(Math.max(start, base.t0), base.t1 - clampedSpan);
  mc.zoom = clampedSpan >= fullSpan
    ? null
    : { t0: clampedStart, t1: clampedStart + clampedSpan };
}

const mcSchedule = () => {
  if (mcQueued) return;
  mcQueued = true;
  requestAnimationFrame(() => { mcQueued = false; renderMarketChart(); });
};

/* Entries are sparse (monthly readings), so inspection snaps to
   the nearest entry rather than a step in effect. */
function mcEntryAt(ms) {
  let best = 0;
  let bestDist = Infinity;
  mc.entries.forEach((entry, index) => {
    const dist = Math.abs(entry.t - ms);
    if (dist < bestDist) { bestDist = dist; best = index; }
  });
  return best;
}

/* Axis-label measurement in the .chart-axis-label font (10px Inter),
   the same canvas pattern as the cases/projects label passes. */
let mcMeasureCtx = null;
function mcLabelWidth(text) {
  if (!mcMeasureCtx) mcMeasureCtx = document.createElement('canvas').getContext('2d');
  mcMeasureCtx.font = '11px "JetBrains Mono", monospace'; /* .nft-market-panel .chart-axis-label */
  return mcMeasureCtx.measureText(text).width;
}

/* Y scale from the VISIBLE filtered readings: linear gets ~20%
   headroom rounded up to a clean tick; log guards <= 0 by only
   ever seeing the validated positive series and snaps to whole
   powers of ten. Returns { ticks, yFor } bound to the plot box. */
function mcScale(visible, view) {
  const values = visible.map((entry) => entry.v).filter((v) => Number.isFinite(v) && v > 0);
  const maxV = Math.max(...values);
  const minV = Math.min(...values);
  if (mc.scale === 'log') {
    /* Whole powers bracketing the data itself: $1.51B–$8.54B maps
       to $1B–$10B (~17% headroom), not $100B. */
    let lo = Math.floor(Math.log10(minV));
    let hi = Math.ceil(Math.log10(maxV));
    if (hi <= lo) hi = lo + 1;
    const ticks = [];
    for (let power = lo; power <= hi; power += 1) ticks.push(10 ** power);
    const yFor = (v) => view.top + view.plotH
      - ((Math.log10(Math.max(v, 10 ** lo)) - lo) / (hi - lo)) * view.plotH;
    return { ticks, yFor };
  }
  /* Clean tick whose domain lands closest to max × 1.2 (never
     below max × 1.05): $8.54B → $10.0B ceiling, 2.5B ticks. */
  const target = maxV * 1.2;
  const mag = 10 ** Math.floor(Math.log10(target / 5));
  let step = mag * 10;
  let domainMax = Infinity;
  for (const factor of [1, 2, 2.5, 5, 10]) {
    const candidateStep = mag * factor;
    const candidateDomain = Math.ceil((maxV * 1.05) / candidateStep) * candidateStep;
    if (candidateDomain / candidateStep > 6) continue;
    if (Math.abs(candidateDomain - target) < Math.abs(domainMax - target)) {
      step = candidateStep;
      domainMax = candidateDomain;
    }
  }
  const ticks = [];
  for (let v = 0; v <= domainMax + step * 0.001; v += step) ticks.push(v);
  const yFor = (v) => view.top + view.plotH - (v / domainMax) * view.plotH;
  return { ticks, yFor };
}

const mcDateLabel = (entry) => fmtMs(entry.t);

function renderMarketChart() {
  const host = $('nftMarketChart');
  if (!host || !mc.data) return;
  if (!mc.entries) mcBuildEntries();
  renderMarketFooter();
  if (!mc.entries.length) {
    host.replaceChildren(el('p', { class: 'nftm-empty' },
      'No measured readings for this year in this series.'));
    renderMarketHero();
    return;
  }
  const base = mcBaseWindow();
  if (mc.zoom) mcSetZoom(mc.zoom.t0, mc.zoom.t1 - mc.zoom.t0);
  const t0 = mc.zoom ? mc.zoom.t0 : base.t0;
  const t1 = mc.zoom ? mc.zoom.t1 : base.t1;

  const width = Math.max(300, host.clientWidth || 720);
  const height = width < 560 ? 340 : 400;
  const view = { left: width < 560 ? 46 : 54, right: 18, top: 20, bottom: 30 };
  view.plotH = height - view.top - view.bottom;

  /* Y domain from the visible filtered readings only (dynamic,
     ~20% headroom, clean tick — or whole powers of ten on Log).
     No hardcoded ceiling, nothing plotted outside the plot. */
  const visible = mc.entries.filter((entry) => entry.t >= t0 && entry.t <= t1);
  const scaleSource = visible.length ? visible : mc.entries;
  const { ticks: yTicks, yFor } = mcScale(scaleSource, view);

  /* Left gutter sized from the widest y label in the axis font,
     recomputed every render so it tracks scale/zoom — labels
     never clip at the canvas edge. */
  const widestY = Math.max(...yTicks.map((tick) => mcLabelWidth(fmtUsdShort(tick))));
  view.left = Math.max(width < 560 ? 46 : 54, Math.ceil(widestY) + 14);
  view.plotW = width - view.left - view.right;
  const xFor = (ms) => view.left + ((ms - t0) / (t1 - t0)) * view.plotW;
  const xForEntry = (entry) => xFor(entry.t);
  const yForEntry = (entry) => yFor(entry.v);
  mc.geom = { xFor, yFor, xForEntry, yForEntry, view, width, height, t0, t1 };

  const svg = svgEl('svg', {
    class: 'moment-chart-svg',
    viewBox: `0 0 ${width} ${height}`,
    tabindex: '0',
    'aria-label': 'Total NFT market cap over time. Arrow keys step through readings.',
  });

  for (const tick of yTicks) {
    const y = yFor(tick);
    svg.append(
      svgEl('line', { class: 'chart-grid-line', x1: view.left, x2: width - view.right, y1: y, y2: y }),
      svgEl('text', { class: 'chart-axis-label', x: view.left - 8, y: y + 4, 'text-anchor': 'end' }, fmtUsdShort(tick)),
    );
  }

  /* X grid: year ticks thinned to a minimum centre gap, month ticks
     when the window drops below a year (the Moment model). */
  const yearsSpan = (t1 - t0) / (365.25 * 86_400_000);
  const minGap = width < 560 ? 46 : 64;
  if (yearsSpan >= 1) {
    const pxPerYear = view.plotW / yearsSpan;
    const stepYears = [1, 2, 5, 10, 20].find((candidate) => candidate * pxPerYear >= minGap) || 20;
    const firstYear = new Date(t0).getUTCFullYear();
    const lastYear = new Date(t1).getUTCFullYear();
    for (let year = Math.ceil(firstYear / stepYears) * stepYears; year <= lastYear; year += stepYears) {
      const x = xFor(Date.UTC(year, 0, 1));
      if (x < view.left - 1 || x > view.left + view.plotW + 1) continue;
      /* The label is centre-clamped inside the canvas (round #55);
         the gridline keeps the true position. */
      const label = String(year);
      const half = mcLabelWidth(label) / 2;
      const labelX = Math.min(Math.max(x, half + 2), width - half - 2);
      svg.append(
        svgEl('line', { class: 'chart-grid-line', x1: x, x2: x, y1: view.top, y2: view.top + view.plotH }),
        svgEl('text', { class: 'chart-axis-label', x: labelX, y: height - 8, 'text-anchor': 'middle' }, label),
      );
    }
  } else {
    const monthFmt = new Intl.DateTimeFormat(localeTag(), { month: 'short', timeZone: 'UTC' });
    const pxPerMonth = view.plotW / (yearsSpan * 12);
    const monthStep = Math.max(1, Math.ceil(minGap / pxPerMonth));
    const startDate = new Date(t0);
    let cursor = Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), 1);
    let monthCount = 0;
    while (cursor <= t1) {
      if (cursor >= t0 && monthCount % monthStep === 0) {
        const x = xFor(cursor);
        const date = new Date(cursor);
        const label = date.getUTCMonth() === 0 ? String(date.getUTCFullYear()) : monthFmt.format(date);
        const half = mcLabelWidth(label) / 2;
        const labelX = Math.min(Math.max(x, half + 2), width - half - 2);
        svg.append(
          svgEl('line', { class: 'chart-grid-line', x1: x, x2: x, y1: view.top, y2: view.top + view.plotH }),
          svgEl('text', { class: 'chart-axis-label', x: labelX, y: height - 8, 'text-anchor': 'middle' }, label),
        );
      }
      if (cursor >= t0) monthCount += 1;
      const next = new Date(cursor);
      next.setUTCMonth(next.getUTCMonth() + 1);
      cursor = next.getTime();
    }
  }

  const gradient = svgEl('linearGradient', { id: 'nftm-area-gradient', x1: '0', y1: '0', x2: '0', y2: '1' },
    svgEl('stop', { offset: '0%', class: 'nftm-area-stop-top' }),
    svgEl('stop', { offset: '100%', class: 'nftm-area-stop-bottom' }));
  svg.append(svgEl('defs', {}, gradient,
    svgEl('clipPath', { id: 'nftm-plot-clip' },
      svgEl('rect', { x: view.left, y: view.top, width: view.plotW, height: view.plotH }))));
  const plot = svgEl('g', { 'clip-path': 'url(#nftm-plot-clip)' });

  /* The measured line, extended one point past each window edge
     so it spans the plot at any zoom. dot={false}: no per-reading
     dots — only the active scrub dot and a subtle terminal dot. */
  const readings = mc.entries;
  const inWindow = readings.filter((entry) => entry.t >= t0 && entry.t <= t1);
  if (inWindow.length) {
    const firstIdx = readings.indexOf(inWindow[0]);
    const lastIdx = readings.indexOf(inWindow[inWindow.length - 1]);
    const drawPoints = [
      ...(firstIdx > 0 ? [readings[firstIdx - 1]] : []),
      ...inWindow,
      ...(lastIdx < readings.length - 1 ? [readings[lastIdx + 1]] : []),
    ];
    let line = '';
    drawPoints.forEach((point, index) => {
      line += `${index ? 'L' : 'M'}${xFor(point.t).toFixed(1)} ${yFor(point.v).toFixed(1)}`;
    });
    const areaRight = Math.min(Math.max(xFor(drawPoints[drawPoints.length - 1].t), view.left), view.left + view.plotW);
    const areaLeft = Math.min(Math.max(xFor(drawPoints[0].t), view.left), view.left + view.plotW);
    const area = `${line}L${areaRight.toFixed(1)} ${view.top + view.plotH}L${areaLeft.toFixed(1)} ${view.top + view.plotH}Z`;
    plot.append(
      svgEl('path', { class: 'nftm-area', d: area }),
      svgEl('path', { class: 'moment-line nftm-line', d: line }),
    );
    const terminal = inWindow[inWindow.length - 1];
    plot.append(svgEl('circle', {
      class: 'nftm-terminal-dot', cx: xFor(terminal.t), cy: yFor(terminal.v), r: 3.5,
    }));
  }

  const overlay = svgEl('g', { class: 'nftm-overlay' });
  mc.hoverLayer = svgEl('g', { class: 'moment-hover-layer' });
  overlay.append(mc.hoverLayer);

  /* Pinned entry: ONE vertical dashed guide + active dot. The old
     horizontal guide doubled the gridline near the value. */
  const selected = mc.entries[mc.selected];
  if (selected && selected.t >= t0 && selected.t <= t1) {
    const sx = xForEntry(selected);
    const sy = yForEntry(selected);
    mc.selEls = {
      v: svgEl('line', { class: 'moment-hover-line', x1: sx, x2: sx, y1: view.top, y2: view.top + view.plotH }),
      ring: svgEl('circle', { class: 'peak-sel-ring', cx: sx, cy: sy, r: 11 }),
      dot: svgEl('circle', { class: 'peak-sel-dot', cx: sx, cy: sy, r: 6 }),
    };
    overlay.append(mc.selEls.v, mc.selEls.ring, mc.selEls.dot);
  }
  svg.append(plot, overlay);

  if (mc.entries.length) {
    const svgX = (clientX) => {
      const rect = svg.getBoundingClientRect();
      return (clientX - rect.left) * (mc.geom.width / rect.width);
    };
    const msAtClientX = (clientX) => {
      const geom = mc.geom;
      return geom.t0 + ((svgX(clientX) - geom.view.left) / geom.view.plotW) * (geom.t1 - geom.t0);
    };
    svg.addEventListener('pointerdown', (event) => {
      if (!mc.geom) return;
      try { event.target.setPointerCapture?.(event.pointerId); } catch { /* older engines */ }
      mcPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (mcPointers.size === 1) {
        mcGesture = { moved: false, zoomed: Boolean(mc.zoom), winT0: mc.geom.t0, span: mc.geom.t1 - mc.geom.t0, x0: event.clientX };
      } else if (mcPointers.size === 2) {
        const [a, b] = [...mcPointers.values()];
        mcGesture = {
          pinch: true, moved: true,
          dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
          span: mc.geom.t1 - mc.geom.t0,
          midMs: msAtClientX((a.x + b.x) / 2),
        };
        host.classList.add('is-dragging');
        mc.hoverLayer?.replaceChildren();
      }
    });
    svg.addEventListener('pointermove', (event) => {
      const geom = mc.geom;
      if (!geom) return;
      if (mcPointers.has(event.pointerId)) {
        mcPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      }
      if (mcGesture?.pinch && mcPointers.size === 2) {
        const [a, b] = [...mcPointers.values()];
        const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        const newSpan = mcGesture.span * (mcGesture.dist / dist);
        const frac = Math.min(Math.max((svgX((a.x + b.x) / 2) - geom.view.left) / geom.view.plotW, 0), 1);
        mcSetZoom(mcGesture.midMs - frac * newSpan, newSpan);
        mcSchedule();
        return;
      }
      if (mcGesture && !mcGesture.pinch && mcPointers.size === 1) {
        const dx = event.clientX - mcGesture.x0;
        if (Math.abs(dx) > 4) mcGesture.moved = true;
        if (mcGesture.moved) {
          host.classList.add('is-dragging');
          if (!mcGesture.zoomed) {
            /* Full span: dragging scrubs the pinned reading along
               the line in place (no re-render, so pointer capture
               survives); release commits via endPointer. */
            const index = mcEntryAt(msAtClientX(event.clientX));
            if (index !== mc.selected) {
              mc.selected = index;
              const entry = mc.entries[index];
              const x = geom.xForEntry(entry);
              const y = geom.yForEntry(entry);
              if (mc.selEls) {
                mc.selEls.v.setAttribute('x1', x); mc.selEls.v.setAttribute('x2', x);
                mc.selEls.ring.setAttribute('cx', x); mc.selEls.ring.setAttribute('cy', y);
                mc.selEls.dot.setAttribute('cx', x); mc.selEls.dot.setAttribute('cy', y);
              }
              renderMarketHero(entry);
            }
            return;
          }
          const rect = svg.getBoundingClientRect();
          const dMs = -((dx / rect.width) * geom.width / geom.view.plotW) * mcGesture.span;
          mcSetZoom(mcGesture.winT0 + dMs, mcGesture.span);
          mc.hoverLayer?.replaceChildren();
          mcSchedule();
          return;
        }
      }
      if (event.pointerType === 'touch') return;
      const entry = mc.entries[mcEntryAt(msAtClientX(event.clientX))];
      if (!entry) return;
      const x = geom.xForEntry(entry);
      const y = geom.yForEntry(entry);
      mc.hoverLayer.replaceChildren(
        svgEl('line', {
          class: 'moment-hover-line', x1: x, x2: x,
          y1: geom.view.top, y2: geom.view.top + geom.view.plotH,
        }),
        svgEl('circle', { class: 'moment-hover-dot', cx: x, cy: y, r: 4.5 }),
      );
      renderMarketHero(entry);
    });
    const endPointer = (event) => {
      const finished = mcGesture;
      mcPointers.delete(event.pointerId);
      if (mcPointers.size === 1 && finished?.pinch) {
        const [remaining] = [...mcPointers.values()];
        mcGesture = { moved: true, zoomed: true, winT0: mc.geom.t0, span: mc.geom.t1 - mc.geom.t0, x0: remaining.x };
        return;
      }
      if (mcPointers.size) return;
      mcGesture = null;
      host.classList.remove('is-dragging');
      if (finished?.moved) {
        mcSuppressClick = true;
        setTimeout(() => { mcSuppressClick = false; }, 0);
        if (!finished.zoomed && !finished.pinch) renderMarketChart();
      }
    };
    svg.addEventListener('pointerup', endPointer);
    svg.addEventListener('pointercancel', endPointer);
    svg.addEventListener('pointerleave', () => {
      if (mcPointers.size) return;
      mc.hoverLayer?.replaceChildren();
      renderMarketHero();
    });
    svg.addEventListener('click', (event) => {
      if (mcSuppressClick || !mc.geom) return;
      selectMarketEntry(mcEntryAt(msAtClientX(event.clientX)));
    });
    svg.addEventListener('wheel', (event) => {
      event.preventDefault();
      const geom = mc.geom;
      if (!geom) return;
      const frac = Math.min(Math.max((svgX(event.clientX) - geom.view.left) / geom.view.plotW, 0), 1);
      const span = geom.t1 - geom.t0;
      const centreMs = geom.t0 + frac * span;
      const newSpan = span * Math.exp(event.deltaY * 0.0015);
      mcSetZoom(centreMs - frac * newSpan, newSpan);
      mc.hoverLayer?.replaceChildren();
      mcSchedule();
    }, { passive: false });
    svg.addEventListener('dblclick', () => {
      if (!mc.zoom) return;
      mc.zoom = null;
      renderMarketChart();
    });
    svg.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      const next = mc.selected + (event.key === 'ArrowRight' ? 1 : -1);
      selectMarketEntry(Math.min(Math.max(next, 0), mc.entries.length - 1));
    });
  }

  host.replaceChildren(svg);
  renderMarketHero();
}

function selectMarketEntry(index) {
  if (!mc.entries?.length) return;
  mc.selected = index;
  renderMarketChart();
}

/* Single hero readout (top-left): value + period delta vs the
   first reading of the filtered series + date. Updates live on
   hover/tap/scrub; the old duplicate bottom readout is gone.
   On the 2022 page the hero carries the documented peak itself. */
const mcValueEl = el('strong', { class: 'nftm-hero-value num' });
function renderMarketHero(entryOverride) {
  const host = $('nftmHero');
  if (!host || !mc.data) return;
  const anchor = mc.data.anchor;
  if (!mc.entries?.length) {
    if (!anchor) { host.replaceChildren(); return; }
    setSpeedValue(mcValueEl, `≈${fmtUsd(anchor.totalMarketCapUsd)}`);
    host.replaceChildren(
      mcValueEl,
      el('span', { class: 'nftm-hero-delta is-flat num' }, '—'),
      el('span', { class: 'nftm-hero-date num' }, fmtMs(Date.parse(anchor.date + 'T00:00:00Z'))),
    );
    return;
  }
  const entry = entryOverride || mc.entries[mc.selected] || mc.entries[mc.entries.length - 1];
  /* Delta vs the reading ~1 year before the inspected point (the
     full-history series starts near $0.5M in 2020, so vs-first
     would be a meaningless five-digit percent). Falls back to the
     first reading when the window is shorter than a year. */
  const yearAgo = entry.t - 365 * 86_400_000;
  let first = mc.entries[0];
  for (const candidate of mc.entries) {
    if (candidate.t <= yearAgo) first = candidate;
    else break;
  }
  if (first === entry) first = mc.entries[0];
  const delta = first?.v > 0 && first !== entry ? ((entry.v - first.v) / first.v) * 100 : null;
  setSpeedValue(mcValueEl, fmtUsd(entry.v));
  const deltaText = delta == null ? '—'
    : `${delta > 0 ? '+' : ''}${delta.toFixed(1)}%`;
  host.replaceChildren(
    mcValueEl,
    el('span', {
      class: `nftm-hero-delta num ${delta > 0 ? 'is-up' : delta < 0 ? 'is-down' : 'is-flat'}`,
      title: first ? `vs ${mcDateLabel(first)}` : '',
    }, deltaText),
    el('span', { class: 'nftm-hero-date num' }, mcDateLabel(entry)),
  );
}

/* Compact footer: exact source, Snapshot badge when the latest
   reading is older than 7 days, and the documented 2022 peak as
   metadata text (never a plotted dot). */
function renderMarketFooter() {
  const host = $('nftmFooter');
  if (!host || !mc.data) return;
  /* Snapshot age is about the dataset, not the year window on
     screen — a 2022 page must not badge "Snapshot · Dec 31, 2022". */
  const asOfMs = Date.parse(`${mc.data.asOf || ''}T00:00:00Z`);
  const latestMs = Number.isFinite(asOfMs) ? asOfMs : null;
  const stale = latestMs != null && (Date.now() - latestMs) > 7 * 86_400_000;
  const anchor = mc.data.anchor;
  host.replaceChildren(
    el('span', { class: 'nftm-source' },
      el('img', { class: 'chart-source-logo', src: '/assets/img/sources/coingecko.svg', alt: '', width: 16, height: 16, loading: 'lazy', decoding: 'async', onerror: (e) => e.currentTarget.remove() }),
      el('span', {}, `Source: ${mc.data.provider || '—'}`)),
    stale
      ? el('span', { class: 'nftm-snapshot-badge num' },
        `Snapshot${latestMs ? ` · ${fmtMs(latestMs)}` : ''}`)
      : null,
    anchor
      ? el('span', { class: 'nftm-peak-meta num' },
        `${t('nft.anchorPeak')} · ${fmtMs(Date.parse(`${anchor.date}T00:00:00Z`))} · ${fmtUsdShort(anchor.totalMarketCapUsd)}`)
      : null,
  );
}

/* Linear | Log toggle (static buttons in the card head). */
function bindMarketScaleToggle() {
  document.querySelectorAll('[data-nftm-scale]').forEach((button) => {
    if (button.dataset.bound) return;
    button.dataset.bound = '1';
    button.addEventListener('click', () => {
      mc.scale = button.dataset.nftmScale === 'log' ? 'log' : 'linear';
      document.querySelectorAll('[data-nftm-scale]').forEach((other) => {
        const active = other.dataset.nftmScale === mc.scale;
        other.classList.toggle('is-active', active);
        other.setAttribute('aria-pressed', String(active));
      });
      renderMarketChart();
    });
    const active = button.dataset.nftmScale === mc.scale;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

async function loadMarket() {
  const host = $('nftMarketChart');
  if (!host) return;
  try {
    const response = await fetch('/assets/data/nft-market-cap.json', {
      headers: { accept: 'application/json' },
    });
    if (!response.ok) throw new Error(`Backend HTTP ${response.status}`);
    mc.data = await response.json();
    mc.entries = null;
    bindMarketScaleToggle();
    renderMarketChart();
  } catch (error) {
    console.error(error);
    host.replaceChildren(el('p', { class: 'error' }, error.message));
  }
}

/* ============================================================
   Peak-floor bar chart — the launchpad/projects band model:
   DOM button columns on a translated track, pan + zoom in band
   coordinates, click-to-inspect readout above the stage. Heights
   keep the global domain (max × 1.2) at every zoom, and the label
   pass staggers names across two rows before it ever hides one,
   so two painted labels can never touch.
   ============================================================ */

const fcState = { selected: 0, zoom: null, touched: false };
let fcApplyZoom = null;

let fcMeasureCtx = null;
function fcLabelWidth(text) {
  if (!fcMeasureCtx) fcMeasureCtx = document.createElement('canvas').getContext('2d');
  fcMeasureCtx.font = '12px Inter, sans-serif';
  return fcMeasureCtx.measureText(text).width + 2;
}

/* One full-width ledger row: label left, value + sub-lines stacked
   right-aligned (akk's row format — layout only, same design). */
function fcStat(label, value, subs = []) {
  const subList = (Array.isArray(subs) ? subs : [subs]).filter(Boolean);
  return el('div', { class: 'lp-readout-stat nftf-stat' },
    el('small', { class: 'nftf-stat-label' }, label),
    el('div', { class: 'nftf-stat-value' },
      el('strong', { class: 'num' }, value),
      ...subList,
    ),
  );
}

function renderFloorChart() {
  const host = $('nftFloorChart');
  if (!host) return;
  /* Phone mode below 560px of panel width (the /projects/ pattern,
     rounds #48/#57): the name text under each bar is what collided
     on akk's phone, so the meta carries the collection mark alone;
     the column button keeps the full name as aria-label/title. The
     resize observer in init() rebuilds when the width changes, so
     crossing the breakpoint re-renders in the right mode. */
  const phone = (host.clientWidth || 0) > 0 && host.clientWidth < 560;
  const rows = scopeRows();
  if (!rows.length) {
    host.replaceChildren(el('p', { class: 'empty-state' }, t('common.unavailable')));
    fcApplyZoom = null;
    return;
  }
  const count = rows.length;
  const max = Math.max(...rows.map((row) => row.item.peakFloor?.eth ?? 0));
  const labels = rows.map((row) => row.item.short || row.item.name);

  const header = el('div', { class: 'nftf-head' });
  const columns = [];
  const nameEls = [];

  const select = (index) => {
    fcState.selected = index;
    columns.forEach((column, i) => column.classList.toggle('is-active', i === index));
    const row = rows[index];
    const { item } = row;
    const peakUsd = peakFloorUsdDisplay(item);
    header.replaceChildren(
      el('div', { class: 'nftf-head-id' },
        nftMark(item, 'nftf-head-mark'),
        el('strong', { class: 'nftf-head-name' }, item.name)),
      currentFloorRow(item),
      el('div', { class: 'nftf-peak' },
        el('small', { class: 'nftf-stat-label' }, t('nft.colPeakFloor')),
        el('div', { class: 'nftf-stat-value' },
          el('strong', { class: 'nftf-peak-value num' }, item.peakFloor?.label || '—'),
          peakUsd
            ? el('small', { class: 'nftf-peak-usd num', title: peakUsd.title }, peakUsd.text)
            : null,
          item.peakFloor?.at
            ? el('small', { class: 'nftf-stat-sub num' }, fmtResearchDate(item.peakFloor.at, localeTag()))
            : null,
        ),
      ),
      el('div', { class: 'nftf-head-stats' },
        fcStat(t('nft.colVolume'),
          fmtEthCompact(item.totalVolumeEth, localeTag()) || '—',
          [
            volumeUsdText(item)
              ? el('small', { class: 'nftf-vol-usd num', title: Number.isFinite(ethUsdLive) ? `ETH ${fmtUsdWhole(ethUsdLive)} now` : '' }, volumeUsdText(item))
              : null,
            item.totalVolumeAsOf
              ? el('small', { class: 'nftf-stat-sub num' }, fmtResearchDate(item.totalVolumeAsOf, localeTag()))
              : null,
          ]),
        fcStat(t('nft.colMint'), item.mint),
        fcStat(`${t('nft.colFirst')} ≥ ${row.threshold} ETH`,
          fmtResearchDate(item.thresholdBreak.d, localeTag())),
      ),
    );
  };

  /* --- Pan + zoom, band coordinates (the launchpad model). --- */
  const MIN_ZOOM_BANDS = 3;
  const pointers = new Map();
  let gesture = null;
  let suppressClick = false;
  let applyQueued = false;
  const zoomSpan = () => (fcState.zoom ? fcState.zoom.z1 - fcState.zoom.z0 : count);
  const zoomZ0 = () => (fcState.zoom ? fcState.zoom.z0 : 0);
  const setZoom = (start, span) => {
    const clampedSpan = Math.min(Math.max(span, Math.min(MIN_ZOOM_BANDS, count)), count);
    const clampedStart = Math.min(Math.max(start, 0), count - clampedSpan);
    fcState.zoom = clampedSpan >= count
      ? null
      : { z0: clampedStart, z1: clampedStart + clampedSpan };
  };

  /* Phone preview shows 10 bars on first open (akk, 25 Dec 2026) so
     the row is not cramped; the rest are one horizontal drag away
     (pan/scrub + pinch below), and the header preview follows the
     bar under the finger while dragging. */
  if (phone && !fcState.touched && !fcState.zoom && count > 10) {
    fcState.zoom = { z0: 0, z1: 10 };
  }
  const stage = el('div', { class: `nftf-stage pz-stage${phone ? ' is-phone' : ''}` });
  stage.style.touchAction = 'pan-y'; /* vertical page scroll passes; horizontal drag scrolls bars */
  const track = el('div', { class: 'nftf-track' });
  rows.forEach((row, index) => {
    const nameEl = el('span', { class: 'nftf-bar-name nftf-col-name' }, labels[index]);
    nameEls.push(nameEl);
    const column = el('button', {
      type: 'button', class: 'nftf-bar-col nftf-col',
      'aria-label': row.item.name,
      ...(phone ? { title: row.item.name } : {}),
      onclick: () => { if (!suppressClick) select(index); },
    },
      el('span', { class: 'nftf-bar' },
        el('i', { style: { height: `${((row.item.peakFloor?.eth ?? 0) / (max * 1.2)) * 100}%` } })),
      el('span', { class: 'nftf-bar-meta' },
        el('span', { class: 'nftf-bar-icon' }, nftMark(row.item, 'nftf-bar-mark')),
        nameEl),
    );
    columns.push(column);
    track.append(column);
  });
  stage.append(track);

  const LABEL_STEP = 15;
  const layoutLabels = (width, span, z0) => {
    /* Phone mode paints no names at all (the .is-phone CSS hides
       them), so there is nothing to stagger. */
    if (phone) return;
    const pitch = width / span;
    const rowsRight = [-Infinity, -Infinity];
    nameEls.forEach((nameEl, index) => {
      const cx = (index + 0.5 - z0) * pitch;
      if (!(cx > -pitch / 2 && cx < width + pitch / 2)) {
        nameEl.style.visibility = 'hidden';
        return;
      }
      const w = fcLabelWidth(labels[index]) + 6;
      const left = Math.min(Math.max(cx - w / 2, 0), Math.max(width - w, 0));
      let placedRow = -1;
      for (let r = 0; r < 2; r += 1) {
        if (left >= rowsRight[r] + 4) { placedRow = r; break; }
      }
      if (placedRow < 0) {
        nameEl.style.visibility = 'hidden';
        return;
      }
      rowsRight[placedRow] = left + w;
      nameEl.style.visibility = '';
      nameEl.style.transform = `translate(${(left + w / 2 - cx).toFixed(1)}px, ${placedRow * LABEL_STEP}px)`;
    });
  };

  const applyZoom = () => {
    const span = zoomSpan();
    const z0 = zoomZ0();
    track.style.width = `${(count / span) * 100}%`;
    track.style.transform = `translateX(${-(z0 / count) * 100}%)`;
    const width = stage.clientWidth || 0;
    if (width > 0) layoutLabels(width, span, z0);
  };
  const scheduleApply = () => {
    if (applyQueued) return;
    applyQueued = true;
    requestAnimationFrame(() => { applyQueued = false; applyZoom(); });
  };
  fcApplyZoom = applyZoom;

  const coordAtClientX = (clientX) => {
    const box = stage.getBoundingClientRect();
    return zoomZ0() + (((clientX - box.left) / box.width) * zoomSpan());
  };
  stage.addEventListener('pointerdown', (event) => {
    try { event.target.setPointerCapture?.(event.pointerId); } catch { /* older engines */ }
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 1) {
      gesture = { moved: false, zoomed: Boolean(fcState.zoom), winZ0: zoomZ0(), span: zoomSpan(), x0: event.clientX };
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      gesture = {
        pinch: true, moved: true,
        dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        span: zoomSpan(),
        midCoord: coordAtClientX((a.x + b.x) / 2),
      };
      stage.classList.add('is-dragging');
    }
  });
  stage.addEventListener('pointermove', (event) => {
    if (pointers.has(event.pointerId)) {
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }
    if (gesture?.pinch && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const newSpan = gesture.span * (gesture.dist / dist);
      const box = stage.getBoundingClientRect();
      const frac = Math.min(Math.max(((a.x + b.x) / 2 - box.left) / box.width, 0), 1);
      setZoom(gesture.midCoord - frac * newSpan, newSpan);
      scheduleApply();
      return;
    }
    if (gesture && !gesture.pinch && pointers.size === 1) {
      const dx = event.clientX - gesture.x0;
      if (Math.abs(dx) > 4) gesture.moved = true;
      if (gesture.moved) {
        stage.classList.add('is-dragging');
        fcState.touched = true;
        if (gesture.zoomed) {
          const box = stage.getBoundingClientRect();
          const dCoord = -((dx / box.width) * gesture.span);
          setZoom(gesture.winZ0 + dCoord, gesture.span);
          scheduleApply();
        }
        /* Scroll preview: header follows the bar under the finger
           while dragging, zoomed (scroll) or full span (scrub). */
        const index = Math.min(Math.max(Math.floor(coordAtClientX(event.clientX)), 0), count - 1);
        if (index !== fcState.selected) select(index);
      }
    }
  });
  const endPointer = (event) => {
    const finished = gesture;
    pointers.delete(event.pointerId);
    if (pointers.size === 1 && finished?.pinch) {
      const [remaining] = [...pointers.values()];
      gesture = { moved: true, zoomed: true, winZ0: zoomZ0(), span: zoomSpan(), x0: remaining.x };
      return;
    }
    if (pointers.size) return;
    gesture = null;
    stage.classList.remove('is-dragging');
    if (finished?.moved) {
      suppressClick = true;
      setTimeout(() => { suppressClick = false; }, 0);
    }
  };
  stage.addEventListener('pointerup', endPointer);
  stage.addEventListener('pointercancel', endPointer);
  stage.addEventListener('wheel', (event) => {
    event.preventDefault();
    const box = stage.getBoundingClientRect();
    const frac = Math.min(Math.max((event.clientX - box.left) / box.width, 0), 1);
    const centreCoord = zoomZ0() + frac * zoomSpan();
    const newSpan = zoomSpan() * Math.exp(event.deltaY * 0.0015);
    setZoom(centreCoord - frac * newSpan, newSpan);
    scheduleApply();
  }, { passive: false });
  stage.addEventListener('dblclick', () => {
    if (!fcState.zoom) return;
    fcState.touched = true;
    fcState.zoom = null;
    applyZoom();
  });

  host.replaceChildren(el('div', {}, header, stage,
    el('p', { class: 'nftf-source' },
      el('img', { class: 'chart-source-logo', src: '/assets/img/sources/coingecko.svg', alt: '', width: 16, height: 16, loading: 'lazy', decoding: 'async', onerror: (e) => e.currentTarget.remove() }),
      el('img', { class: 'chart-source-logo', src: '/assets/img/sources/opensea.svg', alt: '', width: 16, height: 16, loading: 'lazy', decoding: 'async', onerror: (e) => e.currentTarget.remove() }),
      el('span', {}, 'Source: CoinGecko NFT API · OpenSea fallback · historical peaks from sourced research'))));
  select(Math.min(fcState.selected, count - 1));
  applyZoom();
}

/* ------------------------------------------------------------ */

function renderTitles() {
  if ($('nftmTitle')) $('nftmTitle').textContent = t('nft.marketCapTitle');
  if ($('nftfTitle')) $('nftfTitle').textContent = t('nft.peakFloorTitle');
  if ($('nftBoardTitle')) $('nftBoardTitle').textContent = t('nft.boardTitle');
}

function render() {
  renderTitles();
  renderYearSwitch();
  renderFloorChart();
  renderBoard();
  renderUpdates();
  if (mc.data) renderMarketChart();
}

function init() {
  render();
  loadMarket();
  loadEthUsd();
  loadLiveFloors();
  let resizeTimer;
  let floorWidth = $('nftFloorChart')?.clientWidth || 0;
  const observer = new ResizeObserver(() => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (mc.data) renderMarketChart();
      /* The floor chart's phone mode depends on its width; rebuild
         when the width actually changes (selection + zoom live in
         fcState and are restored), otherwise just re-apply zoom. */
      const width = $('nftFloorChart')?.clientWidth || 0;
      if (Math.abs(width - floorWidth) > 1) {
        floorWidth = width;
        renderFloorChart();
      } else {
        fcApplyZoom?.();
      }
    }, 80);
  });
  if ($('nftMarketChart')) observer.observe($('nftMarketChart'));
  if ($('nftFloorChart')) observer.observe($('nftFloorChart'));
  window.addEventListener('localechange', render);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
