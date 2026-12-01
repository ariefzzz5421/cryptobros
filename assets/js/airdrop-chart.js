/* airdrop-chart.js — yearly stacked-bar chart for the airdrop index,
   modelled on the payments trend chart (payments-chart.js): the same
   shadcn chart language, the same legend-chip isolation, year dropdown,
   bar-click and arrow-key selection, and the same readout discipline.

   The series is DERIVED at runtime from the Top-30 board in
   airdrop-leaderboard.js — the board stays the single source of truth,
   so the chart can never drift from it. Each bar is one distribution
   year; each segment is one token's peak value (distributed allocation
   × token ATH, the board's own metric) inside that year. The seven
   tokens with the largest all-time peak value get their own colour;
   every other token folds into "Other" (year total − named segments,
   the only computed figure). */

import { fmtUsd, el } from './utils.js';
import { setSpeedValue } from './speed-counter.js';
import { t } from './i18n.js';
import { selectBox } from './select-box.js';
import {
  ALL_TIME_AIRDROP_TOP_30, airdropLogoUrl,
} from './airdrop-leaderboard.js';

const NS = 'http://www.w3.org/2000/svg';

/* One flat colour per top token, stable across years. */
const SEGMENT_COLORS = {
  HYPE: 'var(--seg-hype)',
  UNI: 'var(--seg-uni)',
  APE: 'var(--seg-ape)',
  STRK: 'var(--seg-strk)',
  PENGU: 'var(--seg-pengu)',
  DYDX: 'var(--seg-dydx)',
  JUP: 'var(--seg-jup)',
  Other: 'var(--seg-other)',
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

/* Axis ticks from a nice-number scale anchored at zero, with a formatter
   that gives every step a distinct label (same rules as the payments
   chart, extended for tens of billions). */
function niceScale(max) {
  const steps = [1e8, 2.5e8, 5e8, 1e9, 2.5e9, 5e9, 1e10, 2e10, 5e10];
  const step = steps.find((candidate) => Math.ceil(max / candidate) <= 5) || 5e10;
  return { step, top: step * Math.ceil(max / step) };
}
function fmtTick(value) {
  if (value === 0) return '$0';
  if (value >= 1e9) {
    const scaled = value / 1e9;
    return `$${Number.isInteger(scaled) ? scaled : scaled.toFixed(1).replace(/\.0$/, '')}B`;
  }
  return `$${Math.round(value / 1e6)}M`;
}
const fmtShare = (part, total) => (total > 0 ? `${((part / total) * 100).toFixed(1)}%` : '—');

/* X labels keep the payments chart's spacing guard: the step is derived
   from the rendered plot width so adjacent labels always sit at least
   MIN_LABEL_GAP px apart, and the last year is always labelled. This
   chart is the exception the owner asked for: with only a handful of
   bars the labels are 4-digit years (~29px wide), so every year is
   labelled as long as the bar pitch stays above LABEL_ALL_MIN_PITCH —
   below that the standard guard takes over again. */
const MIN_LABEL_GAP = 52;
const LABEL_ALL_MAX_COUNT = 8;
const LABEL_ALL_MIN_PITCH = 34;
function labelIndices(count, plotWidth, band) {
  if (count <= LABEL_ALL_MAX_COUNT && band >= LABEL_ALL_MIN_PITCH) {
    return Array.from({ length: count }, (_, index) => index);
  }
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

/* Board → chart series. Entries without a finite year or peak value are
   excluded (none exist today; the guard keeps the derivation honest if
   the board ever gains one). */
function buildSeries() {
  const rows = ALL_TIME_AIRDROP_TOP_30.filter((row) =>
    Number.isFinite(row.valueUsd) && Number.isFinite(row.year));
  const yearSet = rows.map((row) => row.year);
  const first = Math.min(...yearSet);
  const last = Math.max(...yearSet);
  const years = [];
  for (let year = first; year <= last; year += 1) years.push(year);
  const yearIndex = new Map(years.map((year, index) => [year, index]));

  const totals = years.map(() => 0);
  const topEntries = years.map(() => null);
  const bySymbol = new Map();
  rows.forEach((row) => {
    const index = yearIndex.get(row.year);
    totals[index] += row.valueUsd;
    /* The largest single board entry of the year — the readout's top
       contributor. Tracked per row, not per segment: a year whose
       events all sit in "Other" still has a real biggest token. */
    if (!topEntries[index] || row.valueUsd > topEntries[index].valueUsd) {
      topEntries[index] = {
        project: row.project, symbol: row.symbol, valueUsd: row.valueUsd,
      };
    }
    if (!bySymbol.has(row.symbol)) {
      bySymbol.set(row.symbol, { project: row.project, total: 0, values: years.map(() => 0) });
    }
    const entry = bySymbol.get(row.symbol);
    entry.total += row.valueUsd;
    entry.values[index] += row.valueUsd;
  });

  const ranked = [...bySymbol.entries()].sort((a, b) => b[1].total - a[1].total);
  const named = ranked.slice(0, 7).map(([symbol, entry]) => ({
    name: symbol, project: entry.project, values: entry.values,
  }));
  const otherValues = years.map((year, index) =>
    totals[index] - named.reduce((sum, segment) => sum + segment.values[index], 0));
  return {
    years,
    totals,
    topEntries,
    segments: [...named, { name: 'Other', project: 'All other tokens', values: otherValues }],
  };
}

/* Segment names are state keys (and tickers); only the residual
   bucket's name is UI text, translated at display points. */
const segLabel = (segment) => (segment.name === 'Other' ? t('airdrop.other') : segment.name);

export function renderAirdropChart(holder) {
  const data = buildSeries();
  const state = { selected: data.years.at(-1), hover: null, isolated: null };

  const select = el('select', { class: 'month-select', 'aria-label': t('label.year') });
  const note = el('span', { class: 'chart-controls-note' }, t('airdrop.peakByYearNote'));
  /* v8 §7.1: the year picker wears the shared dropdown box + Calendar
     glyph, identical to every other date control on the site. */
  const controls = el('div', { class: 'interactive-chart-controls' }, note, selectBox(select, 'calendar'));
  const stage = el('div', { class: 'interactive-chart-stage chart-shadcn' });
  const legend = el('div', { class: 'pay-legend', 'aria-label': t('airdrop.tokensIsolateAria') });
  const live = el('div', { class: 'chart-selection', 'aria-live': 'polite' });
  /* v12 §6.3: the readout's Peak value total is a speed counter. The
     value element is created once and re-inserted into every rebuilt
     readout, so its reels roll from the previous figure instead of
     restarting on each selection. */
  const peakValueEl = el('span', {});
  holder.replaceChildren(controls, stage, legend, live);
  select.addEventListener('change', () => {
    state.selected = select.value === 'all' ? 'all' : Number(select.value);
    draw();
  });

  function draw() {
    /* Chrome that is built once still follows the locale: refresh its
       text on every draw (draw also runs on localechange). */
    select.setAttribute('aria-label', t('label.year'));
    note.textContent = t('airdrop.peakByYearNote');
    legend.setAttribute('aria-label', t('airdrop.tokensIsolateAria'));
    const count = data.years.length;
    /* The picker also offers "All time": no single year is active then
       and the readout aggregates the whole board (see below). */
    const allTime = state.selected === 'all';
    if (!allTime && !data.years.includes(state.selected)) state.selected = data.years.at(-1);
    const selectedIndex = allTime ? -1 : data.years.indexOf(state.selected);
    const isolatedSegment = state.isolated
      ? data.segments.find((segment) => segment.name === state.isolated) || null
      : null;
    if (state.isolated && !isolatedSegment) state.isolated = null;
    const isolatedIndex = isolatedSegment ? data.segments.indexOf(isolatedSegment) : -1;
    const barValues = isolatedSegment ? isolatedSegment.values : data.totals;
    const valueAt = (index) => barValues[index];

    select.replaceChildren(
      el('option', { value: 'all' }, t('projects.rangeAllTime')),
      ...[...data.years].reverse().map((year) =>
        el('option', { value: String(year) }, String(year))),
    );
    select.value = String(state.selected);

    /* --- legend: "All" plus one toggle chip per segment --- */
    const allChip = el('button', {
      type: 'button',
      class: `pay-legend-chip pay-legend-all${!isolatedSegment ? ' is-active' : ''}`,
      'aria-pressed': String(!isolatedSegment),
      onclick: () => { state.isolated = null; state.hover = null; draw(); },
    }, t('common.all'));
    legend.replaceChildren(allChip, ...data.segments.map((segment, index) => {
      const active = isolatedSegment?.name === segment.name;
      const dot = () => el('i', {
        class: 'pay-legend-dot', style: `background:${segmentColor(segment.name, index)}`,
      });
      /* Named tokens carry their official icon (the board's own logo
         machinery); "Other" keeps the colour dot. A failed icon falls
         back to the dot — never a broken image. */
      let mark = dot();
      if (segment.name !== 'Other') {
        const src = airdropLogoUrl({ symbol: segment.name, project: segment.project });
        if (src) {
          const icon = el('img', {
            class: 'pay-legend-icon', src, alt: '', width: '16', height: '16',
            loading: 'lazy', decoding: 'async',
          });
          icon.addEventListener('error', () => icon.replaceWith(dot()));
          mark = icon;
        }
      }
      const chip = el('button', {
        type: 'button',
        class: `pay-legend-chip${active ? ' is-active' : ''}`,
        'aria-pressed': String(active),
        'aria-label': active ? t('chart.showAllAgain') : t('chart.showOnly').replace('{name}', segLabel(segment)),
        onclick: () => {
          state.isolated = active ? null : segment.name;
          if (state.isolated) {
            /* Land on the token's peak year: isolating HYPE while 2025
               was selected used to strand the readout on a year where
               the token has no segment at all. */
            const peakIndex = segment.values.indexOf(Math.max(...segment.values));
            if (peakIndex >= 0) state.selected = data.years[peakIndex];
          }
          state.hover = null;
          draw();
        },
      }, mark, segLabel(segment));
      if (active) chip.style.setProperty('--seg-active', segmentColor(segment.name, index));
      return chip;
    }));

    /* --- readout: the all-time aggregate, or the selected year --- */
    const grandTotal = data.totals.reduce((sum, value) => sum + value, 0);
    const total = allTime ? grandTotal : data.totals[selectedIndex];
    const prevTotal = selectedIndex > 0 ? data.totals[selectedIndex - 1] : null;
    const yoy = (value, prev) => (prev ? ((value / prev) - 1) * 100 : null);
    const yoySpan = (pct, prevYear) => el('span', { class: `sel-mom num ${pct >= 0 ? 'up' : 'down'}` },
      `${pct >= 0 ? '+' : '−'}${Math.abs(pct).toFixed(1)}% vs ${prevYear}`);
    const readout = [el('strong', {}, allTime ? t('projects.rangeAllTime') : String(state.selected))];
    if (allTime) {
      /* Aggregate headline — it stays the aggregate even while a token
         is isolated (the isolation is visual, on the bars). No
         vs-previous-year line: there is no previous period. The top
         token is the largest single board entry overall, which is the
         largest of the per-year top entries. */
      setSpeedValue(peakValueEl, fmtUsd(grandTotal, 2));
      readout.push(el('span', { class: 'num' }, `${t('airdrop.peakValue')} `, peakValueEl));
      const top = data.topEntries.reduce((best, entry) =>
        (entry && (!best || entry.valueUsd > best.valueUsd) ? entry : best), null);
      if (top) {
        readout.push(el('span', { class: 'num' },
          `${t('airdrop.topToken')}: ${top.project} (${top.symbol}) ${fmtUsd(top.valueUsd, 1)} · ${fmtShare(top.valueUsd, grandTotal)}`));
      }
    } else if (isolatedSegment) {
      const value = isolatedSegment.values[selectedIndex];
      if (value > 0) {
        const prev = selectedIndex > 0 ? isolatedSegment.values[selectedIndex - 1] : null;
        readout.push(el('span', { class: 'num' }, `${segLabel(isolatedSegment)} ${fmtUsd(value, 2)}`));
        readout.push(el('span', { class: 'num' }, t('airdrop.ofYear').replace('{share}', fmtShare(value, total))));
        const pct = yoy(value, prev);
        if (pct != null && Number.isFinite(pct)) readout.push(yoySpan(pct, data.years[selectedIndex - 1]));
      } else {
        /* The token has no segment in the selected year: say so with
           the unavailable marker instead of $0.000000 / 0.0% / −100%
           arithmetic on an empty year. */
        readout.push(el('span', { class: 'num' }, `${segLabel(isolatedSegment)} · ${t('common.unavailable')}`));
      }
    } else {
      setSpeedValue(peakValueEl, fmtUsd(total, 2));
      readout.push(el('span', { class: 'num' }, `${t('airdrop.peakValue')} `, peakValueEl));
      const pct = yoy(total, prevTotal);
      if (pct != null && Number.isFinite(pct)) readout.push(yoySpan(pct, data.years[selectedIndex - 1]));
      /* Top contributor = the year's largest single board entry, never
         the "Other" bucket: a year can have every event inside Other
         and still have one real biggest token. */
      const top = data.topEntries[selectedIndex];
      if (top) {
        readout.push(el('span', { class: 'num' },
          `${t('airdrop.topToken')}: ${top.project} (${top.symbol}) ${fmtUsd(top.valueUsd, 1)} · ${fmtShare(top.valueUsd, total)}`));
      }
    }
    live.replaceChildren(...readout);

    /* --- bars --- */
    stage.replaceChildren();
    const width = Math.max(stage.clientWidth || 720, 300);
    const height = width < 560 ? 300 : 340;
    const pad = { top: 16, right: 12, bottom: 34, left: width < 560 ? 52 : 64 };
    const plotWidth = width - pad.left - pad.right;
    const plotHeight = height - pad.top - pad.bottom;
    const max = Math.max(...barValues);
    /* v8 §5: the y domain keeps ≥18% headroom above the tallest bar —
       the selected bar's value label rides above it and needs the room. */
    const { step, top: yMax } = niceScale(max * 1.2);
    const y = (value) => pad.top + (1 - value / yMax) * plotHeight;
    const band = plotWidth / count;
    const barWidth = Math.min(band * 0.62, 72);
    const barX = (index) => pad.left + index * band + (band - barWidth) / 2;
    const centerX = (index) => pad.left + index * band + band / 2;

    const root = svgNode('svg', {
      viewBox: `0 0 ${width} ${height}`,
      role: 'img',
      tabindex: '0',
      'aria-label': isolatedSegment
        ? `${t('airdrop.chartAriaIsolated').replace('{name}', segLabel(isolatedSegment))} ${data.years[0]}–${data.years.at(-1)}.`
        : `${t('airdrop.chartAria')} ${data.years[0]}–${data.years.at(-1)}.`,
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
      const clipId = `airdrop-bar-clip-${state.isolated ? 'iso' : 'all'}-${index}`;
      const clip = svgNode('clipPath', { id: clipId });
      const r = Math.min(3, barWidth / 2);
      clip.append(svgNode('path', {
        d: `M ${x} ${yBase} L ${x} ${yTop + r} Q ${x} ${yTop} ${x + r} ${yTop} L ${x + barWidth - r} ${yTop} Q ${x + barWidth} ${yTop} ${x + barWidth} ${yTop + r} L ${x + barWidth} ${yBase} Z`,
      }));
      defs.append(clip);
      return clipId;
    };

    if (isolatedSegment) {
      data.years.forEach((year, index) => {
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
         tokens follow in legend order (largest first) above it. */
      const stackOrder = [
        ...data.segments.filter((segment) => segment.name === 'Other'),
        ...data.segments.filter((segment) => segment.name !== 'Other'),
      ];
      data.years.forEach((year, index) => {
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
       year, a light accent outline — no heavy border. */
    const focusIndex = () => (state.hover != null ? state.hover
      : selectedIndex >= 0 ? selectedIndex : count - 1);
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
      label.textContent = String(data.years[index]);
      root.append(label);
    });

    const tip = el('div', { class: 'chart-hover-card', hidden: true });
    const showTip = (index, clientX, clientY) => {
      const yearTotal = data.totals[index];
      let rows;
      let body;
      if (isolatedSegment) {
        const value = isolatedSegment.values[index];
        body = [
          el('strong', {}, String(data.years[index])),
          el('span', { class: 'chart-tip-row' },
            el('i', { class: 'chart-tip-dot', style: `background:${segmentColor(isolatedSegment.name, isolatedIndex)}` }),
            el('span', { class: 'chart-tip-label' }, `${segLabel(isolatedSegment)} · ${fmtShare(value, yearTotal)}`),
            el('b', { class: 'chart-tip-value' }, fmtUsd(value, 1)),
          ),
          el('span', { class: 'chart-tip-row chart-tip-total' },
            el('span', { class: 'chart-tip-label', style: 'grid-column:2' }, t('common.total')),
            el('b', { class: 'chart-tip-value' }, fmtUsd(yearTotal, 2)),
          ),
        ];
        rows = 1;
      } else {
        const entries = data.segments
          .map((segment, segIndex) => ({ name: segLabel(segment), value: segment.values[index], color: segmentColor(segment.name, segIndex) }))
          .filter((entry) => entry.value > 0)
          .sort((a, b) => b.value - a.value);
        body = [
          el('strong', {}, String(data.years[index])),
          ...entries.map((entry) => el('span', { class: 'chart-tip-row' },
            el('i', { class: 'chart-tip-dot', style: `background:${entry.color}` }),
            el('span', { class: 'chart-tip-label' }, `${entry.name} · ${fmtShare(entry.value, yearTotal)}`),
            el('b', { class: 'chart-tip-value' }, fmtUsd(entry.value, 1)),
          )),
          el('span', { class: 'chart-tip-row chart-tip-total' },
            el('span', { class: 'chart-tip-label', style: 'grid-column:2' }, t('common.total')),
            el('b', { class: 'chart-tip-value' }, fmtUsd(yearTotal, 2)),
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

    /* Every bar carries its value by default, so "how much?" never
       needs a second tap. In All mode each bar shows its year total;
       an isolated token instead shows its own icon + value above every
       bar where it has a segment — and nothing on the bars where it
       has none. Labels are centred on their bar and clamped into the
       plot on both sides, like the tooltip. */
    const CHAR_W = 8.8; /* ≈ px per character of .chart-bar-value (13px/700) */
    const isolatedLogoSrc = isolatedSegment && isolatedSegment.name !== 'Other'
      ? airdropLogoUrl({ symbol: isolatedSegment.name, project: isolatedSegment.project })
      : null;
    /* Labels are collected first, then staggered: on narrow plots the
       centred labels of neighbouring bars are wider than the bar pitch
       and collide on one line, so each label takes the lowest 16px
       step whose previous label it clears horizontally (round #38).
       On wide plots nothing collides and every label stays on step 0,
       exactly as before. */
    const LABEL_STEP = 16;
    const LABEL_GAP = 6;
    const pendingLabels = [];
    const collectLabel = (index, value, halfWidth) => {
      const center = Math.min(
        Math.max(centerX(index), pad.left + halfWidth),
        width - pad.right - halfWidth,
      );
      pendingLabels.push({ index, value, center, halfWidth });
    };
    if (isolatedSegment) {
      const markWidth = isolatedLogoSrc ? 18 : 10;
      data.years.forEach((year, index) => {
        const value = isolatedSegment.values[index];
        if (value > 0) {
          collectLabel(index, value, (markWidth + 4 + fmtUsd(value, 2).length * CHAR_W) / 2);
        }
      });
    } else {
      data.years.forEach((year, index) => {
        const value = data.totals[index];
        if (value > 0) collectLabel(index, value, (fmtUsd(value, 2).length * CHAR_W) / 2);
      });
    }
    const levelRight = [];
    const labelLevel = new Map();
    for (const label of pendingLabels) {
      const left = label.center - label.halfWidth;
      const right = label.center + label.halfWidth;
      let level = 0;
      while (levelRight[level] != null && left < levelRight[level] + LABEL_GAP) level += 1;
      levelRight[level] = right;
      labelLevel.set(label.index, level);
    }
    const labelBaseline = (index, value) => Math.max(
      y(value) - 8 - (labelLevel.get(index) || 0) * LABEL_STEP,
      14,
    );
    const totalLabel = (index, value) => {
      const label = pendingLabels.find((entry) => entry.index === index);
      const node = svgNode('text', {
        x: label.center, y: labelBaseline(index, value),
        class: 'chart-bar-value', 'pointer-events': 'none',
      });
      node.textContent = fmtUsd(value, 2);
      root.append(node);
    };
    const tokenLabel = (index, value) => {
      const labelText = fmtUsd(value, 2);
      const iconSize = 18;
      const gap = 4;
      const markWidth = isolatedLogoSrc ? iconSize : 10;
      const groupWidth = markWidth + gap + labelText.length * CHAR_W;
      const label = pendingLabels.find((entry) => entry.index === index);
      const startX = label.center - groupWidth / 2;
      const baseline = labelBaseline(index, value);
      const colourDot = (cx) => svgNode('circle', {
        cx, cy: baseline - 4, r: 5,
        fill: segmentColor(isolatedSegment.name, isolatedIndex), 'pointer-events': 'none',
      });
      if (isolatedLogoSrc) {
        const icon = svgNode('image', {
          href: isolatedLogoSrc, x: startX, y: baseline - 13,
          width: iconSize, height: iconSize, 'pointer-events': 'none',
        });
        /* A failed icon falls back to the segment colour dot — the
           same fallback discipline as the legend chips. */
        icon.addEventListener('error', () => icon.replaceWith(colourDot(startX + iconSize / 2)));
        root.append(icon);
      } else {
        root.append(colourDot(startX + 5));
      }
      const node = svgNode('text', {
        x: startX + markWidth + gap, y: baseline,
        class: 'chart-bar-value chart-bar-token-value', 'pointer-events': 'none',
      });
      node.textContent = labelText;
      root.append(node);
    };
    for (const label of pendingLabels) {
      if (isolatedSegment) tokenLabel(label.index, label.value);
      else totalLabel(label.index, label.value);
    }

    const overlay = svgNode('rect', {
      x: pad.left, y: pad.top, width: plotWidth, height: plotHeight,
      fill: 'transparent', class: 'history-overlay',
    });
    /* The bar index comes from the event's own coordinates — never
       from hover state — so a plain tap (which may fire no
       pointermove at all on touch) still selects its year. */
    const indexFromEvent = (event) => {
      const box = root.getBoundingClientRect();
      const pointerX = ((event.clientX - box.left) / box.width) * width;
      return Math.min(count - 1, Math.max(0, Math.floor((pointerX - pad.left) / band)));
    };
    overlay.addEventListener('pointermove', (event) => {
      const index = indexFromEvent(event);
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
      state.selected = data.years[indexFromEvent(event)];
      state.hover = null;
      draw();
    });
    root.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      let index = selectedIndex >= 0 ? selectedIndex : count - 1;
      if (event.key === 'Home') index = 0;
      else if (event.key === 'End') index = count - 1;
      else index += event.key === 'ArrowLeft' ? -1 : 1;
      state.selected = data.years[Math.min(Math.max(index, 0), count - 1)];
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
