import { fmtUsd, el } from './utils.js';
import { setSpeedValue } from './speed-counter.js';
import { t, localeTag } from './i18n.js';
import { rankBoard, rankCard, tableScroll } from './ranking-board.js';
import { chainLabel } from './chain-brands.js';
import { chainIcon } from './chain-icons.js';
import { launchpadSlug, launchpadVolume, launchpadCumulative } from './launchpad-extra.js';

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

function cellSub(text, warn = false) {
  return text ? el('small', { class: `cell-sub${warn ? ' warn' : ''}` }, text) : null;
}

/* Round #29: the launchpad ranking is one table at every width (the
   card grid is gone). Every figure the cards carried rides here; the
   per-metric provenance notes become sub-lines under their values,
   and a launchpad's warning/note becomes a sub-line under its name. */
function launchpadRow(launchpad) {
  const native = launchpad.nativeToken;
  const cumulative = launchpadCumulative(launchpad.id);
  const isRanked = Number.isFinite(launchpad.rank);
  const metricNote = launchpad.metricsStale
    ? t('lp.fallbackSnapshot')
    : isRanked ? t('lp.rankingMetric') : t('lp.notIndexed');
  const revenueNote = launchpad.metricsStale
    ? t('lp.defillamaFallback')
    : Number.isFinite(launchpad.metrics.revenue30d) ? '' : t('lp.notIndexed');
  const chainIco = chainIcon(launchpadIconChain(launchpad), { size: 18 });
  chainIco.classList.add('lp-chain-ico');
  return el('tr', {},
    el('td', { class: 'muted num' }, isRanked ? String(launchpad.rank).padStart(2, '0') : t('lp.tracked')),
    el('td', {}, el('span', { class: 'lp-name-cell' },
      el('img', {
        class: 'row-logo', src: launchpad.logo, alt: t('lp.logoAlt').replace('{name}', launchpad.name),
        width: '30', height: '30', loading: 'lazy', decoding: 'async',
        onerror: (event) => { event.currentTarget.src = '/assets/img/brand/crypto-bros-hex.svg'; },
      }),
      el('span', {},
        el('a', { class: 'launchpad-token-link', href: `/launchpads/${launchpadSlug(launchpad.name)}/` }, launchpad.name),
        cellSub(launchpad.warning, true),
        cellSub(launchpad.note),
      ),
      chainIco,
    )),
    el('td', { class: 'r num' }, fmtUsd(launchpad.metrics.fees30d), cellSub(metricNote)),
    el('td', { class: 'r num' }, fmtUsd(launchpad.metrics.revenue30d), cellSub(revenueNote)),
    el('td', { class: 'r num' },
      cumulative ? fmtUsd(cumulative.revenueAllTime) : '—',
      cellSub(cumulative
        ? t('projects.sinceDate').replace('{date}', fmtDate(cumulative.firstDate))
        : t('projects.earningsNotReported'))),
    el('td', {},
      native ? native.symbol : t('lp.noneVerified'),
      cellSub(native ? `${native.relationship} · ${fmtUsd(native.marketCap)}` : t('lp.ratioDisabled'))),
    el('td', { class: 'r num' }, String(launchpad.verifiedLaunchedTokens), cellSub(t('lp.categoryCoverage'))),
    el('td', {},
      launchpad.topLaunchedToken?.sym || t('common.unavailable'),
      cellSub(Number.isFinite(launchpad.topLaunchedToken?.mcap)
        ? fmtUsd(launchpad.topLaunchedToken.mcap)
        : launchpad.topLaunchedToken ? t('lp.mcapUnavailable') : '')),
  );
}

function launchpadTable(data) {
  const table = el('table', { class: 'data-table launchpad-table' });
  table.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, '#'),
    el('th', { scope: 'col' }, t('lp.launchpad')),
    el('th', { class: 'r', scope: 'col' }, t('lp.fees30dShort')),
    el('th', { class: 'r', scope: 'col' }, t('lp.revenue30dShort')),
    el('th', { class: 'r', scope: 'col' }, t('projects.cumulativeRevenue')),
    el('th', { scope: 'col' }, t('lp.platformToken')),
    el('th', { class: 'r', scope: 'col' }, t('lp.verifiedLaunches')),
    el('th', { scope: 'col' }, t('lp.topLaunchedToken')),
  )));
  table.append(el('tbody', {}, ...data.launchpads.map((launchpad) => launchpadRow(launchpad))));
  return el('div', { class: 'panel launchpad-table-panel' },
    tableScroll(table, t('lp.launchpad')));
}

/* Ranking by trailing-30d DEX volume from the captured DeFiLlama snapshot
   (launchpad-extra.js). Launchpads without a launchpad-specific volume
   series keep "—" and sort below every verified figure — volume is never
   inferred from fees. */
function volumeBoard(data) {
  const rows = data.launchpads
    .map((launchpad) => ({ launchpad, volume: launchpadVolume(launchpad.id) }))
    .sort((a, b) => (b.volume?.volume30dUsd ?? -1) - (a.volume?.volume30dUsd ?? -1));
  let verifiedRank = 0;
  const ranked = rows.map((row) => ({
    ...row,
    rank: row.volume ? String(++verifiedRank) : '—',
  }));

  const table = el('table', { class: 'data-table launchpad-volume-table' });
  table.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, '#'),
    el('th', { scope: 'col' }, t('lp.launchpad')),
    el('th', { scope: 'col' }, t('common.chain')),
    el('th', { class: 'r', scope: 'col' }, t('lp.volume30d')),
    el('th', { class: 'r', scope: 'col' }, t('projects.fees30d')),
    el('th', { class: 'r', scope: 'col' }, t('projects.revenue30d')),
  )));
  table.append(el('tbody', {}, ...ranked.map(({ launchpad, volume, rank }) => el('tr', {},
    el('td', { class: 'muted num' }, rank),
    el('td', {}, el('a', { class: 'coin-cell launchpad-token-link', href: `/launchpads/${launchpadSlug(launchpad.name)}/` },
      el('img', {
        class: 'row-logo', src: launchpad.logo, alt: '',
        width: '30', height: '30', loading: 'lazy', decoding: 'async',
        onerror: (event) => { event.currentTarget.src = '/assets/img/brand/crypto-bros-hex.svg'; },
      }),
      el('span', {}, el('strong', {}, launchpad.name)),
    )),
    el('td', {}, launchpad.chain === 'Multi-chain'
      ? el('span', {}, t('lp.multiChain'))
      : el('span', { class: 'chain-cell' },
        chainIcon(launchpad.chain, { size: 18 }), el('span', {}, chainLabel(launchpad.chain)))),
    el('td', { class: 'r num' }, volume ? fmtUsd(volume.volume30dUsd) : el('span', { class: 'muted' }, '—')),
    el('td', { class: 'r num' }, fmtUsd(launchpad.metrics.fees30d)),
    el('td', { class: 'r num' }, fmtUsd(launchpad.metrics.revenue30d)),
  ))));

  const cards = ranked.map(({ launchpad, volume, rank }) => rankCard({
    rank,
    logo: el('img', {
      class: 'row-logo', src: launchpad.logo, alt: '',
      width: '30', height: '30', loading: 'lazy', decoding: 'async',
      onerror: (event) => { event.currentTarget.src = '/assets/img/brand/crypto-bros-hex.svg'; },
    }),
    title: launchpad.name,
    subtitle: launchpad.chain === 'Multi-chain' ? t('lp.multiChain') : chainLabel(launchpad.chain),
    href: `/launchpads/${launchpadSlug(launchpad.name)}/`,
    metrics: [
      { label: t('lp.volume30d'), value: volume ? fmtUsd(volume.volume30dUsd) : '—' },
      { label: t('projects.fees30d'), value: fmtUsd(launchpad.metrics.fees30d) },
      { label: t('projects.revenue30d'), value: fmtUsd(launchpad.metrics.revenue30d) },
    ],
  }));

  return rankBoard({ table, cards, label: t('lp.boardVolumeAria') });
}

/* The last payload is kept so a locale switch re-renders the whole
   page from the same data — no refetch, no string left behind. */
let lastData = null;

function render(data) {
  lastData = data;
  $('launchpadVolumeTable').replaceChildren(volumeBoard(data));
  $('launchpadChart').replaceChildren(launchpadChart(data));
  const verifiedCount = data.launchpads.reduce((sum, launchpad) => sum + launchpad.projects.length, 0);
  const leader = data.launchpads[0];
  $('launchpadLeader').textContent = leader?.name || t('common.unavailable');
  $('launchpadLeaderFees').textContent = leader ? `${fmtUsd(leader.metrics.fees30d)} · 30d` : t('lp.noFeeCoverage');
  $('launchpadCount').textContent = String(data.launchpads.length);
  $('candidateCount').textContent = t('lp.candidatesMonitored').replace('{count}', String(data.candidateCount));
  $('verifiedProjectCount').textContent = String(verifiedCount);
  $('launchpadMethod').textContent = data.methodology;
  $('launchpadRanking').replaceChildren(launchpadTable(data));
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
  load().catch((error) => {
    console.error(error);
    setStatus(t('lp.statusUnavailable'), 'err');
    $('launchpadRanking').replaceChildren(el('p', { class: 'error' }, error.message));
  });
}

window.addEventListener('localechange', () => {
  if (lastData) render(lastData);
});

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
