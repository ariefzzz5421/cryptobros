import { fmtClock, fmtUsd, el } from './utils.js';
import { t, localeTag } from './i18n.js';
import { tokenDetailHref } from './token-registry.js';
import { brandedSourceLink, sourceLogo } from './source-brands.js';
import { rankBoard, rankCard } from './ranking-board.js';
import { chainBadge, chainLabel } from './chain-brands.js';
import { chainIcon } from './chain-icons.js';
import { LAUNCHPAD_VOLUME_AS_OF, launchpadVolume, tokenCreator } from './launchpad-extra.js';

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

function comparisonView(launchpad, project) {
  const comparison = project.platformComparison;
  const platformSymbol = launchpad.nativeToken?.symbol;
  if (!platformSymbol) {
    return el('div', { class: 'launchpad-ratio is-unavailable' },
      el('strong', {}, 'N/A'),
      el('small', {}, t('lp.noNativeToken')),
    );
  }
  if (!comparison) {
    return el('div', { class: 'launchpad-ratio is-unavailable' },
      el('strong', {}, 'N/A'),
      el('small', {}, t('lp.comparisonUnavailable')),
    );
  }
  if (comparison.direction === 'platform-larger') {
    const multiple = comparison.platformToProjectMultiple;
    return el('div', { class: 'launchpad-ratio' },
      el('strong', { class: 'num' }, `1 : ${multiple.toFixed(2)}`),
      el('small', {}, t('lp.projectIsLarger')
        .replaceAll('{sym}', platformSymbol)
        .replace('{x}', multiple.toFixed(2))),
    );
  }
  const multiple = comparison.projectToPlatformMultiple;
  return el('div', { class: 'launchpad-ratio' },
    el('strong', { class: 'num' }, `${multiple.toFixed(2)} : 1`),
    el('small', {}, t('lp.projectTokenIsLarger')
      .replaceAll('{sym}', platformSymbol)
      .replace('{x}', multiple.toFixed(2))),
  );
}

/* Small stroke icons for the token evidence rows (lucide path data,
   drawn inline so the rows read as symbols, not label paragraphs). */
const ICON_PATHS = {
  contract: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  creator: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  chart: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="m19 9-5 5-4-4-3 3"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
};

function glyph(name) {
  const wrap = el('span', { class: 'detail-glyph', 'aria-hidden': 'true' });
  wrap.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[name]}</svg>`;
  return wrap;
}

/* Icon-only copy button: swaps to a check with a brief "Copied" note. */
function copyButton(value, label) {
  const note = el('span', { class: 'copy-note', 'aria-hidden': 'true' }, t('lp.copied'));
  const button = el('button', {
    class: 'copy-btn', type: 'button', 'aria-label': label, title: label,
  }, glyph('copy'), glyph('check'));
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const area = document.createElement('textarea');
      area.value = value;
      document.body.append(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    button.classList.add('is-copied');
    note.classList.add('is-shown');
    setTimeout(() => {
      button.classList.remove('is-copied');
      note.classList.remove('is-shown');
    }, 1400);
  });
  return el('span', { class: 'copy-wrap' }, button, note);
}

/* Full address in mono with its copy affordance beside it. */
function addressBlock(address, copyLabel) {
  return el('span', { class: 'addr-copy' },
    el('code', { class: 'addr-code', title: address }, address),
    copyButton(address, copyLabel),
  );
}

/* A details row whose label is a small symbolic icon (screen readers get
   the sr-only text), keeping the evidence block icon-led. */
function iconRow(iconNode, srText, value) {
  return {
    label: el('span', { class: 'detail-ico' }, iconNode, el('span', { class: 'sr-only' }, srText)),
    value,
  };
}

function metric(label, value, note = '') {
  return el('div', { class: 'launchpad-metric' },
    el('span', {}, label),
    el('strong', { class: 'num' }, value),
    note ? el('small', {}, note) : null,
  );
}

function tokenRow(launchpad, project, index) {
  const detailUrl = tokenDetailHref({
    ...project,
    coingeckoId: project.id,
  });
  return el('tr', {},
    el('td', { class: 'muted num' }, String(index + 1)),
    el('td', {}, el('a', { class: 'coin-cell launchpad-token-link', href: detailUrl },
      el('img', {
        class: 'row-logo', src: project.image || '/assets/img/brand/crypto-bros-hex.svg', alt: '',
        width: '30', height: '30', loading: 'lazy', decoding: 'async',
      }),
      el('span', {}, el('strong', {}, project.name), el('small', {}, project.sym)),
    )),
    el('td', { class: 'r num' },
      fmtUsd(project.mcap),
      project.marketSource ? el('small', { class: 'market-source-note' }, project.marketSource) : null),
    el('td', { class: 'r num' }, fmtUsd(project.vol)),
    el('td', {}, el('span', { class: 'contract-with-copy' },
      el('code', { class: 'contract-cell', title: project.contract }, project.contract),
      copyButton(project.contract, t('lp.copyContract')))),
    el('td', {}, chainBadge(project.chain)),
    el('td', {}, el('a', {
      class: 'provenance-badge', href: project.launchpadSource, target: '_blank', rel: 'noreferrer',
    }, t('lp.verified'))),
    el('td', {}, comparisonView(launchpad, project)),
    el('td', { class: 'r' }, project.dexScreenerUrl
      ? brandedSourceLink({ label: 'DEX Screener', url: project.dexScreenerUrl, className: 'source-icon-link' })
      : el('span', { class: 'muted' }, '—')),
  );
}

/* The phone presentation of the same row. Market cap and 24h volume are what
   the page exists to show, so they are visible without any interaction; chain
   and platform ratio follow; contract, provenance and the chart link — the
   evidence a reader opens deliberately — sit behind a disclosure. */
function tokenCard(launchpad, project, index) {
  const detailUrl = tokenDetailHref({ ...project, coingeckoId: project.id });
  const platformSymbol = launchpad.nativeToken?.symbol;
  const comparison = project.platformComparison;
  const ratio = !platformSymbol || !comparison
    ? 'N/A'
    : comparison.direction === 'platform-larger'
      ? `1 : ${comparison.platformToProjectMultiple.toFixed(2)}`
      : `${comparison.projectToPlatformMultiple.toFixed(2)} : 1`;

  return rankCard({
    rank: String(index + 1),
    logo: el('img', {
      class: 'row-logo', src: project.image || '/assets/img/brand/crypto-bros-hex.svg', alt: '',
      width: '30', height: '30', loading: 'lazy', decoding: 'async',
    }),
    title: project.name,
    subtitle: `${project.sym} · ${chainLabel(project.chain)}`,
    href: detailUrl,
    metrics: [
      { label: t('common.marketCap'), value: fmtUsd(project.mcap), note: project.marketSource || null },
      { label: t('common.volume24h'), value: fmtUsd(project.vol) },
      {
        label: platformSymbol ? t('lp.projectLabel').replace('{sym}', platformSymbol) : t('lp.projectPlatform'),
        value: ratio,
      },
    ],
    detailsLabel: t('lp.contractProvenance'),
    details: [
      iconRow(chainIcon(project.chain, { size: 16 }), t('common.chain'),
        el('span', {}, chainLabel(project.chain))),
      iconRow(glyph('contract'), t('label.contract'),
        addressBlock(project.contract, t('lp.copyContract'))),
      ...(tokenCreator(project.contract)
        ? [iconRow(glyph('creator'), t('lore.creator'),
          addressBlock(tokenCreator(project.contract), t('lp.copyCreator')))]
        : []),
      iconRow(glyph('shield'), t('lp.provenance'),
        el('a', {
          class: 'provenance-badge', href: project.launchpadSource, target: '_blank', rel: 'noreferrer',
        }, t('lp.verifiedLaunchSource'))),
      iconRow(glyph('chart'), t('lp.chart'),
        project.dexScreenerUrl
          ? el('a', {
            class: 'source-icon-link is-small', href: project.dexScreenerUrl,
            target: '_blank', rel: 'noreferrer', 'aria-label': t('lp.dexChart'),
          }, sourceLogo(project.dexScreenerUrl))
          : el('span', { class: 'muted' }, t('common.unavailable'))),
    ],
  });
}

function projectsTable(launchpad) {
  if (!launchpad.projects.length) {
    return el('p', { class: 'empty-state' },
      launchpad.warning || t('lp.noProjects'));
  }
  const table = el('table', { class: 'data-table launchpad-token-table' });
  table.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, '#'),
    el('th', { scope: 'col' }, t('common.token')),
    el('th', { class: 'r', scope: 'col' }, t('common.marketCap')),
    el('th', { class: 'r', scope: 'col' }, t('common.volume24h')),
    el('th', { scope: 'col' }, t('label.contract')),
    el('th', { scope: 'col' }, t('common.chain')),
    el('th', { scope: 'col' }, t('lp.provenance')),
    el('th', { scope: 'col' }, t('lp.projectPlatform')),
    el('th', { class: 'r', scope: 'col' }, t('lp.chart')),
  )));
  table.append(el('tbody', {}, ...launchpad.projects.map((project, index) => tokenRow(launchpad, project, index))));
  return rankBoard({
    table,
    cards: launchpad.projects.map((project, index) => tokenCard(launchpad, project, index)),
    label: t('lp.tokensLaunchedOn').replace('{name}', launchpad.name),
  });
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
        el('h2', {}, el('span', {}, launchpad.name), chainIcon(launchpadIconChain(launchpad), { size: 22 })),
      ),
      el('time', { class: 'launchpad-asof', datetime: new Date(fetchedAt).toISOString() },
        t('lp.asOf').replace('{time}', fmtClock(fetchedAt))),
    ),
    el('div', { class: 'launchpad-metric-grid' },
      metric(t('lp.fees30dShort'), fmtUsd(launchpad.metrics.fees30d), metricNote),
      metric(t('lp.revenue30dShort'), fmtUsd(launchpad.metrics.revenue30d), launchpad.metricsStale
        ? t('lp.defillamaFallback') : Number.isFinite(launchpad.metrics.revenue30d) ? '' : t('lp.notIndexed')),
      metric(t('lp.platformToken'), native ? native.symbol : t('lp.noneVerified'), native
        ? `${native.relationship} · ${fmtUsd(native.marketCap)}` : t('lp.ratioDisabled')),
      metric(t('lp.verifiedLaunches'), String(launchpad.verifiedLaunchedTokens), t('lp.categoryCoverage')),
      metric(t('lp.topLaunchedToken'), launchpad.topLaunchedToken?.sym || t('common.unavailable'),
        Number.isFinite(launchpad.topLaunchedToken?.mcap)
          ? fmtUsd(launchpad.topLaunchedToken.mcap) : launchpad.topLaunchedToken ? t('lp.mcapUnavailable') : ''),
    ),
    el('div', { class: 'launchpad-table-head' },
      el('div', {}, el('h3', {}, t('route.launchpadCases'))),
      el('span', { class: 'coverage-count' }, t('lp.shownMax').replace('{count}', String(launchpad.projects.length))),
    ),
    projectsTable(launchpad),
    el('footer', { class: 'launchpad-card-footer' },
      el('div', { class: 'launchpad-source-row' },
        ...launchpad.sources.map((source) => brandedSourceLink({ ...source, className: 'lore-source-chip' })),
      ),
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
    el('td', {}, el('a', { class: 'coin-cell launchpad-token-link', href: `#launchpad-${launchpad.id}` },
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
    href: `#launchpad-${launchpad.id}`,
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
  const asOf = new Date(`${LAUNCHPAD_VOLUME_AS_OF}T00:00:00Z`)
    .toLocaleDateString(localeTag(), { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  $('launchpadVolumeSource').replaceChildren(
    brandedSourceLink({ label: 'DeFiLlama', url: 'https://defillama.com', className: 'lore-source-chip' }),
    el('span', { class: 'muted' }, t('lp.volumeSourceNote').replace('{date}', asOf)),
  );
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
