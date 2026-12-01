/* ============================================================
   cases-article.js — halaman artikel per token.
   Token ditentukan oleh <body data-case="slug">.
   Susunan: logo + judul, ringkasan terhitung (launch, ATH,
   durasi), artikel, fakta, chart DEX exact-pair, katalis.
   ============================================================ */

import { CASE_BY_SLUG } from './cases-config.js';
import { chainBadges } from './chain-brands.js';
import { fetchCaseMarkets } from './cases-data.js';
import { fmtDate, fmtDuration, DAY } from './cases-chart.js';
import { fetchDexLaunch, renderDexScreenerChart } from './dexscreener.js';
import { brandedSourceLink } from './source-brands.js';
import { fmtUsd, fmtPrice, fmtPct, el } from './utils.js';
import { startAutoRefresh } from './autorefresh.js';
import { findToken } from './token-registry.js';
import { renderTokenLore } from './token-lore.js';

const $ = (id) => document.getElementById(id);

const slug = document.body.dataset.case;
const caseDef = CASE_BY_SLUG[slug];

const state = { m: null, dexLaunch: null };

/* Detail pages no longer render a status bar (the readiness line lives
   in the backend now); the machinery stays, it just no-ops without one. */
function setStatus(text, kind = 'busy') {
  const textEl = $('statusText');
  const dotEl = $('statusDot');
  if (!textEl || !dotEl) return;
  textEl.textContent = text;
  dotEl.className = `dot ${kind}`;
}

function launchToAthDays(m) {
  const athTimestamp = m?.athDate ? Date.parse(m.athDate) : null;
  if (!Number.isFinite(athTimestamp)) return null;
  return (athTimestamp - Date.parse(caseDef.launch)) / DAY;
}

/* Ringkasan terhitung di bawah judul: launch, ATH, durasi. */
function renderSummary() {
  const m = state.m;
  const days = launchToAthDays(m);
  const athPrice = Number.isFinite(m?.ath) ? m.ath : null;
  const athTimestamp = m?.athDate ? Date.parse(m.athDate) : null;
  const parts = [`Launch: ${fmtDate(Date.parse(caseDef.launch))} (${caseDef.launchNote}).`];
  if (Number.isFinite(athPrice) && Number.isFinite(athTimestamp)) {
    parts.push(`ATH: ${fmtPrice(athPrice)} on ${fmtDate(athTimestamp)}.`);
    parts.push(`Launch to ATH: ${fmtDuration(days)}.`);
  }
  $('articleSummary').textContent = parts.join(' ');
}

function factRow(label, value, note = '', emphasis = false) {
  return el('div', { class: `stat${emphasis ? ' is-emphasis' : ''}` },
    el('span', { class: 'stat-l' }, label),
    el('span', { class: 'stat-v num' }, value),
    note ? el('small', {}, note) : null,
  );
}

function renderFacts() {
  const m = state.m;
  const dexPair = state.dexLaunch?.pair;
  const days = launchToAthDays(m);
  const athPrice = Number.isFinite(m?.ath) ? m.ath : null;
  const athTimestamp = m?.athDate ? Date.parse(m.athDate) : null;
  const launch = state.dexLaunch?.launch;
  const launchPrice = Number.isFinite(launch?.price) ? fmtPrice(launch.price) : 'Unavailable';
  const launchValuation = Number.isFinite(launch?.valuation) ? fmtUsd(launch.valuation) : 'Unavailable';

  $('caseFacts').replaceChildren(
    factRow('Launch date', fmtDate(Date.parse(caseDef.launch)), caseDef.launchNote, true),
    factRow('First 15m close', launchPrice, launch?.source || 'No public 15m candle returned'),
    factRow(
      launch?.metricKind === 'FDV estimate' ? 'First 15m FDV' : 'First 15m mcap proxy',
      launchValuation,
      launch?.methodology || 'No value is interpolated',
    ),
    factRow('ATH', Number.isFinite(athPrice) ? fmtPrice(athPrice) : 'Unavailable',
      Number.isFinite(athTimestamp) ? `${fmtDate(athTimestamp)} · ${fmtDuration(days)} after launch` : ''),
    factRow('Current price', Number.isFinite(m?.price) ? fmtPrice(m.price)
      : Number.isFinite(dexPair?.priceUsd) ? fmtPrice(dexPair.priceUsd) : 'Unavailable',
    Number.isFinite(m?.athPct) ? `${fmtPct(m.athPct, 1)} from ATH` : dexPair ? 'DEX Screener exact pair' : ''),
    factRow('Current market cap', Number.isFinite(m?.mcap) ? fmtUsd(m.mcap)
      : Number.isFinite(dexPair?.marketCap) ? fmtUsd(dexPair.marketCap) : 'Unavailable',
    !m && dexPair ? 'DEX Screener exact pair' : ''),
  );
}

function renderArticle() {
  const holder = $('articleBody');
  holder.replaceChildren();
  for (const para of caseDef.article) holder.append(el('p', {}, para));
  $('caseNarrative').textContent = caseDef.narrative;
  $('caseCrossingReason').textContent = caseDef.crossingReason;

  $('caseFactors').replaceChildren(...(caseDef.factors || []).map((factor) =>
    el('li', { class: 'doc-factor' },
      el('strong', {}, factor.label),
      el('span', {}, factor.detail),
    )));
}

/* Masthead facts. Live values are filled in by renderFacts once markets load. */
function renderMeta() {
  const m = state.m;
  const athTimestamp = m?.athDate ? Date.parse(m.athDate) : null;
  $('docMeta').replaceChildren(
    el('div', {},
      el('span', {}, 'Launch'),
      el('strong', { class: 'num' }, fmtDate(Date.parse(caseDef.launch))),
    ),
    el('div', {},
      el('span', {}, 'Chains'),
      el('strong', {}, chainBadges(caseDef.contracts.map((contract) => contract.network))),
    ),
    el('div', {},
      el('span', {}, 'ATH'),
      el('strong', { class: 'num' }, Number.isFinite(m?.ath) ? fmtPrice(m.ath) : 'Unavailable'),
    ),
    el('div', {},
      el('span', {}, 'ATH date'),
      el('strong', { class: 'num' }, Number.isFinite(athTimestamp) ? fmtDate(athTimestamp) : 'Unavailable'),
    ),
    el('div', { class: 'is-emphasis' },
      el('span', {}, 'Market cap now'),
      el('strong', { class: 'num' }, Number.isFinite(m?.mcap) ? fmtUsd(m.mcap) : 'Unavailable'),
    ),
  );
}

/* Catalyst dates are stored at the granularity the source supports
   (YYYY-MM or YYYY-MM-DD) and are formatted without inventing a day. */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function fmtCatalystDate(value) {
  const [year, month, day] = String(value).split('-');
  if (!month) return year;
  const name = MONTHS[Number(month) - 1] || month;
  return day ? `${name} ${Number(day)}, ${year}` : `${name} ${year}`;
}

function renderCatalysts() {
  $('caseCatalysts').replaceChildren(...caseDef.catalysts.map((cat) =>
    el('li', { class: 'doc-trigger' },
      el('time', { datetime: cat.d }, fmtCatalystDate(cat.d)),
      el('p', {}, cat.t),
    )));
  $('caseThesis').textContent = caseDef.thesis;
}

function renderIdentityAndSources() {
  const identity = $('caseIdentity');
  identity.replaceChildren(
    el('div', { class: 'identity-item' },
      el('span', {}, 'Creator / issuer'),
      el('strong', {}, caseDef.creator),
    ),
    ...caseDef.contracts.map((contract) => el('div', { class: 'identity-item' },
      el('span', {}, `${contract.network} contract`),
      contract.address
        ? el('a', { href: contract.explorer, target: '_blank', rel: 'noreferrer' }, contract.address)
        : el('strong', {}, contract.note),
    )),
  );

  const definitions = [
    /* Dossiers whose research verified no official X account or site
       carry null here; the url filter below omits those entries. */
    { label: 'X', url: caseDef.officialX, note: caseDef.officialX ? new URL(caseDef.officialX).pathname : '' },
    {
      label: 'Site',
      url: caseDef.officialSite,
      note: caseDef.officialSite ? new URL(caseDef.officialSite).hostname : '',
      logo: caseDef.logo,
    },
    { label: 'CoinGecko', url: caseDef.coingecko, note: 'current market and ATH' },
    ...caseDef.contracts.map((contract) => ({
      label: `${contract.network} explorer`,
      url: contract.explorer,
      note: contract.address ? 'verified contract' : 'native chain',
    })),
    ...(caseDef.researchSources || []),
    ...(caseDef.dexScreener ? [{
      label: 'DEX Screener',
      url: caseDef.dexScreener.url,
      note: `${caseDef.dexScreener.base}/${caseDef.dexScreener.quote} live pair`,
    }] : []),
  ].filter((source, index, rows) =>
    source.url && rows.findIndex((item) => item.url === source.url) === index);
  $('caseSources').replaceChildren(...definitions.map((source) => brandedSourceLink(source)));
}

function renderDexSection() {
  renderDexScreenerChart(
    $('dexScreenerChart'),
    state.dexLaunch?.pair || caseDef.dexScreener,
    caseDef.name,
    state.dexLaunch,
  );
}

async function refreshMarkets({ force = false } = {}) {
  const byId = await fetchCaseMarkets({ force });
  state.m = byId[caseDef.id] || null;
  renderSummary();
  renderFacts();
  renderMeta();
}

async function load() {
  renderArticle();
  renderCatalysts();
  renderIdentityAndSources();
  renderSummary();
  renderFacts();
  renderMeta();
  const marketsP = refreshMarkets().catch((error) => console.warn('market snapshot:', error.message));
  const dexP = fetchDexLaunch(findToken({ id: caseDef.id }) || { id: caseDef.id })
    .then((value) => {
      state.dexLaunch = value;
      renderFacts();
      renderDexSection();
    })
    .catch((error) => console.warn('DEX launch:', error.message));
  await Promise.allSettled([marketsP, dexP]);
  renderIdentityAndSources();
  setStatus(state.m || state.dexLaunch?.pair ? 'Case data ready' : 'Case research ready · live market unavailable',
    state.m || state.dexLaunch?.pair ? 'ok' : 'busy');
}

function init() {
  if (!caseDef) {
    setStatus('Unknown token', 'err');
    return;
  }

  document.title = `${caseDef.name} (${caseDef.sym}) — Memecoin Case Study`;
  $('tokenName').textContent = caseDef.name;
  $('tokenSym').textContent = caseDef.sym;
  const img = $('tokenLogo');
  img.src = caseDef.logo;
  img.alt = `${caseDef.name} logo`;
  renderTokenLore($('tokenLore'), findToken({ id: caseDef.id }) || caseDef);

  load().catch((e) => {
    console.error(e);
    setStatus(`Could not load: ${e.message}`, 'err');
  });

  startAutoRefresh([{ every: 10 * 1000, run: () => refreshMarkets({ force: true }) }]);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
