/* Stablecoin payments index — Paymentscan data for October 2026.

   Four measurements are kept apart and never substituted for one another:
   card spend, ramp volume, commerce and agentic payment counts. Every
   figure is one Paymentscan publishes for October 2026 (the latest full
   month) or an all-time total from the same source. A figure Paymentscan
   does not publish per entry is null and renders as "—", never as an
   estimate; the only derived numbers on the page are the two September
   2026 trend points, flagged derived wherever they appear. */

import { el, fmtClock, fmtNum } from './utils.js';
import { rankBoard, rankCard } from './ranking-board.js';
import { renderPaymentsChart } from './payments-chart.js';
import { chainIcon } from './chain-icons.js';
import { chainLabel } from './chain-brands.js';

const $ = (id) => document.getElementById(id);
const state = { data: null, monthly: null, cardRanking: 'oct' };

function setStatus(text, kind = 'busy') {
  $('statusText').textContent = text;
  $('statusDot').className = `dot ${kind}`;
}

/* --- formatting --------------------------------------------------------- */

/* Paymentscan publishes to three significant decimals ($7.394B, $423.5M,
   $296.6K); the stored values carry exactly that precision, so formatting
   only trims trailing zeros instead of rounding further. */
function fmtUsdExact(value) {
  if (!Number.isFinite(value)) return '—';
  const trim = (num, digits) => num.toLocaleString('en-US', {
    minimumFractionDigits: 0, maximumFractionDigits: digits,
  });
  const a = Math.abs(value);
  if (a >= 1e9) return `$${trim(value / 1e9, 3)}B`;
  if (a >= 1e6) return `$${trim(value / 1e6, 3)}M`;
  if (a >= 1e3) return `$${trim(value / 1e3, 2)}K`;
  return `$${trim(value, 0)}`;
}

function fmtPct(value, digits = 1) {
  if (!Number.isFinite(value)) return '—';
  return `${value.toFixed(digits)}%`;
}

function fmtMom(pct) {
  if (!Number.isFinite(pct)) return '';
  return `${pct > 0 ? '+' : '−'}${Math.abs(pct).toFixed(1)}% MoM`;
}

/* Styled letter mark — the fallback every project mark below degrades to,
   and still the mark for concept cards (Issuers, Currencies, …) that are
   not a single project. */
function letterMark(name, size = 40) {
  const words = name.replace(/[^A-Za-z0-9 ]/g, '').split(/\s+/).filter(Boolean);
  const initials = words.length > 1
    ? words.slice(0, 2).map((word) => word[0]).join('')
    : (words[0] || name).slice(0, 2);
  return el('span', {
    class: `neobank-logo is-fallback${size <= 28 ? ' is-small' : ''}`,
    'aria-label': `${name} mark`,
  }, el('span', { class: 'neobank-logo-fallback', 'aria-hidden': 'true' }, initials.toUpperCase()));
}

/* Official project mark: the icon resolved into the data file (the
   project's own site asset first, its DeFiLlama icon second — each
   HEAD-verified when the snapshot was built). An entry without a
   verified icon, or an image that fails at runtime, shows the letter
   mark instead. */
function projectMark(entry, size = 40) {
  const mark = letterMark(entry.name, size);
  if (!entry.icon) return mark;
  mark.classList.remove('is-fallback');
  const image = el('img', {
    src: entry.icon, alt: '', loading: 'lazy', decoding: 'async',
  });
  image.addEventListener('error', () => mark.classList.add('is-fallback'), { once: true });
  mark.prepend(image);
  return mark;
}

/* Verified founding / launch fact for a program or provider card,
   researched per entry and stored in the data file with its source.
   Entries without a verifiable date carry founded: null and show no
   line — a founding date is never inferred from tracked volume. The
   card's other labels are plain English strings, so this line matches
   them rather than going through the locale files. */
function foundedLine(entry) {
  if (!entry.founded?.label) return null;
  return el('p', { class: 'rank-card-founded' }, `Founded · ${entry.founded.label}`);
}

/* --- KPI band ------------------------------------------------------------ */

function renderKpis() {
  const { totals } = state.data;
  $('kpiCards').textContent = fmtUsdExact(totals.cards.octUsd);
  $('kpiCardsSub').textContent = `${fmtMom(totals.cards.momPct)} · ${totals.cards.programs} programs · ${fmtUsdExact(totals.cards.allTimeUsd)} all-time`;
  $('kpiRamps').textContent = fmtUsdExact(totals.ramps.octUsd);
  $('kpiRampsSub').textContent = `${fmtMom(totals.ramps.momPct)} · ${fmtUsdExact(totals.ramps.allTimeUsd)} all-time`;
  $('kpiCommerce').textContent = fmtUsdExact(totals.commerce.octUsd);
  $('kpiCommerceSub').textContent = `${fmtMom(totals.commerce.momPct)} · ${fmtUsdExact(totals.commerce.allTimeUsd)} all-time`;
  $('kpiAgentic').textContent = fmtNum(totals.agentic.octCount);
  $('kpiAgenticSub').textContent = `${fmtMom(totals.agentic.momPct)} · worth ${fmtUsdExact(totals.agentic.octValueUsd)} · ${fmtNum(totals.agentic.allTimeCount)} all-time`;
  $('asOfLabel').textContent = state.data.asOf;
  $('updatedAt').textContent = fmtClock(Date.now());
}

/* --- trend chart ---------------------------------------------------------- */

function renderTrend() {
  renderPaymentsChart($('paymentsTrend'), state.monthly);
}

/* --- card program ranking -------------------------------------------------- */

const CARD_RANKINGS = [
  {
    id: 'oct', label: 'October 2026',
    note: 'Ranked by stablecoin card spend in October 2026, the latest full month.',
    sort: (a, b) => b.octUsd - a.octUsd,
  },
  {
    id: 'allTime', label: 'All-time',
    note: 'Ranked by all-time tracked card spend since Paymentscan began tracking in March 2023.',
    sort: (a, b) => b.allTimeUsd - a.allTimeUsd,
  },
];

function cardShare(program) {
  return (program.octUsd / state.data.totals.cards.octUsd) * 100;
}

function renderCardRanking() {
  const definition = CARD_RANKINGS.find((entry) => entry.id === state.cardRanking) || CARD_RANKINGS[0];
  const rows = [...state.data.cardPrograms].sort(definition.sort);
  $('cardRankingTitle').textContent = `Card programs by ${definition.id === 'oct' ? 'October spend' : 'all-time volume'}`;
  $('cardRankingNote').textContent = definition.note;

  const table = el('table', { class: 'data-table neobank-table' });
  table.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, '#'),
    el('th', { scope: 'col' }, 'Program'),
    el('th', { class: 'r', scope: 'col' }, 'Oct 2026 spend'),
    el('th', { class: 'r', scope: 'col' }, 'Share of Oct'),
    el('th', { class: 'r', scope: 'col' }, 'All-time volume'),
  )));
  const body = el('tbody');
  rows.forEach((program, index) => body.append(el('tr', {},
    el('td', { class: 'muted num' }, String(index + 1)),
    el('td', {}, el('span', { class: 'neobank-name-cell' }, projectMark(program, 28), el('strong', {}, program.name))),
    el('td', { class: 'r num' }, fmtUsdExact(program.octUsd)),
    el('td', { class: 'r num' }, program.octUsd > 0 ? fmtPct(cardShare(program)) : '—'),
    el('td', { class: 'r num' }, fmtUsdExact(program.allTimeUsd)),
  )));
  table.append(body);

  const cards = rows.map((program, index) => rankCard({
    rank: String(index + 1),
    logo: projectMark(program, 42),
    title: program.name,
    subtitle: 'Stablecoin card program',
    metrics: [
      { label: 'Oct 2026', value: fmtUsdExact(program.octUsd), note: program.octUsd > 0 ? `${fmtPct(cardShare(program))} of tracked spend` : 'no tracked spend in October' },
      { label: 'All-time', value: fmtUsdExact(program.allTimeUsd) },
    ],
    footer: foundedLine(program),
  }));

  $('cardRanking').replaceChildren(rankBoard({
    table, cards, label: 'Card programs ranked by stablecoin card spend',
  }));
}

function renderCardControls() {
  $('cardRankingControls').replaceChildren(...CARD_RANKINGS.map((entry) => el('button', {
    class: `seg-btn${entry.id === state.cardRanking ? ' is-on' : ''}`,
    type: 'button',
    'aria-pressed': String(entry.id === state.cardRanking),
    onclick: () => { state.cardRanking = entry.id; renderCardControls(); renderCardRanking(); },
  }, entry.label)));
}

/* --- ramp provider ranking ------------------------------------------------- */

function renderRampRanking() {
  const rows = [...state.data.rampProviders].sort((a, b) => {
    if (a.octUsd != null && b.octUsd != null) return b.octUsd - a.octUsd;
    if (a.octUsd != null) return -1;
    if (b.octUsd != null) return 1;
    return b.allTimeUsd - a.allTimeUsd;
  });

  const table = el('table', { class: 'data-table neobank-table' });
  table.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, '#'),
    el('th', { scope: 'col' }, 'Provider'),
    el('th', { class: 'r', scope: 'col' }, 'Oct 2026 volume'),
    el('th', { class: 'r', scope: 'col' }, 'Share of Oct'),
    el('th', { class: 'r', scope: 'col' }, 'All-time volume'),
  )));
  const body = el('tbody');
  rows.forEach((provider, index) => body.append(el('tr', {},
    el('td', { class: 'muted num' }, String(index + 1)),
    el('td', {}, el('span', { class: 'neobank-name-cell' }, projectMark(provider, 28), el('strong', {}, provider.name))),
    el('td', { class: 'r num' }, provider.octUsd != null ? fmtUsdExact(provider.octUsd) : '—'),
    el('td', { class: 'r num' }, provider.sharePct != null ? fmtPct(provider.sharePct, 0) : '—'),
    el('td', { class: 'r num' }, fmtUsdExact(provider.allTimeUsd)),
  )));
  table.append(body);

  const cards = rows.map((provider, index) => rankCard({
    rank: String(index + 1),
    logo: projectMark(provider, 42),
    title: provider.name,
    subtitle: 'On/off-ramp provider',
    metrics: [
      {
        label: 'Oct 2026',
        value: provider.octUsd != null ? fmtUsdExact(provider.octUsd) : 'Not published',
        note: provider.sharePct != null ? `${fmtPct(provider.sharePct, 0)} of tracked volume` : 'no per-provider October split published',
      },
      { label: 'All-time', value: fmtUsdExact(provider.allTimeUsd) },
    ],
    footer: foundedLine(provider),
  }));

  $('rampRanking').replaceChildren(rankBoard({
    table, cards, label: 'Ramp providers ranked by volume',
  }));
}

/* --- chain table ------------------------------------------------------------- */

function renderChains() {
  const rows = [...state.data.chains].sort((a, b) => b.cardUsd - a.cardUsd);
  const table = el('table', { class: 'data-table neobank-table' });
  table.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, 'Chain'),
    el('th', { class: 'r', scope: 'col' }, 'Card spend'),
    el('th', { class: 'r', scope: 'col' }, 'Ramp volume'),
    el('th', { class: 'r', scope: 'col' }, 'Commerce'),
    el('th', { class: 'r', scope: 'col' }, 'Agentic payments'),
  )));
  const body = el('tbody');
  rows.forEach((chain) => body.append(el('tr', {},
    el('td', {}, el('span', { class: 'neobank-name-cell' }, chainIcon(chain.name, { size: 20 }), el('strong', {}, chainLabel(chain.name)))),
    el('td', { class: 'r num' }, fmtUsdExact(chain.cardUsd)),
    el('td', { class: 'r num' }, chain.rampUsd != null ? fmtUsdExact(chain.rampUsd) : '—'),
    el('td', { class: 'r num' }, chain.commerceUsd != null ? fmtUsdExact(chain.commerceUsd) : '—'),
    el('td', { class: 'r num' }, chain.agenticCount != null ? fmtNum(chain.agenticCount) : '—'),
  )));
  table.append(body);
  $('chainTable').replaceChildren(el('div', { class: 'table-scroll' }, table));
}

/* --- October in short (grid) ------------------------------------------------- */

function statRows(pairs) {
  return el('dl', { class: 'airdrop-card-stats' },
    ...pairs.map(([label, value]) => el('div', {},
      el('dt', {}, label),
      el('dd', { class: 'num' }, value),
    )));
}

function renderGrid() {
  const { totals, issuers, currencies, chains } = state.data;
  const topAgenticChain = [...chains].sort((a, b) => (b.agenticCount ?? -1) - (a.agenticCount ?? -1))[0];
  const cards = [
    el('article', { class: 'airdrop-card research-card' },
      el('div', { class: 'airdrop-card-head has-logo' },
        letterMark('Issuers'),
        el('span', { class: 'airdrop-project-copy' },
          el('strong', { class: 'airdrop-card-title' }, 'Card issuers'),
          el('small', {}, 'October 2026 settlement'),
        ),
      ),
      el('p', { class: 'research-summary' }, 'Issuers settle card spend for the programs above; one program can run with more than one issuer, so issuer figures overlap.'),
      el('dl', { class: 'airdrop-card-stats' },
        ...issuers.map((issuer) => el('div', {},
          el('dt', {}, el('span', { class: 'neobank-name-cell' }, projectMark(issuer, 28), issuer.name)),
          el('dd', { class: 'num' }, fmtUsdExact(issuer.octUsd)),
        ))),
    ),
    el('article', { class: 'airdrop-card research-card' },
      el('div', { class: 'airdrop-card-head has-logo' },
        letterMark('Currencies'),
        el('span', { class: 'airdrop-project-copy' },
          el('strong', { class: 'airdrop-card-title' }, 'Settlement currencies'),
          el('small', {}, 'October 2026 card spend'),
        ),
      ),
      el('p', { class: 'research-summary' }, 'USDC settled half of the card spend that settled in stablecoins onchain in October.'),
      statRows(currencies.map((currency) => [currency.symbol, fmtUsdExact(currency.octUsd)])),
    ),
    el('article', { class: 'airdrop-card research-card' },
      el('div', { class: 'airdrop-card-head has-logo' },
        letterMark('Commerce'),
        el('span', { class: 'airdrop-project-copy' },
          el('strong', { class: 'airdrop-card-title' }, 'Crypto commerce'),
          el('small', {}, 'October 2026 payments'),
        ),
      ),
      el('p', { class: 'research-summary' }, `${totals.commerce.leaders.join(' and ')} took the most commerce volume in October; Paymentscan does not publish a per-provider split.`),
      statRows([
        ['October 2026', fmtUsdExact(totals.commerce.octUsd)],
        ['All-time', fmtUsdExact(totals.commerce.allTimeUsd)],
      ]),
    ),
    el('article', { class: 'airdrop-card research-card' },
      el('div', { class: 'airdrop-card-head has-logo' },
        letterMark('Agentic'),
        el('span', { class: 'airdrop-project-copy' },
          el('strong', { class: 'airdrop-card-title' }, 'Agentic payments'),
          el('small', {}, 'October 2026 settlements'),
        ),
      ),
      el('p', { class: 'research-summary' }, `Machine-initiated payments via x402 and MPP — most are cents each. ${topAgenticChain.name} settled the most in October.`),
      statRows([
        ['Payments', fmtNum(totals.agentic.octCount)],
        ['Total value', fmtUsdExact(totals.agentic.octValueUsd)],
      ]),
    ),
  ];
  $('neobankGrid').replaceChildren(...cards);
}

/* --- methodology -------------------------------------------------------------- */

function renderMethod() {
  const method = state.data.methodology;
  $('methodList').replaceChildren(
    el('li', {}, method.rankingRule),
    el('li', {}, method.cardsCaveat),
    el('li', {}, method.rampsCaveat),
    el('li', {}, method.derivedCaveat),
  );
}

async function init() {
  try {
    const response = await fetch('/assets/data/neobanks.json', { headers: { accept: 'application/json' } });
    if (!response.ok) throw new Error(`Payments data HTTP ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data?.cardPrograms) || !data?.totals) throw new Error('Payments payload malformed');
    state.data = data;
    /* The monthly snapshot lives in its own file so the guarded October
       dataset in neobanks.json stays untouched; its fetch is non-fatal —
       a failure only empties the trend panel, never the page. */
    state.monthly = await fetch('/assets/data/payments-monthly.json', { headers: { accept: 'application/json' } })
      .then((res) => (res.ok ? res.json() : null))
      .catch(() => null);
    renderKpis();
    renderTrend();
    renderCardControls();
    renderCardRanking();
    renderRampRanking();
    renderChains();
    renderGrid();
    renderMethod();
    setStatus('Stablecoin payments ready · October 2026 · Source: Paymentscan', 'ok');
  } catch (error) {
    console.error(error);
    setStatus(`Stablecoin payments unavailable: ${error.message}`, 'err');
    $('cardRanking').replaceChildren(el('p', { class: 'error' }, error.message));
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
