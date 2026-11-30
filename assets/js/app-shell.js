/* Shared route shell.
   Navigation lives in a drawer opened by the three-line button that sits in
   the header. Every page keeps an empty <nav class="primary-nav">; the shell
   fills it from routes.js so a new route appears site-wide at once. The
   drawer's last section is Settings: the theme toggle and the language
   rows, which used to sit in the header, live here now. */

import { ROUTE_COLUMNS, activeRoute } from './routes.js';
import { t, mountLanguageSettings } from './i18n.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

/* Readiness reported in words as well as by the dot's colour, so the state is
   not carried by colour alone. Keys match the classes setStatus() already
   writes, and every page keeps its own setStatus() untouched. */
const STATUS_STATE = {
  ok: 'Ready',
  busy: 'Partial',
  err: 'Error',
  '': 'Loading',
};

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

/* The launcher and drawer sit under the header, whose height differs between
   pages that carry a status bar and those that do not. Measuring beats
   hard-coding it. */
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

function buildColumns(nav, current) {
  const columns = document.createElement('div');
  columns.className = 'nav-columns';

  for (const column of ROUTE_COLUMNS) {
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
        '/': 'route.dashboard', '/maps/': 'route.maps', '/globe/': 'route.globe', '/sentiment/': 'route.sentiment',
        '/heatmap/': 'route.heatmap',
        '/projects/': 'route.projects',
        '/launchpads/': 'route.launchpads', '/cases/': 'route.cases', '/airdrops/': 'route.airdrops',
        '/neobank/': 'route.neobank', '/2026-memecoins/': 'route.breakouts',
        '/nft/': 'route.nft', '/nft-2026/': 'route.nft2026',
      })[route.href];
      label.textContent = t(routeKey, route.label);
      copy.append(label);
      link.append(routeIcon(route.icon), copy);
      section.append(link);
    }
    columns.append(section);
  }

  nav.replaceChildren(columns);
}

/* The sun/moon glyph the theme toggle carries — the same artwork theme.js
   paints into the static pages' toggles; the sidebar toggle is built after
   theme.js has run its pass, so it brings its own copy. */
const THEME_GLYPH = `<svg class="theme-glyph" viewBox="0 0 24 24" aria-hidden="true">
  <circle class="theme-glyph-sun" cx="12" cy="12" r="4"></circle>
  <path class="theme-glyph-rays" d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42"></path>
  <path class="theme-glyph-moon" d="M20.2 15.2A8.2 8.2 0 0 1 8.8 3.8a8.5 8.5 0 1 0 11.4 11.4Z"></path>
</svg>`;

/* Settings section at the foot of the drawer: a theme row (the toggle is a
   plain [data-theme-toggle] button, so theme.js's delegated click handler,
   icon pass and aria-label sync all keep working on it) and the language
   rows mounted by i18n.js. Rebuilt on localechange like the columns. */
function buildSettings(nav) {
  nav.querySelector('.nav-settings')?.remove();
  const section = document.createElement('section');
  section.className = 'nav-settings';

  const heading = document.createElement('h2');
  heading.className = 'nav-column-title';
  heading.textContent = t('settings.title');
  section.append(heading);

  const themeRow = document.createElement('div');
  themeRow.className = 'nav-setting-row';
  const themeLabel = document.createElement('span');
  themeLabel.className = 'nav-setting-label';
  themeLabel.textContent = t('settings.theme');
  const toggle = document.createElement('button');
  toggle.className = 'theme-toggle';
  toggle.type = 'button';
  toggle.dataset.themeToggle = '';
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  const toggleLabel = t(next === 'light' ? 'theme.light' : 'theme.dark');
  toggle.setAttribute('aria-label', toggleLabel);
  toggle.setAttribute('title', toggleLabel);
  toggle.innerHTML = THEME_GLYPH;
  themeRow.append(themeLabel, toggle);
  section.append(themeRow);

  const languageRow = document.createElement('div');
  languageRow.className = 'nav-setting-row';
  const languageLabel = document.createElement('span');
  languageLabel.className = 'nav-setting-label';
  languageLabel.textContent = t('language.label');
  languageRow.append(languageLabel);
  section.append(languageRow);

  const options = document.createElement('div');
  options.className = 'nav-language-options';
  section.append(options);
  mountLanguageSettings(options);

  nav.append(section);
}

/* The readiness line used to sit under the brand, where it cost about 30px of
   a phone's first screen on every route. It belongs with provenance, so the
   shell moves the page's existing .status-bar into the footer instead of each
   page duplicating footer markup. Pages keep writing to #statusDot and
   #statusText exactly as before — the node simply lives somewhere else.

   The footer slot is created before the move and carries the row's height, so
   relocating the bar does not shift the layout on load. */
export function initSiteStatus() {
  const bar = document.querySelector('.status-bar');
  const foot = document.querySelector('.site-foot');
  if (!bar || !foot) return;
  if (bar.closest('.site-foot')) return;

  const slot = document.createElement('div');
  slot.className = 'site-foot-status';
  /* The standard foot bar (brand + WIB clock) stays the footer's last row;
     the relocated status line takes the slot just above it. */
  const footBar = foot.querySelector('.foot-bar');
  if (footBar) foot.insertBefore(slot, footBar);
  else foot.append(slot);

  bar.classList.remove('wrap');
  slot.append(bar);

  const dot = bar.querySelector('.dot');
  if (!dot) return;

  /* One label element, kept in step with the dot's class by an observer, so a
     page that swaps the class through its own setStatus() stays described. */
  let label = bar.querySelector('.status-state');
  if (!label) {
    label = document.createElement('span');
    label.className = 'status-state';
    dot.after(label);
  }
  const sync = () => {
    const kind = ['ok', 'busy', 'err'].find((name) => dot.classList.contains(name)) || '';
    const text = STATUS_STATE[kind];
    label.textContent = text;
    bar.setAttribute('role', 'status');
    dot.setAttribute('aria-hidden', 'true');
  };
  sync();
  new MutationObserver(sync).observe(dot, { attributes: true, attributeFilter: ['class'] });
}

export function initAppShell() {
  const nav = document.querySelector('.primary-nav');
  if (!nav) return;

  nav.id ||= 'primaryNavigation';
  nav.setAttribute('aria-label', t('nav.primary'));
  buildColumns(nav, activeRoute());
  buildSettings(nav);
  const brand = document.querySelector('.brand');
  const brandTitle = brand?.querySelector('h1');
  const brandMark = brand?.querySelector('.brand-mark');
  if (brandTitle) brandTitle.textContent = 'Crypto Bros';
  if (brandMark) {
    brandMark.src = '/assets/img/brand/crypto-bros-hex.svg';
    brandMark.alt = 'Crypto Bros';
  }
  initSiteStatus();
  trackHeaderHeight();
  /* The drawer is fixed to the viewport, so it is moved out of the header to
     stay clear of any ancestor that would become its containing block. */
  if (nav.parentElement !== document.body) document.body.append(nav);

  document.querySelectorAll('.nav-toggle').forEach((old) => old.remove());
  const toggle = document.querySelector('.nav-launcher') || buildLauncher(nav.id);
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
    if (event.key === 'Escape' && document.body.hasAttribute('data-nav-open')) {
      setOpen(false, { returnFocus: true });
    }
  });
  window.addEventListener('localechange', () => {
    buildColumns(nav, activeRoute());
    buildSettings(nav);
    nav.setAttribute('aria-label', t('nav.primary'));
    backdrop.setAttribute('aria-label', t('nav.dismiss'));
    toggle.setAttribute('aria-label', document.body.hasAttribute('data-nav-open') ? t('nav.close') : t('nav.open'));
  });
}
