import { CASES } from './cases-config.js';
import { fmtUsd, fmtUsdShort, el } from './utils.js';
import { setSpeedValue } from './speed-counter.js';
import { findToken } from './token-registry.js';
import { tableScroll } from './ranking-board.js';
import { chainBadge, canonicalChain } from './chain-brands.js';
import { chainIcon } from './chain-icons.js';
import { selectBox } from './select-box.js';
import { t, localeTag } from './i18n.js';
import { inlineErrorState } from './brand-motion.js';
import { fetchMemeMarket } from './datasource.js';

const $ = (id) => document.getElementById(id);
/* Inline stroke icons for the Memecoin Case controls — one small
   helper so search/filter/sort/show-more share the same language. */
const CASE_ICONS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  chain: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 1 0-6-6l-1.5 1.5"/><path d="M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 1 0 6 6L12.5 17.5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  pulse: '<path d="M3 12h4l2.5-6 4 12L16 12h5"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>',
  sort: '<path d="M8 5v14M5 8l3-3 3 3M16 19V5M13 16l3 3 3-3"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a13.5 13.5 0 0 1 0 18M12 3a13.5 13.5 0 0 0 0 18"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
  arrowRight: '<path d="M4 12h15M13 6l6 6-6 6"/>',
  external: '<path d="M14 4h6v6M20 4 11 13M19 13.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5.5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
  crown: '<path d="m3 8 4.5 4L12 5l4.5 7L21 8l-1.6 9H4.6Z"/><path d="M5 20.5h14"/>',
  history: '<path d="M3.5 12a8.5 8.5 0 1 1 2.5 6"/><path d="M3.5 22v-5h5"/><path d="M12 8v4.5l3 2"/>',
};
function caseIcon(name, className = 'case-btn-icon') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = CASE_ICONS[name] || '';
  return svg;
}
/* Official X logo mark (filled), for the club panel link button. */
function xLogoIcon() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'club-x-logo');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = '<path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"/>';
  return svg;
}
const state = {
  data: null,
  mcap: null, // total memecoin market-cap series (memecoin-market-cap.json)
  liveMcap: null, // live CoinGecko category total, same feed as /heatmap/
  filters: { chain: 'all', era: 'all', status: 'all', q: '' },
  sort: { key: 'peak', dir: -1 },
  boardLimit: 20,
  boardSig: '',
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
const STATUS_LABELS = { still1b: 'cases.statusStill1b', still: 'cases.statusStill', below: 'cases.statusBelow', dead: 'cases.statusDead' };
/* Still ≥$1B is a tier inside Still ≥$100M, judged on the same current
   market cap the status was derived from — never on the peak. */
const isStill1b = (row) => (row.currentMarketCapUsd ?? 0) >= 1_000_000_000;

async function fetchJson(url) {
  const response = await fetch(url, { headers: { accept: 'application/json' } });
  if (!response.ok) throw new Error(`Backend HTTP ${response.status}`);
  return response.json();
}
const fetchStudy = () => fetchJson('/assets/data/memecoin-study.json');
/* Total memecoin market cap: ONE simultaneous historical series
   (CoinGecko Meme category total), same snapshot pattern as the
   Total NFT market cap card — NOT the cumulative sum of study-case
   peaks, which was a staircase by construction. */
const fetchMcap = () => fetchJson('/assets/data/memecoin-market-cap.json');

function renderKpis() {
  if (!state.data) return;
  $('kpiCasesLabel').textContent = t('cases.memecoinCase');
  $('kpiCasesSub').textContent = t('cases.kpiCasesSub');
  $('kpiPeakLabel').textContent = t('cases.kpiPeakShort');
  $('peakChartTitle').textContent = t('cases.kpiPeak');
  $('studyBoardTitle').textContent = t('cases.memecoinCase');
  $('kpiCount').textContent = String(state.data.cases.length);
  /* Second KPI = latest simultaneous total memecoin market cap,
     the same value the chart hero ends on — never the $307.21B
     cumulative peak sum. */
  const latest = pk.steps?.[pk.steps.length - 1];
  $('kpiTotal').textContent = latest ? fmtUsd(latest.v) : 'N/A';
  $('kpiUpdated').textContent = latest
    ? `${latest.live ? (state.liveMcap?.isCategoryTotal === false ? 'Basket' : 'LIVE') : t('common.snapshot')}: ${fmtMs(latest.t)}`
    : '';
  renderPeakFooter();
}
function buildSelect({ value, options, ariaLabel, icon, onChange }) {
  const select = el('select', { class: 'month-select', 'aria-label': ariaLabel });
  select.replaceChildren(...options.map((option) => el('option', { value: option.value }, option.label)));
  select.value = value;
  select.addEventListener('change', () => onChange(select.value));
  return selectBox(select, icon);
}

/* Chain picker with the official chain mark on every row — a native
   <select> cannot carry icons, so Chain gets a listbox button while
   Era/Status keep the shared select box. The parenthetical qualifier
   ("Bitcoin (Runes)", "Monacoin (own chain)") is stripped for the icon
   lookup only; the label and filter value keep it, so Runes/BRC-20 stay
   separate rows wearing the Bitcoin mark. Chains the registry has no
   mark for render the shared monogram tile, never a guessed URL. */
function chainOptionIcon(option) {
  if (option.value === 'all') {
    return el('span', { class: 'study-chain-all-ico', 'aria-hidden': 'true' }, caseIcon('layers'));
  }
  return chainIcon(option.name.replace(/\s*\(.*\)\s*$/, ''), { size: 22 });
}
function buildChainSelect({ value, options, ariaLabel, onChange }) {
  const wrap = el('div', { class: 'study-chain-select' });
  const list = el('div', { class: 'study-chain-list', role: 'listbox', 'aria-label': ariaLabel, hidden: true });
  const btn = el('button', {
    class: 'study-chain-btn', type: 'button',
    'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-label': ariaLabel,
  });
  const paintBtn = (option) => {
    btn.replaceChildren(
      chainOptionIcon(option),
      el('span', { class: 'study-chain-btn-name' }, option.name),
      el('span', { class: 'study-chain-count num' }, String(option.count)),
      caseIcon('chevron', 'case-btn-icon study-chain-chevron'),
    );
  };
  const setListOpen = (open) => {
    list.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    wrap.classList.toggle('is-open', open);
  };
  options.forEach((option) => {
    const selected = option.value === value;
    const item = el('button', {
      class: `study-chain-option${selected ? ' is-selected' : ''}`,
      type: 'button', role: 'option', 'aria-selected': String(selected),
    },
      chainOptionIcon(option),
      el('span', { class: 'study-chain-option-name' }, option.name),
      el('span', { class: 'study-chain-count num' }, String(option.count)),
      selected ? caseIcon('check', 'case-btn-icon study-chain-check') : null,
    );
    item.addEventListener('click', () => {
      list.querySelectorAll('.study-chain-option').forEach((node) => {
        node.classList.remove('is-selected');
        node.setAttribute('aria-selected', 'false');
        node.querySelector('.study-chain-check')?.remove();
      });
      item.classList.add('is-selected');
      item.setAttribute('aria-selected', 'true');
      item.append(caseIcon('check', 'case-btn-icon study-chain-check'));
      paintBtn(option);
      setListOpen(false);
      btn.focus();
      onChange(option.value);
    });
    list.append(item);
  });
  paintBtn(options.find((option) => option.value === value) || options[0]);
  btn.addEventListener('click', () => setListOpen(list.hidden));
  wrap.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !list.hidden) {
      event.stopPropagation();
      setListOpen(false);
      btn.focus();
    }
  });
  const onDocClick = (event) => {
    if (!wrap.isConnected) { document.removeEventListener('click', onDocClick); return; }
    if (!list.hidden && !wrap.contains(event.target)) setListOpen(false);
  };
  document.addEventListener('click', onDocClick);
  wrap.append(btn, list);
  return wrap;
}

function makeSortBox(extraClass = '') {
  const segment = (mode, icon, label) => {
    const btn = el('button', {
      class: 'study-sort-segment', type: 'button', 'data-sort-mode': mode,
      'aria-pressed': String(sortMode() === mode),
    }, caseIcon(icon), el('span', {}, label));
    btn.addEventListener('click', () => {
      state.sort = mode === 'oldest' ? { key: 'launch', dir: 1 } : { key: 'peak', dir: -1 };
      renderBoard();
      renderCurated();
    });
    return btn;
  };
  return el('div', { class: `study-sort-box ${extraClass}`, role: 'group', 'aria-label': t('cases.sortBy', 'Sort by') },
    segment('peak', 'crown', t('cases.peakMcap', 'Peak Mcap')),
    segment('oldest', 'history', t('cases.oldest', 'Oldest')),
  );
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
    { value: 'all', name: t('common.all'), count: rows.length },
    ...[...chainCounts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ value: name, name, count })),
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
    ...['still1b', 'still', 'below', 'dead'].map((status) => ({ value: status, label: t(STATUS_LABELS[status]) })),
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

  const labelled = (label, control, icon, tone, tag = 'label') => el(tag, { class: 'study-filter-field' }, el('span', { class: 'study-field-label' }, el('span', { class: `study-field-icon is-${tone}` }, caseIcon(icon)), label), control);
  /* Sheet portals to <body>: the panel's backdrop-filter would otherwise
     become the containing block and shrink/offset the fixed popup. */
  document.querySelectorAll('.study-filter-sheet,.study-filter-backdrop').forEach((node) => node.remove());

  /* Chain / Era / Status collapse into one icon button; the selects live
     in a popup sheet so the board opens with just search + filter. */
  const activeCount = [state.filters.chain, state.filters.era, state.filters.status]
    .filter((value) => value !== 'all').length;
  const funnel = caseIcon('sliders');
  const filterBtn = el('button', {
    class: 'study-filter-btn',
    type: 'button',
    'aria-label': t('cases.filter'),
    title: t('cases.filter'),
    'aria-haspopup': 'dialog',
    'aria-expanded': 'false',
  }, funnel, activeCount
    ? el('span', { class: 'study-filter-count num' }, String(activeCount))
    : null);

  const sheet = el('div', { class: 'study-filter-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('cases.filter'), hidden: true },
    el('div', { class: 'study-filter-sheet-head' },
      el('span', { class: 'study-sheet-title' }, el('span', { class: 'study-sheet-icon' }, caseIcon('sliders')), el('strong', {}, t('cases.filter'))),
      el('button', { class: 'study-filter-close', type: 'button', 'aria-label': t('cases.done') }, caseIcon('x')),
    ),
    labelled(t('label.chain', 'Chain'), buildChainSelect({
      value: state.filters.chain,
      options: chainOptions,
      ariaLabel: t('label.chain'),
      onChange: (value) => { state.filters.chain = value; syncBadge(); renderBoard(); },
    }), 'chain', 'blue', 'div'),
    labelled(t('cases.filterEra', 'Era'), buildSelect({
      value: state.filters.era,
      options: eraOptions,
      ariaLabel: t('cases.filterEra'),
      icon: 'calendar',
      onChange: (value) => { state.filters.era = value; syncBadge(); renderBoard(); },
    }), 'calendar', 'amber'),
    labelled(t('cases.filterStatus', 'Status'), buildSelect({
      value: state.filters.status,
      options: statusOptions,
      ariaLabel: t('cases.filterStatus'),
      icon: 'clock',
      onChange: (value) => { state.filters.status = value; syncBadge(); renderBoard(); },
    }), 'pulse', 'emerald'),
    el('div', { class: 'study-filter-sheet-actions' },
      el('button', { class: 'btn study-filter-reset', type: 'button' }, caseIcon('reset'), t('common.reset')),
      el('button', { class: 'btn study-filter-done', type: 'button' }, caseIcon('check'), t('cases.done')),
    ),
  );
  const backdrop = el('div', { class: 'study-filter-backdrop', hidden: true });

  function syncBadge() {
    const count = [state.filters.chain, state.filters.era, state.filters.status]
      .filter((value) => value !== 'all').length;
    filterBtn.querySelector('.study-filter-count')?.remove();
    if (count) filterBtn.append(el('span', { class: 'study-filter-count num' }, String(count)));
  }
  function setOpen(open) {
    if (!open) {
      const chainList = sheet.querySelector('.study-chain-list');
      if (chainList) chainList.hidden = true;
      sheet.querySelector('.study-chain-select')?.classList.remove('is-open');
      sheet.querySelector('.study-chain-btn')?.setAttribute('aria-expanded', 'false');
    }
    sheet.hidden = !open;
    backdrop.hidden = !open;
    filterBtn.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('study-filter-open', open);
    if (open) sheet.querySelector('.study-chain-btn, select')?.focus();
    else filterBtn.focus();
  }
  filterBtn.addEventListener('click', () => setOpen(sheet.hidden));
  backdrop.addEventListener('click', () => setOpen(false));
  sheet.querySelector('.study-filter-close').addEventListener('click', () => setOpen(false));
  sheet.querySelector('.study-filter-done').addEventListener('click', () => setOpen(false));
  sheet.querySelector('.study-filter-reset').addEventListener('click', () => {
    state.filters.chain = 'all';
    state.filters.era = 'all';
    state.filters.status = 'all';
    renderFilters();
    renderBoard();
    /* renderFilters rebuilt the sheet closed; reopen so Reset is visible. */
    document.querySelector('.study-filter-btn')?.click();
  });
  sheet.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setOpen(false);
  });

  const searchWrap = el('span', { class: 'study-search-wrap' }, caseIcon('search', 'case-btn-icon study-search-icon'), search);

  /* Segmented sort box, split in two: Peak Mcap (default, peak desc)
     and Oldest (launch date, oldest first). It drives the same
     state.sort the table headers use, so search/filters/show-more
     and the count all stay in step. */
  $('studyFilters').replaceChildren(searchWrap, makeSortBox(), filterBtn);
  /* Same segmented Peak|Oldest box in the Sourced case studies header,
     synced: one state.sort drives board + sourced grid together. */
  const sourcedHead = $('caseGrid')?.closest('section')?.querySelector('.panel-head');
  if (sourcedHead && !sourcedHead.querySelector('.study-sort-box')) {
    sourcedHead.classList.add('sourced-head');
    sourcedHead.append(makeSortBox('sourced-sort-box'));
  }
  document.body.append(backdrop, sheet);
}

function filteredRows() {
  const { chain, era, status, q } = state.filters;
  const needle = q.trim().toLowerCase();
  return state.data.cases.filter((row) => {
    if (chain !== 'all' && canonicalChain(row.chain).name !== chain) return false;
    if (era !== 'all' && eraOf(row) !== era) return false;
    if (status === 'still1b' ? !isStill1b(row) : status !== 'all' && statusOf(row) !== status) return false;
    if (needle && !`${row.name} ${row.symbol}`.toLowerCase().includes(needle)) return false;
    return true;
  });
}

const sortMode = () => (state.sort.key === 'launch' && state.sort.dir === 1
  ? 'oldest'
  : state.sort.key === 'peak' && state.sort.dir === -1 ? 'peak' : '');

function sortedRows(rows) {
  const { key, dir } = state.sort;
  const valueOf = (row) => (key === 'peak'
    ? row.peakMarketCapUsd
    : key === 'current'
      ? row.currentMarketCapUsd
      : key === 'launch'
        ? (row.launchAt || null)
        : crossedOf(row));
  return [...rows].sort((a, b) => {
    const va = valueOf(a);
    const vb = valueOf(b);
    /* A null peak/current is "verified, value unknown" — it never outranks
       a known value in either direction. */
    if (va == null && vb == null) return 0;
    if (va == null) return 1;
    if (vb == null) return -1;
    const cmp = (va < vb ? -1 : va > vb ? 1 : 0) * dir;
    return cmp || ((b.peakMarketCapUsd ?? -1) - (a.peakMarketCapUsd ?? -1));
  });
}

function sortHeader(label, key, numeric = false) {
  const active = state.sort.key === key;
  const button = el('button', {
    class: 'th-sort',
    type: 'button',
    'data-dir': active ? (state.sort.dir === -1 ? 'desc' : 'asc') : '',
  }, el('span', {}, label), caseIcon('sort', 'case-btn-icon th-sort-icon'));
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
  document.querySelectorAll('.study-sort-segment').forEach((btn) => {
    const active = btn.dataset.sortMode === sortMode();
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  const rows = sortedRows(filteredRows());
  /* Preview cap: the board opens with 20 rows and grows via the Show
     more button, so the page does not run to 217 rows on first scroll.
     Any filter/sort/search change (a new signature) resets the cap. */
  const sig = JSON.stringify([state.filters, state.sort]);
  if (sig !== state.boardSig) { state.boardSig = sig; state.boardLimit = 20; }
  const visible = rows.slice(0, state.boardLimit);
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
  visible.forEach((row, index) => {
    /* A couple of study rows carry no CoinGecko id (their listings
       moved in a migration); their dataset id still names the coin,
       so it is the fallback registry key. */
    const detailPath = findToken({ id: row.coingeckoId || row.id })?.articlePath ?? null;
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
      el('td', { class: 'r num study-peak-cell' },
        el('span', { class: 'study-peak-value' }, fmtUsd(row.peakMarketCapUsd)),
        row.peakDate ? el('small', { class: 'study-peak-date' }, fmtDate(row.peakDate)) : null,
      ),
      el('td', { class: 'r num' }, fmtUsd(row.currentMarketCapUsd)),
      el('td', {},
        el('span', { class: 'study-status', 'data-status': statusOf(row) }, t(STATUS_LABELS[statusOf(row)])),
      ),
    ));
  });
  table.append(body);
  const wrap = el('div', { class: 'study-board-wrap' }, tableScroll(table, t('cases.tableLabel')));
  if (rows.length > visible.length) {
    wrap.append(el('div', { class: 'study-more' },
      el('span', { class: 'muted' }, t('cases.showingLine')
        .replace('{shown}', String(visible.length))
        .replace('{total}', String(rows.length))),
      el('button', {
        class: 'btn study-more-btn',
        type: 'button',
        onclick: () => { state.boardLimit += 50; renderBoard(); },
      }, caseIcon('chevron'), t('cases.showMore')),
    ));
  }
  $('studyBoard').replaceChildren(wrap);
}

/* ============================================================
   Total memecoin market cap chart: ONE simultaneous historical
   series (CoinGecko Meme category total, memecoin-market-cap.json),
   mirroring the Total NFT market cap card 1:1 — smooth line,
   Linear|Log toggle, single hero readout, snapshot footer. It is
   NOT the cumulative sum of study-case peaks ($307.21B staircase,
   retired 25 Dec 2026). Holding and dragging scrubs the pinned
   reading along the series (edge-following the window when
   zoomed); wheel/pinch zoom around the pointer and a double-click
   resets, following the Moment chart's gesture model. Hovering
   inspects the reading in effect, a click pins it.
   ============================================================ */

const svgEl = (tag, attrs = {}, ...children) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value != null) node.setAttribute(key, String(value));
  }
  node.append(...children);
  return node;
};

const fmtMs = (ms) => new Intl.DateTimeFormat(localeTag(), {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
}).format(new Date(ms));

const pk = {
  steps: null, // [{ t, v }] total memecoin mcap readings, ascending by t
  zoom: null, // null | { t0, t1 } pan/zoom window in ms
  selected: -1, // index into steps
  geom: null,
  hoverLayer: null,
  scale: 'linear',
  revealNext: true,
};
const pkPointers = new Map();
let pkGesture = null;
let pkSuppressClick = false;
let pkQueued = false;
let pkFontsSettled = false;
const PK_MIN_SPAN = 26 * 7 * 86_400_000;

function buildPeakSteps() {
  /* Validated single series: finite positive values, ascending,
     deduped timestamps — zero null/NaN points reach the plot. */
  const seen = new Set();
  pk.steps = (state.mcap?.points || [])
    .filter(([t, v]) => Number.isFinite(t) && Number.isFinite(v) && v > 0)
    .sort((a, b) => a[0] - b[0])
    .filter(([t]) => (seen.has(t) ? false : (seen.add(t), true)))
    .map(([t, v]) => ({ t, v, live: false }));
  /* Live terminal point from the same CoinGecko category feed the
     /heatmap/ chart ends on, so both surfaces show the same
     current total; the baked series alone ends at its snapshot
     date and is labelled Snapshot when live is unavailable. */
  const lv = state.liveMcap?.marketCapUsd;
  if (Number.isFinite(lv) && lv > 0 && pk.steps.length) {
    const now = Date.now();
    if (now > pk.steps[pk.steps.length - 1].t) pk.steps.push({ t: now, v: lv, live: true });
    else pk.steps[pk.steps.length - 1] = { ...pk.steps[pk.steps.length - 1], v: lv, live: true };
  }
  if (pk.selected < 0 || pk.selected >= pk.steps.length) pk.selected = pk.steps.length - 1;
}
function pkBaseWindow() {
  return { t0: pk.steps[0].t, t1: pk.steps[pk.steps.length - 1].t };
}

function pkSetZoom(start, span) {
  const base = pkBaseWindow();
  const fullSpan = base.t1 - base.t0;
  const clampedSpan = Math.min(Math.max(span, Math.min(PK_MIN_SPAN, fullSpan)), fullSpan);
  const clampedStart = Math.min(Math.max(start, base.t0), base.t1 - clampedSpan);
  pk.zoom = clampedSpan >= fullSpan
    ? null
    : { t0: clampedStart, t1: clampedStart + clampedSpan };
}

const pkSchedule = () => {
  if (pkQueued) return;
  pkQueued = true;
  requestAnimationFrame(() => { pkQueued = false; renderPeakChart(); });
};

/* Reading in effect at a timestamp: the last reading at or before it. */
function pkStepAt(ms) {
  const steps = pk.steps;
  let lo = 0;
  let hi = steps.length - 1;
  let found = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (steps[mid].t <= ms) { found = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return found;
}

/* Axis-label measurement in the JetBrains Mono face the labels
   actually paint in (same pattern as the NFT market-cap chart), so
   the left gutter is sized from real glyph widths and never clips. */
let pkMeasureCtx = null;
function pkLabelWidth(text) {
  if (!pkMeasureCtx) pkMeasureCtx = document.createElement('canvas').getContext('2d');
  pkMeasureCtx.font = '11px "JetBrains Mono", monospace'; /* .peak-market-panel .chart-axis-label */
  return pkMeasureCtx.measureText(text).width;
}

/* Axis ticks drop a trailing ".0": "$200B", never "$200.0B". A
   genuinely fractional tick keeps its digits — only trailing zeros
   are trimmed. fmtUsdShort always emits exactly one decimal for
   M/B/T values, so this is a pure suffix trim (both decimal
   separators, for locales that render "200,0"). */
const fmtPeakTick = (v) => fmtUsdShort(v).replace(/[.,]0([A-Z])$/, '$1');

/* Y scale from the visible readings, matching the NFT chart:
   linear domain dynamic with 15–20% headroom rounded to a clean
   tick ($144B peak → $160B ceiling); log snaps to whole powers
   of ten and guards values <= 0 (series is validated positive). */
function pkScale(visibleValues, view) {
  const values = visibleValues.filter((v) => Number.isFinite(v) && v > 0);
  const maxV = Math.max(...values);
  const minV = Math.min(...values);
  if (pk.scale === 'log') {
    let lo = Math.floor(Math.log10(minV));
    let hi = Math.ceil(Math.log10(maxV));
    if (hi <= lo) hi = lo + 1;
    const ticks = [];
    for (let power = lo; power <= hi; power += 1) ticks.push(10 ** power);
    const yFor = (v) => view.top + view.plotH
      - ((Math.log10(Math.max(v, 10 ** lo)) - lo) / (hi - lo)) * view.plotH;
    return { ticks, yFor };
  }
  const target = maxV * 1.18;
  const mag = 10 ** Math.floor(Math.log10(target / 5));
  let step = mag * 10;
  let domainMax = Infinity;
  for (const factor of [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 10]) {
    const candidateStep = mag * factor;
    const candidateDomain = Math.ceil((maxV * 1.15) / candidateStep) * candidateStep;
    if (candidateDomain / candidateStep > 7) continue;
    if (Math.abs(candidateDomain - target) < Math.abs(domainMax - target)) {
      step = candidateStep;
      domainMax = candidateDomain;
    }
  }
  const ticks = [];
  for (let v = 0; v <= domainMax + step * 0.001; v += step) ticks.push(v);
  const yFor = (v) => view.top + view.plotH - (v / domainMax) * view.plotH;
  return { ticks, yFor };
}

function renderPeakChart() {
  const host = $('peakChart');
  if (!host || !state.mcap) return;
  if (!pk.steps) buildPeakSteps();
  if (!pk.steps.length) return;
  const base = pkBaseWindow();
  if (pk.zoom) pkSetZoom(pk.zoom.t0, pk.zoom.t1 - pk.zoom.t0);
  const t0 = pk.zoom ? pk.zoom.t0 : base.t0;
  const t1 = pk.zoom ? pk.zoom.t1 : base.t1;

  const width = Math.max(300, host.clientWidth || 720);
  const height = width < 560 ? 340 : 400;
  const view = {
    left: width < 560 ? 46 : 54, // sized from the y labels below
    right: 18, // terminal dot + halo are never clipped at the edge
    top: 42, // headroom for the value chip above the mark
    bottom: 30,
  };
  view.plotH = height - view.top - view.bottom;

  /* Curve vertices are the readings themselves (smooth line, not
     stepAfter); one neighbour outside each window edge keeps the
     line spanning the full plot width at any zoom. */
  const vertices = pk.steps;
  const winVertices = vertices.filter((point) => point.t >= t0 && point.t <= t1);
  const firstIdx = vertices.indexOf(winVertices[0]);
  const lastIdx = vertices.indexOf(winVertices[winVertices.length - 1]);
  const drawVertices = [
    ...(firstIdx > 0 ? [vertices[firstIdx - 1]] : []),
    ...winVertices,
    ...(lastIdx < vertices.length - 1 ? [vertices[lastIdx + 1]] : []),
  ];

  /* Dynamic Y domain from the visible readings (pkScale),
     left gutter measured from the widest painted label — the NFT
     chart's axis model. No hardcoded ceiling, no floating pill. */
  const { ticks: yTicks, yFor } = pkScale(winVertices.map((point) => point.v), view);
  const widestY = Math.max(...yTicks.map((tick) => pkLabelWidth(fmtPeakTick(tick))));
  view.left = Math.max(width < 560 ? 46 : 54, Math.ceil(widestY) + 14);
  view.plotW = width - view.left - view.right;
  const xFor = (ms) => view.left + ((ms - t0) / (t1 - t0)) * view.plotW;
  pk.geom = { xFor, yFor, view, width, height, t0, t1 };

  const svg = svgEl('svg', {
    class: `moment-chart-svg${pk.revealNext ? ' cb-chart-reveal' : ''}`,
    viewBox: `0 0 ${width} ${height}`,
    tabindex: '0',
    'aria-label': 'Total memecoin market cap over time. Arrow keys step through readings.',
  });

  /* X tick data is collected before anything is drawn: year ticks
     thinned to a minimum centre gap, month ticks when the zoomed
     window drops below a year (the Moment model). Labels are clamped
     inside the canvas when drawn. The window starts at the first real
     peak (Dec 2017; four pre-2021 peaks, none in 2019–2020, so the
     early flat segment is truthful, not padding). */
  const xTicks = [];
  const yearsSpan = (t1 - t0) / (365.25 * 86_400_000);
  const minGap = width < 560 ? 46 : 64;
  if (yearsSpan >= 1) {
    const pxPerYear = view.plotW / yearsSpan;
    const stepYears = [1, 2, 5, 10, 20].find((candidate) => candidate * pxPerYear >= minGap) || 20;
    const firstYear = new Date(t0).getUTCFullYear();
    const lastYear = new Date(t1).getUTCFullYear();
    const tickYears = [firstYear];
    for (let year = Math.ceil(firstYear / stepYears) * stepYears; year <= lastYear; year += stepYears) {
      if (year !== firstYear && (year - firstYear) * pxPerYear >= minGap) tickYears.push(year);
    }
    if (tickYears.length && lastYear > tickYears[tickYears.length - 1]
      && (lastYear - tickYears[tickYears.length - 1]) * pxPerYear >= minGap) {
      tickYears.push(lastYear);
    }
    for (const year of tickYears) {
      /* The first label sits at the first real peak, not Jan 1 of its
         year (which predates the window and would be filtered out). */
      const x = year === firstYear && !pk.zoom ? xFor(t0) : xFor(Date.UTC(year, 0, 1));
      if (x < view.left - 1 || x > view.left + view.plotW + 1) continue;
      xTicks.push({ x, label: String(year) });
    }
  } else {
    const monthFmt = new Intl.DateTimeFormat(localeTag(), { month: 'short', timeZone: 'UTC' });
    const pxPerMonth = view.plotW / (yearsSpan * 12);
    const monthStep = Math.max(1, Math.ceil(minGap / pxPerMonth));
    const startDate = new Date(t0);
    let cursor = Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), 1);
    let monthCount = 0;
    while (cursor <= t1) {
      if (cursor >= t0) {
        if (monthCount % monthStep === 0) {
          const date = new Date(cursor);
          xTicks.push({
            x: xFor(cursor),
            label: date.getUTCMonth() === 0 ? String(date.getUTCFullYear()) : monthFmt.format(date),
          });
        }
        monthCount += 1;
      }
      const next = new Date(cursor);
      next.setUTCMonth(next.getUTCMonth() + 1);
      cursor = next.getTime();
    }
  }

  for (const tick of yTicks) {
    const y = yFor(tick);
    svg.append(
      svgEl('line', { class: 'chart-grid-line', x1: view.left, x2: width - view.right, y1: y, y2: y }),
      svgEl('text', { class: 'chart-axis-label', x: view.left - 8, y: y + 4, 'text-anchor': 'end' }, fmtPeakTick(tick)),
    );
  }

  for (const { x, label } of xTicks) {
    const half = pkLabelWidth(label) / 2;
    const labelX = Math.min(Math.max(x, half + 2), width - half - 2);
    svg.append(
      svgEl('line', { class: 'chart-grid-line', x1: x, x2: x, y1: view.top, y2: view.top + view.plotH }),
      svgEl('text', { class: 'chart-axis-label', x: labelX, y: height - 8, 'text-anchor': 'middle' }, label),
    );
  }

  let line = '';
  drawVertices.forEach((point, index) => {
    line += `${index ? 'L' : 'M'}${xFor(point.t).toFixed(1)} ${yFor(point.v).toFixed(1)}`;
  });
  const area = `${line}L${(view.left + view.plotW).toFixed(1)} ${view.top + view.plotH}L${view.left} ${view.top + view.plotH}Z`;

  const gradient = svgEl('linearGradient', { id: 'peak-area-gradient', x1: '0', y1: '0', x2: '0', y2: '1' },
    svgEl('stop', { offset: '0%', class: 'peak-area-stop-top' }),
    svgEl('stop', { offset: '100%', class: 'peak-area-stop-bottom' }));
  svg.append(svgEl('defs', {}, gradient,
    svgEl('clipPath', { id: 'peak-plot-clip' },
      svgEl('rect', { x: view.left, y: view.top, width: view.plotW, height: view.plotH }))));
  const plot = svgEl('g', { 'clip-path': 'url(#peak-plot-clip)' });
  /* Smooth curve, dot={false}: only the active scrub dot and one
     subtle terminal dot — no per-reading dots, no floating value pill. */
  plot.append(
    svgEl('path', { class: 'peak-area', d: area }),
    svgEl('path', { class: 'moment-line peak-line', d: line }),
  );
  const terminalStep = [...pk.steps].reverse().find((step) => step.t >= t0 && step.t <= t1);
  if (terminalStep) {
    plot.append(svgEl('circle', {
      class: 'peak-terminal-dot', cx: xFor(terminalStep.t), cy: yFor(terminalStep.v), r: 3.5,
    }));
  }
  const overlay = svgEl('g', { class: 'peak-overlay' });
  pk.hoverLayer = svgEl('g', { class: 'moment-hover-layer' });
  overlay.append(pk.hoverLayer);
  svg.append(plot, overlay);

  /* Pinned step: ONE vertical dashed guide + active dot (the old
     horizontal guide doubled a gridline near the value). */
  const selected = pk.steps[pk.selected];
  if (selected && selected.t >= t0 && selected.t <= t1) {
    const sx = xFor(selected.t);
    const sy = yFor(selected.v);
    /* Value chip centred ABOVE the mark (akk 26 Dec 2026), clamped
       inside the plot so it never clips the phone edge; the extra
       top headroom keeps it clear even at the series peak. */
    const markLabel = fmtUsd(selected.v);
    const chipW = Math.ceil(pkLabelWidth(markLabel)) + 22;
    const chipH = 24;
    const chipX = Math.min(Math.max(sx - chipW / 2, view.left + 2), width - view.right - chipW - 2);
    const chipY = Math.max(4, sy - 11 - chipH - 8);
    overlay.append(
      svgEl('line', { class: 'moment-hover-line', x1: sx, x2: sx, y1: view.top, y2: view.top + view.plotH }),
      svgEl('circle', { class: 'peak-sel-ring', cx: sx, cy: sy, r: 11 }),
      svgEl('circle', { class: 'peak-sel-dot', cx: sx, cy: sy, r: 6 }),
      svgEl('rect', { class: 'peak-mark-chip', x: chipX, y: chipY, width: chipW, height: chipH, rx: 8 }),
      svgEl('text', { class: 'peak-mark-value', x: chipX + chipW / 2, y: chipY + chipH / 2 + 4, 'text-anchor': 'middle' }, markLabel),
    );
  }

  const svgX = (clientX) => {
    const rect = svg.getBoundingClientRect();
    return (clientX - rect.left) * (pk.geom.width / rect.width);
  };
  const msAtClientX = (clientX) => {
    const geom = pk.geom;
    return geom.t0 + ((svgX(clientX) - geom.view.left) / geom.view.plotW) * (geom.t1 - geom.t0);
  };
  /* Round #69: a drag scrubs the inspection point along the series —
     the pinned reading follows the pointer live (readout + crosshair
     update on every move). Drag-pan is gone: at full span it was a
     no-op, so holding and sliding on a phone did nothing. When the
     chart is zoomed and the scrubbed step falls outside the window,
     the window edge-follows (same span) so the point stays in view. */
  const scrubTo = (clientX) => {
    const index = pkStepAt(msAtClientX(clientX));
    let zoomMoved = false;
    if (pk.zoom) {
      const step = pk.steps[index];
      const span = pk.zoom.t1 - pk.zoom.t0;
      if (step.t < pk.zoom.t0) { pkSetZoom(step.t, span); zoomMoved = true; }
      else if (step.t > pk.zoom.t1) { pkSetZoom(step.t - span, span); zoomMoved = true; }
    }
    if (index !== pk.selected || zoomMoved) selectPeakStep(index);
  };
  svg.addEventListener('pointerdown', (event) => {
    if (!pk.geom) return;
    try { event.target.setPointerCapture?.(event.pointerId); } catch { /* older engines */ }
    pkPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pkPointers.size === 1) {
      pkGesture = {
        moved: false,
        winT0: pk.geom.t0,
        span: pk.geom.t1 - pk.geom.t0,
        x0: event.clientX,
      };
    } else if (pkPointers.size === 2) {
      const [a, b] = [...pkPointers.values()];
      pkGesture = {
        pinch: true,
        moved: true,
        dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        span: pk.geom.t1 - pk.geom.t0,
        midMs: msAtClientX((a.x + b.x) / 2),
      };
      host.classList.add('is-dragging');
      pk.hoverLayer?.replaceChildren();
    }
  });
  svg.addEventListener('pointermove', (event) => {
    const geom = pk.geom;
    if (!geom) return;
    if (pkPointers.has(event.pointerId)) {
      pkPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }
    if (pkGesture?.pinch && pkPointers.size === 2) {
      const [a, b] = [...pkPointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const newSpan = pkGesture.span * (pkGesture.dist / dist);
      const frac = Math.min(Math.max((svgX((a.x + b.x) / 2) - geom.view.left) / geom.view.plotW, 0), 1);
      pkSetZoom(pkGesture.midMs - frac * newSpan, newSpan);
      pkSchedule();
      return;
    }
    if (pkGesture && !pkGesture.pinch && pkPointers.size === 1) {
      const dx = event.clientX - pkGesture.x0;
      if (Math.abs(dx) > 4) pkGesture.moved = true;
      if (pkGesture.moved) {
        host.classList.add('is-dragging');
        pk.hoverLayer?.replaceChildren();
        scrubTo(event.clientX);
        return;
      }
    }
    if (event.pointerType === 'touch') return;
    const step = pk.steps[pkStepAt(msAtClientX(event.clientX))];
    if (!step) return;
    const x = geom.xFor(step.t);
    const y = geom.yFor(step.v);
    pk.hoverLayer.replaceChildren(
      svgEl('line', {
        class: 'moment-hover-line', x1: x, x2: x,
        y1: geom.view.top, y2: geom.view.top + geom.view.plotH,
      }),
      svgEl('circle', { class: 'moment-hover-dot', cx: x, cy: y, r: 4.5 }),
    );
    renderPeakHero(step);
  });
  const endPointer = (event) => {
    const finished = pkGesture;
    pkPointers.delete(event.pointerId);
    if (pkPointers.size === 1 && finished?.pinch) {
      const [remaining] = [...pkPointers.values()];
      pkGesture = {
        moved: true,
        winT0: pk.geom.t0,
        span: pk.geom.t1 - pk.geom.t0,
        x0: remaining.x,
      };
      return;
    }
    if (pkPointers.size) return;
    pkGesture = null;
    host.classList.remove('is-dragging');
    if (finished?.moved) {
      pkSuppressClick = true;
      setTimeout(() => { pkSuppressClick = false; }, 0);
    }
  };
  svg.addEventListener('pointerup', endPointer);
  svg.addEventListener('pointercancel', endPointer);
  svg.addEventListener('pointerleave', () => {
    if (pkPointers.size) return;
    pk.hoverLayer?.replaceChildren();
    renderPeakHero();
  });
  svg.addEventListener('click', (event) => {
    if (pkSuppressClick || !pk.geom) return;
    selectPeakStep(pkStepAt(msAtClientX(event.clientX)));
  });
  svg.addEventListener('wheel', (event) => {
    event.preventDefault();
    const geom = pk.geom;
    if (!geom) return;
    const frac = Math.min(Math.max((svgX(event.clientX) - geom.view.left) / geom.view.plotW, 0), 1);
    const span = geom.t1 - geom.t0;
    const centreMs = geom.t0 + frac * span;
    const newSpan = span * Math.exp(event.deltaY * 0.0015);
    pkSetZoom(centreMs - frac * newSpan, newSpan);
    pk.hoverLayer?.replaceChildren();
    pkSchedule();
  }, { passive: false });
  svg.addEventListener('dblclick', () => {
    if (!pk.zoom) return;
    pk.zoom = null;
    renderPeakChart();
  });
  svg.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const next = pk.selected + (event.key === 'ArrowRight' ? 1 : -1);
    selectPeakStep(Math.min(Math.max(next, 0), pk.steps.length - 1));
  });

  host.replaceChildren(svg);
  pk.revealNext = false;
  renderPeakHero();
}

function selectPeakStep(index) {
  if (!pk.steps || index === pk.selected) {
    if (pk.steps) renderPeakChart();
    return;
  }
  pk.selected = index;
  renderPeakChart();
}

/* Single dynamic hero readout (top-left, NFT chart model): value +
   delta vs the reading ~1 year before the inspected point (the
   series starts near $214M in 2020, so vs-first would be a
   meaningless five-digit percent) + date. Updates live on
   hover/tap/scrub. The value is a speed counter, created once so
   stepping rolls the reels. */
const peakValueEl = el('strong', { class: 'nftm-hero-value num' });

function renderPeakHero(stepOverride) {
  const host = $('peakHero');
  if (!host || !state.mcap) return;
  if (!pk.steps) buildPeakSteps();
  const step = stepOverride || pk.steps?.[pk.selected];
  if (!step) { host.replaceChildren(); return; }
  const yearAgo = step.t - 365 * 86_400_000;
  let first = pk.steps[0];
  for (const candidate of pk.steps) {
    if (candidate.t <= yearAgo) first = candidate;
    else break;
  }
  if (first === step) first = pk.steps[0];
  const delta = first?.v > 0 && first !== step ? ((step.v - first.v) / first.v) * 100 : null;
  setSpeedValue(peakValueEl, fmtUsd(step.v));
  host.replaceChildren(
    peakValueEl,
    el('span', {
      class: `nftm-hero-delta num ${delta > 0 ? 'is-up' : delta < 0 ? 'is-down' : 'is-flat'}`,
      title: first ? `vs ${fmtMs(first.t)}` : '',
    }, delta == null ? '—' : `${delta > 0 ? '+' : ''}${delta.toFixed(1)}%`),
    step.live ? el('span', { class: 'nftm-snapshot-badge num' }, state.liveMcap?.isCategoryTotal === false ? 'BASKET' : 'LIVE') : null,
    el('span', { class: 'nftm-hero-date num' }, `${step.live ? 'Now · ' : ''}${fmtMs(step.t)}`),
  );
}

/* Compact footer, persis kartu NFT: exact source (with the
   Dogecoin-proxy basis seam flagged), Snapshot badge when the
   dataset is older than 7 days, all-time peak metadata. */
function renderPeakFooter() {
  const host = $('peakFooter');
  if (!host || !state.mcap) return;
  const asOfMs = Date.parse(`${state.mcap.asOf || ''}T00:00:00Z`);
  const stale = Number.isFinite(asOfMs) && (Date.now() - asOfMs) > 7 * 86_400_000;
  const anchor = state.mcap.anchor;
  host.replaceChildren(
    el('span', { class: 'nftm-source' },
      el('img', { class: 'chart-source-logo', src: '/assets/img/sources/coingecko.svg', alt: '', width: 16, height: 16, loading: 'lazy', decoding: 'async', onerror: (e) => e.currentTarget.remove() }),
      el('span', {}, 'Source: CoinGecko')),
  );
}

/* Linear | Log toggle (static buttons in the card head). */
function bindPeakScaleToggle() {
  document.querySelectorAll('[data-peak-scale]').forEach((button) => {
    if (button.dataset.bound) return;
    button.dataset.bound = '1';
    button.addEventListener('click', () => {
      pk.scale = button.dataset.peakScale === 'log' ? 'log' : 'linear';
      document.querySelectorAll('[data-peak-scale]').forEach((other) => {
        const active = other.dataset.peakScale === pk.scale;
        other.classList.toggle('is-active', active);
        other.setAttribute('aria-pressed', String(active));
      });
      pk.revealNext = true;
      renderPeakChart();
    });
    const active = button.dataset.peakScale === pk.scale;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

/* Round #65: the club-grid logo is built exactly like the study
   board's coin mark above — an initials monogram under the artwork,
   the artwork layered on top — because that is the pattern that
   paints reliably, while the old bare <img class="case-card-logo"
   src=…> rendered as an empty box in real browsers. The img is
   created WITHOUT a src; renderCurated assigns it (property
   assignment) only once the card is connected to the document, so
   the fetch starts against a live element. A failed load removes
   the img and leaves the monogram — unless the ui-upgrades logo
   fallback has already swapped in its own mark for this img, which
   then stays as the last resort. */
function caseMark(item) {
  const initials = item.name.replace(/[^A-Za-z0-9 ]/g, '').split(' ')
    .filter(Boolean).slice(0, 2).map((word) => word[0]).join('').toUpperCase() || '?';
  const img = item.logo
    ? el('img', {
      class: 'case-card-logo',
      alt: '',
      width: '40',
      height: '40',
      loading: 'lazy',
      decoding: 'async',
      onerror: (event) => {
        if (event.target.dataset.logoFallbackApplied !== 'true') event.target.remove();
      },
    })
    : null;
  return {
    img,
    node: el('span', { class: 'case-card-mark' },
      el('span', { class: 'case-card-mono', 'aria-hidden': 'true' }, initials),
      img,
    ),
  };
}

/* Round #74: the $1B club renders as a compact accordion list, not
   an equal-height card grid — full-width rows separated by full
   divider lines, content-sized so no row carries empty space. The
   row head is a single button: mark, ticker with the launch date on
   the same line, name, the clamped summary, and the labelled peak
   figure as a right-aligned stat. Clicking the head expands the
   dossier detail in place (full summary, chain, creator, official
   links, endpoint link); only one row stays open at a time. The
   figure is the peak from the same baked study snapshot as the
   board instead of a live call. */
let clubOpenId = null;

/* Address-page URL for a creator wallet, mirroring token-lore.js:
   keyed by the dossier's own chain, with the contract explorer's
   host as the fallback and the research source as the last resort. */
const CLUB_CREATOR_URL = {
  Ethereum: (address) => `https://etherscan.io/address/${address}`,
  Solana: (address) => `https://solscan.io/account/${address}`,
  'BNB Chain': (address) => `https://bscscan.com/address/${address}`,
  Base: (address) => `https://basescan.org/address/${address}`,
  Polygon: (address) => `https://polygonscan.com/address/${address}`,
  Cronos: (address) => `https://cronoscan.com/address/${address}`,
};

function clubCreatorUrl(item, address) {
  const network = item.contracts?.[0]?.network || '';
  if (CLUB_CREATOR_URL[network]) return CLUB_CREATOR_URL[network](address);
  const explorer = item.contracts?.[0]?.explorer || '';
  try {
    const url = new URL(explorer);
    if (url.hostname === 'solscan.io') return `https://solscan.io/account/${address}`;
    if (/(etherscan\.io|bscscan\.com|basescan\.org|polygonscan\.com|cronoscan\.com)$/.test(url.hostname)) {
      return `${url.origin}/address/${address}`;
    }
  } catch { /* fall through to the research source */ }
  return item.creatorAddress?.source || null;
}

function clubPanel(item, study, endpoint) {
  const facts = [];
  const chainName = study?.chain || item.contracts?.[0]?.network || '';
  if (chainName) {
    facts.push(el('div', { class: 'club-fact' },
      el('dt', { class: 'club-fact-label' },
        el('span', { class: 'club-fact-icon is-chain', 'aria-hidden': 'true' }, caseIcon('chain')),
        el('span', {}, t('common.chain'))),
      el('dd', {}, chainBadge(chainName, { size: 16 })),
    ));
  }
  if (item.creator) {
    const address = String(item.creatorAddress?.address || '').trim();
    const dd = [item.creator];
    if (address) {
      const short = address.length > 14 ? `${address.slice(0, 6)}…${address.slice(-4)}` : address;
      const url = clubCreatorUrl(item, address);
      dd.push(url
        ? el('a', { class: 'club-address-chip', href: url, target: '_blank', rel: 'noreferrer', title: address }, el('code', {}, short))
        : el('span', { class: 'club-address-chip', title: address }, el('code', {}, short)));
    }
    facts.push(el('div', { class: 'club-fact' },
      el('dt', { class: 'club-fact-label' },
        el('span', { class: 'club-fact-icon is-creator', 'aria-hidden': 'true' }, caseIcon('user')),
        el('span', {}, t('lore.creator'))),
      el('dd', {}, ...dd),
    ));
  }
  const links = [];
  if (item.officialX) {
    links.push(el('a', { class: 'club-link club-link-x', href: item.officialX, target: '_blank', rel: 'noreferrer', 'aria-label': 'X', title: 'X' }, xLogoIcon()));
  }
  if (item.officialSite) {
    links.push(el('a', { class: 'club-link', href: item.officialSite, target: '_blank', rel: 'noreferrer', 'aria-label': t('common.officialSite'), title: t('common.officialSite') },
      caseIcon('globe', 'case-btn-icon club-link-icon'),
      el('span', {}, t('table.site')),
      caseIcon('external', 'case-btn-icon club-link-ext')));
  }
  links.push(el('a', { class: 'club-link club-view', href: endpoint, 'aria-label': t('cases.viewCase'), title: t('cases.viewCase') },
    caseIcon('eye', 'case-btn-icon club-link-icon'),
    el('span', {}, t('airdrop.case')),
    caseIcon('arrowRight', 'case-btn-icon club-link-arrow')));
  return el('div', { class: 'club-panel-inner' },
    el('p', { class: 'club-panel-summary' }, item.thesis),
    facts.length ? el('dl', { class: 'club-facts' }, ...facts) : null,
    el('div', { class: 'club-links' }, ...links),
  );
}

function renderCurated() {
  /* Keyed by CoinGecko id, with the dataset id as a second key for the
     rows whose CoinGecko id is null (see renderBoard). */
  const byId = new Map();
  for (const row of state.data?.cases || []) {
    if (row.coingeckoId) byId.set(row.coingeckoId, row);
    if (!byId.has(row.id)) byId.set(row.id, row);
  }
  const grid = $('caseGrid');
  grid.replaceChildren();
  const peakOf = (item) => byId.get(item.id)?.peakMarketCapUsd ?? null;
  const club = [...CASES].sort((a, b) => sortMode() === 'oldest'
    ? String(a.launch || '9999').localeCompare(String(b.launch || '9999'))
    : (peakOf(b) ?? -1) - (peakOf(a) ?? -1));
  const pendingLogos = [];
  const rows = new Map();
  /* Double-click / double-tap guard: a second click on the same
     row within 350ms is ignored, so it cannot cancel the smooth
     expand (open-then-instantly-close) mid-animation. */
  let lastToggleId = null;
  let lastToggleAt = 0;
  const setOpen = (item, open) => {
    const entry = rows.get(item.id);
    if (!entry) return;
    entry.row.classList.toggle('is-open', open);
    entry.head.setAttribute('aria-expanded', String(open));
    if ('inert' in entry.panel) entry.panel.inert = !open;
    entry.panel.setAttribute('aria-hidden', String(!open));
  };
  club.forEach((item) => {
    const study = byId.get(item.id);
    const registryToken = findToken({ id: item.id });
    const endpoint = registryToken?.articlePath || `/cases/${item.slug}/`;
    const mark = caseMark(item);
    if (mark.img) pendingLogos.push([mark.img, item.logo]);
    const panelId = `clubPanel-${item.id}`;
    const head = el('button', {
      type: 'button',
      class: 'club-row-head',
      'aria-expanded': 'false',
      'aria-controls': panelId,
      ondblclick: (event) => event.preventDefault(),
      onclick: () => {
        const now = performance.now();
        if (item.id === lastToggleId && now - lastToggleAt < 350) return;
        lastToggleId = item.id;
        lastToggleAt = now;
        const previousId = clubOpenId;
        clubOpenId = previousId === item.id ? null : item.id;
        if (previousId) {
          const previous = CASES.find((entry) => entry.id === previousId);
          if (previous) setOpen(previous, false);
        }
        if (clubOpenId) setOpen(item, true);
      },
    },
      mark.node,
      el('span', { class: 'club-row-main' },
        /* One top line: ticker, peak mcap right beside it, launch
           date pushed to the far-right corner (margin-left: auto). */
        el('span', { class: 'club-row-line' },
          el('strong', { class: 'club-row-sym' }, item.sym),
          el('span', { class: 'club-row-peak' },
            el('span', { class: 'club-row-peak-label' }, t('cases.peakMcap')),
            el('strong', { class: 'club-row-peak-value num' }, study ? fmtUsd(study.peakMarketCapUsd) : '—'),
          ),
          el('span', { class: 'club-row-date num' }, item.launch),
        ),
        el('span', { class: 'club-row-name' }, item.name),
        el('span', { class: 'club-row-summary' }, item.thesis),
      ),
    );
    const panel = el('div', { class: 'club-panel', id: panelId, 'aria-hidden': 'true' },
      clubPanel(item, study, endpoint));
    if ('inert' in panel) panel.inert = true;
    const row = el('div', { class: 'club-row' }, head, panel);
    rows.set(item.id, { row, head, panel });
    grid.append(row);
  });
  /* Logo srcs are assigned only now: every row — and its img — is
     connected to the document, so each fetch starts against a live
     element (round #65). */
  for (const [img, src] of pendingLogos) img.src = src;
  /* A locale switch re-renders the list; restore the open row
     without replaying the expand animation. */
  if (clubOpenId) {
    const item = CASES.find((entry) => entry.id === clubOpenId);
    const entry = item ? rows.get(item.id) : null;
    if (entry) {
      entry.row.classList.add('is-open', 'no-anim');
      entry.head.setAttribute('aria-expanded', 'true');
      if ('inert' in entry.panel) entry.panel.inert = false;
      entry.panel.setAttribute('aria-hidden', 'false');
      requestAnimationFrame(() => entry.row.classList.remove('no-anim'));
    } else {
      clubOpenId = null;
    }
  }
}

function render() {
  renderKpis();
  renderFilters();
  renderBoard();
  renderPeakChart();
  renderCurated();
}

async function init() {
  bindPeakScaleToggle();
  const [study, mcap, live] = await Promise.allSettled([fetchStudy(), fetchMcap(), fetchMemeMarket()]);
  if (live.status === 'fulfilled' && live.value) state.liveMcap = live.value;
  if (mcap.status === 'fulfilled') {
    state.mcap = mcap.value;
    buildPeakSteps();
  } else {
    console.error(mcap.reason);
    $('peakChart').innerHTML = inlineErrorState(mcap.reason?.message || 'Chart data unavailable');
  }
  if (study.status === 'fulfilled') {
    state.data = study.value;
    render();
  } else {
    console.error(study.reason);
    $('kpiCount').textContent = 'N/A';
    if (!state.mcap) $('kpiTotal').textContent = 'N/A';
    $('studyBoard').innerHTML = inlineErrorState(study.reason?.message || 'Study data unavailable');
    renderKpisSafe();
    renderCurated();
  }
  let resizeTimer;
  const observer = new ResizeObserver(() => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { if (state.mcap) renderPeakChart(); }, 80);
  });
  observer.observe($('peakChart'));
  /* The gutter is measured in the webfont's metrics; if JetBrains Mono
     lands after the first render, re-render once when fonts settle so
     the measurement is redone in the true font. */
  if (document.fonts?.ready) {
    document.fonts.ready.then(() => {
      if (pkFontsSettled) return;
      pkFontsSettled = true;
      if (state.mcap) renderPeakChart();
    });
  }
  window.addEventListener('localechange', render);
}

/* KPI/chart chrome when the study fetch failed but the mcap series
   landed (or vice versa): titles + latest total still render. */
function renderKpisSafe() {
  $('kpiCasesLabel').textContent = t('cases.memecoinCase');
  $('kpiCasesSub').textContent = t('cases.kpiCasesSub');
  $('kpiPeakLabel').textContent = t('cases.kpiPeakShort');
  $('peakChartTitle').textContent = t('cases.kpiPeak');
  $('studyBoardTitle').textContent = t('cases.memecoinCase');
  const latest = pk.steps?.[pk.steps.length - 1];
  if (latest) {
    $('kpiTotal').textContent = fmtUsd(latest.v);
    $('kpiUpdated').textContent = `${latest.live ? (state.liveMcap?.isCategoryTotal === false ? 'Basket' : 'LIVE') : t('common.snapshot')}: ${fmtMs(latest.t)}`;
  }
  renderPeakFooter();
  renderPeakChart();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
