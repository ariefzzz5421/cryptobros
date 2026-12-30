/* Per-token price chart for the airdrop case pages (Fullstack UI
   Architect v5 §7 Pattern B): a daily closing-price area chart in the
   site's shadcn language — dashed hairline grid, 12px muted tabular
   ticks, dashed crosshair, floating tooltip card — with a timeframe
   dropdown box (1M / 6M / 1Y / All) and a dashed marker on the day the airdrop
   was distributed (plus a subtler one at the claim deadline where the
   research verified one). The chart pans and zooms like the projects
   revenue chart: drag to pan, wheel or pinch to zoom around the
   pointer, double-click to restore the range Select's base window.

   Data is a build-time snapshot, not a runtime fetch: round #17's
   live chain (CoinGecko → Binance → OKX → Kraken from the visitor's
   browser) stalled or failed on real devices and left the panel
   empty, so each token's full daily history was researched (true
   first-traded day first), captured from the public APIs, and baked
   into assets/data/airdrop-price-history.json — the same snapshot
   pattern as the projects pages. This module reads only that
   same-origin file: zero third-party requests, no live refresh, and
   the airdrop marker clamps to the first traded day for the few
   tokens whose launch predates every reachable series. */

import { el } from './utils.js';
import { t, localeTag } from './i18n.js';
import { fmtAirdropDate } from './airdrop-config.js';
import { selectBox } from './select-box.js';
import { airdropLogoUrl, airdropInitials } from './airdrop-leaderboard.js';
import { publisherIcon } from './source-brands.js';

/* The live ("now") price, shared between the counter above the chart and
   the Now marker on the chart's right edge. The last real reading is
   cached in sessionStorage so the marker is already in place on a revisit
   or a range change instead of popping in after the first poll; the poll
   then moves it to the fresh price. A cached reading older than five
   minutes is not reused. */
const LIVE_CACHE_TTL = 5 * 60_000;
function readLiveCache(slug) {
  try {
    const raw = sessionStorage.getItem(`cb-airdrop-live:${slug}`);
    if (!raw) return null;
    const { price, at } = JSON.parse(raw);
    if (Number.isFinite(price) && price > 0 && Date.now() - at < LIVE_CACHE_TTL) return price;
  } catch { /* private mode / corrupt cache: no marker seed */ }
  return null;
}
function writeLiveCache(slug, price) {
  try {
    sessionStorage.setItem(`cb-airdrop-live:${slug}`, JSON.stringify({ price, at: Date.now() }));
  } catch { /* storage unavailable: marker still updates in-page */ }
}
function createLivePrice(item) {
  const listeners = new Set();
  return {
    price: readLiveCache(item.slug),
    /* Token logo shared with the Now chip: the counter resolves it (local
       asset first, API image fallback) and parks it here so the chip on
       the chart carries the same official icon. */
    icon: airdropLogoUrl({ symbol: item.tokenSymbol }) || null,
    setIcon(src) { if (src) this.icon = src; },
    set(price) {
      if (!Number.isFinite(price) || price <= 0) return;
      this.price = price;
      writeLiveCache(item.slug, price);
      listeners.forEach((fn) => fn(price));
    },
    subscribe(fn) { listeners.add(fn); },
  };
}

const NS = 'http://www.w3.org/2000/svg';
const DAY = 86400;

const svgNode = (tag, attrs = {}) => {
  const node = document.createElementNS(NS, tag);
  Object.entries(attrs).forEach(([key, value]) => {
    if (value != null) node.setAttribute(key, String(value));
  });
  return node;
};

const dayTs = (iso) => Math.floor(Date.parse(`${iso}T00:00:00Z`) / 1000);
const fmtDay = (ts) => new Intl.DateTimeFormat(localeTag(), {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
}).format(new Date(ts * 1000));
const fmtDayShort = (ts) => new Intl.DateTimeFormat(localeTag(), {
  day: 'numeric', month: 'short', timeZone: 'UTC',
}).format(new Date(ts * 1000));
const fmtMonthShort = (ts) => new Intl.DateTimeFormat(localeTag(), {
  month: 'short', year: '2-digit', timeZone: 'UTC',
}).format(new Date(ts * 1000));

/* Prices on these pages span five orders of magnitude (BONK at
   $0.00002, ICP in the hundreds), so formatting adapts its precision
   instead of fixing decimals. */
function fmtPrice(value) {
  if (!Number.isFinite(value)) return '—';
  if (value >= 100) return `$${value.toLocaleString(localeTag(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (value >= 1) return `$${value.toLocaleString(localeTag(), { minimumFractionDigits: 2, maximumFractionDigits: 3 })}`;
  if (value >= 0.01) return `$${value.toLocaleString(localeTag(), { minimumFractionDigits: 4, maximumFractionDigits: 5 })}`;
  return `$${Number(value.toPrecision(3))}`;
}
/* Market cap / FDV read as compact dollars ($123.4M, $1.23B). An
   unpublished value is a dash, never an estimate. */
function fmtCompactUsd(value) {
  if (!Number.isFinite(value) || value <= 0) return '—';
  return new Intl.NumberFormat(localeTag(), {
    style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 2,
  }).format(value);
}
function fmtTick(value) {
  if (value === 0) return '$0';
  if (value >= 100) return `$${Math.round(value).toLocaleString(localeTag())}`;
  if (value >= 1) return `$${Number(value.toFixed(2))}`;
  if (value >= 0.01) return `$${Number(value.toFixed(4))}`;
  if (value >= 0.001) return `$${Number(value.toPrecision(2))}`;
  return `$${value.toExponential(0)}`; /* $2e-5 fits the axis gutter */
}

function niceScale(max) {
  if (!(max > 0)) return { step: 1, top: 1 };
  const raw = max / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((c) => c >= raw) || 10 * mag;
  return { step, top: step * Math.ceil(max / step) };
}

/* X ticks generated from the visible window, formatted by its span:
   ≤120 days read as day + month ("12 Nov"), ≤~2 years as month + year
   ("Nov 25"), longer spans as plain years ("2019"). The first and last
   visible days are always candidates; every label is clamped inside
   the plot and a collision pass drops any label whose box would touch
   its neighbour, so no label ever overlaps or clips — at any zoom.
   Widths are generous estimates for the 12px axis font. (Same pattern
   as the projects revenue chart.) */
const TICK_WIDTH = { day: 44, month: 50, year: 36 };
function axisTicks(rows, x, plotLeft, plotRight) {
  if (!rows.length) return [];
  const firstTs = rows[0][0];
  const lastTs = rows.at(-1)[0];
  const spanDays = (lastTs - firstTs) / DAY;
  const mode = spanDays <= 120 ? 'day' : spanDays <= 730 ? 'month' : 'year';
  const format = mode === 'day'
    ? fmtDayShort
    : mode === 'month'
      ? fmtMonthShort
      : (ts) => String(new Date(ts * 1000).getUTCFullYear());
  const half = TICK_WIDTH[mode] / 2;
  const candidates = [firstTs];
  if (mode === 'day') {
    const stride = spanDays <= 45 ? 7 : spanDays <= 90 ? 14 : 21;
    for (let ts = firstTs + stride * DAY; ts < lastTs; ts += stride * DAY) candidates.push(ts);
  } else if (mode === 'month') {
    const first = new Date(firstTs * 1000);
    let ts = Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 1) / 1000;
    while (ts < lastTs) {
      candidates.push(ts);
      const cursor = new Date(ts * 1000);
      ts = Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1) / 1000;
    }
  } else {
    const firstYear = new Date(firstTs * 1000).getUTCFullYear();
    for (let year = firstYear; ; year += 1) {
      const ts = Date.UTC(year, 0, 1) / 1000;
      if (ts >= lastTs) break;
      if (ts > firstTs) candidates.push(ts);
    }
  }
  candidates.push(lastTs);
  const kept = [];
  for (const ts of candidates) {
    const label = format(ts);
    if (kept.length && kept.at(-1).label === label) continue;
    const cx = Math.min(Math.max(x(ts), plotLeft + half), plotRight - half);
    if (kept.length && cx - half < kept.at(-1).cx + kept.at(-1).half + 6) continue;
    kept.push({ ts, label, cx, half });
  }
  return kept;
}

/* --- Snapshot data --------------------------------------------------------
   The baked file is the cache: one same-origin JSON holding every
   case's [[yyyymmdd, close], ...] series plus the per-token source
   name and the capture date. It is fetched at most once per page and
   memoised in module scope; nothing is ever requested from a
   third-party API at runtime. */

const HISTORY_URL = '/assets/data/airdrop-price-history.json';
let historyPromise = null;

function loadHistory() {
  if (!historyPromise) {
    historyPromise = fetch(HISTORY_URL, { headers: { accept: 'application/json' } })
      .then((response) => (response.ok ? response.json() : null))
      .catch(() => null);
  }
  return historyPromise;
}

const dayToTs = (yyyymmdd) => {
  const year = Math.floor(yyyymmdd / 10000);
  const month = Math.floor((yyyymmdd % 10000) / 100);
  const day = yyyymmdd % 100;
  return Date.UTC(year, month - 1, day) / 1000;
};

async function loadSeries(item) {
  const data = await loadHistory();
  const raw = data?.series?.[item.slug];
  if (!Array.isArray(raw) || !raw.length) return null;
  const rows = raw
    .map(([day, close]) => [dayToTs(day), close])
    .filter(([ts, close]) => Number.isFinite(ts) && Number.isFinite(close) && close > 0)
    .sort((a, b) => a[0] - b[0]);
  if (!rows.length) return null;
  return { source: data.source?.[item.slug] || '', rows, asOf: data.asOf || null };
}

/* --- Chart -------------------------------------------------------------- */

const RANGES = [
  ['1m', '1M', 30],
  ['6m', '6M', 182],
  ['1y', '1Y', 365],
  ['all', null, Infinity],
];
const rangeLabel = (key, label) => (key === 'all' ? t('common.all') : label);
const MIN_WINDOW = 7 * DAY;

function renderChart(holder, section, item, series, counter, livePrice) {
  const rows = series.rows;
  const airdropTs = dayTs(item.airdropDate);
  const claimEndTs = item.claimEnd ? dayTs(item.claimEnd) : null;

  /* The marker sits on the nearest traded day; an airdrop that predates
     the series (the token listed later, or the public history starts
     after the drop) clamps to the first day of the series. */
  const markerIndex = (() => {
    if (airdropTs <= rows[0][0]) return 0;
    let best = 0;
    let bestDist = Infinity;
    rows.forEach(([ts], index) => {
      const dist = Math.abs(ts - airdropTs);
      if (dist < bestDist) { bestDist = dist; best = index; }
    });
    return best;
  })();
  const claimIndex = claimEndTs == null ? -1 : (() => {
    if (claimEndTs < rows[0][0] || claimEndTs > rows.at(-1)[0]) return -1;
    let best = 0;
    let bestDist = Infinity;
    rows.forEach(([ts], index) => {
      const dist = Math.abs(ts - claimEndTs);
      if (dist < bestDist) { bestDist = dist; best = index; }
    });
    return best === markerIndex ? -1 : best;
  })();

  const fullStart = rows[0][0];
  const fullEnd = rows.at(-1)[0];
  const fullSpan = Math.max(fullEnd - fullStart, DAY);

  /* The range Select sets the base window; pan/zoom then moves the
     window freely until a range is picked again or a double-click
     restores the base window (the round-#22 projects-chart model). */
  const baseWindow = (rangeKey) => {
    const days = RANGES.find(([key]) => key === rangeKey)[2];
    if (!Number.isFinite(days) || days * DAY >= fullSpan) return { start: fullStart, end: fullEnd };
    return { start: fullEnd - (days - 1) * DAY, end: fullEnd };
  };
  const state = {
    range: 'all',
    hover: null,
    selectedTs: rows[markerIndex][0],
    win: baseWindow('all'),
  };
  const setWindow = (start, span) => {
    const clampedSpan = Math.min(Math.max(span, Math.min(MIN_WINDOW, fullSpan)), fullSpan);
    const clampedStart = Math.min(Math.max(start, fullStart), fullEnd - clampedSpan);
    state.win = { start: clampedStart, end: clampedStart + clampedSpan };
  };
  let drawQueued = false;
  const scheduleDraw = () => {
    if (drawQueued) return;
    drawQueued = true;
    requestAnimationFrame(() => { drawQueued = false; draw(); });
  };

  /* v8 §7.1: the range is a compact dropdown box with a Clock glyph,
     not a pill row — same ranges, same default; it now sets the base
     window instead of slicing directly. */
  const rangeSelect = el('select', { class: 'month-select', 'aria-label': t('case.priceRangeAria') });
  rangeSelect.append(...RANGES.map(([key, label]) => el('option', { value: key }, rangeLabel(key, label))));
  rangeSelect.value = state.range;
  rangeSelect.addEventListener('change', () => {
    if (state.range === rangeSelect.value) return;
    state.range = rangeSelect.value;
    state.win = baseWindow(state.range);
    state.hover = null;
    draw();
  });

  const controls = el('div', { class: 'interactive-chart-controls' }, selectBox(rangeSelect, 'clock'));
  const stage = el('div', { class: 'interactive-chart-stage chart-shadcn pz-stage' });
  const live = el('div', { class: 'chart-selection', 'aria-live': 'polite' });
  const coverage = el('p', { class: 'chart-coverage' });
  holder.replaceChildren(counter, controls, stage, live, coverage);

  const rowsForWindow = () => rows.filter(([ts]) => ts >= state.win.start && ts <= state.win.end);

  /* Latest Now-marker nodes + scales from the most recent draw, so a poll
     can move the mark without redrawing (and disturbing) the whole chart. */
  const chartNow = { refs: null };
  function placeNow(price, isLive) {
    const refs = chartNow.refs;
    if (!refs || !Number.isFinite(price) || price <= 0) return;
    const my = refs.y(Math.min(price, refs.yMax));
    refs.line.setAttribute('y1', my);
    refs.line.setAttribute('y2', my);
    refs.halo.setAttribute('cy', my);
    refs.dot.setAttribute('cy', my);
    if (!refs.chip) {
      /* Token icon + label: the chip carries the token's own logo (same
         source as the live counter above the chart), initials only when
         no logo resolves anywhere. */
      refs.chipIcon = el('span', { class: 'price-now-icon', 'aria-hidden': 'true' },
        el('span', { class: 'price-now-icon-fallback' },
          airdropInitials({ symbol: item.tokenSymbol, project: item.project })));
      refs.chipText = el('span', { class: 'price-now-text' });
      refs.chip = el('span', { class: 'price-now-chip num' }, refs.chipIcon, refs.chipText);
      stage.append(refs.chip);
    }
    const iconSrc = livePrice?.icon || '';
    if (iconSrc && refs.chipIconSrc !== iconSrc) {
      refs.chipIconSrc = iconSrc;
      const img = el('img', {
        src: iconSrc, alt: '', width: '16', height: '16', decoding: 'async',
        onerror: () => { img.remove(); refs.chipIcon.classList.remove('has-logo'); refs.chipIconSrc = ''; },
      });
      refs.chipIcon.classList.add('has-logo');
      refs.chipIcon.prepend(img);
    }
    refs.chipText.textContent = isLive ? fmtPrice(price) : '';
    /* Chip sits centered directly ABOVE the mark dot (akk 26 Dec),
       clamped inside the stage so it never clips the right edge.
       The y-domain's >=18% headroom keeps room above the dot. */
    const chipWidth = refs.chip.offsetWidth || 110;
    const chipHeight = refs.chip.offsetHeight || 22;
    const left = Math.min(Math.max(refs.mx - chipWidth / 2, 8), Math.max(8, refs.width - chipWidth - 8));
    const top = my - chipHeight - 12;
    refs.chip.style.left = `${left}px`;
    refs.chip.style.top = `${Math.min(Math.max(top, 4), Math.max(4, refs.height - chipHeight - 4))}px`;
  }
  livePrice?.subscribe((price) => {
    const refs = chartNow.refs;
    /* A live price above the current y-domain needs a redraw to rescale;
       anything inside it just moves the mark. */
    if (!refs || price > refs.yMax * 0.98) { scheduleDraw(); return; }
    placeNow(price, true);
  });

  function draw() {
    rangeSelect.setAttribute('aria-label', t('case.priceRangeAria'));
    const allOption = rangeSelect.querySelector('option[value="all"]');
    if (allOption) allOption.textContent = t('common.all');
    rangeSelect.value = state.range;
    const view = rowsForWindow();
    if (!view.length) return;
    const count = view.length;
    const found = view.findIndex(([ts]) => ts === state.selectedTs);
    const selectedIndex = found >= 0 ? found : count - 1;
    const focusIndex = state.hover != null ? state.hover : selectedIndex;
    const [focusTs, focusValue] = view[focusIndex] || view.at(-1);
    const isMarkerFocus = state.hover == null && focusTs === rows[markerIndex][0] && found >= 0;
    live.replaceChildren(
      el('strong', {}, isMarkerFocus
        ? `${t('case.airdropMarker')} · ${fmtDay(focusTs)}`
        : fmtDay(focusTs)),
      el('span', { class: 'num' }, `${t('case.priceLabel')} ${fmtPrice(focusValue)}`),
    );
    coverage.replaceChildren(
      publisherIcon(series.source),
      el('span', {}, t('case.priceSnapshot')
        .replace('{date}', series.asOf ? fmtDay(dayTs(series.asOf)) : '')
        .replace('{source}', series.source)
        .replace('{from}', fmtDay(rows[0][0]))
        .replace('{to}', fmtDay(rows.at(-1)[0]))),
    );

    stage.replaceChildren();
    const width = Math.max(stage.clientWidth || 720, 300);
    const height = width < 560 ? 300 : 340;
    const pad = { top: 16, right: 12, bottom: 34, left: width < 560 ? 52 : 64 };
    const plotWidth = width - pad.left - pad.right;
    const plotHeight = height - pad.top - pad.bottom;
    const nowInWindow = fullEnd >= state.win.start && fullEnd <= state.win.end;
    const max = Math.max(
      ...view.map(([, v]) => v),
      nowInWindow && Number.isFinite(livePrice?.price) ? livePrice.price : 0,
    );
    /* v8 §5: the y domain keeps ≥18% headroom above the highest point. */
    const { step, top: yMax } = niceScale(max * 1.2);
    const firstTs = view[0][0];
    const lastTs = view.at(-1)[0];
    /* The x domain is the window itself, so panning slides the series
       smoothly instead of jumping a day at a time. */
    const span = Math.max(state.win.end - state.win.start, DAY);
    const x = (ts) => pad.left + ((ts - state.win.start) / span) * plotWidth;
    const y = (value) => pad.top + (1 - value / yMax) * plotHeight;

    const root = svgNode('svg', {
      viewBox: `0 0 ${width} ${height}`,
      role: 'img',
      tabindex: '0',
      'aria-label': t('case.priceAria')
        .replace('{symbol}', item.tokenSymbol)
        .replace('{from}', fmtDay(firstTs))
        .replace('{to}', fmtDay(lastTs)),
    });

    for (let value = 0; value <= yMax; value += step) {
      const gy = y(value);
      root.append(svgNode('line', { x1: pad.left, y1: gy, x2: width - pad.right, y2: gy, class: 'chart-grid-line' }));
      const label = svgNode('text', { x: pad.left - 8, y: gy + 4, 'text-anchor': 'end', class: 'chart-axis-label' });
      label.textContent = fmtTick(value);
      root.append(label);
    }

    const linePath = view.map(([ts, v], i) => `${i === 0 ? 'M' : 'L'}${x(ts).toFixed(2)},${y(v).toFixed(2)}`).join(' ');
    const areaPath = `${linePath} L${x(lastTs).toFixed(2)},${y(0)} L${x(firstTs).toFixed(2)},${y(0)} Z`;
    root.append(svgNode('path', { d: areaPath, class: 'history-area' }));
    root.append(svgNode('path', {
      d: linePath, class: 'history-line', fill: 'none', 'stroke-width': '1.75',
      'stroke-linejoin': 'round', 'stroke-linecap': 'round',
    }));

    axisTicks(view, x, pad.left, width - pad.right).forEach(({ label, cx }) => {
      const text = svgNode('text', {
        x: cx,
        y: pad.top + plotHeight + 22,
        'text-anchor': 'middle',
        class: 'chart-axis-label',
      });
      text.textContent = label;
      root.append(text);
    });

    /* Event markers. A marker is drawn when its day falls inside the
       visible window; in the All view the airdrop marker is always
       visible (clamped into the series if the drop predates it). */
    const chips = [];
    const drawMarker = (globalIndex, kind, labelText) => {
      if (globalIndex < 0) return;
      const [ts, value] = rows[globalIndex];
      if (ts < state.win.start || ts > state.win.end) return;
      const mx = x(ts);
      root.append(svgNode('line', {
        x1: mx, y1: pad.top, x2: mx, y2: pad.top + plotHeight,
        class: `price-marker-line is-${kind}`,
      }));
      root.append(svgNode('circle', {
        cx: mx, cy: y(value), r: kind === 'airdrop' ? 4.5 : 3.5,
        class: `price-marker-dot is-${kind}`,
      }));
      chips.push({ x: mx, kind, labelText });
    };
    drawMarker(markerIndex, 'airdrop', `${t('case.airdropMarker')} · ${fmtAirdropDate(item.airdropDate)}`);
    /* Peak marker: highest close inside the visible window. */
    const peakIndex = view.reduce((best, row, i) => row[1] > view[best][1] ? i : best, 0);
    const [peakTs, peakValue] = view[peakIndex];
    root.append(svgNode('circle', { cx: x(peakTs), cy: y(peakValue), r: 5, fill: '#f59e0b', stroke: 'var(--surface,#11141B)', 'stroke-width': 2, class: 'price-peak-dot' }));
    chips.push({ x: x(peakTs), kind: 'peak', labelText: `Peak ${fmtPrice(peakValue)} · ${fmtDay(peakTs)}` });
    if (claimIndex >= 0) {
      drawMarker(claimIndex, 'claim-end', `${t('case.claimEndMarker')} · ${fmtAirdropDate(item.claimEnd)}`);
    }

    /* Now marker: the current live price pinned to the chart's right edge
       — dashed guide across the plot, halo dot on the price, and a
       icon + $price chip (no "Now" word) centered above the dot, clamped
       inside the stage so it never clips.
       Seeded from the cached last reading (or the last snapshot close
       before the first poll lands) and moved in place by each poll, so
       panning/zooming/range changes keep the mark. Hidden only when the
       window is panned away from the right edge. */
    let nowRefs = null;
    if (nowInWindow) {
      const nowLine = svgNode('line', { x1: pad.left, x2: x(fullEnd), class: 'price-now-line' });
      const nowHalo = svgNode('circle', { cx: x(fullEnd), r: 9, class: 'price-now-halo' });
      const nowDot = svgNode('circle', { cx: x(fullEnd), r: 4.5, class: 'price-now-dot' });
      root.append(nowLine, nowHalo, nowDot);
      nowRefs = { line: nowLine, halo: nowHalo, dot: nowDot, chip: null, y, yMax, width, height, mx: x(fullEnd) };
      chartNow.refs = nowRefs;
      placeNow(livePrice?.price ?? rows.at(-1)[1], Boolean(livePrice?.price));
    } else {
      chartNow.refs = null;
    }

    const crosshair = svgNode('line', { y1: pad.top, y2: pad.top + plotHeight, class: 'history-crosshair', visibility: 'hidden' });
    const dot = svgNode('circle', { r: 4, class: 'history-hover-dot', visibility: 'hidden' });
    root.append(crosshair, dot);

    const placeFocus = (index, show) => {
      const [ts, v] = view[index] || view.at(-1);
      crosshair.setAttribute('x1', x(ts));
      crosshair.setAttribute('x2', x(ts));
      crosshair.setAttribute('visibility', show ? 'visible' : 'hidden');
      dot.setAttribute('cx', x(ts));
      dot.setAttribute('cy', y(v));
      dot.setAttribute('visibility', show ? 'visible' : 'hidden');
      const onMarker = ts === rows[markerIndex][0];
      live.replaceChildren(
        el('strong', {}, onMarker ? `${t('case.airdropMarker')} · ${fmtDay(ts)}` : fmtDay(ts)),
        el('span', { class: 'num' }, `${t('case.priceLabel')} ${fmtPrice(v)}`),
      );
    };

    const tip = el('div', { class: 'chart-hover-card', hidden: true });
    stage.append(root, tip);
    for (const chipInfo of chips) {
      const chip = el('span', { class: `price-marker-chip is-${chipInfo.kind}` }, chipInfo.labelText);
      stage.append(chip);
      const chipWidth = chip.offsetWidth || 120;
      const left = Math.min(Math.max(chipInfo.x - chipWidth / 2, 8), Math.max(8, width - chipWidth - 8));
      chip.style.left = `${left}px`;
      chip.style.top = '2px';
    }
    const showTip = (index, clientX, clientY) => {
      const [ts, v] = view[index];
      const onMarker = ts === rows[markerIndex][0];
      tip.replaceChildren(
        el('strong', {}, fmtDay(ts)),
        el('span', { class: 'chart-tip-row' },
          el('i', { class: 'chart-tip-dot' }),
          el('span', { class: 'chart-tip-label' }, t('case.priceLabel')),
          el('b', { class: 'chart-tip-value' }, fmtPrice(v)),
        ),
        onMarker
          ? el('span', { class: 'chart-tip-row' },
            el('i', { class: 'chart-tip-dot is-3' }),
            el('span', { class: 'chart-tip-label' }, t('case.airdropMarker')),
            el('b', { class: 'chart-tip-value' }, fmtAirdropDate(item.airdropDate)),
          )
          : null,
      );
      tip.hidden = false;
      const box = stage.getBoundingClientRect();
      const tipWidth = Math.min(tip.offsetWidth || 232, box.width - 16);
      const tipHeight = onMarker ? 76 : 56;
      let left = clientX - box.left + 14;
      if (left + tipWidth > box.width - 6) left = clientX - box.left - tipWidth - 10;
      left = Math.min(Math.max(8, left), Math.max(8, box.width - tipWidth - 8));
      let topPos = clientY - box.top + 14;
      if (topPos + tipHeight > box.height - 6) topPos = box.height - tipHeight - 6;
      tip.style.left = `${left}px`;
      tip.style.top = `${Math.max(6, topPos)}px`;
    };

    const overlay = svgNode('rect', {
      x: pad.left, y: pad.top, width: plotWidth, height: plotHeight,
      fill: 'transparent', class: 'history-overlay',
    });
    /* Pointer x in SVG units, and the timestamp under a client x —
       every gesture below is computed from the event's own coordinates,
       never from hover state, so a plain tap (which may fire no
       pointermove at all on touch) still lands on its day. */
    const svgX = (clientX) => {
      const box = root.getBoundingClientRect();
      return ((clientX - box.left) / box.width) * width;
    };
    const tsAtClientX = (clientX) => state.win.start
      + ((svgX(clientX) - pad.left) / plotWidth) * span;
    const indexFromEvent = (event) => {
      const pointerTs = tsAtClientX(event.clientX);
      let nearest = 0;
      let best = Infinity;
      view.forEach(([ts], i) => {
        const dist = Math.abs(ts - pointerTs);
        if (dist < best) { best = dist; nearest = i; }
      });
      return nearest;
    };

    /* Pan + zoom, the round-#22 model: a horizontal drag pans the
       window across the full series, the wheel and a two-pointer pinch
       zoom it around the pointer, and a double-click restores the
       range Select's base window. A press that never moves stays a
       click-to-select, resolved on pointerup so a drag never also
       selects. The overlay carries touch-action: pan-y (see .pz-stage),
       so vertical gestures keep scrolling the page while horizontal
       ones pan. The crosshair readout and the airdrop-day marker are
       drawn from the window, so both keep working at any zoom. */
    const pointers = new Map();
    let gesture = null;
    overlay.addEventListener('pointerdown', (event) => {
      try { overlay.setPointerCapture(event.pointerId); } catch { /* older engines */ }
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 1) {
        gesture = {
          moved: false,
          winStart: state.win.start,
          span: state.win.end - state.win.start,
          x0: event.clientX,
        };
      } else if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        gesture = {
          pinch: true,
          moved: true,
          dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
          span: state.win.end - state.win.start,
          midTs: tsAtClientX((a.x + b.x) / 2),
        };
        stage.classList.add('is-dragging');
        state.hover = null;
        tip.hidden = true;
      }
    });
    overlay.addEventListener('pointermove', (event) => {
      if (pointers.has(event.pointerId)) {
        pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      }
      if (gesture?.pinch && pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        const newSpan = gesture.span * (gesture.dist / dist);
        const frac = Math.min(Math.max((svgX((a.x + b.x) / 2) - pad.left) / plotWidth, 0), 1);
        setWindow(gesture.midTs - frac * newSpan, newSpan);
        scheduleDraw();
        return;
      }
      if (gesture && !gesture.pinch && pointers.size === 1) {
        const dx = event.clientX - gesture.x0;
        if (Math.abs(dx) > 4) gesture.moved = true;
        if (gesture.moved) {
          stage.classList.add('is-dragging');
          const box = root.getBoundingClientRect();
          const dTs = -((dx / box.width) * width / plotWidth) * gesture.span;
          setWindow(gesture.winStart + dTs, gesture.span);
          state.hover = null;
          tip.hidden = true;
          scheduleDraw();
          return;
        }
      }
      const nearest = indexFromEvent(event);
      state.hover = nearest;
      placeFocus(nearest, true);
      showTip(nearest, event.clientX, event.clientY);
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
          winStart: state.win.start,
          span: state.win.end - state.win.start,
          x0: remaining.x,
        };
        return;
      }
      if (pointers.size) return;
      gesture = null;
      stage.classList.remove('is-dragging');
      if (finished && !finished.moved) {
        state.selectedTs = view[indexFromEvent(event)][0];
        draw();
      }
    };
    overlay.addEventListener('pointerup', endPointer);
    overlay.addEventListener('pointercancel', endPointer);
    overlay.addEventListener('pointerleave', () => {
      if (pointers.size) return;
      state.hover = null;
      tip.hidden = true;
      placeFocus(selectedIndex, false);
    });
    overlay.addEventListener('wheel', (event) => {
      event.preventDefault();
      const frac = Math.min(Math.max((svgX(event.clientX) - pad.left) / plotWidth, 0), 1);
      const centreTs = state.win.start + frac * span;
      const newSpan = span * Math.exp(event.deltaY * 0.0015);
      setWindow(centreTs - frac * newSpan, newSpan);
      state.hover = null;
      tip.hidden = true;
      scheduleDraw();
    }, { passive: false });
    overlay.addEventListener('dblclick', () => {
      state.win = baseWindow(state.range);
      state.hover = null;
      draw();
    });
    root.append(overlay);
    root.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      let index = selectedIndex;
      if (event.key === 'Home') index = 0;
      else if (event.key === 'End') index = count - 1;
      else index += event.key === 'ArrowLeft' ? -1 : 1;
      index = Math.min(Math.max(index, 0), count - 1);
      state.selectedTs = view[index][0];
      state.hover = null;
      draw();
    });
  }

  draw();

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(draw, 160);
  });
  window.addEventListener('localechange', draw);
}

/* Mounts once per page. The holder reserves its height up front so the
   chart never pushes the sections below it around. The data is baked
   into the site, so the only way this fails is a case with no series
   in the snapshot — that case's section is removed without a word. */

/* Live price counter above the history chart. Polls the same-origin
   airdropprice resource (Binance public data, CoinGecko fallback,
   server-cached 15s) every 20s and counts smoothly between real
   readings — never beyond them, no simulated ticks. A failed poll
   keeps the last real price; a token with no live market anywhere
   says Unavailable instead of showing a dash. */
function buildLiveCounter(item, livePrice) {
  const priceNode = el('span', { class: 'airdrop-live-price num' });
  const changeNode = el('span', { class: 'airdrop-live-change num' });
  const mcapNode = el('b', { class: 'num' }, '—');
  const fdvNode = el('b', { class: 'num' }, '—');
  const pill = el('span', { class: 'airdrop-live-pill' }, el('i', { 'aria-hidden': 'true' }), 'LIVE');
  /* Just the token: official icon + $TICKER. The price source stays in
     the API payload (backend) and is not printed on the counter. */
  const iconWrap = el('span', { class: 'airdrop-live-icon', 'aria-hidden': 'true' },
    el('span', { class: 'airdrop-live-icon-fallback' }, airdropInitials({ symbol: item.tokenSymbol, project: item.project })));
  const localLogo = airdropLogoUrl({ symbol: item.tokenSymbol });
  let iconImg = null;
  const setIcon = (src) => {
    if (!src || iconImg) return;
    livePrice?.setIcon(src);
    iconImg = el('img', {
      src, alt: '', width: '28', height: '28', decoding: 'async',
      onerror: () => { iconImg?.remove(); iconImg = null; iconWrap.classList.remove('has-logo'); },
    });
    iconWrap.classList.add('has-logo');
    iconWrap.prepend(iconImg);
  };
  setIcon(localLogo);
  const root = el('div', { class: 'airdrop-live-counter', 'data-state': 'loading' },
    el('span', { class: 'airdrop-live-token' }, iconWrap, `$${item.tokenSymbol}`),
    pill,
    priceNode,
    changeNode,
    el('div', { class: 'airdrop-live-stats' },
      el('span', { class: 'airdrop-live-stat' }, el('small', {}, 'MCap'), mcapNode),
      el('span', { class: 'airdrop-live-stat' }, el('small', {}, 'FDV'), fdvNode),
    ),
  );
  if (Number.isFinite(livePrice?.price)) {
    /* Cached last reading paints instantly; the first poll replaces it. */
    priceNode.textContent = fmtPrice(livePrice.price);
  } else {
    priceNode.innerHTML = '<span class="cb-metric-slot" role="status" aria-label="Loading"></span>';
  }

  let displayed = Number.isFinite(livePrice?.price) ? livePrice.price : null;
  let frame = null;
  let timer = null;
  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const paint = (value) => { priceNode.textContent = fmtPrice(value); };
  const countTo = (value) => {
    cancelAnimationFrame(frame);
    if (displayed == null || reduceMotion() || displayed === value) {
      displayed = value; paint(value); return;
    }
    const from = displayed;
    const started = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - started) / 600);
      displayed = from + (value - from) * (1 - (1 - k) ** 3);
      paint(displayed);
      if (k < 1) frame = requestAnimationFrame(step);
      else { displayed = value; paint(value); }
    };
    frame = requestAnimationFrame(step);
  };
  const poll = async () => {
    if (document.hidden) return;
    try {
      const response = await fetch(
        `/api/market/?resource=airdropprice&id=${encodeURIComponent(item.coingeckoId || '')}`,
        { headers: { accept: 'application/json' } },
      );
      const data = await response.json();
      /* MCap/FDV + the CoinGecko token image ride the same payload;
         they update even on a poll where the price itself is missing. */
      mcapNode.textContent = fmtCompactUsd(Number(data?.mcap));
      fdvNode.textContent = fmtCompactUsd(Number(data?.fdv));
      if (!localLogo) setIcon(data?.image || '');
      if (Number.isFinite(data?.price) && data.price > 0) {
        const previous = displayed;
        livePrice?.set(data.price);
        countTo(data.price);
        if (previous != null && data.price !== previous) {
          root.classList.remove('is-up', 'is-down');
          void root.offsetWidth;
          root.classList.add(data.price > previous ? 'is-up' : 'is-down');
          setTimeout(() => root.classList.remove('is-up', 'is-down'), 500);
        }
        if (Number.isFinite(data.ch24h)) {
          changeNode.textContent = `${data.ch24h >= 0 ? '+' : ''}${data.ch24h.toFixed(2)}% 24h`;
          changeNode.className = `airdrop-live-change num ${data.ch24h >= 0 ? 'is-up' : 'is-down'}`;
        }
        root.dataset.state = 'live';
        pill.lastChild.textContent = 'LIVE';
      } else if (displayed == null) {
        priceNode.textContent = t('common.unavailable');
        root.dataset.state = 'unavailable';
        pill.lastChild.textContent = '—';
      }
    } catch {
      if (displayed == null) {
        priceNode.textContent = t('common.unavailable');
        root.dataset.state = 'unavailable';
        pill.lastChild.textContent = '—';
      }
    }
  };
  poll();
  timer = setInterval(poll, 20_000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
  return root;
}

const mounted = new WeakSet();

export function mountPriceChart(item) {
  const holder = document.getElementById('priceChart');
  const section = document.getElementById('priceSection');
  if (!holder || !section || mounted.has(holder)) return;
  mounted.add(holder);
  const livePrice = createLivePrice(item);
  const counter = buildLiveCounter(item, livePrice);
  holder.replaceChildren(counter);
  loadSeries(item)
    .then((series) => {
      if (!series?.rows?.length) {
        section.remove();
        return;
      }
      renderChart(holder, section, item, series, counter, livePrice);
    })
    .catch(() => section.remove());
}
