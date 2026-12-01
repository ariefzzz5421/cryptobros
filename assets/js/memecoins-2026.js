import { fmtClock, fmtPrice, fmtUsd, el } from './utils.js';
import { chainBadge, chainLabel } from './chain-brands.js';
import { startAutoRefresh } from './autorefresh.js';
import { findToken } from './token-registry.js';
import { localeTag } from './i18n.js';

const $ = (id) => document.getElementById(id);
const TOKEN_LOGOS = {
  'the-white-whale': '/assets/img/coins/the-white-whale.jpg',
  'nietzschean-penguin': '/assets/img/coins/nietzschean-penguin.png',
  'the-black-bull': '/assets/img/coins/the-black-bull.jpg',
  'cash-cat': '/assets/img/coins/cash-cat.jpg',
  troll: '/assets/img/coins/troll.png',
};

const fmtDate = (value) => new Intl.DateTimeFormat(localeTag(), {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
}).format(new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00Z` : value));

/* Pages no longer render a status bar (the readiness line lives in the
   backend now); the machinery stays, it just no-ops without one. */
function setStatus(text, kind = 'busy') {
  const textEl = $('statusText');
  const dotEl = $('statusDot');
  if (!textEl || !dotEl) return;
  textEl.textContent = text;
  dotEl.className = `dot ${kind}`;
}

async function fetchRecords() {
  const response = await fetch('/api/market/?resource=meme2026', {
    headers: { accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`Backend HTTP ${response.status}`);
  const data = await response.json();
  if (!data?.ok) throw new Error(data?.error || 'Research records are unavailable');
  return data;
}

function renderCard(event, index) {
  const priceAth = event.priceAth;
  const registryToken = findToken({ id: event.marketId || event.id });

  return el('a', {
    class: 'breakout-preview-card',
    href: registryToken?.articlePath || `/2026-memecoins/${event.id}/`,
    'aria-label': `Open research ${event.name}`,
  },
    el('div', { class: 'breakout-preview-main' },
      el('span', { class: 'breakout-preview-rank', 'aria-hidden': 'true' }, String(index + 1).padStart(2, '0')),
      el('img', {
        class: 'breakout-preview-logo',
        src: event.current?.image || TOKEN_LOGOS[event.id] || '/assets/img/brand/crypto-bros-hex.svg',
        alt: `${event.name} logo`,
        width: '56',
        height: '56',
        loading: 'lazy',
      }),
      el('div', { class: 'breakout-preview-title' },
        el('h3', {}, event.name),
        el('p', { class: 'chain-label' },
          el('span', {}, `${event.symbol} · `),
          chainBadge(event.chain),
        ),
      ),
    ),
    el('div', { class: 'breakout-preview-facts', 'aria-label': 'Key facts' },
      el('div', {},
        el('span', {}, 'Launch'),
        el('strong', {}, fmtDate(event.launchAt)),
      ),
      el('div', {},
        el('span', {}, '$100M crossing'),
        el('strong', {}, fmtDate(event.crossedAt)),
      ),
      el('div', {},
        el('span', {}, 'Peak market cap'),
        el('strong', { class: 'num' }, fmtUsd(event.documentedPeak, 0)),
      ),
      el('div', {},
        el('span', {}, 'Price ATH'),
        el('strong', { class: 'num' }, priceAth ? fmtPrice(priceAth.price) : 'Unavailable'),
        priceAth?.at ? el('small', {}, fmtDate(priceAth.at)) : null,
      ),
      el('div', {},
        el('span', {}, 'Launch → ATH'),
        el('strong', { class: 'num' }, Number.isFinite(priceAth?.daysFromLaunch)
          ? `${priceAth.daysFromLaunch} days`
          : 'Unavailable'),
        el('small', {}, priceAth ? 'Calendar days · CoinGecko' : 'No sourced ATH date'),
      ),
    ),
    el('span', { class: 'breakout-preview-cta', 'aria-hidden': 'true' }, 'Open'),
  );
}

function render(data) {
  $('verifiedCount').textContent = String(data.events.length);
  $('updatedAt').textContent = fmtClock(data.fetchedAt);
  $('researchState').textContent = data.warning
    ? `${data.warning}. Historical evidence remains available in each dossier.`
    : `${data.events.length} threshold events meet the stated public-source method.`;
  $('breakoutList').replaceChildren(...data.events.map(renderCard));
  setStatus(data.partial ? 'Verified records ready · live snapshots partial' : 'Verified records ready', data.partial ? 'busy' : 'ok');
}

async function load() {
  setStatus('Loading verified records…', 'busy');
  render(await fetchRecords());
}

function showError(error) {
  console.error(error);
  setStatus('Research records could not load', 'err');
  $('breakoutList').replaceChildren(el('p', { class: 'error' }, error.message));
}

function init() {
  load().catch(showError);
  startAutoRefresh([{
    every: 10_000,
    run: async () => {
      const data = await fetchRecords();
      $('updatedAt').textContent = fmtClock(data.fetchedAt);
    },
  }]);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
