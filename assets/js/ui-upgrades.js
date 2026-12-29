/* UI upgrades shared by every Crypto Bros route.
   Uiverse reference:
   - site search input: OnlyCodeChannel / ugly-penguin-43 (MIT)
   Markup and motion are adapted to the site's existing accessible shell.
   The theme toggle is the plain token-based icon button from theme.js. */

import { t } from './i18n.js';
import { ROUTES } from './routes.js';
import { attachFullscreenToggle } from './globe-map.js';
import { canonicalChain } from './chain-brands.js';
import { logoMatrixMarkup } from './brand-motion.js?v=20261224a';

const STYLE_ID = 'crypto-bros-ui-upgrades';
const GLOBE_STYLE_ID = 'crypto-bros-dashboard-globe';
/* A compact open-in-place glyph rather than the previous oversized arrow: it
   is inlined instead of loaded through <img> so it inherits currentColor and
   costs no request. */
const RESEARCH_ICON_SVG = `<svg class="research-enter-icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M13.5 4.5H19.5V10.5"/><path d="M19.5 4.5 11.25 12.75"/><path d="M18 14.25v3.9A2.85 2.85 0 0 1 15.15 21H5.85A2.85 2.85 0 0 1 3 18.15V8.85A2.85 2.85 0 0 1 5.85 6h3.9"/></svg>`;

const SEARCH_SEED = [
  { title: 'Dashboard', href: '/', type: 'Live market', keywords: 'crypto volume heatmap trading hours memecoin' },
  { title: 'Globe', href: '/globe/', type: 'Live market', keywords: 'interactive globe playground 3d earth jurisdiction volume' },
  { title: 'Memecoin heatmap', href: '/heatmap/', type: 'Live market', keywords: 'memecoin heatmap volume tiles price change treemap' },
  { title: 'Sentiment', href: '/sentiment/', type: 'Research', keywords: 'sector sentiment stablecoin memecoin ai rwa real world assets market cap growth sectors players' },
  { title: 'Projects', href: '/projects/', type: 'Live market', keywords: 'project revenue fees defillama top 10 protocols' },
  { title: 'Launchpads', href: '/launchpads/', type: 'Live market', keywords: 'launchpad fees tokens' },
  { title: 'Memecoin Cases above $100M+ MCAP', href: '/cases/', type: 'Research', keywords: 'memecoin study case ever crossed 100m peak market cap token dossier lore' },
  { title: 'Altcoin Cases above $1B MCAP', href: '/altcoin-cases/', type: 'Research', keywords: 'altcoin study case ever crossed 1b billion peak market cap' },
  { title: 'Airdrops', href: '/airdrops/', type: 'Research', keywords: 'airdrop distribution wallets allocation' },
  { title: 'Moment', href: '/moment/', type: 'Research', keywords: 'bitcoin history timeline events crash ftx covid china ban etf trump mt gox' },
  { title: '2026 Breakouts', href: '/2026-memecoins/', type: 'Research', keywords: '100m market cap threshold event memecoin' },
  { title: 'NFT', href: '/nft/', type: 'Research', keywords: 'nft floor volume collection history market cap' },
  { title: 'NFT · 2020', href: '/nft/2020/', type: 'Research', keywords: 'nft 2020 cryptopunks floor' },
  { title: 'NFT · 2021', href: '/nft/2021/', type: 'Research', keywords: 'nft 2021 bayc fidenza doodles floor' },
  { title: 'NFT · 2022', href: '/nft/2022/', type: 'Research', keywords: 'nft 2022 azuki moonbirds market cap peak' },
  { title: 'NFT · 2023', href: '/nft/2023/', type: 'Research', keywords: 'nft 2023 milady floor' },
  { title: 'NFT · 2025', href: '/nft/2025/', type: 'Research', keywords: 'nft 2025 market cap' },
  { title: 'NFT · 2026', href: '/nft/2026/', type: 'Research', keywords: 'nft launches 2026 floor volume breakouts' },
  { title: 'The White Whale', href: '/2026-memecoins/the-white-whale/', type: 'Threshold research', keywords: 'whitewhale solana 100m' },
  { title: 'Nietzschean Penguin', href: '/2026-memecoins/nietzschean-penguin/', type: 'Threshold research', keywords: 'penguin solana 100m' },
  { title: 'The Black Bull', href: '/2026-memecoins/the-black-bull/', type: 'Threshold research', keywords: 'ansem black bull solana 100m' },
  { title: 'Cash Cat', href: '/2026-memecoins/cash-cat/', type: 'Threshold research', keywords: 'cashcat robinhood chain 100m' },
  { title: 'Troll', href: '/2026-memecoins/troll/', type: 'Threshold research', keywords: 'troll memecoin 100m' },
];

function ensureStylesheet(id, href) {
  /* Built pages ship this stylesheet in <head> (versioned) so the static
     search trigger is styled on first paint; never load it twice. */
  if (document.getElementById(id) || document.querySelector(`link[href*="${href}"]`)) return;
  const link = document.createElement('link');
  link.id = id;
  link.rel = 'stylesheet';
  link.href = href;
  document.head.append(link);
}

function enhanceDashboardGlobe() {
  const path = window.location.pathname.replace(/\/index\.html$/, '/');
  if (path !== '/') return;
  const panel = document.getElementById('map');
  const holder = panel?.querySelector('.map-holder');
  const canvas = holder?.querySelector('#mapCanvas');
  if (!panel || !holder || !canvas) return;

  ensureStylesheet(GLOBE_STYLE_ID, '/assets/css/globe-map.css');
  panel.classList.add('map-route-panel', 'is-globe', 'dashboard-globe-panel');
  holder.classList.add('globe-holder');
  attachFullscreenToggle(holder, panel);

  const title = panel.querySelector('.panel-head h2');
  if (title && !title.closest('.globe-ranking-head')) {
    const row = document.createElement('div');
    row.className = 'globe-ranking-head';
    title.before(row);
    row.append(title);
    const pill = document.createElement('span');
    pill.className = 'map-mode-pill';
    pill.textContent = t('home.hud3d');
    row.append(pill);
  }

  if (!holder.querySelector('.globe-hud')) {
    const hud = document.createElement('div');
    hud.className = 'globe-hud';
    hud.innerHTML = `<span>${t('home.hudJurisdictionField')}</span><span>${t('home.hudLiveGlobe')}</span>`;
    canvas.before(hud);
  }


  if (!holder.querySelector('.globe-instruction')) {
    const instruction = document.createElement('div');
    instruction.className = 'globe-instruction';
    instruction.textContent = t('home.hudInstruction');
    holder.append(instruction);
  }

  /* The door affordance: the homepage globe is a teaser, and this chip is
     its visible way through to /globe/. The canvas itself navigates on a
     plain click too (app.js passes onTap to the globe); the chip is the
     part a visitor can see and aim at. */
  if (!holder.querySelector('.globe-open-chip')) {
    const chip = document.createElement('a');
    chip.className = 'globe-open-chip';
    chip.href = '/globe/';
    const glyph = document.createElement('span');
    glyph.className = 'globe-open-chip-glyph';
    glyph.setAttribute('aria-hidden', 'true');
    glyph.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a13.5 13.5 0 0 1 0 18"/><path d="M12 3a13.5 13.5 0 0 0 0 18"/></svg>';
    const label = document.createElement('span');
    label.className = 'globe-open-chip-label';
    label.textContent = t('globe.open', 'Open the interactive globe');
    const arrow = document.createElement('span');
    arrow.setAttribute('aria-hidden', 'true');
    arrow.className = 'globe-open-chip-arrow';
    arrow.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M9 7h8v8"/></svg>';
    chip.append(glyph, label, arrow);
    holder.append(chip);
  }

  const loading = holder.querySelector('#mapLoading');
  if (loading) loading.innerHTML = logoMatrixMarkup(t('home.loadingGlobeGeometry'));
}

function patchChainTable() {
  const holder = document.getElementById('chainTable');
  const table = holder?.querySelector('table');
  if (!table) return;
  table.classList.add('chain-ranking-table');

  table.querySelectorAll('tbody tr').forEach((row) => {
    const cell = row.querySelector('.chain-cell');
    if (!cell) return;
    const nameNode = cell.querySelector('.table-link, strong');
    const name = nameNode?.textContent?.trim();
    if (!name) return;

    /* Every chain resolves through the one registry (chain-brands.js):
       any chain the registry knows gets its official mark, not a
       hardcoded shortlist. */
    const chain = canonicalChain(name);
    if (chain.logo) {
      let image = cell.querySelector('img.chain-logo');
      if (!image) {
        image = document.createElement('img');
        image.className = 'chain-logo';
        image.width = 30;
        image.height = 30;
        image.loading = 'lazy';
        cell.prepend(image);
      }
      if (!image.src.endsWith(chain.logo)) image.src = chain.logo;
      image.alt = `${chain.name} logo`;
      image.dataset.localChainMark = 'true';
    }

    const image = cell.querySelector('img.chain-logo');
    if (image && image.dataset.logoErrorBound !== 'true') {
      image.dataset.logoErrorBound = 'true';
      image.width = 30;
      image.height = 30;
      image.addEventListener('error', () => {
        image.hidden = true;
        if (!cell.querySelector('.chain-logo-fallback')) {
          const fallback = document.createElement('span');
          fallback.className = 'chain-logo-fallback';
          fallback.textContent = name.slice(0, 1).toUpperCase();
          cell.prepend(fallback);
        }
      }, { once: true });
    }
  });
}

function observeChainTable() {
  const holder = document.getElementById('chainTable');
  if (!holder) return;
  patchChainTable();
  const observer = new MutationObserver(() => patchChainTable());
  observer.observe(holder, { childList: true, subtree: true });
}

function installLogoFallbacks() {
  const targets = 'img.row-logo, img.case-card-logo, img.platform-logo, img.coin-logo, img.token-logo, img.chain-ico';
  const makeFallback = (image) => {
    if (image.dataset.logoFallbackApplied === 'true') return;
    image.dataset.logoFallbackApplied = 'true';
    const parentText = image.parentElement?.textContent || image.closest('tr')?.textContent || '';
    const label = cleanSearchLabel(image.alt || parentText);
    const initials = (label.match(/[\p{L}\p{N}]+/gu) || ['?'])
      .slice(0, 2).map((part) => part[0]).join('').toUpperCase().slice(0, 3) || '?';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#142943"/><path d="M0 48 64 16v48H0Z" fill="#1678d2" opacity=".5"/><text x="32" y="37" text-anchor="middle" dominant-baseline="middle" fill="#eaf4ff" font-family="Arial,sans-serif" font-size="${initials.length > 2 ? 18 : 23}" font-weight="700">${initials}</text></svg>`;
    image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    image.alt = label ? `${label} mark` : 'Project mark';
    image.classList.add('is-logo-fallback');
  };
  document.addEventListener('error', (event) => {
    if (event.target instanceof HTMLImageElement && event.target.matches(targets)) makeFallback(event.target);
  }, true);
  document.querySelectorAll(targets).forEach((image) => {
    if (image.complete && image.naturalWidth === 0) makeFallback(image);
  });
}

function cleanSearchLabel(value = '') {
  return String(value).replace(/\s+/g, ' ').trim();
}

/* Search rows carry the same icon language as the nav: page results use the
   route's own stroke icon from routes.js, token results use the token logo
   image their research card already shows. */
function searchRouteIconPath(entry) {
  const match = ROUTES
    .filter((route) => entry.href === route.href || (route.href !== '/' && entry.href.startsWith(route.href)))
    .sort((a, b) => b.href.length - a.href.length)[0]
    || ROUTES.find((route) => route.href === '/');
  return match?.icon || '';
}

const routeIconSvgMarkup = (path) => `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;

function createSearchResultIcon(entry) {
  const wrap = document.createElement('span');
  wrap.className = 'site-search-result-icon';
  wrap.setAttribute('aria-hidden', 'true');
  const useRouteIcon = () => {
    wrap.classList.add('is-route');
    wrap.innerHTML = routeIconSvgMarkup(searchRouteIconPath(entry));
  };
  if (entry.iconImg) {
    const img = document.createElement('img');
    img.src = entry.iconImg;
    img.alt = '';
    img.width = 20;
    img.height = 20;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.addEventListener('error', useRouteIcon, { once: true });
    wrap.append(img);
  } else {
    useRouteIcon();
  }
  return wrap;
}

function collectSiteSearchEntries() {
  const entries = new Map();
  const add = (entry) => {
    if (!entry?.href || !entry?.title) return;
    let url;
    try { url = new URL(entry.href, location.origin); } catch { return; }
    if (url.origin !== location.origin) return;
    const key = `${url.pathname}${url.search}`;
    const next = {
      title: cleanSearchLabel(entry.title),
      href: key || '/',
      type: cleanSearchLabel(entry.type || 'Page'),
      keywords: cleanSearchLabel(entry.keywords || ''),
      iconImg: entry.iconImg || '',
    };
    if (!next.title || next.title.length > 120) return;
    const previous = entries.get(key);
    if (!previous) entries.set(key, next);
    else if (next.title.length < previous.title.length) entries.set(key, { ...next, iconImg: next.iconImg || previous.iconImg });
    else if (!previous.iconImg && next.iconImg) entries.set(key, { ...previous, iconImg: next.iconImg });
  };

  SEARCH_SEED.forEach(add);
  document.querySelectorAll('a[href]').forEach((anchor) => {
    let url;
    try { url = new URL(anchor.href, location.href); } catch { return; }
    if (url.origin !== location.origin || url.hash && url.pathname === location.pathname) return;
    if (/\.(?:png|jpe?g|gif|webp|svg|pdf|zip|json|xml|txt)$/i.test(url.pathname)) return;
    const card = anchor.closest('.research-card, .breakout-preview-card, .nft-card, .airdrop-card, .case-card');
    const heading = card?.querySelector('h2, h3, strong, .nft-card-title, .case-card-name');
    const label = cleanSearchLabel(
      anchor.getAttribute('aria-label')
      || heading?.textContent
      || anchor.querySelector('strong, h2, h3')?.textContent
      || anchor.textContent,
    );
    if (!label || label.length < 2) return;
    const section = anchor.closest('main')?.querySelector('h2')?.textContent || '';
    add({
      title: label.replace(/^(open|read|view)\s+(research|dossier|case|detail)\s*/i, ''),
      href: `${url.pathname}${url.search}`,
      type: card ? 'Research' : 'Page',
      keywords: `${section} ${card?.textContent || ''}`.slice(0, 500),
      iconImg: card?.querySelector('img')?.getAttribute('src') || '',
    });
  });

  return [...entries.values()];
}

function searchEntries(entries, query) {
  const terms = cleanSearchLabel(query).toLowerCase().split(' ').filter(Boolean);
  if (!terms.length) return entries.slice(0, 8);
  return entries
    .map((entry) => {
      const title = entry.title.toLowerCase();
      const haystack = `${entry.title} ${entry.type} ${entry.keywords} ${entry.href}`.toLowerCase();
      if (!terms.every((term) => haystack.includes(term))) return null;
      let score = 0;
      terms.forEach((term) => {
        if (title === term) score += 12;
        else if (title.startsWith(term)) score += 7;
        else if (title.includes(term)) score += 4;
        else score += 1;
      });
      return { entry, score };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title))
    .slice(0, 8)
    .map((item) => item.entry);
}

function createSearchResult(entry) {
  const link = document.createElement('a');
  link.className = 'site-search-result';
  link.href = entry.href;
  link.setAttribute('role', 'option');
  const copy = document.createElement('span');
  copy.className = 'site-search-result-copy';
  const title = document.createElement('strong');
  title.textContent = entry.title;
  const meta = document.createElement('small');
  meta.textContent = entry.type;
  copy.append(title, meta);
  const arrow = document.createElement('span');
  arrow.className = 'site-search-result-arrow';
  arrow.setAttribute('aria-hidden', 'true');
  arrow.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.5 4.5H19.5V10.5"/><path d="M19.5 4.5 11.25 12.75"/><path d="M18 14.25v3.9A2.85 2.85 0 0 1 15.15 21H5.85A2.85 2.85 0 0 1 3 18.15V8.85A2.85 2.85 0 0 1 5.85 6h3.9"/></svg>';
  link.append(createSearchResultIcon(entry), copy, arrow);
  return link;
}

function installSiteSearch() {
  const actions = document.querySelector('.head-actions');
  if (!actions) return;
  /* Built pages ship the trigger statically so the header never paints
     without its Search icon; adopt that shell and add only the panel. */
  let shell = actions.querySelector('[data-site-search]');
  if (shell?.querySelector('.site-search-panel')) return;
  if (!shell) {
    shell = document.createElement('div');
    shell.className = 'site-search';
    shell.dataset.siteSearch = '';
    shell.innerHTML = `
    <button class="site-search-trigger" type="button" aria-label="Search Crypto Bros" aria-expanded="false">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"></circle><path d="m16 16 4.2 4.2"></path></svg>
    </button>`;
    const theme = actions.querySelector('[data-theme-toggle]');
    if (theme) theme.before(shell);
    else actions.prepend(shell);
  }
  shell.insertAdjacentHTML('beforeend', `
    <div class="site-search-panel" hidden>
      <div class="site-search-input-wrap">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"></circle><path d="m16 16 4.2 4.2"></path></svg>
        <input class="site-search-input" type="search" inputmode="search" autocomplete="off" spellcheck="false" placeholder="Search research, tokens, pages…" aria-label="Search this site">
        <kbd>Esc</kbd>
      </div>
      <div class="site-search-results" role="listbox" aria-label="Search results"></div>
    </div>`);

  const trigger = shell.querySelector('.site-search-trigger');
  if (!trigger.querySelector('.site-search-trigger-label')) {
    trigger.insertAdjacentHTML('beforeend', '<span class="site-search-trigger-label"></span>');
  }
  trigger.querySelector('.site-search-trigger-label').textContent = t('label.searchBrand');
  const panel = shell.querySelector('.site-search-panel');
  const input = shell.querySelector('.site-search-input');
  const results = shell.querySelector('.site-search-results');
  trigger.setAttribute('aria-label', t('label.searchBrand'));
  input.setAttribute('placeholder', t('label.searchResearch'));
  input.setAttribute('aria-label', t('label.searchThisSite'));
  results.setAttribute('aria-label', t('label.searchResults'));
  let entries = collectSiteSearchEntries();

  const render = () => {
    const matches = searchEntries(entries, input.value);
    results.replaceChildren(...matches.map(createSearchResult));
    if (!matches.length) {
      const empty = document.createElement('p');
      empty.className = 'site-search-empty';
      empty.textContent = t('label.noMatchingPage');
      results.append(empty);
    }
  };

  /* Desktop: search lives at the top of the sidebar drawer, not in the
     header. Phone keeps it in the header. Moving the one shell (never
     duplicating it) keeps a single panel, entries list and handlers. */
  const nav = document.querySelector('.primary-nav');
  const desktopSearch = window.matchMedia('(min-width: 60rem)');
  const placeSearch = () => {
    if (desktopSearch.matches && nav) {
      shell.classList.add('is-in-nav');
      if (shell.parentElement !== nav) nav.prepend(shell);
    } else {
      shell.classList.remove('is-in-nav');
      if (shell.parentElement !== actions) {
        const theme = actions.querySelector('[data-theme-toggle]');
        if (theme) theme.before(shell);
        else actions.prepend(shell);
      }
    }
  };
  placeSearch();
  desktopSearch.addEventListener?.('change', placeSearch);

  const setOpen = (open) => {
    if (open && shell.classList.contains('is-in-nav') && !document.body.hasAttribute('data-nav-open')) {
      document.querySelector('.nav-launcher')?.click();
    }
    panel.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
    shell.classList.toggle('is-open', open);
    if (open) {
      entries = collectSiteSearchEntries();
      render();
      requestAnimationFrame(() => input.focus());
    }
  };

  trigger.addEventListener('click', () => setOpen(panel.hidden));
  input.addEventListener('input', render);
  document.addEventListener('pointerdown', (event) => {
    if (!panel.hidden && !shell.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden) {
      setOpen(false);
      trigger.focus({ preventScroll: true });
      return;
    }
    const typing = event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.target?.isContentEditable;
    if (event.key === '/' && !typing && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      setOpen(true);
    }
  });
}

function researchTitle(card) {
  return cleanSearchLabel(
    card.querySelector('h2, h3, .nft-card-title, .case-card-name, .airdrop-project-copy strong, strong')?.textContent
    || card.getAttribute('aria-label')
    || 'research',
  );
}

function makeResearchIcon() {
  const holder = document.createElement('span');
  holder.innerHTML = RESEARCH_ICON_SVG;
  return holder.firstElementChild;
}

function decorateResearchCard(card) {
  if (!(card instanceof HTMLElement) || card.dataset.researchEnterReady === 'true') return;
  const href = card.matches('a[href]') ? card.getAttribute('href') : card.querySelector('a[href]')?.getAttribute('href');
  if (!href) return;

  card.dataset.researchEnterReady = 'true';
  card.classList.add('research-card-premium');
  const title = researchTitle(card);
  let ctas = [...card.querySelectorAll('.breakout-preview-cta, .case-card-cta, .nft-read-link')];

  if (!ctas.length && card.matches('a[href]')) {
    const cta = document.createElement('span');
    cta.className = 'research-enter-cta';
    cta.setAttribute('aria-hidden', 'true');
    card.append(cta);
    ctas = [cta];
  }
  /* The corner is where a reader looks for "open this", and it keeps the CTA
     out of the metric flow so cards of different heights still line up. */
  card.classList.add('has-corner-enter');

  ctas.forEach((cta) => {
    cta.classList.add('research-enter-cta');
    cta.replaceChildren(makeResearchIcon());
    if (cta.matches('a[href]')) {
      cta.setAttribute('aria-label', t('label.openNamedResearch').replace('{title}', title));
      cta.removeAttribute('aria-hidden');
    } else {
      cta.setAttribute('aria-hidden', 'true');
    }
  });
}

function decorateResearchCards(root = document) {
  /* Verified records rows carry no preview CTA: the whole row is the link. */
  const selector = '.research-card, .nft-card';
  const cards = [
    ...(root.matches?.(selector) ? [root] : []),
    ...(root.querySelectorAll ? root.querySelectorAll(selector) : []),
  ];
  cards.forEach(decorateResearchCard);
}

/* The same glyph inside a research table's last column. The words it replaces
   ("Detail", "Case", "Open") carry no information a reader does not already
   have from the row they sit in, and a column of repeated words is noise —
   but the label still has to exist for anyone not reading the screen, so it
   moves to aria-label rather than being deleted. */
const DETAIL_LABELS = /^(detail|details|case|open|open case|read|read research|open dossier)$/i;

function detailRowLabel(link) {
  const row = link.closest('tr');
  const name = row?.querySelector('th, td')?.parentElement
    ?.querySelector('a, strong')?.textContent?.trim();
  return name ? t('label.openNamedResearch').replace('{title}', cleanSearchLabel(name)) : t('label.openResearch');
}

function decorateDetailLinks(root = document) {
  const scope = root.querySelectorAll ? root : document;
  scope.querySelectorAll('.data-table a.table-link').forEach((link) => {
    if (link.dataset.detailIconReady === 'true') return;
    const text = link.textContent.trim();
    if (!DETAIL_LABELS.test(text)) return;
    link.dataset.detailIconReady = 'true';
    link.classList.add('detail-enter-link');
    link.setAttribute('aria-label', detailRowLabel(link));
    link.title = text;
    link.replaceChildren(makeResearchIcon());
  });
}

function observeResearchCards() {
  decorateResearchCards();
  decorateDetailLinks();
  const observer = new MutationObserver((records) => {
    records.forEach((record) => record.addedNodes.forEach((node) => {
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      decorateResearchCards(node);
      decorateDetailLinks(node);
    }));
  });
  observer.observe(document.body, { childList: true, subtree: true });
}

export function initUiUpgrades() {
  ensureStylesheet(STYLE_ID, '/assets/css/ui-upgrades.css');
  installLogoFallbacks();
  enhanceDashboardGlobe();
  observeChainTable();
  installSiteSearch();
  observeResearchCards();
  window.addEventListener('localechange', () => {
    const chipLabel = document.querySelector('.globe-open-chip-label');
    if (chipLabel) chipLabel.textContent = t('globe.open', 'Open the interactive globe');
    const modePill = document.querySelector('.map-mode-pill');
    if (modePill) modePill.textContent = t('home.hud3d');
    const hudSpans = document.querySelectorAll('.globe-hud span');
    if (hudSpans[0]) hudSpans[0].textContent = t('home.hudJurisdictionField');
    if (hudSpans[1]) hudSpans[1].textContent = t('home.hudLiveGlobe');
    const instruction = document.querySelector('.globe-instruction');
    if (instruction) instruction.textContent = t('home.hudInstruction');
    const trigger = document.querySelector('.site-search-trigger');
    const input = document.querySelector('.site-search-input');
    const results = document.querySelector('.site-search-results');
    trigger?.setAttribute('aria-label', t('label.searchBrand'));
    const searchLabel = document.querySelector('.site-search-trigger-label');
    if (searchLabel) searchLabel.textContent = t('label.searchBrand');
    input?.setAttribute('placeholder', t('label.searchResearch'));
    input?.setAttribute('aria-label', t('label.searchThisSite'));
    results?.setAttribute('aria-label', t('label.searchResults'));
    document.querySelectorAll('.research-card-premium .research-enter-cta[href]').forEach((cta) => {
      const card = cta.closest('.research-card-premium');
      cta.setAttribute('aria-label', t('label.openNamedResearch').replace('{title}', researchTitle(card)));
    });
    document.querySelectorAll('.data-table a.detail-enter-link').forEach((link) => link.setAttribute('aria-label', detailRowLabel(link)));
  });
}
