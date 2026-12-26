/* Stablecoin payments index — Paymentscan data for October 2026.

   Four measurements are kept apart and never substituted for one another:
   card spend, ramp volume, commerce and agentic payment counts. Every
   figure is one Paymentscan publishes for October 2026 (the latest full
   month) or an all-time total from the same source. A figure Paymentscan
   does not publish per entry is null and renders as "—", never as an
   estimate; the only derived numbers on the page are the two September
   2026 trend points, flagged derived wherever they appear. */

import { el, fmtNum } from './utils.js';
import { t, localeTag } from './i18n.js';
import { rankBoard, rankCard } from './ranking-board.js';
import { renderPaymentsChart } from './payments-chart.js';
import { chainIcon } from './chain-icons.js';
import { chainLabel } from './chain-brands.js';

const $ = (id) => document.getElementById(id);
const state = { data: null, monthly: null, cardRanking: 'oct', kpiTf: 'all' };

/* The page's dataset is the October 2026 snapshot; its month labels
   are formatted per locale instead of stored as English strings. */
const SNAPSHOT_MONTH = '2026-10';
const TRACKING_START = '2023-03';
const monthFmt = (options) => new Intl.DateTimeFormat(localeTag(), { timeZone: 'UTC', ...options });
const monthLong = () => monthFmt({ month: 'long', year: 'numeric' }).format(new Date(`${SNAPSHOT_MONTH}-01T00:00:00Z`));
const monthShortYear = () => monthFmt({ month: 'short', year: 'numeric' }).format(new Date(`${SNAPSHOT_MONTH}-01T00:00:00Z`));
const monthName = () => monthFmt({ month: 'long' }).format(new Date(`${SNAPSHOT_MONTH}-01T00:00:00Z`));
const monthShortName = () => monthFmt({ month: 'short' }).format(new Date(`${SNAPSHOT_MONTH}-01T00:00:00Z`));
const trackingStartLabel = () => monthFmt({ month: 'long', year: 'numeric' }).format(new Date(`${TRACKING_START}-01T00:00:00Z`));

/* Pages no longer render a status bar (the readiness line lives in the
   backend now); the machinery stays, it just no-ops without one. */
function setStatus(text, kind = 'busy') {
  const textEl = $('statusText');
  const dotEl = $('statusDot');
  if (!textEl || !dotEl) return;
  textEl.textContent = text;
  dotEl.className = `dot ${kind}`;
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
    'aria-label': t('pay.markAlt').replace('{name}', name),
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
   stored label is a date; the "Founded" word itself is UI chrome and
   comes from the dictionary. */
/* Founded rides as a small stacked column at the card's top-right
   (label over date) instead of a full-width footer line under the
   metrics — same fact, no empty row under every card. */
function foundedBadge(entry) {
  if (!entry.founded?.label) return null;
  return el('span', { class: 'rank-card-founded' },
    el('small', {}, t('pay.founded')),
    el('b', { class: 'num' }, entry.founded.label));
}

/* --- KPI band ------------------------------------------------------------ */

const KPI_TIMEFRAMES = [
  { id: '1m', months: 1, label: '1M' },
  { id: '3m', months: 3, label: '3M' },
  { id: '6m', months: 6, label: '6M' },
  { id: '1y', months: 12, label: '1Y' },
  { id: 'all', months: 0, label: 'All' },
];

/* Sum of the published monthly totals for the window ending at the
   latest full month (the snapshot month). November 2026 is the
   current month-to-date in the monthly file and never enters a KPI
   window; a missing series returns null and renders as "—". */
function kpiWindowSum(metric, months) {
  const series = state.monthly?.[metric];
  if (!series?.months || !series?.totals) return null;
  const end = series.months.indexOf(SNAPSHOT_MONTH);
  if (end < months - 1) return null;
  return series.totals.slice(end - months + 1, end + 1).reduce((sum, v) => sum + v, 0);
}

function kpiRangeLabel(months) {
  const end = new Date(`${SNAPSHOT_MONTH}-01T00:00:00Z`);
  const start = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - months + 1, 1));
  const startLabel = monthFmt({ month: 'short', year: start.getUTCFullYear() === end.getUTCFullYear() ? undefined : 'numeric' }).format(start);
  return `${startLabel} – ${monthShortYear()}`;
}

function renderKpiControls() {
  const host = $('kpiTimeframe');
  if (!host) return;
  host.setAttribute('aria-label', t('pay.kpiTimeframeAria'));
  host.replaceChildren(...KPI_TIMEFRAMES.map((tf) => {
    const btn = el('button', {
      type: 'button',
      class: `seg-btn${state.kpiTf === tf.id ? ' is-on' : ''}`,
      'aria-pressed': String(state.kpiTf === tf.id),
    }, tf.id === 'all' ? t('pay.allTimeLabel') : tf.label);
    btn.addEventListener('click', () => { state.kpiTf = tf.id; renderKpiControls(); renderKpis(); });
    return btn;
  }));
}

function renderKpis() {
  /* One full-column list, one timeframe for all four KPIs. Card spend
     and ramp volume have a published monthly series, so 3M/6M/1Y sum
     the window ending at the latest full month; commerce and agentic
     publish only that month plus an all-time total, so their window
     value stays "—" with the reason in the sub-line — never estimated. */
  const { totals } = state.data;
  const month = monthShortYear();
  const tf = KPI_TIMEFRAMES.find((entry) => entry.id === state.kpiTf) || KPI_TIMEFRAMES.at(-1);
  const tfLabel = tf.id === 'all' ? t('pay.allTimeLabel')
    : tf.months === 1 ? month
    : t('pay.lastMonths').replace('{n}', String(tf.months));
  $('kpiCardsLabel').textContent = `${t('pay.cardSpend')} · ${tfLabel}`;
  $('kpiRampsLabel').textContent = `${t('pay.rampVolume')} · ${tfLabel}`;
  $('kpiCommerceLabel').textContent = `${t('pay.colCommerce')} · ${tfLabel}`;
  $('kpiAgenticLabel').textContent = `${t('pay.agenticShort')} · ${tfLabel}`;

  if (tf.id === 'all') {
    $('kpiCards').textContent = fmtUsdExact(totals.cards.allTimeUsd);
    $('kpiCardsSub').textContent = `${month} ${fmtUsdExact(totals.cards.octUsd)} · ${fmtMom(totals.cards.momPct)} · ${totals.cards.programs} ${t('pay.programs')}`;
    $('kpiRamps').textContent = fmtUsdExact(totals.ramps.allTimeUsd);
    $('kpiRampsSub').textContent = `${month} ${fmtUsdExact(totals.ramps.octUsd)} · ${fmtMom(totals.ramps.momPct)}`;
    $('kpiCommerce').textContent = fmtUsdExact(totals.commerce.allTimeUsd);
    $('kpiCommerceSub').textContent = `${month} ${fmtUsdExact(totals.commerce.octUsd)} · ${fmtMom(totals.commerce.momPct)}`;
    $('kpiAgentic').textContent = fmtNum(totals.agentic.allTimeCount);
    $('kpiAgenticSub').textContent = `${month} ${fmtNum(totals.agentic.octCount)} · ${fmtMom(totals.agentic.momPct)} · ${t('pay.worth')} ${fmtUsdExact(totals.agentic.octValueUsd)}`;
    return;
  }

  if (tf.months === 1) {
    $('kpiCards').textContent = fmtUsdExact(totals.cards.octUsd);
    $('kpiCardsSub').textContent = `${fmtMom(totals.cards.momPct)} · ${totals.cards.programs} ${t('pay.programs')}`;
    $('kpiRamps').textContent = fmtUsdExact(totals.ramps.octUsd);
    $('kpiRampsSub').textContent = fmtMom(totals.ramps.momPct);
    $('kpiCommerce').textContent = fmtUsdExact(totals.commerce.octUsd);
    $('kpiCommerceSub').textContent = fmtMom(totals.commerce.momPct);
    $('kpiAgentic').textContent = fmtNum(totals.agentic.octCount);
    $('kpiAgenticSub').textContent = `${fmtMom(totals.agentic.momPct)} · ${t('pay.worth')} ${fmtUsdExact(totals.agentic.octValueUsd)}`;
    return;
  }

  const range = kpiRangeLabel(tf.months);
  $('kpiCards').textContent = fmtUsdExact(kpiWindowSum('cards', tf.months));
  $('kpiCardsSub').textContent = `${range} · ${totals.cards.programs} ${t('pay.programs')}`;
  $('kpiRamps').textContent = fmtUsdExact(kpiWindowSum('ramps', tf.months));
  $('kpiRampsSub').textContent = range;
  $('kpiCommerce').textContent = '—';
  $('kpiCommerceSub').textContent = `${t('pay.noMonthlySeries')} · ${month} ${fmtUsdExact(totals.commerce.octUsd)}`;
  $('kpiAgentic').textContent = '—';
  $('kpiAgenticSub').textContent = `${t('pay.noMonthlySeries')} · ${month} ${fmtNum(totals.agentic.octCount)}`;
}

/* --- trend chart ---------------------------------------------------------- */

function renderTrend() {
  renderPaymentsChart($('paymentsTrend'), state.monthly);
}

/* --- card program ranking -------------------------------------------------- */

const CARD_RANKINGS = [
  {
    id: 'oct',
    label: () => monthLong(),
    note: () => t('pay.cardRankingNoteOct').replace('{month}', monthLong()),
    sort: (a, b) => b.octUsd - a.octUsd,
  },
  {
    id: 'allTime',
    label: () => t('pay.allTimeLabel'),
    note: () => t('pay.cardRankingNoteAllTime').replace('{month}', trackingStartLabel()),
    sort: (a, b) => b.allTimeUsd - a.allTimeUsd,
  },
];

function cardShare(program) {
  return (program.octUsd / state.data.totals.cards.octUsd) * 100;
}

function renderCardRanking() {
  const definition = CARD_RANKINGS.find((entry) => entry.id === state.cardRanking) || CARD_RANKINGS[0];
  const rows = [...state.data.cardPrograms].sort(definition.sort);
  $('cardRankingTitle').textContent = t('pay.cardProgramsBy').replace('{metric}',
    definition.id === 'oct'
      ? t('pay.octoberSpend').replace('{month}', monthName())
      : t('pay.allTimeVolume'));
  $('cardRankingNote').textContent = definition.note();

  const table = el('table', { class: 'data-table neobank-table' });
  table.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, '#'),
    el('th', { scope: 'col' }, t('pay.colProgram')),
    el('th', { class: 'r', scope: 'col' }, t('pay.colOctSpend').replace('{month}', monthShortYear())),
    el('th', { class: 'r', scope: 'col' }, t('pay.colShareOf').replace('{month}', monthShortName())),
    el('th', { class: 'r', scope: 'col' }, t('pay.colAllTimeVolume')),
    el('th', { class: 'r', scope: 'col' }, t('pay.founded')),
  )));
  const body = el('tbody');
  rows.forEach((program, index) => body.append(el('tr', {},
    el('td', { class: 'muted num' }, String(index + 1)),
    el('td', {}, el('span', { class: 'neobank-name-cell' }, projectMark(program, 28), el('strong', {}, program.name))),
    el('td', { class: 'r num' }, fmtUsdExact(program.octUsd)),
    el('td', { class: 'r num' }, program.octUsd > 0 ? fmtPct(cardShare(program)) : '—'),
    el('td', { class: 'r num' }, fmtUsdExact(program.allTimeUsd)),
    el('td', { class: 'r muted num' }, program.founded?.label || '—'),
  )));
  table.append(body);

  const cards = rows.map((program, index) => rankCard({
    rank: String(index + 1),
    logo: projectMark(program, 42),
    title: program.name,
    subtitle: t('pay.cardProgramSub'),
    metrics: [
      {
        label: monthShortYear(),
        value: fmtUsdExact(program.octUsd),
        note: program.octUsd > 0
          ? t('pay.ofTrackedSpend').replace('{pct}', fmtPct(cardShare(program)))
          : t('pay.noTrackedSpend').replace('{month}', monthName()),
      },
      { label: t('pay.allTimeLabel'), value: fmtUsdExact(program.allTimeUsd) },
    ],
    badge: foundedBadge(program),
  }));

  $('cardRanking').replaceChildren(rankBoard({
    table, cards, label: t('pay.cardsBoardAria'),
  }));
}

function renderCardControls() {
  $('cardRankingControls').replaceChildren(...CARD_RANKINGS.map((entry) => el('button', {
    class: `seg-btn${entry.id === state.cardRanking ? ' is-on' : ''}`,
    type: 'button',
    'aria-pressed': String(entry.id === state.cardRanking),
    onclick: () => { state.cardRanking = entry.id; renderCardControls(); renderCardRanking(); },
  }, entry.label())));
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
    el('th', { scope: 'col' }, t('pay.colProvider')),
    el('th', { class: 'r', scope: 'col' }, t('pay.colOctVolume').replace('{month}', monthShortYear())),
    el('th', { class: 'r', scope: 'col' }, t('pay.colShareOf').replace('{month}', monthShortName())),
    el('th', { class: 'r', scope: 'col' }, t('pay.colAllTimeVolume')),
    el('th', { class: 'r', scope: 'col' }, t('pay.founded')),
  )));
  const body = el('tbody');
  rows.forEach((provider, index) => body.append(el('tr', {},
    el('td', { class: 'muted num' }, String(index + 1)),
    el('td', {}, el('span', { class: 'neobank-name-cell' }, projectMark(provider, 28), el('strong', {}, provider.name))),
    el('td', { class: 'r num' }, provider.octUsd != null ? fmtUsdExact(provider.octUsd) : '—'),
    el('td', { class: 'r num' }, provider.sharePct != null ? fmtPct(provider.sharePct, 0) : '—'),
    el('td', { class: 'r num' }, fmtUsdExact(provider.allTimeUsd)),
    el('td', { class: 'r muted num' }, provider.founded?.label || '—'),
  )));
  table.append(body);

  const cards = rows.map((provider, index) => rankCard({
    rank: String(index + 1),
    logo: projectMark(provider, 42),
    title: provider.name,
    subtitle: t('pay.rampProviderSub'),
    metrics: [
      {
        label: monthShortYear(),
        value: provider.octUsd != null ? fmtUsdExact(provider.octUsd) : t('case.notPublished'),
        note: provider.sharePct != null
          ? t('pay.ofTrackedVolume').replace('{pct}', fmtPct(provider.sharePct, 0))
          : t('pay.noProviderSplit').replace('{month}', monthName()),
      },
      { label: t('pay.allTimeLabel'), value: fmtUsdExact(provider.allTimeUsd) },
    ],
    badge: foundedBadge(provider),
  }));

  $('rampRanking').replaceChildren(rankBoard({
    table, cards, label: t('pay.rampsBoardAria'),
  }));
}

/* --- chain table ------------------------------------------------------------- */

function renderChains() {
  const rows = [...state.data.chains].sort((a, b) => b.cardUsd - a.cardUsd);
  const table = el('table', { class: 'data-table neobank-table' });
  table.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, t('common.chain')),
    el('th', { class: 'r', scope: 'col' }, t('pay.cardSpend')),
    el('th', { class: 'r', scope: 'col' }, t('pay.rampVolume')),
    el('th', { class: 'r', scope: 'col' }, t('pay.colCommerce')),
    el('th', { class: 'r', scope: 'col' }, t('pay.colAgentic')),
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

/* Concept cards (Issuers / Currencies / Commerce / Agents) carry a
   relevant line icon instead of letter initials. */
const CONCEPT_ICONS = {
  issuers: '<path d="M4 21h16M6 21V10m4 11V10m4 11V10m4 11V10M3 10l9-6 9 6z"/>',
  currencies: '<circle cx="9" cy="9" r="6"/><path d="M14.5 5.5a6 6 0 1 1-9 9"/>',
  commerce: '<path d="M4 5h2l2.4 11h9.8L20 8H7"/><circle cx="10" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/>',
  agents: '<rect x="5" y="8" width="14" height="10" rx="2"/><path d="M12 8V4m-3 0h6"/><circle cx="9.5" cy="13" r="1"/><circle cx="14.5" cy="13" r="1"/>',
};
/* Issuer favicons are often black-on-transparent (Wirex) and vanish
   on the dark surface; a light backing keeps every issuer mark
   visible in both themes. */
function issuerMark(issuer) {
  const mark = projectMark(issuer, 28);
  mark.classList.add('is-light-backed');
  return mark;
}

function conceptMark(kind, name) {
  const mark = el('span', {
    class: 'neobank-logo is-concept',
    'aria-label': t('pay.markAlt').replace('{name}', name),
  });
  mark.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${CONCEPT_ICONS[kind]}</svg>`;
  return mark;
}

/* Settlement currencies get their brand glyph on the brand colour —
   USDC blue $, USDT teal ₮, EURC blue € — instead of a bare symbol
   with no mark. */
const CURRENCY_MARKS = {
  USDC: { glyph: '$', bg: '#2775ca' },
  USDT: { glyph: '₮', bg: '#26a17b' },
  EURC: { glyph: '€', bg: '#1b4fbc' },
};
function currencyMark(symbol) {
  const brand = CURRENCY_MARKS[symbol];
  if (!brand) return letterMark(symbol, 28);
  return el('span', {
    class: 'neobank-logo is-small is-currency',
    style: `background:${brand.bg}`,
    'aria-label': t('pay.markAlt').replace('{name}', symbol),
  }, el('span', { class: 'neobank-currency-glyph', 'aria-hidden': 'true' }, brand.glyph));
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
        conceptMark('issuers', 'Issuers'),
        el('span', { class: 'airdrop-project-copy' },
          el('strong', { class: 'airdrop-card-title' }, t('pay.issuersTitle')),
          el('small', {}, t('pay.smallSettlement').replace('{month}', monthLong())),
        ),
      ),
      el('p', { class: 'research-summary' }, t('pay.issuersSummary')),
      el('dl', { class: 'airdrop-card-stats' },
        ...issuers.map((issuer) => el('div', {},
          el('dt', {}, el('span', { class: 'neobank-name-cell' }, issuerMark(issuer), issuer.name)),
          el('dd', { class: 'num' }, fmtUsdExact(issuer.octUsd)),
        ))),
    ),
    el('article', { class: 'airdrop-card research-card' },
      el('div', { class: 'airdrop-card-head has-logo' },
        conceptMark('currencies', 'Currencies'),
        el('span', { class: 'airdrop-project-copy' },
          el('strong', { class: 'airdrop-card-title' }, t('pay.currenciesTitle')),
          el('small', {}, t('pay.smallCardSpend').replace('{month}', monthLong())),
        ),
      ),
      el('p', { class: 'research-summary' }, t('pay.currenciesSummary')),
      el('dl', { class: 'airdrop-card-stats' },
        ...currencies.map((currency) => el('div', {},
          el('dt', {}, el('span', { class: 'neobank-name-cell' }, currencyMark(currency.symbol), currency.symbol)),
          el('dd', { class: 'num' }, fmtUsdExact(currency.octUsd)),
        ))),
    ),
    el('article', { class: 'airdrop-card research-card' },
      el('div', { class: 'airdrop-card-head has-logo' },
        conceptMark('commerce', 'Commerce'),
        el('span', { class: 'airdrop-project-copy' },
          el('strong', { class: 'airdrop-card-title' }, t('pay.commerceTitle')),
          el('small', {}, t('pay.smallPayments').replace('{month}', monthLong())),
        ),
      ),
      el('p', { class: 'research-summary' }, t('pay.commerceSummary')
        .replace('{leaders}', totals.commerce.leaders.join(` ${t('pay.and')} `))
        .replace('{month}', monthName())),
      statRows([
        [monthLong(), fmtUsdExact(totals.commerce.octUsd)],
        [t('pay.allTimeLabel'), fmtUsdExact(totals.commerce.allTimeUsd)],
      ]),
    ),
    el('article', { class: 'airdrop-card research-card' },
      el('div', { class: 'airdrop-card-head has-logo' },
        conceptMark('agents', 'Agentic'),
        el('span', { class: 'airdrop-project-copy' },
          el('strong', { class: 'airdrop-card-title' }, t('pay.colAgentic')),
          el('small', {}, t('pay.smallSettlements').replace('{month}', monthLong())),
        ),
      ),
      el('p', { class: 'research-summary' }, t('pay.agenticSummary')
        .replace('{chain}', topAgenticChain.name)
        .replace('{month}', monthName())),
      statRows([
        [t('pay.statPayments'), fmtNum(totals.agentic.octCount)],
        [t('pay.statTotalValue'), fmtUsdExact(totals.agentic.octValueUsd)],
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
    renderKpiControls();
    renderKpis();
    renderTrend();
    renderCardControls();
    renderCardRanking();
    renderRampRanking();
    renderChains();
    renderGrid();
    renderMethod();
    setStatus(t('pay.statusReady').replace('{month}', monthLong()), 'ok');
  } catch (error) {
    console.error(error);
    setStatus(`${t('pay.statusUnavailable')}: ${error.message}`, 'err');
    $('cardRanking').replaceChildren(el('p', { class: 'error' }, error.message));
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

/* The trend chart re-renders itself on localechange (its own listener
   redraws from its closure state); everything else on the page is
   re-rendered here from the loaded snapshot. */
window.addEventListener('localechange', () => {
  if (!state.data) return;
  renderKpiControls();
  renderKpis();
  renderCardControls();
  renderCardRanking();
  renderRampRanking();
  renderChains();
  renderGrid();
  renderMethod();
  setStatus(t('pay.statusReady').replace('{month}', monthLong()), 'ok');
});
