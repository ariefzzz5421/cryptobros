import { CASES } from './cases-config.js';
import { fmtUsd, fmtPrice, fmtPct, el } from './utils.js';
import { startAutoRefresh } from './autorefresh.js';
import { findToken, tokenDetailHref } from './token-registry.js';
import { rankBoard, rankCard } from './ranking-board.js';

const $ = (id) => document.getElementById(id);
const state = { overview: null, sort: 'mcap' };

/* Pages no longer render a status bar (the readiness line lives in the
   backend now); the machinery stays, it just no-ops without one. */
function setStatus(text, kind = 'busy') {
  const textEl = $('statusText');
  const dotEl = $('statusDot');
  if (!textEl || !dotEl) return;
  textEl.textContent = text;
  dotEl.className = `dot ${kind}`;
}

async function market(resource) {
  const response = await fetch(`/api/market/?resource=${resource}&t=${Math.floor(Date.now() / 10_000)}`);
  if (!response.ok) throw new Error(`Backend HTTP ${response.status}`);
  const payload = await response.json();
  if (!payload?.ok) throw new Error(payload?.error || 'Data is unavailable');
  return payload;
}

function renderUniverse() {
  const coins = [...(state.overview?.over100m || [])];
  coins.sort(state.sort === 'change'
    ? (a, b) => (b.ch24h ?? -Infinity) - (a.ch24h ?? -Infinity)
    : (a, b) => (b.mcap || 0) - (a.mcap || 0));

  $('kpiCount').textContent = String(coins.length);
  $('kpiTotal').textContent = fmtUsd(coins.reduce((sum, coin) => sum + (coin.mcap || 0), 0));
  $('kpiUpdated').textContent =
    state.overview.source?.memecoins || 'Partial source';

  const table = el('table', { class: 'data-table market-leader-table' });
  table.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, '#'),
    el('th', { scope: 'col' }, 'Coin'),
    el('th', { class: 'r', scope: 'col' }, 'Price'),
    el('th', { class: 'r', scope: 'col' }, '24h'),
    el('th', { class: 'r', scope: 'col' }, 'Market cap'),
    el('th', { class: 'r', scope: 'col' }, '24h volume'),
    el('th', { class: 'r', scope: 'col' }, ''),
  )));
  const body = el('tbody');
  const isWrapped = (coin) => /peg|wrapped/i.test(`${coin.id} ${coin.name}`);
  coins.forEach((coin, index) => {
    body.append(el('tr', { class: 'clickable', onclick: () => { location.href = tokenDetailHref(coin); } },
      el('td', { class: 'muted num' }, String(index + 1)),
      el('td', {},
        el('span', { class: 'coin-cell' },
          el('img', { class: 'row-logo', src: coin.image, alt: '', width: '24', height: '24', loading: 'lazy', decoding: 'async' }),
          el('span', {},
            el('strong', {}, coin.sym),
            el('small', {}, coin.name),
          ),
          isWrapped(coin) ? el('span', { class: 'pill ghost' }, 'wrapped') : null,
        ),
      ),
      el('td', { class: 'r num' }, fmtPrice(coin.price)),
      el('td', { class: `r num ${coin.ch24h >= 0 ? 'up' : 'down'}` }, fmtPct(coin.ch24h, 1)),
      el('td', { class: 'r num' }, fmtUsd(coin.mcap)),
      el('td', { class: 'r num' }, fmtUsd(coin.vol)),
      el('td', { class: 'r' }, el('a', { class: 'table-link', href: tokenDetailHref(coin) }, 'Detail')),
    ));
  });
  table.append(body);

  /* Market cap is the sort key and the reason the page exists, so on a phone
     it is on the card itself rather than four columns to the right of it. */
  const cards = coins.map((coin, index) => rankCard({
    rank: String(index + 1),
    logo: el('img', { class: 'row-logo', src: coin.image, alt: '', width: '30', height: '30', loading: 'lazy', decoding: 'async' }),
    title: coin.sym,
    subtitle: isWrapped(coin) ? `${coin.name} · wrapped` : coin.name,
    href: tokenDetailHref(coin),
    metrics: [
      { label: 'Market cap', value: fmtUsd(coin.mcap) },
      { label: '24h', value: fmtPct(coin.ch24h, 1), tone: coin.ch24h >= 0 ? 'up' : 'down' },
    ],
    detailsLabel: 'Price and volume',
    details: [
      { label: 'Price', value: fmtPrice(coin.price) },
      { label: '24h volume', value: fmtUsd(coin.vol) },
    ],
  }));

  $('over100Table').replaceChildren(rankBoard({
    table,
    cards,
    label: 'Memecoins above $100M market cap',
  }));
}

function renderCurated() {
  const byId = new Map((state.overview?.memecoins || []).map((coin) => [coin.id, coin]));
  const grid = $('caseGrid');
  grid.replaceChildren();
  CASES.forEach((item) => {
    const live = byId.get(item.id);
    const registryToken = findToken({ id: item.id });
    grid.append(el('a', { class: 'case-card research-card', href: registryToken?.articlePath || `/cases/${item.slug}/` },
      el('img', { class: 'case-card-logo', src: item.logo, alt: '', width: '52', height: '52' }),
      el('div', { class: 'case-card-body' },
        el('div', { class: 'case-card-head' },
          /* Round #45: symbol + name stack as one identity block at the
             head's left (the name used to sit on its own line below the
             head); the launch pill stays pinned to the right. */
          el('span', { class: 'case-card-id' },
            el('strong', {}, item.sym),
            el('span', { class: 'case-card-name' }, item.name),
          ),
          el('span', { class: 'case-card-year num' }, `Launch ${item.launch}`),
        ),
        el('p', { class: 'research-summary' }, item.thesis),
        el('div', { class: 'research-meta' },
          el('span', {}, live ? fmtUsd(live.mcap) : 'Market cap —'),
          el('span', { class: live?.ch24h >= 0 ? 'up' : 'down' }, live ? fmtPct(live.ch24h, 1) : '—'),
        ),
        el('span', { class: 'case-card-cta' }, 'Open dossier'),
      ),
    ));
  });
}

/* The Platforms · 24h panel that used to render here moved to
   /projects/ in round #24 (projects-page.js renders it from the same
   sentiment payload); this page no longer fetches that resource. */

async function refresh() {
  state.overview = await market('overview');
  renderUniverse();
  renderCurated();
  setStatus('Market data ready', 'ok');
}

function init() {
  document.querySelectorAll('[data-sort]').forEach((button) => {
    button.addEventListener('click', () => {
      state.sort = button.dataset.sort;
      document.querySelectorAll('[data-sort]').forEach((item) => item.classList.toggle('is-on', item === button));
      renderUniverse();
    });
  });
  refresh().catch((error) => {
    console.error(error);
    setStatus(`Data unavailable: ${error.message}`, 'err');
  });
  startAutoRefresh([{ every: 10_000, run: refresh }]);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
