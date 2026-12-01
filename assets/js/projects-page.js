/* Projects index — the top 10 crypto projects by revenue, snapshotted
   from DeFiLlama's public fees API on the date stored in the data file.
   Revenue (dataType dailyRevenue) is what a protocol kept; fees
   (dataType dailyFees) are the gross that produced it. Every row and
   card links to the project's own dashboard at /projects/<slug>/. */

import { el } from './utils.js';
import { t, localeTag } from './i18n.js';
import { tableScroll } from './ranking-board.js';

const $ = (id) => document.getElementById(id);
const state = { data: null };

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
  $('updatedAt').textContent = t('projects.snapshotLine').replace('{date}', fmtAsOf(state.data.asOf));
}

/* One neat table at every width — the same call the airdrop ranking
   made in round #14. Rank · Project · Revenue · Share stay on a phone;
   Fees folds away under 40rem instead of scrolling sideways, so no
   project name ever truncates. The whole row links to the detail page. */
function renderBoard() {
  const projects = state.data.projects;
  const combined = projects.reduce((sum, project) => sum + (project.revenue30d || 0), 0);
  const detailHref = (project) => `/projects/${project.slug}/`;

  const table = el('table', { class: 'data-table neobank-table projects-table' });
  table.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, '#'),
    el('th', { scope: 'col' }, t('projects.project', 'Project')),
    el('th', { class: 'r', scope: 'col' }, t('projects.revenue30d', 'Revenue · 30d')),
    el('th', { class: 'r col-fees', scope: 'col' }, t('projects.fees30d', 'Fees · 30d')),
    el('th', { class: 'r', scope: 'col' }, t('table.share', 'Share')),
  )));
  const body = el('tbody');
  projects.forEach((project) => {
    const row = el('tr', { class: 'clickable' },
      el('td', { class: 'muted num' }, String(project.rank)),
      el('td', {}, el('span', { class: 'neobank-name-cell' },
        projectMark(project, 28),
        el('a', { class: 'nft-name-link', href: detailHref(project) }, project.name),
      )),
      el('td', { class: 'r num' }, fmtUsdExact(project.revenue30d)),
      el('td', { class: 'r num col-fees' }, project.fees30d != null ? fmtUsdExact(project.fees30d) : '—'),
      el('td', { class: 'r num' }, fmtPct((project.revenue30d / combined) * 100)),
    );
    row.addEventListener('click', (event) => {
      if (event.target.closest('a')) return;
      window.location.href = detailHref(project);
    });
    body.append(row);
  });
  table.append(body);

  $('projectBoard').replaceChildren(tableScroll(table, t('projects.boardAria')));
}

async function init() {
  try {
    const response = await fetch('/assets/data/projects-revenue.json', { headers: { accept: 'application/json' } });
    if (!response.ok) throw new Error(`Projects data HTTP ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data?.projects) || !data.projects.length) throw new Error('Projects payload malformed');
    state.data = data;
    renderKpis();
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
  renderBoard();
  setStatus(t('projects.statusReady', 'Top 10 by revenue · 30 days'), 'ok');
});
