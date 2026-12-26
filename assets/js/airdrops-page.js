/* Airdrop research index.

   Two complementary rankings live on this page:
   1) the broad all-time board values distributed allocations at token ATH;
   2) the deep-case board defaults to what recipients received on distribution
      day. The labels stay explicit so the two numbers are never confused.
*/

import { el } from './utils.js';
import { t } from './i18n.js';
import { chainChip } from './chain-icons.js';
import { tableScroll } from './ranking-board.js';
import {
  loadAirdrops, RANKINGS, rankingLabel, recipientCount, recipientCountLabel, recipientStage,
  fmtBigUsd, fmtWallets, fmtTokens, fmtAirdropDate,
} from './airdrop-config.js';
import {
  ALL_TIME_AIRDROP_TOP_30,
  airdropLogoUrl,
  airdropInitials,
} from './airdrop-leaderboard.js';
import { renderAirdropChart } from './airdrop-chart.js';

const $ = (id) => document.getElementById(id);
const state = { data: null, ranking: 'distribution', top30Year: 'all', previewSlug: null };

/* Pages no longer render a status bar (the readiness line lives in the
   backend now); the machinery stays, it just no-ops without one. */
function setStatus(text, kind = 'busy') {
  const textEl = $('statusText');
  const dotEl = $('statusDot');
  if (!textEl || !dotEl) return;
  textEl.textContent = text;
  dotEl.className = `dot ${kind}`;
}

function top30Match(item = {}) {
  const project = String(item.project || '').trim().toLocaleLowerCase().replace(/[^a-z0-9]+/g, ' ');
  if (!project) return null;
  return ALL_TIME_AIRDROP_TOP_30.find((row) =>
    row.project.trim().toLocaleLowerCase().replace(/[^a-z0-9]+/g, ' ') === project,
  ) || null;
}

function officialDomain(item = {}) {
  const match = top30Match(item);
  if (match?.site) return match.site;
  const official = (item.sources || []).find((source) => source?.kind === 'official' && source?.url);
  if (!official?.url) return '';
  try { return new URL(official.url).hostname.replace(/^www\./, ''); } catch { return ''; }
}

function logoRecord(item = {}) {
  const match = top30Match(item);
  return match || {
    symbol: item.symbol || item.tokenSymbol,
    project: item.project,
    site: officialDomain(item),
  };
}

function projectLogo(item, { small = false } = {}) {
  const record = logoRecord(item);
  const src = airdropLogoUrl(record);
  const fallback = el('span', { class: 'airdrop-logo-fallback', 'aria-hidden': 'true' }, airdropInitials(record));
  const wrap = el('span', { class: `airdrop-logo${small ? ' is-sm' : ''}`, 'aria-hidden': 'true' }, fallback);
  if (!src) {
    wrap.classList.add('is-fallback');
    return wrap;
  }
  const img = el('img', {
    src,
    alt: '',
    width: small ? '32' : '42',
    height: small ? '32' : '42',
    loading: 'lazy',
    decoding: 'async',
    onerror: () => wrap.classList.add('is-fallback'),
  });
  wrap.prepend(img);
  return wrap;
}

function projectNameNode(item, { deepCase = false } = {}) {
  const href = item.slug ? `/airdrops/${item.slug}/` : null;
  /* Round #45: boards show the case's short name when the full project
     name runs long (data-side shortName); detail pages keep the full
     name. Board rows carry no shortName of their own, so resolve it
     through the matched case. */
  const fullCase = item.slug ? state.data?.cases?.find((entry) => entry.slug === item.slug) : null;
  const name = fullCase?.shortName ?? item.shortName ?? item.project;
  if (href) return el('a', { href, class: deepCase ? 'table-link' : '' }, name);
  return el('strong', {}, name);
}

function top30Rows() {
  if (state.top30Year === 'all') return ALL_TIME_AIRDROP_TOP_30;
  return ALL_TIME_AIRDROP_TOP_30.filter((item) => String(item.year) === state.top30Year);
}


/* Tab icons: one relevant line icon per ranking / year tab. */
const TAB_ICONS = {
  distribution: '<path d="M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z"/>',
  peak: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
  recipients: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5M16 5.2a3.5 3.5 0 0 1 0 5.9M17.8 15.3c2 .7 3.3 2.2 3.7 4.7"/>',
  year: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  all: '<path d="M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5"/>',
};
function tabIcon(id) {
  const span = el('span', { class: 'airdrop-tab-ico', 'aria-hidden': 'true' });
  span.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${TAB_ICONS[id] || TAB_ICONS.year}</svg>`;
  return span;
}

function renderTop30Controls() {
  const years = [...new Set(ALL_TIME_AIRDROP_TOP_30.map((item) => item.year))].sort((a, b) => b - a);
  const controls = [
    { id: 'all', label: t('label.allYears') },
    ...years.map((year) => ({ id: String(year), label: String(year) })),
  ];
  $('top30Controls').replaceChildren(...controls.map((entry) => el('button', {
    class: `airdrop-filter-btn${state.top30Year === entry.id ? ' is-on' : ''}`,
    type: 'button',
    'aria-pressed': String(state.top30Year === entry.id),
    onclick: () => {
      state.top30Year = entry.id;
      renderTop30Controls();
      renderTop30();
    },
  }, tabIcon(entry.id), el('span', {}, entry.label))));
}

/* The small case-open button that replaced the board's Source links:
   the external sources themselves now live in each case's Sources
   footer (the board rows' links were added to the case source lists),
   so the board only needs one action — open the case. */
function caseOpenButton(item) {
  if (!item.slug) return null;
  return el('a', {
    class: 'airdrop-open-btn',
    href: `/airdrops/${item.slug}/`,
    'aria-label': t('airdrop.openCaseAria').replace('{project}', item.project),
  }, t('airdrop.case'), el('span', { class: 'airdrop-open-arrow', 'aria-hidden': 'true' }, '→'));
}

function renderTop30() {
  const rows = top30Rows();
  const table = el('table', { class: 'data-table airdrop-top30-table' });
  table.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, '#'),
    el('th', { scope: 'col' }, t('common.project')),
    el('th', { scope: 'col' }, t('label.year')),
    el('th', { class: 'r', scope: 'col' }, t('airdrop.peakAllocationShort')),
    el('th', { class: 'r', scope: 'col' }, ''),
  )));
  const body = el('tbody');

  rows.forEach((item) => {
    const projectCopy = el('span', { class: 'airdrop-project-copy' },
      projectNameNode(item),
      el('small', {}, `$${item.symbol}${item.round ? ` · ${t('airdrop.roundLabel').replace('{n}', String(item.round))}` : ''}`),
    );

    body.append(el('tr', {},
      el('td', { class: 'rank-cell num' }, String(item.rank)),
      el('td', {}, el('span', { class: 'airdrop-project-cell' }, projectLogo(item, { small: true }), projectCopy)),
      el('td', { class: 'num muted' }, String(item.year)),
      el('td', { class: 'r num' },
        el('span', { class: 'airdrop-value-main' }, fmtBigUsd(item.valueUsd)),
        item.formula ? el('small', { class: 'airdrop-formula' }, item.formula) : null,
      ),
      el('td', { class: 'r' }, caseOpenButton(item)),
    ));
  });
  table.append(body);

  const cards = el('div', { class: 'airdrop-top30-cards' }, ...rows.map((item) =>
    el('article', { class: 'airdrop-top30-card' },
      el('span', { class: 'rank-chip num' }, String(item.rank)),
      el('div', { class: 'airdrop-card-project' },
        projectLogo(item),
        el('span', { class: 'airdrop-project-copy' },
          projectNameNode(item),
          el('small', {}, `$${item.symbol}${item.round ? ` · ${t('airdrop.roundLabel').replace('{n}', String(item.round))}` : ''}`),
        ),
        /* Round #24: the year rides the header row, pinned to the
           card's top-right — it used to sit at the bottom-left under
           the basis line. */
        el('span', { class: 'airdrop-card-year num' }, String(item.year)),
      ),
      el('div', { class: 'airdrop-card-value' },
        el('span', { class: 'airdrop-value-main num' }, fmtBigUsd(item.valueUsd)),
        item.formula ? el('small', { class: 'airdrop-formula' }, item.formula) : null,
        /* Round #26: the Case button rides the value block instead of
           a footer row of its own — on desktop it stacks under the
           value, on mobile it sits level with it (margin-left: auto),
           so the card hugs its content with no void above the button. */
        caseOpenButton(item),
      ),
    )));

  $('top30Board').replaceChildren(el('div', { class: 'table-scroll' }, table), cards);
}

/* The number a row is ranked on, plus the label that says what it measures.
   Peak value carries its own wording so it can never read as value
   distributed. */
function rankingValue(item, rankingId) {
  if (rankingId === 'peak') {
    return {
      value: fmtBigUsd(item.peakValueOfDistributedTokensUsd),
      label: t('label.peakAllocation'),
    };
  }
  if (rankingId === 'recipients') {
    return {
      value: fmtWallets(recipientCount(item)),
      label: recipientCountLabel(item),
    };
  }
  if (rankingId === 'year') {
    return { value: fmtAirdropDate(item.airdropDate), label: t('airdrop.date') };
  }
  return {
    value: fmtBigUsd(item.valueAtDistributionUsd, item.valueAtDistributionQualifier),
    label: t('airdrop.distributionValue'),
  };
}

/* Column header for the metric the board is ranked on. It cannot come
   from rankingValue(): for the recipients ranking that helper's label
   is the per-case wallet basis, which lives in the Wallets column. */
const METRIC_HEADER_KEYS = {
  distribution: 'airdrop.distributionValue',
  peak: 'airdrop.peakAllocationShort',
  recipients: 'label.recipientWallets',
  year: 'airdrop.date',
};

function claimWindowLabel(item) {
  const start = item.claimStart ? fmtAirdropDate(item.claimStart) : null;
  const end = item.claimEnd ? fmtAirdropDate(item.claimEnd) : null;
  if (start && end) return `${start} – ${end}`;
  if (start) return t('airdrop.claimFrom').replace('{date}', start);
  if (end) return t('airdrop.claimUntil').replace('{date}', end);
  return null;
}

/* The expand-preview facts: both valuations, the distributed supply,
   wallets and the claim window. A field the research could not source
   is omitted from the preview, never filled in. */
function previewFacts(item) {
  const facts = [];
  if (Number.isFinite(item.valueAtDistributionUsd)) {
    facts.push({
      label: t('airdrop.distributionValue'),
      value: fmtBigUsd(item.valueAtDistributionUsd, item.valueAtDistributionQualifier),
    });
  }
  if (Number.isFinite(item.peakValueOfDistributedTokensUsd)) {
    facts.push({ label: t('airdrop.peakValue'), value: fmtBigUsd(item.peakValueOfDistributedTokensUsd) });
  }
  const distributed = item.tokensActuallyDistributed ?? item.tokensAllocated;
  if (Number.isFinite(distributed)) {
    facts.push({ label: t('airdrop.tokensDistributed'), value: fmtTokens(distributed) });
  }
  if (Number.isFinite(item.percentSupplyDistributed)) {
    facts.push({ label: t('airdrop.shareOfSupply'), value: `${item.percentSupplyDistributed}%` });
  }
  const wallets = recipientCount(item);
  if (Number.isFinite(wallets)) {
    facts.push({ label: t('airdrop.wallets'), value: fmtWallets(wallets), note: recipientCountLabel(item) });
  }
  const claimWindow = claimWindowLabel(item);
  if (claimWindow) facts.push({ label: t('airdrop.claimWindow'), value: claimWindow });
  return facts;
}

function previewRow(item) {
  /* The narrow layout hides the Wallets and Date columns, so the
     preview cell spans only the columns still on screen there. */
  const colspan = window.matchMedia('(max-width: 40rem)').matches ? '4' : '6';
  const head = el('div', { class: 'airdrop-preview-head' },
    projectLogo(item),
    el('span', { class: 'airdrop-project-copy' },
      el('strong', {}, item.shortName ?? item.project),
      el('small', {}, `$${item.tokenSymbol}`),
    ),
    caseOpenButton(item),
  );
  const grid = el('dl', { class: 'airdrop-preview-grid' },
    ...previewFacts(item).map((fact) => el('div', { class: 'airdrop-preview-fact' },
      el('dt', {}, fact.label),
      el('dd', { class: 'num' }, fact.value, fact.note ? el('small', {}, fact.note) : null),
    )),
  );
  return el('tr', { class: 'airdrop-preview-row' },
    el('td', { colspan }, el('div', { class: 'airdrop-preview' }, head, grid)));
}

/* One simple table at every width: rank, token, the active metric,
   wallets and date. On a phone the wallets and date columns fold away
   (both live in the row's expand-preview) instead of scrolling
   sideways. Clicking a row opens the preview under it; only one
   preview is ever open, and re-sorting closes it. */
const RANKING_TITLE_KEYS = {
  distribution: 'airdrop.titleDistribution',
  peak: 'airdrop.titlePeak',
  recipients: 'airdrop.titleRecipients',
  year: 'airdrop.titleYear',
};

function renderRanking() {
  const definition = RANKINGS.find((entry) => entry.id === state.ranking) || RANKINGS[0];
  const rows = definition.rank(state.data.cases);
  state.previewSlug = null;
  $('rankingTitle').textContent = t(RANKING_TITLE_KEYS[state.ranking], rankingLabel(definition));

  const excluded = state.data.cases.filter((item) => !item.rankingComparable);
  $('rankingExcluded').textContent = excluded.length
    ? t('airdrop.excludedNote').replace('{tokens}', excluded.map((item) => item.tokenSymbol).join(', '))
    : '';

  const table = el('table', { class: 'data-table airdrop-table airdrop-rank-table' });
  table.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, '#'),
    el('th', { scope: 'col' }, t('common.token')),
    el('th', { class: 'r', scope: 'col' }, t(METRIC_HEADER_KEYS[state.ranking], rankingLabel(definition))),
    el('th', { class: 'r col-wallets', scope: 'col' }, t('airdrop.wallets')),
    el('th', { class: 'col-date', scope: 'col' }, t('common.date')),
    el('th', { class: 'r', scope: 'col' }, el('span', { class: 'sr-only' }, t('common.preview'))),
  )));
  const body = el('tbody');

  const closePreview = () => {
    body.querySelector('.airdrop-preview-row')?.remove();
    body.querySelectorAll('.airdrop-preview-toggle').forEach((button) =>
      button.setAttribute('aria-expanded', 'false'));
    state.previewSlug = null;
  };

  rows.forEach((item, index) => {
    const metric = rankingValue(item, state.ranking);
    const toggle = el('button', {
      type: 'button',
      class: 'airdrop-preview-toggle',
      'aria-expanded': 'false',
      'aria-label': t('airdrop.previewAria').replace('{project}', item.project),
    }, '▾');
    const row = el('tr', { class: 'clickable' },
      el('td', { class: 'rank-cell num' }, String(index + 1)),
      /* Ticker only in the row: the full project name lives in the
         expand-preview header and on the case page. A name like
         "ApeCoin DAO / Yuga Labs" was the widest min-content in the
         table and collided with the metric column on phones. */
      el('td', {}, el('span', { class: 'airdrop-project-cell' },
        projectLogo(item, { small: true }),
        el('a', { class: 'table-link airdrop-ticker-link', href: `/airdrops/${item.slug}/` }, `$${item.tokenSymbol}`),
      )),
      el('td', { class: 'r num airdrop-metric-cell' }, metric.value),
      el('td', { class: 'r col-wallets' },
        el('span', { class: 'num' }, fmtWallets(recipientCount(item))),
        el('small', { class: 'airdrop-wallet-basis' }, recipientCountLabel(item)),
      ),
      el('td', { class: 'num col-date' }, fmtAirdropDate(item.airdropDate)),
      el('td', { class: 'r' }, toggle),
    );
    const onToggle = () => {
      const wasOpen = state.previewSlug === item.slug;
      closePreview();
      if (wasOpen) return;
      state.previewSlug = item.slug;
      toggle.setAttribute('aria-expanded', 'true');
      row.after(previewRow(item));
    };
    toggle.addEventListener('click', onToggle);
    row.addEventListener('click', (event) => {
      if (event.target.closest('a, button')) return;
      onToggle();
    });
    body.append(row);
  });
  table.append(body);

  $('airdropTable').replaceChildren(tableScroll(table,
    t('airdrop.tableAria').replace('{metric}', rankingLabel(definition))));
}

function renderControls() {
  $('rankingControls').replaceChildren(...RANKINGS.map((entry) => {
    const button = el('button', {
      class: `seg-btn${entry.id === state.ranking ? ' is-on' : ''}`,
      type: 'button',
      'aria-pressed': String(entry.id === state.ranking),
      onclick: () => {
        state.ranking = entry.id;
        renderControls();
        renderRanking();
      },
    }, tabIcon(entry.id), el('span', {}, rankingLabel(entry)));
    return button;
  }));
}

function renderGrid() {
  $('airdropGrid').replaceChildren(...state.data.cases.map((item) => el('article', {
    class: `airdrop-card research-card${item.featured ? ' is-featured' : ''}`,
  },
    el('div', { class: 'airdrop-card-head has-logo' },
      projectLogo(item),
      el('span', { class: 'airdrop-project-copy' },
        el('a', { class: 'airdrop-card-title', href: `/airdrops/${item.slug}/` }, item.shortName ?? item.project),
        /* Round #48: line 2 is a meta row — the ticker carries its $
           and the chain rides immediately to its right on the same
           line, icon and name at the ticker's own size. The round-#45
           right-end chip overlapped the name and the corner button
           on real phones, so the header row itself is name-only now. */
        el('span', { class: 'airdrop-card-meta' },
          el('small', { class: 'airdrop-card-sym num' }, `$${item.tokenSymbol}`),
          chainChip(item.chain, { size: 12 }),
        ),
      ),
    ),
    el('p', { class: 'research-summary' }, item.productBeforeToken),
    el('dl', { class: 'airdrop-card-stats' },
      el('div', {},
        el('dt', {}, t('airdrop.distributionValue')),
        el('dd', { class: 'num' }, fmtBigUsd(item.valueAtDistributionUsd, item.valueAtDistributionQualifier)),
      ),
      el('div', {},
        el('dt', {}, recipientStage(item) === 'none' ? t('airdrop.wallets') : recipientCountLabel(item)),
        el('dd', { class: 'num' }, fmtWallets(recipientCount(item))),
      ),
    ),
    el('a', { class: 'case-card-cta', href: `/airdrops/${item.slug}/` }, t('airdrop.readCase')),
  )));
}

function renderMethod() {
  const method = state.data.methodology;
  $('methodList').replaceChildren(
    el('li', {}, method.rankingRule),
    el('li', {}, method.secondaryRule),
    el('li', {}, t('airdrop.methodWallets')),
    el('li', {}, t('airdrop.methodSources')),
  );
  $('methodWhy').textContent = method.whyNotTheUsualList;
}

async function init() {
  try {
    renderTop30Controls();
    renderTop30();
    renderAirdropChart($('airdropYearChart'));
    state.data = await loadAirdrops();
    renderControls();
    renderRanking();
    renderGrid();
    renderMethod();
    setStatus(t('label.airdropResearchReady'), 'ok');
  } catch (error) {
    console.error(error);
    setStatus(`${t('airdrop.researchUnavailable')}: ${error.message}`, 'err');
    $('airdropTable').replaceChildren(el('p', { class: 'error' }, error.message));
  }
}

$('airdropOpenToggle')?.addEventListener('click', (e) => {
  const body = $('airdropOpenBody');
  const open = body.hidden;
  body.hidden = !open;
  e.currentTarget.setAttribute('aria-expanded', String(open));
  e.currentTarget.classList.toggle('is-closed', !open);
});

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

window.addEventListener('localechange', () => {
  renderTop30Controls();
  renderTop30();
  if (!state.data) return;
  renderControls();
  renderRanking();
  renderGrid();
  renderMethod();
});
