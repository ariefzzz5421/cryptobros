/* Projects index — the top 10 crypto projects by revenue, snapshotted
   from DeFiLlama's public fees API on the date stored in the data file.
   Revenue (dataType dailyRevenue) is what a protocol kept; fees
   (dataType dailyFees) are the gross that produced it. Every row and
   card links to the project's own dashboard at /projects/<slug>/.

   The board carries a timeframe dropdown: 30 days (the snapshot's
   revenue30d / fees30d) or All time (the baked revenueAllTime /
   feesAllTime — sums of each protocol's full daily series). The stat
   cards above the board stay 30-day in both modes; they are labelled
   30D and never re-based. (The Platforms · 24h panel that sat below
   the board moved to /launchpads/ in round #43.) */

import { el } from './utils.js';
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
    setStatus(t('projects.statusReady', 'Top 10 by revenue · 30 days'), 'ok');
  } catch (error) {
    console.error(error);
    setStatus(`${t('projects.revenueUnavailable')}: ${error.message}`, 'err');
    $('projectBoard').replaceChildren(el('p', { class: 'error' }, error.message));
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

window.addEventListener('localechange', () => {
  if (!state.data) return;
  renderKpis();
  renderBoardControls();
  renderBoard();
  setStatus(t('projects.statusReady', 'Top 10 by revenue · 30 days'), 'ok');
});
