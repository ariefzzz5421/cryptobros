/* Shared route shell.
   Navigation lives in a drawer opened by the three-line button that sits in
   the header. Every page keeps an empty <nav class="primary-nav">; the shell
   fills it from routes.js so a new route appears site-wide at once. The
   drawer's last section is a Settings disclosure button: the theme
   toggle and the language rows, which used to sit in the header, live
   inside its collapsible panel. */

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
        '/launchpads/': 'route.launchpads', '/cases/': 'route.cases', '/airdrops/': 'route.airdrops',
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

  nav.replaceChildren(columns);
}

/* Gear + chevron for the settings disclosure button, stroked like the
   route icons. */
const SETTINGS_GEAR = `<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path>
  <circle cx="12" cy="12" r="3"></circle>
</svg>`;
const SETTINGS_CHEVRON = `<svg class="nav-settings-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg>`;

/* One switch for the settings disclosure: flips the button's
   aria-expanded, the section's open class (which the CSS animates) and
   the panel's inert state, so a collapsed panel is unreachable by
   keyboard or pointer. */
function setSettingsOpen(section, open) {
  const toggle = section.querySelector('.nav-settings-toggle');
  const panel = section.querySelector('.nav-settings-panel');
  if (!toggle || !panel) return;
  toggle.setAttribute('aria-expanded', String(open));
  section.classList.toggle('is-open', open);
  if ('inert' in panel) panel.inert = !open;
}

/* The sun/moon glyph the theme toggle carries — the same artwork theme.js
   paints into the static pages' toggles; the sidebar toggle is built after
   theme.js has run its pass, so it brings its own copy. */
const THEME_GLYPH = `<svg class="theme-glyph" viewBox="0 0 24 24" aria-hidden="true">
  <circle class="theme-glyph-sun" cx="12" cy="12" r="4"></circle>
  <path class="theme-glyph-rays" d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42"></path>
  <path class="theme-glyph-moon" d="M20.2 15.2A8.2 8.2 0 0 1 8.8 3.8a8.5 8.5 0 1 0 11.4 11.4Z"></path>
</svg>`;

/* Settings section at the foot of the drawer: one disclosure button —
   gear icon, the settings.title label, a chevron — over a collapsible
   panel holding exactly what used to sit expanded here: a theme row (the
   toggle is a plain [data-theme-toggle] button, so theme.js's delegated
   click handler, icon pass and aria-label sync all keep working on it)
   and the language rows mounted by i18n.js. The panel starts collapsed
   on every build — page load and the localechange rebuild alike — and
   closing the drawer collapses it again (see setOpen), so the drawer
   always opens tidy. Rebuilt on localechange like the columns. */
function buildSettings(nav) {
  nav.querySelector('.nav-settings')?.remove();
  const section = document.createElement('section');
  section.className = 'nav-settings';

  const toggle = document.createElement('button');
  toggle.className = 'nav-settings-toggle';
  toggle.type = 'button';
  toggle.id = 'navSettingsToggle';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', 'navSettingsPanel');
  toggle.innerHTML = SETTINGS_GEAR;
  const toggleLabel = document.createElement('span');
  toggleLabel.className = 'nav-settings-toggle-label';
  toggleLabel.textContent = t('settings.title');
  toggle.append(toggleLabel);
  toggle.insertAdjacentHTML('beforeend', SETTINGS_CHEVRON);
  section.append(toggle);

  const panel = document.createElement('div');
  panel.className = 'nav-settings-panel';
  panel.id = 'navSettingsPanel';
  panel.setAttribute('role', 'region');
  panel.setAttribute('aria-labelledby', 'navSettingsToggle');
  const inner = document.createElement('div');
  inner.className = 'nav-settings-panel-inner';
  panel.append(inner);
  section.append(panel);

  const themeRow = document.createElement('div');
  themeRow.className = 'nav-setting-row';
  const themeLabel = document.createElement('span');
  themeLabel.className = 'nav-setting-label';
  themeLabel.textContent = t('settings.theme');
  const themeToggle = document.createElement('button');
  themeToggle.className = 'theme-toggle';
  themeToggle.type = 'button';
  themeToggle.dataset.themeToggle = '';
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  const themeToggleLabel = t(next === 'light' ? 'theme.light' : 'theme.dark');
  themeToggle.setAttribute('aria-label', themeToggleLabel);
  themeToggle.setAttribute('title', themeToggleLabel);
  themeToggle.innerHTML = THEME_GLYPH;
  themeRow.append(themeLabel, themeToggle);
  inner.append(themeRow);

  const languageRow = document.createElement('div');
  languageRow.className = 'nav-setting-row';
  const languageLabel = document.createElement('span');
  languageLabel.className = 'nav-setting-label';
  languageLabel.textContent = t('language.label');
  languageRow.append(languageLabel);
  inner.append(languageRow);

  const options = document.createElement('div');
  options.className = 'nav-language-options';
  inner.append(options);
  mountLanguageSettings(options);

  toggle.addEventListener('click', () => {
    setSettingsOpen(section, toggle.getAttribute('aria-expanded') !== 'true');
  });
  setSettingsOpen(section, false);

  nav.append(section);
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
    /* The settings panel never outlives the drawer: closing the drawer
       collapses it, so the next open starts tidy. */
    if (!open) {
      const settings = nav.querySelector('.nav-settings');
      if (settings) setSettingsOpen(settings, false);
    }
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
      buildSettings(nav);
    } catch { /* keep the restored drawer rather than blanking it */ }
  });
  window.addEventListener('localechange', () => {
    buildColumns(nav, activeRoute());
    buildSettings(nav);
    nav.setAttribute('aria-label', t('nav.primary'));
    backdrop.setAttribute('aria-label', t('nav.dismiss'));
    toggle.setAttribute('aria-label', document.body.hasAttribute('data-nav-open') ? t('nav.close') : t('nav.open'));
  });
}
