/* Moment page: Bitcoin's weekly price history with the major events that
   moved it, marked on the curve.
 *
 * Both datasets are baked research files — the weekly closes in
 * assets/data/moment-prices.json and the curated events in
 * assets/data/moments.json — so the page reads no live feed and invents
 * nothing: each marker sits on the weekly close nearest its event date,
 * and the readout quotes that same close.
 *
 * The chart follows the halving chart's geometry (view box, axis label
 * classes, tick thinning by pixel gap) and the v8 §7.1/§7.2 rules: the
 * range is a compact dropdown box, every marker is focusable and
 * selectable, and hovering inspects the nearest weekly close. */

import { el, fmtPrice, fmtUsdShort } from './utils.js';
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

const CATEGORIES = ['Collapse', 'Regulation', 'Macro', 'Milestone', 'Upgrade', 'Politics'];
/* Category colours are the site's chart tokens (tokens.css). The marker
   fills live in style.css classes; this map carries the same vars for the
   HTML dots and chips. Upgrade takes --seg-jup: the five chart tokens are
   all in the blue family (195–258°), and the lime seg token (~84°) is the
   globally defined hue furthest from that cluster. */
const CATEGORY_VAR = {
  Collapse: 'var(--chart-5)',
  Regulation: 'var(--chart-2)',
  Macro: 'var(--chart-3)',
  Milestone: 'var(--chart-1)',
  Upgrade: 'var(--seg-jup)',
  Politics: 'var(--chart-4)',
};
const CATEGORY_CLASS = {
  Collapse: 'cat-collapse',
  Regulation: 'cat-regulation',
  Macro: 'cat-macro',
  Milestone: 'cat-milestone',
  Upgrade: 'cat-upgrade',
  Politics: 'cat-politics',
};
const CATEGORY_KEY = {
  Collapse: 'moment.catCollapse',
  Regulation: 'moment.catRegulation',
  Macro: 'moment.catMacro',
  Milestone: 'moment.catMilestone',
  Upgrade: 'moment.catUpgrade',
  Politics: 'moment.catPolitics',
};

const state = {
  points: null, // [{ t: ms, v: closeUsd }] ascending
  events: [], // moments.json events + { ms, close }
  range: 'all', // 'all' | '2017' | '2020' | '2023'
  scale: 'linear', // 'linear' | 'log'
  category: 'All',
  zoom: null, // null | { t0, t1 } pan/zoom window in ms, inside the base window
  selectedId: null,
  geom: null, // geometry of the last chart render, for hover maths
  hoverLayer: null,
};

const fmtDate = (ms) => new Intl.DateTimeFormat(localeTag(), {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
}).format(new Date(ms));

const selectedEvent = () => state.events.find((event) => event.id === state.selectedId) || null;

/* Country flag for an event tied to one country: the data carries the
   ISO code and the file lives on the same /assets/img/flags/<code>.svg
   scheme country-flags.js uses. A missing file removes the img, so a
   flag never leaves a broken-image box. */
function flagImg(event, width, height) {
  /* Flag-only moments carry the flag as their icon; do not show it twice. */
  if (!event.country || event.icon === event.country) return null;
  return el('img', {
    class: 'moment-flag',
    src: `/assets/img/flags/${event.country}.svg`,
    alt: '',
    width,
    height,
    loading: 'lazy',
    onerror: (error) => error.currentTarget.remove(),
  });
}

/* Official entity icon per moment (data icon field): the entity the
   moment is about, never a BTC default. Coin marks from the repo
   registry / TrustWallet asset registry, company marks from each
   firm's own domain favicon (same scheme as vc-logos.js; FTX,
   Tesla, Christie's and the SEC seal verified live), defunct-firm
   logos from Wikimedia Commons (Mt. Gox, Three Arrows Capital),
   or a country flag alone for state acts (Fed rate = US flag only).
   Shown left of the title in readout, timeline and chart tip. */
const favicon = (domain) => `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
const ICON_SRC = {
  btc: '/assets/img/coins/majors/btc.png',
  eth: '/assets/img/coins/majors/eth.png',
  sol: '/assets/img/coins/majors/sol.png',
  bch: 'https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/bitcoincash/info/logo.png',
  luna: 'https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/terra/info/logo.png',
  trump: '/assets/img/coins/trump.png',
  ftx: favicon('ftx.com'),
  binance: favicon('binance.com'),
  tesla: favicon('tesla.com'),
  christies: favicon('christies.com'),
  sec: favicon('sec.gov'),
  mtgox: 'https://commons.wikimedia.org/wiki/Special:FilePath/Logo%20of%20Mt.%20Gox.svg?width=250',
  '3ac': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/53/Three_Arrows_Capital_logo.png/250px-Three_Arrows_Capital_logo.png',
};
/* Wide company wordmarks sit contained on a light tile instead of
   being cropped into a coin circle. */
const ICON_TILE = new Set(['binance', 'ftx', 'tesla', 'christies', 'sec', 'mtgox', '3ac']);
function iconImg(event, size = 22) {
  const src = ICON_SRC[event.icon] || (event.icon ? `/assets/img/flags/${event.icon}.svg` : null);
  if (!src) return null;
  const tile = ICON_TILE.has(event.icon);
  const flag = !ICON_SRC[event.icon];
  return el('img', {
    class: 'moment-icon', src, alt: '', width: size, height: size, loading: 'lazy',
    style: {
      width: `${size}px`, height: `${size}px`, flex: '0 0 auto', verticalAlign: 'middle',
      borderRadius: tile || flag ? '4px' : '50%',
      objectFit: tile || flag ? 'contain' : 'cover',
      ...(tile ? { background: '#f4f4f5', padding: '2px', boxSizing: 'border-box' } : {}),
    },
    onerror: (error) => error.currentTarget.remove(),
  });
}

/* The weekly close nearest a timestamp — markers and readouts quote the
   price the chart actually plots for that week. */
function nearestClose(ms) {
  const points = state.points;
  let lo = 0;
  let hi = points.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (points[mid].t <= ms) lo = mid; else hi = mid;
  }
  return ms - points[lo].t <= points[hi].t - ms ? points[lo] : points[hi];
}

function rangeStartMs() {
  if (state.range === 'all') {
    /* All range spans every moment, including the pre-price-series
       events (whitepaper 2008, genesis 2009, Pizza Day, first
       halving): the axis starts a little before the earliest event
       so its marker clears the plot edge. The price line itself
       still begins at the first weekly close — nothing is invented
       for the years before the series. */
    const earliest = Math.min(...state.events.map((event) => event.ms));
    return Math.min(state.points[0].t, earliest - 120 * 86_400_000);
  }
  return Date.UTC(Number(state.range), 0, 1);
}

function visiblePoints() {
  const start = rangeStartMs();
  return state.points.filter((point) => point.t >= start);
}

function visibleEvents(t0, t1) {
  return state.events.filter((event) =>
    event.ms >= t0 && event.ms <= t1
    && (state.category === 'All' || event.category === state.category));
}

/* Pan + zoom, the round-#22 model from the projects revenue chart and
   the airdrop price charts: a horizontal drag pans the window, the
   wheel and a two-pointer pinch zoom it around the pointer, and a
   double-click restores the range's base window. state.zoom holds the
   window in ms; null is the base window itself. Gesture state is
   module-level, so a mid-drag re-render — which rebuilds the svg —
   keeps the same drag going. */
const WEEK_MS = 7 * 86_400_000;
const MIN_ZOOM_SPAN = 26 * WEEK_MS;
const pointers = new Map();
let gesture = null;
let suppressMarkerClick = false;
/* Whether the press cycle that just ended actually moved (a pan or a
   pinch). The svg click handler reads and clears it to tell a genuine
   background tap from a drag's tail click, without depending on the
   timer ordering suppressMarkerClick relies on. */
let lastPressMoved = false;
let drawQueued = false;

function baseWindowMs() {
  const base = visiblePoints();
  return { t0: rangeStartMs(), t1: base[base.length - 1].t };
}

function setZoom(start, span) {
  const base = baseWindowMs();
  const fullSpan = base.t1 - base.t0;
  const clampedSpan = Math.min(Math.max(span, Math.min(MIN_ZOOM_SPAN, fullSpan)), fullSpan);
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

/* Linear gridlines: a 1/2/2.5/5 step ladder, at most ~6 lines. */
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

/* Log gridlines: [1, 2, 5] × 10^k inside the domain, thinned to the
   [1, 5] set when the full ladder would crowd the axis. */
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
  const host = $('momentChart');
  if (!host || !state.points) return;
  const basePoints = visiblePoints();
  if (!basePoints.length) return;

  const width = Math.max(300, host.clientWidth || 720);
  const height = width < 560 ? 340 : 400;
  const view = {
    left: width < 560 ? 46 : 54,
    right: 16,
    top: 14,
    bottom: 30,
  };
  view.plotW = width - view.left - view.right;
  view.plotH = height - view.top - view.bottom;

  /* The effective window: the range's base window, or the pan/zoom
     window clamped inside it (setZoom re-clamps, so a stored zoom can
     never outlive its base). winPoints — strictly inside the window —
     drive the y domain, the markers and the hover geometry; drawPoints
     add the nearest close outside each edge so the curve spans the
     full plot width, and the plot clip keeps those extra segments
     from painting outside. */
  const baseT0 = rangeStartMs();
  const baseT1 = basePoints[basePoints.length - 1].t;
  if (state.zoom) setZoom(state.zoom.t0, state.zoom.t1 - state.zoom.t0);
  const t0 = state.zoom ? state.zoom.t0 : baseT0;
  const t1 = state.zoom ? state.zoom.t1 : baseT1;
  const winPoints = basePoints.filter((point) => point.t >= t0 && point.t <= t1);
  /* A deep zoom into the pre-series years has no price points at all:
     the axis and markers still render, with the y domain taken from
     the full series so the scale never jumps. */
  const domainPoints = winPoints.length ? winPoints : basePoints;
  const firstIdx = winPoints.length ? basePoints.indexOf(winPoints[0]) : -1;
  const lastIdx = winPoints.length ? basePoints.indexOf(winPoints[winPoints.length - 1]) : -1;
  const drawPoints = winPoints.length ? [
    ...(firstIdx > 0 ? [basePoints[firstIdx - 1]] : []),
    ...winPoints,
    ...(lastIdx < basePoints.length - 1 ? [basePoints[lastIdx + 1]] : []),
  ] : [];
  const xFor = (ms) => view.left + ((ms - t0) / (t1 - t0)) * view.plotW;

  const values = domainPoints.map((point) => point.v);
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
  state.geom = { points: winPoints, xFor, yFor, view, width, height, t0, t1 };

  const svg = svgEl('svg', {
    class: 'moment-chart-svg',
    viewBox: `0 0 ${width} ${height}`,
    'aria-label': 'Bitcoin weekly closing price with major market events marked on the curve.',
  });

  /* Y grid: dashed lines with compact $ labels ending 8px left of the
     plot edge, the halving chart's axis treatment. */
  for (const tick of yTicks) {
    const y = yFor(tick);
    svg.append(
      svgEl('line', { class: 'chart-grid-line', x1: view.left, x2: width - view.right, y1: y, y2: y }),
      svgEl('text', { class: 'chart-axis-label', x: view.left - 8, y: y + 4, 'text-anchor': 'end' }, fmtUsdShort(tick)),
    );
  }

  /* X grid: year ticks thinned to a minimum centre gap — 64px on wide
     plots, 46px on narrow ones (the halving chart's mobile pass). A
     sub-year window (deep zoom) would leave that axis bare, so it
     falls back to month ticks thinned by the same minimum gap. */
  const yearsSpan = (t1 - t0) / (365.25 * 86_400_000);
  const minGap = width < 560 ? 46 : 64;
  if (yearsSpan >= 1) {
    const pxPerYear = view.plotW / yearsSpan;
    const step = [1, 2, 5, 10, 20].find((candidate) => candidate * pxPerYear >= minGap) || 20;
    const firstYear = new Date(t0).getUTCFullYear();
    const lastYear = new Date(t1).getUTCFullYear();
    const tickYears = [];
    for (let year = Math.ceil(firstYear / step) * step; year <= lastYear; year += step) {
      tickYears.push(year);
    }
    /* The final year joins only when it clears the previous label — the
       halving chart's end-tick rule. */
    if (tickYears.length && lastYear > tickYears[tickYears.length - 1]
      && (lastYear - tickYears[tickYears.length - 1]) * pxPerYear >= minGap) {
      tickYears.push(lastYear);
    }
    for (const year of tickYears) {
      const x = xFor(Date.UTC(year, 0, 1));
      if (x < view.left - 1 || x > view.left + view.plotW + 1) continue;
      svg.append(
        svgEl('line', { class: 'chart-grid-line', x1: x, x2: x, y1: view.top, y2: view.top + view.plotH }),
        svgEl('text', { class: 'chart-axis-label', x, y: height - 8, 'text-anchor': 'middle' }, String(year)),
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
      if (cursor >= t0) {
        if (monthCount % monthStep === 0) {
          const x = xFor(cursor);
          const date = new Date(cursor);
          svg.append(
            svgEl('line', { class: 'chart-grid-line', x1: x, x2: x, y1: view.top, y2: view.top + view.plotH }),
            svgEl('text', { class: 'chart-axis-label', x, y: height - 8, 'text-anchor': 'middle' },
              date.getUTCMonth() === 0 ? String(date.getUTCFullYear()) : monthFmt.format(date)),
          );
        }
        monthCount += 1;
      }
      const next = new Date(cursor);
      next.setUTCMonth(next.getUTCMonth() + 1);
      cursor = next.getTime();
    }
  }

  /* Area fill, then the price line itself, drawn from drawPoints so
     the curve reaches both plot edges at any zoom. */
  let line = '';
  drawPoints.forEach((point, index) => {
    line += `${index ? 'L' : 'M'}${xFor(point.t).toFixed(1)} ${yFor(point.v).toFixed(1)}`;
  });
  /* Pre-market baseline: when the window starts before the first
     sourced close (Jul 2010), the line runs along the bottom axis
     from the plot edge to that first close, so the whitepaper,
     genesis and Pizza Day markers sit exactly on the line too.
     No price is invented — the baseline is the zero/no-market level
     and those readouts still quote '—'. */
  if (drawPoints.length && drawPoints[0].t > t0) {
    const bottom = (view.top + view.plotH).toFixed(1);
    line = `M${view.left.toFixed(1)} ${bottom}L${xFor(drawPoints[0].t).toFixed(1)} ${bottom}${line.slice(1)}`;
  }
  /* The area closes under the first drawn close, not the plot edge,
     so the pre-series years stay empty instead of painted. */
  const area = drawPoints.length
    ? `${line}L${xFor(drawPoints[drawPoints.length - 1].t).toFixed(1)} ${view.top + view.plotH}L${xFor(drawPoints[0].t).toFixed(1)} ${view.top + view.plotH}Z`
    : '';

  /* Everything inside the plot — area, line, hover layer, markers —
     sits in one group clipped to the plot rect, so panning and
     zooming never paint outside the plot area. */
  svg.append(svgEl('defs', {},
    svgEl('clipPath', { id: 'moment-plot-clip' },
      svgEl('rect', { x: view.left, y: view.top, width: view.plotW, height: view.plotH }))));
  const plot = svgEl('g', { 'clip-path': 'url(#moment-plot-clip)' });
  plot.append(
    svgEl('path', { class: 'moment-area', d: area }),
    svgEl('path', { class: 'moment-line', d: line }),
  );
  svg.append(plot);

  /* Hover layer sits above the line but below the markers, so a marker
     under the pointer still takes its own clicks. */
  state.hoverLayer = svgEl('g', { class: 'moment-hover-layer' });
  plot.append(state.hoverLayer);

  /* Event markers: one focusable group per event inside the window
     and the active category — all 32 in the All range. Every marker
     centre sits exactly on the price curve at its event date: the
     value is interpolated between the surrounding weekly closes (the
     readout still quotes the nearest close), and pre-market events
     (whitepaper, genesis, Pizza Day — before the first sourced
     close in Jul 2010) sit on the baseline extension of the line.
     Low markers stay tappable through an invisible 44px hit circle,
     not by floating above the curve. */
  state.selectedXY = null;
  const plotBottom = view.top + view.plotH;
  const curveValueAt = (ms) => {
    const points = state.points;
    if (ms <= points[0].t) return null;
    let lo = 0;
    let hi = points.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (points[mid].t <= ms) lo = mid; else hi = mid;
    }
    const span = points[hi].t - points[lo].t;
    const frac = span ? (ms - points[lo].t) / span : 0;
    return points[lo].v + (points[hi].v - points[lo].v) * frac;
  };
  const markerEvents = visibleEvents(t0, t1).slice().sort((a, b) => a.ms - b.ms);
  for (const event of markerEvents) {
    const x = xFor(event.ms);
    const curveValue = curveValueAt(event.ms);
    const y = curveValue == null ? plotBottom : yFor(curveValue);
    const isSelected = event.id === state.selectedId;
    if (isSelected) state.selectedXY = { x, y };
    const group = svgEl('g', {
      class: 'moment-marker-g',
      role: 'button',
      tabindex: '0',
      'aria-label': event.title,
    });
    group.append(svgEl('title', {}, event.title));
    group.append(svgEl('circle', {
      cx: x, cy: y, r: 22, fill: 'transparent',
    }));
    if (isSelected) {
      group.append(svgEl('circle', {
        class: `moment-marker-ring ${CATEGORY_CLASS[event.category]}`,
        cx: x, cy: y, r: 12.5,
      }));
    }
    group.append(svgEl('circle', {
      class: `moment-marker ${CATEGORY_CLASS[event.category]}`,
      cx: x, cy: y, r: isSelected ? 8 : 6.5,
    }));
    group.addEventListener('click', () => {
      /* A pan that started on this marker ends with a click on it too —
         that click is the drag's tail, not a selection. */
      if (suppressMarkerClick) return;
      select(event.id);
    });
    group.addEventListener('keydown', (keydownEvent) => {
      if (keydownEvent.key === 'Enter' || keydownEvent.key === ' ') {
        keydownEvent.preventDefault();
        select(event.id);
      }
    });
    plot.append(group);
  }

  /* Pan + zoom gestures, resolved from each event's own coordinates,
     never from hover state. Pointer capture rides on the pressed
     element itself, so a press on a marker still delivers its click
     to that marker; a drag past the 4px threshold pans instead, and
     the click it ends with is suppressed (see the marker handler).
     The svg carries touch-action: pan-y, so vertical gestures keep
     scrolling the page while horizontal ones pan. */
  const svgX = (clientX) => {
    const rect = svg.getBoundingClientRect();
    return (clientX - rect.left) * (state.geom.width / rect.width);
  };
  const msAtClientX = (clientX) => {
    const geom = state.geom;
    return geom.t0 + ((svgX(clientX) - geom.view.left) / geom.view.plotW) * (geom.t1 - geom.t0);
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
        const rect = svg.getBoundingClientRect();
        const dMs = -((dx / rect.width) * geom.width / geom.view.plotW) * gesture.span;
        setZoom(gesture.winT0 + dMs, gesture.span);
        state.hoverLayer?.replaceChildren();
        scheduleRender();
        return;
      }
    }
    if (event.pointerType === 'touch') return;
    const ms = msAtClientX(event.clientX);
    let best = null;
    for (const point of geom.points) {
      if (!best || Math.abs(point.t - ms) < Math.abs(best.t - ms)) best = point;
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
    $('momentCursor').textContent = `${fmtDate(best.t)} · ${fmtPrice(best.v)}`;
  });
  const endPointer = (event) => {
    const finished = gesture;
    pointers.delete(event.pointerId);
    if (pointers.size === 1 && finished?.pinch) {
      /* One finger lifted mid-pinch: the remaining finger keeps
         panning, re-anchored where it is now. */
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
    lastPressMoved = Boolean(finished?.moved);
    host.classList.remove('is-dragging');
    if (finished?.moved) {
      suppressMarkerClick = true;
      setTimeout(() => { suppressMarkerClick = false; }, 0);
    }
  };
  svg.addEventListener('pointerup', endPointer);
  svg.addEventListener('pointercancel', endPointer);
  svg.addEventListener('pointerleave', () => {
    if (pointers.size) return;
    state.hoverLayer?.replaceChildren();
    syncCursor();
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
  svg.addEventListener('click', (event) => {
    /* Miss-tap reset: a genuine tap on the chart background — not on
       a marker, and not the tail of a pan or pinch — clears the
       inspection instead of leaving the chart stuck on a pinned
       event. Marker taps are claimed by the marker groups' own
       handler (and filtered out here by the closest check); drags
       are filtered out by the press-cycle record. */
    const pressMoved = lastPressMoved;
    lastPressMoved = false;
    if (pressMoved || suppressMarkerClick) return;
    if (event.target?.closest?.('.moment-marker-g')) return;
    resetInspection();
  });

  host.replaceChildren(svg);
  syncCursor();
  updateTip();
}

function syncCursor() {
  const cursor = $('momentCursor');
  if (!cursor) return;
  const event = selectedEvent();
  if (event) {
    cursor.textContent = `${fmtDate(event.ms)} · ${event.close == null ? '—' : fmtPrice(event.close)}`;
    return;
  }
  /* Neutral state: the cursor line quotes the latest weekly close,
     the same fact the neutral readout leads with. */
  const last = state.points?.[state.points.length - 1];
  cursor.textContent = last ? `${fmtDate(last.t)} · ${fmtPrice(last.v)}` : '';
}

/* The pinned preview box on the chart itself: the selected event's
   title and its exact weekly close, floated at the marker with a
   pointer triangle. Hidden whenever the selected marker falls outside
   the current range/category view. */
function updateTip() {
  const tip = $('momentTip');
  if (!tip) return;
  const event = selectedEvent();
  const xy = state.selectedXY;
  const geom = state.geom;
  if (!event || !xy || !geom) { tip.hidden = true; return; }
  tip.replaceChildren(
    el('span', { class: 'moment-tip-head' },
      iconImg(event, 18) || el('span', { class: 'moment-tip-dot', style: { background: CATEGORY_VAR[event.category] } }),
      el('span', { class: 'moment-tip-title' }, event.title),
    ),
    el('div', { class: 'moment-tip-meta num' },
      el('strong', {}, fmtDate(event.ms)),
      ' · ',
      el('strong', {}, event.close == null ? '—' : fmtPrice(event.close)),
    ),
  );
  tip.hidden = false;
  const xPct = (xy.x / geom.width) * 100;
  const yPct = (xy.y / geom.height) * 100;
  const below = yPct < 34;
  tip.classList.toggle('is-below', below);
  tip.style.left = `${xPct}%`;
  tip.style.top = `${yPct}%`;
  const shiftX = xPct < 20 ? '-14%' : xPct > 80 ? '-86%' : '-50%';
  tip.style.transform = below
    ? `translate(${shiftX}, 20px)`
    : `translate(${shiftX}, calc(-100% - 20px))`;
  /* Aim the triangle at the marker: measure where the box actually
     landed and offset the arrow by the difference. */
  const wrap = tip.parentElement;
  if (wrap) {
    const wrapRect = wrap.getBoundingClientRect();
    const tipRect = tip.getBoundingClientRect();
    if (wrapRect.width && tipRect.width) {
      const markerPx = (xPct / 100) * wrapRect.width;
      const arrowPx = Math.min(
        Math.max(markerPx - (tipRect.left - wrapRect.left), 12),
        tipRect.width - 12,
      );
      tip.style.setProperty('--tip-arrow-x', `${arrowPx}px`);
    }
  }
}

/* v12 §6.3: the readout's weekly-close price is a speed counter. The
   element is created once and re-inserted into every rebuilt readout,
   so stepping between events rolls the reels from the previous close
   instead of restarting. (The cursor line and the chart preview box
   keep their plain bold text.) */
const readoutPriceEl = el('strong', { class: 'num' });

function renderReadout() {
  const host = $('momentReadout');
  if (!host) return;
  const event = selectedEvent();
  if (!event) {
    /* Neutral state (entered only via the miss-tap reset): the
       readout summarises the baked series itself — its span and its
       latest weekly close. Every figure comes from moment-prices.json. */
    if (!state.points?.length) { host.replaceChildren(); return; }
    const first = state.points[0];
    const last = state.points[state.points.length - 1];
    setSpeedValue(readoutPriceEl, fmtPrice(last.v));
    host.replaceChildren(
      el('p', { class: 'moment-readout-date' },
        el('strong', { class: 'num' }, fmtDate(last.t)),
        ` · ${t('moment.latestClose')} `,
        readoutPriceEl,
      ),
      el('p', { class: 'moment-readout-summary' },
        t('moment.seriesSpan')
          .replace('{weeks}', String(state.points.length))
          .replace('{from}', fmtDate(first.t))
          .replace('{to}', fmtDate(last.t)),
      ),
    );
    return;
  }
  setSpeedValue(readoutPriceEl, event.close == null ? '—' : fmtPrice(event.close));
  host.replaceChildren(
    el('span', { class: 'moment-chip is-static' },
      el('span', { class: 'moment-chip-dot', style: { background: CATEGORY_VAR[event.category] } }),
      t(CATEGORY_KEY[event.category], event.category),
    ),
    el('div', { class: 'moment-readout-head' },
      iconImg(event, 28),
      flagImg(event, 20, 14),
      el('h3', { class: 'moment-readout-title' }, event.title),
    ),
    el('p', { class: 'moment-readout-date' },
      el('strong', { class: 'num' }, fmtDate(event.ms)),
      ` · ${t('moment.btcWeeklyClose')} `,
      readoutPriceEl,
    ),
    el('p', { class: 'moment-readout-summary' }, event.summary),
    el('p', { class: 'moment-readout-detail' }, event.detail),
    el('p', { class: 'moment-source' },
      el('span', { class: 'source-label' }, t('common.source')),
      el('a', {
        class: 'source-chip',
        href: event.source.url,
        target: '_blank',
        rel: 'noreferrer',
      }, event.source.label),
    ),
  );
}

function renderTimeline() {
  const host = $('momentTimeline');
  if (!host) return;
  const rows = state.events.filter((event) =>
    state.category === 'All' || event.category === state.category);
  host.replaceChildren(...rows.map((event) => el('button', {
    type: 'button',
    class: `moment-row${event.id === state.selectedId ? ' is-active' : ''}`,
    onclick: () => select(event.id),
  },
    el('span', { class: 'moment-row-date' }, fmtDate(event.ms)),
    el('span', { class: 'moment-row-dot', style: { background: CATEGORY_VAR[event.category] } }),
    el('span', { class: 'moment-row-main' },
      el('span', { class: 'moment-row-title' }, iconImg(event, 20), flagImg(event, 18, 13), el('span', { class: 'moment-row-title-text' }, event.title)),
      el('span', { class: 'moment-row-summary' }, event.summary),
    ),
  )));
}

function renderChips() {
  const host = $('momentChips');
  if (!host) return;
  const chip = (value, label, category) => {
    const button = el('button', {
      type: 'button',
      class: `moment-chip${state.category === value ? ' is-active' : ''}`,
      'aria-pressed': String(state.category === value),
      onclick: () => {
        state.category = value;
        state.zoom = null;
        renderChips();
        renderChart();
        renderTimeline();
        renderNav();
      },
    },
      category
        ? el('span', { class: 'moment-chip-dot', style: { background: CATEGORY_VAR[category] } })
        : null,
      label,
    );
    if (category && state.category === value) {
      button.style.setProperty('--moment-cat', CATEGORY_VAR[category]);
    }
    return button;
  };
  host.replaceChildren(
    chip('All', t('moment.all'), null),
    ...CATEGORIES.map((category) => chip(category, t(CATEGORY_KEY[category], category), category)),
  );
}

function syncRangeLabels() {
  const select = $('momentRange');
  if (!select) return;
  for (const option of select.options) {
    option.textContent = option.value === 'all'
      ? t('moment.rangeAll')
      : t('moment.rangeSince').replace('{year}', option.value);
  }
  select.value = state.range;
}

function syncScaleToggle() {
  const group = $('momentScaleToggle');
  if (!group) return;
  for (const button of group.querySelectorAll('[data-scale]')) {
    button.textContent = button.dataset.scale === 'log' ? t('moment.scaleLog') : t('moment.scaleLinear');
    button.classList.toggle('is-active', button.dataset.scale === state.scale);
  }
}

function select(id) {
  state.selectedId = id;
  renderChart();
  renderReadout();
  renderTimeline();
  renderNav();
}

/* Miss-tap reset (chart background tap): clear the pin, restore the
   current range's full window and let the readout fall back to its
   neutral series summary. The page's initial state is untouched —
   this is only reachable from the background tap, and any later
   marker, timeline row or Prev/Next step recovers a full selection. */
function resetInspection() {
  if (!state.selectedId && !state.zoom) return;
  state.selectedId = null;
  state.zoom = null;
  renderChart();
  renderReadout();
  renderTimeline();
  renderNav();
}

/* The Prev/Next stepping list: the events the chart can actually
   mark right now — inside the current range and the active category
   filter — in chronological order. */
function steppableEvents() {
  if (!state.points) return [];
  const base = baseWindowMs();
  return visibleEvents(base.t0, base.t1).slice().sort((a, b) => a.ms - b.ms);
}

function stepEvent(direction) {
  const list = steppableEvents();
  if (!list.length) return;
  const index = list.findIndex((event) => event.id === state.selectedId);
  let target;
  if (index === -1) {
    /* No selection in the list (neutral state, or the selection is
       filtered out): Next starts at the first visible event, Prev
       at the last. */
    target = direction > 0 ? list[0] : list[list.length - 1];
  } else {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= list.length) return;
    target = list[nextIndex];
  }
  /* Keep the stepped-to marker inside the pan/zoom window: shift the
     window by the minimum amount (same span, a small pad so the
     marker clears the plot clip) when the event sits outside it. */
  if (state.zoom && (target.ms < state.zoom.t0 || target.ms > state.zoom.t1)) {
    const span = state.zoom.t1 - state.zoom.t0;
    const pad = span * 0.03;
    setZoom(target.ms < state.zoom.t0 ? target.ms - pad : target.ms + pad - span, span);
  }
  select(target.id);
}

/* Prev/Next row under the readout: chevron buttons at the edges, the
   position counter between them. Built once; renderNav() only
   refreshes labels, disabled states and the counter, so stepping
   never rebuilds the focused button. */
const navRefs = { root: null, prev: null, next: null, count: null, prevLabel: null, nextLabel: null };

function chevronIcon(direction) {
  return svgEl('svg', {
    class: 'moment-nav-icon',
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': 2,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
  }, svgEl('path', { d: direction < 0 ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6' }));
}

function buildNav() {
  const root = $('momentNav');
  if (!root) return;
  navRefs.root = root;
  navRefs.prevLabel = el('span', {}, '');
  navRefs.nextLabel = el('span', {}, '');
  navRefs.prev = el('button', {
    type: 'button', class: 'moment-nav-btn', onclick: () => stepEvent(-1),
  }, chevronIcon(-1), navRefs.prevLabel);
  navRefs.next = el('button', {
    type: 'button', class: 'moment-nav-btn', onclick: () => stepEvent(1),
  }, navRefs.nextLabel, chevronIcon(1));
  navRefs.count = el('span', { class: 'moment-nav-count num', 'aria-live': 'polite' });
  root.replaceChildren(navRefs.prev, navRefs.count, navRefs.next);
  root.hidden = false;
}

function renderNav() {
  if (!navRefs.root || !state.points) return;
  navRefs.prevLabel.textContent = t('moment.prev');
  navRefs.nextLabel.textContent = t('moment.next');
  const list = steppableEvents();
  const index = list.findIndex((event) => event.id === state.selectedId);
  navRefs.prev.disabled = !list.length || index === 0;
  navRefs.next.disabled = !list.length || index === list.length - 1;
  /* The position shows only when the selection is in the visible
     list; the denominator always stays honest. */
  navRefs.count.textContent = !list.length
    ? '—'
    : index >= 0 ? `${index + 1} / ${list.length}` : `— / ${list.length}`;
}

async function fetchJson(url, label) {
  const response = await fetch(url, { headers: { accept: 'application/json' } });
  if (!response.ok) throw new Error(`${label} HTTP ${response.status}`);
  return response.json();
}

async function init() {
  const rangeSelect = $('momentRange');
  if (rangeSelect) {
    const slot = rangeSelect.parentElement;
    slot.append(selectBox(rangeSelect, 'calendar'));
    rangeSelect.addEventListener('change', () => {
      state.range = rangeSelect.value;
      state.zoom = null;
      renderChart();
      renderNav();
    });
  }
  const scaleGroup = $('momentScaleToggle');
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
  syncRangeLabels();
  syncScaleToggle();
  $('momentCursor').textContent = `${t('common.loading')}…`;

  try {
    const [prices, moments] = await Promise.all([
      fetchJson('/assets/data/moment-prices.json', 'Moment prices'),
      fetchJson('/assets/data/moments.json', 'Moment events'),
    ]);
    if (!Array.isArray(prices?.points) || !Array.isArray(moments?.events)) {
      throw new Error('Moment payload malformed');
    }
    state.points = prices.points
      .map(([sec, close]) => ({ t: sec * 1000, v: close }))
      .sort((a, b) => a.t - b.t);
    state.events = moments.events.map((event) => {
      const ms = Date.parse(event.date);
      return { ...event, ms, close: ms < state.points[0].t ? null : nearestClose(ms).v };
    });
    const countEl = $('momentCount');
    if (countEl) countEl.textContent = String(state.events.length);
    const countSub = $('momentCountSub');
    if (countSub && state.events.length) {
      const years = state.events.map((event) => new Date(event.ms).getUTCFullYear());
      countSub.textContent = `Major events · ${Math.min(...years)}–${Math.max(...years)}`;
    }
    state.selectedId = state.events.some((event) => event.id === 'ftx-bankruptcy')
      ? 'ftx-bankruptcy'
      : state.events[0]?.id ?? null;

    renderChips();
    renderChart();
    renderReadout();
    renderTimeline();
    buildNav();
    renderNav();

    let resizeTimer;
    const observer = new ResizeObserver(() => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(renderChart, 80);
    });
    observer.observe($('momentChart'));
  } catch (error) {
    console.error(error);
    $('momentCursor').textContent = t('common.error');
    $('momentChart').replaceChildren(el('p', { class: 'error' }, error.message));
    $('momentTimeline').replaceChildren(el('p', { class: 'error' }, error.message));
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

window.addEventListener('localechange', () => {
  syncRangeLabels();
  syncScaleToggle();
  if (!state.points) return;
  renderChips();
  renderChart();
  renderReadout();
  renderTimeline();
  renderNav();
});
