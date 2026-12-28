/* ============================================================
   cases-article.js — halaman artikel per token.
   Token ditentukan oleh <body data-case="slug">.
   Susunan: logo + judul, ringkasan terhitung (launch, ATH,
   durasi), artikel, fakta, chart DEX exact-pair, katalis.
   ============================================================ */

import { CASE_BY_SLUG } from './cases-config.js';
import { chainBadge, chainBadges } from './chain-brands.js';
import { fetchCaseMarkets } from './cases-data.js';
import { fmtDate, fmtDuration, DAY } from './cases-chart.js';
import { fetchDexLaunch, renderDexScreenerChart } from './dexscreener.js';
import { brandedSourceLink } from './source-brands.js';
import { fmtUsd, fmtPrice, fmtPct, fmtNum, el } from './utils.js';
import { startAutoRefresh } from './autorefresh.js';
import { findToken } from './token-registry.js';
import { renderTokenLore } from './token-lore.js';

const $ = (id) => document.getElementById(id);

const slug = document.body.dataset.case;
const caseDef = CASE_BY_SLUG[slug];

const state = { m: null, dexLaunch: null, study: null };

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

/* Days-to-ATH as its own fact (round #64): the count is the headline,
   the months/years approximation rides as the sub-line — the same
   split fmtDuration uses, minus its combined string. */
function daysToAthRow(days) {
  if (!Number.isFinite(days)) return factRow('Days to ATH', 'Unavailable');
  if (days < 1) return factRow('Days to ATH', '< 1 day', 'launch day');
  const note = days < 60
    ? 'after launch'
    : days < 365
      ? `${(days / 30.44).toFixed(1)} months after launch`
      : `${(days / 365.25).toFixed(1)} years after launch`;
  return factRow('Days to ATH', `${fmtNum(Math.round(days))} days`, note);
}

function renderFacts() {
  const m = state.m;
  const dexPair = state.dexLaunch?.pair;
  const days = launchToAthDays(m);
  const athPrice = Number.isFinite(m?.ath) ? m.ath : null;
  const athTimestamp = m?.athDate ? Date.parse(m.athDate) : null;
  const peak = Number.isFinite(state.study?.peakMarketCapUsd) ? state.study.peakMarketCapUsd : null;

  $('caseFacts').replaceChildren(
    factRow('Launch date', fmtDate(Date.parse(caseDef.launch)), '', true),
    factRow('ATH', Number.isFinite(athPrice) ? fmtPrice(athPrice) : 'Unavailable',
      Number.isFinite(athTimestamp) ? fmtDate(athTimestamp) : ''),
    factRow('Peak market cap', Number.isFinite(peak) ? fmtUsd(peak) : 'Unavailable',
      state.study?.peakDate ? fmtCatalystDate(state.study.peakDate) : ''),
    daysToAthRow(days),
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
  /* Round #67: the peak market cap (same baked study snapshot as the
     Key-facts card) pairs with Market cap now as the strip's closing
     pair — both share the emphasis treatment and the doc-meta-cap
     flex so the last row reads as two even cards. The card renders
     only once the study row has landed with a peak; a dossier with
     no study peak omits it. */
  const peak = Number.isFinite(state.study?.peakMarketCapUsd) ? state.study.peakMarketCapUsd : null;
  $('docMeta').replaceChildren(...[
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
    peak != null
      ? el('div', { class: 'is-emphasis doc-meta-cap' },
        el('span', {}, 'Peak market cap'),
        el('strong', { class: 'num' }, fmtUsd(peak)),
      )
      : null,
    el('div', { class: 'is-emphasis doc-meta-cap' },
      el('span', {}, 'Market cap now'),
      el('strong', { class: 'num' }, Number.isFinite(m?.mcap) ? fmtUsd(m.mcap) : 'Unavailable'),
    ),
  ].filter(Boolean));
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

/* Mention icons (round #66): a catalyst whose text names a country, an
   exchange, a stock or a brand carries that entity's mark at the head of
   its text — the mapping is researched per entry and baked into
   cases-config.js as cat.icon. The mark is decorative (the entity is
   named in the text itself); its name rides on the title, and a failed
   load removes the img — the moment-flag pattern — so an entry never
   shows a broken-image box. */
function catalystIcon(icon) {
  const isFlag = icon.kind === 'country';
  return el('img', {
    class: isFlag ? 'doc-trigger-icon is-flag' : 'doc-trigger-icon',
    src: icon.src,
    alt: '',
    'aria-hidden': 'true',
    title: icon.entity,
    width: '18',
    height: isFlag ? '13' : '18',
    loading: 'lazy',
    decoding: 'async',
    onerror: (event) => event.currentTarget.remove(),
  });
}

function renderCatalysts() {
  $('caseCatalysts').replaceChildren(...caseDef.catalysts.map((cat) => {
    const text = el('p', {}, cat.t);
    if (cat.icon) text.prepend(catalystIcon(cat.icon));
    return el('li', { class: 'doc-trigger' },
      el('time', { datetime: cat.d }, fmtCatalystDate(cat.d)),
      text);
  }));
  $('caseThesis').textContent = caseDef.thesis;
}


function ensureIdentityStyles() {
  if (document.getElementById('case-identity-styles')) return;
  const style = document.createElement('style');
  style.id = 'case-identity-styles';
  style.textContent = `
.identity-item .identity-label{display:flex;align-items:center;gap:6px}
.identity-label-icon{display:inline-grid;place-items:center;color:var(--accent)}
.identity-label .chain-badge{display:inline-flex;align-items:center;gap:5px;text-transform:none;letter-spacing:0;font-size:11px;color:var(--muted);margin:0}
.identity-label .chain-badge-logo{width:16px;height:16px;object-fit:contain}
.identity-contract-row{display:flex;align-items:flex-start;gap:8px;min-width:0}
.identity-contract-address{flex:1 1 auto;min-width:0;overflow-wrap:anywhere}
.identity-copy-button{flex:0 0 34px;display:grid;place-items:center;width:34px;height:34px;padding:0;border:1px solid var(--border);border-radius:8px;background:transparent;cursor:pointer}
.identity-copy-button:hover,.identity-copy-button:focus-visible{border-color:var(--accent)}
.identity-copy-button.is-copied{border-color:var(--good)}
.identity-copy-button .copy-check{color:var(--good);font-size:18px;line-height:1}
`;
  document.head.append(style);
}

function creatorIcon() {
  const node = el('span', { class: 'identity-label-icon', 'aria-hidden': 'true' });
  node.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/></svg>';
  return node;
}

function contractCopyButton(address) {
  const icon = () => el('img', { src: '/assets/img/sources/copy.svg', alt: '', width: '18', height: '18', 'aria-hidden': 'true' });
  const button = el('button', {
    class: 'identity-copy-button', type: 'button',
    title: 'Copy contract address', 'aria-label': 'Copy contract address',
  }, icon());
  button.addEventListener('click', async () => {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(address);
      else {
        const ta = document.createElement('textarea');
        ta.value = address; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove();
      }
      button.classList.add('is-copied');
      button.title = 'Copied';
      button.setAttribute('aria-label', 'Contract address copied');
      button.replaceChildren(el('span', { class: 'copy-check', 'aria-hidden': 'true' }, '✓'));
      window.setTimeout(() => {
        button.classList.remove('is-copied');
        button.title = 'Copy contract address';
        button.setAttribute('aria-label', 'Copy contract address');
        button.replaceChildren(icon());
      }, 1400);
    } catch (error) { console.warn('Copy contract:', error.message); }
  });
  return button;
}

function renderIdentityAndSources() {
  ensureIdentityStyles();
  const identity = $('caseIdentity');
  identity.replaceChildren(
    el('div', { class: 'identity-item' },
      el('span', { class: 'identity-label' }, creatorIcon(), 'Creator / issuer'),
      el('strong', {}, caseDef.creator),
    ),
    ...caseDef.contracts.map((contract) => el('div', { class: 'identity-item' },
      el('span', { class: 'identity-label' }, chainBadge(contract.network, { size: 16 }), 'contract'),
      contract.address
        ? el('div', { class: 'identity-contract-row' },
            el('a', { class: 'identity-contract-address', href: contract.explorer, target: '_blank', rel: 'noreferrer' }, contract.address),
            contractCopyButton(contract.address),
          )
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

/* Peak market cap comes from the same baked study snapshot the
   /cases/ board and club grid read — joined by the dossier id. */
async function fetchStudyRow() {
  const response = await fetch('/assets/data/memecoin-study.json', {
    headers: { accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`Backend HTTP ${response.status}`);
  const data = await response.json();
  return (data.cases || []).find((row) => row.id === caseDef.id) || null;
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
  const studyP = fetchStudyRow()
    .then((row) => {
      state.study = row;
      renderFacts();
      renderMeta();
    })
    .catch((error) => console.warn('study snapshot:', error.message));
  const marketsP = refreshMarkets().catch((error) => console.warn('market snapshot:', error.message));
  const dexP = fetchDexLaunch(findToken({ id: caseDef.id }) || { id: caseDef.id })
    .then((value) => {
      state.dexLaunch = value;
      renderFacts();
      renderDexSection();
    })
    .catch((error) => console.warn('DEX launch:', error.message));
  await Promise.allSettled([marketsP, dexP, studyP]);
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
