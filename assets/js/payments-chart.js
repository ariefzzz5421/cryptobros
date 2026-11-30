/* payments-chart.js — monthly stacked-bar trend for the stablecoin
   payments page, modelled on Paymentscan's own chart.

   Data is the published monthly snapshot in assets/data/payments-monthly.json
   (captured 2026-11-30 from the monthly tables Paymentscan embeds in
   /cards and /ramps): card spend by program — spend excluding top-ups —
   and ramp volume by provider, every month from March 2023. The chart
   renders from November 2024, the window Paymentscan's own chart uses.
   Card segments are the seven largest named programs in the latest month
   plus an "Other" segment that is the published month total minus those
   seven (the only computed figure in the file, recorded as such in the
   snapshot). November 2026 is the current month, month-to-date at capture.

   Ramp note: Paymentscan restated the ramp series on 2026-11-30 —
   October 2026 is $3.17B in this series, superseding the $2.186B figure
   published on 2026-11-29 and still carried by the October totals and
   ranking elsewhere on the page. The coverage line under the chart says
   so while the ramp view is active. */

import { fmtUsd, el } from './utils.js';

const NS = 'http://www.w3.org/2000/svg';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/* One flat colour per program / provider, stable across months. */
const SEGMENT_COLORS = {
  RedotPay: 'var(--seg-redotpay)',
  EtherFi: 'var(--seg-etherfi)',
  KAST: 'var(--seg-kast)',
  'Plasma One': 'var(--seg-plasma)',
  'Wirex One': 'var(--seg-wirex)',
  Karta: 'var(--seg-karta)',
  Kolo: 'var(--seg-kolo)',
  Other: 'var(--seg-other)',
  Bridge: 'var(--seg-bridge)',
  Tazapay: 'var(--seg-tazapay)',
  Due: 'var(--seg-due)',
  Monerium: 'var(--seg-monerium)',
  'MoonPay Enterprise (Iron)': 'var(--seg-moonpay)',
  'Other Ramps': 'var(--seg-other)',
  'P2P.me': 'var(--seg-p2p)',
};
const FALLBACK_COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)'];
const segmentColor = (name, index) => SEGMENT_COLORS[name] || FALLBACK_COLORS[index % FALLBACK_COLORS.length];

const svgNode = (tag, attrs = {}) => {
  const node = document.createElementNS(NS, tag);
  Object.entries(attrs).forEach(([key, value]) => {
    if (value != null) node.setAttribute(key, String(value));
  });
  return node;
};

const monthLabel = (month) => {
  const [year, mon] = month.split('-').map(Number);
  return `${MONTHS_LONG[mon - 1]} ${year}`;
};
const monthShort = (month) => {
  const [year, mon] = month.split('-').map(Number);
  return `${MONTHS[mon - 1]} ${String(year).slice(2)}`;
};

/* Axis ticks come from a nice-number scale anchored at zero, and the
   formatter gives every step a distinct label — the old auto-ranged line
   chart could print the same rounded label twice ($1.4B / $1.4B). */
function niceScale(max) {
  const steps = [1e8, 2e8, 2.5e8, 5e8, 1e9, 2e9, 2.5e9, 5e9, 1e10];
  const step = steps.find((candidate) => Math.ceil(max / candidate) <= 5) || 1e10;
  return { step, top: step * Math.ceil(max / step) };
}
function fmtTick(value) {
  if (value === 0) return '$0';
  if (value >= 1e9) {
    const scaled = value / 1e9;
    return `$${Number.isInteger(scaled) ? scaled : scaled.toFixed(2).replace(/0$/, '')}B`;
  }
  return `$${Math.round(value / 1e6)}M`;
}
const fmtShare = (part, total) => (total > 0 ? `${((part / total) * 100).toFixed(1)}%` : '—');

const SERIES = {
  cards: {
    label: 'Card spend',
    topLabel: 'Top program',
    coverage: (asOf) => `Monthly card spend by program, published by Paymentscan (spend excludes top-ups) · Snapshot ${asOf} · November 2026 is the current month, shown to date.`,
  },
  ramps: {
    label: 'Ramp volume',
    topLabel: 'Top provider',
    coverage: (asOf) => `Monthly ramp volume by provider, published by Paymentscan · Snapshot ${asOf} · Paymentscan restated this series on 30 Nov 2026 — October 2026 is $3.17B here; the October ranking above predates the restatement.`,
  },
};

export function renderPaymentsChart(holder, snapshot) {
  if (!snapshot?.cards || !snapshot?.ramps) {
    holder.replaceChildren(el('p', { class: 'chart-coverage' }, 'Monthly trend unavailable — the snapshot could not be loaded.'));
    return;
  }
  const state = { metric: 'cards', selected: snapshot.currentMonth, hover: null };

  const toggles = el('div', { class: 'chart-toggle-group', role: 'tablist', 'aria-label': 'Trend metric' });
  const select = el('select', { class: 'month-select', 'aria-label': 'Month' });
  const chip = el('span', { class: 'payments-delta num' });
  const controls = el('div', { class: 'interactive-chart-controls' }, toggles, select, chip);
  const stage = el('div', { class: 'interactive-chart-stage chart-shadcn' });
  const legend = el('div', { class: 'pay-legend', 'aria-label': 'Series' });
  const live = el('div', { class: 'chart-selection', 'aria-live': 'polite' });
  const coverage = el('p', { class: 'chart-coverage' });
  holder.replaceChildren(controls, stage, legend, live, coverage);

  Object.entries(SERIES).forEach(([key, series]) => {
    toggles.append(el('button', {
      type: 'button',
      class: 'chart-toggle',
      role: 'tab',
      'data-metric': key,
      onclick: () => { state.metric = key; state.hover = null; draw(); },
    }, series.label));
  });
  select.addEventListener('change', () => { state.selected = select.value; draw(); });

  /* The charted window: the snapshot stores the full published range
     (from March 2023); the chart renders from chartFrom. */
  function windowed(metric) {
    const series = snapshot[metric];
    const start = Math.max(0, series.months.indexOf(snapshot.chartFrom));
    const months = series.months.slice(start);
    const at = (list) => list.slice(start);
    return {
      months,
      totals: at(series.totals),
      segments: series.segments.map((segment) => ({ name: segment.name, values: at(segment.values) })),
    };
  }

  function draw() {
    const series = SERIES[state.metric];
    const data = windowed(state.metric);
    const count = data.months.length;
    if (!data.months.includes(state.selected)) state.selected = data.months.at(-1);
    const selectedIndex = data.months.indexOf(state.selected);

    toggles.querySelectorAll('button').forEach((button) => {
      const active = button.dataset.metric === state.metric;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
    });
    select.replaceChildren(...[...data.months].reverse().map((month) =>
      el('option', { value: month }, monthLabel(month))));
    select.value = state.selected;

    const total = data.totals[selectedIndex];
    const prev = selectedIndex > 0 ? data.totals[selectedIndex - 1] : null;
    const momPct = prev ? ((total / prev) - 1) * 100 : null;
    chip.textContent = momPct == null
      ? monthLabel(state.selected)
      : `${momPct >= 0 ? '+' : '−'}${Math.abs(momPct).toFixed(1)}% MoM · ${monthShort(state.selected)}`;
    chip.classList.toggle('up', momPct > 0);
    chip.classList.toggle('down', momPct < 0);
    const [aY, aM, aD] = snapshot.asOf.split('-').map(Number);
    coverage.textContent = series.coverage(`${aD} ${MONTHS[aM - 1]} ${aY}`);

    legend.replaceChildren(...data.segments.map((segment, index) =>
      el('span', { class: 'pay-legend-chip' },
        el('i', { class: 'pay-legend-dot', style: `background:${segmentColor(segment.name, index)}` }),
        segment.name)));

    /* readout for the selected month */
    const ranked = data.segments
      .map((segment) => ({ name: segment.name, value: segment.values[selectedIndex] }))
      .filter((entry) => entry.value > 0)
      .sort((a, b) => b.value - a.value);
    const top = ranked[0];
    const readout = [
      el('strong', {}, monthLabel(state.selected)),
      el('span', { class: 'num' }, `${series.label} ${fmtUsd(total, 2)}`),
    ];
    if (state.selected === snapshot.currentMonth) {
      readout.push(el('span', { class: 'sel-note' }, 'current month · to date at capture'));
    }
    if (momPct != null) {
      readout.push(el('span', { class: `sel-mom num ${momPct >= 0 ? 'up' : 'down'}` },
        `${momPct >= 0 ? '+' : '−'}${Math.abs(momPct).toFixed(1)}% MoM · computed from the series`));
    }
    if (top) {
      readout.push(el('span', { class: 'num' }, `${series.topLabel}: ${top.name} ${fmtUsd(top.value, 1)} · ${fmtShare(top.value, total)}`));
    }
    live.replaceChildren(...readout);

    /* --- bars --- */
    stage.replaceChildren();
    const width = Math.max(stage.clientWidth || 720, 300);
    const height = width < 560 ? 300 : 340;
    const pad = { top: 14, right: 10, bottom: 34, left: width < 560 ? 52 : 64 };
    const plotWidth = width - pad.left - pad.right;
    const plotHeight = height - pad.top - pad.bottom;
    const max = Math.max(...data.totals);
    const { step, top: yMax } = niceScale(max);
    const y = (value) => pad.top + (1 - value / yMax) * plotHeight;
    const band = plotWidth / count;
    const barWidth = Math.min(band * 0.66, 30);
    const barX = (index) => pad.left + index * band + (band - barWidth) / 2;
    const centerX = (index) => pad.left + index * band + band / 2;

    const root = svgNode('svg', {
      viewBox: `0 0 ${width} ${height}`,
      role: 'img',
      tabindex: '0',
      'aria-label': `${series.label} by month, ${monthLabel(data.months[0])} to ${monthLabel(data.months.at(-1))}, stacked by ${state.metric === 'cards' ? 'program' : 'provider'}. Use the month dropdown or the left and right arrow keys to inspect a month.`,
    });

    for (let value = 0; value <= yMax; value += step) {
      const gy = y(value);
      root.append(svgNode('line', { x1: pad.left, y1: gy, x2: width - pad.right, y2: gy, class: 'chart-grid-line' }));
      const label = svgNode('text', { x: pad.left - 8, y: gy + 4, 'text-anchor': 'end', class: 'chart-axis-label' });
      label.textContent = fmtTick(value);
      root.append(label);
    }

    /* stack order: the residual "Other" segment is the base; the named
       segments follow in legend order (largest first) above it. */
    const stackOrder = [
      ...data.segments.filter((segment) => segment.name === 'Other'),
      ...data.segments.filter((segment) => segment.name !== 'Other'),
    ];
    const defs = svgNode('defs');
    root.append(defs);

    data.months.forEach((month, index) => {
      const x = barX(index);
      const yTop = y(data.totals[index]);
      const yBase = y(0);
      const clipId = `pay-bar-clip-${state.metric}-${index}`;
      const clip = svgNode('clipPath', { id: clipId });
      const r = Math.min(3, barWidth / 2);
      clip.append(svgNode('path', {
        d: `M ${x} ${yBase} L ${x} ${yTop + r} Q ${x} ${yTop} ${x + r} ${yTop} L ${x + barWidth - r} ${yTop} Q ${x + barWidth} ${yTop} ${x + barWidth} ${yTop + r} L ${x + barWidth} ${yBase} Z`,
      }));
      defs.append(clip);
      const group = svgNode('g', { 'clip-path': `url(#${clipId})` });
      let cumulative = 0;
      stackOrder.forEach((segment) => {
        const value = segment.values[index];
        if (value <= 0) return;
        const segIndex = data.segments.indexOf(segment);
        group.append(svgNode('rect', {
          x, y: y(cumulative + value), width: barWidth, height: Math.max(y(cumulative) - y(cumulative + value), 0.5),
          fill: segmentColor(segment.name, segIndex),
        }));
        cumulative += value;
      });
      root.append(group);
    });

    const focusIndex = () => (state.hover != null ? state.hover : selectedIndex);
    const outline = svgNode('rect', { class: 'pay-bar-outline', 'pointer-events': 'none' });
    const crosshair = svgNode('line', { y1: pad.top, y2: pad.top + plotHeight, class: 'history-crosshair', visibility: 'hidden' });
    root.append(crosshair, outline);
    const placeFocus = () => {
      const index = focusIndex();
      outline.setAttribute('x', barX(index) - 1.5);
      outline.setAttribute('y', y(data.totals[index]) - 1.5);
      outline.setAttribute('width', barWidth + 3);
      outline.setAttribute('height', y(0) - y(data.totals[index]) + 1.5);
      outline.classList.toggle('is-selected', state.hover == null || state.hover === selectedIndex);
      crosshair.setAttribute('x1', centerX(index));
      crosshair.setAttribute('x2', centerX(index));
      crosshair.setAttribute('visibility', state.hover != null ? 'visible' : 'hidden');
    };

    data.months.forEach((month, index) => {
      if (index % 3 !== 0 && index !== count - 1) return;
      const label = svgNode('text', {
        x: centerX(index), y: pad.top + plotHeight + 20,
        'text-anchor': index === 0 ? 'start' : index === count - 1 ? 'end' : 'middle',
        class: 'chart-axis-label',
      });
      if (index === 0) label.setAttribute('x', pad.left);
      if (index === count - 1) label.setAttribute('x', width - pad.right);
      label.textContent = monthShort(month);
      root.append(label);
    });

    const tip = el('div', { class: 'chart-hover-card', hidden: true });
    const showTip = (index, clientX, clientY) => {
      const monthTotal = data.totals[index];
      const rows = data.segments
        .map((segment, segIndex) => ({ name: segment.name, value: segment.values[index], color: segmentColor(segment.name, segIndex) }))
        .filter((entry) => entry.value > 0)
        .sort((a, b) => b.value - a.value);
      tip.replaceChildren(
        el('strong', {}, monthLabel(data.months[index])),
        ...rows.map((entry) => el('span', { class: 'chart-tip-row' },
          el('i', { class: 'chart-tip-dot', style: `background:${entry.color}` }),
          el('span', { class: 'chart-tip-label' }, `${entry.name} · ${fmtShare(entry.value, monthTotal)}`),
          el('b', { class: 'chart-tip-value' }, fmtUsd(entry.value, 1)),
        )),
        el('span', { class: 'chart-tip-row chart-tip-total' },
          el('span', { class: 'chart-tip-label', style: 'grid-column:2' }, 'Total'),
          el('b', { class: 'chart-tip-value' }, fmtUsd(monthTotal, 2)),
        ),
      );
      tip.hidden = false;
      const box = stage.getBoundingClientRect();
      let left = clientX - box.left + 14;
      let topPos = clientY - box.top + 14;
      if (left + 216 > box.width) left = clientX - box.left - 220;
      if (topPos + 40 + rows.length * 20 > box.height) topPos = box.height - (56 + rows.length * 20);
      tip.style.left = `${Math.max(6, left)}px`;
      tip.style.top = `${Math.max(6, topPos)}px`;
    };

    const overlay = svgNode('rect', {
      x: pad.left, y: pad.top, width: plotWidth, height: plotHeight,
      fill: 'transparent', class: 'history-overlay',
    });
    overlay.addEventListener('pointermove', (event) => {
      const box = root.getBoundingClientRect();
      const pointerX = ((event.clientX - box.left) / box.width) * width;
      const index = Math.min(count - 1, Math.max(0, Math.floor((pointerX - pad.left) / band)));
      state.hover = index;
      placeFocus();
      showTip(index, event.clientX, event.clientY);
    });
    overlay.addEventListener('pointerleave', () => {
      state.hover = null;
      tip.hidden = true;
      placeFocus();
    });
    overlay.addEventListener('click', () => {
      if (state.hover != null) { state.selected = data.months[state.hover]; draw(); }
    });
    root.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      let index = selectedIndex;
      if (event.key === 'Home') index = 0;
      else if (event.key === 'End') index = count - 1;
      else index += event.key === 'ArrowLeft' ? -1 : 1;
      state.selected = data.months[Math.min(Math.max(index, 0), count - 1)];
      state.hover = null;
      draw();
    });
    root.append(overlay);
    stage.append(root, tip);
    placeFocus();
  }

  draw();
  window.addEventListener('themechange', draw);
  window.addEventListener('resize', draw);
}
