import { fmtClock, fmtUsd, el } from './utils.js';
import { tokenDetailHref } from './token-registry.js';
import { brandedSourceLink, sourceLogo } from './source-brands.js';
import { rankBoard, rankCard } from './ranking-board.js';
import { chainBadge, chainLabel } from './chain-brands.js';
import { chainIcon } from './chain-icons.js';
import { LAUNCHPAD_VOLUME_AS_OF, launchpadVolume, tokenCreator } from './launchpad-extra.js';

const $ = (id) => document.getElementById(id);

function setStatus(text, kind = 'busy') {
  $('statusText').textContent = text;
  $('statusDot').className = `dot ${kind}`;
}

function comparisonView(launchpad, project) {
  const comparison = project.platformComparison;
  const platformSymbol = launchpad.nativeToken?.symbol;
  if (!platformSymbol) {
    return el('div', { class: 'launchpad-ratio is-unavailable' },
      el('strong', {}, 'N/A'),
      el('small', {}, 'No verified native token'),
    );
  }
  if (!comparison) {
    return el('div', { class: 'launchpad-ratio is-unavailable' },
      el('strong', {}, 'N/A'),
      el('small', {}, 'Market cap comparison unavailable'),
    );
  }
  if (comparison.direction === 'platform-larger') {
    const multiple = comparison.platformToProjectMultiple;
    return el('div', { class: 'launchpad-ratio' },
      el('strong', { class: 'num' }, `1 : ${multiple.toFixed(2)}`),
      el('small', {}, `Project : ${platformSymbol} · ${platformSymbol} is ${multiple.toFixed(2)}× larger`),
    );
  }
  const multiple = comparison.projectToPlatformMultiple;
  return el('div', { class: 'launchpad-ratio' },
    el('strong', { class: 'num' }, `${multiple.toFixed(2)} : 1`),
    el('small', {}, `Project : ${platformSymbol} · project is ${multiple.toFixed(2)}× larger`),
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
  const note = el('span', { class: 'copy-note', 'aria-hidden': 'true' }, 'Copied');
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
      copyButton(project.contract, 'Copy contract address'))),
    el('td', {}, chainBadge(project.chain)),
    el('td', {}, el('a', {
      class: 'provenance-badge', href: project.launchpadSource, target: '_blank', rel: 'noreferrer',
    }, 'Verified')),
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
      { label: 'Market cap', value: fmtUsd(project.mcap), note: project.marketSource || null },
      { label: '24h volume', value: fmtUsd(project.vol) },
      {
        label: platformSymbol ? `Project : ${platformSymbol}` : 'Project : platform',
        value: ratio,
      },
    ],
    detailsLabel: 'Contract and provenance',
    details: [
      iconRow(chainIcon(project.chain, { size: 16 }), 'Chain',
        el('span', {}, chainLabel(project.chain))),
      iconRow(glyph('contract'), 'Contract',
        addressBlock(project.contract, 'Copy contract address')),
      ...(tokenCreator(project.contract)
        ? [iconRow(glyph('creator'), 'Creator',
          addressBlock(tokenCreator(project.contract), 'Copy creator address'))]
        : []),
      iconRow(glyph('shield'), 'Provenance',
        el('a', {
          class: 'provenance-badge', href: project.launchpadSource, target: '_blank', rel: 'noreferrer',
        }, 'Verified launch source')),
      iconRow(glyph('chart'), 'Chart',
        project.dexScreenerUrl
          ? el('a', {
            class: 'source-icon-link is-small', href: project.dexScreenerUrl,
            target: '_blank', rel: 'noreferrer', 'aria-label': 'DEX Screener chart',
          }, sourceLogo(project.dexScreenerUrl))
          : el('span', { class: 'muted' }, 'Unavailable')),
    ],
  });
}

function projectsTable(launchpad) {
  if (!launchpad.projects.length) {
    return el('p', { class: 'empty-state' },
      launchpad.warning || 'No launched projects meet the exact-contract provenance rule yet.');
  }
  const table = el('table', { class: 'data-table launchpad-token-table' });
  table.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, '#'),
    el('th', { scope: 'col' }, 'Token'),
    el('th', { class: 'r', scope: 'col' }, 'Market cap'),
    el('th', { class: 'r', scope: 'col' }, '24h volume'),
    el('th', { scope: 'col' }, 'Contract'),
    el('th', { scope: 'col' }, 'Chain'),
    el('th', { scope: 'col' }, 'Provenance'),
    el('th', { scope: 'col' }, 'Project : platform'),
    el('th', { class: 'r', scope: 'col' }, 'Chart'),
  )));
  table.append(el('tbody', {}, ...launchpad.projects.map((project, index) => tokenRow(launchpad, project, index))));
  return rankBoard({
    table,
    cards: launchpad.projects.map((project, index) => tokenCard(launchpad, project, index)),
    label: `Tokens launched on ${launchpad.name}`,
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
    ? `fallback snapshot · ${fmtClock(launchpad.metricsAsOf)}`
    : isRanked ? 'ranking metric' : 'not separately indexed';
  return el('article', { class: 'panel launchpad-analytics-card', id: `launchpad-${launchpad.id}` },
    el('header', { class: 'launchpad-card-header' },
      el('span', { class: `launchpad-rank num${isRanked ? '' : ' is-unranked'}` },
        isRanked ? String(launchpad.rank).padStart(2, '0') : 'TRACKED'),
      el('img', {
        class: 'platform-logo', src: launchpad.logo, alt: `${launchpad.name} logo`,
        width: '54', height: '54', loading: 'lazy', decoding: 'async',
        onerror: (event) => { event.currentTarget.src = '/assets/img/brand/crypto-bros-hex.svg'; },
      }),
      el('div', { class: 'launchpad-card-title' },
        el('h2', {}, el('span', {}, launchpad.name), chainIcon(launchpadIconChain(launchpad), { size: 22 })),
      ),
      el('time', { class: 'launchpad-asof', datetime: new Date(fetchedAt).toISOString() },
        `As of ${fmtClock(fetchedAt)}`),
    ),
    el('div', { class: 'launchpad-metric-grid' },
      metric('30d fees', fmtUsd(launchpad.metrics.fees30d), metricNote),
      metric('30d revenue', fmtUsd(launchpad.metrics.revenue30d), launchpad.metricsStale
        ? 'DeFiLlama fallback' : Number.isFinite(launchpad.metrics.revenue30d) ? '' : 'not separately indexed'),
      metric('Platform token', native ? native.symbol : 'None verified', native
        ? `${native.relationship} · ${fmtUsd(native.marketCap)}` : 'ratio disabled'),
      metric('Verified launches', String(launchpad.verifiedLaunchedTokens), 'current category coverage'),
      metric('Top launched token', launchpad.topLaunchedToken?.sym || 'Unavailable',
        Number.isFinite(launchpad.topLaunchedToken?.mcap)
          ? fmtUsd(launchpad.topLaunchedToken.mcap) : launchpad.topLaunchedToken ? 'market cap unavailable' : ''),
    ),
    el('div', { class: 'launchpad-table-head' },
      el('div', {}, el('p', { class: 'eyebrow' }, 'Contract-verified ranking'), el('h3', {}, 'Top tokens launched here')),
      el('span', { class: 'coverage-count' }, `${launchpad.projects.length} shown · max 10`),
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
    el('th', { scope: 'col' }, 'Launchpad'),
    el('th', { scope: 'col' }, 'Chain'),
    el('th', { class: 'r', scope: 'col' }, 'Volume · 30d'),
    el('th', { class: 'r', scope: 'col' }, 'Fees · 30d'),
    el('th', { class: 'r', scope: 'col' }, 'Revenue · 30d'),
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
      ? el('span', {}, 'Multi-chain')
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
    subtitle: launchpad.chain === 'Multi-chain' ? 'Multi-chain' : chainLabel(launchpad.chain),
    href: `#launchpad-${launchpad.id}`,
    metrics: [
      { label: 'Volume · 30d', value: volume ? fmtUsd(volume.volume30dUsd) : '—' },
      { label: 'Fees · 30d', value: fmtUsd(launchpad.metrics.fees30d) },
      { label: 'Revenue · 30d', value: fmtUsd(launchpad.metrics.revenue30d) },
    ],
  }));

  return rankBoard({ table, cards, label: 'Launchpads ranked by 30-day trading volume' });
}

function render(data) {
  $('launchpadVolumeTable').replaceChildren(volumeBoard(data));
  const asOf = new Date(`${LAUNCHPAD_VOLUME_AS_OF}T00:00:00Z`)
    .toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  $('launchpadVolumeSource').replaceChildren(
    brandedSourceLink({ label: 'DeFiLlama', url: 'https://defillama.com', className: 'lore-source-chip' }),
    el('span', { class: 'muted' }, `DEX volume · trailing 30 days · snapshot ${asOf} · "—" = no launchpad-specific volume series`),
  );
  const verifiedCount = data.launchpads.reduce((sum, launchpad) => sum + launchpad.projects.length, 0);
  const leader = data.launchpads[0];
  $('launchpadLeader').textContent = leader?.name || 'Unavailable';
  $('launchpadLeaderFees').textContent = leader ? `${fmtUsd(leader.metrics.fees30d)} · 30d` : 'No fee coverage';
  $('launchpadCount').textContent = String(data.launchpads.length);
  $('candidateCount').textContent = `${data.candidateCount} candidates monitored`;
  $('verifiedProjectCount').textContent = String(verifiedCount);
  $('launchpadMethod').textContent = data.methodology;
  $('updatedAt').textContent = fmtClock(data.fetchedAt);
  $('launchpadRanking').replaceChildren(...data.launchpads.map((launchpad) => launchpadCard(launchpad, data.fetchedAt)));
  setStatus(data.partial ? 'Launchpad ranking ready · source coverage partial' : 'Launchpad ranking ready', data.partial ? 'busy' : 'ok');
}

async function load() {
  setStatus('Loading 30-day fees and verified projects…', 'busy');
  const response = await fetch('/api/market/?resource=launchpads', { headers: { accept: 'application/json' } });
  if (!response.ok) throw new Error(`Backend HTTP ${response.status}`);
  const payload = await response.json();
  if (!payload?.ok) throw new Error(payload?.error || 'Launchpad analytics unavailable');
  render(payload);
}

function init() {
  load().catch((error) => {
    console.error(error);
    setStatus('Launchpad analytics unavailable', 'err');
    $('launchpadRanking').replaceChildren(el('p', { class: 'error' }, error.message));
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
