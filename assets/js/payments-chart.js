/* payments-chart.js — monthly trend for the stablecoin payments page.

   The series is deliberately short: Paymentscan publishes the latest full
   month (October 2026) and a month-on-month change. September 2026 is
   derived from that published change and is drawn hollow and labelled
   "derived" — no other months are invented. Ramp volume also has one
   directly published earlier point (October 2025, $983M). Points sit on a
   true time axis, so the year-ago ramp point is honestly far from the
   two recent ones. */

import { PALETTE, fmtUsd, el } from './utils.js';

const NS = 'http://www.w3.org/2000/svg';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const svgNode = (tag, attrs = {}) => {
  const node = document.createElementNS(NS, tag);
  Object.entries(attrs).forEach(([key, value]) => {
    if (value != null) node.setAttribute(key, String(value));
  });
  return node;
};

const monthMs = (month) => {
  const [year, mon] = month.split('-').map(Number);
  return Date.UTC(year, mon - 1, 1);
};
const monthLabel = (month) => {
  const [year, mon] = month.split('-').map(Number);
  return `${MONTHS[mon - 1]} ${year}`;
};

const SERIES = {
  cards: { label: 'Card spend', note: 'Stablecoin card spend per month' },
  ramps: { label: 'Ramp volume', note: 'On/off-ramp volume per month' },
};

export function renderPaymentsChart(holder, monthly, totals) {
  const state = { metric: 'cards', selected: null };

  const toggles = el('div', { class: 'chart-toggle-group', role: 'tablist', 'aria-label': 'Trend metric' });
  const chip = el('span', { class: 'payments-delta num' });
  const controls = el('div', { class: 'interactive-chart-controls' }, toggles, chip);
  const stage = el('div', { class: 'interactive-chart-stage chart-shadcn' });
  const live = el('div', { class: 'chart-selection', 'aria-live': 'polite' });
  const coverage = el('p', { class: 'chart-coverage' });
  holder.replaceChildren(controls, stage, live, coverage);

  Object.entries(SERIES).forEach(([key, series]) => {
    toggles.append(el('button', {
      type: 'button',
      class: 'chart-toggle',
      role: 'tab',
      'data-metric': key,
      onclick: () => { state.metric = key; state.selected = null; draw(); },
    }, series.label));
  });

  function draw() {
    const rows = (monthly[state.metric] || []).map((point) => ({ ...point, t: monthMs(point.month) }));
    const momPct = totals[state.metric]?.momPct;
    toggles.querySelectorAll('button').forEach((button) => {
      const active = button.dataset.metric === state.metric;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
    });
    chip.textContent = Number.isFinite(momPct)
      ? `${momPct > 0 ? '+' : '−'}${Math.abs(momPct).toFixed(1)}% MoM · Oct 2026`
      : '';
    chip.classList.toggle('up', momPct > 0);
    chip.classList.toggle('down', momPct < 0);
    coverage.textContent = 'October 2026 is published by Paymentscan. September 2026 is derived from the published month-on-month change and drawn hollow.'
      + (state.metric === 'ramps' ? ' October 2025 ramp volume ($983M) is published directly.' : '');

    stage.replaceChildren();
    if (!rows.length) {
      live.replaceChildren(el('span', {}, 'No published monthly points for this series.'));
      return;
    }

    const width = Math.max(stage.clientWidth || 720, 300);
    const height = width < 560 ? 300 : 340;
    const pad = { top: 44, right: 30, bottom: 40, left: width < 560 ? 58 : 76 };
    const plotWidth = width - pad.left - pad.right;
    const plotHeight = height - pad.top - pad.bottom;

    const t0 = rows[0].t;
    const t1 = rows.at(-1).t;
    const span = Math.max(t1 - t0, 1);
    /* Single-month spacing as minimum domain padding so two adjacent months
       do not sit on the plot edges. */
    const monthMsApprox = 30.44 * 86400000;
    const domainStart = t0 - span * 0.04 - (rows.length <= 2 ? monthMsApprox * 0.7 : 0);
    const domainEnd = t1 + span * 0.04 + (rows.length <= 2 ? monthMsApprox * 0.7 : 0);
    const x = (t) => pad.left + ((t - domainStart) / (domainEnd - domainStart)) * plotWidth;

    const values = rows.map((row) => row.usd);
    const minValue = Math.min(...values);
    const maxValue = Math.max(...values);
    const yPad = Math.max((maxValue - minValue) * 0.35, maxValue * 0.04);
    const yMin = Math.max(0, minValue - yPad);
    const yMax = maxValue + yPad;
    const y = (value) => pad.top + (1 - (value - yMin) / (yMax - yMin)) * plotHeight;

    const root = svgNode('svg', {
      viewBox: `0 0 ${width} ${height}`,
      role: 'img',
      tabindex: '0',
      'aria-label': `${SERIES[state.metric].label} trend, ${monthLabel(rows[0].month)} to ${monthLabel(rows.at(-1).month)}. Use left and right arrow keys to inspect points.`,
    });

    for (let index = 0; index <= 4; index++) {
      const ratio = index / 4;
      const gy = pad.top + ratio * plotHeight;
      const value = yMax - ratio * (yMax - yMin);
      root.append(svgNode('line', { x1: pad.left, y1: gy, x2: width - pad.right, y2: gy, class: 'chart-grid-line' }));
      const label = svgNode('text', { x: pad.left - 10, y: gy + 4, 'text-anchor': 'end', class: 'chart-axis-label' });
      label.textContent = fmtUsd(value, 1);
      root.append(label);
    }

    /* line segments: dashed into a derived point, solid out of one */
    for (let index = 1; index < rows.length; index++) {
      const a = rows[index - 1];
      const b = rows[index];
      root.append(svgNode('line', {
        x1: x(a.t), y1: y(a.usd), x2: x(b.t), y2: y(b.usd),
        class: 'history-line',
        'stroke-dasharray': b.derived ? '5 5' : null,
      }));
    }

    const crosshair = svgNode('line', { y1: pad.top, y2: pad.top + plotHeight, class: 'history-crosshair', visibility: 'hidden' });
    const hoverDot = svgNode('circle', { r: 5, class: 'history-hover-dot', visibility: 'hidden' });
    root.append(crosshair, hoverDot);

    const tip = el('div', { class: 'chart-hover-card', hidden: true });
    const showRow = (row, clientX = null, clientY = null) => {
      if (!row) return;
      state.selected = row;
      const cx = x(row.t);
      const cy = y(row.usd);
      crosshair.setAttribute('x1', cx);
      crosshair.setAttribute('x2', cx);
      crosshair.setAttribute('visibility', 'visible');
      hoverDot.setAttribute('cx', cx);
      hoverDot.setAttribute('cy', cy);
      hoverDot.setAttribute('visibility', 'visible');
      live.replaceChildren(
        el('strong', {}, monthLabel(row.month)),
        el('span', { class: 'num' }, `${SERIES[state.metric].label} ${fmtUsd(row.usd)} · ${row.derived ? 'derived from published MoM' : 'published'}`),
      );
      tip.replaceChildren(
        el('strong', {}, monthLabel(row.month)),
        el('span', { class: 'chart-tip-row' },
          el('i', { class: 'chart-tip-dot' }),
          el('span', { class: 'chart-tip-label' }, SERIES[state.metric].label),
          el('b', { class: 'chart-tip-value' }, fmtUsd(row.usd)),
        ),
        el('small', {}, row.derived ? 'Derived from the published MoM change' : 'Published by Paymentscan'),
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

    rows.forEach((row) => {
      const cx = x(row.t);
      const cy = y(row.usd);
      const point = svgNode('circle', {
        cx, cy, r: 5.5,
        class: `history-marker${row.derived ? ' is-derived' : ' is-published'}`,
      });
      const title = svgNode('title');
      title.textContent = `${monthLabel(row.month)}: ${fmtUsd(row.usd)}${row.derived ? ' (derived)' : ''}`;
      point.append(title);
      root.append(point);

      const anchor = cx < pad.left + 60 ? 'start' : cx > width - pad.right - 60 ? 'end' : 'middle';
      const valueLabel = svgNode('text', {
        x: cx, y: cy - 14, 'text-anchor': anchor, class: 'history-marker-label num',
      });
      valueLabel.textContent = fmtUsd(row.usd, row.usd >= 1e9 ? 2 : 1);
      const monthText = svgNode('text', {
        x: cx, y: pad.top + plotHeight + 18, 'text-anchor': anchor, class: 'chart-axis-label',
      });
      monthText.textContent = row.derived ? `${monthLabel(row.month)} · derived` : monthLabel(row.month);
      root.append(valueLabel, monthText);
    });

    const overlay = svgNode('rect', {
      x: pad.left, y: pad.top, width: plotWidth, height: plotHeight,
      fill: 'transparent', class: 'history-overlay',
    });
    overlay.addEventListener('pointermove', (event) => {
      const box = root.getBoundingClientRect();
      const pointerX = ((event.clientX - box.left) / box.width) * width;
      const timestamp = domainStart + ((pointerX - pad.left) / plotWidth) * (domainEnd - domainStart);
      const best = rows.reduce((acc, row) => (Math.abs(row.t - timestamp) < Math.abs(acc.t - timestamp) ? row : acc), rows[0]);
      showRow(best, event.clientX, event.clientY);
    });
    overlay.addEventListener('pointerleave', () => {
      tip.hidden = true;
      crosshair.setAttribute('visibility', 'hidden');
      hoverDot.setAttribute('visibility', 'hidden');
    });
    root.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      let index = state.selected ? rows.indexOf(state.selected) : rows.length - 1;
      if (event.key === 'Home') index = 0;
      else if (event.key === 'End') index = rows.length - 1;
      else index += event.key === 'ArrowLeft' ? -1 : 1;
      showRow(rows[Math.min(Math.max(index, 0), rows.length - 1)]);
    });
    root.append(overlay);
    stage.append(root, tip);
    showRow(rows.at(-1));
  }

  draw();
  window.addEventListener('themechange', draw);
  window.addEventListener('resize', draw);
}
