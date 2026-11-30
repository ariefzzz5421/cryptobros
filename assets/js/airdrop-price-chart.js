/* Per-token price chart for the airdrop case pages (Fullstack UI
   Architect v5 §7 Pattern B): a daily closing-price area chart in the
   site's shadcn language — dashed hairline grid, 12px muted tabular
   ticks, dashed crosshair, floating tooltip card — with timeframe pill
   tabs (1M / 6M / 1Y / All) and a dashed marker on the day the airdrop
   was distributed (plus a subtler one at the claim deadline where the
   research verified one).

   Data comes from public APIs at runtime, in the same spirit as the
   site's candle chain. CoinGecko is primary, but its public API now
   rejects history beyond 365 days (error 10012: "Public API users are
   limited to querying historical data within the past 365 days"), so a
   365-day window is requested there and the full history — the range
   the airdrop marker usually sits in — falls back to Binance daily
   klines, then OKX, then Kraken. The first source whose series reaches
   the airdrop date wins; if none does, the longest series is used and
   the marker clamps to its first traded day. If every source fails the
   panel removes itself silently — no error copy is ever rendered. */

import { el } from './utils.js';
import { t, localeTag } from './i18n.js';
import { fmtAirdropDate } from './airdrop-config.js';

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

/* --- Sources ------------------------------------------------------------
   Every fetcher resolves to [[tsSeconds, close], ...] ascending by day,
   or null when the source cannot serve this token. */

function dailyCloses(pairs) {
  const byDay = new Map();
  for (const [ts, price] of pairs) {
    if (!Number.isFinite(ts) || !Number.isFinite(price) || price <= 0) continue;
    byDay.set(Math.floor(ts / DAY) * DAY, price);
  }
  return [...byDay.entries()].sort((a, b) => a[0] - b[0]);
}

async function fromCoinGecko(item) {
  if (!item.coingeckoId) return null;
  const url = `https://api.coingecko.com/api/v3/coins/${item.coingeckoId}/market_chart?vs_currency=usd&days=365&interval=daily`;
  const response = await fetch(url, { headers: { accept: 'application/json' } });
  if (!response.ok) return null;
  const data = await response.json();
  const rows = dailyCloses((data?.prices || []).map(([ms, price]) => [Math.floor(ms / 1000), price]));
  return rows.length ? { source: 'CoinGecko', rows } : null;
}

async function fromBinance(item) {
  const symbol = `${String(item.tokenSymbol || '').toUpperCase()}USDT`;
  const start = Math.max(0, (dayTs(item.airdropDate) - 7 * DAY) * 1000);
  const pairs = [];
  let cursor = start;
  for (let page = 0; page < 5; page += 1) {
    const url = `https://data-api.binance.vision/api/v3/klines?symbol=${symbol}&interval=1d&limit=1000&startTime=${cursor}`;
    const response = await fetch(url, { headers: { accept: 'application/json' } });
    if (!response.ok) return pairs.length ? { source: 'Binance', rows: dailyCloses(pairs) } : null;
    const klines = await response.json();
    if (!Array.isArray(klines) || !klines.length) break;
    for (const kline of klines) pairs.push([Math.floor(kline[0] / 1000), Number.parseFloat(kline[4])]);
    if (klines.length < 1000) break;
    cursor = klines.at(-1)[0] + 1;
  }
  const rows = dailyCloses(pairs);
  return rows.length ? { source: 'Binance', rows } : null;
}

async function fromOkx(item) {
  const instId = `${String(item.tokenSymbol || '').toUpperCase()}-USDT`;
  const pairs = [];
  let after;
  for (let page = 0; page < 5; page += 1) {
    const url = `https://www.okx.com/api/v5/market/history-candles?instId=${instId}&bar=1D&limit=100${after ? `&after=${after}` : ''}`;
    const response = await fetch(url, { headers: { accept: 'application/json' } });
    if (!response.ok) break;
    const data = await response.json();
    const rows = data?.data || [];
    if (!rows.length) break;
    for (const row of rows) pairs.push([Math.floor(Number(row[0]) / 1000), Number.parseFloat(row[4])]);
    after = rows.at(-1)[0];
    if (rows.length < 100) break;
  }
  const rows = dailyCloses(pairs);
  return rows.length ? { source: 'OKX', rows } : null;
}

async function fromKraken(item) {
  const pair = `${String(item.tokenSymbol || '').toUpperCase()}USD`;
  const response = await fetch(`https://api.kraken.com/0/public/OHLC?pair=${pair}&interval=1440`, { headers: { accept: 'application/json' } });
  if (!response.ok) return null;
  const data = await response.json();
  if (data?.error?.length) return null;
  const series = Object.values(data?.result || {}).find((value) => Array.isArray(value));
  if (!series?.length) return null;
  const rows = dailyCloses(series.map((row) => [Number(row[0]), Number.parseFloat(row[4])]));
  return rows.length ? { source: 'Kraken', rows } : null;
}

const FETCHERS = [fromCoinGecko, fromBinance, fromOkx, fromKraken];
const seriesCache = new Map();

/* The first source whose series reaches back to the airdrop day wins.
   If none reaches it, the longest history fetched is used and the
   marker clamps to its first day. */
function loadSeries(item) {
  const key = `${item.coingeckoId || ''}:${item.tokenSymbol}`;
  if (seriesCache.has(key)) return seriesCache.get(key);
  const promise = (async () => {
    const airdropTs = dayTs(item.airdropDate);
    let longest = null;
    for (const fetcher of FETCHERS) {
      let candidate = null;
      try { candidate = await fetcher(item); } catch { candidate = null; }
      if (!candidate) continue;
      if (!longest || candidate.rows[0][0] < longest.rows[0][0]) longest = candidate;
      if (candidate.rows[0][0] <= airdropTs) return candidate;
    }
    return longest;
  })();
  seriesCache.set(key, promise);
  return promise;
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

  const rangeGroup = el('div', { class: 'chart-toggle-group range-toggle', role: 'tablist', 'aria-label': t('case.priceRangeAria') });
  const rangeButtons = RANGES.map(([key, label]) => {
    const button = el('button', {
      class: `chart-toggle${key === state.range ? ' is-active' : ''}`,
      type: 'button', role: 'tab', 'aria-selected': String(key === state.range), 'data-range': key,
    }, rangeLabel(key, label));
    button.addEventListener('click', () => {
      if (state.range === key) return;
      state.range = key;
      state.hover = null;
      rangeButtons.forEach((b) => {
        const on = b.dataset.range === key;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', String(on));
      });
      draw();
    });
    return button;
  });
  rangeGroup.append(...rangeButtons);

  const controls = el('div', { class: 'interactive-chart-controls' }, rangeGroup);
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
    rangeGroup.setAttribute('aria-label', t('case.priceRangeAria'));
    rangeButtons.forEach((button) => {
      if (button.dataset.range === 'all') button.textContent = t('common.all');
    });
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
    coverage.textContent = t('case.priceCoverage')
      .replace('{from}', fmtDay(rows[0][0]))
      .replace('{to}', fmtDay(rows.at(-1)[0]))
      .replace('{source}', series.source);

    stage.replaceChildren();
    const width = Math.max(stage.clientWidth || 720, 300);
    const height = width < 560 ? 300 : 340;
    const pad = { top: 16, right: 12, bottom: 34, left: width < 560 ? 52 : 64 };
    const plotWidth = width - pad.left - pad.right;
    const plotHeight = height - pad.top - pad.bottom;
    const max = Math.max(...view.map(([, v]) => v));
    const { step, top: yMax } = niceScale(max);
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
    overlay.addEventListener('pointermove', (event) => {
      const box = root.getBoundingClientRect();
      const pointerTs = firstTs + (((event.clientX - box.left) / box.width) * width - pad.left) / plotWidth * span;
      let nearest = 0;
      let best = Infinity;
      view.forEach(([ts], i) => {
        const dist = Math.abs(ts - pointerTs);
        if (dist < best) { best = dist; nearest = i; }
      });
      state.hover = nearest;
      placeFocus(nearest, true);
      showTip(nearest, event.clientX, event.clientY);
    });
    overlay.addEventListener('pointerleave', () => {
      state.hover = null;
      tip.hidden = true;
      placeFocus(selectedIndex, false);
    });
    overlay.addEventListener('click', () => {
      if (state.hover != null) {
        state.selectedTs = view[state.hover][0];
        draw();
      }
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
   late-arriving chart never pushes the sections below it around; on
   total fetch failure the whole section is removed without a word. */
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
