import { fmtUsd, el } from './utils.js';
import { setSpeedValue } from './speed-counter.js';
import { t, localeTag } from './i18n.js';
import { tableScroll } from './ranking-board.js';
import { chainIcon } from './chain-icons.js';
import { launchpadSlug, launchpadVolume, launchpadCumulative, launchpadCompany, LAUNCHPAD_CUMULATIVE } from './launchpad-extra.js';

const $ = (id) => document.getElementById(id);

/* Pages no longer render a status bar (the readiness line lives in the
   backend now); the machinery stays, it just no-ops without one. */
function setStatus(text, kind = 'busy') {
  const textEl = $('statusText');
  const dotEl = $('statusDot');
  if (!textEl || !dotEl) return;
  textEl.textContent = text;
  dotEl.className = `dot ${kind}`;
}

function fmtDate(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return iso || '—';
  return new Intl.DateTimeFormat(localeTag(), {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(`${iso}T00:00:00Z`));
}

/* Round #51: the cumulative chart renders entirely from the baked
   snapshots in launchpad-extra.js — one bar per LAUNCHPAD_CUMULATIVE
   entry (Virtuals included), so the chart is complete before the
   live payload arrives and a payload failure can no longer empty
   it. The payload only enriches the readout: the Volume 30d /
   Revenue 30d stats ride along when the selected launchpad is
   present in it; an absent platform shows cumulative + since only,
   never an invented 30d figure. Identity (name, logo, icon chain)
   comes from LAUNCHPAD_COMPANY, the same baked record the company
   board renders from.

   The readout is the /projects/ earnings-header shape (round #46):
   identity row (mark + name), the cumulative revenue as the
   headline stat directly below it (the persistent v12 speed
   counter), then a sub-row carrying the chain mark beside the
   since line, and the 30d stats as their own row under that.

   The bars pan and zoom on the /projects/ cumulative chart's
   band-coordinate model: the domain is [0, rows] in band
   coordinates, lpChartState.zoom is null at the full domain or a
   { z0, z1 } window clamped to [3 bands, full]; the track is sized
   and translated so band i's centre lands at (i + 0.5 − z0)
   pitches, and the stage clips it. Bar heights stay scaled
   against the GLOBAL max x 1.2 (>=18% headroom) at any zoom, so
   panning never rescales a bar. Each column's meta carries the
   launchpad's own mark above its name; the label pass staggers
   names over two rows and hides what cannot fit rather than
   letting two labels touch. */
const lpChartState = { selected: 0, zoom: null };
/* The chart's current zoom applier, registered by its builder so
   renderChart can re-run it once a rebuilt chart is attached (a
   detached stage has no width to lay labels out against). */
let lpApplyZoom = null;

const LP_SHORT_LABELS = { virtuals: 'Virtuals' };

let lpMeasureCtx = null;
function lpLabelWidth(text) {
  if (!lpMeasureCtx) lpMeasureCtx = document.createElement('canvas').getContext('2d');
  lpMeasureCtx.font = '12px Inter, sans-serif';
  return lpMeasureCtx.measureText(text).width + 2;
}

function launchpadMark(company, className) {
  return el('img', {
    class: className, src: company.logo, alt: '',
    loading: 'lazy', decoding: 'async',
    onerror: (event) => { event.currentTarget.src = '/assets/img/brand/crypto-bros-hex.svg'; },
  });
}
function readoutStat(label, value, sub = '') {
  return el('div', { class: 'lp-readout-stat' },
    el('small', {}, label),
    /* A pre-built element (the cumulative speed counter) is used
       as-is; plain strings get a fresh strong. */
    value instanceof Node ? value : el('strong', { class: 'num' }, value),
    sub ? el('small', {}, sub) : null,
  );
}

function launchpadChart(payloadById) {
  const rows = Object.keys(LAUNCHPAD_CUMULATIVE)
    .map((id) => ({
      id,
      company: launchpadCompany(id),
      cumulative: launchpadCumulative(id),
      payload: payloadById.get(id) || null,
    }))
    .filter((row) => row.company && row.cumulative)
    .sort((a, b) => b.cumulative.revenueAllTime - a.cumulative.revenueAllTime);
  if (!rows.length) return el('p', { class: 'empty-state' }, t('common.unavailable'));
  const count = rows.length;
  const max = Math.max(...rows.map((row) => row.cumulative.revenueAllTime));

  const header = el('div', { class: 'lp-head' });
  /* v12 §6.3: the cumulative revenue figure is a speed counter. Its
     element persists across selections within one build (re-inserted
     by every readout rebuild), so the reels roll from the previous
     launchpad's total. */
  const cumulativeValueEl = el('strong', { class: 'num' });
  const columns = [];
  const nameEls = [];
  const labels = rows.map((row) => LP_SHORT_LABELS[row.id] || row.company.name);

  const select = (index) => {
    lpChartState.selected = index;
    columns.forEach((column, i) => column.classList.toggle('is-active', i === index));
    const row = rows[index];
    const volume = launchpadVolume(row.id);
    setSpeedValue(cumulativeValueEl, fmtUsd(row.cumulative.revenueAllTime));
    /* Filter null children: replaceChildren(null) prints literal "null". */
    header.replaceChildren(...[
      el('div', { class: 'lp-head-id' },
        launchpadMark(row.company, 'lp-head-mark'),
        el('strong', { class: 'lp-head-name' }, row.company.name)),
      el('div', { class: 'lp-head-value' }, cumulativeValueEl),
      el('div', { class: 'lp-head-sub' },
        chainIcon(row.company.iconChain, { size: 16 }),
        el('span', { class: 'lp-since' },
          t('projects.sinceDate').replace('{date}', fmtDate(row.cumulative.firstDate)))),
      /* The 30d stats exist only when the live payload carries this
         launchpad; the baked volume snapshot rides the same row.
         Without the payload the readout is cumulative + since. */
      row.payload
        ? el('div', { class: 'lp-head-stats' },
          readoutStat(t('lp.volume30d'), volume ? fmtUsd(volume.volume30dUsd) : '—'),
          readoutStat(t('projects.revenue30d'), fmtUsd(row.payload.metrics.revenue30d)))
        : null,
      ].filter(Boolean));
  };

  /* --- Pan + zoom state, the /projects/ chart's band model. The
     gesture state lives in this closure, and the window itself in
     lpChartState, so a rebuild (payload arrival, locale) keeps it. */
  const MIN_ZOOM_BANDS = 3;
  const pointers = new Map();
  let gesture = null;
  let suppressClick = false;
  let applyQueued = false;
  const zoomSpan = () => (lpChartState.zoom
    ? lpChartState.zoom.z1 - lpChartState.zoom.z0 : count);
  const zoomZ0 = () => (lpChartState.zoom ? lpChartState.zoom.z0 : 0);
  const setZoom = (start, span) => {
    const clampedSpan = Math.min(Math.max(span, Math.min(MIN_ZOOM_BANDS, count)), count);
    const clampedStart = Math.min(Math.max(start, 0), count - clampedSpan);
    lpChartState.zoom = clampedSpan >= count
      ? null
      : { z0: clampedStart, z1: clampedStart + clampedSpan };
  };

  const stage = el('div', { class: 'lp-stage pz-stage' });
  const track = el('div', { class: 'lp-track' });
  rows.forEach((row, index) => {
    const nameEl = el('span', { class: 'lp-bar-name lp-col-name' }, labels[index]);
    nameEls.push(nameEl);
    const column = el('button', {
      type: 'button', class: 'lp-bar-col lp-col',
      onclick: () => { if (!suppressClick) select(index); },
    },
      el('span', { class: 'lp-bar' },
        el('i', { style: { height: `${(row.cumulative.revenueAllTime / (max * 1.2)) * 100}%` } })),
      el('span', { class: 'lp-bar-meta' },
        el('span', { class: 'lp-bar-icon' }, launchpadMark(row.company, 'lp-bar-mark')),
        nameEl),
    );
    columns.push(column);
    track.append(column);
  });
  stage.append(track);

  /* Label placement for the current window, the /projects/ pass: a
     label is placed only when its box — centred on its band,
     clamped inside the stage — clears the previously placed box in
     its row by 4px, dropping to a second staggered row before it is
     ever dropped entirely, so two painted labels can never touch. */
  const LABEL_STEP = 15;
  const layoutLabels = (width, span, z0) => {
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
      const w = lpLabelWidth(labels[index]) + 6;
      const left = Math.min(Math.max(cx - w / 2, 0), Math.max(width - w, 0));
      let placedRow = -1;
      for (let r = 0; r < 2; r += 1) {
        if (left >= rowsRight[r] + 4) { placedRow = r; break; }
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
  lpApplyZoom = applyZoom;

  /* Gestures, mirroring the /projects/ chart: pointer capture rides
     on the pressed element itself, so a tap still delivers its click
     to the column button; a drag past the 4px threshold pans
     instead, and the click it ends with is suppressed. The stage
     carries touch-action: pan-y (see .lp-stage), so vertical
     gestures keep scrolling the page while horizontal ones pan. */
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
    if (!lpChartState.zoom) return;
    lpChartState.zoom = null;
    applyZoom();
  });

  select(Math.min(lpChartState.selected, count - 1));
  applyZoom();
  return el('div', {}, header, stage);
}

/* Round #43: the ranking is a company board, rendered entirely from
   the baked snapshots in launchpad-extra.js — identity, founding
   year and runners from LAUNCHPAD_COMPANY, the money column from
   LAUNCHPAD_CUMULATIVE — so all six launchpads with a cumulative
   figure appear (Virtuals included) whether or not the live payload
   carries them, and no warning/note prose rides in the name cell.
   One table at every width inside the shared scroll region. */
function companyBoard() {
  const rows = Object.keys(LAUNCHPAD_CUMULATIVE)
    .map((id) => ({ id, company: launchpadCompany(id), cumulative: launchpadCumulative(id) }))
    .filter((row) => row.company && row.cumulative)
    .sort((a, b) => b.cumulative.revenueAllTime - a.cumulative.revenueAllTime);
  const table = el('table', { class: 'data-table launchpad-table' });
  table.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, '#'),
    el('th', { scope: 'col' }, t('lp.launchpad')),
    el('th', { scope: 'col' }, t('pay.founded')),
    el('th', { scope: 'col' }, t('lp.founder')),
    el('th', { class: 'r', scope: 'col' }, t('projects.cumulativeRevenue')),
  )));
  const body = el('tbody');
  rows.forEach((row, index) => {
    const chainIco = chainIcon(row.company.iconChain, { size: 18 });
    chainIco.classList.add('lp-chain-ico');
    body.append(el('tr', {},
      el('td', { class: 'muted num' }, String(index + 1).padStart(2, '0')),
      el('td', {}, el('span', { class: 'lp-name-cell' },
        el('img', {
          class: 'row-logo', src: row.company.logo, alt: t('lp.logoAlt').replace('{name}', row.company.name),
          width: '30', height: '30', loading: 'lazy', decoding: 'async',
          onerror: (event) => { event.currentTarget.src = '/assets/img/brand/crypto-bros-hex.svg'; },
        }),
        el('a', { class: 'launchpad-token-link', href: `/launchpads/${launchpadSlug(row.company.name)}/` }, row.company.name),
        chainIco,
      )),
      el('td', { class: 'num' }, row.company.founded),
      el('td', { class: 'lp-founder' }, row.company.runners),
      el('td', { class: 'r num' }, fmtUsd(row.cumulative.revenueAllTime)),
    ));
  });
  table.append(body);
  return el('div', { class: 'panel launchpad-table-panel' },
    tableScroll(table, t('lp.launchpad')));
}

function renderCompanyBoard() {
  $('launchpadRanking').replaceChildren(companyBoard());
}

/* Platforms · 24h — moved here from /projects/ in round #43. Same
   data flow as before the move: the sentiment resource of the market
   API, rows sorted by 24h revenue, values the payload does not carry
   render as —, never estimated. One table at every width (round #27
   design): Momentum rides as a signed, coloured sub-line under the
   platform name, so the table runs four columns — Rank · Platform ·
   Volume · Revenue. An empty or failed payload renders one row
   spanning all four. */
let platformsData = null;

function platformsTable(rows) {
  const table = el('table', { class: 'data-table platforms-table' });
  table.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, '#'),
    el('th', { scope: 'col' }, t('projects.platform')),
    el('th', { class: 'r', scope: 'col' }, t('common.volume24h')),
    el('th', { class: 'r', scope: 'col' }, t('projects.revenue24h')),
  )));
  const body = el('tbody');
  if (!rows.length) {
    body.append(el('tr', {},
      el('td', { class: 'platforms-empty', colspan: '4' }, t('common.unavailable')),
    ));
  }
  rows.forEach((row, index) => body.append(el('tr', {},
    el('td', { class: 'muted num' }, String(index + 1)),
    el('td', {},
      el('span', { class: 'coin-cell' },
        el('img', { class: 'row-logo', src: row.logo, alt: '', width: '24', height: '24', loading: 'lazy', decoding: 'async' }),
        el('span', {},
          el('strong', {}, row.name),
          row.momentum?.label
            ? el('small', {}, `${t('projects.momentum')} `,
              el('span', { class: `num ${row.momentum.score >= 0 ? 'up' : 'down'}` }, row.momentum.label))
            : null,
        ),
      ),
    ),
    el('td', { class: 'r num' }, Number.isFinite(row.volume?.total24h) ? fmtUsd(row.volume.total24h) : '—'),
    el('td', { class: 'r num' }, Number.isFinite(row.revenue?.total24h) ? fmtUsd(row.revenue.total24h) : '—'),
  )));
  table.append(body);
  return table;
}

function renderPlatforms() {
  const rows = [...(platformsData?.platforms || [])]
    .sort((a, b) => (b.revenue?.total24h ?? -1) - (a.revenue?.total24h ?? -1));
  $('platformBoard').replaceChildren(tableScroll(platformsTable(rows),
    t('projects.platformsAria')));
}

async function loadPlatforms() {
  try {
    const response = await fetch(`/api/market/?resource=sentiment&t=${Math.floor(Date.now() / 10_000)}`);
    if (!response.ok) throw new Error(`Backend HTTP ${response.status}`);
    const payload = await response.json();
    if (!payload?.ok) throw new Error(payload?.error || 'Data is unavailable');
    platformsData = payload;
    renderPlatforms();
  } catch (error) {
    console.error(error);
    $('platformBoard').replaceChildren(tableScroll(platformsTable([]),
      t('projects.platformsAria')));
  }
}

/* The last payload is kept so a locale switch re-renders the whole
   page from the same data — no refetch, no string left behind. The
   chart itself is baked (round #51): it renders at init with no
   payload at all, and the payload only adds its 30d stats to the
   readout when it lands. */
let lastData = null;

function renderChart() {
  const payloadById = new Map((lastData?.launchpads || []).map((lp) => [lp.id, lp]));
  $('launchpadChart').replaceChildren(launchpadChart(payloadById));
  /* A detached stage has no width to lay labels out against; re-run
     the zoom applier once the rebuilt chart is attached. */
  requestAnimationFrame(() => lpApplyZoom?.());
}

function render(data) {
  lastData = data;
  renderChart();
  $('launchpadMethod').textContent = data.methodology;
  setStatus(data.partial ? t('lp.statusReadyPartial') : t('lp.statusReady'), data.partial ? 'busy' : 'ok');
}

async function load() {
  setStatus(t('lp.statusLoading'), 'busy');
  const response = await fetch('/api/market/?resource=launchpads', { headers: { accept: 'application/json' } });
  if (!response.ok) throw new Error(`Backend HTTP ${response.status}`);
  const payload = await response.json();
  if (!payload?.ok) throw new Error(payload?.error || t('lp.statusUnavailable'));
  render(payload);
}

function init() {
  /* The company board, the platforms panel and (round #51) the
     cumulative chart do not depend on the launchpads payload: all
     three render from baked data or their own fetch. The payload
     below only enriches the chart's readout when it lands. */
  renderCompanyBoard();
  renderChart();
  loadPlatforms();
  load().catch((error) => {
    console.error(error);
    setStatus(t('lp.statusUnavailable'), 'err');
    /* The chart stays: it is baked data, shown in full — its
       readout simply carries no 30d stats. */
  });
}

window.addEventListener('localechange', () => {
  renderCompanyBoard();
  $('platformsTitle').textContent = t('projects.platformsTitle');
  if (platformsData) renderPlatforms();
  renderChart();
});

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
