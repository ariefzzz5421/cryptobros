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
   CoinGecko capture set in assets/data/nft-market-cap.json. No live
   floor is fetched here. The one live number is the ETH/USD spot
   price, used only for the parenthesised ≈$ estimate under Total
   volume (akk's order, 25 Dec 2026) — labelled an estimate, never
   blended into the historical ETH figures.
   ============================================================ */

import { NFT_CASES, NFT_UPDATES } from './nft-config.js';
import { CONFIRMED_NFT_2026 } from './nft-2026-config.js';
import { fmtEthCompact, fmtMonth, fmtResearchDate } from './nft-data.js';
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
   hover cursor, click-to-inspect) over the archived CoinGecko
   capture series. The points are irregular point-in-time readings,
   roughly monthly; the line joins readings, it never interpolates
   values between them.

   The Apr 2022 boom peak (~$17B, two converging sources, recorded
   in the data file) renders as an ISOLATED hollow anchor: no line
   or area crosses the unmeasured 2022→2024 gap to reach it. The
   y-domain is the measured series' own, so on the hub the anchor
   pins to the plot's top edge at its true x with a dashed
   drop-line to the axis; on the 2022 year page it stands alone in
   its own domain — there is nothing verified to draw around it.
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
  if (PAGE_YEAR === 'all') return 'hub';
  if (PAGE_YEAR === '2022') return 'anchor';
  return 'window';
}

function mcBuildEntries() {
  const points = (mc.data?.points || []).map((point) => ({
    t: Date.parse(`${point.date}T00:00:00Z`),
    v: point.totalMarketCapUsd,
    anchor: false,
  }));
  const anchor = mc.data?.anchor
    ? {
      t: Date.parse(`${mc.data.anchor.date}-01T00:00:00Z`),
      v: mc.data.anchor.totalMarketCapUsd,
      anchor: true,
    }
    : null;
  mc.mode = mcMode();
  if (mc.mode === 'hub') {
    mc.entries = [...points, ...(anchor ? [anchor] : [])].sort((a, b) => a.t - b.t);
  } else if (mc.mode === 'anchor') {
    mc.entries = anchor ? [anchor] : [];
  } else {
    const year = Number(PAGE_YEAR);
    mc.entries = points.filter((point) => new Date(point.t).getUTCFullYear() === year);
  }
  mc.selected = mc.entries.length - 1;
}

function mcBaseWindow() {
  if (mc.mode === 'anchor') {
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
  mcMeasureCtx.font = '12px Inter, Geist, sans-serif'; /* .chart-shadcn .chart-axis-label is 12px */
  return mcMeasureCtx.measureText(text).width;
}

function mcLinearTicks(domainMax) {
  const mag = 10 ** Math.floor(Math.log10(domainMax / 4));
  let step = mag * 10;
  for (const factor of [1, 2, 2.5, 5, 10]) {
    if (domainMax / (mag * factor) <= 6) { step = mag * factor; break; }
  }
  const ticks = [];
  for (let v = 0; v <= domainMax + step * 0.001; v += step) ticks.push(v);
  return ticks;
}

const mcDateLabel = (entry) => (entry.anchor
  ? fmtMonth(mc.data.anchor.date, localeTag())
  : fmtMs(entry.t));

function renderMarketChart() {
  const host = $('nftMarketChart');
  if (!host || !mc.data) return;
  if (!mc.entries) mcBuildEntries();
  if (!mc.entries.length) return;
  const base = mcBaseWindow();
  if (mc.zoom) mcSetZoom(mc.zoom.t0, mc.zoom.t1 - mc.zoom.t0);
  const t0 = mc.zoom ? mc.zoom.t0 : base.t0;
  const t1 = mc.zoom ? mc.zoom.t1 : base.t1;

  const width = Math.max(300, host.clientWidth || 720);
  const height = width < 560 ? 340 : 400;
  const view = { left: width < 560 ? 46 : 54, right: 18, top: 20, bottom: 30 };
  view.plotH = height - view.top - view.bottom;

  /* Round #57: the y-domain comes from the MEASURED series only.
     The documented 2022 anchor (~$17B) used to set the scale and
     squash the readings into the bottom third of the plot; it now
     renders pinned at the top edge instead (below). On the 2022
     page the anchor stands alone and keeps its own domain. */
  const measured = mc.entries.filter((entry) => !entry.anchor);
  const maxV = measured.length
    ? Math.max(...measured.map((entry) => entry.v))
    : Math.max(...mc.entries.map((entry) => entry.v));
  const domainMax = maxV * 1.2;
  const yFor = (v) => view.top + view.plotH - (v / domainMax) * view.plotH;

  /* Round #57 (the round-#55 pattern): the left gutter is sized at
     render time from the widest y label at the current scale,
     measured in the axis font — the old fixed 46/54px gutter
     clipped "$20.0B" to "20.0" on phones whose font metrics run
     wider than the constants were tuned on. Recomputed on every
     render, so it tracks zoom. */
  const yTicks = mcLinearTicks(domainMax);
  const widestY = Math.max(...yTicks.map((tick) => mcLabelWidth(fmtUsdShort(tick))));
  view.left = Math.max(width < 560 ? 46 : 54, Math.ceil(widestY) + 14);
  view.plotW = width - view.left - view.right;
  const xFor = (ms) => view.left + ((ms - t0) / (t1 - t0)) * view.plotW;

  /* Entry positions: a reading sits at its scaled point; the hub
     anchor keeps its true x (clamped inside the plot, as before)
     but pins to the top edge, since its value is far above the
     measured domain. */
  const xForEntry = (entry) => (entry.anchor
    ? Math.min(Math.max(xFor(entry.t), view.left + 26), view.left + view.plotW - 26)
    : xFor(entry.t));
  const yForEntry = (entry) => (entry.anchor && mc.mode === 'hub' ? view.top : yFor(entry.v));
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

  svg.append(svgEl('defs', {},
    svgEl('clipPath', { id: 'nftm-plot-clip' },
      svgEl('rect', { x: view.left, y: view.top, width: view.plotW, height: view.plotH }))));
  const plot = svgEl('g', { 'clip-path': 'url(#nftm-plot-clip)' });

  /* The measured line: readings only, extended one point past each
     window edge so it spans the plot at any zoom. The anchor is
     never a vertex — nothing connects across the gap. */
  const readings = mc.entries.filter((entry) => !entry.anchor);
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
      svgEl('path', { class: 'moment-area', d: area }),
      svgEl('path', { class: 'moment-line', d: line }),
    );
    for (const point of inWindow) {
      plot.append(svgEl('circle', { class: 'nftm-point', cx: xFor(point.t), cy: yFor(point.v), r: 3 }));
    }
  }

  /* The isolated anchor: hollow marker at its true x, standing in
     the unmeasured gap on the hub and alone on the 2022 page. On
     the hub its value is far above the measured domain, so the
     marker pins to the plot's top edge with a short upward tick;
     a dashed drop-line runs from the marker down to the x-axis,
     and the value label sits beside the marker (above it would
     leave the canvas). On the 2022 page it keeps its own scaled
     position, with the same drop-line. Tapping the chart near it
     pins it like any reading (nearest-entry selection). */
  const overlay = svgEl('g', { class: 'nftm-overlay' });
  const anchorEntry = mc.entries.find((entry) => entry.anchor);
  if (anchorEntry && anchorEntry.t >= t0 && anchorEntry.t <= t1) {
    const ax = xForEntry(anchorEntry);
    const ay = yForEntry(anchorEntry);
    const labelOnLeft = ax > view.left + view.plotW - 90;
    overlay.append(
      svgEl('line', { class: 'nftm-anchor-drop', x1: ax, x2: ax, y1: ay, y2: view.top + view.plotH }),
      ...(mc.mode === 'hub'
        ? [svgEl('line', { class: 'nftm-anchor-tick', x1: ax, x2: ax, y1: view.top - 6, y2: view.top })]
        : []),
      svgEl('circle', { class: 'nftm-anchor-ring', cx: ax, cy: ay, r: 10 }),
      svgEl('circle', { class: 'nftm-anchor-dot', cx: ax, cy: ay, r: 5.5 }),
      svgEl('text', {
        class: 'nftm-anchor-label',
        x: labelOnLeft ? ax - 15 : ax + 15,
        y: mc.mode === 'hub' ? ay + 28 : ay + 4,
        'text-anchor': labelOnLeft ? 'end' : 'start',
      }, fmtUsdShort(anchorEntry.v)),
    );
  }

  mc.hoverLayer = svgEl('g', { class: 'moment-hover-layer' });
  overlay.append(mc.hoverLayer);

  /* The pinned entry's crosshair + marker, when it sits inside the
     window: dashed guides (the Moment cursor's styling) run from
     the point down to the x-axis and across to the y-axis, so the
     pinned value reads against both axes. Recomputed on every
     render, so they track pan/zoom. The anchor's drop-line already
     serves as its vertical guide, so it gets the marker alone. */
  const selected = mc.entries[mc.selected];
  if (selected && selected.t >= t0 && selected.t <= t1) {
    const sx = xForEntry(selected);
    const sy = yForEntry(selected);
    mc.selEls = {
      v: svgEl('line', { class: 'moment-hover-line', x1: sx, x2: sx, y1: view.top, y2: view.top + view.plotH }),
      h: svgEl('line', { class: 'moment-hover-line', x1: view.left, x2: sx, y1: sy, y2: sy }),
      ring: svgEl('circle', { class: 'peak-sel-ring', cx: sx, cy: sy, r: 11 }),
      dot: svgEl('circle', { class: 'peak-sel-dot', cx: sx, cy: sy, r: 6 }),
    };
    if (selected.anchor) { mc.selEls.v.style.display = 'none'; mc.selEls.h.style.display = 'none'; }
    overlay.append(mc.selEls.v, mc.selEls.h, mc.selEls.ring, mc.selEls.dot);
  }
  svg.append(plot, overlay);

  if (mc.mode !== 'anchor') {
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
                mc.selEls.h.setAttribute('x2', x);
                mc.selEls.h.setAttribute('y1', y); mc.selEls.h.setAttribute('y2', y);
                mc.selEls.v.style.display = entry.anchor ? 'none' : '';
                mc.selEls.h.style.display = entry.anchor ? 'none' : '';
                mc.selEls.ring.setAttribute('cx', x); mc.selEls.ring.setAttribute('cy', y);
                mc.selEls.dot.setAttribute('cx', x); mc.selEls.dot.setAttribute('cy', y);
              }
              mcSyncCursor();
              renderMarketReadout();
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
      /* Dashed crosshair: vertical at the entry's x, horizontal
         from the point across to the y-axis (the anchor's y is the
         top edge itself, so it gets the vertical alone). */
      mc.hoverLayer.replaceChildren(
        svgEl('line', {
          class: 'moment-hover-line', x1: x, x2: x,
          y1: geom.view.top, y2: geom.view.top + geom.view.plotH,
        }),
        ...(entry.anchor ? [] : [svgEl('line', {
          class: 'moment-hover-line', x1: geom.view.left, x2: x, y1: y, y2: y,
        })]),
        svgEl('circle', { class: 'moment-hover-dot', cx: x, cy: y, r: 4.5 }),
      );
      $('nftmCursor').textContent = `${mcDateLabel(entry)} · ${fmtUsd(entry.v)}`;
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
      mcSyncCursor();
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

  if (mc.mode === 'anchor') {
    /* No pan/zoom on the 2022 page — the anchor stands alone — but
       it stays tappable: a tap re-pins it and refreshes its readout. */
    svg.addEventListener('click', () => selectMarketEntry(0));
  }

  host.replaceChildren(svg);
  mcSyncCursor();
  renderMarketReadout();
}

function mcSyncCursor() {
  const cursor = $('nftmCursor');
  if (!cursor || !mc.entries) return;
  const entry = mc.entries[mc.selected];
  cursor.textContent = entry ? `${mcDateLabel(entry)} · ${fmtUsd(entry.v)}` : '';
}

function selectMarketEntry(index) {
  if (!mc.entries) return;
  mc.selected = index;
  renderMarketChart();
}

/* v12 §6.3: the readout's market-cap value is a speed counter; the
   element persists across selections so the reels roll between
   readings. */
const mcValueEl = el('strong', { class: 'num peak-readout-value' });

function renderMarketReadout() {
  const host = $('nftmReadout');
  if (!host || !mc.entries) return;
  const entry = mc.entries[mc.selected];
  if (!entry) { host.replaceChildren(); return; }
  setSpeedValue(mcValueEl, fmtUsd(entry.v));
  host.replaceChildren(
    el('span', { class: 'peak-readout-main' },
      el('strong', {}, mcDateLabel(entry)),
    ),
    el('span', { class: 'peak-readout-stats' },
      mcValueEl,
      entry.anchor ? el('span', {}, ` · ${t('nft.anchorPeak')}`) : null,
    ),
  );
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

function fcStat(label, value, sub = '') {
  return el('div', { class: 'lp-readout-stat nftf-stat' },
    el('small', {}, label),
    el('strong', { class: 'num' }, value),
    sub ? el('small', {}, sub) : null,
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
    const peakUsd = peakFloorUsdText(item);
    header.replaceChildren(
      el('div', { class: 'nftf-head-id' },
        nftMark(item, 'nftf-head-mark'),
        el('strong', { class: 'nftf-head-name' }, item.name)),
      el('div', { class: 'nftf-peak' },
        el('div', { class: 'nftf-peak-top' },
          el('small', { class: 'nftf-stat-label' }, t('nft.colPeakFloor')),
          item.peakFloor?.at
            ? el('small', { class: 'nftf-peak-date num' }, fmtResearchDate(item.peakFloor.at, localeTag()))
            : null,
        ),
        el('strong', { class: 'nftf-peak-value num' }, item.peakFloor?.label || '—',
          peakUsd ? el('span', { class: 'nft-peak-usd' }, ` · ${peakUsd.replace(/^\(|\)$/g, '')}`) : null),
      ),
      el('div', { class: 'nftf-head-stats' },
        el('div', { class: 'lp-readout-stat nftf-stat' },
          el('small', {}, t('nft.colVolume')),
          el('strong', { class: 'num' }, fmtEthCompact(item.totalVolumeEth, localeTag()) || '—'),
          volumeUsdText(item)
            ? el('small', { class: 'nftf-vol-usd num', title: Number.isFinite(ethUsdLive) ? `ETH ${fmtUsdWhole(ethUsdLive)} now` : '' }, volumeUsdText(item))
            : null,
          item.totalVolumeAsOf ? el('small', {}, fmtResearchDate(item.totalVolumeAsOf, localeTag())) : null,
        ),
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

  if (phone && !fcState.touched && !fcState.zoom && count > 12) {
    fcState.zoom = { z0: 0, z1: 12 };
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

  host.replaceChildren(el('div', {}, header, stage));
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
