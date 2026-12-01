import { fmtClock, fmtUsd, el } from './utils.js';
import { t, localeTag } from './i18n.js';
import { rankBoard, rankCard } from './ranking-board.js';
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

function metric(label, value, note = '') {
  return el('div', { class: 'launchpad-metric' },
    el('span', {}, label),
    el('strong', { class: 'num' }, value),
    note ? el('small', {}, note) : null,
  );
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

function launchpadCard(launchpad, fetchedAt) {
  const native = launchpad.nativeToken;
  const cumulative = launchpadCumulative(launchpad.id);
  const isRanked = Number.isFinite(launchpad.rank);
  const metricNote = launchpad.metricsStale
    ? t('lp.fallbackSnapshot').replace('{time}', fmtClock(launchpad.metricsAsOf))
    : isRanked ? t('lp.rankingMetric') : t('lp.notIndexed');
  return el('article', { class: 'panel launchpad-analytics-card', id: `launchpad-${launchpad.id}` },
    el('header', { class: 'launchpad-card-header' },
      el('span', { class: `launchpad-rank num${isRanked ? '' : ' is-unranked'}` },
        isRanked ? String(launchpad.rank).padStart(2, '0') : t('lp.tracked')),
      el('img', {
        class: 'platform-logo', src: launchpad.logo, alt: t('lp.logoAlt').replace('{name}', launchpad.name),
        width: '54', height: '54', loading: 'lazy', decoding: 'async',
        onerror: (event) => { event.currentTarget.src = '/assets/img/brand/crypto-bros-hex.svg'; },
      }),
      el('div', { class: 'launchpad-card-title' },
        el('h2', {}, el('a', { class: 'launchpad-card-link', href: `/launchpads/${launchpadSlug(launchpad.name)}/` },
          el('span', {}, launchpad.name), chainIcon(launchpadIconChain(launchpad), { size: 22 }))),
      ),
      el('time', { class: 'launchpad-asof', datetime: new Date(fetchedAt).toISOString() },
        t('lp.asOf').replace('{time}', fmtClock(fetchedAt))),
    ),
    el('div', { class: 'launchpad-metric-grid' },
      metric(t('lp.fees30dShort'), fmtUsd(launchpad.metrics.fees30d), metricNote),
      metric(t('lp.revenue30dShort'), fmtUsd(launchpad.metrics.revenue30d), launchpad.metricsStale
        ? t('lp.defillamaFallback') : Number.isFinite(launchpad.metrics.revenue30d) ? '' : t('lp.notIndexed')),
      /* Round #28: cumulative-revenue preview from the baked DeFiLlama
         all-time series sum (launchpad-extra.js); a platform with no
         DeFiLlama fee protocol shows —, never an estimate. */
      metric(t('projects.cumulativeRevenue'),
        cumulative ? fmtUsd(cumulative.revenueAllTime) : '—',
        cumulative
          ? t('projects.sinceDate').replace('{date}', fmtDate(cumulative.firstDate))
          : t('projects.earningsNotReported')),
      metric(t('lp.platformToken'), native ? native.symbol : t('lp.noneVerified'), native
        ? `${native.relationship} · ${fmtUsd(native.marketCap)}` : t('lp.ratioDisabled')),
      metric(t('lp.verifiedLaunches'), String(launchpad.verifiedLaunchedTokens), t('lp.categoryCoverage')),
      metric(t('lp.topLaunchedToken'), launchpad.topLaunchedToken?.sym || t('common.unavailable'),
        Number.isFinite(launchpad.topLaunchedToken?.mcap)
          ? fmtUsd(launchpad.topLaunchedToken.mcap) : launchpad.topLaunchedToken ? t('lp.mcapUnavailable') : ''),
    ),
    /* Round #24: the token evidence block moved to the launchpad's
       detail endpoint (/launchpads/<slug>/); the card links there
       from its title and this footer link instead. Round #28: the
       footer's source-chips row is gone — source URLs stay in the
       payload/backend data, not the UI. */
    el('footer', { class: 'launchpad-card-footer' },
      el('a', { class: 'text-link', href: `/launchpads/${launchpadSlug(launchpad.name)}/` },
        t('lp.tokensLaunchedOn').replace('{name}', launchpad.name)),
      launchpad.warning ? el('p', { class: 'note warn' }, launchpad.warning) : null,
      launchpad.note ? el('p', { class: 'note' }, launchpad.note) : null,
    ),
  );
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
  const verifiedCount = data.launchpads.reduce((sum, launchpad) => sum + launchpad.projects.length, 0);
  const leader = data.launchpads[0];
  $('launchpadLeader').textContent = leader?.name || t('common.unavailable');
  $('launchpadLeaderFees').textContent = leader ? `${fmtUsd(leader.metrics.fees30d)} · 30d` : t('lp.noFeeCoverage');
  $('launchpadCount').textContent = String(data.launchpads.length);
  $('candidateCount').textContent = t('lp.candidatesMonitored').replace('{count}', String(data.candidateCount));
  $('verifiedProjectCount').textContent = String(verifiedCount);
  $('launchpadMethod').textContent = data.methodology;
  $('updatedAt').textContent = fmtClock(data.fetchedAt);
  $('launchpadRanking').replaceChildren(...data.launchpads.map((launchpad) => launchpadCard(launchpad, data.fetchedAt)));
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
