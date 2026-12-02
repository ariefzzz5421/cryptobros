/* Sentiment page (round #72): the sector dashboard. Four crypto
 * sectors — stablecoins, memecoins, AI, real-world assets — each with
 * a baked total-market-cap series (assets/data/sector-sentiment.json,
 * researched from DeFiLlama month-end totals and CoinGecko category
 * prints; see the file's $comment for provenance) and its leading
 * projects ranked by current market cap.
 *
 * The chart is the Moment chart's interaction model — time axis at
 * true point positions, wheel/pinch zoom, double-click reset, linear
 * and log scales — with the combined-peak chart's drag-scrub (round
 * #69): a drag moves the inspection point along the series and the
 * readout follows live; when zoomed, the window edge-follows the
 * scrubbed point. The y gutter is measured from the widest painted
 * label (rounds #55/#69), and ticks drop a trailing ".0". */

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

const SECTOR_KEY = {
  stablecoin: 'sector.stablecoin',
  memecoin: 'sector.memecoin',
  ai: 'sector.ai',
  rwa: 'sector.rwa',
};

const state = {
  sectors: null, // Map id -> { points: [{t, v}], players: [...] }
  order: [],
  sectorId: 'stablecoin',
  scale: 'linear', // 'linear' | 'log'
  zoom: null, // null | { t0, t1 } inside the sector's base window
  selected: 0, // index into the current sector's points
  playerSel: null, // coingeckoId of the inspected player row
  geom: null,
  hoverLayer: null,
};

const sector = () => state.sectors?.get(state.sectorId) || null;
const points = () => sector()?.points || [];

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
  if (!host || !sector()) return;
  const all = points();
  if (!all.length) return;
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

  /* Window points drive the y domain and the hover geometry; draw
     points add the nearest point outside each edge so the curve
     spans the full plot width, clipped to the plot rect. Points sit
     at their true time positions — the archive-print series are not
     evenly spaced. */
  const winPoints = all.filter((point) => point.t >= t0 && point.t <= t1);
  if (!winPoints.length) return;
  const firstIdx = all.indexOf(winPoints[0]);
  const lastIdx = all.indexOf(winPoints[winPoints.length - 1]);
  const drawPoints = [
    ...(firstIdx > 0 ? [all[firstIdx - 1]] : []),
    ...winPoints,
    ...(lastIdx < all.length - 1 ? [all[lastIdx + 1]] : []),
  ];

  const values = winPoints.map((point) => point.v);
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
  state.geom = { points: winPoints, xFor, yFor, view, width, height, t0, t1 };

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

  let line = '';
  drawPoints.forEach((point, index) => {
    line += `${index ? 'L' : 'M'}${xFor(point.t).toFixed(1)} ${yFor(point.v).toFixed(1)}`;
  });
  const area = `${line}L${(view.left + view.plotW).toFixed(1)} ${view.top + view.plotH}L${view.left} ${view.top + view.plotH}Z`;

  svg.append(svgEl('defs', {},
    svgEl('clipPath', { id: 'sector-plot-clip' },
      svgEl('rect', { x: view.left, y: view.top, width: view.plotW, height: view.plotH }))));
  const plot = svgEl('g', { 'clip-path': 'url(#sector-plot-clip)' });
  plot.append(
    svgEl('path', { class: 'moment-area', d: area }),
    svgEl('path', { class: 'moment-line', d: line }),
  );
  svg.append(plot);

  state.hoverLayer = svgEl('g', { class: 'moment-hover-layer' });
  plot.append(state.hoverLayer);

  /* The inspected point's crosshair + marker, when it sits inside
     the window: dashed guides run from the point down to the x-axis
     and across to the left-hand axis where the y labels live.
     Recomputed on every render, so they track scrub and zoom. */
  const selected = all[state.selected];
  if (selected && selected.t >= t0 && selected.t <= t1) {
    const sx = xFor(selected.t);
    const sy = yFor(selected.v);
    plot.append(
      svgEl('line', { class: 'moment-hover-line', x1: sx, x2: sx, y1: view.top, y2: view.top + view.plotH }),
      svgEl('line', { class: 'moment-hover-line', x1: view.left, x2: sx, y1: sy, y2: sy }),
      svgEl('circle', { class: 'peak-sel-ring', cx: sx, cy: sy, r: 11 }),
      svgEl('circle', { class: 'peak-sel-dot', cx: sx, cy: sy, r: 6 }),
    );
  }

  const svgX = (clientX) => {
    const rect = svg.getBoundingClientRect();
    return (clientX - rect.left) * (state.geom.width / rect.width);
  };
  const msAtClientX = (clientX) => {
    const geom = state.geom;
    return geom.t0 + ((svgX(clientX) - geom.view.left) / geom.view.plotW) * (geom.t1 - geom.t0);
  };
  /* Drag-scrub (round #69): a single-pointer drag moves the
     inspection point along the series — selection, crosshair and
     readout update live on every move. When zoomed and the scrubbed
     point falls outside the window, the window edge-follows (same
     span) so the point stays in view. Pinch and wheel zoom; a
     double-click restores the full span. */
  const scrubTo = (clientX) => {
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
        scrubTo(event.clientX);
        return;
      }
    }
    if (event.pointerType === 'touch') return;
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
    const next = state.selected + (event.key === 'ArrowRight' ? 1 : -1);
    selectPoint(Math.min(Math.max(next, 0), points().length - 1));
  });

  host.replaceChildren(svg);
  syncCursor();
}

function syncCursor() {
  const cursor = $('sectorCursor');
  if (!cursor) return;
  const point = points()[state.selected];
  cursor.textContent = point ? `${fmtDate(point.t)} · ${fmtUsd(point.v)}` : '';
}

/* v12 §6.3: the readout's total is a speed counter. The element is
   created once and re-inserted into every rebuilt readout, so
   scrubbing rolls the reels from the previous total. */
const readoutValueEl = el('strong', { class: 'num sector-readout-value' });

function renderReadout() {
  const host = $('sectorReadout');
  if (!host) return;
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
  const pts = points();
  if (!pts.length) return;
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
    el('span', { class: 'sector-player-share num' }, `${shareOf(player).toFixed(1)}%`),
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
    stat(t('sector.share'), `${shareOf(player).toFixed(1)}%`),
    stat(t('sector.launched'), String(player.launchYear)),
  );
  host.hidden = false;
}

function selectPlayer(id) {
  state.playerSel = state.playerSel === id ? null : id;
  renderPlayers();
}

function renderSector() {
  state.zoom = null;
  state.selected = points().length - 1;
  state.playerSel = null;
  $('sectorChartTitle').textContent = t(SECTOR_KEY[state.sectorId]);
  renderKpis();
  renderChart();
  renderReadout();
  renderPlayers();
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
  const select = $('sectorSelect');
  if (select) {
    for (const option of select.options) {
      option.textContent = t(SECTOR_KEY[option.value], option.value);
    }
    select.value = state.sectorId;
  }
  syncScaleToggle();
  if (sector()) $('sectorChartTitle').textContent = t(SECTOR_KEY[state.sectorId]);
}

async function init() {
  const select = $('sectorSelect');
  if (select) {
    const slot = select.parentElement;
    slot.append(selectBox(select, 'calendar'));
    select.addEventListener('change', () => {
      if (!state.sectors?.has(select.value)) return;
      state.sectorId = select.value;
      renderSector();
    });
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
      points: (entry.series || [])
        .map((point) => ({ t: Date.parse(point.date), v: point.totalMcapUsd }))
        .sort((a, b) => a.t - b.t),
    }]));
    state.order = payload.sectors.map((entry) => entry.id);
    if (!state.sectors.has(state.sectorId)) state.sectorId = state.order[0];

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
  if (!sector()) return;
  renderKpis();
  renderChart();
  renderReadout();
  renderPlayers();
});
