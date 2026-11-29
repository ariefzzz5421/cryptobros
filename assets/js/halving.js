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
 * Everything below is computed from the protocol schedule itself, so it
 * needs no data feed: eras of 210,000 blocks from the 2009 genesis block,
 * subsidy 50 / 2^era BTC, 33 subsidised eras, converging on the 21M cap.
 * Cumulative supply is piecewise-linear in block height (constant subsidy
 * inside an era), so era-boundary points describe it exactly. */

const ERA_BLOCKS = 210_000;
const SUBSIDISED_ERAS = 33;
const FINAL_BLOCK = ERA_BLOCKS * SUBSIDISED_ERAS; // 6,930,000
const CAP_BTC = 21_000_000;

const subsidyAtEra = (era) => (era >= SUBSIDISED_ERAS ? 0 : 50 / 2 ** era);
const eraOfBlock = (block) => Math.min(SUBSIDISED_ERAS - 1, Math.floor(block / ERA_BLOCKS));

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

const HALVING_MARKERS = [
  { block: 210_000, year: '2012', done: true },
  { block: 420_000, year: '2016', done: true },
  { block: 630_000, year: '2020', done: true },
  { block: 840_000, year: '2024', done: true },
  { block: 1_050_000, year: '2028 est.', done: false },
];

const fmtBlock = (block) => (block >= 1e6
  ? `${(block / 1e6).toFixed(2).replace(/0$/, '')}M`
  : `${Math.round(block / 1000)}k`);
const fmtBtc = (value) => value.toLocaleString('en-US', { maximumFractionDigits: value < 10 ? 4 : 0 });

function initSupplyChart() {
  const holder = document.getElementById('supplyChart');
  if (!holder) return;
  const NS = 'http://www.w3.org/2000/svg';
  const svgNode = (tag, attrs = {}) => {
    const node = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([key, value]) => {
      if (value != null) node.setAttribute(key, String(value));
    });
    return node;
  };
  const make = (tag, attrs = {}, ...kids) => {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([key, value]) => {
      if (value == null || value === false) return;
      if (key === 'class') node.className = value;
      else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value);
    });
    kids.flat().forEach((kid) => {
      if (kid != null && kid !== false) node.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
    });
    return node;
  };

  const state = { mode: 'supply' };
  const toggles = make('div', { class: 'chart-toggle-group', role: 'tablist', 'aria-label': 'Issuance chart mode' },
    make('button', {
      type: 'button', class: 'chart-toggle', role: 'tab', 'data-mode': 'supply',
      onclick: () => { state.mode = 'supply'; draw(); },
    }, 'Cumulative supply'),
    make('button', {
      type: 'button', class: 'chart-toggle', role: 'tab', 'data-mode': 'subsidy',
      onclick: () => { state.mode = 'subsidy'; draw(); },
    }, 'Block subsidy'),
  );
  const controls = make('div', { class: 'interactive-chart-controls' }, toggles,
    make('span', { class: 'payments-delta num' }, '21M cap · 33 eras'));
  const stage = make('div', { class: 'interactive-chart-stage' });
  const live = make('div', { class: 'chart-selection', 'aria-live': 'polite' });
  const coverage = make('p', { class: 'chart-coverage' },
    'Computed from the subsidy schedule — no price or node data. Era boundaries are exact block heights; calendar years for completed halvings are the chain record, 2028 is the page estimate.');
  holder.replaceChildren(controls, stage, live, coverage);

  const boundaryBlocks = Array.from({ length: SUBSIDISED_ERAS + 1 }, (_, i) => i * ERA_BLOCKS);

  function draw() {
    toggles.querySelectorAll('button').forEach((button) => {
      const active = button.dataset.mode === state.mode;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
    });
    stage.replaceChildren();

    const width = Math.max(stage.clientWidth || 720, 300);
    const height = width < 560 ? 320 : 380;
    const pad = { top: 40, right: 18, bottom: 42, left: width < 560 ? 52 : 66 };
    const plotWidth = width - pad.left - pad.right;
    const plotHeight = height - pad.top - pad.bottom;
    const x = (block) => pad.left + (block / FINAL_BLOCK) * plotWidth;

    const isSupply = state.mode === 'supply';
    const yMax = isSupply ? CAP_BTC * 1.04 : 55;
    const valueAt = (block) => (isSupply ? supplyAtBlock(block) : subsidyAtEra(eraOfBlock(block)));
    const y = (value) => pad.top + (1 - value / yMax) * plotHeight;

    const root = svgNode('svg', {
      viewBox: `0 0 ${width} ${height}`,
      role: 'img',
      tabindex: '0',
      'aria-label': isSupply
        ? 'Cumulative bitcoin issued by block height, approaching the 21 million cap. Use left and right arrow keys to inspect.'
        : 'Block subsidy by block height, halving every 210,000 blocks from 50 bitcoin to zero. Use left and right arrow keys to inspect.',
    });
    const defs = svgNode('defs');
    const gradient = svgNode('linearGradient', { id: 'supply-fill', x1: '0', y1: '0', x2: '0', y2: '1' });
    gradient.append(
      svgNode('stop', { offset: '0%', 'stop-color': PALETTE.seq[7], 'stop-opacity': 0.32 }),
      svgNode('stop', { offset: '100%', 'stop-color': PALETTE.seq[7], 'stop-opacity': 0.02 }),
    );
    defs.append(gradient);
    root.append(defs);

    /* y grid */
    const yTicks = isSupply ? [0, 5e6, 1e7, 1.5e7, 2.1e7] : [0, 10, 20, 30, 40, 50];
    yTicks.forEach((value) => {
      const gy = y(value);
      root.append(svgNode('line', { x1: pad.left, y1: gy, x2: width - pad.right, y2: gy, class: 'chart-grid-line' }));
      const label = svgNode('text', { x: pad.left - 10, y: gy + 4, 'text-anchor': 'end', class: 'chart-axis-label' });
      label.textContent = isSupply ? (value === 0 ? '0' : `${value / 1e6}M`) : String(value);
      root.append(label);
    });
    if (isSupply) {
      const capLabel = svgNode('text', {
        x: width - pad.right, y: y(CAP_BTC) - 6, 'text-anchor': 'end', class: 'history-marker-label',
      });
      capLabel.textContent = '21M cap';
      root.append(capLabel);
    }

    /* x ticks: halving blocks first, then every 1.05M */
    const xTicks = [...new Set([0, ...HALVING_MARKERS.map((m) => m.block), 2_100_000, 3_150_000, 4_200_000, 5_250_000, 6_300_000, FINAL_BLOCK])];
    xTicks.forEach((block) => {
      const label = svgNode('text', {
        x: x(block), y: pad.top + plotHeight + 18,
        'text-anchor': block === 0 ? 'start' : block === FINAL_BLOCK ? 'end' : 'middle',
        class: 'chart-axis-label',
      });
      label.textContent = block === 0 ? '0' : fmtBlock(block);
      root.append(label);
    });
    const axisNote = svgNode('text', {
      x: pad.left, y: height - 4, class: 'chart-axis-label',
    });
    axisNote.textContent = 'Block height';
    root.append(axisNote);

    /* series */
    if (isSupply) {
      const points = boundaryBlocks.map((block) => [x(block), y(supplyAtBlock(block))]);
      const area = `M${points[0][0]},${y(0)} ${points.map(([px, py]) => `L${px.toFixed(1)},${py.toFixed(1)}`).join(' ')} L${points.at(-1)[0]},${y(0)} Z`;
      root.append(svgNode('path', { d: area, fill: 'url(#supply-fill)' }));
      root.append(svgNode('path', {
        d: points.map(([px, py], i) => `${i ? 'L' : 'M'}${px.toFixed(1)},${py.toFixed(1)}`).join(' '),
        class: 'history-line',
      }));
    } else {
      let d = '';
      for (let era = 0; era < SUBSIDISED_ERAS; era++) {
        const x0 = x(era * ERA_BLOCKS);
        const x1 = x((era + 1) * ERA_BLOCKS);
        const yy = y(subsidyAtEra(era));
        d += `${era === 0 ? `M${x0},${yy}` : ` L${x0},${yy}`} L${x1},${yy}`;
      }
      root.append(svgNode('path', { d, class: 'history-line' }));
    }

    /* halving markers */
    HALVING_MARKERS.forEach((marker) => {
      const cx = x(marker.block);
      root.append(svgNode('line', {
        x1: cx, y1: pad.top, x2: cx, y2: pad.top + plotHeight,
        class: 'history-crosshair halving-guide',
      }));
      root.append(svgNode('circle', {
        cx, cy: y(valueAt(marker.block)), r: 4.5,
        class: `history-marker${marker.done ? '' : ' is-next'}`,
      }));
      const label = svgNode('text', {
        x: cx, y: pad.top - 10,
        'text-anchor': cx > width - pad.right - 50 ? 'end' : 'middle',
        class: 'history-marker-label',
      });
      label.textContent = marker.year;
      root.append(label);
    });

    /* now marker (estimated height, same basis as the countdown) */
    const { height: nowBlock } = estimateState(Date.now());
    if (nowBlock <= FINAL_BLOCK) {
      const cx = x(nowBlock);
      root.append(svgNode('circle', {
        cx, cy: y(valueAt(nowBlock)), r: 5, class: 'history-marker is-now',
      }));
      const label = svgNode('text', {
        x: cx, y: y(valueAt(nowBlock)) - 12, 'text-anchor': 'middle', class: 'history-marker-label',
      });
      label.textContent = 'Now (est.)';
      root.append(label);
    }

    const crosshair = svgNode('line', { y1: pad.top, y2: pad.top + plotHeight, class: 'history-crosshair', visibility: 'hidden' });
    const hoverDot = svgNode('circle', { r: 5, class: 'history-hover-dot', visibility: 'hidden' });
    root.append(crosshair, hoverDot);

    const tip = make('div', { class: 'chart-hover-card', hidden: true });
    const showBlock = (block, clientX = null, clientY = null) => {
      const clamped = Math.max(0, Math.min(FINAL_BLOCK, Math.round(block)));
      const era = eraOfBlock(clamped);
      const issued = supplyAtBlock(clamped);
      const cx = x(clamped);
      const cy = y(valueAt(clamped));
      crosshair.setAttribute('x1', cx);
      crosshair.setAttribute('x2', cx);
      crosshair.setAttribute('visibility', 'visible');
      hoverDot.setAttribute('cx', cx);
      hoverDot.setAttribute('cy', cy);
      hoverDot.setAttribute('visibility', 'visible');
      live.replaceChildren(
        make('strong', {}, `Block ${fmtNumLocal(clamped)}`),
        make('span', { class: 'num' }, isSupply
          ? `${fmtBtc(issued)} BTC issued · ${(issued / CAP_BTC * 100).toFixed(2)}% of cap · subsidy ${fmtBtc(subsidyAtEra(era))} BTC`
          : `Era ${era + 1} · subsidy ${fmtBtc(subsidyAtEra(era))} BTC per block · ${fmtBtc(issued)} BTC issued by here`),
      );
      tip.replaceChildren(
        make('strong', {}, `Block ${fmtNumLocal(clamped)}`),
        make('span', { class: 'num' }, isSupply ? `${fmtBtc(issued)} BTC` : `${fmtBtc(subsidyAtEra(era))} BTC / block`),
        make('small', {}, `Era ${era + 1} of ${SUBSIDISED_ERAS}`),
      );
      tip.hidden = clientX == null;
      if (clientX != null) {
        const box = stage.getBoundingClientRect();
        let left = clientX - box.left + 14;
        let top = clientY - box.top + 14;
        if (left + 190 > box.width) left = clientX - box.left - 194;
        if (top + 84 > box.height) top = clientY - box.top - 88;
        tip.style.left = `${Math.max(6, left)}px`;
        tip.style.top = `${Math.max(6, top)}px`;
      }
    };
    const fmtNumLocal = (value) => value.toLocaleString('en-US');

    const overlay = svgNode('rect', {
      x: pad.left, y: pad.top, width: plotWidth, height: plotHeight,
      fill: 'transparent', class: 'history-overlay',
    });
    overlay.addEventListener('pointermove', (event) => {
      const box = root.getBoundingClientRect();
      const pointerX = ((event.clientX - box.left) / box.width) * width;
      showBlock(((pointerX - pad.left) / plotWidth) * FINAL_BLOCK, event.clientX, event.clientY);
    });
    overlay.addEventListener('pointerleave', () => {
      tip.hidden = true;
      crosshair.setAttribute('visibility', 'hidden');
      hoverDot.setAttribute('visibility', 'hidden');
    });
    let keyboardBlock = nowBlock;
    root.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      if (event.key === 'Home') keyboardBlock = 0;
      else if (event.key === 'End') keyboardBlock = FINAL_BLOCK;
      else keyboardBlock += (event.key === 'ArrowLeft' ? -1 : 1) * ERA_BLOCKS / 7;
      showBlock(keyboardBlock);
    });
    root.append(overlay);
    stage.append(root, tip);
    showBlock(nowBlock);
  }

  draw();
  window.addEventListener('themechange', draw);
  window.addEventListener('resize', draw);
}

initSupplyChart();
