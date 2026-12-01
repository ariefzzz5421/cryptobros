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

/* The chain mark that sits beside the launchpad name. A launchpad whose
   category spans chains ("Multi-chain") takes the chain its native token
   and verified launches actually live on. */
function launchpadIconChain(launchpad) {
  if (launchpad.chain && launchpad.chain.toLowerCase() !== 'multi-chain') return launchpad.chain;
  return launchpad.nativeToken?.chain || launchpad.chain;
}

/* Round #29: combined bar chart of cumulative (all-time) revenue per
   launchpad, from the baked DeFiLlama series sums in
   launchpad-extra.js. Pattern A mechanics: one column per launchpad,
   the tallest bar scaled against max x 1.2 so the plot keeps >=18%
   headroom, and tapping a column pins its figures into the readout
   above the chart (click-to-inspect). Platforms without a DeFiLlama
   fee protocol have no cumulative figure and no column. */
function readoutStat(label, value, sub = '') {
  return el('div', { class: 'lp-readout-stat' },
    el('small', {}, label),
    /* A pre-built element (the cumulative speed counter) is used
       as-is; plain strings get a fresh strong. */
    value instanceof Node ? value : el('strong', { class: 'num' }, value),
    sub ? el('small', {}, sub) : null,
  );
}

function launchpadChart(data) {
  const rows = data.launchpads
    .map((launchpad) => ({ launchpad, cumulative: launchpadCumulative(launchpad.id) }))
    .filter((row) => row.cumulative)
    .sort((a, b) => b.cumulative.revenueAllTime - a.cumulative.revenueAllTime);
  if (!rows.length) return el('p', { class: 'empty-state' }, t('common.unavailable'));
  const max = Math.max(...rows.map((row) => row.cumulative.revenueAllTime));

  const readout = el('div', { class: 'lp-readout' });
  /* v12 §6.3: the cumulative revenue figure is a speed counter. Its
     element persists across selections (re-inserted by every readout
     rebuild), so the reels roll from the previous launchpad's total. */
  const cumulativeValueEl = el('strong', { class: 'num' });
  const columns = [];
  const select = (index) => {
    columns.forEach((column, i) => column.classList.toggle('is-active', i === index));
    const { launchpad, cumulative } = rows[index];
    const volume = launchpadVolume(launchpad.id);
    setSpeedValue(cumulativeValueEl, fmtUsd(cumulative.revenueAllTime));
    readout.replaceChildren(
      el('img', {
        class: 'row-logo', src: launchpad.logo, alt: '',
        width: '30', height: '30', loading: 'lazy', decoding: 'async',
        onerror: (event) => { event.currentTarget.src = '/assets/img/brand/crypto-bros-hex.svg'; },
      }),
      el('strong', {}, launchpad.name),
      chainIcon(launchpadIconChain(launchpad), { size: 18 }),
      readoutStat(t('projects.cumulativeRevenue'), cumulativeValueEl,
        t('projects.sinceDate').replace('{date}', fmtDate(cumulative.firstDate))),
      readoutStat(t('lp.volume30d'), volume ? fmtUsd(volume.volume30dUsd) : '—'),
      readoutStat(t('projects.revenue30d'), fmtUsd(launchpad.metrics.revenue30d)),
    );
  };
  const chart = el('div', { class: 'lp-chart' }, ...rows.map((row, index) => {
    const column = el('button', {
      type: 'button', class: 'lp-bar-col',
      onclick: () => select(index),
    },
      el('span', { class: 'lp-bar-value num' }, fmtUsd(row.cumulative.revenueAllTime)),
      el('span', { class: 'lp-bar' },
        el('i', { style: { height: `${(row.cumulative.revenueAllTime / (max * 1.2)) * 100}%` } })),
      el('span', { class: 'lp-bar-name' }, row.launchpad.name),
    );
    columns.push(column);
    return column;
  }));
  select(0);
  return el('div', {}, readout, chart);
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
   page from the same data — no refetch, no string left behind. */
let lastData = null;

function render(data) {
  lastData = data;
  $('launchpadChart').replaceChildren(launchpadChart(data));
  const verifiedCount = data.launchpads.reduce((sum, launchpad) => sum + launchpad.projects.length, 0);
  const leader = data.launchpads[0];
  $('launchpadLeader').textContent = leader?.name || t('common.unavailable');
  $('launchpadLeaderFees').textContent = leader ? `${fmtUsd(leader.metrics.fees30d)} · 30d` : t('lp.noFeeCoverage');
  $('launchpadCount').textContent = String(data.launchpads.length);
  $('candidateCount').textContent = t('lp.candidatesMonitored').replace('{count}', String(data.candidateCount));
  $('verifiedProjectCount').textContent = String(verifiedCount);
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
  /* The company board and the platforms panel do not depend on the
     launchpads payload: the board is baked data, the panel has its
     own fetch. Both render even if the payload below fails. */
  renderCompanyBoard();
  loadPlatforms();
  load().catch((error) => {
    console.error(error);
    setStatus(t('lp.statusUnavailable'), 'err');
    $('launchpadChart').replaceChildren(el('p', { class: 'error' }, error.message));
  });
}

window.addEventListener('localechange', () => {
  renderCompanyBoard();
  $('platformsTitle').textContent = t('projects.platformsTitle');
  if (platformsData) renderPlatforms();
  if (lastData) render(lastData);
});

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
