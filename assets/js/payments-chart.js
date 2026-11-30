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
   published on 2026-11-29. The whole page (October totals, provider
   ranking and this chart) now follows the restated series.

   Round 8: the legend chips are buttons. Clicking one isolates that
   segment — the chart draws its monthly bars alone, on its own scale,
   and the readout follows it; clicking it again (or the "All" chip)
   returns to the stacked view. X-axis labels are stepped from the
   rendered plot width so they can never collide. */

import { fmtUsd, el } from './utils.js';
import { t, localeTag } from './i18n.js';
import { selectBox } from './select-box.js';

const NS = 'http://www.w3.org/2000/svg';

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

const monthDate = (month) => new Date(`${month}-01T00:00:00Z`);
const monthLabel = (month) => new Intl.DateTimeFormat(localeTag(), {
  month: 'long', year: 'numeric', timeZone: 'UTC',
}).format(monthDate(month));
const monthShort = (month) => new Intl.DateTimeFormat(localeTag(), {
  month: 'short', year: '2-digit', timeZone: 'UTC',
}).format(monthDate(month));
const monthDayLabel = (iso) => new Intl.DateTimeFormat(localeTag(), {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
}).format(new Date(`${iso}T00:00:00Z`));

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

/* X labels: the step is derived from the rendered plot width so adjacent
   labels always sit at least MIN_LABEL_GAP px apart — the fixed
   every-3rd-month step collided at phone widths. The last month is
   always labelled; if it would crowd the previous label, the previous
   one is dropped instead. A final pass asserts the spacing in code and
   skips any label that would violate it. */
const MIN_LABEL_GAP = 52;
function labelIndices(count, plotWidth, band) {
  const maxLabels = Math.max(2, Math.floor(plotWidth / MIN_LABEL_GAP));
  const step = Math.max(1, Math.ceil(count / maxLabels));
  const indices = [];
  for (let i = 0; i < count; i += step) indices.push(i);
  if (indices.at(-1) !== count - 1) {
    if (indices.length > 1 && (count - 1 - indices.at(-1)) * band < MIN_LABEL_GAP) indices.pop();
    indices.push(count - 1);
  }
  return indices.filter((index, position) =>
    position === 0 || (index - indices[position - 1]) * band >= MIN_LABEL_GAP || index === count - 1);
}

const SERIES = {
  cards: {
    labelKey: 'pay.cardSpend',
    topLabelKey: 'pay.topProgram',
    unitKey: 'pay.unitProgram',
    coverageKey: 'pay.cardsCoverage',
  },
  ramps: {
    labelKey: 'pay.rampVolume',
    topLabelKey: 'pay.topProvider',
    unitKey: 'pay.unitProvider',
    coverageKey: 'pay.rampsCoverage',
  },
};
const seriesLabel = (series) => t(series.labelKey);
const seriesCoverage = (series, snapshot) => t(series.coverageKey)
  .replace('{date}', monthDayLabel(snapshot.asOf))
  .replace('{month}', monthLabel(snapshot.currentMonth));

export function renderPaymentsChart(holder, snapshot) {
  if (!snapshot?.cards || !snapshot?.ramps) {
    holder.replaceChildren(el('p', { class: 'chart-coverage' }, t('pay.trendUnavailable')));
    return;
  }
  const state = { metric: 'cards', selected: snapshot.currentMonth, hover: null, isolated: null };

  const toggles = el('div', { class: 'chart-toggle-group', role: 'tablist', 'aria-label': t('pay.trendMetricAria') });
  const select = el('select', { class: 'month-select', 'aria-label': t('chart.monthAria') });
  /* v8 §7.1: the month picker wears the shared dropdown box + Calendar
     glyph, identical to every other date control on the site. */
  const controls = el('div', { class: 'interactive-chart-controls' }, toggles, selectBox(select, 'calendar'));
  const stage = el('div', { class: 'interactive-chart-stage chart-shadcn' });
  const legend = el('div', { class: 'pay-legend', 'aria-label': t('pay.seriesIsolateAria') });
  const live = el('div', { class: 'chart-selection', 'aria-live': 'polite' });
  const coverage = el('p', { class: 'chart-coverage' });
  holder.replaceChildren(controls, stage, legend, live, coverage);

  Object.entries(SERIES).forEach(([key, series]) => {
    toggles.append(el('button', {
      type: 'button',
      class: 'chart-toggle',
      role: 'tab',
      'data-metric': key,
      onclick: () => {
        state.metric = key;
        state.hover = null;
        /* Isolation is per-metric: a segment isolated in one view does
           not carry into the other unless it exists there too. */
        const names = snapshot[key].segments.map((segment) => segment.name);
        if (state.isolated && !names.includes(state.isolated)) state.isolated = null;
        draw();
      },
    }, seriesLabel(series)));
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
    /* Chrome built once still follows the locale (draw also runs on
       localechange). */
    toggles.setAttribute('aria-label', t('pay.trendMetricAria'));
    toggles.querySelectorAll('button').forEach((button) => {
      button.textContent = seriesLabel(SERIES[button.dataset.metric]);
    });
    select.setAttribute('aria-label', t('chart.monthAria'));
    legend.setAttribute('aria-label', t('pay.seriesIsolateAria'));
    const data = windowed(state.metric);
    const count = data.months.length;
    if (!data.months.includes(state.selected)) state.selected = data.months.at(-1);
    const selectedIndex = data.months.indexOf(state.selected);
    const isolatedSegment = state.isolated
      ? data.segments.find((segment) => segment.name === state.isolated) || null
      : null;
    if (state.isolated && !isolatedSegment) state.isolated = null;
    const isolatedIndex = isolatedSegment ? data.segments.indexOf(isolatedSegment) : -1;
    /* The values the bars and the y-scale are built from: month totals
       stacked, or the isolated segment's own values. */
    const barValues = isolatedSegment ? isolatedSegment.values : data.totals;
    const valueAt = (index) => barValues[index];

    toggles.querySelectorAll('button').forEach((button) => {
      const active = button.dataset.metric === state.metric;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
    });
    select.replaceChildren(...[...data.months].reverse().map((month) =>
      el('option', { value: month }, monthLabel(month))));
    select.value = state.selected;

    /* --- legend: "All" plus one toggle chip per segment --- */
    const allChip = el('button', {
      type: 'button',
      class: `pay-legend-chip pay-legend-all${!isolatedSegment ? ' is-active' : ''}`,
      'aria-pressed': String(!isolatedSegment),
      onclick: () => { state.isolated = null; state.hover = null; draw(); },
    }, t('common.all'));
    legend.replaceChildren(allChip, ...data.segments.map((segment, index) => {
      const active = isolatedSegment?.name === segment.name;
      const chip = el('button', {
        type: 'button',
        class: `pay-legend-chip${active ? ' is-active' : ''}`,
        'aria-pressed': String(active),
        'aria-label': active ? t('chart.showAllAgain') : t('chart.showOnly').replace('{name}', segment.name),
        onclick: () => {
          state.isolated = active ? null : segment.name;
          state.hover = null;
          draw();
        },
      },
      el('i', { class: 'pay-legend-dot', style: `background:${segmentColor(segment.name, index)}` }),
      segment.name);
      if (active) chip.style.setProperty('--seg-active', segmentColor(segment.name, index));
      return chip;
    }));

    /* --- readout for the selected month --- */
    const total = data.totals[selectedIndex];
    const prevTotal = selectedIndex > 0 ? data.totals[selectedIndex - 1] : null;
    const readout = [el('strong', {}, monthLabel(state.selected))];
    if (isolatedSegment) {
      const value = isolatedSegment.values[selectedIndex];
      const prev = selectedIndex > 0 ? isolatedSegment.values[selectedIndex - 1] : null;
      const momPct = prev ? ((value / prev) - 1) * 100 : null;
      readout.push(el('span', { class: 'num' }, `${isolatedSegment.name} ${fmtUsd(value, 2)}`));
      readout.push(el('span', { class: 'num' }, t('pay.ofSeries')
        .replace('{share}', fmtShare(value, total))
        .replace('{series}', seriesLabel(series).toLowerCase())));
      if (state.selected === snapshot.currentMonth) {
        readout.push(el('span', { class: 'sel-note' }, t('pay.currentMonthToDate')));
      }
      if (momPct != null && Number.isFinite(momPct)) {
        readout.push(el('span', { class: `sel-mom num ${momPct >= 0 ? 'up' : 'down'}` },
          `${momPct >= 0 ? '+' : '−'}${Math.abs(momPct).toFixed(1)}% MoM · ${t('chart.computedFromSeries')}`));
      }
    } else {
      const momPct = prevTotal ? ((total / prevTotal) - 1) * 100 : null;
      readout.push(el('span', { class: 'num' }, `${seriesLabel(series)} ${fmtUsd(total, 2)}`));
      if (state.selected === snapshot.currentMonth) {
        readout.push(el('span', { class: 'sel-note' }, t('pay.currentMonthToDate')));
      }
      if (momPct != null) {
        readout.push(el('span', { class: `sel-mom num ${momPct >= 0 ? 'up' : 'down'}` },
          `${momPct >= 0 ? '+' : '−'}${Math.abs(momPct).toFixed(1)}% MoM · ${t('chart.computedFromSeries')}`));
      }
      const ranked = data.segments
        .map((segment) => ({ name: segment.name, value: segment.values[selectedIndex] }))
        .filter((entry) => entry.value > 0)
        .sort((a, b) => b.value - a.value);
      const top = ranked[0];
      if (top) {
        readout.push(el('span', { class: 'num' }, `${t(series.topLabelKey)}: ${top.name} ${fmtUsd(top.value, 1)} · ${fmtShare(top.value, total)}`));
      }
    }
    live.replaceChildren(...readout);

    coverage.textContent = seriesCoverage(series, snapshot);

    /* --- bars --- */
    stage.replaceChildren();
    const width = Math.max(stage.clientWidth || 720, 300);
    const height = width < 560 ? 300 : 340;
    const pad = { top: 16, right: 12, bottom: 34, left: width < 560 ? 52 : 64 };
    const plotWidth = width - pad.left - pad.right;
    const plotHeight = height - pad.top - pad.bottom;
    const max = Math.max(...barValues);
    /* v8 §5: the y domain keeps ≥18% headroom above the tallest bar. */
    const { step, top: yMax } = niceScale(max * 1.2);
    const y = (value) => pad.top + (1 - value / yMax) * plotHeight;
    const band = plotWidth / count;
    const barWidth = Math.min(band * 0.66, 30);
    const barX = (index) => pad.left + index * band + (band - barWidth) / 2;
    const centerX = (index) => pad.left + index * band + band / 2;

    const root = svgNode('svg', {
      viewBox: `0 0 ${width} ${height}`,
      role: 'img',
      tabindex: '0',
      'aria-label': isolatedSegment
        ? t('pay.chartAriaIsolated')
          .replace('{name}', isolatedSegment.name)
          .replace('{series}', seriesLabel(series).toLowerCase())
          .replace('{from}', monthLabel(data.months[0]))
          .replace('{to}', monthLabel(data.months.at(-1)))
        : t('pay.chartAriaStacked')
          .replace('{series}', seriesLabel(series))
          .replace('{from}', monthLabel(data.months[0]))
          .replace('{to}', monthLabel(data.months.at(-1)))
          .replace('{unit}', t(series.unitKey)),
    });

    for (let value = 0; value <= yMax; value += step) {
      const gy = y(value);
      root.append(svgNode('line', { x1: pad.left, y1: gy, x2: width - pad.right, y2: gy, class: 'chart-grid-line' }));
      const label = svgNode('text', { x: pad.left - 8, y: gy + 4, 'text-anchor': 'end', class: 'chart-axis-label' });
      label.textContent = fmtTick(value);
      root.append(label);
    }

    const defs = svgNode('defs');
    root.append(defs);
    const barClipPath = (index, topValue) => {
      const x = barX(index);
      const yTop = y(topValue);
      const yBase = y(0);
      const clipId = `pay-bar-clip-${state.metric}-${state.isolated ? 'iso' : 'all'}-${index}`;
      const clip = svgNode('clipPath', { id: clipId });
      const r = Math.min(3, barWidth / 2);
      clip.append(svgNode('path', {
        d: `M ${x} ${yBase} L ${x} ${yTop + r} Q ${x} ${yTop} ${x + r} ${yTop} L ${x + barWidth - r} ${yTop} Q ${x + barWidth} ${yTop} ${x + barWidth} ${yTop + r} L ${x + barWidth} ${yBase} Z`,
      }));
      defs.append(clip);
      return clipId;
    };

    if (isolatedSegment) {
      data.months.forEach((month, index) => {
        const value = isolatedSegment.values[index];
        if (value <= 0) return;
        const group = svgNode('g', { 'clip-path': `url(#${barClipPath(index, value)})` });
        group.append(svgNode('rect', {
          x: barX(index), y: y(value), width: barWidth, height: Math.max(y(0) - y(value), 0.5),
          fill: segmentColor(isolatedSegment.name, isolatedIndex),
        }));
        root.append(group);
      });
    } else {
      /* stack order: the residual "Other" segment is the base; the named
         segments follow in legend order (largest first) above it. */
      const stackOrder = [
        ...data.segments.filter((segment) => segment.name === 'Other'),
        ...data.segments.filter((segment) => segment.name !== 'Other'),
      ];
      data.months.forEach((month, index) => {
        const group = svgNode('g', { 'clip-path': `url(#${barClipPath(index, data.totals[index])})` });
        let cumulative = 0;
        stackOrder.forEach((segment) => {
          const value = segment.values[index];
          if (value <= 0) return;
          const segIndex = data.segments.indexOf(segment);
          group.append(svgNode('rect', {
            x: barX(index), y: y(cumulative + value), width: barWidth, height: Math.max(y(cumulative) - y(cumulative + value), 0.5),
            fill: segmentColor(segment.name, segIndex),
          }));
          cumulative += value;
        });
        root.append(group);
      });
    }

    /* Focus: a soft marker under the focused bar plus, for the selected
       month, a light accent outline — no heavy border. */
    const focusIndex = () => (state.hover != null ? state.hover : selectedIndex);
    const marker = svgNode('rect', { class: 'pay-bar-marker', 'pointer-events': 'none' });
    const outline = svgNode('rect', { class: 'pay-bar-outline', 'pointer-events': 'none' });
    const crosshair = svgNode('line', { y1: pad.top, y2: pad.top + plotHeight, class: 'history-crosshair', visibility: 'hidden' });
    root.append(crosshair, marker, outline);
    const placeFocus = () => {
      const index = focusIndex();
      marker.setAttribute('x', barX(index) - 3);
      marker.setAttribute('y', pad.top + plotHeight + 4);
      marker.setAttribute('width', barWidth + 6);
      marker.setAttribute('height', 3);
      marker.classList.toggle('is-selected', index === selectedIndex);
      const showOutline = index === selectedIndex && valueAt(index) > 0;
      outline.setAttribute('visibility', showOutline ? 'visible' : 'hidden');
      if (showOutline) {
        outline.setAttribute('x', barX(index) - 1);
        outline.setAttribute('y', y(valueAt(index)) - 1);
        outline.setAttribute('width', barWidth + 2);
        outline.setAttribute('height', y(0) - y(valueAt(index)) + 1);
      }
      crosshair.setAttribute('x1', centerX(index));
      crosshair.setAttribute('x2', centerX(index));
      crosshair.setAttribute('visibility', state.hover != null ? 'visible' : 'hidden');
    };

    labelIndices(count, plotWidth, band).forEach((index) => {
      const isFirst = index === 0;
      const isLast = index === count - 1;
      const label = svgNode('text', {
        x: isFirst ? pad.left : isLast ? width - pad.right : centerX(index),
        y: pad.top + plotHeight + 22,
        'text-anchor': isFirst ? 'start' : isLast ? 'end' : 'middle',
        class: 'chart-axis-label',
      });
      label.textContent = monthShort(data.months[index]);
      root.append(label);
    });

    const tip = el('div', { class: 'chart-hover-card', hidden: true });
    const showTip = (index, clientX, clientY) => {
      const monthTotal = data.totals[index];
      let rows;
      let body;
      if (isolatedSegment) {
        const value = isolatedSegment.values[index];
        body = [
          el('strong', {}, monthLabel(data.months[index])),
          el('span', { class: 'chart-tip-row' },
            el('i', { class: 'chart-tip-dot', style: `background:${segmentColor(isolatedSegment.name, isolatedIndex)}` }),
            el('span', { class: 'chart-tip-label' }, `${isolatedSegment.name} · ${fmtShare(value, monthTotal)}`),
            el('b', { class: 'chart-tip-value' }, fmtUsd(value, 1)),
          ),
          el('span', { class: 'chart-tip-row chart-tip-total' },
            el('span', { class: 'chart-tip-label', style: 'grid-column:2' }, t('common.total')),
            el('b', { class: 'chart-tip-value' }, fmtUsd(monthTotal, 2)),
          ),
        ];
        rows = 1;
      } else {
        const entries = data.segments
          .map((segment, segIndex) => ({ name: segment.name, value: segment.values[index], color: segmentColor(segment.name, segIndex) }))
          .filter((entry) => entry.value > 0)
          .sort((a, b) => b.value - a.value);
        body = [
          el('strong', {}, monthLabel(data.months[index])),
          ...entries.map((entry) => el('span', { class: 'chart-tip-row' },
            el('i', { class: 'chart-tip-dot', style: `background:${entry.color}` }),
            el('span', { class: 'chart-tip-label' }, `${entry.name} · ${fmtShare(entry.value, monthTotal)}`),
            el('b', { class: 'chart-tip-value' }, fmtUsd(entry.value, 1)),
          )),
          el('span', { class: 'chart-tip-row chart-tip-total' },
            el('span', { class: 'chart-tip-label', style: 'grid-column:2' }, t('common.total')),
            el('b', { class: 'chart-tip-value' }, fmtUsd(monthTotal, 2)),
          ),
        ];
        rows = entries.length;
      }
      tip.replaceChildren(...body);
      tip.hidden = false;
      /* Clamp inside the stage on both axes: the card never paints
         outside the panel. */
      const box = stage.getBoundingClientRect();
      const tipWidth = Math.min(232, box.width - 12);
      const tipHeight = 56 + rows * 20;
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
    /* The month index comes from the event's own coordinates — never
       from hover state — so a plain tap (which may fire no pointermove
       at all on touch) still selects its month. */
    const indexFromPointer = (event) => {
      const box = root.getBoundingClientRect();
      const pointerX = ((event.clientX - box.left) / box.width) * width;
      return Math.min(count - 1, Math.max(0, Math.floor((pointerX - pad.left) / band)));
    };
    overlay.addEventListener('pointermove', (event) => {
      const index = indexFromPointer(event);
      state.hover = index;
      placeFocus();
      showTip(index, event.clientX, event.clientY);
    });
    overlay.addEventListener('pointerleave', () => {
      state.hover = null;
      tip.hidden = true;
      placeFocus();
    });
    overlay.addEventListener('click', (event) => {
      state.selected = data.months[indexFromPointer(event)];
      draw();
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
  window.addEventListener('localechange', draw);
  window.addEventListener('resize', draw);
}
