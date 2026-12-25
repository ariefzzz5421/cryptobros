/* btc-halving page: header clocks (same WIB/UTC presentation as the home
   header) and the next-halving countdown.
 *
 * The countdown is an ESTIMATE by construction: the halving triggers at a
 * block height, not a date. A fixed reference height at a fixed date is
 * advanced at the protocol's ten-minute block target. No node or API is
 * queried, so the figure is deterministic for a given moment and is
 * labelled "estimate" everywhere it appears. */

import { PALETTE } from './utils.js';
import { t } from './i18n.js';
import { selectBox } from './select-box.js';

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
/* First-open preview ends at 2050 so the readable era is tidy on phone;
   the full schedule still exists behind pan/zoom to the right. */
const PREVIEW_END_MS = Date.UTC(2050, 0, 1);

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
    /* Round #62: 'issuance' plots cumulative supply, 'reward' plots the
       block-subsidy staircase. The views share the selection and the
       pan/zoom window. First open previews 2009→2050; dragging pans
       right through the full 2009→2140 schedule. */
    mode: 'issuance',
    zoom: { t0: WINDOW_START_MS, t1: PREVIEW_END_MS },
  };

  /* v8 §7.1 / Pattern A: the period can also be locked from a compact
     dropdown box with a Calendar glyph — all 33 halvings (#n · year ·
     reward), synced both ways with chart clicks and the era timeline:
     choosing here moves the chart + timeline + readout, and selecting
     anywhere else updates this box in render(). */
  const periodSelect = el('select', { class: 'month-select', 'aria-label': t('halving.periodAria') });
  for (const halving of HALVINGS) {
    periodSelect.append(el('option', { value: String(halving.n - 1) },
      `#${halving.n} · ${halving.yearLabel} · ${fmtReward(halving.rewardAfter)} BTC`));
  }
  periodSelect.addEventListener('change', () => select(Number(periodSelect.value)));

  /* Chart view toggle (round #62): the panel chart in two views —
     cumulative issuance and the block-reward staircase — switched from
     a segmented control in the panel head, opposite the title (the
     projects detail chart-type treatment). Switching preserves the
     selection and the pan/zoom window; only the plotted series and
     the y scale differ. */
  const modeButtons = [];
  const viewToggle = el('div', { class: 'chart-toggle-group halving-view-toggle', role: 'group', 'aria-label': 'Chart view' });
  for (const mode of ['issuance', 'reward']) {
    const button = el('button', {
      class: 'chart-toggle', type: 'button', 'aria-pressed': 'false',
    }, t(mode === 'issuance' ? 'halving.viewIssuance' : 'halving.viewReward'));
    button.addEventListener('click', () => setMode(mode));
    modeButtons.push({ mode, button });
    viewToggle.append(button);
  }
  const panelHead = document.getElementById('supplyChartTitle')?.closest('.panel-head');
  if (panelHead) panelHead.append(viewToggle);

  function syncModeButtons() {
    for (const { mode, button } of modeButtons) {
      const active = state.mode === mode;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    }
  }

  function setMode(mode) {
    if (state.mode === mode) return;
    state.mode = mode;
    state.hover = null;
    tooltip.hidden = true;
    syncModeButtons();
    render();
  }

  const readout = el('div', { class: 'halving-readout', 'aria-live': 'polite' });
  const svg = svgEl('svg', {
    class: 'history-chart halving-chart',
    role: 'application',
    tabindex: '0',
    'aria-label': 'Cumulative bitcoin issued, 2009 to 2140. Use the left and right arrow keys to step between halvings.',
  });
  const tooltip = el('div', { class: 'chart-hover-card', hidden: true });

  /* Halving-period rail: one card per era for the first six eras, then a
     dashed tail card for the long run to 2140 (symbolic, not to scale).
     The rail is a scroll-snap carousel — three cards visible at a time on
     phone. Card i covers the era that ENDS at halving #(i+1), so tapping
     it selects that halving in the chart and the readout; its mark is
     that halving's number, the same one the Select and readout show. */
  const eras = el('div', { class: 'halving-eras', role: 'group', 'aria-label': t('halving.erasLabel') });
  const eraButtons = [];
  /* The era containing today, derived from the page's own estimate
     model — the era the estimated current height falls in, the same
     era the next halving ends — never a baked number. Its card carries
     the quiet "Ongoing" mark under the years. The mark belongs to the
     era, not the selection: selecting another card never moves it.
     Card heights stay equal because the rail is a flex row whose
     cards stretch to the tallest. */
  const currentEra = Math.min(SUBSIDISED_ERAS - 1,
    Math.floor(estimateState(Date.now()).height / ERA_BLOCKS));
  let ongoingText = null;
  for (let era = 0; era < 6; era++) {
    const startMs = dateForBlock(era * ERA_BLOCKS);
    const endMs = dateForBlock((era + 1) * ERA_BLOCKS);
    const yearsLabel = `${new Date(startMs).getUTCFullYear()}–${String(new Date(endMs).getUTCFullYear()).slice(2)}`;
    const cardChildren = [
      el('span', { class: 'he-num' }, `#${era + 1}`),
      el('span', { class: 'he-years' }, yearsLabel),
    ];
    if (era === currentEra) {
      ongoingText = el('span', { class: 'he-ongoing-text' }, t('halving.ongoing'));
      cardChildren.push(el('span', { class: 'he-ongoing' },
        el('i', { class: 'he-ongoing-dot', 'aria-hidden': 'true' }),
        ongoingText,
      ));
    }
    const button = el('button', {
      class: 'halving-era', type: 'button', 'aria-pressed': 'false',
      'aria-label': `Halving #${era + 1} · ${yearsLabel}`,
    }, ...cardChildren);
    button.addEventListener('click', () => select(era));
    eraButtons.push(button);
    eras.append(button);
  }
  const erasTail = el('div', { class: 'halving-era is-tail', 'aria-hidden': 'true' },
    el('span', { class: 'he-years' }, '… → 2140'),
  );
  eras.append(erasTail);

  host.append(
    el('div', { class: 'halving-chart-head' }, selectBox(periodSelect, 'calendar')),
    el('div', { class: 'history-chart-wrap chart-shadcn' }, svg, tooltip),
    eras,
    readout,
  );

  /* Pan + zoom (round #62), the Moment chart's model: state.zoom holds
     the visible window in ms inside the full span; it starts as the
     2009→2050 preview and null is the full span itself. The window never leaves [2009, ~2140] and never
     narrows below ~12 years, so at least three eras stay in view. */
  const MIN_ZOOM_SPAN_MS = 12 * 365.25 * 86_400_000;
  function setZoom(start, span) {
    const fullSpan = WINDOW_END_MS - WINDOW_START_MS;
    const clampedSpan = Math.min(Math.max(span, Math.min(MIN_ZOOM_SPAN_MS, fullSpan)), fullSpan);
    const clampedStart = Math.min(Math.max(start, WINDOW_START_MS), WINDOW_END_MS - clampedSpan);
    state.zoom = clampedSpan >= fullSpan
      ? null
      : { t0: clampedStart, t1: clampedStart + clampedSpan };
  }
  let drawQueued = false;
  const scheduleRender = () => {
    if (drawQueued) return;
    drawQueued = true;
    requestAnimationFrame(() => { drawQueued = false; render(); });
  };

  const xFor = (ms, view) => view.left + ((ms - view.t0) / (view.t1 - view.t0)) * view.plotW;
  /* v8 §5: each view's domain keeps ≥18% headroom above its peak —
     the 21M cap for issuance, the 50 BTC genesis subsidy for reward. */
  const yFor = (value, view) => {
    const domainMax = state.mode === 'reward' ? 50 * 1.2 : CAP_BTC * 1.2;
    return view.top + view.plotH - (value / domainMax) * view.plotH;
  };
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

  /* Block-reward staircase: one tread per era at that era's subsidy
     (the protocol constants 50 / 2^era, computed — no external data),
     dropping vertically at each halving date. It is the step form of
     the same schedule the issuance curve integrates. */
  const rewardPath = (view) => {
    let d = '';
    let prevY = '';
    for (let era = 0; era < SUBSIDISED_ERAS; era++) {
      const x = xFor(dateForBlock(era * ERA_BLOCKS), view).toFixed(1);
      const y = yFor(subsidyAtEra(era), view).toFixed(1);
      d += era === 0 ? `M${x} ${y}` : `L${x} ${prevY}L${x} ${y}`;
      prevY = y;
    }
    return `${d}L${xFor(dateForBlock(FINAL_BLOCK), view).toFixed(1)} ${prevY}`;
  };

  /* A halving's plotted point in the active view: on the issuance
     curve at its supply, or on the staircase at the reward its
     halving leaves behind (rewardAfter — the new tread's level). */
  const pointFor = (halving, view) => ({
    halving,
    x: xFor(halving.dateMs, view),
    y: yFor(state.mode === 'reward' ? halving.rewardAfter : halving.supply, view),
  });

  function renderReadout() {
    const halving = HALVINGS[state.selected];
    if (!halving) { readout.replaceChildren(); return; }
    const cellIcons = {
      Halving: 'M12 2 3 7v10l9 5 9-5V7l-9-5ZM3 7l9 5 9-5M12 12v10',
      Date: 'M5 5h14v16H5zM5 10h14M9 3v4M15 3v4',
      Block: 'M12 2 3 7v10l9 5 9-5V7l-9-5ZM3 7l9 5 9-5M12 12v10',
      'Block reward': 'M12 3v18M7 7c0-2 10-2 10 1s-10 3-10 6 10 3 10 1',
      'BTC price at halving': 'M4 19V5M4 15c3-6 6 2 9-4 2-4 4-3 7-5',
      'Supply at block': 'M12 3 3 8l9 5 9-5-9-5ZM3 13l9 5 9-5',
      'Share of cap': 'M12 3a9 9 0 1 0 9 9h-9V3Z',
    };
    const cell = (label, value) => el('div', {},
      el('span', { class: 'halving-metric-label' },
        label === 'BTC price at halving'
          ? el('img', { class: 'halving-metric-icon is-btc', src: '/assets/img/coins/majors/btc.png', alt: '', width: '15', height: '15', decoding: 'async' })
          : svgEl('svg', { class: 'halving-metric-icon', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' },
            svgEl('path', { d: cellIcons[label] || cellIcons.Block })),
        el('span', { class: 'halving-metric-name' }, label)),
      el('strong', { class: 'num' }, value));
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

  /* The rail follows the selection: when (and only when) the selected
     halving changes, the active card is scrolled into view inside the
     rail. Hover re-renders and the user's own swiping never trigger it —
     the scroll is keyed to the selection value, not to render passes. */
  let lastEraScroll = -1;
  function syncEras() {
    eraButtons.forEach((button, era) => {
      const active = state.selected === era;
      button.classList.toggle('is-selected', active);
      button.setAttribute('aria-pressed', String(active));
    });
    erasTail.classList.toggle('is-selected', state.selected > 5);
    if (state.selected !== lastEraScroll) {
      lastEraScroll = state.selected;
      const card = eraButtons[state.selected] || (state.selected > 5 ? erasTail : null);
      if (card && eras.clientWidth > 0) {
        const gap = 4;
        const left = card.offsetLeft;
        const right = left + card.offsetWidth;
        if (left < eras.scrollLeft + gap) {
          eras.scrollTo({ left: Math.max(0, left - gap), behavior: 'smooth' });
        } else if (right > eras.scrollLeft + eras.clientWidth - gap) {
          eras.scrollTo({ left: right - eras.clientWidth + gap, behavior: 'smooth' });
        }
      }
    }
  }

  /* The selected halving's callout: the ONLY text label inside the plot.
     It is clamped to the plot's inner box (4px inset on every side),
     while the axis labels all live outside the plot — the y labels end
     8px left of the plot edge, the year labels sit below it — so the
     callout cannot overlap any of them, at any width. */
  function renderCallout(point, view) {
    const { halving } = point;
    const line1 = halving.yearLabel;
    /* In the reward view the callout names the tread the halving
       leaves behind; in the issuance view it prefers the price. */
    const line2 = state.mode === 'reward'
      ? `${fmtReward(halving.rewardAfter)} BTC`
      : halving.price ? halving.price.short : `${fmtReward(halving.rewardAfter)} BTC`;
    const boxW = Math.ceil(Math.max(line1.length * 6.9, line2.length * 6.1)) + 20;
    const boxH = 36;
    let x = point.x - boxW / 2;
    x = Math.max(view.left + 4, Math.min(view.left + view.plotW - boxW - 4, x));
    let y = point.y - 12 - boxH;
    if (y < view.top + 4) y = point.y + 12;
    if (y + boxH > view.top + view.plotH - 4) y = view.top + view.plotH - boxH - 4;
    const cx = x + boxW / 2;
    svg.append(
      svgEl('rect', { class: 'halving-callout-box', x, y, width: boxW, height: boxH, rx: 6 }),
      svgEl('text', { class: 'halving-callout-year', x: cx, y: y + 15, 'text-anchor': 'middle' }, line1),
      svgEl('text', { class: 'halving-callout-sub', x: cx, y: y + 29, 'text-anchor': 'middle' }, line2),
    );
  }

  function render() {
    const width = Math.max(300, host.clientWidth || 720);
    const height = width < 560 ? 340 : 400;
    state.width = width;
    state.height = height;
    const view = {
      left: width < 560 ? 46 : 54,
      right: 16,
      top: 14,
      bottom: 30,
    };
    view.plotW = width - view.left - view.right;
    view.plotH = height - view.top - view.bottom;
    /* The effective window: the full span, or the pan/zoom window
       re-clamped inside it (setZoom re-clamps, so a stored zoom can
       never outlive the span). */
    if (state.zoom) setZoom(state.zoom.t0, state.zoom.t1 - state.zoom.t0);
    view.t0 = state.zoom ? state.zoom.t0 : WINDOW_START_MS;
    view.t1 = state.zoom ? state.zoom.t1 : WINDOW_END_MS;
    state.view = view;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.replaceChildren();

    /* Everything plotted is clipped to the plot box, so a zoomed
       window never paints bands, curves or markers over the axes. */
    svg.append(svgEl('defs', {},
      svgEl('clipPath', { id: 'halvingPlotClip' },
        svgEl('rect', { x: view.left, y: view.top, width: view.plotW, height: view.plotH }))));
    const plot = svgEl('g', { 'clip-path': 'url(#halvingPlotClip)' });
    svg.append(plot);

    const nowState = estimateState(Date.now());
    const nowMs = Date.now();
    const nowX = xFor(nowMs, view);
    const nowY = state.mode === 'reward'
      ? yFor(subsidyAtEra(currentEra), view)
      : yFor(supplyAtBlock(nowState.height), view);

    /* Alternating era bands across the whole schedule, with the current
       era's band accented over the top of its stripe. Bands are clamped
       to the plot box; eras outside the window drop out entirely. */
    for (let era = 0; era < SUBSIDISED_ERAS; era++) {
      const x1 = Math.max(view.left, xFor(dateForBlock(era * ERA_BLOCKS), view));
      const x2 = Math.min(view.left + view.plotW, xFor(dateForBlock((era + 1) * ERA_BLOCKS), view));
      if (x2 - x1 <= 0) continue;
      plot.append(svgEl('rect', {
        class: `halving-era-band ${era % 2 ? 'is-b' : 'is-a'}`,
        x: x1, y: view.top, width: x2 - x1, height: view.plotH,
      }));
    }
    const currentX1 = Math.max(view.left, xFor(ERA_START_MS[4], view));
    const currentX2 = Math.min(view.left + view.plotW, xFor(HALVINGS[4].dateMs, view));
    if (currentX2 - currentX1 > 0) {
      plot.append(svgEl('rect', {
        class: 'halving-era-band is-current',
        x: currentX1, y: view.top, width: currentX2 - currentX1, height: view.plotH,
      }));
    }

    if (state.mode === 'reward') {
      /* Y grid: the era reward levels themselves — 50 down to 3.125
         BTC; the deeper levels (1.5625 and below) would collide with
         the zero label inside the plot height, so the axis stops
         where the labels stay ≥16px apart. */
      for (const tick of [0, 3.125, 6.25, 12.5, 25, 50]) {
        const y = yFor(tick, view);
        svg.append(
          svgEl('line', { class: 'chart-grid-line', x1: view.left, x2: width - view.right, y1: y, y2: y }),
          svgEl('text', { class: 'chart-axis-label', x: view.left - 8, y: y + 4, 'text-anchor': 'end' }, fmtReward(tick)),
        );
      }
    } else {
      /* Y grid: 0/5M/10M/15M/20M — five mono labels, always ≥60px apart. */
      for (const tick of [0, 5_000_000, 10_000_000, 15_000_000, 20_000_000]) {
        const y = yFor(tick, view);
        svg.append(
          svgEl('line', { class: 'chart-grid-line', x1: view.left, x2: width - view.right, y1: y, y2: y }),
          svgEl('text', { class: 'chart-axis-label', x: view.left - 8, y: y + 4, 'text-anchor': 'end' }, tick === 0 ? '0' : `${tick / 1_000_000}M`),
        );
      }
      /* The 21M cap: a dashed line only, no in-plot label. */
      const capY = yFor(CAP_BTC, view);
      svg.append(
        svgEl('line', { class: 'halving-cap-line', x1: view.left, x2: width - view.right, y1: capY, y2: capY }),
      );
    }

    /* X grid: year ticks from a 1/2/5/10/20/50 ladder, the smallest
       step whose labels keep ≥44px between centres at any window —
       the full span lands on the same decade/20-year ticks as before,
       a zoomed window resolves to single years. The window's end year
       is added only when it clears the previous label. */
    const yearsSpan = (view.t1 - view.t0) / (365.25 * 86_400_000);
    const pxPerYear = view.plotW / yearsSpan;
    const tickStep = [1, 2, 5, 10, 20, 50].find((step) => pxPerYear * step >= 44) || 50;
    const tickYears = [];
    for (let year = 2010; year <= 2140; year += tickStep) {
      const ms = Date.UTC(year, 0, 1);
      if (ms >= view.t0 && ms <= view.t1) tickYears.push(year);
    }
    const endYear = new Date(view.t1).getUTCFullYear();
    if (tickYears.length && !tickYears.includes(endYear)
      && endYear - tickYears[tickYears.length - 1] >= tickStep * 0.75) {
      tickYears.push(endYear);
    }
    for (const year of tickYears) {
      const x = xFor(Date.UTC(year, 0, 1), view);
      svg.append(
        svgEl('line', { class: 'chart-grid-line', x1: x, x2: x, y1: view.top, y2: view.top + view.plotH }),
        svgEl('text', { class: 'chart-axis-label', x, y: height - 8, 'text-anchor': 'middle' }, String(year)),
      );
    }

    if (state.mode === 'reward') {
      /* The staircase, with the same soft area fill under it. */
      const steps = rewardPath(view);
      const area = `${steps}L${(view.left + view.plotW).toFixed(1)} ${view.top + view.plotH}L${view.left} ${view.top + view.plotH}Z`;
      plot.append(
        svgEl('path', { class: 'halving-area', d: area }),
        svgEl('path', { class: 'history-line', d: steps }),
      );
    } else {
      /* Soft area fill under the whole schedule, then the curve in two
         pieces at the Now dot: issued supply solid, the rest dashed. */
      const area = `${supplyPath(view, 0, FINAL_BLOCK)}L${(view.left + view.plotW).toFixed(1)} ${view.top + view.plotH}L${view.left} ${view.top + view.plotH}Z`;
      plot.append(
        svgEl('path', { class: 'halving-area', d: area }),
        svgEl('path', { class: 'history-line', d: supplyPath(view, 0, nowState.height) }),
        svgEl('path', { class: 'history-line is-projection', d: supplyPath(view, nowState.height, FINAL_BLOCK) }),
      );
    }

    /* Now stage: line + dot, unlabelled in the plot. */
    plot.append(
      svgEl('line', { class: 'halving-now-line', x1: nowX, x2: nowX, y1: view.top, y2: view.top + view.plotH }),
      svgEl('circle', { class: 'history-marker is-now', cx: nowX, cy: nowY, r: 3.5 }),
    );

    /* Halving points: dots for #1–#6, small ticks beyond, the selected
       one enlarged — and only the selected one carries a callout. A
       selection outside the zoom window keeps its readout but draws
       no crosshair or callout at the plot's edge. */
    const points = HALVINGS.map((halving) => pointFor(halving, view));
    const selectedPoint = points[state.selected];
    const selectedInWindow = Boolean(selectedPoint)
      && selectedPoint.x >= view.left && selectedPoint.x <= view.left + view.plotW;
    if (selectedInWindow) {
      plot.append(svgEl('line', {
        class: 'history-crosshair', x1: selectedPoint.x, x2: selectedPoint.x, y1: view.top, y2: view.top + view.plotH,
      }));
    }
    for (const point of points) {
      const isSelected = point === selectedPoint;
      if (point.halving.n > 6 && !isSelected) {
        plot.append(svgEl('circle', { class: 'halving-tick', cx: point.x, cy: point.y, r: 2 }));
        continue;
      }
      plot.append(svgEl('circle', {
        class: `history-marker${isSelected ? ' is-selected' : point.halving.done ? '' : ' is-next'}`,
        cx: point.x, cy: point.y, r: isSelected ? 6 : 4.5,
      }));
    }
    if (selectedInWindow) renderCallout(selectedPoint, view);

    /* Hover guide for the halving nearest the pointer. */
    if (state.hover) {
      plot.append(
        svgEl('line', {
          class: 'history-crosshair', x1: state.hover.x, x2: state.hover.x, y1: view.top, y2: view.top + view.plotH,
        }),
        svgEl('circle', { class: 'history-hover-dot', cx: state.hover.x, cy: state.hover.y, r: 5 }),
      );
    }
    svg.append(svgEl('rect', {
      class: 'history-overlay', x: view.left, y: view.top, width: view.plotW, height: view.plotH, fill: 'transparent',
    }));
    periodSelect.value = String(state.selected);
    renderReadout();
    syncEras();
  }

  /* The halving nearest a press, resolved from the press's own
     coordinates — and only among the halvings the current window
     actually shows, so a tap under zoom can never select a point
     that is off the plot. Both chart views share this mapping, so a
     tap at the same x selects the same halving in either view. */
  const nearestHalving = (clientX) => {
    const view = state.view;
    if (!view) return null;
    const rect = svg.getBoundingClientRect();
    const px = (clientX - rect.left) * (state.width / rect.width);
    let best = null;
    for (const halving of HALVINGS) {
      const point = pointFor(halving, view);
      if (point.x < view.left || point.x > view.left + view.plotW) continue;
      if (!best || Math.abs(point.x - px) < Math.abs(best.x - px)) best = point;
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

  /* Pan + zoom gestures, resolved from each event's own coordinates,
     never from hover state — the Moment chart's press-cycle model.
     Pointer capture rides on the svg itself, so a mid-drag re-render
     (which rebuilds the svg's children) keeps the same drag going. A
     press that moves past the 4px threshold pans; the click it ends
     with is the drag's tail and is suppressed, so a pan can never
     change the selection — a genuine tap still selects, exactly as
     before. The svg carries touch-action: pan-y, so vertical gestures
     keep scrolling the page while horizontal ones pan. */
  const pointers = new Map();
  let gesture = null;
  let lastPressMoved = false;
  let suppressClick = false;
  const svgX = (clientX) => {
    const rect = svg.getBoundingClientRect();
    return (clientX - rect.left) * (state.width / rect.width);
  };
  const msAtClientX = (clientX) => {
    const view = state.view;
    return view.t0 + ((svgX(clientX) - view.left) / view.plotW) * (view.t1 - view.t0);
  };

  svg.addEventListener('pointerdown', (event) => {
    if (!state.view) return;
    try { svg.setPointerCapture?.(event.pointerId); } catch { /* older engines */ }
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 1) {
      gesture = {
        moved: false,
        winT0: state.view.t0,
        span: state.view.t1 - state.view.t0,
        x0: event.clientX,
      };
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      gesture = {
        pinch: true,
        moved: true,
        dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        span: state.view.t1 - state.view.t0,
        midMs: msAtClientX((a.x + b.x) / 2),
      };
      host.classList.add('is-dragging');
      state.hover = null;
      tooltip.hidden = true;
    }
  });

  svg.addEventListener('pointermove', (event) => {
    const view = state.view;
    if (!view) return;
    if (pointers.has(event.pointerId)) {
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }
    if (gesture?.pinch && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const newSpan = gesture.span * (gesture.dist / dist);
      const frac = Math.min(Math.max((svgX((a.x + b.x) / 2) - view.left) / view.plotW, 0), 1);
      setZoom(gesture.midMs - frac * newSpan, newSpan);
      scheduleRender();
      return;
    }
    if (gesture && !gesture.pinch && pointers.size === 1) {
      const dx = event.clientX - gesture.x0;
      if (Math.abs(dx) > 4) gesture.moved = true;
      if (gesture.moved) {
        host.classList.add('is-dragging');
        state.hover = null;
        tooltip.hidden = true;
        const rect = svg.getBoundingClientRect();
        const dMs = -((dx / rect.width) * state.width / view.plotW) * gesture.span;
        setZoom(gesture.winT0 + dMs, gesture.span);
        scheduleRender();
        return;
      }
    }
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
        ...(state.mode === 'reward' ? [] : [tipRow('is-2', 'Supply', `${Math.round(h.supply).toLocaleString('en-US')} BTC`)]),
        tipRow('is-3', 'Reward', `${fmtReward(h.rewardBefore)} → ${fmtReward(h.rewardAfter)} BTC`),
        ...(h.price ? [tipRow('', 'Price', h.price.label)] : []),
      );
      tooltip.style.left = `${Math.min(wrap.width - 196, Math.max(4, event.clientX - wrap.left + 12))}px`;
      tooltip.style.top = `${Math.max(4, event.clientY - wrap.top - 12)}px`;
    }
    render();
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
        winT0: state.view.t0,
        span: state.view.t1 - state.view.t0,
        x0: remaining.x,
      };
      return;
    }
    if (pointers.size) return;
    gesture = null;
    lastPressMoved = Boolean(finished?.moved);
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
    state.hover = null;
    tooltip.hidden = true;
    render();
  });
  svg.addEventListener('wheel', (event) => {
    event.preventDefault();
    const view = state.view;
    if (!view) return;
    const frac = Math.min(Math.max((svgX(event.clientX) - view.left) / view.plotW, 0), 1);
    const span = view.t1 - view.t0;
    const centreMs = view.t0 + frac * span;
    const newSpan = span * Math.exp(event.deltaY * 0.0015);
    setZoom(centreMs - frac * newSpan, newSpan);
    state.hover = null;
    tooltip.hidden = true;
    scheduleRender();
  }, { passive: false });
  svg.addEventListener('dblclick', () => {
    state.zoom = { t0: WINDOW_START_MS, t1: PREVIEW_END_MS };
    render();
  });
  svg.addEventListener('click', (event) => {
    /* A pan or pinch ends with a click on the svg too — that click is
       the gesture's tail, not a selection. The press-cycle record
       tells a genuine tap apart without depending on timer ordering. */
    const pressMoved = lastPressMoved;
    lastPressMoved = false;
    if (pressMoved || suppressClick) return;
    const near = nearestHalving(event.clientX);
    if (near) select(HALVINGS.indexOf(near.halving));
  });
  svg.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') { event.preventDefault(); select(state.selected + 1); }
    else if (event.key === 'ArrowLeft') { event.preventDefault(); select(state.selected - 1); }
    else if (event.key === 'Home') { event.preventDefault(); select(0); }
    else if (event.key === 'End') { event.preventDefault(); select(HALVINGS.length - 1); }
  });

  /* The toggle labels, the period box's label and the Ongoing mark
     re-read their strings on a locale switch; the era cards and the
     toggle are built once, so their text nodes update in place. */
  window.addEventListener('localechange', () => {
    if (ongoingText) ongoingText.textContent = t('halving.ongoing');
    for (const { mode, button } of modeButtons) {
      button.textContent = t(mode === 'issuance' ? 'halving.viewIssuance' : 'halving.viewReward');
    }
    periodSelect.setAttribute('aria-label', t('halving.periodAria'));
  });

  syncModeButtons();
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

/* --- countdown strip ------------------------------------------------------
 *
 * The live countdown inside the Supply Schedule panel: four tabular units
 * ticking once a second toward the next halving. Its target is the chart's
 * own dateForBlock(targetBlock) on the shared ESTIMATE basis — one source
 * of truth, so the strip, the chart's #5 marker and the readout always
 * name the same estimated date. */

function initStripCountdown() {
  const daysEl = document.getElementById('hcDays');
  if (!daysEl) return;
  const units = [
    ['hcDays', 'hcDaysLabel', 'halving.days'],
    ['hcHours', 'hcHoursLabel', 'halving.hours'],
    ['hcMinutes', 'hcMinutesLabel', 'halving.minutes'],
    ['hcSeconds', 'hcSecondsLabel', 'halving.seconds'],
  ].map(([valueId, labelId, key]) => ({
    value: document.getElementById(valueId),
    label: document.getElementById(labelId),
    key,
  }));
  for (const unit of units) {
    if (unit.label) unit.label.textContent = t(unit.key);
  }

  const targetMs = dateForBlock(ESTIMATE.targetBlock);
  const meta = document.getElementById('hcMeta');
  if (meta) {
    meta.textContent = t('halving.countdownMeta')
      .replace('{block}', ESTIMATE.targetBlock.toLocaleString('en-US'))
      .replace('{date}', `≈ ${fmtDateLong(targetMs)}`);
  }

  const tick = () => {
    const totalSeconds = Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
    const values = [
      Math.floor(totalSeconds / 86_400),
      Math.floor((totalSeconds % 86_400) / 3600),
      Math.floor((totalSeconds % 3600) / 60),
      totalSeconds % 60,
    ];
    units.forEach((unit, index) => {
      if (unit.value) unit.value.textContent = index === 0 ? String(values[0]) : pad2(values[index]);
    });
  };
  tick();
  const timer = setInterval(tick, 1000);
  window.addEventListener('pagehide', () => clearInterval(timer), { once: true });
}

initStripCountdown();

/* --- supply panel title ---------------------------------------------------
 *
 * The Supply Schedule panel is named for the event its countdown targets:
 * "Next Bitcoin Halving #N", where N is DERIVED from the countdown's own
 * target block (targetBlock / 210,000 = the halving index), never baked
 * into the translation strings — the locale text carries the words, this
 * code appends the number, so the title always names the upcoming
 * halving the strip below it is counting to. */

function initSupplyTitle() {
  const title = document.getElementById('supplyChartTitle');
  if (!title) return;
  const halvingIndex = ESTIMATE.targetBlock / ERA_BLOCKS;
  const renderTitle = () => {
    title.replaceChildren(
      el('img', { class: 'halving-btc-icon is-title', src: '/assets/img/coins/majors/btc.png', alt: '', width: '26', height: '26', decoding: 'async' }),
      el('span', {}, `${t('halving.nextTitle')} #${halvingIndex}`),
    );
  };
  renderTitle();
  window.addEventListener('localechange', renderTitle);
}

initSupplyTitle();
