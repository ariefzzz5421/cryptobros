/* Per-token price chart for the airdrop case pages (Fullstack UI
   Architect v5 §7 Pattern B): a daily closing-price area chart in the
   site's shadcn language — dashed hairline grid, 12px muted tabular
   ticks, dashed crosshair, floating tooltip card — with a timeframe
   dropdown box (1M / 6M / 1Y / All) and a dashed marker on the day the airdrop
   was distributed (plus a subtler one at the claim deadline where the
   research verified one).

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
function fmtTick(value) {
  if (value === 0) return '$0';
  if (value >= 100) return `$${Math.round(value).toLocaleString(localeTag())}`;
  if (value >= 1) return `$${Number(value.toFixed(2))}`;
  if (value >= 0.01) return `$${Number(value.toFixed(4))}`;
  return `$${Number(value.toPrecision(2))}`;
}

function niceScale(max) {
  if (!(max > 0)) return { step: 1, top: 1 };
  const raw = max / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((c) => c >= raw) || 10 * mag;
  return { step, top: step * Math.ceil(max / step) };
}

function labelIndices(count, maxLabels = 6) {
  if (count <= maxLabels) return Array.from({ length: count }, (_, i) => i);
  const step = Math.ceil((count - 1) / (maxLabels - 1));
  const indices = [];
  for (let i = 0; i < count; i += step) indices.push(i);
  if (indices.at(-1) !== count - 1) indices.push(count - 1);
  return indices;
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

function renderChart(holder, section, item, series) {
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

  const state = { range: 'all', hover: null, selectedTs: rows[markerIndex][0] };

  /* v8 §7.1: the range is a compact dropdown box with a Clock glyph,
     not a pill row — same ranges, same default, same slicing. */
  const rangeSelect = el('select', { class: 'month-select', 'aria-label': t('case.priceRangeAria') });
  rangeSelect.append(...RANGES.map(([key, label]) => el('option', { value: key }, rangeLabel(key, label))));
  rangeSelect.value = state.range;
  rangeSelect.addEventListener('change', () => {
    if (state.range === rangeSelect.value) return;
    state.range = rangeSelect.value;
    state.hover = null;
    draw();
  });

  const controls = el('div', { class: 'interactive-chart-controls' }, selectBox(rangeSelect, 'clock'));
  const stage = el('div', { class: 'interactive-chart-stage chart-shadcn' });
  const live = el('div', { class: 'chart-selection', 'aria-live': 'polite' });
  const coverage = el('p', { class: 'chart-coverage' });
  holder.replaceChildren(controls, stage, live, coverage);

  const rowsForRange = () => {
    const days = RANGES.find(([key]) => key === state.range)[2];
    if (!Number.isFinite(days)) return rows;
    const lastTs = rows.at(-1)[0];
    return rows.filter(([ts]) => ts >= lastTs - (days - 1) * DAY);
  };

  function draw() {
    rangeSelect.setAttribute('aria-label', t('case.priceRangeAria'));
    const allOption = rangeSelect.querySelector('option[value="all"]');
    if (allOption) allOption.textContent = t('common.all');
    rangeSelect.value = state.range;
    const view = rowsForRange();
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
    coverage.textContent = t('case.priceSnapshot')
      .replace('{date}', series.asOf ? fmtDay(dayTs(series.asOf)) : '')
      .replace('{source}', series.source)
      .replace('{from}', fmtDay(rows[0][0]))
      .replace('{to}', fmtDay(rows.at(-1)[0]));

    stage.replaceChildren();
    const width = Math.max(stage.clientWidth || 720, 300);
    const height = width < 560 ? 300 : 340;
    const pad = { top: 16, right: 12, bottom: 34, left: width < 560 ? 52 : 64 };
    const plotWidth = width - pad.left - pad.right;
    const plotHeight = height - pad.top - pad.bottom;
    const max = Math.max(...view.map(([, v]) => v));
    /* v8 §5: the y domain keeps ≥18% headroom above the highest point. */
    const { step, top: yMax } = niceScale(max * 1.2);
    const firstTs = view[0][0];
    const lastTs = view.at(-1)[0];
    const span = Math.max(lastTs - firstTs, DAY);
    const x = (ts) => pad.left + ((ts - firstTs) / span) * plotWidth;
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

    const longRange = (lastTs - firstTs) / DAY > 200;
    labelIndices(count).forEach((index) => {
      const ts = view[index][0];
      const isFirst = index === 0;
      const isLast = index === count - 1;
      const label = svgNode('text', {
        x: isFirst ? pad.left : isLast ? width - pad.right : x(ts),
        y: pad.top + plotHeight + 22,
        'text-anchor': isFirst ? 'start' : isLast ? 'end' : 'middle',
        class: 'chart-axis-label',
      });
      label.textContent = longRange ? fmtMonthShort(ts) : fmtDayShort(ts);
      root.append(label);
    });

    /* Event markers. A marker is drawn when its day falls inside the
       visible window; in the All view the airdrop marker is always
       visible (clamped into the series if the drop predates it). */
    const chips = [];
    const drawMarker = (globalIndex, kind, labelText) => {
      if (globalIndex < 0) return;
      const [ts, value] = rows[globalIndex];
      if (ts < firstTs || ts > lastTs) return;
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
    if (claimIndex >= 0) {
      drawMarker(claimIndex, 'claim-end', `${t('case.claimEndMarker')} · ${fmtAirdropDate(item.claimEnd)}`);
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
      const left = Math.min(Math.max(chipInfo.x - chipWidth / 2, 4), Math.max(4, width - chipWidth - 4));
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
      const tipWidth = Math.min(232, box.width - 12);
      const tipHeight = onMarker ? 76 : 56;
      let left = clientX - box.left + 14;
      if (left + tipWidth > box.width - 6) left = clientX - box.left - tipWidth - 10;
      left = Math.min(Math.max(6, left), Math.max(6, box.width - tipWidth - 6));
      let topPos = clientY - box.top + 14;
      if (topPos + tipHeight > box.height - 6) topPos = box.height - tipHeight - 6;
      tip.style.left = `${left}px`;
      tip.style.top = `${Math.max(6, topPos)}px`;
    };

    const overlay = svgNode('rect', {
      x: pad.left, y: pad.top, width: plotWidth, height: plotHeight,
      fill: 'transparent', class: 'history-overlay',
    });
    /* The day index comes from the event's own coordinates — never
       from hover state — so a plain tap (which may fire no
       pointermove at all on touch) still selects its day. */
    const indexFromEvent = (event) => {
      const box = root.getBoundingClientRect();
      const pointerTs = firstTs + (((event.clientX - box.left) / box.width) * width - pad.left) / plotWidth * span;
      let nearest = 0;
      let best = Infinity;
      view.forEach(([ts], i) => {
        const dist = Math.abs(ts - pointerTs);
        if (dist < best) { best = dist; nearest = i; }
      });
      return nearest;
    };
    overlay.addEventListener('pointermove', (event) => {
      const nearest = indexFromEvent(event);
      state.hover = nearest;
      placeFocus(nearest, true);
      showTip(nearest, event.clientX, event.clientY);
    });
    overlay.addEventListener('pointerleave', () => {
      state.hover = null;
      tip.hidden = true;
      placeFocus(selectedIndex, false);
    });
    overlay.addEventListener('click', (event) => {
      state.selectedTs = view[indexFromEvent(event)][0];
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
const mounted = new WeakSet();

export function mountPriceChart(item) {
  const holder = document.getElementById('priceChart');
  const section = document.getElementById('priceSection');
  if (!holder || !section || mounted.has(holder)) return;
  mounted.add(holder);
  loadSeries(item)
    .then((series) => {
      if (!series?.rows?.length) {
        section.remove();
        return;
      }
      renderChart(holder, section, item, series);
    })
    .catch(() => section.remove());
}
