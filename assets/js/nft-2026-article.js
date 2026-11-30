/* 2026 NFT collection article.

   Same layout as every other case endpoint: official logo centred above the
   headline, then thesis, why it moved, why it counts as a success, the factors,
   the floor chart, and the dated triggers. Only the research set and the
   threshold differ from the historic route. */

import {
  NFT_2026_BY_SLUG as NFT_BY_SLUG,
  localizeNft2026,
} from './nft-2026-config.js';
import { fetchNftFloors, fmtEth, fmtEthCompact, fmtResearchDate } from './nft-data.js';
import { nftMetrics } from './nft-config.js';
import { renderFloorChart } from './nft-chart.js';
import { brandedSourceLink } from './source-brands.js';
import { fmtNum, el } from './utils.js';
import { startAutoRefresh } from './autorefresh.js';
import { getLocale, localeTag } from './i18n.js';
import { chainIcon } from './chain-icons.js';

const $ = (id) => document.getElementById(id);
const sourceItem = NFT_BY_SLUG[document.body.dataset.nft];
let item = sourceItem;
let live = null;

const ui = () => getLocale() === 'id' ? {
  launch: 'Peluncuran', mint: 'Harga mint', supply: 'Supply', peak: 'Floor puncak', live: 'Floor langsung',
  totalVolume: 'Volume total',
  unavailable: 'Tidak tersedia', creator: 'Kreator / penerbit',
  detail: 'Detail peluncuran', market: 'Marketplace', peakNote: 'Catatan floor puncak',
  caseStudy: 'Studi kasus NFT', collection: 'OpenSea', official: 'Situs', social: 'X',
  marketNote: 'pasar dan floor langsung', siteNote: 'sumber proyek', socialNote: 'akun publik',
} : {
  launch: 'Launch', mint: 'Mint price', supply: 'Supply', peak: 'Peak floor', live: 'Live floor',
  totalVolume: 'Total volume',
  unavailable: 'Unavailable', creator: 'Creator / issuer',
  detail: 'Launch detail', market: 'Marketplace', peakNote: 'Peak floor note',
  caseStudy: 'NFT case study', collection: 'OpenSea', official: 'Site', social: 'X',
  marketNote: 'market and live floor', siteNote: 'project source', socialNote: 'public account',
};

function metaCard(label, value, emphasis = false) {
  return el('div', { class: emphasis ? 'is-emphasis' : null },
    el('span', {}, label),
    el('strong', { class: 'num' }, value),
  );
}

function renderMeta() {
  const text = ui();
  const floor = live?.floorNative;
  const currency = live?.currency || item.peakFloor?.currency || 'ETH';
  const floorText = Number.isFinite(floor)
    ? `${floor.toLocaleString(localeTag(), { maximumFractionDigits: 4 })} ${currency}`
    : text.unavailable;
  $('docMeta').replaceChildren(
    metaCard(text.launch, fmtResearchDate(item.launch, localeTag())),
    metaCard(text.mint, item.mint),
    ...(item.thresholdBreak
      ? [metaCard(getLocale() === 'id' ? 'Tembus 0,1 ETH' : 'Broke 0.1 ETH', fmtResearchDate(item.thresholdBreak.d, localeTag()))]
      : []),
    metaCard(text.supply, fmtNum(item.supply)),
    metaCard(text.peak, item.peakFloor?.label || text.unavailable),
    /* Total volume is the OpenSea stats snapshot recorded on the entry (live
       provider value when it answers); the entry's status label stays
       backend data and is not rendered as a status line on this page. */
    metaCard(text.totalVolume, fmtEthCompact(nftMetrics(item, live).lifetimeVolumeEth) || '—'),
    metaCard(text.live, floorText, true),
  );
}

function renderArticle() {
  const text = ui();
  item = localizeNft2026(sourceItem, getLocale());
  $('docKicker').replaceChildren(
    chainIcon(item.chain),
    document.createTextNode(` ${text.caseStudy} · ${item.chain} · ${fmtResearchDate(item.launch, localeTag())}`),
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
    el('time', { datetime: trigger.d }, fmtResearchDate(trigger.d, localeTag())),
    el('p', {}, trigger.t),
  )));

  $('docIdentity').replaceChildren(...[
    el('div', { class: 'identity-item' },
      el('span', {}, text.creator),
      el('strong', {}, item.creator),
    ),
    el('div', { class: 'identity-item' },
      el('span', {}, text.detail),
      el('strong', {}, item.launchNote),
    ),
    el('div', { class: 'identity-item' },
      el('span', {}, text.market),
      el('a', { href: item.marketplace, target: '_blank', rel: 'noreferrer' }, text.collection),
    ),
    el('div', { class: 'identity-item' },
      el('span', {}, text.peakNote),
      el('strong', {}, item.peakFloor?.note || text.unavailable),
    ),
    item.thresholdBreak ? el('div', { class: 'identity-item' },
      el('span', {}, getLocale() === 'id' ? 'Peristiwa tembus 0,1 ETH' : 'The 0.1 ETH break'),
      el('strong', {}, item.thresholdBreak.note),
    ) : null,
    item.contract ? el('div', { class: 'identity-item is-wide' },
      el('span', {}, 'Contract'), el('code', {}, item.contract)) : null,
  ].filter(Boolean));

  $('docSources').replaceChildren(...[
    { label: text.collection, url: item.marketplace, note: text.marketNote },
    item.official ? { label: text.official, url: item.official, note: text.siteNote } : null,
    item.officialX ? { label: text.social, url: item.officialX, note: text.socialNote } : null,
    item.coingecko ? { label: 'CoinGecko', url: item.coingecko, note: 'floor history' } : null,
    ...item.sources.map(([label, url]) => ({ label, url, note: new URL(url).hostname })),
  ].filter(Boolean).filter((source, index, rows) => rows.findIndex((row) => row.url === source.url) === index)
    .map((source) => brandedSourceLink(source)));
}

function renderChart() {
  renderFloorChart($('floorChart'), item.floorMilestones, {
    liveFloor: live?.floorNative ?? null,
    currency: live?.currency || item.peakFloor?.currency || 'ETH',
  });
}

async function refresh({ force = false } = {}) {
  const snapshot = await fetchNftFloors({ force, slugs: [sourceItem.slug] });
  live = snapshot.collections?.[item.slug] || null;
  if (live?.image) $('docLogo').src = live.image;
  renderMeta();
  renderChart();
}

function init() {
  if (!sourceItem) return;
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
  window.addEventListener('localechange', () => {
    renderArticle();
    renderMeta();
    renderChart();
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
