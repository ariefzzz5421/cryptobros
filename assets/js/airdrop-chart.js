/* airdrop-chart.js — yearly stacked-bar chart for the airdrop index,
   modelled on the payments trend chart (payments-chart.js): the same
   shadcn chart language, the same legend-chip isolation, year dropdown,
   bar-click and arrow-key selection, and the same readout discipline.

   The series is DERIVED at runtime from the Top-30 board in
   airdrop-leaderboard.js — the board stays the single source of truth,
   so the chart can never drift from it. Each bar is one distribution
   year; each segment is one token's peak value (distributed allocation
   × token ATH, the board's own metric) inside that year. Every token
   whose all-time peak value reaches $1B gets its own colour and
   legend chip (round #61 — the owner's rule, replacing the old top-7
   cap); every other token folds into "Other" (year total − named
   segments, the only computed figure). */

import { fmtUsd, el } from './utils.js';
import { setSpeedValue } from './speed-counter.js';
import { t } from './i18n.js';
import { selectBox } from './select-box.js';
import {
  ALL_TIME_AIRDROP_TOP_30, airdropLogoUrl,
} from './airdrop-leaderboard.js';

const NS = 'http://www.w3.org/2000/svg';

/* One flat colour per named token, stable across years. The original
   seven keep their dedicated tokens; the round-#61 newcomers borrow
   unused hues from the payments segment palette where one fits (ARB
   the tazapay teal — Arbitrum's sky-blue family, ENS the kast steel
   blue, BONK the karta amber of the golden dog, BERA the monerium
   honey-brown, W the etherfi violet of Wormhole's purple) and take
   derived tokens where the palette had no slot (ICP/IP/ZK/ENA — see
   tokens.css). No two named tokens share a colour; "Other" stays the
   neutral grey. */
const SEGMENT_COLORS = {
  HYPE: 'var(--seg-hype)',
  UNI: 'var(--seg-uni)',
  APE: 'var(--seg-ape)',
  STRK: 'var(--seg-strk)',
  PENGU: 'var(--seg-pengu)',
  DYDX: 'var(--seg-dydx)',
  JUP: 'var(--seg-jup)',
  ARB: 'var(--seg-tazapay)',
  ENS: 'var(--seg-kast)',
  ICP: 'var(--seg-icp)',
  IP: 'var(--seg-ip)',
  BONK: 'var(--seg-karta)',
  ZK: 'var(--seg-zk)',
  BERA: 'var(--seg-monerium)',
  ENA: 'var(--seg-ena)',
  W: 'var(--seg-etherfi)',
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
  /* Named-segment threshold (round #61): a token earns its own
     segment + legend chip when its all-time total — the same total
     that ranks the legend — reaches $1B of distributed-allocation
     peak value. Everything below the line folds into "Other". */
  const SEGMENT_MIN_TOTAL = 1e9;
  const named = ranked
    .filter(([, entry]) => entry.total >= SEGMENT_MIN_TOTAL)
    .map(([symbol, entry]) => ({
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
  const state = { selected: data.years.at(-1), hover: null, isolated: null, zoom: null, tipIndex: null };

  const select = el('select', { class: 'month-select', 'aria-label': t('label.year') });
  const note = el('span', { class: 'chart-controls-note' }, t('airdrop.peakByYearNote'));
  /* v8 §7.1: the year picker wears the shared dropdown box + Calendar
     glyph, identical to every other date control on the site. */
  const controls = el('div', { class: 'interactive-chart-controls' }, note, selectBox(select, 'calendar'));
  const stage = el('div', { class: 'interactive-chart-stage chart-shadcn pz-stage' });
  const legend = el('div', { class: 'pay-legend', 'aria-label': t('airdrop.tokensIsolateAria') });
  const live = el('div', { class: 'chart-selection airdrop-readout', 'aria-live': 'polite' });
  /* v12 §6.3: the readout's Peak value total is a speed counter. The
     value element is created once and re-inserted into every rebuilt
     readout, so its reels roll from the previous figure instead of
     restarting on each selection. */
  const peakValueEl = el('span', {});
  /* Round #61: the phone preview tip is likewise created once and
     kept inside the stage across draws (draw() swaps only the svg
     and the hover card), so when the selection changes its left/top
     transition (see .airdrop-tip in style.css) glides it to the
     newly selected bar instead of snapping. */
  const previewTip = el('div', { class: 'airdrop-tip', hidden: true });
  /* Round #61: the settle animations (readout fade/rise, selected
     bar fade/slide) are keyed on the selection signature, so they
     run when — and only when — the selection or isolation actually
     changes: pan/zoom, resize, theme and locale redraws with the
     same selection stay perfectly still. */
  let lastSettleKey = null;
  holder.replaceChildren(controls, stage, legend, live);
  select.addEventListener('change', () => {
    state.selected = select.value === 'all' ? 'all' : Number(select.value);
    state.zoom = null;
    draw();
  });

  /* Pan + zoom state (round #41), held in the render closure rather
     than in draw(): draw() rebuilds the whole svg, and a drag that
     triggers a rebuild must keep its gesture. state.zoom is null for
     the full domain or a { z0, z1 } window in band coordinates over
     [0, years]; setZoom clamps the span to [2 bands, full] and the
     window inside the domain, collapsing a full-span window back to
     null. */
  const MIN_ZOOM_BANDS = 2;
  const pointers = new Map();
  let gesture = null;
  let suppressClick = false;
  let drawQueued = false;
  const setZoom = (start, span) => {
    const total = data.years.length;
    const clampedSpan = Math.min(Math.max(span, Math.min(MIN_ZOOM_BANDS, total)), total);
    const clampedStart = Math.min(Math.max(start, 0), total - clampedSpan);
    state.zoom = clampedSpan >= total
      ? null
      : { z0: clampedStart, z1: clampedStart + clampedSpan };
  };
  const scheduleDraw = () => {
    if (drawQueued) return;
    drawQueued = true;
    requestAnimationFrame(() => { drawQueued = false; draw(); });
  };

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
    /* The phone preview tip (round #47) anchors on the selected
       year; in All-time mode — no single selected year — it keeps
       the last year that was selected, so it still names a real bar
       (and still shows that year's total, per the aggregate rule). */
    if (selectedIndex >= 0) state.tipIndex = selectedIndex;
    const tipIndex = selectedIndex >= 0 ? selectedIndex : (state.tipIndex ?? count - 1);
    const isolatedSegment = state.isolated
      ? data.segments.find((segment) => segment.name === state.isolated) || null
      : null;
    if (state.isolated && !isolatedSegment) state.isolated = null;
    const isolatedIndex = isolatedSegment ? data.segments.indexOf(isolatedSegment) : -1;
    const barValues = isolatedSegment ? isolatedSegment.values : data.totals;
    const valueAt = (index) => barValues[index];
    const settleKey = `${state.selected}|${state.isolated || ''}`;
    const settling = settleKey !== lastSettleKey;
    lastSettleKey = settleKey;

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
      onclick: () => { state.isolated = null; state.hover = null; state.zoom = null; draw(); },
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
          state.zoom = null;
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
    /* Round #61: restart the readout's settle animation on a real
       selection change (the class is re-added after a reflow so the
       keyframes replay; the SpeedCounter's own reels are untouched
       and keep rolling inside). */
    if (settling) {
      live.classList.remove('is-settling');
      void live.offsetWidth;
      live.classList.add('is-settling');
    }

    /* --- bars --- */
    /* The persistent preview tip survives the redraw (round #61);
       everything else in the stage is rebuilt as before. */
    [...stage.children].forEach((child) => {
      if (child !== previewTip) child.remove();
    });
    const width = Math.max(stage.clientWidth || 720, 300);
    /* Phone mode (round #47) = the file's existing 560px layout
       breakpoint, the same one that picks the chart height. Below
       it the always-on bar value labels come off entirely — real-
       device font metrics kept colliding them however the round
       #38 stagger arranged them — and the selected bar's value
       moves into the floating preview tip (updatePreviewTip). */
    const phone = width < 560;
    const height = phone ? 300 : 340;
    /* Round #41: the plot runs a little wider — left pad trimmed to
       the widest y tick ("$500M" in a small token's isolation ≈ 37px
       at the 12px axis font, plus the 8px label gap), right pad to a
       small minimum. */
    const pad = { top: 16, right: 8, bottom: 34, left: 46 };
    const plotWidth = width - pad.left - pad.right;
    const plotHeight = height - pad.top - pad.bottom;
    const max = Math.max(...barValues);
    /* v8 §5: the y domain keeps ≥18% headroom above the tallest bar —
       the selected bar's value label rides above it and needs the room. */
    const { step, top: yMax } = niceScale(max * 1.2);
    const y = (value) => pad.top + (1 - value / yMax) * plotHeight;
    /* Pan/zoom window in band coordinates (round #41): the domain is
       [0, count]; state.zoom is null at the full domain, and a stored
       window is re-clamped on every draw so it can never outlive the
       domain. At the full domain the mapping is the old one exactly —
       band = plotWidth / count and barX/centerX reduce to the
       pre-zoom formulas. The y domain stays global at any zoom, so
       bar heights never jump while panning. */
    if (state.zoom) setZoom(state.zoom.z0, state.zoom.z1 - state.zoom.z0);
    const z0 = state.zoom ? state.zoom.z0 : 0;
    const z1 = state.zoom ? state.zoom.z1 : count;
    const span = z1 - z0;
    const band = plotWidth / span;
    const barWidth = Math.min(band * 0.62, 72);
    const barX = (index) => pad.left + (index - z0) * band + (band - barWidth) / 2;
    const centerX = (index) => pad.left + (index + 0.5 - z0) * band;
    const centreInWindow = (index) => index + 0.5 >= z0 && index + 0.5 <= z1;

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
    /* Round #41: bars paint through the zoom window and are clipped
       to the plot, so a window edge can cut a bar mid-band; the value
       labels and the focus chrome get a horizontal-only clip with
       the same left/right bounds, so they never spill past the
       plot's sides either. */
    const plotClip = svgNode('clipPath', { id: 'airdrop-plot-clip' });
    plotClip.append(svgNode('rect', { x: pad.left, y: pad.top, width: plotWidth, height: plotHeight }));
    defs.append(plotClip);
    const sideClip = svgNode('clipPath', { id: 'airdrop-side-clip' });
    sideClip.append(svgNode('rect', { x: pad.left, y: 0, width: plotWidth, height }));
    defs.append(sideClip);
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

    const barLayer = svgNode('g', { 'clip-path': 'url(#airdrop-plot-clip)' });
    if (isolatedSegment) {
      data.years.forEach((year, index) => {
        const value = isolatedSegment.values[index];
        if (value <= 0) return;
        const group = svgNode('g', { 'clip-path': `url(#${barClipPath(index, value)})` });
        /* Round #61: the selected bar's segments settle in on a
           selection change (the svg is rebuilt per draw, so a CSS
           animation on the fresh group stands in for a fill
           transition — see .airdrop-bar-settle in style.css). */
        if (settling && index === selectedIndex) group.classList.add('airdrop-bar-settle');
        group.append(svgNode('rect', {
          x: barX(index), y: y(value), width: barWidth, height: Math.max(y(0) - y(value), 0.5),
          fill: segmentColor(isolatedSegment.name, isolatedIndex),
        }));
        barLayer.append(group);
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
        if (settling && index === selectedIndex) group.classList.add('airdrop-bar-settle');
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
        barLayer.append(group);
      });
    }
    root.append(barLayer);

    /* Focus: a soft marker under the focused bar plus, for the selected
       year, a light accent outline — no heavy border. */
    const focusIndex = () => (state.hover != null ? state.hover
      : selectedIndex >= 0 ? selectedIndex : count - 1);
    const marker = svgNode('rect', { class: 'pay-bar-marker', 'pointer-events': 'none' });
    const outline = svgNode('rect', { class: 'pay-bar-outline', 'pointer-events': 'none' });
    const crosshair = svgNode('line', { y1: pad.top, y2: pad.top + plotHeight, class: 'history-crosshair', visibility: 'hidden' });
    const chrome = svgNode('g', { 'clip-path': 'url(#airdrop-side-clip)' });
    chrome.append(crosshair, marker, outline);
    root.append(chrome);
    const placeFocus = () => {
      const index = focusIndex();
      /* Under a zoom window the focus chrome follows its bar only
         while the bar's centre is inside the window (round #41). */
      const inWindow = centreInWindow(index);
      marker.setAttribute('x', barX(index) - 3);
      marker.setAttribute('y', pad.top + plotHeight + 4);
      marker.setAttribute('width', barWidth + 6);
      marker.setAttribute('height', 3);
      marker.setAttribute('visibility', inWindow ? 'visible' : 'hidden');
      marker.classList.toggle('is-selected', index === selectedIndex);
      const showOutline = inWindow && index === selectedIndex && valueAt(index) > 0;
      outline.setAttribute('visibility', showOutline ? 'visible' : 'hidden');
      if (showOutline) {
        outline.setAttribute('x', barX(index) - 1);
        outline.setAttribute('y', y(valueAt(index)) - 1);
        outline.setAttribute('width', barWidth + 2);
        outline.setAttribute('height', y(0) - y(valueAt(index)) + 1);
      }
      crosshair.setAttribute('x1', centerX(index));
      crosshair.setAttribute('x2', centerX(index));
      crosshair.setAttribute('visibility', inWindow && state.hover != null ? 'visible' : 'hidden');
    };

    if (!state.zoom) {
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
    } else {
      /* Zoomed: only bands whose centre is inside the window are
         labelled, thinned by the same minimum-gap guard as the full
         view; positions clamp into the plot so an edge label never
         spills past the sides. */
      const candidates = [];
      for (let index = 0; index < count; index += 1) {
        if (centreInWindow(index)) candidates.push(index);
      }
      let labelled = candidates;
      if (!(candidates.length <= LABEL_ALL_MAX_COUNT && band >= LABEL_ALL_MIN_PITCH)) {
        labelled = [];
        for (const index of candidates) {
          if (!labelled.length || centerX(index) - centerX(labelled.at(-1)) >= MIN_LABEL_GAP) {
            labelled.push(index);
          }
        }
        const lastCandidate = candidates.at(-1);
        if (labelled.length && labelled.at(-1) !== lastCandidate) {
          if (labelled.length > 1
            && centerX(lastCandidate) - centerX(labelled.at(-1)) < MIN_LABEL_GAP) labelled.pop();
          labelled.push(lastCandidate);
        }
      }
      labelled.forEach((index) => {
        const label = svgNode('text', {
          x: Math.min(Math.max(centerX(index), pad.left + 15), width - pad.right - 15),
          y: pad.top + plotHeight + 22,
          'text-anchor': 'middle',
          class: 'chart-axis-label',
        });
        label.textContent = String(data.years[index]);
        root.append(label);
      });
    }

    const tip = el('div', { class: 'chart-hover-card', hidden: true });
    /* Round #47: the phone preview tip — the Moment chart's pinned
       preview box (#momentTip) ported to this chart. It carries the
       value the suppressed always-on label would have shown for the
       selected bar; updatePreviewTip (below) fills and positions it
       at the end of draw(). The element itself is the persistent one
       created with the chart chrome (round #61), not a fresh node. */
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
       plot on both sides, like the tooltip. Under pan/zoom only bars
       whose centre is inside the window carry a label (round #41).
       Phone mode (round #47) is the exception: no labels are
       collected at all — the preview tip carries the value instead. */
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
    if (!phone && isolatedSegment) {
      const markWidth = isolatedLogoSrc ? 18 : 10;
      data.years.forEach((year, index) => {
        const value = isolatedSegment.values[index];
        if (value > 0 && centreInWindow(index)) {
          collectLabel(index, value, (markWidth + 4 + fmtUsd(value, 2).length * CHAR_W) / 2);
        }
      });
    } else if (!phone) {
      data.years.forEach((year, index) => {
        const value = data.totals[index];
        if (value > 0 && centreInWindow(index)) {
          collectLabel(index, value, (fmtUsd(value, 2).length * CHAR_W) / 2);
        }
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
    /* Labels paint inside the horizontal-only side clip: even a
       label clamped to a window edge can never spill past the
       plot's sides (round #41). */
    const labelLayer = svgNode('g', { 'clip-path': 'url(#airdrop-side-clip)' });
    const totalLabel = (index, value) => {
      const label = pendingLabels.find((entry) => entry.index === index);
      const node = svgNode('text', {
        x: label.center, y: labelBaseline(index, value),
        class: 'chart-bar-value', 'pointer-events': 'none',
      });
      node.textContent = fmtUsd(value, 2);
      labelLayer.append(node);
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
        labelLayer.append(icon);
      } else {
        labelLayer.append(colourDot(startX + 5));
      }
      const node = svgNode('text', {
        x: startX + markWidth + gap, y: baseline,
        class: 'chart-bar-value chart-bar-token-value', 'pointer-events': 'none',
      });
      node.textContent = labelText;
      labelLayer.append(node);
    };
    for (const label of pendingLabels) {
      if (isolatedSegment) tokenLabel(label.index, label.value);
      else totalLabel(label.index, label.value);
    }
    if (!phone) root.append(labelLayer);

    const overlay = svgNode('rect', {
      x: pad.left, y: pad.top, width: plotWidth, height: plotHeight,
      fill: 'transparent', class: 'history-overlay',
    });
    /* The bar index comes from the event's own coordinates — never
       from hover state — so a plain tap (which may fire no
       pointermove at all on touch) still selects its year. The
       pointer x maps through the pan/zoom window; at the full
       domain coordAtClientX reduces to the old (x − pad.left) /
       band exactly. */
    const svgX = (clientX) => {
      const box = root.getBoundingClientRect();
      return ((clientX - box.left) / box.width) * width;
    };
    const coordAtClientX = (clientX) => z0 + ((svgX(clientX) - pad.left) / plotWidth) * span;
    const indexFromEvent = (event) => Math.min(count - 1,
      Math.max(0, Math.floor(coordAtClientX(event.clientX))));

    /* Pan + zoom gestures (round #41), the Moment chart's model in
       band coordinates: pointer capture rides on the pressed element
       itself, so a tap still delivers its click to the overlay; a
       drag past the 4px threshold pans instead, and the click it
       ends with is suppressed. The overlay carries touch-action:
       pan-y (see .pz-stage), so vertical gestures keep scrolling
       the page while horizontal ones pan. The handlers sit on the
       svg (events bubble up from the overlay) and the gesture state
       lives in the render closure, so the svg rebuild inside a drag
       keeps the same drag going. */
    root.addEventListener('pointerdown', (event) => {
      try { event.target.setPointerCapture?.(event.pointerId); } catch { /* older engines */ }
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 1) {
        gesture = { moved: false, winZ0: z0, span, x0: event.clientX };
      } else if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        gesture = {
          pinch: true,
          moved: true,
          dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
          span,
          midCoord: coordAtClientX((a.x + b.x) / 2),
        };
        stage.classList.add('is-dragging');
        state.hover = null;
        tip.hidden = true;
      }
    });
    root.addEventListener('pointermove', (event) => {
      if (pointers.has(event.pointerId)) {
        pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      }
      if (gesture?.pinch && pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        const newSpan = gesture.span * (gesture.dist / dist);
        const frac = Math.min(Math.max((svgX((a.x + b.x) / 2) - pad.left) / plotWidth, 0), 1);
        setZoom(gesture.midCoord - frac * newSpan, newSpan);
        scheduleDraw();
        return;
      }
      if (gesture && !gesture.pinch && pointers.size === 1) {
        const dx = event.clientX - gesture.x0;
        if (Math.abs(dx) > 4) gesture.moved = true;
        if (gesture.moved) {
          stage.classList.add('is-dragging');
          state.hover = null;
          tip.hidden = true;
          const box = root.getBoundingClientRect();
          const dCoord = -(((dx / box.width) * width) / plotWidth) * gesture.span;
          setZoom(gesture.winZ0 + dCoord, gesture.span);
          scheduleDraw();
        }
        return;
      }
      if (event.pointerType === 'touch') return;
      const index = indexFromEvent(event);
      state.hover = index;
      placeFocus();
      showTip(index, event.clientX, event.clientY);
    });
    const endPointer = (event) => {
      const finished = gesture;
      pointers.delete(event.pointerId);
      if (pointers.size === 1 && finished?.pinch) {
        /* One finger lifted mid-pinch: the remaining finger keeps
           panning, re-anchored on the current window. */
        const [remaining] = [...pointers.values()];
        gesture = {
          moved: true,
          winZ0: state.zoom ? state.zoom.z0 : 0,
          span: state.zoom ? state.zoom.z1 - state.zoom.z0 : count,
          x0: remaining.x,
        };
        return;
      }
      if (pointers.size) return;
      gesture = null;
      stage.classList.remove('is-dragging');
      if (finished?.moved) {
        suppressClick = true;
        setTimeout(() => { suppressClick = false; }, 0);
      }
    };
    root.addEventListener('pointerup', endPointer);
    root.addEventListener('pointercancel', endPointer);
    root.addEventListener('wheel', (event) => {
      event.preventDefault();
      const frac = Math.min(Math.max((svgX(event.clientX) - pad.left) / plotWidth, 0), 1);
      const centreCoord = z0 + frac * span;
      const newSpan = span * Math.exp(event.deltaY * 0.0015);
      setZoom(centreCoord - frac * newSpan, newSpan);
      state.hover = null;
      tip.hidden = true;
      scheduleDraw();
    }, { passive: false });
    root.addEventListener('dblclick', () => {
      if (!state.zoom) return;
      state.zoom = null;
      draw();
    });
    overlay.addEventListener('pointerleave', () => {
      if (pointers.size) return;
      state.hover = null;
      tip.hidden = true;
      placeFocus();
    });
    overlay.addEventListener('click', (event) => {
      if (suppressClick) return;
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
    /* Round #47: fill + position the phone preview tip, following
       the Moment chart's updateTip pattern: the card floats over
       the stage at the selected bar, above it by default, flipped
       below when the bar top sits in the upper third, horizontally
       clamped by the same translate tiers, with the arrow aimed
       back at the bar by measuring where the card actually landed.
       It re-runs on every draw, so it follows selection, the year
       Select, isolation and pan/zoom; it hides when the selected
       bar is outside the zoom window (Moment behaviour) or has no
       bar to anchor on. Desktop never unhides it. */
    const updatePreviewTip = () => {
      if (!phone) { previewTip.hidden = true; return; }
      const yearTotal = data.totals[tipIndex];
      /* An isolated token always gets its tip — its own value, or
         the readout's Unavailable treatment when it has no segment
         in the selected year. The aggregate views anchor on a real
         bar: a year with no total has nothing to point at. */
      const show = centreInWindow(tipIndex)
        && (isolatedSegment && !allTime ? true : yearTotal > 0);
      if (!show) { previewTip.hidden = true; return; }
      const head = [];
      let meta;
      if (isolatedSegment && !allTime) {
        const value = isolatedSegment.values[tipIndex];
        head.push(el('span', {
          class: 'airdrop-tip-dot',
          style: `background:${segmentColor(isolatedSegment.name, isolatedIndex)}`,
        }));
        head.push(el('span', { class: 'airdrop-tip-value num' },
          value > 0
            ? `${segLabel(isolatedSegment)} ${fmtUsd(value, 2)}`
            : `${segLabel(isolatedSegment)} · ${t('common.unavailable')}`));
        meta = `${data.years[tipIndex]} · ${t('common.total')} ${fmtUsd(yearTotal, 2)}`;
      } else {
        /* The headline is the suppressed label's own string: the
           year's total through the same formatter. In All-time mode
           the tip still names the anchored year's total — only the
           readout aggregates. */
        head.push(el('span', { class: 'airdrop-tip-value num' }, fmtUsd(yearTotal, 2)));
        meta = String(data.years[tipIndex]);
      }
      previewTip.replaceChildren(
        el('div', { class: 'airdrop-tip-head' }, ...head),
        el('div', { class: 'airdrop-tip-meta num' }, meta),
      );
      previewTip.hidden = false;
      const xPct = (centerX(tipIndex) / width) * 100;
      const yPct = (y(valueAt(tipIndex)) / height) * 100;
      const below = yPct < 34;
      previewTip.classList.toggle('is-below', below);
      previewTip.style.left = `${xPct}%`;
      previewTip.style.top = `${yPct}%`;
      const shiftX = xPct < 20 ? '-14%' : xPct > 80 ? '-86%' : '-50%';
      previewTip.style.transform = below
        ? `translate(${shiftX}, 20px)`
        : `translate(${shiftX}, calc(-100% - 20px))`;
      /* Aim the triangle at the bar: measure where the box actually
         landed and offset the arrow by the difference. */
      const wrapRect = stage.getBoundingClientRect();
      const tipRect = previewTip.getBoundingClientRect();
      if (wrapRect.width && tipRect.width) {
        const markerPx = (xPct / 100) * wrapRect.width;
        const arrowPx = Math.min(
          Math.max(markerPx - (tipRect.left - wrapRect.left), 12),
          tipRect.width - 12,
        );
        previewTip.style.setProperty('--tip-arrow-x', `${arrowPx}px`);
      }
    };

    root.append(overlay);
    stage.append(root, tip, previewTip);
    placeFocus();
    updatePreviewTip();
  }

  draw();
  window.addEventListener('themechange', draw);
  window.addEventListener('localechange', draw);
  window.addEventListener('resize', draw);
}
