import { CASES } from './cases-config.js';
import { fmtUsd, el } from './utils.js';
import { findToken } from './token-registry.js';
import { tableScroll } from './ranking-board.js';
import { chainBadge, canonicalChain } from './chain-brands.js';
import { selectBox } from './select-box.js';
import { t, localeTag } from './i18n.js';

const $ = (id) => document.getElementById(id);
const state = {
  data: null,
  filters: { chain: 'all', era: 'all', status: 'all', q: '' },
  sort: { key: 'peak', dir: -1 },
};

const fmtDate = (value) => new Intl.DateTimeFormat(localeTag(), {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
}).format(new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00Z` : value));

/* The study record dates the crossing itself when the research found one;
   every other row is dated by its peak, which is the day it certainly
   stood above $100M. */
const crossedOf = (row) => row.crossedAt || row.peakDate;
const eraOf = (row) => {
  const year = Number(crossedOf(row).slice(0, 4));
  return year <= 2021 ? 'pre2022' : String(year);
};
const STATUS_KEYS = { 'still ≥$100M': 'still', 'below now': 'below', dead: 'dead' };
const statusOf = (row) => STATUS_KEYS[row.currentStatus] || 'below';
const STATUS_LABELS = { still: 'cases.statusStill', below: 'cases.statusBelow', dead: 'cases.statusDead' };

async function fetchStudy() {
  const response = await fetch('/assets/data/memecoin-study.json', {
    headers: { accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`Backend HTTP ${response.status}`);
  return response.json();
}

function renderKpis() {
  if (!state.data) return;
  $('kpiCasesLabel').textContent = t('cases.studyCases');
  $('kpiCasesSub').textContent = t('cases.kpiCasesSub');
  $('kpiPeakLabel').textContent = t('cases.kpiPeak');
  $('studyBoardTitle').textContent = t('cases.studyCases');
  $('kpiCount').textContent = String(state.data.cases.length);
  $('kpiTotal').textContent = fmtUsd(
    state.data.cases.reduce((sum, row) => sum + (row.peakMarketCapUsd || 0), 0),
  );
  $('kpiUpdated').textContent = fmtDate(state.data.asOf);
}

function buildSelect({ value, options, ariaLabel, icon, onChange }) {
  const select = el('select', { class: 'month-select', 'aria-label': ariaLabel });
  select.replaceChildren(...options.map((option) => el('option', { value: option.value }, option.label)));
  select.value = value;
  select.addEventListener('change', () => onChange(select.value));
  return selectBox(select, icon);
}

function renderFilters() {
  if (!state.data) return;
  const rows = state.data.cases;

  const chainCounts = new Map();
  rows.forEach((row) => {
    const name = canonicalChain(row.chain).name;
    if (name) chainCounts.set(name, (chainCounts.get(name) || 0) + 1);
  });
  const chainOptions = [
    { value: 'all', label: `${t('common.all')} · ${rows.length}` },
    ...[...chainCounts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ value: name, label: `${name} · ${count}` })),
  ];

  const eraCounts = new Map();
  rows.forEach((row) => eraCounts.set(eraOf(row), (eraCounts.get(eraOf(row)) || 0) + 1));
  const eraOptions = [
    { value: 'all', label: t('common.all') },
    ...['pre2022', '2022', '2023', '2024', '2025', '2026']
      .filter((era) => eraCounts.has(era))
      .map((era) => ({ value: era, label: era === 'pre2022' ? t('cases.eraPre2022') : era })),
  ];

  const statusOptions = [
    { value: 'all', label: t('common.all') },
    ...['still', 'below', 'dead'].map((status) => ({ value: status, label: t(STATUS_LABELS[status]) })),
  ];

  const search = el('input', {
    class: 'study-search',
    type: 'search',
    placeholder: t('cases.searchPlaceholder'),
    'aria-label': t('cases.searchPlaceholder'),
    value: state.filters.q,
  });
  search.addEventListener('input', () => {
    state.filters.q = search.value;
    renderBoard();
  });

  $('studyFilters').replaceChildren(
    buildSelect({
      value: state.filters.chain,
      options: chainOptions,
      ariaLabel: t('label.chain'),
      icon: 'clock',
      onChange: (value) => { state.filters.chain = value; renderBoard(); },
    }),
    buildSelect({
      value: state.filters.era,
      options: eraOptions,
      ariaLabel: t('cases.filterEra'),
      icon: 'calendar',
      onChange: (value) => { state.filters.era = value; renderBoard(); },
    }),
    buildSelect({
      value: state.filters.status,
      options: statusOptions,
      ariaLabel: t('cases.filterStatus'),
      icon: 'clock',
      onChange: (value) => { state.filters.status = value; renderBoard(); },
    }),
    search,
  );
}

function filteredRows() {
  const { chain, era, status, q } = state.filters;
  const needle = q.trim().toLowerCase();
  return state.data.cases.filter((row) => {
    if (chain !== 'all' && canonicalChain(row.chain).name !== chain) return false;
    if (era !== 'all' && eraOf(row) !== era) return false;
    if (status !== 'all' && statusOf(row) !== status) return false;
    if (needle && !`${row.name} ${row.symbol}`.toLowerCase().includes(needle)) return false;
    return true;
  });
}

function sortedRows(rows) {
  const { key, dir } = state.sort;
  const valueOf = (row) => (key === 'peak'
    ? row.peakMarketCapUsd
    : key === 'current'
      ? row.currentMarketCapUsd
      : crossedOf(row));
  return [...rows].sort((a, b) => {
    const va = valueOf(a);
    const vb = valueOf(b);
    /* A null peak/current is "verified, value unknown" — it never outranks
       a known value in either direction. */
    if (va == null && vb == null) return 0;
    if (va == null) return 1;
    if (vb == null) return -1;
    return (va < vb ? -1 : va > vb ? 1 : 0) * dir;
  });
}

function sortHeader(label, key, numeric = false) {
  const active = state.sort.key === key;
  const button = el('button', {
    class: 'th-sort',
    type: 'button',
    'data-dir': active ? (state.sort.dir === -1 ? 'desc' : 'asc') : '',
  }, label);
  button.addEventListener('click', () => {
    if (state.sort.key === key) state.sort.dir *= -1;
    else state.sort = { key, dir: -1 };
    renderBoard();
  });
  return el('th', {
    scope: 'col',
    class: numeric ? 'r' : '',
    ...(active ? { 'aria-sort': state.sort.dir === -1 ? 'descending' : 'ascending' } : {}),
  }, button);
}

function coinMark(row) {
  const initials = row.name.replace(/[^A-Za-z0-9 ]/g, '').split(' ')
    .filter(Boolean).slice(0, 2).map((word) => word[0]).join('').toUpperCase() || '?';
  return el('span', { class: 'coin-mark' },
    el('span', { class: 'coin-mono', 'aria-hidden': 'true' }, initials),
    row.image
      ? el('img', {
        class: 'coin-mark-img',
        src: row.image,
        alt: '',
        width: '28',
        height: '28',
        loading: 'lazy',
        decoding: 'async',
        onerror: (event) => event.target.remove(),
      })
      : null,
  );
}

function renderBoard() {
  if (!state.data) return;
  const rows = sortedRows(filteredRows());
  $('studyCount').textContent = t('cases.countLine').replace('{count}', String(rows.length));

  const table = el('table', { class: 'data-table study-table' });
  table.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, '#'),
    el('th', { scope: 'col' }, t('cases.colCoin')),
    el('th', { scope: 'col' }, t('label.chain')),
    sortHeader(t('cases.colCrossed'), 'crossed'),
    sortHeader(t('cases.peakMarketCap'), 'peak', true),
    sortHeader(t('cases.currentMarketCap'), 'current', true),
    el('th', { scope: 'col' }, t('cases.filterStatus')),
  )));
  const body = el('tbody');
  if (!rows.length) {
    body.append(el('tr', {}, el('td', { class: 'study-empty', colspan: '7' }, t('cases.noMatch'))));
  }
  rows.forEach((row, index) => {
    const detailPath = row.coingeckoId ? findToken({ id: row.coingeckoId })?.articlePath : null;
    body.append(el('tr', detailPath
      ? { class: 'clickable', onclick: () => { location.href = detailPath; } }
      : {},
      el('td', { class: 'muted num' }, String(index + 1)),
      el('td', {},
        el('span', { class: 'coin-cell' },
          coinMark(row),
          el('span', {},
            el('strong', {}, detailPath
              ? el('a', { class: 'table-link', href: detailPath }, row.name)
              : row.name),
            el('small', {}, `$${row.symbol}`),
          ),
        ),
      ),
      el('td', {}, chainBadge(row.chain, { size: 16 })),
      el('td', { class: 'study-date' }, fmtDate(crossedOf(row))),
      el('td', { class: 'r num' }, fmtUsd(row.peakMarketCapUsd)),
      el('td', { class: 'r num' }, fmtUsd(row.currentMarketCapUsd)),
      el('td', {},
        el('span', { class: 'study-status', 'data-status': statusOf(row) }, t(STATUS_LABELS[statusOf(row)])),
      ),
    ));
  });
  table.append(body);
  $('studyBoard').replaceChildren(tableScroll(table, t('cases.tableLabel')));
}

/* The curated dossiers keep their cards; their market figure now comes
   from the same baked study snapshot as the board instead of a live call. */
function renderCurated() {
  const byId = new Map((state.data?.cases || []).map((row) => [row.coingeckoId, row]));
  const grid = $('caseGrid');
  grid.replaceChildren();
  CASES.forEach((item) => {
    const study = byId.get(item.id);
    const registryToken = findToken({ id: item.id });
    grid.append(el('a', { class: 'case-card research-card', href: registryToken?.articlePath || `/cases/${item.slug}/` },
      el('img', { class: 'case-card-logo', src: item.logo, alt: '', width: '52', height: '52' }),
      el('div', { class: 'case-card-body' },
        el('div', { class: 'case-card-head' },
          /* Round #45: symbol + name stack as one identity block at the
             head's left (the name used to sit on its own line below the
             head); the launch pill stays pinned to the right. */
          el('span', { class: 'case-card-id' },
            el('strong', {}, item.sym),
            el('span', { class: 'case-card-name' }, item.name),
          ),
          el('span', { class: 'case-card-year num' }, `Launch ${item.launch}`),
        ),
        el('p', { class: 'research-summary' }, item.thesis),
        el('div', { class: 'research-meta' },
          el('span', {}, study ? fmtUsd(study.currentMarketCapUsd) : '—'),
        ),
        el('span', { class: 'case-card-cta' }, 'Open dossier'),
      ),
    ));
  });
}

function render() {
  renderKpis();
  renderFilters();
  renderBoard();
  renderCurated();
}

async function init() {
  try {
    state.data = await fetchStudy();
    render();
  } catch (error) {
    console.error(error);
    $('studyBoard').replaceChildren(el('p', { class: 'error' }, error.message));
    renderCurated();
  }
  window.addEventListener('localechange', render);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
