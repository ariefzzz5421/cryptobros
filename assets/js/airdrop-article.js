/* Airdrop case article.

   The distribution flow is drawn from the case data in HTML and CSS — a
   population narrows into claimants and then into observed recipients, and a
   stage the research could not source says so instead of borrowing the number
   from the stage below it. That substitution is the specific error this page
   exists to prevent: an on-chain recipient count is not an eligibility count.
*/

import { el } from './utils.js';
import { t, localeTag, getLocale } from './i18n.js';
import { mountPriceChart } from './airdrop-price-chart.js';
import { sourceBrand, sourceLogo } from './source-brands.js';
import {
  loadAirdrops, findCase, walletFunnel, recipientCount, recipientCountLabel,
  fmtBigUsd, fmtWallets, fmtTokens, fmtAirdropDate,
} from './airdrop-config.js';
import { airdropLogoUrl, airdropInitials, ALL_TIME_AIRDROP_TOP_30 } from './airdrop-leaderboard.js';
import { chainIcon, chainChip } from './chain-icons.js';
import { vcLogoUrl } from './vc-logos.js';

const $ = (id) => document.getElementById(id);

const KIND_LABEL_KEYS = {
  official: 'case.kindOfficial',
  research: 'case.kindResearch',
  press: 'case.kindPress',
  derived: 'case.kindDerived',
  funding: 'case.kindFunding',
};

function kindLabel(kind) {
  if (kind === 'on-chain') return t('case.onChainEstimate');
  return KIND_LABEL_KEYS[kind] ? t(KIND_LABEL_KEYS[kind]) : kind;
}

function sourceTag(source) {
  if (!source) return null;
  return el('a', {
    class: `source-kind is-${source.kind}`,
    href: source.url,
    target: '_blank',
    rel: 'noreferrer',
    title: source.label,
  }, kindLabel(source.kind));
}

function statCard({ label, value, sub, source, tone }) {
  return el('article', { class: `evidence-card${tone ? ` is-${tone}` : ''}` },
    el('h3', {}, label),
    el('p', { class: 'evidence-value num' }, value),
    sub ? el('p', { class: 'evidence-sub' }, sub) : null,
    source ? el('p', { class: 'evidence-source' }, sourceTag(source)) : null,
  );
}

/* The lore: a short sourced narrative, mirroring the NFT case pages.
   A case with no lore yet loses the section rather than showing a
   placeholder. */
function renderLore(item) {
  const section = $('loreSection');
  if (!section) return;
  if (!item.lore) {
    section.remove();
    return;
  }
  $('docLore').replaceChildren(
    ...item.lore.split('\n\n').map((paragraph) => el('p', {}, paragraph)),
  );
}

/* Tokenomics & distribution: the structured facts in one panel. A fact
   the research could not source is omitted — the panel never prints an
   estimate in place of a missing number. */
function renderTokenomics(item) {
  const rows = [];
  const row = (label, valueNode, note, source) => rows.push(el('div', {},
    el('dt', {}, label),
    el('dd', { class: 'num' }, valueNode),
    note ? el('p', { class: 'tokenomics-note' }, note) : null,
    source ? el('p', { class: 'evidence-source' }, sourceTag(source)) : null,
  ));
  const withUnit = (text) => [text, el('span', { class: 'unit' }, ` ${item.tokenSymbol}`)];

  if (Number.isFinite(item.totalSupply)) {
    row(t('case.totalSupply'), withUnit(fmtTokens(item.totalSupply)));
  }
  if (Number.isFinite(item.maxSupply)) {
    row(t('case.maxSupply'), withUnit(fmtTokens(item.maxSupply)), item.maxSupplyNote || null);
  } else if (item.maxSupplyNote) {
    rows.push(el('div', {},
      el('dt', {}, t('case.maxSupply')),
      el('dd', {}, t('case.noFixedCap')),
      el('p', { class: 'tokenomics-note' }, item.maxSupplyNote),
    ));
  }
  const allocation = item.tokensAllocated ?? item.tokensActuallyDistributed;
  if (Number.isFinite(allocation)) {
    row(
      item.tokensAllocated != null ? t('case.allocatedToAirdrop') : t('airdrop.tokensDistributed'),
      withUnit(fmtTokens(allocation)),
    );
  }
  if (Number.isFinite(item.percentSupplyDistributed)) {
    row(t('airdrop.shareOfSupply'), `${item.percentSupplyDistributed}%`, t('case.ofTotalSupplyDistributed'));
  }
  if (Number.isFinite(item.valueAtDistributionUsd)) {
    row(t('airdrop.distributionValue'),
      fmtBigUsd(item.valueAtDistributionUsd, item.valueAtDistributionQualifier),
      null, item.valueAtDistributionSource || null);
  }
  const recipients = recipientCount(item);
  if (Number.isFinite(recipients)) {
    row(t('case.recipients'), fmtWallets(recipients), recipientCountLabel(item));
  }
  if (item.claimStart) {
    rows.push(el('div', { class: 'is-wide' },
      el('dt', {}, t('airdrop.claimWindow')),
      el('dd', { class: 'num' },
        `${fmtAirdropDate(item.claimStart)} → ${item.claimEnd ? fmtAirdropDate(item.claimEnd) : t('case.noFixedEnd')}`),
    ));
  }
  if (item.airdropVesting?.text) {
    rows.push(el('div', { class: 'is-wide' },
      el('dt', {}, t('case.airdropVesting')),
      el('p', { class: 'tokenomics-note' }, item.airdropVesting.text),
      item.airdropVesting.source
        ? el('p', { class: 'evidence-source' }, sourceTag(item.airdropVesting.source))
        : null,
    ));
  }

  const panel = $('tokenomicsPanel');
  if (!panel) return;
  if (!rows.length) {
    $('tokenomicsSection')?.remove();
    return;
  }
  panel.replaceChildren(...rows);
  renderAllocation(item);
}

/* Allocation donut: the token's published supply breakdown, with this
   case's airdrop as one slice. The buckets come from the case's sourced
   `allocation` data; a case whose full breakdown the research could not
   source falls back to exactly two slices — the verified airdrop share
   and the arithmetic remainder — so the chart never invents a bucket.
   A published breakdown that names only part of the supply gets the
   same remainder slice appended for what it does not name. */
const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}, ...kids) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value == null || value === false) continue;
    if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    node.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return node;
}

const ALLOC_PALETTE = ['--chart-3', '--chart-2', '--chart-4', '--chart-5',
  '--seg-bridge', '--seg-due', '--seg-karta', '--seg-p2p'];

function fmtPct(pct) {
  return `${pct.toLocaleString(localeTag(), { maximumFractionDigits: 3 })}%`;
}

function allocationSlices(item) {
  if (Array.isArray(item.allocation) && item.allocation.length) {
    const slices = item.allocation
      .filter((slice) => Number.isFinite(slice.pct) && slice.pct > 0)
      .map((slice) => ({ label: slice.label, pct: slice.pct, airdrop: Boolean(slice.airdrop) }));
    if (!slices.length) return null;
    const named = slices.reduce((sum, slice) => sum + slice.pct, 0);
    if (named < 99.5) slices.push({ label: t('case.allocationOther'), pct: 100 - named, remainder: true });
    return slices;
  }
  if (!Number.isFinite(item.percentSupplyDistributed)) return null;
  const pct = item.percentSupplyDistributed;
  const slices = [{ label: t('case.allocationAirdrop'), pct, airdrop: true }];
  if (pct < 100) slices.push({ label: t('case.allocationOther'), pct: 100 - pct, remainder: true });
  return slices;
}

function renderAllocation(item) {
  const section = $('tokenomicsSection');
  if (!section) return;
  section.querySelector('.alloc-block')?.remove();
  const slices = allocationSlices(item);
  if (!slices) return;

  const total = slices.reduce((sum, slice) => sum + slice.pct, 0);
  let paletteIndex = 0;
  for (const slice of slices) {
    slice.color = slice.airdrop
      ? 'var(--chart-1)'
      : slice.remainder
        ? 'var(--seg-other)'
        : `var(${ALLOC_PALETTE[paletteIndex++ % ALLOC_PALETTE.length]})`;
  }

  const RADIUS = 52;
  const CIRC = 2 * Math.PI * RADIUS;
  let cursor = 0;
  const arcs = slices.map((slice, index) => {
    const share = slice.pct / total;
    const length = share * CIRC;
    const gap = length > 4 ? 1.4 : 0;
    const arc = svgEl('circle', {
      class: 'alloc-slice',
      cx: 60, cy: 60, r: RADIUS,
      fill: 'none',
      'stroke-width': 17,
      'stroke-dasharray': `${Math.max(length - gap, 0.1)} ${CIRC - Math.max(length - gap, 0.1)}`,
      'stroke-dashoffset': -cursor,
      transform: 'rotate(-90 60 60)',
      tabindex: 0,
      role: 'button',
      'aria-label': `${slice.label} · ${fmtPct(slice.pct)}`,
    });
    arc.style.stroke = slice.color;
    cursor += length;
    arc.addEventListener('pointerenter', () => activate(index));
    arc.addEventListener('click', () => activate(index));
    arc.addEventListener('focus', () => activate(index));
    return arc;
  });

  const centerPct = svgEl('text', { class: 'alloc-center-pct num', x: 60, y: 58, 'text-anchor': 'middle' });
  const centerLabel = svgEl('text', { class: 'alloc-center-label', x: 60, y: 74, 'text-anchor': 'middle' });
  const svg = svgEl('svg', {
    class: 'alloc-donut', viewBox: '0 0 120 120', role: 'img',
    'aria-label': t('case.allocationBreakdown'),
  }, ...arcs, centerPct, centerLabel);

  const readoutLabel = el('p', { class: 'alloc-readout-label' });
  const readoutValue = el('p', { class: 'alloc-readout-value num' });
  const readoutAmount = el('p', { class: 'alloc-readout-amount num' });
  const readout = el('div', { class: 'alloc-readout', 'aria-live': 'polite' },
    readoutLabel, readoutValue, readoutAmount);

  const legendRows = slices.map((slice, index) => {
    const row = el('button', {
      type: 'button', class: 'alloc-legend-row',
      'aria-label': `${slice.label} · ${fmtPct(slice.pct)}`,
    },
      el('span', { class: 'alloc-dot', 'aria-hidden': 'true' }),
      el('span', { class: 'alloc-legend-label' }, slice.label),
      el('span', { class: 'alloc-legend-pct num' }, fmtPct(slice.pct)),
    );
    row.querySelector('.alloc-dot').style.background = slice.color;
    row.addEventListener('pointerenter', () => activate(index));
    row.addEventListener('click', () => activate(index));
    row.addEventListener('focus', () => activate(index));
    return row;
  });

  function activate(index) {
    const slice = slices[index];
    arcs.forEach((arc, i) => {
      arc.style.opacity = i === index ? '1' : '0.32';
      arc.classList.toggle('is-active', i === index);
    });
    legendRows.forEach((row, i) => row.classList.toggle('is-active', i === index));
    centerPct.textContent = fmtPct(slice.pct);
    centerLabel.textContent = item.tokenSymbol;
    readoutLabel.textContent = slice.label;
    readoutValue.textContent = fmtPct(slice.pct);
    readoutAmount.textContent = Number.isFinite(item.totalSupply)
      ? `${fmtTokens((slice.pct / 100) * item.totalSupply)} ${item.tokenSymbol}`
      : '';
  }

  /* data-no-i18n: every string in this block is either rendered from the
     dictionary by renderAll (re-run on localechange) or is data content
     (published bucket names). Without it, the reverse-phrase translator
     would rewrite the fallback slice's "Airdrop" label into the route
     label "Airdrops", whose id value claimed the phrase first. */
  const block = el('div', { class: 'alloc-block', 'data-no-i18n': true },
    el('h3', { class: 'doc-subhead' }, t('case.allocationBreakdown')),
    el('div', { class: 'alloc-layout' },
      svg,
      el('div', { class: 'alloc-side' }, readout, el('div', { class: 'alloc-legend' }, ...legendRows)),
    ),
    item.allocationSource ? el('p', { class: 'evidence-source' }, sourceTag(item.allocationSource)) : null,
  );
  (section.querySelector('.doc-collapse-inner') || section).append(block);
  activate(Math.max(0, slices.findIndex((slice) => slice.airdrop)));
}

/* Funding: the capital the raising entity actually took in, round by
   round, from the funding databases and announcements listed in the
   case's sources. The total is the sum of the DISLOSED round amounts
   only — a round announced without an amount renders "—" and adds
   nothing, and a project whose rounds could not be verified at all
   has no `funding` field and therefore no section. A verified no-VC
   project (`funding.none`) gets the one factual line instead of a
   table. Names and figures are data, never translated; only the
   chrome goes through the dictionary (data-no-i18n, like the
   allocation block, so the phrase translator leaves names alone). */
function fmtFundingUsd(value) {
  if (!Number.isFinite(value)) return t('common.unavailable');
  const trim = (n) => n.toLocaleString(localeTag(), { maximumFractionDigits: 2 });
  if (value >= 1e9) return `$${trim(value / 1e9)}B`;
  if (value >= 1e6) return `$${trim(value / 1e6)}M`;
  return `$${value.toLocaleString(localeTag())}`;
}

function backerMonogram(name) {
  const words = String(name).replace(/[^A-Za-z0-9 ]/g, '').split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return '—';
}

function backerChip(name, isLead) {
  const src = vcLogoUrl(name);
  let tile;
  if (src) {
    /* The firm's official mark sits over its monogram: if the image
       fails, the wrap flips to is-fallback and the monogram shows —
       the same failure mode as the project logos (projectLogo). A
       backer the registry has not verified keeps the monogram alone. */
    tile = el('span', { class: 'backer-logo', 'aria-hidden': 'true' },
      el('span', { class: 'backer-logo-fallback' }, backerMonogram(name)),
    );
    tile.prepend(el('img', {
      src,
      alt: '',
      width: '20',
      height: '20',
      loading: 'lazy',
      decoding: 'async',
      onerror: () => tile.classList.add('is-fallback'),
    }));
  } else {
    tile = el('span', { class: 'backer-mono', 'aria-hidden': 'true' }, backerMonogram(name));
  }
  return el('span', { class: `backer-chip${isLead ? ' is-lead' : ''}` },
    tile,
    el('span', { class: 'backer-name' }, name),
    isLead ? el('span', { class: 'lead-tag' }, t('case.fundingLead')) : null,
  );
}

/* Funding series colour grading key: maps a round name to the
   data-series slug the global CSS grades by colour. */
function fundingSeriesKey(name) {
  const n = String(name || '').toLowerCase();
  if (n.includes('pre-seed') || n.includes('preseed')) return 'pre-seed';
  if (n.includes('seed')) return 'seed';
  if (n.includes('strategic')) return 'strategic';
  if (n.includes('series a')) return 'series-a';
  if (n.includes('series b')) return 'series-b';
  if (n.includes('series c')) return 'series-c';
  if (n.includes('series d')) return 'series-d';
  if (n.includes('community') || n.includes('public sale') || n.includes('token sale')) return 'community';
  if (n.includes('grant')) return 'grant';
  return 'undisclosed';
}

function renderFunding(item) {
  document.getElementById('fundingSection')?.remove();
  const funding = item.funding;
  if (!funding) return;

  const children = [el('h2', {}, t('case.fundingTitle'))];
  if (funding.entity) {
    children.push(el('p', { class: 'funding-entity' },
      t('case.fundingRaisedBy').replace('{entity}', funding.entity)));
  }

  if (funding.none) {
    children.push(el('p', { class: 'doc-lead funding-none' }, t('case.fundingNone')));
  } else {
    const rounds = funding.rounds || [];
    const latest = rounds[rounds.length - 1];
    children.push(el('div', { class: 'evidence-grid funding-stats' },
      statCard({
        label: t('case.fundingTotal'),
        value: fmtFundingUsd(funding.totalRaisedUsd),
        sub: funding.totalRaisedUsd != null ? t('case.fundingDisclosed') : null,
        tone: 'accent',
      }),
      statCard({ label: t('case.fundingRounds'), value: String(rounds.length) }),
      latest ? statCard({
        label: t('case.fundingLatest'),
        value: latest.name,
        sub: latest.date ? fmtAirdropDate(latest.date) : null,
      }) : null,
    ));

    const bodyRows = rounds.map((round) => {
      const leads = new Set(round.lead || []);
      const ordered = [...(round.backers || [])].sort(
        (a, b) => Number(leads.has(b)) - Number(leads.has(a)));
      return el('tr', { 'data-series': fundingSeriesKey(round.name) },
        el('td', { class: 'funding-round-cell' },
          el('span', { class: 'funding-round-name' }, round.name),
          el('span', { class: 'funding-date-sub num' },
            round.date ? fmtAirdropDate(round.date) : '—'),
        ),
        el('td', { class: 'funding-date-cell num' },
          round.date ? fmtAirdropDate(round.date) : '—'),
        el('td', { class: 'funding-amount num' },
          round.amountUsd != null ? fmtFundingUsd(round.amountUsd) : '—'),
        el('td', { class: 'funding-backers' },
          ordered.length
            ? el('span', { class: 'backer-chips' },
              ...ordered.map((name) => backerChip(name, leads.has(name))))
            : '—'),
      );
    });

    children.push(el('div', { class: 'funding-table-wrap' },
      el('table', { class: 'data-table funding-table' },
        el('thead', {}, el('tr', {},
          el('th', {}, t('case.fundingRoundCol')),
          el('th', { class: 'funding-date-cell' }, t('case.fundingDateCol')),
          el('th', { class: 'r' }, t('case.fundingAmountCol')),
          el('th', {}, t('case.fundingBackersCol')),
        )),
        el('tbody', {}, ...bodyRows),
      ),
    ));
  }

  const section = el('section', {
    class: 'panel doc-section funding-section', id: 'fundingSection', 'data-no-i18n': true,
  }, ...children);

  const anchor = $('tokenomicsSection');
  if (anchor) {
    anchor.after(section);
    return;
  }
  const price = $('priceSection');
  if (price) price.before(section);
}


/* Founder & Track Record, same language as the Upcoming Project
   details: avatar initials, role, X when verified, and a timeline
   (education -> previous -> current) whose line connects the icon
   tiles edge to edge. Data: assets/data/airdrop-founders.json,
   researched per case; unverified years render as —, never guessed. */
const FOUNDER_ICONS = {
  person: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>',
  grad: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.5V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.5"/><path d="M22 9v5"/>',
  brief: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  rocket: '<path d="M5 15c-1.5 1.2-2 5-2 5s3.8-.5 5-2"/><path d="M14 4c3-2 7-2 7-2s0 4-2 7l-7 7-5-5z"/><circle cx="15" cy="9" r="2"/>',
  // Official X logo (filled), same mark the Upcoming founder cards use.
  x: '<path fill="currentColor" stroke="none" d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3l-4.9-6.4L6.4 22H3.3l7.3-8.3L2.8 2h6.4l4.4 5.9L18.9 2Zm-1.1 18h1.7L7.1 3.9H5.3L17.8 20Z"/>',
};
const founderSvg = (name) => {
  const span = el('span', { 'aria-hidden': 'true' });
  span.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${FOUNDER_ICONS[name] || ''}</svg>`;
  return span.firstChild;
};
const FOUNDER_COLORS = ['#38bdf8', '#a78bfa', '#f59e0b', '#34d399'];
/* Official firm/campus domains for timeline logos. Only domains we are
   sure of are listed; anything else keeps the generic icon rather than
   borrowing a lookalike mark. */
const FOUNDER_LOGO_DOMAINS = [
  ['Carnegie Mellon', 'cmu.edu'], ['George Mason', 'gmu.edu'],
  ['Harvard', 'harvard.edu'], ['Hebrew University', 'huji.ac.il'],
  ['Hunter College', 'hunter.cuny.edu'], ['Indiana University', 'iu.edu'],
  ["King's College London", 'kcl.ac.uk'], ['MIT', 'mit.edu'],
  ['McGill', 'mcgill.ca'], ['Moscow State', 'msu.ru'],
  ['Northwestern', 'northwestern.edu'], ['Princeton', 'princeton.edu'],
  ['Stanford', 'stanford.edu'], ['Stony Brook', 'stonybrook.edu'],
  ['Technische Universität Berlin', 'tu.berlin'],
  ['University College London', 'ucl.ac.uk'],
  ['University of Delaware', 'udel.edu'],
  ['University of Illinois', 'illinois.edu'],
  ['University of New Hampshire', 'unh.edu'],
  ['University of Oxford', 'ox.ac.uk'],
  ['University of Rochester', 'rochester.edu'],
  ['Wellesley', 'wellesley.edu'],
  /* Google favicons 404s technion.ac.il; use its official icon. */
  ['Technion', 'https://www.technion.ac.il/wp-content/themes/technion2023/dist/images/favicon/android-chrome-192x192.png'],
  ['UC Berkeley', 'berkeley.edu'], ['University of Washington', 'washington.edu'],
  ['Columbia University Medical', 'cuimc.columbia.edu'],
  ['Acala', 'acala.network'], ['Amazon', 'amazon.com'],
  ['BlackRock', 'blackrock.com'], ['Blur', 'blur.io'],
  ['Built Robotics', 'builtrobotics.com'], ['Cerberus', 'cerberus.com'],
  ['Coinbase', 'coinbase.com'], ['ConsenSys', 'consensys.io'],
  ['DoorDash', 'doordash.com'], ['Ethereum Foundation', 'ethereum.org'],
  ['Gel Blaster', 'gelblaster.com'], ['Google DeepMind', 'deepmind.google'],
  ['Google', 'google.com'], ['Hudson River Trading', 'hudsonrivertrading.com'],
  ['Kyber', 'kyber.network'], ['Mercurial', 'mercurial.finance'],
  ['Meta', 'meta.com'], ['Mindtribe', 'mindtribe.com'],
  ['NEAR Protocol', 'near.org'], ['Namebase', 'namebase.io'],
  ['Nasdaq', 'nasdaq.com'], ['Ouster', 'ouster.com'],
  ['Parsec Finance', 'parsec.finance'], ['PaulCamper', 'paulcamper.com'],
  ['Porsche', 'porsche.com'], ['Reserve Protocol', 'reserve.org'],
  ['Siemens', 'siemens.com'], ['Syndicate', 'syndicate.io'],
  ['Tendermint', 'tendermint.com'], ['Tesla', 'tesla.com'],
  ['Uber', 'uber.com'], ['Vine', 'vine.co'], ['Yahoo', 'yahoo.com'],
  ['Zcash', 'z.cash'], ['wBTC', 'wbtc.network'],
];
const founderLogoDomain = (label) => {
  const text = String(label || '');
  return FOUNDER_LOGO_DOMAINS.find(([name]) => text.startsWith(name))?.[1] || null;
};
let founderData = null;

function founderTimeline(founder, item) {
  const rows = [];
  for (const edu of founder.education || []) {
    rows.push({ icon: 'grad', title: edu.label, sub: `${founder.name} — education`, years: edu.years || '—', domain: founderLogoDomain(edu.label) });
  }
  for (const prev of founder.prev || []) {
    rows.push({ icon: 'brief', title: prev.label, sub: prev.detail || founder.name, years: prev.years || '—', domain: founderLogoDomain(prev.label) });
  }
  rows.push({ icon: 'rocket', title: item.project, sub: founder.role || 'Founder', years: t('case.now'), now: true, tokenLogo: airdropLogoUrl(logoRecord(item)) });
  return el('div', { class: 'f-tl' },
    el('p', { class: 'f-tl-h' }, t('case.timeline')),
    el('ol', {}, ...rows.map((row, index) => {
      const color = FOUNDER_COLORS[index % FOUNDER_COLORS.length];
      const ico = el('span', {
        class: 'f-tl-ico',
        style: { color, borderColor: `${color}55`, background: `linear-gradient(145deg, ${color}26, var(--surface))` },
      }, founderSvg(row.icon));
      const logoSrc = row.tokenLogo
        || (row.domain
          ? (row.domain.startsWith('http') ? row.domain
            : `https://www.google.com/s2/favicons?domain=${row.domain}&sz=128`)
          : null);
      if (logoSrc) {
        ico.classList.add('has-logo');
        ico.append(el('img', {
          class: row.tokenLogo ? 'f-tl-token' : 'f-tl-firm',
          src: logoSrc, alt: '', loading: 'lazy', decoding: 'async',
          onerror: (event) => { event.currentTarget.remove(); ico.classList.remove('has-logo'); },
        }));
      }
      return el('li', {}, ico,
        el('span', { class: 'f-tl-main' }, el('b', {}, row.title), el('small', {}, row.sub)),
        el('span', { class: `f-tl-yr${row.now ? ' now' : ''}` }, row.years),
      );
    })),
  );
}

function renderFounders(item) {
  document.getElementById('founderSection')?.remove();
  const record = founderData?.[item.slug] || founderData?.[item.slug?.replace(/-season-2$/, '')];
  if (!record?.founders?.length) return;
  const children = [
    el('div', { class: 'founder-head' },
      el('span', { class: 'founder-head-ico' }, founderSvg('person')),
      el('h2', {}, t('case.founderTitle')),
    ),
  ];
  for (const founder of record.founders) {
    const initials = founder.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
    children.push(el('article', { class: 'founder-card' },
      el('div', { class: 'founder-id' },
        el('span', { class: 'founder-avatar', 'aria-hidden': 'true' }, initials),
        el('span', {}, el('b', {}, founder.name), el('small', {}, founder.role || 'Founder')),
        founder.x ? el('a', {
          class: 'founder-x', href: `https://x.com/${founder.x.replace(/^@/, '')}`,
          target: '_blank', rel: 'noreferrer', 'aria-label': `${founder.name} on X`,
        }, founderSvg('x')) : null,
      ),
      founderTimeline(founder, item),
    ));
  }
  // Founder research source chips removed from the frontend (akk 26 Dec 2026);
  // record.sources stays in the backend data, no empty row is rendered.
  const section = el('section', {
    class: 'panel doc-section founder-section', id: 'founderSection', 'data-no-i18n': true,
  }, ...children);
  const funding = $('fundingSection');
  const price = $('priceSection');
  if (funding) funding.after(section);
  else if (price) price.before(section);
}

function renderTopCards(item) {
  const criteria = item.eligibilityCriteria?.length
    ? t('case.publishedCriteria').replace('{count}', String(item.eligibilityCriteria.length))
    : t('case.notPublished');
  const funnel = walletFunnel(item);
  const claimants = funnel.find((stage) => stage.id === 'claimants');
  const recipients = funnel.find((stage) => stage.id === 'recipients');

  $('evidenceCards').replaceChildren(
    statCard({
      label: t('case.eligibilityCriteria'),
      value: criteria,
      sub: item.eligibilityCriteria?.[0] || t('case.noEligibility'),
    }),
    statCard({
      label: t('case.claimants'),
      value: fmtWallets(claimants.value, claimants.qualifier),
      sub: claimants.value == null ? claimants.fallback : `${claimants.definition}${claimants.asOf ? ` ${t('case.asOf').replace('{date}', fmtAirdropDate(claimants.asOf))}` : ''}`,
      source: claimants.source,
    }),
    statCard({
      label: t('airdrop.tokensDistributed'),
      value: fmtTokens(item.tokensActuallyDistributed ?? item.tokensAllocated),
      sub: item.tokensDistributedNote || null,
      tone: 'accent',
    }),
    statCard({
      label: t('case.recipientAddresses'),
      value: fmtWallets(recipients.value, recipients.qualifier),
      sub: recipients.value == null ? recipients.fallback : recipients.definition,
      source: recipients.source,
    }),
    statCard({
      label: t('case.supplyAllocation'),
      value: Number.isFinite(item.percentSupplyDistributed) ? `${item.percentSupplyDistributed}%` : t('common.unavailable'),
      sub: Number.isFinite(item.totalSupply) ? t('case.ofTotalSupply').replace('{supply}', fmtTokens(item.totalSupply)) : null,
    }),
  );
}

/* Four stages, drawn as a narrowing funnel. A stage with no sourced number
   keeps its place in the flow and states that the number is not disclosed —
   it is never filled in from the stage after it. */
function renderFlow(item) {
  const funnel = walletFunnel(item);
  const stages = [
    {
      label: t('case.qualifyingPopulation'),
      value: item.eligibilityCriteria?.length
        ? item.eligibilityCriteria.slice(0, 2).join(' · ')
        : t('case.eligibilityNotPublished'),
      kind: 'text',
    },
    {
      label: funnel[0].label,
      value: fmtWallets(funnel[0].value, funnel[0].qualifier),
      note: funnel[0].value == null ? funnel[0].fallback : funnel[0].definition,
      source: funnel[0].source,
      unknown: funnel[0].value == null,
    },
    {
      label: funnel[1].label,
      value: fmtWallets(funnel[1].value, funnel[1].qualifier),
      note: funnel[1].value == null ? funnel[1].fallback : funnel[1].definition,
      source: funnel[1].source,
      unknown: funnel[1].value == null,
    },
    {
      label: funnel[2].label,
      value: fmtWallets(funnel[2].value, funnel[2].qualifier),
      note: funnel[2].value == null ? funnel[2].fallback : funnel[2].definition,
      source: funnel[2].source,
      unknown: funnel[2].value == null,
    },
  ];

  $('distributionFlow').replaceChildren(...stages.map((stage, index) => el('li', {
    class: `flow-stage${stage.unknown ? ' is-unknown' : ''}${stage.kind === 'text' ? ' is-copy' : ''}`,
    style: { '--flow-step': String(index) },
  },
    el('p', { class: 'flow-label' }, stage.label),
    el('p', { class: `flow-value${stage.kind === 'text' ? ' is-copy' : ' num'}` }, stage.value),
    stage.note ? el('p', { class: 'flow-note' }, stage.note) : null,
    stage.source ? el('p', { class: 'flow-source' }, sourceTag(stage.source)) : null,
  )));
}

/* True when a case's tokenPriceNote is the bookkeeping variant (no
   distribution price exists because none was verified against a
   primary source) rather than sourced price context. */
function isUnpublishedNote(item) {
  if (item.tokenPriceAtDistribution != null || !item.tokenPriceNote) return false;
  return /not published|no (single |per-token |figure )?[\w-]* ?(price |figure )?is published|neither is published/i.test(item.tokenPriceNote);
}

/* The localized view of a case. English lives in the base fields; the
   case's `content` overlays carry the same fields in id / zh-CN / ja.
   Every renderer below reads the view, so a locale switch re-renders
   the editorial content with the chrome. A field the overlay lacks —
   or whose array shape drifted from the base — falls back to English
   for that field only. Citations, names, tickers and numbers are never
   overlaid. */
function localizeItem(item) {
  const locale = getLocale();
  if (locale === 'en' || !item?.content?.[locale]) return item;
  const overlay = item.content[locale];
  const view = { ...item };
  const str = (key, apply) => { if (typeof overlay[key] === 'string' && overlay[key]) apply(overlay[key]); };
  const arr = (key, base, apply) => {
    if (Array.isArray(overlay[key]) && Array.isArray(base) && overlay[key].length === base.length) apply(overlay[key]);
  };
  str('lore', (v) => { view.lore = v; });
  str('productBeforeToken', (v) => { view.productBeforeToken = v; });
  str('rankingExclusionReason', (v) => { view.rankingExclusionReason = v; });
  str('tokensDistributedNote', (v) => { view.tokensDistributedNote = v; });
  str('maxSupplyNote', (v) => { view.maxSupplyNote = v; });
  str('tokenPriceNote', (v) => { view.tokenPriceNote = v; });
  str('distributionMechanism', (v) => { view.distributionMechanism = v; });
  str('antiSybilNote', (v) => { view.antiSybilNote = v; });
  str('postAirdropOutcome', (v) => { view.postAirdropOutcome = v; });
  str('valueAtDistributionBasisWord', (v) => { view.valueAtDistributionBasis = v; });
  arr('eligibilityCriteria', item.eligibilityCriteria, (v) => { view.eligibilityCriteria = v; });
  arr('antiSybilRules', item.antiSybilRules, (v) => { view.antiSybilRules = v; });
  arr('lessons', item.lessons, (v) => { view.lessons = v; });
  arr('whyItSucceeded', item.whyItSucceeded, (v) => {
    view.whyItSucceeded = item.whyItSucceeded.map((entry, i) => ({
      ...entry,
      factor: v[i]?.factor ?? entry.factor,
      detail: v[i]?.detail ?? entry.detail,
    }));
  });
  arr('weaknesses', item.weaknesses, (v) => {
    view.weaknesses = item.weaknesses.map((entry, i) => ({
      ...entry,
      factor: v[i]?.factor ?? entry.factor,
      detail: v[i]?.detail ?? entry.detail,
    }));
  });
  const stage = (base, definitionKey, noteKey) => {
    if (!base) return base;
    const next = { ...base };
    if (typeof overlay[definitionKey] === 'string' && overlay[definitionKey]) next.definition = overlay[definitionKey];
    if (noteKey && typeof overlay[noteKey] === 'string' && overlay[noteKey]) next.note = overlay[noteKey];
    return next;
  };
  view.eligibleWallets = stage(item.eligibleWallets, 'eligibleDefinition', 'eligibleNote');
  view.initialClaimants = stage(item.initialClaimants, 'claimantsDefinition');
  view.finalRecipientAddresses = stage(item.finalRecipientAddresses, 'recipientsDefinition');
  if (item.airdropVesting && typeof overlay.airdropVestingText === 'string' && overlay.airdropVestingText) {
    view.airdropVesting = { ...item.airdropVesting, text: overlay.airdropVestingText };
  }
  if (Array.isArray(item.allocation) && Array.isArray(overlay.allocationLabels)
    && overlay.allocationLabels.length === item.allocation.length) {
    view.allocation = item.allocation.map((slice, i) => ({ ...slice, label: overlay.allocationLabels[i] ?? slice.label }));
  }
  return view;
}

/* The two valuations, side by side and named differently, so the page can be
   read at a glance without confusing them. */
function renderValuations(item) {
  const distributed = fmtTokens(item.tokensActuallyDistributed ?? item.tokensAllocated);
  $('valuationBoard').replaceChildren(
    el('article', { class: 'valuation is-primary' },
      el('h3', {}, t('airdrop.distributionValue')),
      el('p', { class: 'valuation-value num' }, fmtBigUsd(item.valueAtDistributionUsd, item.valueAtDistributionQualifier)),
      el('p', { class: 'valuation-formula num' },
        `${distributed} ${t('case.tokensWord')} × `,
        Number.isFinite(item.tokenPriceAtDistribution)
          ? `$${item.tokenPriceAtDistribution} ${t('case.atDistribution')}`
          : t('case.distributionPriceUnavailable')),
      /* A tokenPriceNote whose substance is "no price is published
         here" is the same bookkeeping as priceAfterNote and is not
         rendered either; substantive sourced price notes (volatility,
         reference prints, why a figure is a floor) still render. */
      item.tokenPriceNote && !isUnpublishedNote(item) ? el('p', { class: 'valuation-note' }, item.tokenPriceNote) : null,
      item.valueAtDistributionSource ? el('p', { class: 'evidence-source' },
        t('case.basis').replace('{basis}', item.valueAtDistributionBasis), ' ', sourceTag(item.valueAtDistributionSource)) : null,
    ),
    el('article', { class: 'valuation is-secondary' },
      el('h3', {}, t('label.peakAllocation')),
      el('p', { class: 'valuation-value num' }, fmtBigUsd(item.peakValueOfDistributedTokensUsd)),
      el('p', { class: 'valuation-formula num' },
        Number.isFinite(item.peakTokenPrice)
          ? t('case.formulaPeak').replace('{tokens}', distributed).replace('{price}', `$${item.peakTokenPrice}`)
          : t('case.formulaPeakNoPrice').replace('{tokens}', distributed)),
      el('p', { class: 'valuation-note' }, t('case.peakCardNote')),
      item.peakValueSource ? el('p', { class: 'evidence-source' }, sourceTag(item.peakValueSource)) : null,
    ),
  );
}

function factorList(id, entries, emptyCopy) {
  const host = $(id);
  if (!host) return;
  if (!entries?.length) {
    host.replaceChildren(el('p', { class: 'doc-note' }, emptyCopy));
    return;
  }
  host.replaceChildren(...entries.map((entry) => el('li', { class: 'doc-factor' },
    el('h3', {}, entry.factor),
    el('p', {}, entry.detail),
    entry.source ? el('p', { class: 'evidence-source' }, sourceTag(entry.source)) : null,
  )));
}

function renderAfter(item) {
  const rows = [];
  if (item.postAirdropOutcome) rows.push(el('p', { class: 'doc-lead' }, item.postAirdropOutcome));
  if (item.priceAfter?.length) {
    rows.push(el('dl', { class: 'price-after' }, ...item.priceAfter.flatMap((mark) => [
      el('dt', {}, mark.label),
      el('dd', { class: 'num' }, mark.value),
    ])));
  }
  /* item.priceAfterNote is deliberately never rendered: every case
     carries the same meta-note explaining that dated 30/90-day price
     marks were omitted for lack of a verified primary source. That is
     research bookkeeping, not case content — the data stays in the
     JSON; the page does not narrate its own gaps. */
  $('afterBoard').replaceChildren(...rows);
}

const KIND_CHIP_KEYS = {
  official: 'case.kindOfficial',
  'on-chain': 'case.kindOnChain',
  research: 'case.kindResearch',
  press: 'case.kindPress',
  derived: 'case.kindDerived',
  funding: 'case.kindFunding',
};

/* Source labels are stored as "Publisher — Title". The panel renders the
   two parts separately — publisher bold, title in full (wrapped, never
   chopped mid-word) and the kind as a chip — instead of one truncated
   line. A label with no publisher prefix falls back to the brand the
   URL itself identifies. */
function splitSourceLabel(source) {
  const label = String(source.label || '').trim();
  const cut = label.indexOf(' — ');
  if (cut > 0) return { publisher: label.slice(0, cut), title: label.slice(cut + 3) };
  let host = '';
  try { host = new URL(source.url).hostname.replace(/^www\./, ''); } catch { /* no parseable url */ }
  return { publisher: sourceBrand(source.url).name || host || 'Source', title: label };
}

function renderSources(item) {
  $('caseSources').replaceChildren(...item.sources.map((source) => {
    const { publisher, title } = splitSourceLabel(source);
    const chipKey = KIND_CHIP_KEYS[source.kind];
    return el('a', {
      class: 'case-source-row', href: source.url, target: '_blank', rel: 'noreferrer',
      /* citation text is content: the phrase translator must not rewrite
         a publication's name or title; the kind chip is re-rendered from
         the dictionary by renderAll on localechange */
      'data-no-i18n': true,
    },
      sourceLogo(source.url),
      el('span', { class: 'case-source-copy' },
        el('span', { class: 'case-source-head' },
          el('strong', {}, publisher),
          chipKey ? el('span', { class: `source-kind-chip is-${source.kind}` }, t(chipKey)) : null,
        ),
        el('span', { class: 'case-source-title' }, title),
      ),
    );
  }));
}

/* The official site is the project's own domain, taken from the case's
   official-kind source. It is also what the logo lookup falls back to, so the
   mark and the link always point at the same project. */
function officialSource(item) {
  return (item.sources || []).find((source) => source?.kind === 'official' && source?.url) || null;
}

function logoRecord(item) {
  const symbol = String(item.tokenSymbol || '').toUpperCase();
  const match = ALL_TIME_AIRDROP_TOP_30.find((row) => String(row.symbol || '').toUpperCase() === symbol);
  if (match) return match;
  let site = '';
  try { site = new URL(officialSource(item)?.url || '').hostname.replace(/^www\./, ''); } catch { /* no official url */ }
  return { symbol, project: item.project, site };
}

/* Official artwork, with the project's initials as the documented fallback —
   a missing logo never leaves an empty frame. */
function renderProjectLogo(item) {
  const host = $('docLogo');
  if (!host) return;
  const record = logoRecord(item);
  const src = airdropLogoUrl(record);
  const wrap = el('span', { class: 'airdrop-logo is-doc', 'aria-hidden': 'true' },
    el('span', { class: 'airdrop-logo-fallback' }, airdropInitials(record)));
  if (!src) {
    wrap.classList.add('is-fallback');
  } else {
    wrap.prepend(el('img', {
      src, alt: '', width: '72', height: '72', decoding: 'async',
      onerror: () => wrap.classList.add('is-fallback'),
    }));
  }
  host.replaceChildren(wrap);
}

function renderOfficialLink(item) {
  const host = $('docOfficial');
  const source = officialSource(item);
  if (!host) return;
  if (!source) {
    host.replaceChildren();
    return;
  }
  host.replaceChildren(el('a', {
    class: 'official-link', href: source.url, target: '_blank', rel: 'noreferrer',
  }, `${t('case.officialLink')} · ${source.label}`));
}

function renderHero(item) {
  renderProjectLogo(item);
  renderOfficialLink(item);
  document.title = `${item.project} (${item.tokenSymbol}) — ${t('case.titleSuffix')}`;
  $('docTitle').textContent = item.project;
  $('docSym').textContent = item.tokenSymbol;
  $('docStandfirst').textContent = item.productBeforeToken;
  const distributed = item.tokensActuallyDistributed ?? item.tokensAllocated;
  const distValue = Number.isFinite(item.valueAtDistributionUsd)
    ? fmtBigUsd(item.valueAtDistributionUsd, item.valueAtDistributionQualifier)
    : Number.isFinite(distributed)
      ? `${fmtTokens(distributed)} ${item.tokenSymbol}`
      : fmtBigUsd(null);
  $('docMeta').replaceChildren(
    el('span', {}, `${t('airdrop.date')} `, el('strong', {}, fmtAirdropDate(item.airdropDate))),
    el('span', {}, `${t('case.distributionValueLabel')} `, el('strong', {}, distValue)),
    el('span', {}, `${t('airdrop.tokensDistributed')} `, el('strong', {}, fmtTokens(distributed)),
      Number.isFinite(distributed) && Number.isFinite(item.percentSupplyDistributed)
        ? ` (${fmtPct(item.percentSupplyDistributed)})`
        : ''),
    el('span', { class: 'doc-meta-chain' }, `${t('common.chain')} `, chainChip(item.chain)),
  );
  if (!item.rankingComparable && item.rankingExclusionReason) {
    $('rankingFlag').replaceChildren(el('p', { class: 'note warn' },
      item.rankingExclusionReason));
  }
}

/* Every renderer runs from the one loaded case, so a locale switch
   re-runs the same set — no string on the page is left in the old
   language. Sections a renderer removed (no lore, no tokenomics)
   stay removed: their hosts are gone and the renderers no-op. */
let currentItem = null;

function renderAll(item) {
  const view = localizeItem(item);
  renderHero(view);
  renderLore(view);
  renderTopCards(view);
  renderFlow(view);
  renderValuations(view);
  renderTokenomics(view);
  renderFunding(view);
  renderFounders(view);
  factorList('whyList', view.whyItSucceeded, t('case.noSuccessFactors'));
  factorList('weaknessList', view.weaknesses, t('case.noWeaknesses'));
  $('mechanism').textContent = view.distributionMechanism;
  $('antiSybil').replaceChildren(
    ...(view.antiSybilRules?.length
      ? view.antiSybilRules.map((rule) => el('li', {}, rule))
      : [el('li', { class: 'muted' }, view.antiSybilNote || t('case.noAntiSybil'))]),
  );
  renderAfter(view);
  $('lessonList').replaceChildren(...view.lessons.map((lesson) => el('li', {}, lesson)));
  renderSources(view);
  makeDistributionCollapsibles();
}

/* Long panels collapse/expand from their header (tidy, one tap)
   instead of forcing a full scroll past them. The narrative run —
   how it worked, what carried it, what did not hold up, what
   happened after, lessons, and Sources — is additionally flat: no
   card box, just hairline dividers, so the page reads as one
   continuous document with no dead space between sections. Nothing
   is removed; every fact stays one tap away. Default open, chevron
   toggle, idempotent across locale re-renders, open state survives. */
function makeDistributionCollapsibles() {
  const flatIds = ['mechanism', 'whyList', 'weaknessList', 'afterBoard', 'lessonList', 'caseSources'];
  const sections = [
    { section: $('distributionFlow')?.closest('section'), flat: false },
    { section: $('tokenomicsSection'), flat: false },
    ...flatIds.map((id) => ({ section: $(id)?.closest('section'), flat: true })),
  ];
  for (const { section, flat } of sections) {
    if (!section || section.dataset.collapsible) continue;
    let heading = section.querySelector(':scope > h2');
    if (!heading) {
      /* Sources wraps its h2 in a div; lift it out so the toggle
         header sits directly on the section like the others. */
      const wrapped = section.querySelector(':scope > div > h2');
      if (!wrapped) continue;
      wrapped.parentElement.replaceWith(wrapped);
      heading = wrapped;
    }
    section.dataset.collapsible = '1';
    section.classList.add('doc-collapsible', 'is-open');
    if (flat) section.classList.add('doc-flat');
    const body = el('div', { class: 'doc-collapse-body' },
      el('div', { class: 'doc-collapse-inner' }));
    const inner = body.firstChild;
    [...section.childNodes].forEach((node) => {
      if (node !== heading) inner.append(node);
    });
    const chevron = el('span', { class: 'doc-collapse-chevron', 'aria-hidden': 'true' });
    chevron.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
    const button = el('button', {
      type: 'button',
      class: 'doc-collapse-btn',
      'aria-expanded': 'true',
    }, el('span', { class: 'doc-collapse-title' }, heading.textContent), chevron);
    heading.replaceChildren(button);
    section.append(body);
    button.addEventListener('click', () => {
      const open = section.classList.toggle('is-open');
      button.setAttribute('aria-expanded', String(open));
    });
  }
}

async function init() {
  const slug = document.body.dataset.airdrop;
  try {
    const data = await loadAirdrops();
    const item = findCase(data, slug);
    if (!item) throw new Error(`No airdrop case for “${slug}”`);
    currentItem = item;
    try {
      const founders = await fetch('/assets/data/airdrop-founders.json', { headers: { accept: 'application/json' } });
      if (founders.ok) founderData = await founders.json();
    } catch { founderData = null; }
    renderAll(item);
    mountPriceChart(item);
  } catch (error) {
    console.error(error);
  }
}

window.addEventListener('localechange', () => {
  if (currentItem) renderAll(currentItem);
});

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
