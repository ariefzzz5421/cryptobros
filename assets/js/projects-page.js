/* Projects index — the top 10 crypto projects by revenue, snapshotted
   from DeFiLlama's public fees API on the date stored in the data file.
   Revenue (dataType dailyRevenue) is what a protocol kept; fees
   (dataType dailyFees) are the gross that produced it. Every board row
   links to the project's own dashboard at /projects/<slug>/.

   Round #49: the page opens with the cumulative panel (the round-#44
   bar chart of each project's all-time revenue plus the share donut,
   from revenueAllTime with firstDate, the history series' first day);
   the old hero zone — H1, intro and the three 30-day KPI cards — is
   gone. Below the panel sits the board, whose timeframe dropdown now
   runs 30 days (the snapshot's revenue30d / fees30d), 3 months,
   1 year and 5 years (window sums baked from the daily series in
   projects-history.json; see windowDays in the snapshot for how many
   days each window actually summed) and All time (the baked
   revenueAllTime / feesAllTime — sums of each protocol's full daily
   series). The Earnings column is the round-#46 all-time bake and
   does not follow the timeframe. (The Platforms · 24h panel that sat
   below the board moved to /launchpads/ in round #43.) */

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

/* The timeframe dropdown (v8 §7.1 compact Select, Calendar glyph):
   30 days is the snapshot view; 3 months / 1 year / 5 years re-base
   the board on the window sums baked from the daily history series;
   All time uses the baked all-time totals. It lives in the panel
   head, above the table. */
function renderBoardControls() {
  const select = el('select', { class: 'month-select', 'aria-label': t('projects.boardRangeAria') });
  select.append(
    el('option', { value: '30d' }, t('projects.range30d')),
    el('option', { value: '90d' }, t('projects.range90d')),
    el('option', { value: '1y' }, t('projects.range1y')),
    el('option', { value: '5y' }, t('projects.range5y')),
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

/* The board's timeframes: which snapshot fields carry a range's
   revenue/fees and which i18n keys label it. The 90d / 1y / 5y sums
   were baked from the daily history series (round #49); 'all' is the
   full-series bake. Earnings is not in this map — that column is the
   all-time bake in every range. */
const RANGE_FIELDS = {
  '30d': { revenue: 'revenue30d', fees: 'fees30d' },
  '90d': { revenue: 'revenue90d', fees: 'fees90d' },
  '1y': { revenue: 'revenue1y', fees: 'fees1y' },
  '5y': { revenue: 'revenue5y', fees: 'fees5y' },
  'all': { revenue: 'revenueAllTime', fees: 'feesAllTime' },
};
const RANGE_KEYS = {
  '30d': { title: 'projects.boardTitle30d', revenue: 'projects.revenue30d', fees: 'projects.fees30d', aria: 'projects.boardAria' },
  '90d': { title: 'projects.boardTitle90d', revenue: 'projects.revenue90d', fees: 'projects.fees90d', aria: 'projects.boardAria90d' },
  '1y': { title: 'projects.boardTitle1y', revenue: 'projects.revenue1y', fees: 'projects.fees1y', aria: 'projects.boardAria1y' },
  '5y': { title: 'projects.boardTitle5y', revenue: 'projects.revenue5y', fees: 'projects.fees5y', aria: 'projects.boardAria5y' },
  'all': { title: 'projects.boardTitleAllTime', revenue: 'projects.revenueAllTime', fees: 'projects.feesAllTime', aria: 'projects.boardAriaAllTime' },
};

/* One table at every width, inside the shared .table-scroll: the
   table carries a min-width and nowrap headers (see .projects-table),
   so on a phone it swipes sideways instead of squeezing its columns
   into each other — the Revenue and Share headers can never collide
   again, and no column folds away. The whole row links to the detail
   page. Rows re-sort by the active timeframe's revenue; in 30-day
   mode that reproduces the snapshot order exactly. The Earnings
   column is the round-#46 all-time figure in every timeframe (Tether
   keeps its ≥ qualifier, exactly as the detail KPI renders it); the
   three projects with no defensible figure show —. */
function renderBoard() {
  const fields = RANGE_FIELDS[state.range] || RANGE_FIELDS['30d'];
  const keys = RANGE_KEYS[state.range] || RANGE_KEYS['30d'];
  const revenueOf = (project) => project[fields.revenue];
  const feesOf = (project) => project[fields.fees];
  const projects = [...state.data.projects]
    .sort((a, b) => (revenueOf(b) ?? -Infinity) - (revenueOf(a) ?? -Infinity));
  const combined = projects.reduce((sum, project) => sum + (revenueOf(project) || 0), 0);
  const detailHref = (project) => `/projects/${project.slug}/`;

  $('projectBoardTitle').textContent = t(keys.title);

  const table = el('table', { class: 'data-table neobank-table projects-table' });
  table.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, '#'),
    el('th', { scope: 'col' }, t('projects.project', 'Project')),
    el('th', { class: 'r', scope: 'col' }, t(keys.revenue, 'Revenue')),
    el('th', { class: 'r', scope: 'col' }, t(keys.fees, 'Fees')),
    el('th', { class: 'r', scope: 'col' }, t('projects.earnings', 'Earnings')),
    el('th', { class: 'r', scope: 'col' }, t('table.share', 'Share')),
  )));
  const body = el('tbody');
  projects.forEach((project, index) => {
    const revenue = revenueOf(project);
    const fees = feesOf(project);
    const earnings = project.earningsAllTime;
    const row = el('tr', { class: 'clickable' },
      el('td', { class: 'muted num' }, String(index + 1)),
      el('td', {}, el('span', { class: 'neobank-name-cell' },
        projectMark(project, 28),
        el('a', { class: 'nft-name-link', href: detailHref(project) }, project.name),
      )),
      el('td', { class: 'r num' }, revenue != null ? fmtUsdExact(revenue) : '—'),
      el('td', { class: 'r num' }, fees != null ? fmtUsdExact(fees) : '—'),
      el('td', { class: 'r num' }, earnings?.value != null
        ? `${earnings.qualifier === 'at least' ? '≥' : ''}${fmtUsdExact(earnings.value)}`
        : '—'),
      el('td', { class: 'r num' }, revenue != null ? fmtPct((revenue / combined) * 100) : '—'),
    );
    row.addEventListener('click', (event) => {
      if (event.target.closest('a')) return;
      window.location.href = detailHref(project);
    });
    body.append(row);
  });
  table.append(body);

  $('projectBoard').replaceChildren(tableScroll(table, t(keys.aria)));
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

const cumulativeState = { bar: 0, donut: -1, zoom: null };
let cumulativeWidth = 0;
/* The bar chart's current zoom applier, registered by its builder so
   renderCumulative can re-run it once the rebuilt panel is attached
   (a detached stage has no width to lay labels out against). */
let cumulativeApplyZoom = null;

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

/* Bar x labels under pan/zoom (round #46): a label is placed only
   when its box — centred on its band, clamped inside the stage —
   clears the previously placed box in its row by 4px (the yearly
   chart's min-gap discipline), dropping to a second staggered row
   before it is ever dropped entirely, so two painted labels can
   never touch. At the full 10-bar span some labels still yield; in
   a zoomed window every in-window label fits across the two rows. */

/* The cumulative bar chart (Pattern A mechanics, reworked in round
   #46 per akk's annotated screenshot). The readout is now a simple
   earnings header: logo + name on the first row, the cumulative
   revenue as the big headline stat directly below it (a v12 speed
   counter whose element persists across selections within one
   build), and Share + since as a secondary stat row under the value.
   No per-bar value labels — the header carries the values.

   The bars pan and zoom on the yearly airdrop chart's model (round
   #41) ported to DOM bands: the domain is [0, rows] in band
   coordinates, cumulativeState.zoom is null at the full domain or a
   { z0, z1 } window clamped to [3 bands, full]; the track is sized
   and translated so band i's centre lands at (i + 0.5 − z0) pitches,
   and the stage clips it. Bar heights stay scaled against the GLOBAL
   max x 1.2 (>=18% headroom) at any zoom, so panning never rescales
   a bar. Each column carries the project's mark above its name
   under the bar; icon + label are part of the column's hit area.

   Round #48: on phone widths (panel under 560px — the same
   container-width breakpoint round #47 set for the airdrop chart;
   this chart had no phone threshold of its own) the meta under
   each bar is the project mark alone. The name text is what
   collided and staggered down into the donut panel on akk's phone,
   and the selected project's name already rides the earnings
   header above; the column button keeps the full name as its
   aria-label/title instead. */
function cumulativeBarChart(rows, total, phone = false) {
  const count = rows.length;
  const max = Math.max(...rows.map((project) => project.revenueAllTime));
  const header = el('div', { class: 'cum-head' });
  const cumulativeValueEl = el('strong', { class: 'num' });
  const columns = [];
  const nameEls = [];
  const labels = rows.map((project) => SHORT_NAMES[project.slug] || project.name.split(/\s+/)[0]);

  const select = (index) => {
    cumulativeState.bar = index;
    columns.forEach((column, i) => column.classList.toggle('is-active', i === index));
    const project = rows[index];
    setSpeedValue(cumulativeValueEl, fmtUsdExact(project.revenueAllTime));
    header.replaceChildren(
      el('div', { class: 'cum-head-id' },
        projectMark(project, 40),
        el('strong', { class: 'cum-head-name' }, project.name)),
      el('div', { class: 'cum-head-value' }, cumulativeValueEl),
      el('div', { class: 'cum-head-sub' },
        readoutStat(t('table.share'), fmtPct((project.revenueAllTime / total) * 100)),
        project.firstDate
          ? el('span', { class: 'cum-since' },
            t('projects.sinceDate').replace('{date}', fmtAsOf(project.firstDate)))
          : null),
    );
  };

  /* --- Pan + zoom state, the airdrop chart's band model. The
     gesture state lives in this closure, and the window itself in
     cumulativeState, so a rebuild (locale, resize) keeps the zoom. */
  const MIN_ZOOM_BANDS = 3;
  const pointers = new Map();
  let gesture = null;
  let suppressClick = false;
  let applyQueued = false;
  const zoomSpan = () => (cumulativeState.zoom
    ? cumulativeState.zoom.z1 - cumulativeState.zoom.z0 : count);
  const zoomZ0 = () => (cumulativeState.zoom ? cumulativeState.zoom.z0 : 0);
  const setZoom = (start, span) => {
    const clampedSpan = Math.min(Math.max(span, Math.min(MIN_ZOOM_BANDS, count)), count);
    const clampedStart = Math.min(Math.max(start, 0), count - clampedSpan);
    cumulativeState.zoom = clampedSpan >= count
      ? null
      : { z0: clampedStart, z1: clampedStart + clampedSpan };
  };

  const stage = el('div', { class: `cum-stage pz-stage${phone ? ' is-phone' : ''}` });
  const track = el('div', { class: 'cum-track' });
  rows.forEach((project, index) => {
    const nameEl = el('span', { class: 'lp-bar-name cum-bar-name' }, labels[index]);
    nameEls.push(nameEl);
    const column = el('button', {
      type: 'button', class: 'lp-bar-col cum-col',
      /* Phone mode hides the painted name (see the .is-phone rules),
         so the button carries the full project name itself. */
      ...(phone ? { 'aria-label': project.name, title: project.name } : {}),
      onclick: () => { if (!suppressClick) select(index); },
    },
      el('span', { class: 'lp-bar' },
        el('i', { style: { height: `${(project.revenueAllTime / (max * 1.2)) * 100}%` } })),
      el('span', { class: 'cum-bar-meta' },
        el('span', { class: 'cum-bar-icon' }, projectMark(project, 28)),
        nameEl),
    );
    columns.push(column);
    track.append(column);
  });
  stage.append(track);

  /* Label placement for the current window: see the note above
     labelWidth. LABEL_STEP is the name's line box (12px at 1.25). */
  const LABEL_STEP = 15;
  const layoutLabels = (width, span, z0) => {
    /* Phone mode paints no names at all (the .is-phone CSS hides
       them), so there is nothing to stagger. */
    if (phone) return;
    const pitch = width / span;
    const rowsRight = [-Infinity, -Infinity];
    nameEls.forEach((nameEl, index) => {
      const cx = (index + 0.5 - z0) * pitch;
      if (!(cx > -pitch / 2 && cx < width + pitch / 2)) {
        nameEl.style.visibility = 'hidden';
        return;
      }
      /* +6px over the canvas measure, so a slightly wider real
         render still honours the 4px clearance the pass promises. */
      const w = labelWidth(labels[index]) + 6;
      const left = Math.min(Math.max(cx - w / 2, 0), Math.max(width - w, 0));
      let placedRow = -1;
      for (let row = 0; row < 2; row += 1) {
        if (left >= rowsRight[row] + 4) { placedRow = row; break; }
      }
      if (placedRow < 0) {
        nameEl.style.visibility = 'hidden';
        return;
      }
      rowsRight[placedRow] = left + w;
      nameEl.style.visibility = '';
      nameEl.style.transform = `translate(${(left + w / 2 - cx).toFixed(1)}px, ${placedRow * LABEL_STEP}px)`;
    });
  };

  const applyZoom = () => {
    const span = zoomSpan();
    const z0 = zoomZ0();
    track.style.width = `${(count / span) * 100}%`;
    track.style.transform = `translateX(${-(z0 / count) * 100}%)`;
    const width = stage.clientWidth || 0;
    if (width > 0) layoutLabels(width, span, z0);
  };
  const scheduleApply = () => {
    if (applyQueued) return;
    applyQueued = true;
    requestAnimationFrame(() => { applyQueued = false; applyZoom(); });
  };
  cumulativeApplyZoom = applyZoom;

  /* Gestures, mirroring the airdrop chart: pointer capture rides on
     the pressed element itself, so a tap still delivers its click to
     the column button; a drag past the 4px threshold pans instead,
     and the click it ends with is suppressed. The stage carries
     touch-action: pan-y (see .cum-stage), so vertical gestures keep
     scrolling the page while horizontal ones pan. */
  const coordAtClientX = (clientX) => {
    const box = stage.getBoundingClientRect();
    return zoomZ0() + (((clientX - box.left) / box.width) * zoomSpan());
  };
  stage.addEventListener('pointerdown', (event) => {
    try { event.target.setPointerCapture?.(event.pointerId); } catch { /* older engines */ }
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 1) {
      gesture = { moved: false, winZ0: zoomZ0(), span: zoomSpan(), x0: event.clientX };
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      gesture = {
        pinch: true,
        moved: true,
        dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        span: zoomSpan(),
        midCoord: coordAtClientX((a.x + b.x) / 2),
      };
      stage.classList.add('is-dragging');
    }
  });
  stage.addEventListener('pointermove', (event) => {
    if (pointers.has(event.pointerId)) {
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }
    if (gesture?.pinch && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const newSpan = gesture.span * (gesture.dist / dist);
      const box = stage.getBoundingClientRect();
      const frac = Math.min(Math.max(((a.x + b.x) / 2 - box.left) / box.width, 0), 1);
      setZoom(gesture.midCoord - frac * newSpan, newSpan);
      scheduleApply();
      return;
    }
    if (gesture && !gesture.pinch && pointers.size === 1) {
      const dx = event.clientX - gesture.x0;
      if (Math.abs(dx) > 4) gesture.moved = true;
      if (gesture.moved) {
        stage.classList.add('is-dragging');
        const box = stage.getBoundingClientRect();
        const dCoord = -((dx / box.width) * gesture.span);
        setZoom(gesture.winZ0 + dCoord, gesture.span);
        scheduleApply();
      }
    }
  });
  const endPointer = (event) => {
    const finished = gesture;
    pointers.delete(event.pointerId);
    if (pointers.size === 1 && finished?.pinch) {
      /* One finger lifted mid-pinch: the remaining finger keeps
         panning, re-anchored on the current window. */
      const [remaining] = [...pointers.values()];
      gesture = { moved: true, winZ0: zoomZ0(), span: zoomSpan(), x0: remaining.x };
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
  stage.addEventListener('pointerup', endPointer);
  stage.addEventListener('pointercancel', endPointer);
  stage.addEventListener('wheel', (event) => {
    event.preventDefault();
    const box = stage.getBoundingClientRect();
    const frac = Math.min(Math.max((event.clientX - box.left) / box.width, 0), 1);
    const centreCoord = zoomZ0() + frac * zoomSpan();
    const newSpan = zoomSpan() * Math.exp(event.deltaY * 0.0015);
    setZoom(centreCoord - frac * newSpan, newSpan);
    scheduleApply();
  }, { passive: false });
  stage.addEventListener('dblclick', () => {
    if (!cumulativeState.zoom) return;
    cumulativeState.zoom = null;
    applyZoom();
  });

  select(Math.min(cumulativeState.bar, count - 1));
  applyZoom();
  return el('div', {}, header, stage);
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
  /* Phone mode below 560px of panel width (round #48; the resize
     listener below rebuilds on any width change, so crossing the
     breakpoint re-renders in the right mode). */
  const phone = cumulativeWidth > 0 && cumulativeWidth < 560;
  host.replaceChildren(
    cumulativeBarChart(rows, total, phone),
    cumulativeDonut(rows, total),
  );
  /* The chart was built detached, so its stage had no width for the
     label layout; re-apply the zoom now that it is in the document. */
  requestAnimationFrame(() => cumulativeApplyZoom?.());
}

async function init() {
  try {
    const response = await fetch('/assets/data/projects-revenue.json', { headers: { accept: 'application/json' } });
    if (!response.ok) throw new Error(`Projects data HTTP ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data?.projects) || !data.projects.length) throw new Error('Projects payload malformed');
    state.data = data;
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
  renderBoardControls();
  renderBoard();
  renderCumulative();
  setStatus(t('projects.statusReady', 'Top 10 by revenue · 30 days'), 'ok');
});

/* The bar labels' layout depends on the panel width; rebuild the
   cumulative panel when that width actually changes (the selection
   and the zoom window are kept in cumulativeState and restored by
   the builders). */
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
