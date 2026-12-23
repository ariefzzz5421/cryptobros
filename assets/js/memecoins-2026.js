import { fmtUsd, el } from './utils.js';
import { chainBadge } from './chain-brands.js';
import { startAutoRefresh } from './autorefresh.js';
import { findToken } from './token-registry.js';

const $ = (id) => document.getElementById(id);
const TOKEN_LOGOS = {
  'the-white-whale': '/assets/img/coins/the-white-whale.jpg',
  'official-trump': '/assets/img/coins/trump.png',
  'melania-meme': 'https://coin-images.coingecko.com/coins/images/53775/large/melania-meme.png',
  vine: 'https://coin-images.coingecko.com/coins/images/53859/large/vine.jpg',
  libra: 'https://coin-images.coingecko.com/coins/images/54433/large/libra-logo.png',
  mubarak: 'https://coin-images.coingecko.com/coins/images/54857/large/DKjv3dc6_400x400.jpg',
  'useless-coin': 'https://coin-images.coingecko.com/coins/images/55684/large/coingeckoupdate.png',
  'nietzschean-penguin': '/assets/img/coins/nietzschean-penguin.png',
  'the-black-bull': '/assets/img/coins/the-black-bull.jpg',
  'cash-cat': '/assets/img/coins/cash-cat.jpg',
  troll: '/assets/img/coins/troll.png',
  test: 'https://coin-images.coingecko.com/coins/images/54274/large/Test.png',
  'czs-dog': 'https://coin-images.coingecko.com/coins/images/54400/large/broccoli.jpg',
  'binance-life': 'https://coin-images.coingecko.com/coins/images/69848/large/%E5%B8%81%E5%AE%89%E4%BA%BA%E7%94%9F.png',
};

/* This research page stays in English even when the site language is
   switched elsewhere, including its dates. */
const fmtDate = (value) => new Intl.DateTimeFormat('en-US', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
}).format(new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00Z` : value));

/* Short price: at most 5 significant digits so it never wraps the column. */
const fmtPriceEn = (value) => new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumSignificantDigits: 5,
}).format(value);

let records = [];
let chainFilter = 'all';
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
const milestoneKind = (event) => {
  const year = String(event.launchAt || '').slice(0, 4);
  return year === '2026' || year === '2025' ? `${year}-launch` : 'prior-launch';
};
const launchBadge = (event) => {
  const kind = milestoneKind(event);
  return kind === 'prior-launch' ? null : `${kind.slice(0, 4)} launch`;
};

function visibleRecords() {
  const sort = $('breakoutSort')?.value || 'milestone-desc';
  const milestone = $('breakoutMilestoneFilter')?.value || 'all';
  const chain = chainFilter;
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
          el('div', { class: 'breakout-title-row' },
            el('h3', {}, event.name),
            /* Launch-year mark (2025 / 2026) right of the title. */
            launchBadge(event)
              ? el('span', { class: 'breakout-milestone-chip' }, launchBadge(event))
              : null,
          ),
          el('p', { class: 'chain-label' },
            el('span', {}, `${event.symbol} · `),
            chainBadge(event.chain),
          ),
        ),
      ),
      /* Order: Launch → Hit $100M → Launch→ATH → Price ATH → Peak MCap → Chain.
         Six facts fill the phone 3×2 grid with no empty cell. */
      el('div', { class: 'breakout-preview-facts', 'aria-label': 'Milestone facts' },
        el('div', {},
          el('span', {}, 'Launch'),
          el('strong', {}, fmtDate(event.launchAt)),
        ),
        el('div', {},
          el('span', {}, 'Hit $100M'),
          el('strong', {}, fmtDate(event.crossedAt)),
          Number.isFinite(crossingDays) ? el('small', {}, `${crossingDays}d after launch`) : null,
        ),
        el('div', {},
          el('span', {}, 'Launch → ATH'),
          el('strong', { class: 'num' }, Number.isFinite(priceAth?.daysFromLaunch)
            ? `${priceAth.daysFromLaunch} days`
            : '—'),
          el('small', {}, priceAth ? 'CoinGecko' : 'Unavailable'),
        ),
        el('div', {},
          el('span', {}, 'Price ATH'),
          el('strong', { class: 'num' }, priceAth ? fmtPriceEn(priceAth.price) : '—'),
          el('small', {}, priceAth?.at ? fmtDate(priceAth.at) : 'No sourced ATH date'),
        ),
        el('div', {},
          el('span', {}, 'Peak MCap'),
          el('strong', { class: 'num' }, fmtUsd(event.documentedPeak, 0)),
        ),
        el('div', { class: 'breakout-chain-fact' },
          el('span', {}, 'Chain'),
          el('strong', { class: 'breakout-chain-value' }, chainBadge(event.chain, { size: 20 })),
        ),
      ),
    ),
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
  const root = $('breakoutChainFilter');
  if (!root) return;
  const chains = [...new Set(records.map((event) => event.chain).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'en'));
  if (chainFilter !== 'all' && !chains.includes(chainFilter)) chainFilter = 'all';
  const btn = root.querySelector('.chain-dropdown-btn');
  const current = root.querySelector('.chain-dropdown-current');
  const menu = root.querySelector('.chain-dropdown-menu');
  current.replaceChildren(...(chainFilter === 'all'
    ? [document.createTextNode('All chains')]
    : [chainBadge(chainFilter, { size: 16 })]));
  const item = (value, content) => {
    const node = el('button', {
      type: 'button', class: 'chain-dropdown-item', role: 'option',
      'aria-selected': String(chainFilter === value),
    }, content);
    if (chainFilter === value) node.append(el('span', { class: 'chain-dropdown-check', 'aria-hidden': 'true' }, '✓'));
    node.addEventListener('click', () => {
      chainFilter = value;
      menu.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      syncChainFilter();
      renderList();
    });
    return node;
  };
  menu.replaceChildren(
    item('all', document.createTextNode('All chains')),
    ...chains.map((chain) => item(chain, chainBadge(chain, { size: 16 }))),
  );
  if (!root.dataset.bound) {
    root.dataset.bound = '1';
    btn.addEventListener('click', () => {
      menu.hidden = !menu.hidden;
      btn.setAttribute('aria-expanded', String(!menu.hidden));
    });
    document.addEventListener('click', (event) => {
      if (!root.contains(event.target)) {
        menu.hidden = true;
        btn.setAttribute('aria-expanded', 'false');
      }
    });
    root.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        menu.hidden = true;
        btn.setAttribute('aria-expanded', 'false');
        btn.focus();
      }
    });
  }
}

function render(data) {
  researchData = data;
  records = Array.isArray(data.events) ? data.events : [];
  $('verifiedCount').textContent = String(records.length);
  if (data.warning) console.warn(data.warning);
  syncChainFilter();
  renderList();
}

async function load() {
  render(await fetchRecords());
}

function showError(error) {
  console.error(error);
  $('breakoutResultCount').textContent = 'Unavailable';
  $('breakoutList').replaceChildren(el('p', { class: 'error' }, error.message));
}

function init() {
  for (const id of ['breakoutSort', 'breakoutMilestoneFilter']) {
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
