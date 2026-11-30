/* Projects index — the top 10 crypto projects by revenue, snapshotted
   from DeFiLlama's public fees API on the date stored in the data file.
   Revenue (dataType dailyRevenue) is what a protocol kept; fees
   (dataType dailyFees) are the gross that produced it. Every row and
   card links to the project's own dashboard at /projects/<slug>/. */

import { el } from './utils.js';
import { t, localeTag } from './i18n.js';
import { rankBoard, rankCard } from './ranking-board.js';
import { chainChips } from './chain-icons.js';

const $ = (id) => document.getElementById(id);
const state = { data: null };

function setStatus(text, kind = 'busy') {
  $('statusText').textContent = text;
  $('statusDot').className = `dot ${kind}`;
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

/* 'Off Chain' is a DeFiLlama bookkeeping bucket, not a chain — it never
   gets a chip. A project with no on-chain entry reads as off-chain. */
function projectChains(project) {
  const onchain = (project.chains || []).filter((chain) => chain !== 'Off Chain');
  if (!onchain.length) return el('span', { class: 'muted' }, t('projects.offChain'));
  return chainChips(onchain, { size: 16 });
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

function renderBoard() {
  const projects = state.data.projects;
  const combined = projects.reduce((sum, project) => sum + (project.revenue30d || 0), 0);
  const leader = Math.max(...projects.map((project) => project.revenue30d || 0));
  const detailHref = (project) => `/projects/${project.slug}/`;

  const table = el('table', { class: 'data-table neobank-table projects-table' });
  table.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, '#'),
    el('th', { scope: 'col' }, t('projects.project', 'Project')),
    el('th', { scope: 'col' }, t('projects.chains', 'Chains')),
    el('th', { class: 'r', scope: 'col' }, t('projects.revenue30d', 'Revenue · 30d')),
    el('th', { class: 'r', scope: 'col' }, t('projects.fees30d', 'Fees · 30d')),
  )));
  const body = el('tbody');
  projects.forEach((project) => {
    const row = el('tr', { class: 'clickable' },
      el('td', { class: 'muted num' }, String(project.rank)),
      el('td', {}, el('span', { class: 'neobank-name-cell' },
        projectMark(project, 28),
        el('span', {},
          el('a', { class: 'nft-name-link', href: detailHref(project) }, project.name),
          el('small', { class: 'muted project-cat' }, ` · ${project.category}`),
        ),
      )),
      el('td', {}, projectChains(project)),
      el('td', { class: 'r num' },
        el('span', { class: 'rev-cell' },
          el('span', {}, fmtUsdExact(project.revenue30d)),
          el('span', { class: 'rev-bar', 'aria-hidden': 'true' },
            el('span', { style: `width:${leader ? ((project.revenue30d || 0) / leader) * 100 : 0}%` })),
        ),
      ),
      el('td', { class: 'r num' }, project.fees30d != null ? fmtUsdExact(project.fees30d) : '—'),
    );
    row.addEventListener('click', (event) => {
      if (event.target.closest('a')) return;
      window.location.href = detailHref(project);
    });
    body.append(row);
  });
  table.append(body);

  const cards = projects.map((project) => rankCard({
    rank: String(project.rank),
    logo: projectMark(project, 42),
    title: project.name,
    subtitle: project.category,
    href: detailHref(project),
    metrics: [
      {
        label: t('projects.revenue30d', 'Revenue · 30d'),
        value: fmtUsdExact(project.revenue30d),
        note: `${fmtPct((project.revenue30d / combined) * 100)} ${t('projects.ofCombined', 'of combined top-10 revenue')}`,
      },
      { label: t('projects.fees30d', 'Fees · 30d'), value: project.fees30d != null ? fmtUsdExact(project.fees30d) : '—' },
    ],
    footer: projectChains(project),
  }));

  $('projectBoard').replaceChildren(rankBoard({
    table, cards, label: t('projects.boardAria'),
  }));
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
