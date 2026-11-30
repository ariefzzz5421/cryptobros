/* Projects index — the top 10 crypto projects by revenue, snapshotted
   from DeFiLlama's public fees API on the date stored in the data file.

   Two money columns are kept apart and never substituted for one another:
   revenue (dataType dailyRevenue) is what a protocol kept; holders
   revenue (dataType dailyHoldersRevenue) is the share of it distributed
   to token holders. DeFiLlama's public API publishes no earnings series
   (dailyEarnings returns HTTP 500), so the second column is labelled
   "Holders revenue" — never "earnings". A project that distributes
   nothing to holders has holdersRevenue30d null and renders as "—". */

import { el } from './utils.js';
import { t } from './i18n.js';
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

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function fmtAsOf(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  if (!match) return iso || '—';
  return `${Number(match[3])} ${MONTHS[Number(match[2]) - 1]} ${match[1]}`;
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
    'aria-label': `${project.name} mark`,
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
  if (!onchain.length) return el('span', { class: 'muted' }, 'Off-chain');
  return chainChips(onchain, { size: 16 });
}

function renderKpis() {
  const projects = state.data.projects;
  const combined = projects.reduce((sum, project) => sum + (project.revenue30d || 0), 0);
  const holders = projects.reduce((sum, project) => sum + (project.holdersRevenue30d || 0), 0);
  const top = projects[0];
  $('kpiCombined').textContent = fmtUsdExact(combined);
  $('kpiTop').textContent = top.name;
  $('kpiTopSub').textContent = `${fmtUsdExact(top.revenue30d)} · ${fmtPct((top.revenue30d / combined) * 100)} ${t('projects.ofCombined', 'of combined top-10 revenue')}`;
  $('kpiHolders').textContent = fmtUsdExact(holders);
  $('asOfLabel').textContent = fmtAsOf(state.data.asOf);
  $('updatedAt').textContent = `Snapshot ${fmtAsOf(state.data.asOf)}`;
}

function renderBoard() {
  const projects = state.data.projects;
  const table = el('table', { class: 'data-table neobank-table' });
  table.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, '#'),
    el('th', { scope: 'col' }, t('projects.project', 'Project')),
    el('th', { scope: 'col' }, t('projects.chains', 'Chains')),
    el('th', { class: 'r', scope: 'col' }, t('projects.revenue30d', 'Revenue · 30d')),
    el('th', { class: 'r', scope: 'col' }, t('projects.holdersRevenue30d', 'Holders revenue · 30d')),
    el('th', { class: 'r', scope: 'col' }, t('projects.fees30d', 'Fees · 30d')),
  )));
  const body = el('tbody');
  projects.forEach((project) => body.append(el('tr', {},
    el('td', { class: 'muted num' }, String(project.rank)),
    el('td', {}, el('span', { class: 'neobank-name-cell' },
      projectMark(project, 28),
      el('span', {},
        el('a', { class: 'nft-name-link', href: project.defillamaUrl, target: '_blank', rel: 'noreferrer' }, project.name),
        el('small', { class: 'muted project-cat' }, ` · ${project.category}`),
      ),
    )),
    el('td', {}, projectChains(project)),
    el('td', { class: 'r num' }, fmtUsdExact(project.revenue30d)),
    el('td', { class: 'r num' }, project.holdersRevenue30d != null ? fmtUsdExact(project.holdersRevenue30d) : '—'),
    el('td', { class: 'r num' }, project.fees30d != null ? fmtUsdExact(project.fees30d) : '—'),
  )));
  table.append(body);

  const cards = projects.map((project) => rankCard({
    rank: String(project.rank),
    logo: projectMark(project, 42),
    title: project.name,
    subtitle: project.category,
    metrics: [
      { label: t('projects.revenue30d', 'Revenue · 30d'), value: fmtUsdExact(project.revenue30d) },
      {
        label: t('projects.holdersRevenue30d', 'Holders revenue · 30d'),
        value: project.holdersRevenue30d != null ? fmtUsdExact(project.holdersRevenue30d) : '—',
        note: project.holdersRevenue30d != null ? 'to token holders' : 'nothing distributed to holders',
      },
      { label: t('projects.fees30d', 'Fees · 30d'), value: project.fees30d != null ? fmtUsdExact(project.fees30d) : '—' },
    ],
    footer: projectChains(project),
  }));

  $('projectBoard').replaceChildren(rankBoard({
    table, cards, label: 'Projects ranked by revenue over the last 30 days',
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
    setStatus(t('projects.statusReady', 'Top 10 by revenue · Source: DeFiLlama'), 'ok');
  } catch (error) {
    console.error(error);
    setStatus(`Project revenue unavailable: ${error.message}`, 'err');
    $('projectBoard').replaceChildren(el('p', { class: 'error' }, error.message));
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
