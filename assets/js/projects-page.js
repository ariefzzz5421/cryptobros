/* Projects index — the top 10 crypto projects by revenue, snapshotted
   from DeFiLlama's public fees API on the date stored in the data file.
   Revenue (dataType dailyRevenue) is what a protocol kept; fees
   (dataType dailyFees) are the gross that produced it. Every row and
   card links to the project's own dashboard at /projects/<slug>/.
   Below the board sits the round-#44 cumulative panel: a bar chart
   of each project's all-time revenue and a donut of its share of
   the combined total, both from this same snapshot (revenueAllTime
   with firstDate, the history series' first day).

   The board carries a timeframe dropdown: 30 days (the snapshot's
   revenue30d / fees30d) or All time (the baked revenueAllTime /
   feesAllTime — sums of each protocol's full daily series). The stat
   cards above the board stay 30-day in both modes; they are labelled
   30D and never re-based. (The Platforms · 24h panel that sat below
   the board moved to /launchpads/ in round #43.) */

import { el, fmtUsd } from './utils.js';
import { setSpeedValue } from './speed-counter.js';
import { t, localeTag } from './i18n.js';
import { tableScroll } from './ranking-board.js';
import { selectBox } from './select-box.js';

const $ = (id) => document.getElementById(id);
const state = { data: null, range: '30d' };

/* Pages no longer render a status bar (the readiness line lives in the
   backend now); the machinery stays, it just no-ops without one. */
function setStatus(text, kind = 'busy') {
  const textEl = $('statusText');
  const dotEl = $('statusDot');
  if (!textEl || !dotEl) return;
  textEl.textContent = text;
  dotEl.className = `dot ${kind}`;
}

/* Same trimming as the payments board: values carry three significant
   decimals ($490.057M), so formatting trims zeros instead of rounding. */
function fmtUsdExact(value) {
  if (!Number.isFinite(value)) return '—';
  const trim = (num, digits) => num.toLocaleString('en-US', {
    minimumFractionDigits: 0, maximumFractionDigits: digits,
  });
  const a = Math.abs(value);
  if (a >= 1e9) return `$${trim(value / 1e9, 3)}B`;
  if (a >= 1e6) return `$${trim(value / 1e6, 3)}M`;
  if (a >= 1e3) return `$${trim(value / 1e3, 2)}K`;
  return `$${trim(value, 0)}`;
}

function fmtPct(value, digits = 1) {
  if (!Number.isFinite(value)) return '—';
  return `${value.toFixed(digits)}%`;
}

function fmtAsOf(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return iso || '—';
  return new Intl.DateTimeFormat(localeTag(), {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(`${iso}T00:00:00Z`));
}

/* Official project icon from the snapshot (DeFiLlama's icon for the
   protocol); the letter mark is the fallback, wired the same way as the
   payments board: a failed image hides itself and the initials show. */
function projectMark(project, size = 40) {
  const words = project.name.replace(/[^A-Za-z0-9 ]/g, '').split(/\s+/).filter(Boolean);
  const initials = words.length > 1
    ? words.slice(0, 2).map((word) => word[0]).join('')
    : (words[0] || project.name).slice(0, 2);
  const mark = el('span', {
    class: `neobank-logo${project.icon ? '' : ' is-fallback'}${size <= 28 ? ' is-small' : ''}`,
    'aria-label': t('pay.markAlt').replace('{name}', project.name),
  }, el('span', { class: 'neobank-logo-fallback', 'aria-hidden': 'true' }, initials.toUpperCase()));
  if (project.icon) {
    const image = el('img', {
      src: project.icon, alt: '', loading: 'lazy', decoding: 'async',
    });
    image.addEventListener('error', () => mark.classList.add('is-fallback'), { once: true });
    mark.prepend(image);
  }
  return mark;
}

function renderKpis() {
  const projects = state.data.projects;
  const combined = projects.reduce((sum, project) => sum + (project.revenue30d || 0), 0);
  const fees = projects.reduce((sum, project) => sum + (project.fees30d || 0), 0);
  const top = projects[0];
  $('kpiCombined').textContent = fmtUsdExact(combined);
  $('kpiTop').textContent = top.name;
  $('kpiTopSub').textContent = `${fmtUsdExact(top.revenue30d)} · ${fmtPct((top.revenue30d / combined) * 100)} ${t('projects.ofCombined', 'of combined top-10 revenue')}`;
  $('kpiFees').textContent = fmtUsdExact(fees);
  $('asOfLabel').textContent = fmtAsOf(state.data.asOf);
}

/* The timeframe dropdown (v8 §7.1 compact Select, Calendar glyph):
   30 days is the snapshot view; All time re-bases the board on the
   baked all-time totals. It lives in the panel head, above the table. */
function renderBoardControls() {
  const select = el('select', { class: 'month-select', 'aria-label': t('projects.boardRangeAria') });
  select.append(
    el('option', { value: '30d' }, t('projects.range30d')),
    el('option', { value: 'all' }, t('projects.rangeAllTime')),
  );
  select.value = state.range;
  select.addEventListener('change', () => {
    if (state.range === select.value) return;
    state.range = select.value;
    renderBoard();
  });
  $('projectBoardControls').replaceChildren(selectBox(select, 'calendar'));
}

/* One neat table at every width — the same call the airdrop ranking
   made in round #14. Rank · Project · Revenue · Share stay on a phone;
   Fees folds away under 40rem instead of scrolling sideways, so no
   project name ever truncates. The whole row links to the detail page.
   Rows re-sort by the active timeframe's revenue; in 30-day mode that
   reproduces the snapshot order exactly. */
function renderBoard() {
  const allTime = state.range === 'all';
  const revenueOf = (project) => (allTime ? project.revenueAllTime : project.revenue30d);
  const feesOf = (project) => (allTime ? project.feesAllTime : project.fees30d);
  const projects = [...state.data.projects]
    .sort((a, b) => (revenueOf(b) ?? -Infinity) - (revenueOf(a) ?? -Infinity));
  const combined = projects.reduce((sum, project) => sum + (revenueOf(project) || 0), 0);
  const detailHref = (project) => `/projects/${project.slug}/`;

  $('projectBoardTitle').textContent = t(allTime ? 'projects.boardTitleAllTime' : 'projects.boardTitle30d');

  const table = el('table', { class: 'data-table neobank-table projects-table' });
  table.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, '#'),
    el('th', { scope: 'col' }, t('projects.project', 'Project')),
    el('th', { class: 'r', scope: 'col' }, t(allTime ? 'projects.revenueAllTime' : 'projects.revenue30d', 'Revenue')),
    el('th', { class: 'r col-fees', scope: 'col' }, t(allTime ? 'projects.feesAllTime' : 'projects.fees30d', 'Fees')),
    el('th', { class: 'r', scope: 'col' }, t('table.share', 'Share')),
  )));
  const body = el('tbody');
  projects.forEach((project, index) => {
    const revenue = revenueOf(project);
    const fees = feesOf(project);
    const row = el('tr', { class: 'clickable' },
      el('td', { class: 'muted num' }, String(index + 1)),
      el('td', {}, el('span', { class: 'neobank-name-cell' },
        projectMark(project, 28),
        el('a', { class: 'nft-name-link', href: detailHref(project) }, project.name),
      )),
      el('td', { class: 'r num' }, revenue != null ? fmtUsdExact(revenue) : '—'),
      el('td', { class: 'r num col-fees' }, fees != null ? fmtUsdExact(fees) : '—'),
      el('td', { class: 'r num' }, revenue != null ? fmtPct((revenue / combined) * 100) : '—'),
    );
    row.addEventListener('click', (event) => {
      if (event.target.closest('a')) return;
      window.location.href = detailHref(project);
    });
    body.append(row);
  });
  table.append(body);

  $('projectBoard').replaceChildren(tableScroll(table,
    t(allTime ? 'projects.boardAriaAllTime' : 'projects.boardAria')));
}

/* --- Round #44: cumulative revenue panel --------------------------------
   Short axis/centre names per project (the readouts always carry the
   full name) and one stable donut colour per project — the chart
   palette first, then segment tokens, the tokenomics approach. */
const SHORT_NAMES = {
  tether: 'Tether',
  'circle-usdc': 'Circle',
  tron: 'Tron',
  'hyperliquid-perps': 'Hyperliquid',
  'pump.fun': 'pump.fun',
  'sky-lending': 'Sky',
  grayscale: 'Grayscale',
  'world-liberty-financial': 'World Liberty',
  'polymarket-international': 'Polymarket',
  papertrade: 'Papertrade',
};

const DONUT_COLORS = {
  tether: 'var(--chart-1)',
  'circle-usdc': 'var(--seg-moonpay)',
  tron: 'var(--seg-redotpay)',
  'hyperliquid-perps': 'var(--seg-plasma)',
  'pump.fun': 'var(--seg-karta)',
  'sky-lending': 'var(--chart-2)',
  grayscale: 'var(--seg-p2p)',
  'world-liberty-financial': 'var(--seg-tazapay)',
  'polymarket-international': 'var(--seg-kolo)',
  papertrade: 'var(--seg-other)',
};

const cumulativeState = { bar: 0, donut: -1 };
let cumulativeWidth = 0;

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}, ...kids) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value == null || value === false) continue;
    if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    node.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return node;
}

/* Same readout-stat shape as the launchpad chart: a pre-built element
   (the cumulative speed counter) is used as-is; plain strings get a
   fresh strong. */
function readoutStat(label, value, sub = '') {
  return el('div', { class: 'lp-readout-stat' },
    el('small', {}, label),
    value instanceof Node ? value : el('strong', { class: 'num' }, value),
    sub ? el('small', {}, sub) : null,
  );
}

let measureCtx = null;
function labelWidth(text) {
  if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d');
  measureCtx.font = '12px Inter, sans-serif';
  return measureCtx.measureText(text).width + 2;
}

/* Bar x labels: every short name at desktop width, thinned greedily
   at phone width — a label is kept only when its box clears the
   previously kept label's box by 4px (the yearly chart's min-gap
   discipline), so two painted labels can never touch. A thinned
   label keeps its empty slot, so the columns stay one rhythm. */
function visibleBarLabels(width, labels) {
  const visible = new Set();
  if (!(width > 0)) {
    labels.forEach((_, index) => visible.add(index));
    return visible;
  }
  const gap = 10;
  const colW = (width - gap * (labels.length - 1)) / labels.length;
  let lastRight = -Infinity;
  labels.forEach((label, index) => {
    const centre = colW / 2 + index * (colW + gap);
    const w = labelWidth(label);
    const left = Math.max(0, Math.min(centre - w / 2, width - w));
    if (left >= lastRight + 4) {
      visible.add(index);
      lastRight = left + w;
    }
  });
  return visible;
}

/* The launchpad cumulative chart's mechanics (Pattern A): one button
   column per project, bar height against max x 1.2 for >=18%
   headroom, tapping a column pins its figures into the readout. The
   cumulative figure is a v12 speed counter whose element persists
   across selections within one build. No per-bar value labels — the
   readout carries the values. */
function cumulativeBarChart(rows, total) {
  const max = Math.max(...rows.map((project) => project.revenueAllTime));
  const readout = el('div', { class: 'lp-readout' });
  const cumulativeValueEl = el('strong', { class: 'num' });
  const columns = [];
  const select = (index) => {
    cumulativeState.bar = index;
    columns.forEach((column, i) => column.classList.toggle('is-active', i === index));
    const project = rows[index];
    setSpeedValue(cumulativeValueEl, fmtUsdExact(project.revenueAllTime));
    readout.replaceChildren(
      projectMark(project, 28),
      el('strong', {}, project.name),
      readoutStat(t('projects.cumulativeRevenue'), cumulativeValueEl,
        project.firstDate
          ? t('projects.sinceDate').replace('{date}', fmtAsOf(project.firstDate))
          : ''),
      readoutStat(t('table.share'), fmtPct((project.revenueAllTime / total) * 100)),
    );
  };
  const labels = rows.map((project) => SHORT_NAMES[project.slug] || project.name.split(/\s+/)[0]);
  const visible = visibleBarLabels($('projectCumulative')?.clientWidth || 0, labels);
  const chart = el('div', { class: 'lp-chart' }, ...rows.map((project, index) => {
    const column = el('button', {
      type: 'button', class: 'lp-bar-col',
      onclick: () => select(index),
    },
      el('span', { class: 'lp-bar' },
        el('i', { style: { height: `${(project.revenueAllTime / (max * 1.2)) * 100}%` } })),
      el('span', { class: 'lp-bar-name' }, visible.has(index) ? labels[index] : ''),
    );
    columns.push(column);
    return column;
  }));
  select(Math.min(cumulativeState.bar, rows.length - 1));
  return el('div', {}, readout, chart);
}

/* Share donut on the tokenomics model: SVG arcs at their true
   angles (the smallest slice, ~0.2%, is drawn as-is, never grouped
   into an "Other"), slice and legend row both pin the selection,
   the centre swaps to the picked project. At rest the centre
   carries the combined total. */
function cumulativeDonut(rows, total) {
  const RADIUS = 52;
  const CIRC = 2 * Math.PI * RADIUS;
  const slices = rows.map((project) => ({
    project,
    share: (project.revenueAllTime / total) * 100,
    color: DONUT_COLORS[project.slug] || 'var(--seg-other)',
  }));
  const centerPct = svgEl('text', { class: 'alloc-center-pct num', x: 60, y: 58, 'text-anchor': 'middle' });
  const centerLabel = svgEl('text', { class: 'alloc-center-label', x: 60, y: 74, 'text-anchor': 'middle' });
  let cursor = 0;
  const arcs = slices.map((slice, index) => {
    const length = (slice.share / 100) * CIRC;
    const gap = length > 4 ? 1.4 : 0;
    const arc = svgEl('circle', {
      class: 'alloc-slice',
      cx: 60, cy: 60, r: RADIUS,
      fill: 'none',
      'stroke-width': 17,
      'stroke-dasharray': `${Math.max(length - gap, 0.1)} ${CIRC - Math.max(length - gap, 0.1)}`,
      'stroke-dashoffset': -cursor,
      transform: 'rotate(-90 60 60)',
      tabindex: 0,
      role: 'button',
      'aria-label': `${slice.project.name} · ${fmtPct(slice.share)}`,
    });
    arc.style.stroke = slice.color;
    cursor += length;
    arc.addEventListener('pointerenter', () => activate(index));
    arc.addEventListener('click', () => activate(index));
    arc.addEventListener('focus', () => activate(index));
    return arc;
  });
  const svg = svgEl('svg', {
    class: 'alloc-donut', viewBox: '0 0 120 120', role: 'img',
    'aria-label': t('projects.cumulativeShare'),
  }, ...arcs, centerPct, centerLabel);

  const readoutLabel = el('p', { class: 'alloc-readout-label' });
  const readoutValue = el('p', { class: 'alloc-readout-value num' });
  const readoutAmount = el('p', { class: 'alloc-readout-amount num' });
  const readout = el('div', { class: 'alloc-readout', 'aria-live': 'polite' },
    readoutLabel, readoutValue, readoutAmount);

  const legendRows = slices.map((slice, index) => {
    const row = el('button', {
      type: 'button', class: 'alloc-legend-row',
      'aria-label': `${slice.project.name} · ${fmtPct(slice.share)}`,
    },
      el('span', { class: 'alloc-dot', 'aria-hidden': 'true' }),
      /* Round #45: each legend row carries the project's official mark
         (same projectMark source as the board), sized down by the
         scoped rule in style.css. */
      projectMark(slice.project, 28),
      el('span', { class: 'alloc-legend-label' }, slice.project.name),
      el('span', { class: 'alloc-legend-pct num' }, fmtPct(slice.share)),
    );
    row.querySelector('.alloc-dot').style.background = slice.color;
    row.addEventListener('pointerenter', () => activate(index));
    row.addEventListener('click', () => activate(index));
    row.addEventListener('focus', () => activate(index));
    return row;
  });

  function activate(index) {
    cumulativeState.donut = index;
    const slice = slices[index];
    arcs.forEach((arc, i) => {
      arc.style.opacity = i === index ? '1' : '0.32';
      arc.classList.toggle('is-active', i === index);
    });
    legendRows.forEach((row, i) => row.classList.toggle('is-active', i === index));
    centerPct.textContent = fmtPct(slice.share);
    centerLabel.textContent = SHORT_NAMES[slice.project.slug] || slice.project.name;
    readoutLabel.textContent = slice.project.name;
    readoutValue.textContent = fmtUsdExact(slice.project.revenueAllTime);
    readoutAmount.textContent = slice.project.firstDate
      ? `${fmtPct(slice.share)} · ${t('projects.sinceDate').replace('{date}', fmtAsOf(slice.project.firstDate))}`
      : fmtPct(slice.share);
  }

  /* Resting state: the centre carries the combined all-time total
     until a slice or legend row is picked. */
  centerPct.textContent = fmtUsd(total);
  centerLabel.textContent = t('projects.rangeAllTime');
  readoutLabel.textContent = t('projects.combined');
  readoutValue.textContent = fmtUsdExact(total);
  readoutAmount.textContent = '';
  if (cumulativeState.donut >= 0) {
    activate(Math.min(cumulativeState.donut, slices.length - 1));
  }

  return el('div', { class: 'alloc-block' },
    el('h3', { class: 'doc-subhead' }, t('projects.cumulativeShare')),
    el('div', { class: 'alloc-layout' },
      svg,
      el('div', { class: 'alloc-side' }, readout, el('div', { class: 'alloc-legend' }, ...legendRows)),
    ),
  );
}

function renderCumulative() {
  $('projectCumulativeTitle').textContent = t('projects.cumulativeRevenue');
  const host = $('projectCumulative');
  cumulativeWidth = host.clientWidth || 0;
  const rows = [...state.data.projects]
    .filter((project) => Number.isFinite(project.revenueAllTime))
    .sort((a, b) => b.revenueAllTime - a.revenueAllTime);
  if (!rows.length) {
    host.replaceChildren(el('p', { class: 'empty-state' }, t('common.unavailable')));
    return;
  }
  const total = rows.reduce((sum, project) => sum + project.revenueAllTime, 0);
  host.replaceChildren(
    cumulativeBarChart(rows, total),
    cumulativeDonut(rows, total),
  );
}

async function init() {
  try {
    const response = await fetch('/assets/data/projects-revenue.json', { headers: { accept: 'application/json' } });
    if (!response.ok) throw new Error(`Projects data HTTP ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data?.projects) || !data.projects.length) throw new Error('Projects payload malformed');
    state.data = data;
    renderKpis();
    renderBoardControls();
    renderBoard();
    renderCumulative();
    setStatus(t('projects.statusReady', 'Top 10 by revenue · 30 days'), 'ok');
  } catch (error) {
    console.error(error);
    setStatus(`${t('projects.revenueUnavailable')}: ${error.message}`, 'err');
    $('projectBoard').replaceChildren(el('p', { class: 'error' }, error.message));
    $('projectCumulative').replaceChildren(el('p', { class: 'error' }, error.message));
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

window.addEventListener('localechange', () => {
  if (!state.data) return;
  renderKpis();
  renderBoardControls();
  renderBoard();
  renderCumulative();
  setStatus(t('projects.statusReady', 'Top 10 by revenue · 30 days'), 'ok');
});

/* The bar labels' thinning depends on the panel width; rebuild the
   cumulative panel when that width actually changes (selections are
   kept in cumulativeState and restored by the builders). */
let resizeRaf = 0;
window.addEventListener('resize', () => {
  if (!state.data || resizeRaf) return;
  resizeRaf = requestAnimationFrame(() => {
    resizeRaf = 0;
    if (Math.abs(($('projectCumulative')?.clientWidth || 0) - cumulativeWidth) > 1) {
      renderCumulative();
    }
  });
});
