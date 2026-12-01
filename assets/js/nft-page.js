/* NFT history index.

   The set is curated around one event — the floor broke above 1 ETH — and
   historical inclusion is two conditions, not one floor:

     documented peak floor      >= 1 ETH
     documented lifetime volume >= 25 ETH

   The test is on the peak floor a collection reached, never on today's floor —
   a collection that once met the threshold stays a historical qualifier. Where
   lifetime volume has no source yet, the card says so; a 24h volume is never
   promoted into a lifetime one. */

import {
  NFT_CASES, NFT_UPDATES, HISTORICAL_RULE, RESEARCH_CUTOFF,
  nftMetrics, qualificationLabel,
} from './nft-config.js';
import { fmtEth, fmtEthCompact, fmtResearchDate, fetchNftFloors } from './nft-data.js';
import { rankBoard, rankCard } from './ranking-board.js';
import { fmtClock, el } from './utils.js';
import { startAutoRefresh } from './autorefresh.js';
import { chainIcon } from './chain-icons.js';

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

function liveFor(snapshot, item) {
  return snapshot?.collections?.[item.slug] || null;
}

function stat(label, value, note) {
  return el('div', { class: 'nft-stat' },
    el('span', {}, label),
    el('strong', { class: 'num' }, value),
    note ? el('small', {}, note) : null,
  );
}

function collectionLogo(item, live) {
  const initials = item.name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase();
  const wrap = el('span', { class: 'nft-card-logo-wrap', 'aria-label': `${item.name} logo` },
    el('span', { class: 'nft-card-logo-fallback', 'aria-hidden': 'true' }, initials),
  );
  const logo = el('img', {
    class: 'nft-card-logo',
    src: live?.image || item.logo,
    alt: '',
    width: 52,
    height: 52,
    loading: 'lazy',
    decoding: 'async',
    onerror: (event) => {
      const image = event.currentTarget;
      if (!image.dataset.localFallback) {
        image.dataset.localFallback = '1';
        image.src = item.logoFallback;
        return;
      }
      image.hidden = true;
      wrap.classList.add('is-fallback');
    },
  });
  wrap.prepend(logo);
  return wrap;
}

function card(item, live) {
  const metrics = nftMetrics(item, live);

  return el('article', { class: 'nft-card' },
    el('div', { class: 'nft-card-head' },
      collectionLogo(item, live),
      el('div', {},
        el('a', { class: 'nft-card-title', href: `/nft/${item.slug}/` }, item.name),
        el('small', {}, chainIcon(item.chain), ` ${item.chain} · launched ${fmtResearchDate(item.launch)} · mint ${item.mint}`),
      ),
    ),

    /* The four numbers the inclusion rule is actually about, visible without
       any interaction on any screen width. */
    el('div', { class: 'nft-card-stats' },
      stat('Current floor', Number.isFinite(metrics.currentFloorEth)
        ? fmtEth(metrics.currentFloorEth) : 'Unavailable'),
      stat('Peak floor', Number.isFinite(metrics.documentedPeakFloorEth)
        ? fmtEth(metrics.documentedPeakFloorEth, 1)
        : 'Not sourced', item.peakFloor?.at || null),
      stat('Lifetime volume', Number.isFinite(metrics.lifetimeVolumeEth)
        ? fmtEth(metrics.lifetimeVolumeEth, 0)
        : 'Unavailable', metrics.volumeSource || null),
      stat('24h volume', Number.isFinite(metrics.volume24hEth)
        ? fmtEth(metrics.volume24hEth, 1) : 'Unavailable'),
    ),

    /* Everything a reader opens deliberately, so the card stays short on a
       phone without hiding anything the rule depends on. */
    el('details', { class: 'nft-card-more' },
      el('summary', {}, 'Supply, marketplace and rule check'),
      el('dl', { class: 'rank-card-details' },
        el('dt', {}, 'Supply'), el('dd', { class: 'num' }, item.supply ? item.supply.toLocaleString('en-US') : 'Unavailable'),
        el('dt', {}, 'Mint price'), el('dd', {}, item.mint),
        el('dt', {}, 'Launch'), el('dd', {}, `${fmtResearchDate(item.launch)}${item.launchNote ? ` — ${item.launchNote}` : ''}`),
        el('dt', {}, 'Rule check'), el('dd', {}, qualificationLabel(metrics)),
        el('dt', {}, 'OpenSea'), el('dd', {}, el('a', {
          href: item.marketplace, target: '_blank', rel: 'noreferrer',
        }, 'View collection')),
      ),
    ),

    /* Empty on purpose: the global UI layer turns this into the supplied
       research-enter artwork without ever flashing a text CTA. */
    el('a', {
      class: 'nft-read-link',
      href: `/nft/${item.slug}/`,
      'aria-label': `Open ${item.name} research`,
    }),
    el('span', {
      class: `nft-flag is-${metrics.qualifiesHistoricalRule}${metrics.qualifiesHistoricalRule === 'qualified' ? ' is-live' : ''}`,
    }, qualificationLabel(metrics)),
  );
}

function nameCell(item, live) {
  return el('span', { class: 'nft-name-cell' },
    el('img', {
      class: 'nft-name-logo', src: live?.image || item.logo, alt: '', width: 28, height: 28,
      loading: 'lazy', decoding: 'async',
      onerror: (event) => {
        const image = event.currentTarget;
        if (!image.dataset.localFallback) {
          image.dataset.localFallback = '1';
          image.src = item.logoFallback;
          return;
        }
        image.hidden = true;
      },
    }),
    el('a', { class: 'nft-name-link', href: `/nft/${item.slug}/` }, item.name),
  );
}

/* The ranking the route exists to show: every collection that broke 1 ETH,
   in peak-floor order, with the break date beside the mint that preceded it. */
function renderRanking(rows) {
  const table = el('table', { class: 'data-table nft-table' });
  table.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, '#'),
    el('th', { scope: 'col' }, 'Collection'),
    el('th', { scope: 'col' }, 'Launch'),
    el('th', { scope: 'col' }, 'Mint'),
    el('th', { scope: 'col' }, 'Broke 1 ETH'),
    el('th', { class: 'r', scope: 'col' }, 'Peak floor'),
    el('th', { class: 'r', scope: 'col' }, 'Total volume'),
  )));
  const body = el('tbody');
  rows.forEach(({ item, live, metrics }, index) => body.append(el('tr', {},
    el('td', { class: 'muted num' }, String(index + 1)),
    el('td', {}, nameCell(item, live)),
    el('td', { class: 'num' }, fmtResearchDate(item.launch)),
    el('td', {}, item.mint),
    el('td', { class: 'num' }, fmtResearchDate(item.thresholdBreak.d)),
    el('td', { class: 'r num' }, Number.isFinite(metrics.documentedPeakFloorEth)
      ? fmtEth(metrics.documentedPeakFloorEth, 1) : 'Not sourced'),
    el('td', { class: 'r num' }, fmtEthCompact(metrics.lifetimeVolumeEth) || '—'),
  )));
  table.append(body);

  const cards = rows.map(({ item, metrics }, index) => rankCard({
    rank: String(index + 1),
    logo: collectionLogo(item, null),
    title: item.name,
    subtitle: el('span', {}, chainIcon(item.chain), ` ${item.chain} · launched ${fmtResearchDate(item.launch)}`),
    href: `/nft/${item.slug}/`,
    metrics: [
      { label: 'Mint', value: item.mint },
      { label: 'Broke 1 ETH', value: fmtResearchDate(item.thresholdBreak.d) },
      {
        label: 'Peak floor',
        value: Number.isFinite(metrics.documentedPeakFloorEth)
          ? fmtEth(metrics.documentedPeakFloorEth, 1) : 'Not sourced',
        note: item.peakFloor?.at ? fmtResearchDate(item.peakFloor.at) : null,
      },
      { label: 'Total volume', value: fmtEthCompact(metrics.lifetimeVolumeEth) || '—' },
    ],
  }));

  $('nftRanking').replaceChildren(rankBoard({
    table, cards, label: 'NFT collections ranked by documented peak floor',
  }));
}

function renderGrid(snapshot) {
  const rows = NFT_CASES
    .map((item) => ({ item, live: liveFor(snapshot, item), metrics: nftMetrics(item, liveFor(snapshot, item)) }))
    /* Sorted on the documented peak floor, because that is the historical
       measurement this route researches. */
    .sort((a, b) => (b.metrics.documentedPeakFloorEth ?? 0) - (a.metrics.documentedPeakFloorEth ?? 0));

  renderRanking(rows);
  $('nftGrid').replaceChildren(...rows.map(({ item, live }) => card(item, live)));

  const qualified = rows.filter(({ metrics }) => metrics.qualifiesHistoricalRule === 'qualified');
  const pending = rows.filter(({ metrics }) => metrics.qualifiesHistoricalRule === 'pending');
  const withVolume = rows.filter(({ metrics }) => Number.isFinite(metrics.lifetimeVolumeEth));
  const combinedVolume = withVolume.reduce((sum, { metrics }) => sum + metrics.lifetimeVolumeEth, 0);
  const peaks = rows.map(({ metrics }) => metrics.documentedPeakFloorEth).filter(Number.isFinite);
  const withFloor = rows.filter(({ metrics }) => Number.isFinite(metrics.currentFloorEth));
  const aboveToday = withFloor.filter(({ metrics }) => metrics.currentFloorEth >= HISTORICAL_RULE.peakFloorEth);

  $('kpiQualified').textContent = qualified.length
    ? `${qualified.length} / ${rows.length}`
    : `0 / ${rows.length}`;
  $('kpiQualifiedSub').textContent = pending.length
    ? `${pending.length} pending a published lifetime volume`
    : 'both conditions confirmed';

  $('kpiVolume').textContent = withVolume.length ? fmtEth(combinedVolume, 0) : 'Unavailable';
  $('kpiVolumeSub').textContent = withVolume.length
    ? `across ${withVolume.length} of ${rows.length} collections`
    : 'lifetime volume is not published for this set';

  $('kpiPeak').textContent = peaks.length ? fmtEth(Math.max(...peaks), 1) : 'Unavailable';
  $('kpiAbove').textContent = withFloor.length
    ? `${aboveToday.length} / ${withFloor.length}`
    : 'Unavailable';
  $('kpiAboveSub').textContent = withFloor.length
    ? `live floors at or above ${HISTORICAL_RULE.peakFloorEth} ETH`
    : 'live floor data unavailable right now';
}

function renderUpdates() {
  $('nftUpdates').replaceChildren(...NFT_UPDATES.map((update) => el('li', { class: 'doc-trigger' },
    el('time', { datetime: update.d }, fmtResearchDate(update.d)),
    el('p', {},
      `${update.t} `,
      el('a', { href: update.url, target: '_blank', rel: 'noreferrer' }, update.label),
    ),
  )));
}

function renderProviderState(snapshot) {
  const host = $('providerState');
  if (!host) return;
  const openSea = snapshot?.openSea;
  if (openSea?.available) {
    host.textContent = 'Lifetime volume, 24h volume and current floor come from the OpenSea V2 collection stats endpoint.';
    return;
  }
  host.textContent = 'Lifetime volume is the OpenSea collection-stats snapshot of 30 Nov 2026 recorded with each collection; current floor and 24h volume need the live provider, which is not configured. No volume figure is estimated in its place.';
}

async function refresh({ force = false } = {}) {
  const snapshot = await fetchNftFloors({ force });
  renderGrid(snapshot);
  renderProviderState(snapshot);
  $('updatedAt').textContent = fmtClock(snapshot.fetchedAt);
  setStatus(
    snapshot.partial ? 'Live floors partially available · research remains sourced' : 'Live floors ready',
    snapshot.partial ? 'busy' : 'ok',
  );
}

function init() {
  $('researchCutoff').textContent = fmtResearchDate(RESEARCH_CUTOFF);
  document.querySelectorAll('[data-rule-summary]').forEach((node) => {
    node.textContent = HISTORICAL_RULE.summary;
  });
  renderUpdates();
  renderGrid(null);

  refresh().catch((error) => {
    console.warn('NFT floors:', error.message);
    setStatus('Live floor data unavailable · sourced research is still shown', 'err');
    renderProviderState(null);
  });

  /* Historical research does not need a one-minute poll. Current floor and 24h
     volume are the only fields that move, and their provider TTL is five
     minutes, so anything faster would just re-serve the same cached bytes. */
  startAutoRefresh([{ every: 5 * 60_000, run: () => refresh({ force: true }) }]);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
