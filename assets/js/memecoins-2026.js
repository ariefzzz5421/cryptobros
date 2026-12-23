import { fmtUsd, el } from './utils.js';
import { chainBadge } from './chain-brands.js';
import { startAutoRefresh } from './autorefresh.js';
import { findToken } from './token-registry.js';

const $ = (id) => document.getElementById(id);
const TOKEN_LOGOS = {
  'the-white-whale': '/assets/img/coins/the-white-whale.jpg',
  'nietzschean-penguin': '/assets/img/coins/nietzschean-penguin.png',
  'the-black-bull': '/assets/img/coins/the-black-bull.jpg',
  'cash-cat': '/assets/img/coins/cash-cat.jpg',
  troll: '/assets/img/coins/troll.png',
};

/* This research page stays in English even when the site language is
   switched elsewhere, including its dates. */
const fmtDate = (value) => new Intl.DateTimeFormat('en-US', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
}).format(new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00Z` : value));

const fmtPriceEn = (value) => new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumSignificantDigits: 6,
}).format(value);

let records = [];
let researchData = null;

async function fetchRecords() {
  const response = await fetch('/api/market/?resource=meme2026', {
    headers: { accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`Backend HTTP ${response.status}`);
  const data = await response.json();
  if (!data?.ok) throw new Error(data?.error || 'Research records are unavailable');
  return data;
}

const dayMs = 86_400_000;
const timeOf = (value) => {
  const time = Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(value || '') ? `${value}T00:00:00Z` : value);
  return Number.isFinite(time) ? time : null;
};
const daysBetween = (start, end) => {
  const a = timeOf(start);
  const b = timeOf(end);
  return a == null || b == null ? Number.POSITIVE_INFINITY : Math.max(0, Math.round((b - a) / dayMs));
};
const milestoneKind = (event) => String(event.launchAt || '').startsWith('2026-')
  ? '2026-launch'
  : 'prior-launch';

function visibleRecords() {
  const sort = $('breakoutSort')?.value || 'milestone-desc';
  const milestone = $('breakoutMilestoneFilter')?.value || 'all';
  const chain = $('breakoutChainFilter')?.value || 'all';
  const filtered = records.filter((event) => (
    (milestone === 'all' || milestoneKind(event) === milestone)
    && (chain === 'all' || event.chain === chain)
  ));
  const byName = (a, b) => a.name.localeCompare(b.name, 'en');
  return filtered.sort((a, b) => {
    if (sort === 'milestone-asc') return (timeOf(a.crossedAt) ?? Infinity) - (timeOf(b.crossedAt) ?? Infinity) || byName(a, b);
    if (sort === 'peak-desc') return (b.documentedPeak || 0) - (a.documentedPeak || 0) || byName(a, b);
    if (sort === 'crossing-fastest') return daysBetween(a.launchAt, a.crossedAt) - daysBetween(b.launchAt, b.crossedAt) || byName(a, b);
    if (sort === 'ath-fastest') {
      const aDays = Number.isFinite(a.priceAth?.daysFromLaunch) ? a.priceAth.daysFromLaunch : Infinity;
      const bDays = Number.isFinite(b.priceAth?.daysFromLaunch) ? b.priceAth.daysFromLaunch : Infinity;
      return aDays - bDays || byName(a, b);
    }
    return (timeOf(b.crossedAt) ?? -Infinity) - (timeOf(a.crossedAt) ?? -Infinity) || byName(a, b);
  });
}

function sourceRow(event) {
  const evidence = Array.isArray(event.evidence) ? event.evidence.filter((item) => item?.label && item?.url) : [];
  return el('div', { class: 'breakout-card-sources', 'aria-label': `Sources for ${event.name}` },
    el('span', { class: 'breakout-source-label' }, 'Source'),
    ...(evidence.length
      ? evidence.map((item) => el('a', {
        class: 'breakout-source-link',
        href: item.url,
        target: '_blank',
        rel: 'noopener noreferrer',
      }, item.label, el('span', { 'aria-hidden': 'true' }, ' ↗')))
      : [el('span', { class: 'breakout-source-empty' }, 'See dossier')]),
  );
}

function renderCard(event, index) {
  const priceAth = event.priceAth;
  const registryToken = findToken({ id: event.marketId || event.id });
  const crossingDays = daysBetween(event.launchAt, event.crossedAt);

  return el('article', { class: 'breakout-preview-card' },
    el('a', {
      class: 'breakout-dossier-link',
      href: registryToken?.articlePath || `/2026-memecoins/${event.id}/`,
      'aria-label': `Open ${event.name} dossier`,
    },
      el('div', { class: 'breakout-preview-main' },
        el('span', { class: 'breakout-preview-rank', 'aria-hidden': 'true' }, String(index + 1).padStart(2, '0')),
        el('img', {
          class: 'breakout-preview-logo',
          src: event.current?.image || TOKEN_LOGOS[event.id] || '/assets/img/brand/crypto-bros-hex.svg',
          alt: `${event.name} logo`,
          width: '40',
          height: '40',
          loading: 'lazy',
        }),
        el('div', { class: 'breakout-preview-title' },
          el('h3', {}, event.name),
          el('p', { class: 'chain-label' },
            el('span', {}, `${event.symbol} · `),
            chainBadge(event.chain),
          ),
          el('span', { class: 'breakout-milestone-chip' }, event.launchCohort || 'Verified milestone'),
        ),
      ),
      el('div', { class: 'breakout-preview-facts', 'aria-label': 'Milestone facts' },
        el('div', {},
          el('span', {}, 'Launch'),
          el('strong', {}, fmtDate(event.launchAt)),
        ),
        el('div', {},
          el('span', {}, 'Crossing'),
          el('strong', {}, fmtDate(event.crossedAt)),
          Number.isFinite(crossingDays) ? el('small', {}, `${crossingDays}d after launch`) : null,
        ),
        el('div', {},
          el('span', {}, 'Peak'),
          el('strong', { class: 'num' }, fmtUsd(event.documentedPeak, 0)),
        ),
        el('div', {},
          el('span', {}, 'Price ATH'),
          el('strong', { class: 'num' }, priceAth ? fmtPriceEn(priceAth.price) : '—'),
          el('small', {}, priceAth?.at ? fmtDate(priceAth.at) : 'No sourced ATH date'),
        ),
        el('div', {},
          el('span', {}, 'Launch → ATH'),
          el('strong', { class: 'num' }, Number.isFinite(priceAth?.daysFromLaunch)
            ? `${priceAth.daysFromLaunch} days`
            : '—'),
          el('small', {}, priceAth ? 'CoinGecko' : 'Unavailable'),
        ),
      ),
      el('span', { class: 'breakout-preview-cta', 'aria-hidden': 'true' }, 'Open dossier ↗'),
    ),
    sourceRow(event),
  );
}

function renderList() {
  const visible = visibleRecords();
  $('breakoutResultCount').textContent = `${visible.length} of ${records.length} records`;
  $('breakoutList').replaceChildren(...(visible.length
    ? visible.map(renderCard)
    : [el('p', { class: 'breakout-empty' }, 'No verified records match these filters.')]));
}

function syncChainFilter() {
  const select = $('breakoutChainFilter');
  if (!select) return;
  const selected = select.value || 'all';
  const chains = [...new Set(records.map((event) => event.chain).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'en'));
  select.replaceChildren(
    el('option', { value: 'all' }, 'All chains'),
    ...chains.map((chain) => el('option', { value: chain }, chain)),
  );
  select.value = chains.includes(selected) ? selected : 'all';
}

function render(data) {
  researchData = data;
  records = Array.isArray(data.events) ? data.events : [];
  $('verifiedCount').textContent = String(records.length);
  $('researchState').textContent = data.warning
    ? `${data.warning}. Historical evidence remains available in each dossier.`
    : `CoinGecko live snapshots + linked threshold evidence · ${records.length} threshold events meet the stated public-source method.`;
  syncChainFilter();
  renderList();
}

async function load() {
  render(await fetchRecords());
}

function showError(error) {
  console.error(error);
  $('breakoutResultCount').textContent = 'Unavailable';
  $('researchState').textContent = 'Research records could not load. Historical dossiers remain linked from each token page.';
  $('breakoutList').replaceChildren(el('p', { class: 'error' }, error.message));
}

function init() {
  for (const id of ['breakoutSort', 'breakoutMilestoneFilter', 'breakoutChainFilter']) {
    $(id)?.addEventListener('change', renderList);
  }
  load().catch(showError);
  startAutoRefresh([{
    every: 60_000,
    run: async () => {
      /* Do not rebuild under a focused control or source link. */
      if (document.activeElement?.closest('.breakout-controls, .breakout-list')) return;
      const data = await fetchRecords();
      if (JSON.stringify(data.events) !== JSON.stringify(researchData?.events)) render(data);
    },
  }]);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
