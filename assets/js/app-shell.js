/* Shared route shell.
   Navigation lives in a drawer opened by the three-line button that sits in
   the header. Every page keeps an empty <nav class="primary-nav">; the shell
   fills it from routes.js (four sections: Markets, Memecoin, Launch,
   Tools & Asset) so a new route appears site-wide at once. The drawer
   foot has no Settings heading or disclosure: the Light | Dark theme
   toggle and the current-language selector sit side by side on one
   compact row; the language button opens the language popup. */

import { ROUTE_COLUMNS, activeRoute } from './routes.js';
import { t, mountLanguageSettings } from './i18n.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function routeIcon(path) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'nav-icon');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.6');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const shape = document.createElementNS(SVG_NS, 'path');
  shape.setAttribute('d', path);
  svg.append(shape);
  return svg;
}

/* The launcher and drawer sit under the header, whose height differs
   between pages. Measuring beats hard-coding it. */
function trackHeaderHeight() {
  const head = document.querySelector('.site-head');
  if (!head) return;
  const apply = () => {
    document.documentElement.style.setProperty('--head-h', `${Math.round(head.offsetHeight)}px`);
  };
  apply();
  if ('ResizeObserver' in window) new ResizeObserver(apply).observe(head);
  else window.addEventListener('resize', apply);
}

function buildLauncher(navId) {
  const button = document.createElement('button');
  button.className = 'nav-launcher';
  button.type = 'button';
  button.dataset.navToggle = '';
  button.setAttribute('aria-controls', navId);
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-label', t('nav.open'));
  button.innerHTML =
    '<span class="nav-launcher-bars" aria-hidden="true"><span></span><span></span><span></span></span>';
  return button;
}

function buildColumns(nav, current, routeColumns = ROUTE_COLUMNS) {
  const columns = document.createElement('div');
  columns.className = 'nav-columns';

  for (const column of routeColumns) {
    const section = document.createElement('section');
    section.className = 'nav-column';

    const heading = document.createElement('h2');
    heading.className = 'nav-column-title';
    heading.textContent = t(`route.${column.id}`, column.label);
    section.append(heading);

    for (const route of column.routes) {
      const link = document.createElement('a');
      link.href = route.href;
      if (current && route.href === current.href) {
        link.className = 'is-active';
        link.setAttribute('aria-current', 'page');
      }
      const copy = document.createElement('span');
      copy.className = 'nav-copy';
      const label = document.createElement('strong');
      const routeKey = ({
        '/': 'route.dashboard', '/globe/': 'route.globe', '/sentiment/': 'route.sentiment',
        '/heatmap/': 'route.heatmap', '/moment/': 'route.moment',
        '/projects/': 'route.projects', '/tokenomics/': 'route.tokenomics', '/developers/': 'route.api', '/upcoming-project/': 'route.upcomingProject',
        '/launchpads/': 'route.launchpads', '/btc-halving/': 'route.btcHalving', '/cases/': 'route.cases', '/airdrops/': 'route.airdrops',
        '/neobank/': 'route.neobank', '/2026-memecoins/': 'route.breakouts',
        '/nft/': 'route.nft',
      })[route.href];
      label.textContent = t(routeKey, route.label);
      if (route.badge) {
        const row = document.createElement('span');
        row.className = 'nav-label-row';
        const badge = document.createElement('span');
        badge.className = 'nav-badge';
        badge.textContent = route.badge;
        row.append(label, badge);
        copy.append(row);
      } else {
        copy.append(label);
      }
      link.append(routeIcon(route.icon), copy);
      section.append(link);
    }
    columns.append(section);
  }

  /* The desktop site search sits at the top of the drawer (placed by
     ui-upgrades.js); rebuilding the route columns must not wipe it. */
  const search = nav.querySelector(':scope > .site-search');
  nav.replaceChildren(...(search ? [search] : []), columns);
}

/* Separate sun and moon marks for the two theme columns. Unlike the
   combined header glyph, each column always shows its own icon. */
const THEME_CHOICE_ICONS = {
  light: `<svg class="nav-theme-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42"></path></svg>`,
  dark: `<svg class="nav-theme-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.2 15.2A8.2 8.2 0 0 1 8.8 3.8a8.5 8.5 0 1 0 11.4 11.4Z"></path></svg>`,
};

/* Drawer foot, shown directly with no Pengaturan/Settings heading:
   one compact row — Light | Dark theme toggle on the left, current
   language selector on the right. theme.js owns the theme click
   (circle reveal from the tapped choice), persistence and
   aria-pressed sync via [data-theme-choice]. i18n.js mounts the
   language button and owns the popup list plus the
   switch-confirmation popup. Rebuilt on localechange. */
function buildPreferences(nav) {
  nav.querySelector('.nav-preferences')?.remove();
  const section = document.createElement('section');
  section.className = 'nav-preferences';

  const themeGrid = document.createElement('div');
  themeGrid.className = 'nav-theme-columns';
  themeGrid.setAttribute('role', 'group');
  themeGrid.setAttribute('aria-label', t('settings.theme'));
  for (const choice of ['light', 'dark']) {
    const button = document.createElement('button');
    button.className = 'nav-theme-choice';
    button.type = 'button';
    button.dataset.themeChoice = choice;
    const active = document.documentElement.dataset.theme === choice;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
    const label = t(choice === 'light' ? 'theme.lightName' : 'theme.darkName');
    button.setAttribute('aria-label', label);
    button.setAttribute('title', label);
    button.innerHTML = THEME_CHOICE_ICONS[choice];
    const short = document.createElement('span');
    short.className = 'nav-theme-label';
    short.textContent = t(choice === 'light' ? 'theme.lightShort' : 'theme.darkShort', choice === 'light' ? 'Light' : 'Dark');
    button.append(short);
    themeGrid.append(button);
  }
  section.append(themeGrid);

  const language = document.createElement('div');
  language.className = 'nav-language-current';
  section.append(language);
  mountLanguageSettings(language);

  nav.append(section);
}

export function initAppShell() {
  const nav = document.querySelector('.primary-nav');
  if (!nav) return;

  nav.id ||= 'primaryNavigation';
  nav.setAttribute('aria-label', t('nav.primary'));
  buildColumns(nav, activeRoute());
  buildPreferences(nav);
  const brand = document.querySelector('.brand');
  const brandTitle = brand?.querySelector('h1');
  const brandMark = brand?.querySelector('.brand-mark');
  if (brandTitle) brandTitle.textContent = 'Crypto Bros';
  if (brandMark) {
    brandMark.src = '/assets/img/brand/crypto-bros-hex.svg';
    brandMark.alt = 'Crypto Bros';
  }
  trackHeaderHeight();
  /* The drawer is fixed to the viewport, so it is moved out of the header to
     stay clear of any ancestor that would become its containing block. */
  if (nav.parentElement !== document.body) document.body.append(nav);

  document.querySelectorAll('.nav-toggle').forEach((old) => old.remove());
  const toggle = document.querySelector('.nav-launcher') || buildLauncher(nav.id);
  /* Static launcher shipped in the built HTML (no icon pop-in on arrival)
     is adopted here; make sure its aria wiring matches a built one. */
  toggle.dataset.navToggle = '';
  toggle.setAttribute('aria-controls', nav.id);
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-label', t('nav.open'));
  /* Sits inside the header's actions group, falling back to the body on any
     page that somehow lacks one. */
  if (!toggle.isConnected) (document.querySelector('.head-actions') || document.body).append(toggle);

  let backdrop = document.querySelector('.nav-backdrop');
  if (!backdrop) {
    backdrop = document.createElement('button');
    backdrop.className = 'nav-backdrop';
    backdrop.type = 'button';
    backdrop.tabIndex = -1;
    backdrop.setAttribute('aria-label', t('nav.dismiss'));
    document.body.append(backdrop);
  }
  backdrop.hidden = true;

  const setOpen = (open, { returnFocus = false } = {}) => {
    document.body.toggleAttribute('data-nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? t('nav.close') : t('nav.open'));
    backdrop.hidden = !open;
    if (open) {
      requestAnimationFrame(() => (nav.querySelector('[aria-current="page"]') || nav.querySelector('a'))?.focus());
    } else if (returnFocus) {
      toggle.focus({ preventScroll: true });
    }
  };

  toggle.addEventListener('click', () => setOpen(!document.body.hasAttribute('data-nav-open'), { returnFocus: true }));
  backdrop.addEventListener('click', () => setOpen(false, { returnFocus: true }));
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    /* First Escape closes an open search panel inside the drawer;
       the search handler owns that keypress, the drawer stays open. */
    if (event.key === 'Escape' && nav.querySelector('.site-search-panel:not([hidden])')) return;
    if (event.key === 'Escape' && document.body.hasAttribute('data-nav-open')) {
      setOpen(false, { returnFocus: true });
    }
  });
  /* A bfcache restore resurrects the drawer exactly as it was when the
     tab was frozen — including a route list from before a deploy, which
     is how a newly shipped page stays invisible in an old tab. Re-import
     routes.js past the module cache and rebuild, so the restored drawer
     always lists the routes the server serves now. */
  window.addEventListener('pageshow', async (event) => {
    if (!event.persisted) return;
    try {
      const fresh = await import(`./routes.js?v=${Date.now()}`);
      buildColumns(nav, fresh.activeRoute(), fresh.ROUTE_COLUMNS);
      buildPreferences(nav);
    } catch { /* keep the restored drawer rather than blanking it */ }
  });
  window.addEventListener('localechange', () => {
    buildColumns(nav, activeRoute());
    buildPreferences(nav);
    nav.setAttribute('aria-label', t('nav.primary'));
    backdrop.setAttribute('aria-label', t('nav.dismiss'));
    toggle.setAttribute('aria-label', document.body.hasAttribute('data-nav-open') ? t('nav.close') : t('nav.open'));
  });
}
