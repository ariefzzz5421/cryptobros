/* btc-halving page: header clocks (same WIB/UTC presentation as the home
   header) and the next-halving countdown.
 *
 * The countdown is an ESTIMATE by construction: the halving triggers at a
 * block height, not a date. A fixed reference height at a fixed date is
 * advanced at the protocol's ten-minute block target. No node or API is
 * queried, so the figure is deterministic for a given moment and is
 * labelled "estimate" everywhere it appears. */

import { PALETTE } from './utils.js';

const ESTIMATE = {
  asOfMs: Date.parse('2026-11-29T00:00:00.000Z'),
  heightAtAsOf: 977_000,
  eraStartBlock: 840_000,
  targetBlock: 1_050_000,
  blockMs: 10 * 60 * 1000,
};

const pad2 = (value) => String(value).padStart(2, '0');

function tickClock() {
  const now = new Date();
  const wib = new Date(now.getTime() + 7 * 3600 * 1000);
  const wibEl = document.getElementById('clockWib');
  const utcEl = document.getElementById('clockUtc');
  if (wibEl) wibEl.textContent = `${pad2(wib.getUTCHours())}:${pad2(wib.getUTCMinutes())}:${pad2(wib.getUTCSeconds())} WIB`;
  if (utcEl) utcEl.textContent = `${pad2(now.getUTCHours())}:${pad2(now.getUTCMinutes())} UTC`;
}

function estimateState(nowMs) {
  const elapsedBlocks = Math.max(0, Math.floor((nowMs - ESTIMATE.asOfMs) / ESTIMATE.blockMs));
  const height = ESTIMATE.heightAtAsOf + elapsedBlocks;
  const remaining = Math.max(0, ESTIMATE.targetBlock - height);
  return { height, remaining, etaMs: nowMs + remaining * ESTIMATE.blockMs };
}

function renderCountdown() {
  const nowMs = Date.now();
  const { height, remaining, etaMs } = estimateState(nowMs);

  const blocksEl = document.getElementById('kpiBlocksRemaining');
  if (blocksEl) blocksEl.textContent = remaining.toLocaleString('en-US');
  const blocksSub = document.getElementById('kpiBlocksSub');
  if (blocksSub) blocksSub.textContent = `from estimated height ${height.toLocaleString('en-US')}`;

  const eta = new Date(etaMs);
  const etaEl = document.getElementById('kpiEta');
  if (etaEl) {
    etaEl.textContent = new Intl.DateTimeFormat('en-GB', {
      month: 'short', year: 'numeric', timeZone: 'UTC',
    }).format(eta);
  }

  const totalSeconds = Math.max(0, Math.floor((etaMs - nowMs) / 1000));
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const countEl = document.getElementById('halvingCountdown');
  if (countEl) {
    countEl.textContent = `${days}d ${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
  }

  const eraSpan = ESTIMATE.targetBlock - ESTIMATE.eraStartBlock;
  const eraDone = Math.min(eraSpan, Math.max(0, height - ESTIMATE.eraStartBlock));
  const pct = (eraDone / eraSpan) * 100;
  const fill = document.getElementById('eraProgressFill');
  if (fill) fill.style.width = `${pct.toFixed(2)}%`;
  const note = document.getElementById('eraProgressNote');
  if (note) {
    note.textContent = `Current era: block 840,000 → 1,050,000 · reward 3.125 BTC · ${pct.toFixed(1)}% of the era mined (estimate)`;
  }
}

tickClock();
renderCountdown();
setInterval(() => {
  tickClock();
  renderCountdown();
}, 1000);

/* --- issuance chart -------------------------------------------------------
 *
 * One clean chart: cumulative BTC issued over TIME, genesis to the end of
 * the subsidy in ~2140. Everything is computed from the protocol schedule
 * itself, so it needs no data feed: eras of 210,000 blocks from the 2009
 * genesis block, subsidy 50 / 2^era BTC, converging on the 21M cap. The
 * long flat approach to the cap is the story of the chart, so the time
 * axis stays linear across all 33 eras.
 *
 * Staging: the current era is banded, a Now line stands at today's date,
 * the issued part of the curve is solid and everything after Now is a
 * dashed projection. All 33 halvings are selectable points; #1–#6 carry
 * year labels, #1–#4 also carry the BTC price at their halving (the same
 * values the history table prints), the rest are ticks.
 *
 * Block → date mapping: completed eras are placed on their chain-record
 * dates (the same dates the history table carries); future blocks use
 * the page's estimate basis (ESTIMATE anchor + ten-minute blocks), so
 * the chart, the countdown and the KPIs always agree. */

const el = (tag, attrs = {}, ...children) => {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value == null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'hidden') node.hidden = Boolean(value);
    else node.setAttribute(key, String(value));
  }
  node.append(...children);
  return node;
};
const svgEl = (tag, attrs = {}, ...children) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value != null) node.setAttribute(key, String(value));
  }
  node.append(...children);
  return node;
};

const ERA_BLOCKS = 210_000;
const SUBSIDISED_ERAS = 33;
const FINAL_BLOCK = ERA_BLOCKS * SUBSIDISED_ERAS; // 6,930,000
const CAP_BTC = 21_000_000;

const subsidyAtEra = (era) => (era >= SUBSIDISED_ERAS ? 0 : 50 / 2 ** era);

function supplyAtBlock(block) {
  let issued = 0;
  let remaining = Math.max(0, Math.min(block, FINAL_BLOCK));
  for (let era = 0; era < SUBSIDISED_ERAS && remaining > 0; era++) {
    const take = Math.min(remaining, ERA_BLOCKS);
    issued += take * subsidyAtEra(era);
    remaining -= take;
  }
  return issued;
}

/* Chain-record dates of the era boundaries (genesis + four halvings). */
const ERA_START_MS = [
  Date.parse('2009-01-03T00:00:00.000Z'),
  Date.parse('2012-11-28T00:00:00.000Z'),
  Date.parse('2016-07-09T00:00:00.000Z'),
  Date.parse('2020-05-11T00:00:00.000Z'),
  Date.parse('2024-04-20T00:00:00.000Z'),
];

function dateForBlock(block) {
  if (block <= ERA_START_MS.length * ERA_BLOCKS - ERA_BLOCKS) {
    const era = Math.min(ERA_START_MS.length - 2, Math.floor(block / ERA_BLOCKS));
    const frac = (block - era * ERA_BLOCKS) / ERA_BLOCKS;
    return ERA_START_MS[era] + frac * (ERA_START_MS[era + 1] - ERA_START_MS[era]);
  }
  return ESTIMATE.asOfMs + (block - ESTIMATE.heightAtAsOf) * ESTIMATE.blockMs;
}

const WINDOW_START_MS = ERA_START_MS[0];
const WINDOW_END_MS = dateForBlock(FINAL_BLOCK);

const fmtDateLong = (ms) => new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
}).format(new Date(ms));
const fmtReward = (value) => {
  if (value === 0) return '0';
  if (Number.isInteger(value)) return String(value);
  if (value < 0.0001) return value.toFixed(10).replace(/0+$/, '').replace(/\.$/, '');
  return String(value).replace(/0+$/, '').replace(/\.$/, '');
};

/* BTC price at each completed halving — the history table's own values,
   never re-derived. `short` is the same value in the compact form the
   chart labels carry. Future halvings have no price. */
const HALVING_PRICES = new Map([
  [1, { label: '$12', short: '$12' }],
  [2, { label: '$650', short: '$650' }],
  [3, { label: '$8,600', short: '$8.6K' }],
  [4, { label: '$63,800', short: '$63.8K' }],
]);

/* All 33 halvings. Dates for #1–#4 are the chain record (identical to
   the history table); #5 takes its date from the page estimate (the
   same etaMs the countdown counts to) and later halvings step one era
   at a time on the same basis. */
const nextEtaMs = estimateState(Date.now()).etaMs;
const HALVINGS = Array.from({ length: SUBSIDISED_ERAS }, (_, i) => {
  const n = i + 1;
  const block = n * ERA_BLOCKS;
  const done = n <= 4;
  const dateMs = done ? ERA_START_MS[n] : nextEtaMs + (n - 5) * ERA_BLOCKS * ESTIMATE.blockMs;
  return {
    n,
    block,
    dateMs,
    done,
    price: HALVING_PRICES.get(n) || null,
    dateLabel: done ? fmtDateLong(dateMs) : `≈ ${fmtDateLong(dateMs)}`,
    yearLabel: done ? String(new Date(dateMs).getUTCFullYear()) : `${new Date(dateMs).getUTCFullYear()} est.`,
    rewardBefore: subsidyAtEra(n - 1),
    rewardAfter: subsidyAtEra(n),
    supply: supplyAtBlock(block),
  };
});

function initSupplyChart() {
  const host = document.getElementById('supplyChart');
  if (!host) return;
  host.replaceChildren();
  const state = {
    selected: HALVINGS.findIndex((halving) => halving.n === 5),
    hover: null,
    width: 0,
    height: 0,
    view: null,
  };

  const readout = el('div', { class: 'halving-readout', 'aria-live': 'polite' });
  const svg = svgEl('svg', {
    class: 'history-chart halving-chart',
    role: 'application',
    tabindex: '0',
    'aria-label': 'Cumulative bitcoin issued, 2009 to 2140. Use the left and right arrow keys to step between halvings.',
  });
  const tooltip = el('div', { class: 'chart-hover-card', hidden: true });
  host.append(el('div', { class: 'history-chart-wrap chart-shadcn' }, svg, tooltip), readout);

  const xFor = (ms, view) => view.left + ((ms - WINDOW_START_MS) / (WINDOW_END_MS - WINDOW_START_MS)) * view.plotW;
  const yFor = (btc, view) => view.top + view.plotH - (btc / (CAP_BTC * 1.05)) * view.plotH;
  const supplyPath = (view, fromBlock, toBlock) => {
    let d = '';
    for (let block = fromBlock; block <= toBlock; block += 10_500) {
      const x = xFor(dateForBlock(block), view).toFixed(1);
      const y = yFor(supplyAtBlock(block), view).toFixed(1);
      d += `${d ? 'L' : 'M'}${x} ${y}`;
    }
    const x = xFor(dateForBlock(toBlock), view).toFixed(1);
    const y = yFor(supplyAtBlock(toBlock), view).toFixed(1);
    return `${d}L${x} ${y}`;
  };

  function renderReadout() {
    const halving = HALVINGS[state.selected];
    if (!halving) { readout.replaceChildren(); return; }
    const cell = (label, value) => el('div', {}, el('span', {}, label), el('strong', { class: 'num' }, value));
    readout.replaceChildren(
      cell('Halving', `#${halving.n}${halving.done ? '' : ' · est.'}`),
      cell('Date', halving.dateLabel),
      cell('Block', halving.block.toLocaleString('en-US')),
      cell('Block reward', `${fmtReward(halving.rewardBefore)} → ${fmtReward(halving.rewardAfter)} BTC`),
      cell('BTC price at halving', halving.price ? halving.price.label : '—'),
      cell('Supply at block', `${Math.round(halving.supply).toLocaleString('en-US')} BTC`),
      cell('Share of cap', `${((halving.supply / CAP_BTC) * 100).toFixed(2)}%`),
    );
  }

  function render() {
    const width = Math.max(300, host.clientWidth || 720);
    const height = width < 560 ? 300 : 360;
    state.width = width;
    state.height = height;
    const view = {
      left: width < 560 ? 42 : 50,
      right: 14,
      top: 30,
      bottom: 30,
    };
    view.plotW = width - view.left - view.right;
    view.plotH = height - view.top - view.bottom;
    state.view = view;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.replaceChildren();

    const nowState = estimateState(Date.now());
    const nowMs = Date.now();
    const nowX = xFor(nowMs, view);
    const nowY = yFor(supplyAtBlock(nowState.height), view);

    /* The current era, banded behind everything else. */
    svg.append(svgEl('rect', {
      class: 'halving-era-band',
      x: xFor(ERA_START_MS[4], view),
      y: view.top,
      width: Math.max(0, xFor(HALVINGS[4].dateMs, view) - xFor(ERA_START_MS[4], view)),
      height: view.plotH,
    }));

    /* Y grid: 0/5M/10M/15M/20M — five mono labels, always ≥60px apart. */
    for (const tick of [0, 5_000_000, 10_000_000, 15_000_000, 20_000_000]) {
      const y = yFor(tick, view);
      svg.append(
        svgEl('line', { class: 'chart-grid-line', x1: view.left, x2: width - view.right, y1: y, y2: y }),
        svgEl('text', { class: 'chart-axis-label', x: view.left - 8, y: y + 4, 'text-anchor': 'end' }, tick === 0 ? '0' : `${tick / 1_000_000}M`),
      );
    }
    /* The 21M cap: dashed, labelled in the empty top-left of the plot. */
    const capY = yFor(CAP_BTC, view);
    svg.append(
      svgEl('line', { class: 'halving-cap-line', x1: view.left, x2: width - view.right, y1: capY, y2: capY }),
      svgEl('text', { class: 'chart-axis-label', x: view.left + 2, y: capY - 6 }, '21M cap'),
    );

    /* X grid: decade ticks on wide plots, 20-year ticks on narrow ones.
       131 years across a 360px phone leaves ≈2.3px per year, so a decade
       step would put labels ~23px apart and collide; the 20-year step
       keeps ~46px between label centres. The 2140 end tick is added only
       when it clears the previous label. */
    const yearsSpan = (WINDOW_END_MS - WINDOW_START_MS) / (365.25 * 86_400_000);
    const tickStep = view.plotW / yearsSpan >= 3.4 ? 10 : 20;
    const tickYears = [];
    for (let year = 2010; year < 2140; year += tickStep) tickYears.push(year);
    if (2140 - tickYears[tickYears.length - 1] >= tickStep * 0.75) tickYears.push(2140);
    for (const year of tickYears) {
      const x = xFor(Date.UTC(year, 0, 1), view);
      svg.append(
        svgEl('line', { class: 'chart-grid-line', x1: x, x2: x, y1: view.top, y2: view.top + view.plotH }),
        svgEl('text', { class: 'chart-axis-label', x, y: height - 8, 'text-anchor': 'middle' }, String(year)),
      );
    }

    /* The curve in two pieces at the Now dot: issued supply solid, the
       rest of the schedule a dashed projection. */
    svg.append(
      svgEl('path', { class: 'history-line', d: supplyPath(view, 0, nowState.height) }),
      svgEl('path', { class: 'history-line is-projection', d: supplyPath(view, nowState.height, FINAL_BLOCK) }),
    );

    /* Now stage: a vertical line at today's date, its label above the
       plot, and the dot where the curve currently stands. */
    svg.append(
      svgEl('line', { class: 'halving-now-line', x1: nowX, x2: nowX, y1: view.top, y2: view.top + view.plotH }),
      svgEl('text', { class: 'halving-now-label', x: nowX, y: view.top - 10, 'text-anchor': 'middle' }, 'Now'),
      svgEl('circle', { class: 'history-marker is-now', cx: nowX, cy: nowY, r: 3.5 }),
    );

    /* Halving points: #1–#6 (and whichever halving is selected) carry
       labels; every later halving is a small tick on the curve. Labels
       are placed as boxes — year line, plus the price line for #1–#4 —
       trying above, below, then pushed further out on either side, so
       the six labels crowded into 2009–2032 never overlap even at
       360px: their markers sit at very different heights on the steep
       part of the curve, and the box test is two-dimensional. */
    const points = HALVINGS.map((halving) => ({
      halving,
      x: xFor(halving.dateMs, view),
      y: yFor(halving.supply, view),
    }));
    const selectedPoint = points[state.selected];
    if (selectedPoint) {
      svg.append(svgEl('line', {
        class: 'history-crosshair', x1: selectedPoint.x, x2: selectedPoint.x, y1: view.top, y2: view.top + view.plotH,
      }));
    }
    for (const point of points) {
      const isSelected = point === selectedPoint;
      if (point.halving.n > 6 && !isSelected) {
        svg.append(svgEl('circle', { class: 'halving-tick', cx: point.x, cy: point.y, r: 2 }));
        continue;
      }
      svg.append(svgEl('circle', {
        class: `history-marker${isSelected ? ' is-selected' : point.halving.done ? '' : ' is-next'}`,
        cx: point.x, cy: point.y, r: isSelected ? 6 : 4.5,
      }));
    }

    const placedBoxes = [];
    const labeled = points.filter((point) => point.halving.n <= 6 || point === selectedPoint);
    labeled.forEach((point, index) => {
      const { halving } = point;
      const hasPrice = Boolean(halving.price);
      const boxW = Math.max(
        halving.yearLabel.length * 6.4,
        hasPrice ? halving.price.short.length * 6.4 : 0,
      ) + 10;
      const boxH = hasPrice ? 27 : 14;
      const clampCx = (value) => Math.max(
        view.left + boxW / 2,
        Math.min(width - view.right - boxW / 2, value),
      );
      const collides = (box) => box.y < 0 || placedBoxes.some((other) => (
        box.x < other.x + other.w + 2 && box.x + box.w > other.x - 2
        && box.y < other.y + other.h + 2 && box.y + box.h > other.y - 2
      ));
      /* Candidate spots, most natural first: preferred side hugging the
         marker, the other side, then the same spots slid sideways along
         the curve, then pushed further out. At 360px the six markers
         crowd into ~45px of x, so the sideways slides are what separate
         the #4/#5 labels from their neighbours. */
      const sides = index % 2 === 0 ? [-1, 1] : [1, -1];
      const shifts = [0, boxW * 0.6, -boxW * 0.6];
      const candidates = [];
      for (const gap of [10, 26]) {
        for (const side of sides) {
          for (const shift of shifts) {
            const cx = clampCx(point.x + shift);
            candidates.push({
              cx,
              x: cx - boxW / 2,
              y: side < 0 ? point.y - gap - boxH : point.y + gap,
              w: boxW,
              h: boxH,
            });
          }
        }
      }
      const box = candidates.find((candidate) => !collides(candidate)) || candidates[0];
      const cx = box.cx;
      placedBoxes.push(box);
      const yearAttrs = {
        class: 'history-marker-label', x: cx, 'text-anchor': 'middle',
      };
      svg.append(svgEl('text', { ...yearAttrs, y: box.y + 11 }, halving.yearLabel));
      if (hasPrice) {
        svg.append(svgEl('text', {
          class: 'halving-price-label', x: cx, y: box.y + 24, 'text-anchor': 'middle',
        }, halving.price.short));
      }
    });

    /* Hover guide for the halving nearest the pointer. */
    if (state.hover) {
      svg.append(
        svgEl('line', {
          class: 'history-crosshair', x1: state.hover.x, x2: state.hover.x, y1: view.top, y2: view.top + view.plotH,
        }),
        svgEl('circle', { class: 'history-hover-dot', cx: state.hover.x, cy: state.hover.y, r: 5 }),
      );
    }
    svg.append(svgEl('rect', {
      class: 'history-overlay', x: view.left, y: view.top, width: view.plotW, height: view.plotH, fill: 'transparent',
    }));
    renderReadout();
  }

  const nearestHalving = (clientX) => {
    const view = state.view;
    if (!view) return null;
    const rect = svg.getBoundingClientRect();
    const px = (clientX - rect.left) * (state.width / rect.width);
    let best = null;
    for (const halving of HALVINGS) {
      const x = xFor(halving.dateMs, view);
      if (!best || Math.abs(x - px) < Math.abs(best.x - px)) best = { halving, x, y: yFor(halving.supply, view) };
    }
    return best;
  };

  const select = (index) => {
    state.selected = Math.max(0, Math.min(HALVINGS.length - 1, index));
    render();
  };

  const tipRow = (dotClass, label, value) => el('span', { class: 'chart-tip-row' },
    el('i', { class: `chart-tip-dot${dotClass ? ` ${dotClass}` : ''}` }),
    el('span', { class: 'chart-tip-label' }, label),
    el('b', { class: 'chart-tip-value' }, value),
  );

  svg.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    const near = nearestHalving(event.clientX);
    state.hover = near;
    if (near) {
      const wrap = svg.parentElement.getBoundingClientRect();
      const h = near.halving;
      tooltip.hidden = false;
      tooltip.replaceChildren(
        el('strong', {}, `Halving #${h.n}${h.done ? '' : ' · est.'}`),
        tipRow('', 'Date', h.dateLabel),
        tipRow('is-2', 'Supply', `${Math.round(h.supply).toLocaleString('en-US')} BTC`),
        tipRow('is-3', 'Reward', `${fmtReward(h.rewardBefore)} → ${fmtReward(h.rewardAfter)} BTC`),
        ...(h.price ? [tipRow('', 'Price', h.price.label)] : []),
      );
      tooltip.style.left = `${Math.min(wrap.width - 196, Math.max(4, event.clientX - wrap.left + 12))}px`;
      tooltip.style.top = `${Math.max(4, event.clientY - wrap.top - 12)}px`;
    }
    render();
  });
  svg.addEventListener('pointerleave', () => {
    state.hover = null;
    tooltip.hidden = true;
    render();
  });
  svg.addEventListener('click', (event) => {
    const near = nearestHalving(event.clientX);
    if (near) select(HALVINGS.indexOf(near.halving));
  });
  svg.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') { event.preventDefault(); select(state.selected + 1); }
    else if (event.key === 'ArrowLeft') { event.preventDefault(); select(state.selected - 1); }
    else if (event.key === 'Home') { event.preventDefault(); select(0); }
    else if (event.key === 'End') { event.preventDefault(); select(HALVINGS.length - 1); }
  });

  render();
  let resizeTimer;
  const observer = new ResizeObserver(() => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(render, 80);
  });
  observer.observe(host);
  window.addEventListener('themechange', render);
}

initSupplyChart();
