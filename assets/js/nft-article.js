/* NFT collection article.

   Layout matches every other case endpoint on the site: official logo centred
   above the headline, then thesis, why it moved, the factors behind it, the
   floor chart, and the dated triggers. */

import { NFT_BY_SLUG, HISTORICAL_RULE, nftMetrics, qualificationLabel } from './nft-config.js';
import { fetchNftFloors, fmtEth, fmtResearchDate } from './nft-data.js';
import { renderFloorChart } from './nft-chart.js';
import { brandedSourceLink } from './source-brands.js';
import { fmtUsd, fmtPct, fmtNum, fmtClock, el } from './utils.js';
import { startAutoRefresh } from './autorefresh.js';

const $ = (id) => document.getElementById(id);
const item = NFT_BY_SLUG[document.body.dataset.nft];
let live = null;

function setStatus(text, kind = 'busy') {
  $('statusText').textContent = text;
  $('statusDot').className = `dot ${kind}`;
}

function metaCard(label, value, emphasis = false) {
  return el('div', { class: emphasis ? 'is-emphasis' : null },
    el('span', {}, label),
    el('strong', { class: 'num' }, value),
  );
}

function renderMeta() {
  const metrics = nftMetrics(item, live);
  const floor = metrics.currentFloorEth;
  $('docMeta').replaceChildren(
    metaCard('Launch', fmtResearchDate(item.launch)),
    metaCard('Mint price', item.mint),
    metaCard('Broke 1 ETH', fmtResearchDate(item.thresholdBreak.d)),
    metaCard('Supply', fmtNum(item.supply)),
    metaCard('Peak floor', item.peakFloor?.label || 'Not sourced'),
    /* Lifetime volume is the second half of the inclusion rule, so it sits in
       the masthead beside the peak floor rather than being inferred. */
    metaCard('Lifetime volume', Number.isFinite(metrics.lifetimeVolumeEth)
      ? fmtEth(metrics.lifetimeVolumeEth, 0) : 'Unavailable'),
    metaCard('Current floor', Number.isFinite(floor) ? fmtEth(floor) : 'Unavailable', true),
  );

  const snapshot = $('liveSnapshot');
  if (Number.isFinite(floor)) {
    snapshot.replaceChildren(
      el('span', { class: `nft-flag is-${metrics.qualifiesHistoricalRule}${metrics.qualifiesHistoricalRule === 'qualified' ? ' is-live' : ''}` },
        qualificationLabel(metrics)),
      el('span', { class: 'nft-flag' },
        `${fmtEth(floor)}${Number.isFinite(live.floorUsd) ? ` · ${fmtUsd(live.floorUsd, 0)}` : ''}`),
      Number.isFinite(live.floorChange24h)
        ? el('span', { class: `nft-flag ${live.floorChange24h >= 0 ? 'up' : 'down'}` },
          `${fmtPct(live.floorChange24h, 1)} / 24h`)
        : null,
      Number.isFinite(live.marketCapUsd)
        ? el('span', { class: 'nft-flag' }, `${fmtUsd(live.marketCapUsd)} collection cap`)
        : null,
      /* Collections refresh in slices, so a value a few minutes old is normal
         and not worth flagging. Say so only once it is genuinely lagging. */
      live.stale && live.ageMs > 10 * 60_000
        ? el('span', { class: 'nft-flag' },
          `floor read ${Math.round(live.ageMs / 60_000)}m ago`)
        : null,
    );
  } else {
    snapshot.replaceChildren(
      el('span', { class: `nft-flag is-${metrics.qualifiesHistoricalRule}` }, qualificationLabel(metrics)),
      el('span', { class: 'nft-flag' },
        `Historical rule: ${HISTORICAL_RULE.summary} · current floor unavailable right now`),
    );
  }
}

function renderArticle() {
  $('docKicker').textContent =
    `NFT case study · ${item.chain} · launched ${fmtResearchDate(item.launch)}`;
  $('docTitle').replaceChildren(item.name, el('span', { class: 'doc-sym' }, item.short));
  $('docStandfirst').textContent = item.standfirst;

  $('docThesis').textContent = item.thesis;
  $('docNarrative').textContent = item.narrative;
  $('docWhy').replaceChildren(el('p', {}, item.whyItPumped));

  $('docLore').replaceChildren(...item.lore.split('\n\n').map((paragraph) => el('p', {}, paragraph)));

  $('docSuccessClaim').textContent = item.success.claim;
  $('docSuccessMarkers').replaceChildren(...item.success.markers.map((marker) =>
    el('li', {}, marker)));

  $('docFactors').replaceChildren(...item.factors.map((factor) => el('li', { class: 'doc-factor' },
    el('strong', {}, factor.label),
    el('span', {}, factor.detail),
  )));

  $('docTriggers').replaceChildren(...item.triggers.map((trigger) => el('li', { class: 'doc-trigger' },
    el('time', { datetime: trigger.d }, fmtResearchDate(trigger.d)),
    el('p', {}, trigger.t),
  )));

  $('docIdentity').replaceChildren(
    el('div', { class: 'identity-item' },
      el('span', {}, 'Creator / issuer'),
      el('strong', {}, item.creator),
    ),
    el('div', { class: 'identity-item' },
      el('span', {}, 'Launch detail'),
      el('strong', {}, item.launchNote),
    ),
    el('div', { class: 'identity-item' },
      el('span', {}, `${item.chain} contract`),
      el('a', { href: item.explorer, target: '_blank', rel: 'noreferrer' }, item.contract),
    ),
    el('div', { class: 'identity-item' },
      el('span', {}, 'Peak floor note'),
      el('strong', {}, item.peakFloor?.note || 'Not sourced'),
    ),
    el('div', { class: 'identity-item' },
      el('span', {}, 'The 1 ETH break'),
      el('strong', {}, item.thresholdBreak.note),
    ),
  );

  $('docSources').replaceChildren(...[
    { label: 'OpenSea collection', url: item.marketplace, note: 'buy, sell, and live floor' },
    { label: 'Site', url: item.official, note: new URL(item.official).hostname },
    { label: 'Contract explorer', url: item.explorer, note: 'verified contract' },
    ...item.sources.map(([label, url]) => ({ label, url, note: new URL(url).hostname })),
  ].filter((source, index, rows) => rows.findIndex((row) => row.url === source.url) === index)
    .map((source) => brandedSourceLink(source)));
}

function renderChart() {
  renderFloorChart($('floorChart'), item.floorMilestones, {
    liveFloor: live?.floorNative ?? null,
    currency: live?.currency || 'ETH',
  });
}

async function refresh({ force = false } = {}) {
  const snapshot = await fetchNftFloors({ force });
  live = snapshot.collections?.[item.slug] || null;
  if (live?.image) $('docLogo').src = live.image;
  renderMeta();
  renderChart();
  $('updatedAt').textContent = fmtClock(snapshot.fetchedAt);
  setStatus(live ? 'Live floor ready' : 'Live floor unavailable · sourced record shown', live ? 'ok' : 'busy');
}

function init() {
  if (!item) {
    setStatus('Unknown collection', 'err');
    return;
  }
  renderArticle();
  renderMeta();
  renderChart();

  refresh().catch((error) => {
    console.warn('NFT floors:', error.message);
    setStatus('Live floor unavailable · sourced record shown', 'err');
  });

  startAutoRefresh([{ every: 60_000, run: () => refresh({ force: true }) }]);
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(renderChart, 180);
  });
  window.addEventListener('themechange', renderChart);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
