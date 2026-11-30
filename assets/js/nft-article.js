/* NFT collection article.

   Layout matches every other case endpoint on the site: official logo centred
   above the headline, then thesis, why it moved, the factors behind it, the
   floor chart, and the dated triggers. */

import { NFT_BY_SLUG, nftMetrics } from './nft-config.js';
import { fetchNftFloors, fmtEth, fmtEthCompact, fmtResearchDate } from './nft-data.js';
import { renderFloorChart } from './nft-chart.js';
import { brandedSourceLink } from './source-brands.js';
import { fmtNum, el } from './utils.js';
import { startAutoRefresh } from './autorefresh.js';
import { chainIcon } from './chain-icons.js';

const $ = (id) => document.getElementById(id);
const item = NFT_BY_SLUG[document.body.dataset.nft];
let live = null;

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
    /* Total volume is the second half of the inclusion rule, so it sits in
       the masthead beside the peak floor. The figure is the OpenSea stats
       snapshot recorded on the entry (live provider value when it answers);
       the qualification state itself stays backend data and is not rendered
       as a status line on this page. */
    metaCard('Total volume', fmtEthCompact(metrics.lifetimeVolumeEth) || '—'),
    metaCard('Current floor', Number.isFinite(floor) ? fmtEth(floor) : 'Unavailable', true),
  );
}

function renderArticle() {
  $('docKicker').replaceChildren(
    chainIcon(item.chain),
    document.createTextNode(` NFT case study · ${item.chain} · launched ${fmtResearchDate(item.launch)}`),
  );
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
      el('span', {}, chainIcon(item.chain), ` ${item.chain} contract`),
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
}

function init() {
  if (!item) return;
  renderArticle();
  renderMeta();
  renderChart();

  refresh().catch((error) => {
    console.warn('NFT floors:', error.message);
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
