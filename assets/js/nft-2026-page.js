/* 2026 NFT route — confirmed qualifiers and clearly separated context cases. */

import {
  CONFIRMED_NFT_2026,
  CONTEXT_NFT_2026,
  SCREENED_OUT,
  THRESHOLD_2026_ETH,
  RESEARCH_CUTOFF_2026,
  localizeNft2026,
} from './nft-2026-config.js';
import { fetchNftFloors, fmtEth, fmtEthCompact, fmtResearchDate } from './nft-data.js';
import { nftMetrics } from './nft-config.js';
import { rankBoard, rankCard } from './ranking-board.js';
import { fmtUsd, fmtClock, el } from './utils.js';
import { brandedSourceLink } from './source-brands.js';
import { chainIcon } from './chain-icons.js';
import { getLocale, localeTag, t } from './i18n.js';
import { startAutoRefresh } from './autorefresh.js';

const $ = (id) => document.getElementById(id);
let latestSnapshot = null;

const copy = () => getLocale() === 'id' ? {
  live: 'Floor langsung', documented: 'Terdokumentasi', mint: 'Mint', unavailable: 'Tidak tersedia',
  lifetime: 'Volume kumulatif', day: 'Volume 24 jam',
  read: 'Baca riset', market: 'OpenSea', launched: 'launch', confirmed: 'Kualifikasi terkonfirmasi',
  context: 'Studi konteks penting', screened: 'Sudah diperiksa', below: 'di bawah batas',
  partial: 'Sebagian floor langsung tersedia · riset tetap bersumber', ready: 'Floor langsung siap',
  collection: 'Koleksi', launch: 'Peluncuran', broke: 'Tembus 0,1 ETH', peak: 'Floor puncak',
  volume: 'Volume total', rankLabel: 'Koleksi NFT 2026 diurutkan dari floor puncak terdokumentasi',
} : {
  live: 'Live floor', documented: 'Documented', mint: 'Mint', unavailable: 'Unavailable',
  lifetime: 'Lifetime volume', day: '24h volume',
  read: 'Read research', market: 'OpenSea', launched: 'launched', confirmed: 'Confirmed qualifiers',
  context: 'Important context cases', screened: 'Screened', below: 'below threshold',
  partial: 'Live floors partially available · research remains sourced', ready: 'Live floors ready',
  collection: 'Collection', launch: 'Launch', broke: 'Broke 0.1 ETH', peak: 'Peak floor',
  volume: 'Total volume', rankLabel: '2026 NFT collections ranked by documented peak floor',
};

/* Pages no longer render a status bar (the readiness line lives in the
   backend now); the machinery stays, it just no-ops without one. */
function setStatus(text, kind = 'busy') {
  const textEl = $('statusText');
  const dotEl = $('statusDot');
  if (!textEl || !dotEl) return;
  textEl.textContent = text;
  dotEl.className = `dot ${kind}`;
}

function collectionLogo(item, live) {
  const initials = item.name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase();
  const wrap = el('span', { class: 'nft-card-logo-wrap', 'aria-label': `${item.name} logo` },
    el('span', { class: 'nft-card-logo-fallback', 'aria-hidden': 'true' }, initials),
  );
  const image = el('img', {
    class: 'nft-card-logo', src: live?.image || item.logo, alt: '',
    width: 52, height: 52, loading: 'lazy', decoding: 'async',
    onerror: (event) => {
      const img = event.currentTarget;
      if (!img.dataset.localFallback) {
        img.dataset.localFallback = '1';
        img.src = item.logoFallback;
        return;
      }
      img.hidden = true;
      wrap.classList.add('is-fallback');
    },
  });
  wrap.prepend(image);
  return wrap;
}

function card(sourceItem, live) {
  const item = localizeNft2026(sourceItem, getLocale());
  const ui = copy();
  const metrics = nftMetrics(item, live);
  const floor = live?.floorNative;
  const currency = live?.currency || item.peakFloor?.currency || 'ETH';
  const liveLabel = Number.isFinite(floor)
    ? `${floor.toLocaleString(localeTag(), { maximumFractionDigits: 4 })} ${currency}`
    : ui.unavailable;
  return el('article', { class: `nft-card${item.status === 'context' ? ' is-context' : ''}` },
    el('div', { class: 'nft-card-head' }, collectionLogo(item, live),
      el('div', {}, el('strong', {}, item.name),
        el('small', {}, chainIcon(item.chain), ` ${item.chain} · ${ui.launched} ${fmtResearchDate(item.launch, localeTag())}`))),
    el('p', {}, item.narrative),
    /* The 2026 cohort keeps its own year-specific inclusion rule; it only
       borrows the shared normalised metric model so volume is read from the
       same provider and in the same units as the historical route. */
    el('div', { class: 'nft-card-stats' },
      el('div', { class: 'nft-stat' }, el('span', {}, ui.live), el('strong', { class: 'num' }, liveLabel)),
      el('div', { class: 'nft-stat' }, el('span', {}, ui.documented), el('strong', { class: 'num' }, item.peakFloor?.label || ui.unavailable)),
      el('div', { class: 'nft-stat' }, el('span', {}, ui.lifetime), el('strong', { class: 'num' },
        Number.isFinite(metrics.lifetimeVolumeEth) ? fmtEth(metrics.lifetimeVolumeEth, 0) : ui.unavailable)),
      el('div', { class: 'nft-stat' }, el('span', {}, ui.day), el('strong', { class: 'num' },
        Number.isFinite(metrics.volume24hEth) ? fmtEth(metrics.volume24hEth, 1) : ui.unavailable)),
      el('div', { class: 'nft-stat' }, el('span', {}, ui.mint), el('strong', { class: 'num' }, item.mint))),
    el('div', { class: 'nft-card-actions' },
      el('a', { class: 'nft-read-link', href: `/nft-2026/${item.slug}/` }, ui.read),
      brandedSourceLink({ label: ui.market, url: item.marketplace, note: 'opensea.io', className: 'source-button' })),
    el('span', { class: `nft-flag${item.status === 'confirmed' ? ' is-live' : ''}` }, item.statusLabel),
  );
}

function nameCell(item, live) {
  const ui = copy();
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
    el('a', { class: 'nft-name-link', href: `/nft-2026/${item.slug}/` }, item.name),
  );
}

/* Confirmed qualifiers only, in peak-floor order — the context case is never
   ranked against a rule it does not claim to meet. */
function renderRanking(snapshot) {
  const host = $('nft2026Ranking');
  if (!host) return;
  const ui = copy();
  const rows = CONFIRMED_NFT_2026
    .map((sourceItem) => {
      const item = localizeNft2026(sourceItem, getLocale());
      const live = snapshot?.collections?.[sourceItem.slug] || null;
      return { item, live, metrics: nftMetrics(item, live) };
    })
    .sort((a, b) => (b.item.peakFloor?.eth ?? 0) - (a.item.peakFloor?.eth ?? 0));

  const table = el('table', { class: 'data-table nft-table' });
  table.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, '#'),
    el('th', { scope: 'col' }, ui.collection),
    el('th', { scope: 'col' }, ui.launch),
    el('th', { scope: 'col' }, ui.mint),
    el('th', { scope: 'col' }, ui.broke),
    el('th', { class: 'r', scope: 'col' }, ui.peak),
    el('th', { class: 'r', scope: 'col' }, ui.volume),
  )));
  const body = el('tbody');
  rows.forEach(({ item, live, metrics }, index) => body.append(el('tr', {},
    el('td', { class: 'muted num' }, String(index + 1)),
    el('td', {}, nameCell(item, live)),
    el('td', { class: 'num' }, fmtResearchDate(item.launch, localeTag())),
    el('td', {}, item.mint),
    el('td', { class: 'num' }, item.thresholdBreak ? fmtResearchDate(item.thresholdBreak.d, localeTag()) : '—'),
    el('td', { class: 'r num' }, item.peakFloor?.label || ui.unavailable),
    el('td', { class: 'r num' }, fmtEthCompact(metrics.lifetimeVolumeEth) || '—'),
  )));
  table.append(body);

  const cards = rows.map(({ item, metrics }, index) => rankCard({
    rank: String(index + 1),
    logo: collectionLogo(item, null),
    title: item.name,
    subtitle: el('span', {}, chainIcon(item.chain), ` ${item.chain} · ${ui.launched} ${fmtResearchDate(item.launch, localeTag())}`),
    href: `/nft-2026/${item.slug}/`,
    metrics: [
      { label: ui.mint, value: item.mint },
      { label: ui.broke, value: item.thresholdBreak ? fmtResearchDate(item.thresholdBreak.d, localeTag()) : '—' },
      { label: ui.peak, value: item.peakFloor?.label || ui.unavailable, note: item.peakFloor?.at ? fmtResearchDate(item.peakFloor.at, localeTag()) : null },
      { label: ui.volume, value: fmtEthCompact(metrics.lifetimeVolumeEth) || '—' },
    ],
  }));

  host.replaceChildren(rankBoard({ table, cards, label: ui.rankLabel }));
}

function renderGrid(snapshot = latestSnapshot) {
  latestSnapshot = snapshot;
  renderRanking(snapshot);
  const confirmedRows = CONFIRMED_NFT_2026.map((item) => ({ item, live: snapshot?.collections?.[item.slug] || null }));
  const contextRows = CONTEXT_NFT_2026.map((item) => ({ item, live: snapshot?.collections?.[item.slug] || null }));
  $('nftGrid').replaceChildren(...confirmedRows.map(({ item, live }) => card(item, live)));
  $('contextGrid').replaceChildren(...contextRows.map(({ item, live }) => card(item, live)));

  const withLive = confirmedRows.filter(({ live }) => Number.isFinite(live?.floorNative));
  const totalMcap = withLive.reduce((sum, { live }) => sum + (live.marketCapUsd || 0), 0);
  $('kpiCount').textContent = String(CONFIRMED_NFT_2026.length);
  $('kpiScreened').textContent = String(SCREENED_OUT.length + CONTEXT_NFT_2026.length);
  $('kpiMcap').textContent = totalMcap > 0 ? fmtUsd(totalMcap) : '—';
  $('kpiMcapSub').textContent = withLive.length
    ? `${getLocale() === 'id' ? 'dari' : 'across'} ${withLive.length} ${getLocale() === 'id' ? 'koleksi terhubung' : 'resolved collection(s)'}`
    : (getLocale() === 'id' ? 'data floor langsung belum tersedia' : 'live floor data unavailable right now');
}

function renderScreened() {
  $('screenedList').replaceChildren(...SCREENED_OUT.map((row) => el('li', { class: 'doc-trigger' },
    el('time', {}, row.floor),
    el('p', {}, el('a', { href: row.url, target: '_blank', rel: 'noreferrer' }, row.name), ` — ${getLocale() === 'id' ? row.noteId : row.note}.`))));
}

async function refresh({ force = false } = {}) {
  const snapshot = await fetchNftFloors({ force, slugs: CONFIRMED_NFT_2026.map((item) => item.slug) });
  renderGrid(snapshot);
  $('updatedAt').textContent = fmtClock(snapshot.fetchedAt);
  setStatus(snapshot.partial ? copy().partial : copy().ready, snapshot.partial ? 'busy' : 'ok');
}

function renderLocale() {
  $('researchCutoff').textContent = fmtResearchDate(RESEARCH_CUTOFF_2026, localeTag());
  if ($('thresholdValue')) $('thresholdValue').textContent = `${THRESHOLD_2026_ETH} ETH`;
  renderScreened();
  renderGrid();
}

function init() {
  renderLocale();
  refresh().catch((error) => {
    console.warn('NFT floors:', error.message);
    setStatus(getLocale() === 'id' ? 'Floor langsung tidak tersedia · riset bersumber tetap ditampilkan' : 'Live floor data unavailable · sourced research is still shown', 'err');
  });
  startAutoRefresh([{ every: 60_000, run: () => refresh({ force: true }) }]);
  window.addEventListener('localechange', renderLocale);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
