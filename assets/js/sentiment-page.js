/* Sentiment page (rounds #72–#73): the sector dashboard. Eleven
 * crypto sectors — stablecoins, DeFi, real-world assets, privacy,
 * perp DEX, memecoins, AI, DePIN, launchpads, prediction markets,
 * trading bots (rounds #72–#73 built the first six, round #79 the
 * rest) — each with a baked total-market-cap series
 * (assets/data/sector-sentiment.json, researched from DeFiLlama
 * month-end totals and CoinGecko category prints; see the file's
 * $comment for provenance) and its leading projects ranked by
 * current market cap.
 *
 * The chart is the Moment chart's interaction model — time axis at
 * true point positions, wheel/pinch zoom, double-click reset, linear
 * and log scales — with the combined-peak chart's drag-scrub (round
 * #69): at full span a drag moves the inspection point along the
 * series and the readout follows live. Round #79: when zoomed, a
 * drag PANS the window instead (the inspection point stays on its
 * date), and toolbar buttons zoom in / out / reset beside the
 * scale toggle. The y gutter is measured from the widest painted
 * label (rounds #55/#69), and ticks drop a trailing ".0".
 *
 * Round #73: each sector carries its own colour (line, area, live
 * tag, bars) and a Lucide-style icon (select face, panel titles,
 * comparison rows). A live value tag rides the chart's left edge,
 * glued to the inspected point (the round-#71 peak-tag pattern). A
 * comparison panel above the chart ranks all eleven sectors by
 * latest total; clicking a row switches the sector everywhere.
 * DeFi's and Trading Bot's shareBasis is "none" — CoinGecko's
 * headline total for those categories is narrower than its member
 * list, so their players show no share % (see the bake's notes).
 *
 * Round #77: the page opens in ALL mode — every sector's series on
 * one chart, one line per sector in its own colour, with legend
 * chips (icon + name + colour mark) that toggle lines on and off.
 * Inspection is a date, not a point: each visible line is quoted at
 * its latest point at or before the date (step semantics, matching
 * the sparse archive series), the bottom readout lists every
 * visible sector's value, and the KPIs become the combined total,
 * the largest sector, and the sector count. The players panel is
 * single-sector only and hides in All mode. Single-sector mode is
 * unchanged. */

import { el, fmtUsd, fmtUsdShort } from './utils.js';
import { setSpeedValue } from './speed-counter.js';
import { localeTag, t } from './i18n.js';
import { selectBox } from './select-box.js';

const $ = (id) => document.getElementById(id);

const svgEl = (tag, attrs = {}, ...children) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value != null) node.setAttribute(key, String(value));
  }
  node.append(...children);
  return node;
};

const ALL_ID = 'all';

const SECTOR_KEY = {
  all: 'sector.all',
  stablecoin: 'sector.stablecoin',
  defi: 'sector.defi',
  rwa: 'sector.rwa',
  privacy: 'sector.privacy',
  perpdex: 'sector.perpdex',
  memecoin: 'sector.memecoin',
  ai: 'sector.ai',
  depin: 'sector.depin',
  launchpad: 'sector.launchpad',
  neobank: 'sector.neobank',
  prediction: 'sector.prediction',
  tradingbot: 'sector.tradingbot',
};

/* One Lucide-style glyph per sector (24×24, stroke geometry in the
   select-box icon style). The native <select> renders its dropdown
   options as plain text (OS-drawn), so the icon lives on the select
   box's face — a page-local swap of the box's leading svg, scoped to
   this page's select instance only — and beside the panel titles
   and comparison rows. */
const SECTOR_ICON_PATHS = {
  /* lucide circle-dollar-sign */
  stablecoin: '<circle cx="12" cy="12" r="10"></circle><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"></path><path d="M12 18V6"></path>',
  /* lucide layers */
  defi: '<path d="m12 2 10 5-10 5L2 7l10-5Z"></path><path d="m2 17 10 5 10-5"></path><path d="m2 12 10 5 10-5"></path>',
  /* lucide landmark */
  rwa: '<path d="M3 22h18"></path><path d="M6 18v-7"></path><path d="M10 18v-7"></path><path d="M14 18v-7"></path><path d="M18 18v-7"></path><path d="M12 2l9 5H3l9-5Z"></path>',
  /* lucide dog */
  memecoin: '<path d="M11.25 16.25h1.5L12 17z"></path><path d="M16 14v.5"></path><path d="M8 15h.01"></path><path d="M4.42 11.247A13.152 13.152 0 0 0 4 14.556C4 18.728 7.582 21 12 21s8-2.272 8-6.444a11.702 11.702 0 0 0-.493-3.309"></path><path d="M12 3c-2.167 0-3.843.744-4.946 1.83A6.97 6.97 0 0 0 5.335 7.803C4.39 9.332 4 11.045 4 12c0 .446.033.885.09 1.31A2 2 0 0 0 6 15a2 2 0 0 0 2-2V9.328A3.333 3.333 0 0 1 10 6.962C10.996 6.32 11.478 6 12 6c.522 0 1.004.32 2 .962a3.333 3.333 0 0 1 2 3.366V13a2 2 0 0 0 2 2 2 2 0 0 0 1.91-1.69c.057-.425.09-.864.09-1.31 0-.955-.39-2.668-1.335-4.197A6.969 6.969 0 0 0 16.946 4.83C15.843 3.744 14.167 3 12 3Z"></path>',
  /* lucide cpu */
  ai: '<rect x="4" y="4" width="16" height="16" rx="2"></rect><rect x="9" y="9" width="6" height="6"></rect><path d="M15 2v2"></path><path d="M15 20v2"></path><path d="M2 15h2"></path><path d="M2 9h2"></path><path d="M20 15h2"></path><path d="M20 9h2"></path><path d="M9 2v2"></path><path d="M9 20v2"></path>',
  /* lucide radio-tower */
  depin: '<path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"></path><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"></path><circle cx="12" cy="12" r="2"></circle><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"></path><path d="M19.1 4.9C23 8.8 23 15.2 19.1 19.1"></path><path d="m9 22 3-8 3 8"></path><path d="M9.8 18h4.4"></path>',
  /* lucide eye-off */
  privacy: '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"></path><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"></path><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"></path><path d="m2 2 20 20"></path>',
  /* lucide arrow-up-down */
  perpdex: '<path d="m21 16-4 4-4-4"></path><path d="M17 20V4"></path><path d="m3 8 4-4 4 4"></path><path d="M7 4v16"></path>',
  /* lucide rocket */
  launchpad: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"></path><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"></path><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"></path><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"></path>',
  /* lucide credit-card */
  neobank: '<rect width="20" height="14" x="2" y="5" rx="2"></rect><line x1="2" x2="22" y1="10" y2="10"></line>',
  /* lucide bot */
  tradingbot: '<path d="M12 8V4H8"></path><rect width="16" height="12" x="4" y="8" rx="2"></rect><path d="M2 14h2"></path><path d="M20 14h2"></path><path d="M15 13v2"></path><path d="M9 13v2"></path>',
  /* lucide target */
  prediction: '<circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="6"></circle><circle cx="12" cy="12" r="2"></circle>',
};

function sectorIconSvg(id) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = SECTOR_ICON_PATHS[id] || '';
  return svg;
}

/* The All-sectors glyph: a 2×2 grid of squares filled with the
   first four sectors' colours. The rects carry their own fill and
   stroke attributes, which override the stroke styling the select
   face and the title icon inherit — so the one glyph paints in
   colour everywhere the single-sector glyphs paint in currentColor. */
function allIconContent() {
  const colors = state.order.slice(0, 4)
    .map((id) => state.sectors?.get(id)?.color || 'currentColor');
  const cells = [[3, 3], [13, 3], [3, 13], [13, 13]];
  return cells.map(([x, y], index) => `<rect x="${x}" y="${y}" width="8" height="8" rx="2" fill="${colors[index]}" stroke="none"></rect>`).join('');
}

function allIconSvg() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = allIconContent();
  return svg;
}

const sectorColor = () => sector()?.color || 'var(--chart-1)';
const showsShare = () => sector()?.shareBasis !== 'none';

const state = {
  sectors: null, // Map id -> { points: [{t, v}], players: [...] }
  order: [],
  sectorId: ALL_ID, // the page opens in All mode (round #77)
  scale: 'linear', // 'linear' | 'log'
  zoom: null, // null | { t0, t1 } inside the base window
  selected: 0, // index into the current sector's points (single mode)
  allSelected: null, // inspection timestamp in All mode; null = latest
  hidden: new Set(), // sector ids whose All-mode line is toggled off
  playerSel: null, // coingeckoId of the inspected player row
  geom: null,
  hoverLayer: null,
};

const sector = () => state.sectors?.get(state.sectorId) || null;
const points = () => sector()?.points || [];
const allMode = () => state.sectorId === ALL_ID;

/* The series the chart draws: the one sector in single mode, or
   every sector whose legend chip is on in All mode, in bake order. */
function visibleSeries() {
  if (!state.sectors) return [];
  if (!allMode()) {
    const entry = sector();
    return entry ? [{ id: state.sectorId, color: entry.color, points: entry.points }] : [];
  }
  return state.order
    .filter((id) => !state.hidden.has(id))
    .map((id) => {
      const entry = state.sectors.get(id);
      return entry ? { id, color: entry.color, points: entry.points } : null;
    })
    .filter((entry) => entry && entry.points.length);
}

/* Step lookup for the sparse archive series: the value in effect
   at a date is the latest point at or before it — null before the
   series starts (RWA and DePIN have no 2020–2022 values). */
function stepPoint(pts, ms) {
  let lo = 0;
  let hi = pts.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (pts[mid].t <= ms) { found = mid; lo = mid + 1; } else { hi = mid - 1; }
  }
  return found >= 0 ? pts[found] : null;
}

/* The timestamp the inspection describes: the selected point in
   single mode, the scrubbed date (or the latest date) in All mode. */
function inspectionMs() {
  if (allMode()) return state.allSelected ?? baseWindowMs().t1;
  const point = points()[state.selected];
  return point ? point.t : 0;
}

const fmtDate = (ms) => new Intl.DateTimeFormat(localeTag(), {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
}).format(new Date(ms));

const fmtMonthYear = (ms) => new Intl.DateTimeFormat(localeTag(), {
  month: 'short', year: 'numeric', timeZone: 'UTC',
}).format(new Date(ms));

/* Axis ticks drop a trailing ".0": "$300B", never "$300.0B" (the
   combined-peak chart's fmtPeakTick rule). */
const fmtTick = (v) => fmtUsdShort(v).replace(/[.,]0([A-Z])$/, '$1');

/* Axis-label measurement in the font the labels actually paint in:
   .chart-axis-label takes its family from --font and the .chart-shadcn
   wrapper raises the size to 12px (the round-#69 lesson — measuring
   at the base 10px clipped the leading "$" on phones). */
let measureCtx = null;
function labelWidth(text) {
  if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d');
  measureCtx.font = '12px Inter, Geist, "Segoe UI", sans-serif';
  return measureCtx.measureText(text).width;
}

/* The point nearest a timestamp — inspection quotes the point the
   chart actually plots, never an interpolated value. */
function nearestIndex(ms) {
  const pts = points();
  let lo = 0;
  let hi = pts.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (pts[mid].t <= ms) lo = mid; else hi = mid;
  }
  return ms - pts[lo].t <= pts[hi].t - ms ? lo : hi;
}

/* Pan + zoom window, the Moment/peak model: state.zoom holds the
   window in ms; null is the sector's full span. */
const MIN_SPAN = 180 * 86_400_000;
const pointers = new Map();
let gesture = null;
let suppressClick = false;
let drawQueued = false;

function baseWindowMs() {
  if (allMode()) {
    /* The union of the visible series: the earliest first point to
       the latest last point. */
    const series = visibleSeries();
    let t0 = Infinity;
    let t1 = -Infinity;
    for (const entry of series) {
      t0 = Math.min(t0, entry.points[0].t);
      t1 = Math.max(t1, entry.points[entry.points.length - 1].t);
    }
    return { t0, t1 };
  }
  const pts = points();
  return { t0: pts[0].t, t1: pts[pts.length - 1].t };
}

function setZoom(start, span) {
  const base = baseWindowMs();
  const fullSpan = base.t1 - base.t0;
  const clampedSpan = Math.min(Math.max(span, Math.min(MIN_SPAN, fullSpan)), fullSpan);
  const clampedStart = Math.min(Math.max(start, base.t0), base.t1 - clampedSpan);
  state.zoom = clampedSpan >= fullSpan
    ? null
    : { t0: clampedStart, t1: clampedStart + clampedSpan };
}

const scheduleRender = () => {
  if (drawQueued) return;
  drawQueued = true;
  requestAnimationFrame(() => { drawQueued = false; renderChart(); });
};

/* Round #79 toolbar zoom buttons: zoom in halves the span, zoom
   out doubles it — both around the inspection point (the window
   centre when the inspection sits outside the window), clamped by
   setZoom to the same span limits as wheel/pinch. Reset restores
   the full span. All three ride the one state.zoom model. */
function zoomBy(factor) {
  if (!state.sectors) return;
  const base = baseWindowMs();
  const cur = state.zoom || base;
  const span = cur.t1 - cur.t0;
  let anchor = inspectionMs();
  if (anchor < cur.t0 || anchor > cur.t1) anchor = cur.t0 + span / 2;
  const frac = span > 0 ? (anchor - cur.t0) / span : 0.5;
  setZoom(anchor - frac * (span * factor), span * factor);
  renderChart();
}

function resetZoom() {
  if (!state.zoom) return;
  state.zoom = null;
  renderChart();
}

function linearTicks(domainMax) {
  const mag = 10 ** Math.floor(Math.log10(domainMax / 4));
  let step = mag * 10;
  for (const factor of [1, 2, 2.5, 5, 10]) {
    if (domainMax / (mag * factor) <= 6) { step = mag * factor; break; }
  }
  const ticks = [];
  for (let v = 0; v <= domainMax + step * 0.001; v += step) ticks.push(v);
  return ticks;
}

function logTicks(lo, hi) {
  const collect = (factors) => {
    const ticks = [];
    for (let k = Math.floor(Math.log10(lo)); k <= Math.ceil(Math.log10(hi)); k++) {
      for (const factor of factors) {
        const v = factor * 10 ** k;
        if (v >= lo && v <= hi) ticks.push(v);
      }
    }
    return ticks;
  };
  const full = collect([1, 2, 5]);
  return full.length > 9 ? collect([1, 5]) : full;
}

function renderChart() {
  const host = $('sectorChart');
  if (!host || !state.sectors) return;
  const series = visibleSeries();
  if (!series.length) return;
  const base = baseWindowMs();
  if (state.zoom) setZoom(state.zoom.t0, state.zoom.t1 - state.zoom.t0);
  const t0 = state.zoom ? state.zoom.t0 : base.t0;
  const t1 = state.zoom ? state.zoom.t1 : base.t1;

  const width = Math.max(300, host.clientWidth || 720);
  const height = width < 560 ? 340 : 400;
  const view = {
    left: 0, // measured from the y labels below, before any x maths
    right: 16,
    top: 14,
    bottom: 30,
  };
  view.plotH = height - view.top - view.bottom;

  /* Per-series window points drive the y domain and the hover
     geometry; draw points add the nearest point outside each edge
     so the curve spans the full plot width, clipped to the plot
     rect. Points sit at their true time positions — the
     archive-print series are not evenly spaced. A series with no
     point inside the window still crosses it when it has points on
     both sides: the bracketing pair is drawn so its line spans the
     plot (its domain contribution falls back to that pair). */
  const drawn = series.map((entry) => {
    const pts = entry.points;
    const win = pts.filter((point) => point.t >= t0 && point.t <= t1);
    let draw = [];
    if (win.length) {
      const firstIdx = pts.indexOf(win[0]);
      const lastIdx = pts.indexOf(win[win.length - 1]);
      draw = [
        ...(firstIdx > 0 ? [pts[firstIdx - 1]] : []),
        ...win,
        ...(lastIdx < pts.length - 1 ? [pts[lastIdx + 1]] : []),
      ];
    } else {
      let before = null;
      for (let i = pts.length - 1; i >= 0; i -= 1) {
        if (pts[i].t < t0) { before = pts[i]; break; }
      }
      const after = pts.find((point) => point.t > t1) || null;
      if (before && after) draw = [before, after];
    }
    return { ...entry, win, draw };
  });

  const values = drawn
    .flatMap((entry) => (entry.win.length ? entry.win : entry.draw))
    .map((point) => point.v);
  if (!values.length) return;
  const maxV = Math.max(...values);
  const minV = Math.min(...values);
  let yFor;
  let yTicks;
  if (state.scale === 'log') {
    const logLo = Math.log10(minV * 0.7);
    const logHi = Math.log10(maxV * 1.35);
    yFor = (v) => view.top + view.plotH
      - ((Math.log10(Math.max(v, minV * 0.7)) - logLo) / (logHi - logLo)) * view.plotH;
    yTicks = logTicks(minV * 0.7, maxV * 1.35);
  } else {
    /* v8 §5: the domain keeps ≥18% headroom above the series peak. */
    const domainMax = maxV * 1.2;
    yFor = (v) => view.top + view.plotH - (v / domainMax) * view.plotH;
    yTicks = linearTicks(domainMax);
  }

  /* The left gutter is sized from the widest y label at the current
     scale, measured in the painted axis font (rounds #55/#69): the
     label ends 8px left of the plot edge, so the gutter holds the
     label + that offset + a small outer margin, and never shrinks
     below the old fixed constants. init() re-renders once on
     document.fonts.ready so a late webfont can't leave the gutter
     sized for fallback metrics. */
  const widestY = Math.max(...yTicks.map((tick) => labelWidth(fmtTick(tick))));
  view.left = Math.max(width < 560 ? 46 : 54, Math.ceil(widestY) + 12);
  view.plotW = width - view.left - view.right;
  const xFor = (ms) => view.left + ((ms - t0) / (t1 - t0)) * view.plotW;
  state.geom = {
    points: allMode() ? [] : (drawn[0]?.win || []),
    series: drawn,
    xFor, yFor, view, width, height, t0, t1,
  };

  const svg = svgEl('svg', {
    class: 'moment-chart-svg',
    viewBox: `0 0 ${width} ${height}`,
    tabindex: '0',
    'aria-label': `${t(SECTOR_KEY[state.sectorId])} total market cap history. Arrow keys step through the series.`,
  });

  /* Y grid: dashed lines with compact $ labels ending 8px left of
     the plot edge. */
  for (const tick of yTicks) {
    const y = yFor(tick);
    svg.append(
      svgEl('line', { class: 'chart-grid-line', x1: view.left, x2: width - view.right, y1: y, y2: y }),
      svgEl('text', { class: 'chart-axis-label', x: view.left - 8, y: y + 4, 'text-anchor': 'end' }, fmtTick(tick)),
    );
  }

  /* X grid: year ticks thinned to a minimum centre gap (46px narrow,
     64px wide), month ticks when the zoomed window drops below a
     year — the Moment model, labels centre-clamped inside the canvas. */
  const yearsSpan = (t1 - t0) / (365.25 * 86_400_000);
  const minGap = width < 560 ? 46 : 64;
  const xTicks = [];
  if (yearsSpan >= 1) {
    const pxPerYear = view.plotW / yearsSpan;
    const step = [1, 2, 5, 10, 20].find((candidate) => candidate * pxPerYear >= minGap) || 20;
    const firstYear = new Date(t0).getUTCFullYear();
    const lastYear = new Date(t1).getUTCFullYear();
    const tickYears = [];
    for (let year = Math.ceil(firstYear / step) * step; year <= lastYear; year += step) {
      tickYears.push(year);
    }
    if (tickYears.length && lastYear > tickYears[tickYears.length - 1]
      && (lastYear - tickYears[tickYears.length - 1]) * pxPerYear >= minGap) {
      tickYears.push(lastYear);
    }
    for (const year of tickYears) {
      const x = xFor(Date.UTC(year, 0, 1));
      if (x < view.left - 1 || x > view.left + view.plotW + 1) continue;
      xTicks.push({ x, label: String(year) });
    }
  } else {
    const monthFmt = new Intl.DateTimeFormat(localeTag(), { month: 'short', timeZone: 'UTC' });
    const pxPerMonth = view.plotW / (yearsSpan * 12);
    const monthStep = Math.max(1, Math.ceil(minGap / pxPerMonth));
    const startDate = new Date(t0);
    let cursor = Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), 1);
    let monthCount = 0;
    while (cursor <= t1) {
      if (cursor >= t0) {
        if (monthCount % monthStep === 0) {
          const date = new Date(cursor);
          xTicks.push({
            x: xFor(cursor),
            label: date.getUTCMonth() === 0 ? String(date.getUTCFullYear()) : monthFmt.format(date),
          });
        }
        monthCount += 1;
      }
      const next = new Date(cursor);
      next.setUTCMonth(next.getUTCMonth() + 1);
      cursor = next.getTime();
    }
  }
  for (const { x, label } of xTicks) {
    const half = labelWidth(label) / 2;
    const labelX = Math.min(Math.max(x, half + 2), width - half - 2);
    svg.append(
      svgEl('line', { class: 'chart-grid-line', x1: x, x2: x, y1: view.top, y2: view.top + view.plotH }),
      svgEl('text', { class: 'chart-axis-label', x: labelX, y: height - 8, 'text-anchor': 'middle' }, label),
    );
  }

  svg.append(svgEl('defs', {},
    svgEl('clipPath', { id: 'sector-plot-clip' },
      svgEl('rect', { x: view.left, y: view.top, width: view.plotW, height: view.plotH }))));
  const plot = svgEl('g', { 'clip-path': 'url(#sector-plot-clip)' });
  if (allMode()) {
    /* One line per visible sector in its own colour, no area fill —
       six fills would bury the lines. The stroke rides inline
       because the shared .moment-line rule paints the single
       sector's --sector-color. */
    for (const entry of drawn) {
      if (entry.draw.length < 2) continue;
      let d = '';
      entry.draw.forEach((point, index) => {
        d += `${index ? 'L' : 'M'}${xFor(point.t).toFixed(1)} ${yFor(point.v).toFixed(1)}`;
      });
      plot.append(svgEl('path', {
        class: 'moment-line sector-all-line', d, style: `stroke:${entry.color}`,
      }));
    }
  } else {
    const drawPoints = drawn[0].draw;
    let line = '';
    drawPoints.forEach((point, index) => {
      line += `${index ? 'L' : 'M'}${xFor(point.t).toFixed(1)} ${yFor(point.v).toFixed(1)}`;
    });
    const area = `${line}L${(view.left + view.plotW).toFixed(1)} ${view.top + view.plotH}L${view.left} ${view.top + view.plotH}Z`;
    plot.append(
      svgEl('path', { class: 'moment-area', d: area }),
      svgEl('path', { class: 'moment-line', d: line }),
    );
  }
  svg.append(plot);

  state.hoverLayer = svgEl('g', { class: 'moment-hover-layer' });
  plot.append(state.hoverLayer);

  /* The inspection overlay, recomputed on every render so it tracks
     scrub and zoom. Single mode: the inspected point's crosshair +
     marker — dashed guides run from the point down to the x-axis
     and across to the left-hand axis where the y labels live. All
     mode: a dashed vertical at the inspection date and a dot on
     each visible line at its step point (the latest print at or
     before the date — the dot sits on the print itself, which is
     what the readout quotes). */
  let selectedPoint = null;
  if (allMode()) {
    const ims = inspectionMs();
    if (ims >= t0 && ims <= t1) {
      const sx = xFor(ims);
      const guides = [
        svgEl('line', { class: 'moment-hover-line', x1: sx, x2: sx, y1: view.top, y2: view.top + view.plotH }),
      ];
      for (const entry of drawn) {
        const step = stepPoint(entry.points, ims);
        if (!step) continue;
        guides.push(svgEl('circle', {
          class: 'sector-all-dot', cx: xFor(step.t), cy: yFor(step.v), r: 5,
          style: `fill:${entry.color}`,
        }));
      }
      plot.append(...guides);
    }
  } else {
    const selected = points()[state.selected];
    if (selected && selected.t >= t0 && selected.t <= t1) {
      selectedPoint = { v: selected.v, y: yFor(selected.v) };
      const sx = xFor(selected.t);
      const sy = selectedPoint.y;
      plot.append(
        svgEl('line', { class: 'moment-hover-line', x1: sx, x2: sx, y1: view.top, y2: view.top + view.plotH }),
        svgEl('line', { class: 'moment-hover-line', x1: view.left, x2: sx, y1: sy, y2: sy }),
        svgEl('circle', { class: 'peak-sel-ring', cx: sx, cy: sy, r: 11 }),
        svgEl('circle', { class: 'peak-sel-dot', cx: sx, cy: sy, r: 6 }),
      );
    }
  }

  const svgX = (clientX) => {
    const rect = svg.getBoundingClientRect();
    return (clientX - rect.left) * (state.geom.width / rect.width);
  };
  const msAtClientX = (clientX) => {
    const geom = state.geom;
    return geom.t0 + ((svgX(clientX) - geom.view.left) / geom.view.plotW) * (geom.t1 - geom.t0);
  };
  /* Drag-scrub (round #69) at full span: a single-pointer drag
     moves the inspection point along the series — selection,
     crosshair and readout update live on every move. Round #79:
     when the chart is ZOOMED, a drag pans the window instead (see
     the pointermove branch) — scrubbing resumes at full span, and
     a tap (press without a real move) inspects in both states.
     Pinch and wheel zoom; a double-click restores the full span. */
  const scrubTo = (clientX) => {
    if (allMode()) {
      /* All mode scrubs a date, not a point index; the zoom window
         edge-follows the same way, keyed on the date itself. */
      const bounds = baseWindowMs();
      const ms = Math.min(Math.max(msAtClientX(clientX), bounds.t0), bounds.t1);
      if (state.zoom) {
        const span = state.zoom.t1 - state.zoom.t0;
        if (ms < state.zoom.t0) setZoom(ms, span);
        else if (ms > state.zoom.t1) setZoom(ms - span, span);
      }
      state.allSelected = ms;
      renderChart();
      renderReadout();
      return;
    }
    const index = nearestIndex(msAtClientX(clientX));
    let zoomMoved = false;
    if (state.zoom) {
      const point = points()[index];
      const span = state.zoom.t1 - state.zoom.t0;
      if (point.t < state.zoom.t0) { setZoom(point.t, span); zoomMoved = true; }
      else if (point.t > state.zoom.t1) { setZoom(point.t - span, span); zoomMoved = true; }
    }
    if (index !== state.selected || zoomMoved) selectPoint(index);
  };
  svg.addEventListener('pointerdown', (event) => {
    if (!state.geom) return;
    try { event.target.setPointerCapture?.(event.pointerId); } catch { /* older engines */ }
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 1) {
      gesture = {
        moved: false,
        winT0: state.geom.t0,
        span: state.geom.t1 - state.geom.t0,
        x0: event.clientX,
      };
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      gesture = {
        pinch: true,
        moved: true,
        dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        span: state.geom.t1 - state.geom.t0,
        midMs: msAtClientX((a.x + b.x) / 2),
      };
      host.classList.add('is-dragging');
      state.hoverLayer?.replaceChildren();
    }
  });
  svg.addEventListener('pointermove', (event) => {
    const geom = state.geom;
    if (!geom) return;
    if (pointers.has(event.pointerId)) {
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }
    if (gesture?.pinch && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const newSpan = gesture.span * (gesture.dist / dist);
      const frac = Math.min(Math.max((svgX((a.x + b.x) / 2) - geom.view.left) / geom.view.plotW, 0), 1);
      setZoom(gesture.midMs - frac * newSpan, newSpan);
      scheduleRender();
      return;
    }
    if (gesture && !gesture.pinch && pointers.size === 1) {
      const dx = event.clientX - gesture.x0;
      if (Math.abs(dx) > 4) gesture.moved = true;
      if (gesture.moved) {
        host.classList.add('is-dragging');
        state.hoverLayer?.replaceChildren();
        if (state.zoom) {
          /* Round #79: zoomed drags PAN the window on the same
             state.zoom model — the window start follows the pointer
             from the anchor captured at pointerdown (gesture.winT0
             / gesture.span), so the time under the pointer stays
             under it. The inspection point keeps its date; the
             render below re-glues the live tag and crosshair to it
             (and hides the tag if the point leaves the window, the
             established rule). At full span there is nothing to
             pan, so the drag falls through to the round-#69 scrub. */
          const dxMs = ((svgX(event.clientX) - svgX(gesture.x0)) / geom.view.plotW) * gesture.span;
          setZoom(gesture.winT0 - dxMs, gesture.span);
          scheduleRender();
        } else {
          scrubTo(event.clientX);
        }
        return;
      }
    }
    if (event.pointerType === 'touch') return;
    if (allMode()) {
      /* Hover quotes the same step values the readout lists: a
         dashed guide at the hovered date and a dot on each visible
         line at its step point. */
      const ms = Math.min(Math.max(msAtClientX(event.clientX), geom.t0), geom.t1);
      const layer = [
        svgEl('line', {
          class: 'moment-hover-line', x1: geom.xFor(ms), x2: geom.xFor(ms),
          y1: geom.view.top, y2: geom.view.top + geom.view.plotH,
        }),
      ];
      for (const entry of geom.series) {
        const step = stepPoint(entry.points, ms);
        if (!step) continue;
        layer.push(svgEl('circle', {
          class: 'sector-all-dot', cx: geom.xFor(step.t), cy: geom.yFor(step.v), r: 4.5,
          style: `fill:${entry.color}`,
        }));
      }
      state.hoverLayer.replaceChildren(...layer);
      $('sectorCursor').textContent = fmtDate(ms);
      return;
    }
    let best = null;
    for (const point of geom.points) {
      if (!best || Math.abs(point.t - msAtClientX(event.clientX)) < Math.abs(best.t - msAtClientX(event.clientX))) best = point;
    }
    if (!best) return;
    const x = geom.xFor(best.t);
    const y = geom.yFor(best.v);
    state.hoverLayer.replaceChildren(
      svgEl('line', {
        class: 'moment-hover-line', x1: x, x2: x,
        y1: geom.view.top, y2: geom.view.top + geom.view.plotH,
      }),
      svgEl('circle', { class: 'moment-hover-dot', cx: x, cy: y, r: 4.5 }),
    );
    $('sectorCursor').textContent = `${fmtDate(best.t)} · ${fmtUsd(best.v)}`;
  });
  const endPointer = (event) => {
    const finished = gesture;
    pointers.delete(event.pointerId);
    if (pointers.size === 1 && finished?.pinch) {
      const [remaining] = [...pointers.values()];
      gesture = {
        moved: true,
        winT0: state.geom.t0,
        span: state.geom.t1 - state.geom.t0,
        x0: remaining.x,
      };
      return;
    }
    if (pointers.size) return;
    gesture = null;
    host.classList.remove('is-dragging');
    if (finished?.moved) {
      suppressClick = true;
      setTimeout(() => { suppressClick = false; }, 0);
    }
  };
  svg.addEventListener('pointerup', endPointer);
  svg.addEventListener('pointercancel', endPointer);
  svg.addEventListener('pointerleave', () => {
    if (pointers.size) return;
    state.hoverLayer?.replaceChildren();
    syncCursor();
  });
  svg.addEventListener('click', (event) => {
    if (suppressClick || !state.geom) return;
    if (allMode()) {
      const bounds = baseWindowMs();
      state.allSelected = Math.min(Math.max(msAtClientX(event.clientX), bounds.t0), bounds.t1);
      renderChart();
      renderReadout();
      return;
    }
    selectPoint(nearestIndex(msAtClientX(event.clientX)));
  });
  svg.addEventListener('wheel', (event) => {
    event.preventDefault();
    const geom = state.geom;
    if (!geom) return;
    const frac = Math.min(Math.max((svgX(event.clientX) - geom.view.left) / geom.view.plotW, 0), 1);
    const span = geom.t1 - geom.t0;
    const centreMs = geom.t0 + frac * span;
    const newSpan = span * Math.exp(event.deltaY * 0.0015);
    setZoom(centreMs - frac * newSpan, newSpan);
    state.hoverLayer?.replaceChildren();
    scheduleRender();
  }, { passive: false });
  svg.addEventListener('dblclick', () => {
    if (!state.zoom) return;
    state.zoom = null;
    renderChart();
  });
  svg.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    if (allMode()) {
      /* Arrows step the inspection date through the union of the
         visible series' print dates. */
      const dates = [...new Set(
        visibleSeries().flatMap((entry) => entry.points.map((point) => point.t)),
      )].sort((a, b) => a - b);
      if (!dates.length) return;
      const current = inspectionMs();
      let at = -1;
      for (let i = 0; i < dates.length; i += 1) {
        if (dates[i] <= current) at = i; else break;
      }
      const next = Math.min(Math.max(at + (event.key === 'ArrowRight' ? 1 : -1), 0), dates.length - 1);
      state.allSelected = dates[next];
      renderChart();
      renderReadout();
      return;
    }
    const next = state.selected + (event.key === 'ArrowRight' ? 1 : -1);
    selectPoint(Math.min(Math.max(next, 0), points().length - 1));
  });

  host.replaceChildren(svg);
  /* The live tag is single-sector only — All mode's multi-value
     readout replaces it. */
  syncLiveTag(allMode() ? null : selectedPoint);
  syncCursor();
}

function syncCursor() {
  const cursor = $('sectorCursor');
  if (!cursor) return;
  if (allMode()) {
    cursor.textContent = state.sectors ? fmtDate(inspectionMs()) : '';
    return;
  }
  const point = points()[state.selected];
  cursor.textContent = point ? `${fmtDate(point.t)} · ${fmtUsd(point.v)}` : '';
}

/* Round #73: a live value tag rides the chart's left edge, tracking
   the inspected point — the round-#71 peak-tag pattern ported from
   cases-page.js. The tag is an HTML pill over the chart wrap
   (.moment-chart-wrap is position:relative), created once and
   repositioned by syncLiveTag, which renderChart calls with the
   very point it drew the selection dot for — so tag and dot share
   one geometry and can never drift apart. It follows scrub, tap,
   keys and zoom re-renders, hides when the point is out of the
   window, and takes the sector colour. pointer-events:none via
   CSS, so it never intercepts a scrub. */
const liveTagEl = el('div', { class: 'sector-live-tag num', 'aria-hidden': 'true' });
liveTagEl.hidden = true;

function syncLiveTag(point) {
  const wrap = $('sectorChart')?.parentElement;
  if (!wrap) return;
  if (liveTagEl.parentElement !== wrap) wrap.append(liveTagEl);
  if (!point || !state.geom) { liveTagEl.hidden = true; return; }
  const { view, height } = state.geom;
  /* The pill is ~22px tall; clamping its centre half a pill inside
     the plot keeps it off the container's top and bottom edges. The
     offset is a percentage of the chart height, so it tracks the
     dot's y at any rendered size. */
  const halfTag = 11;
  const cy = Math.min(Math.max(point.y, view.top + halfTag), view.top + view.plotH - halfTag);
  liveTagEl.textContent = fmtUsd(point.v);
  liveTagEl.style.top = `${(cy / height) * 100}%`;
  liveTagEl.style.setProperty('--sector-color', sectorColor());
  liveTagEl.hidden = false;
}

/* v12 §6.3: the readout's total is a speed counter. The element is
   created once and re-inserted into every rebuilt readout, so
   scrubbing rolls the reels from the previous total. */
const readoutValueEl = el('strong', { class: 'num sector-readout-value' });

function renderReadout() {
  const host = $('sectorReadout');
  if (!host) return;
  if (allMode()) {
    /* One entry per visible sector at the inspection date (step
       semantics — a sector with no print at or before the date,
       e.g. RWA in 2021, is simply absent). */
    const ms = inspectionMs();
    const entries = visibleSeries()
      .map((entry) => ({ entry, point: stepPoint(entry.points, ms) }))
      .filter(({ point }) => point);
    host.classList.add('sector-readout-all');
    host.replaceChildren(
      el('span', { class: 'sector-readout-date num' }, fmtDate(ms)),
      el('span', { class: 'sector-readout-entries' }, ...entries.map(({ entry, point }) => el('span', { class: 'sector-readout-entry' },
        el('span', { class: 'sector-readout-dot', style: { background: entry.color || '' }, 'aria-hidden': 'true' }),
        el('span', { class: 'sector-readout-name' }, t(SECTOR_KEY[entry.id])),
        el('strong', { class: 'num' }, fmtUsd(point.v)),
      ))),
    );
    return;
  }
  host.classList.remove('sector-readout-all');
  const point = points()[state.selected];
  if (!point) { host.replaceChildren(); return; }
  setSpeedValue(readoutValueEl, fmtUsd(point.v));
  host.replaceChildren(
    el('span', { class: 'sector-readout-date num' }, fmtDate(point.t)),
    readoutValueEl,
  );
}

function selectPoint(index) {
  if (index === state.selected) { renderChart(); renderReadout(); return; }
  state.selected = index;
  renderChart();
  renderReadout();
}

function renderKpis() {
  if (allMode()) {
    /* Combined = the sum of all eleven sectors' latest totals
       (every latest point is dated 2026-12-02, so the sum is
       date-aligned); largest = the biggest of them; the third slot
       counts the sectors back to the earliest series start. The
       category-membership overlaps (Perp DEX inside DeFi, VIRTUAL
       in AI + Launchpad, DRIFT in Perp DEX + Prediction, the
       AI∩DePIN set) are documented in the bake's notes — the strip
       stays prose-free as usual. */
    const entries = state.order
      .map((id) => ({ id, entry: state.sectors.get(id) }))
      .filter(({ entry }) => entry && entry.points.length);
    if (!entries.length) return;
    const latests = entries.map(({ entry }) => entry.points[entry.points.length - 1]);
    const combined = latests.reduce((sum, point) => sum + point.v, 0);
    const largest = latests.reduce((a, point) => (point.v > a.v ? point : a), latests[0]);
    const largestId = entries[latests.indexOf(largest)].id;
    const earliest = Math.min(...entries.map(({ entry }) => entry.points[0].t));
    const latestDate = Math.max(...latests.map((point) => point.t));
    $('kpiNowLabel').textContent = t('sector.combined');
    setSpeedValue($('kpiNowValue'), fmtUsd(combined));
    $('kpiNowSub').textContent = fmtDate(latestDate);
    $('kpiPeakLabel').textContent = t('sector.largest');
    $('kpiPeakValue').textContent = fmtUsd(largest.v);
    $('kpiPeakSub').textContent = t(SECTOR_KEY[largestId]);
    $('kpiGrowthLabel').textContent = t('sector.sectors');
    $('kpiGrowthValue').textContent = String(entries.length);
    $('kpiGrowthSub').textContent = t('sector.since').replace('{date}', fmtMonthYear(earliest));
    return;
  }
  const pts = points();
  if (!pts.length) return;
  $('kpiNowLabel').textContent = t('sector.mcapNow');
  $('kpiPeakLabel').textContent = t('sector.peak');
  $('kpiGrowthLabel').textContent = t('sector.growth');
  const first = pts[0];
  const last = pts[pts.length - 1];
  const peak = pts.reduce((a, p) => (p.v > a.v ? p : a), pts[0]);
  setSpeedValue($('kpiNowValue'), fmtUsd(last.v));
  $('kpiNowSub').textContent = fmtDate(last.t);
  $('kpiPeakValue').textContent = fmtUsd(peak.v);
  $('kpiPeakSub').textContent = fmtDate(peak.t);
  $('kpiGrowthValue').textContent = `×${(last.v / first.v).toFixed(1)}`;
  $('kpiGrowthSub').textContent = t('sector.since').replace('{date}', fmtMonthYear(first.t));
}

/* Player mark: the cases board's coin-mark pattern — monogram
   underlay, official logo img on top, a failed logo removes itself
   and leaves the monogram. Sized down to 22px for the bar rows. */
function playerMark(player) {
  const initials = player.name.replace(/[^A-Za-z0-9 ]/g, '').split(' ')
    .filter(Boolean).slice(0, 2).map((word) => word[0]).join('').toUpperCase() || '?';
  return el('span', { class: 'coin-mark sector-mark' },
    el('span', { class: 'coin-mono', 'aria-hidden': 'true' }, initials),
    player.logoUrl
      ? el('img', {
        class: 'coin-mark-img',
        src: player.logoUrl,
        alt: '',
        width: '22',
        height: '22',
        loading: 'lazy',
        decoding: 'async',
        onerror: (event) => event.target.remove(),
      })
      : null,
  );
}

const shareOf = (player) => {
  const pts = points();
  const total = pts.length ? pts[pts.length - 1].v : 0;
  return total > 0 ? (player.mcapNowUsd / total) * 100 : 0;
};

function renderPlayers() {
  const host = $('sectorPlayers');
  if (!host || !sector()) return;
  const players = [...sector().players].sort((a, b) => b.mcapNowUsd - a.mcapNowUsd);
  const max = players.length ? players[0].mcapNowUsd : 0;
  host.replaceChildren(...players.map((player) => el('button', {
    type: 'button',
    class: `sector-player${player.coingeckoId === state.playerSel ? ' is-active' : ''}`,
    'aria-pressed': String(player.coingeckoId === state.playerSel),
    onclick: () => selectPlayer(player.coingeckoId),
  },
    el('span', { class: 'sector-player-main' },
      playerMark(player),
      el('span', { class: 'sector-player-name' }, player.name,
        el('small', {}, player.symbol)),
    ),
    el('span', { class: 'sector-player-bar', 'aria-hidden': 'true' },
      el('span', {
        class: 'sector-player-fill',
        style: { width: `${max > 0 ? (player.mcapNowUsd / max) * 100 : 0}%` },
      }),
    ),
    el('span', { class: 'sector-player-value num' }, fmtUsd(player.mcapNowUsd)),
    /* DeFi (shareBasis "none") renders no share cell at all — see
       the bake's notes for why its headline basis forbids one. */
    showsShare()
      ? el('span', { class: 'sector-player-share num' }, `${shareOf(player).toFixed(1)}%`)
      : null,
  )));
  renderPlayerDetail();
}

function renderPlayerDetail() {
  const host = $('sectorPlayerDetail');
  if (!host) return;
  const player = sector()?.players.find((p) => p.coingeckoId === state.playerSel);
  if (!player) { host.hidden = true; host.replaceChildren(); return; }
  const stat = (label, value) => el('span', { class: 'sector-detail-stat' },
    el('span', { class: 'sector-detail-label' }, label),
    el('strong', { class: 'num' }, value),
  );
  host.replaceChildren(
    el('span', { class: 'sector-player-main' },
      playerMark(player),
      el('span', { class: 'sector-player-name' }, player.name,
        el('small', {}, player.symbol)),
    ),
    stat(t('common.marketCap'), fmtUsd(player.mcapNowUsd)),
    showsShare() ? stat(t('sector.share'), `${shareOf(player).toFixed(1)}%`) : null,
    stat(t('sector.launched'), String(player.launchYear)),
  );
  host.hidden = false;
}

function selectPlayer(id) {
  state.playerSel = state.playerSel === id ? null : id;
  renderPlayers();
}

/* The players panel is single-sector only: in All mode the
   comparison panel above already lists the sectors, so the whole
   panel hides. */
function renderPlayersPanel() {
  const panel = $('sectorPlayersPanel');
  if (panel) panel.hidden = allMode();
  if (allMode()) return;
  renderPlayers();
}

/* Round #77 legend chips: one per sector — its icon in its colour,
   its name, and a colour mark. A chip toggles that sector's line;
   the last visible line cannot be turned off. The row lives above
   the chart inside the chart panel and exists only in All mode. */
function renderLegend() {
  const host = $('sectorLegend');
  if (!host) return;
  host.hidden = !allMode();
  if (!allMode() || !state.sectors) {
    if (!allMode()) host.replaceChildren();
    return;
  }
  host.replaceChildren(...state.order.map((id) => {
    const entry = state.sectors.get(id);
    const off = state.hidden.has(id);
    return el('button', {
      type: 'button',
      class: `sector-chip${off ? ' is-off' : ''}`,
      'aria-pressed': String(!off),
      onclick: () => toggleSectorLine(id),
    },
      el('span', {
        class: 'sector-chip-icon',
        style: { color: entry?.color || '' },
        'aria-hidden': 'true',
      }, sectorIconSvg(id)),
      el('span', {}, t(SECTOR_KEY[id])),
      el('span', {
        class: 'sector-chip-dot',
        style: { background: entry?.color || '' },
        'aria-hidden': 'true',
      }),
    );
  }));
}

function toggleSectorLine(id) {
  if (state.hidden.has(id)) {
    state.hidden.delete(id);
  } else {
    if (visibleSeries().length <= 1) return; // one line always stays on
    state.hidden.add(id);
  }
  /* The base window is the visible series' union, so a toggle can
     change it — drop any zoom rather than clamp against a window
     the user never chose. */
  state.zoom = null;
  renderLegend();
  renderChart();
  renderReadout();
}

/* Sector chrome: the colour token the scoped CSS reads (chart line
   and area, selection, live tag, player bars) is set once per sector
   on the chart host and the players/compare hosts, and the sector
   icon is redrawn beside the panel titles and on the select box's
   face (the box's leading svg is this page's own instance — the
   shared select-box module is untouched). */
function syncSectorChrome() {
  const color = sectorColor();
  for (const id of ['sectorChart', 'sectorPlayers', 'sectorCompare', 'sectorChartPanel']) {
    $(id)?.style.setProperty('--sector-color', color);
  }
  const titleIcon = $('sectorTitleIcon');
  if (titleIcon) {
    if (allMode()) {
      titleIcon.replaceChildren(allIconSvg());
      titleIcon.style.color = '';
    } else {
      titleIcon.replaceChildren(sectorIconSvg(state.sectorId));
      titleIcon.style.color = color;
    }
  }
  if (!allMode()) {
    const playersIcon = $('sectorPlayersIcon');
    if (playersIcon) {
      playersIcon.replaceChildren(sectorIconSvg(state.sectorId));
      playersIcon.style.color = color;
    }
    const playersSector = $('sectorPlayersSector');
    if (playersSector) playersSector.textContent = t(SECTOR_KEY[state.sectorId]);
  }
  const select = $('sectorSelect');
  const faceSvg = select?.closest('.select-box')?.querySelector(':scope > svg');
  if (faceSvg) {
    if (allMode()) {
      /* The 2×2 colour grid; its rects paint themselves, so the
         face's currentColor is left unset. */
      faceSvg.innerHTML = allIconContent();
      faceSvg.style.color = '';
    } else {
      faceSvg.innerHTML = SECTOR_ICON_PATHS[state.sectorId] || '';
      faceSvg.style.color = color;
    }
  }
}

/* The comparison panel: every sector ranked by its latest total,
   Pattern D rows in the players' row language. Each row's icon and
   bar take that sector's own colour; the active sector is
   highlighted, and clicking a row switches the whole page. */
function renderCompare() {
  const host = $('sectorCompare');
  if (!host || !state.sectors) return;
  const rows = state.order
    .map((id) => {
      const entry = state.sectors.get(id);
      const pts = entry?.points || [];
      return { id, entry, latest: pts.length ? pts[pts.length - 1].v : 0 };
    })
    .sort((a, b) => b.latest - a.latest);
  const max = rows.length ? rows[0].latest : 0;
  host.replaceChildren(...rows.map(({ id, entry, latest }) => el('button', {
    type: 'button',
    class: `sector-player sector-compare-row${id === state.sectorId ? ' is-active' : ''}`,
    'aria-pressed': String(id === state.sectorId),
    style: { '--row-color': entry?.color || '' },
    onclick: () => setSector(id),
  },
    el('span', { class: 'sector-player-main' },
      el('span', { class: 'sector-compare-icon', 'aria-hidden': 'true' }, sectorIconSvg(id)),
      el('span', { class: 'sector-player-name' }, t(SECTOR_KEY[id])),
    ),
    el('span', { class: 'sector-player-bar', 'aria-hidden': 'true' },
      el('span', {
        class: 'sector-player-fill',
        style: { width: `${max > 0 ? (latest / max) * 100 : 0}%`, background: entry?.color || '' },
      }),
    ),
    el('span', { class: 'sector-player-value num' }, fmtUsd(latest)),
  )));
}

/* One switch path for the Select and the comparison rows: state,
   the native select's value, and every panel move together. */
function setSector(id) {
  if (id !== ALL_ID && !state.sectors?.has(id)) return;
  state.sectorId = id;
  const select = $('sectorSelect');
  if (select) select.value = id;
  renderSector();
}

function renderSector() {
  state.zoom = null;
  state.playerSel = null;
  if (allMode()) {
    state.allSelected = null; // inspection opens on the latest date
  } else {
    state.selected = points().length - 1;
  }
  $('sectorChartTitle').textContent = t(SECTOR_KEY[state.sectorId]);
  syncSectorChrome();
  renderLegend();
  renderCompare();
  renderKpis();
  renderChart();
  renderReadout();
  renderPlayersPanel();
}

function syncScaleToggle() {
  const group = $('sectorScaleToggle');
  if (!group) return;
  for (const button of group.querySelectorAll('[data-scale]')) {
    button.textContent = button.dataset.scale === 'log' ? t('sector.scaleLog') : t('sector.scaleLinear');
    button.classList.toggle('is-active', button.dataset.scale === state.scale);
  }
}

function syncLabels() {
  $('sectorTitle').textContent = t('sector.title');
  $('kpiNowLabel').textContent = t('sector.mcapNow');
  $('kpiPeakLabel').textContent = t('sector.peak');
  $('kpiGrowthLabel').textContent = t('sector.growth');
  $('sectorPlayersTitle').textContent = t('sector.players');
  const compareTitle = $('sectorCompareTitle');
  if (compareTitle) compareTitle.textContent = t('sector.compare');
  const select = $('sectorSelect');
  if (select) {
    for (const option of select.options) {
      option.textContent = t(SECTOR_KEY[option.value], option.value);
    }
    select.value = state.sectorId;
  }
  syncScaleToggle();
  if (state.sectors) $('sectorChartTitle').textContent = t(SECTOR_KEY[state.sectorId]);
}

async function init() {
  const select = $('sectorSelect');
  if (select) {
    const slot = select.parentElement;
    slot.append(selectBox(select, 'calendar'));
    select.addEventListener('change', () => setSector(select.value));
  }
  const scaleGroup = $('sectorScaleToggle');
  if (scaleGroup) {
    for (const button of scaleGroup.querySelectorAll('[data-scale]')) {
      button.addEventListener('click', () => {
        if (state.scale === button.dataset.scale) return;
        state.scale = button.dataset.scale;
        state.zoom = null;
        syncScaleToggle();
        renderChart();
      });
    }
  }
  const zoomGroup = $('sectorZoomControls');
  if (zoomGroup) {
    for (const button of zoomGroup.querySelectorAll('[data-zoom]')) {
      button.addEventListener('click', () => {
        if (button.dataset.zoom === 'in') zoomBy(0.5);
        else if (button.dataset.zoom === 'out') zoomBy(2);
        else if (button.dataset.zoom === 'reset') resetZoom();
      });
    }
  }
  syncLabels();
  $('sectorCursor').textContent = `${t('common.loading')}…`;

  try {
    const response = await fetch('/assets/data/sector-sentiment.json', { headers: { accept: 'application/json' } });
    if (!response.ok) throw new Error(`Sector data HTTP ${response.status}`);
    const payload = await response.json();
    if (!Array.isArray(payload?.sectors) || !payload.sectors.length) {
      throw new Error('Sector payload malformed');
    }
    state.sectors = new Map(payload.sectors.map((entry) => [entry.id, {
      players: entry.players || [],
      color: entry.color || null,
      shareBasis: entry.shareBasis || 'headline',
      points: (entry.series || [])
        .map((point) => ({ t: Date.parse(point.date), v: point.totalMcapUsd }))
        .sort((a, b) => a.t - b.t),
    }]));
    state.order = payload.sectors.map((entry) => entry.id);
    if (state.sectorId !== ALL_ID && !state.sectors.has(state.sectorId)) {
      state.sectorId = state.order[0];
    }

    renderSector();

    let resizeTimer;
    const observer = new ResizeObserver(() => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(renderChart, 80);
    });
    observer.observe($('sectorChart'));

    /* Re-measure the gutter once the webfont lands (round #69). */
    let fontsSettled = false;
    document.fonts?.ready.then(() => {
      if (fontsSettled) return;
      fontsSettled = true;
      renderChart();
    });
  } catch (error) {
    console.error(error);
    $('sectorCursor').textContent = t('common.error');
    $('sectorChart').replaceChildren(el('p', { class: 'error' }, error.message));
    $('sectorPlayers').replaceChildren(el('p', { class: 'error' }, error.message));
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

window.addEventListener('localechange', () => {
  syncLabels();
  if (!state.sectors) return;
  syncSectorChrome();
  renderLegend();
  renderCompare();
  renderKpis();
  renderChart();
  renderReadout();
  renderPlayersPanel();
});
