import { refreshPalette } from './utils.js';
import { initMotion } from './motion.js';
import { initPageTransitions } from './page-transitions.js?v=20261224a';
import { initAppShell } from './app-shell.js?v=20261224a';
import { hydrateSourceLinks } from './source-brands.js';
import { initI18n, t } from './i18n.js';
import { initUiUpgrades } from './ui-upgrades.js?v=20261224a';
import { initFootClock } from './foot-clock.js';

const STORAGE_KEY = 'heatmap-volume-theme';
const root = document.documentElement;
const media = window.matchMedia('(prefers-color-scheme: light)');

function savedTheme() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

function themeIcon() {
  return `<svg class="theme-glyph" viewBox="0 0 24 24" aria-hidden="true">
    <circle class="theme-glyph-sun" cx="12" cy="12" r="4"></circle>
    <path class="theme-glyph-rays" d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42"></path>
    <path class="theme-glyph-moon" d="M20.2 15.2A8.2 8.2 0 0 1 8.8 3.8a8.5 8.5 0 1 0 11.4 11.4Z"></path>
  </svg>`;
}

function ensureThemeIcons() {
  document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
    button.replaceChildren();
    button.insertAdjacentHTML('afterbegin', themeIcon());
  });
}

function commitTheme(theme, persist = false) {
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  if (persist) {
    try { localStorage.setItem(STORAGE_KEY, theme); } catch { /* storage can be disabled */ }
  }

  document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
    const next = theme === 'dark' ? 'light' : 'dark';
    const label = t(next === 'light' ? 'theme.light' : 'theme.dark');
    button.setAttribute('aria-label', label);
    button.setAttribute('title', label);
  });
  /* Sidebar Light/Dark columns: exactly the active theme is pressed. */
  document.querySelectorAll('[data-theme-choice]').forEach((button) => {
    const active = button.dataset.themeChoice === theme;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });

  requestAnimationFrame(() => {
    refreshPalette();
    window.dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
    window.dispatchEvent(new Event('resize'));
  });
}

let themeRevealBusy = false;
function applyTheme(theme, persist = false, originButton = null) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!originButton || reduced || themeRevealBusy || theme === root.dataset.theme) {
    commitTheme(theme, persist);
    return;
  }
  const rect = originButton.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.style.setProperty('--theme-reveal-x', `${x}px`);
  root.style.setProperty('--theme-reveal-y', `${y}px`);
  root.style.setProperty('--theme-reveal-r', `${radius}px`);
  themeRevealBusy = true;
  const done = () => { themeRevealBusy = false; root.classList.remove('theme-circle-reveal'); };
  if (document.startViewTransition) {
    root.classList.add('theme-circle-reveal');
    const transition = document.startViewTransition(() => commitTheme(theme, persist));
    transition.finished.finally(done);
    return;
  }
  // Fallback: expanding circle in the incoming canvas colour, then commit.
  const veil = document.createElement('div');
  veil.className = 'theme-reveal-veil';
  veil.style.background = theme === 'light' ? '#F6F5F1' : '#090B10';
  veil.style.clipPath = `circle(0px at ${x}px ${y}px)`;
  document.body.append(veil);
  requestAnimationFrame(() => {
    veil.style.clipPath = `circle(${radius}px at ${x}px ${y}px)`;
    setTimeout(() => {
      commitTheme(theme, persist);
      veil.style.opacity = '0';
      setTimeout(() => { veil.remove(); done(); }, 180);
    }, 520);
  });
}

applyTheme(savedTheme() || (media.matches ? 'light' : 'dark'));

/* Registered at module scope, before any page script runs, so the click
   interception and the bfcache guard are live from the first paint. */
initPageTransitions();

document.addEventListener('click', (event) => {
  const choice = event.target.closest('[data-theme-choice]');
  if (choice) {
    applyTheme(choice.dataset.themeChoice, true, choice);
    return;
  }
  const button = event.target.closest('[data-theme-toggle]');
  if (!button) return;
  applyTheme(root.dataset.theme === 'dark' ? 'light' : 'dark', true, button);
});

media.addEventListener?.('change', (event) => {
  if (!savedTheme()) applyTheme(event.matches ? 'light' : 'dark');
});

/* Back on every routed page: goes to the actual previous page when the
   visitor arrived from this site, otherwise falls back to the parent
   route (detail pages keep their existing parent href). Homepage has
   no Back. Existing .back-btn/.back-button controls are reused, never
   duplicated; routes without one get the same pill at the top of main. */
function initRouteBack() {
  const path = window.location.pathname;
  if (path === '/' || path === '/index.html') return;
  const main = document.querySelector('main');
  if (!main) return;
  const label = path.startsWith('/2026-memecoins/') ? 'Back' : t('common.back', 'Back');
  /* One standard row as the first child of main on every route, so the
     Back pill lands at the exact same position everywhere. A page-owned
     Back (detail-nav, token topbar, async render) is moved into this
     row — with its breadcrumb / API action kept beside it — instead of
     staying wherever that page's markup happened to put it. */
  let row = main.querySelector(':scope > .route-back-row');
  if (!row) {
    row = document.createElement('div');
    row.className = 'route-back-row';
    main.prepend(row);
  }
  const adopt = (back) => {
    const parent = back.parentElement;
    const extras = parent && parent !== row
      ? [...parent.querySelectorAll(':scope > .breadcrumb, :scope > .api-button')]
      : [];
    row.prepend(back);
    extras.forEach((el) => row.append(el));
    if (parent && parent !== row && !parent.children.length) parent.remove();
    row.classList.toggle('has-actions', !!row.querySelector('.api-button'));
    back.dataset.routeBack = '';
    back.setAttribute('aria-label', label);
    const span = back.querySelector('span');
    if (span) span.textContent = label;
    return back;
  };
  let back = main.querySelector('.back-btn, .back-button');
  if (!back) {
    const parts = path.split('/').filter(Boolean);
    const parent = parts.length > 1 ? `/${parts.slice(0, -1).join('/')}/` : '/';
    back = document.createElement('a');
    back.className = 'back-btn';
    back.href = parent;
    back.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg><span></span>';
    row.append(back);
  }
  adopt(back);
  /* Async detail pages (e.g. Tokenomics) render their own Back after
     this runs. Keep exactly one, in the same standard row: the
     page-owned control replaces the injected pill in place. */
  const dedupe = () => {
    const all = [...main.querySelectorAll('.back-btn, .back-button')];
    if (all.length < 2) return;
    const injected = all.find((el) => el.parentElement === row);
    const keep = all.find((el) => el !== injected) || all[0];
    all.forEach((el) => { if (el !== keep) el.remove(); });
    adopt(keep);
  };
  dedupe();
  new MutationObserver(dedupe).observe(main, { childList: true, subtree: true });
}

document.addEventListener('click', (event) => {
  const back = event.target.closest?.('[data-route-back]');
  if (!back || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  let sameSite = false;
  try { sameSite = !!document.referrer && new URL(document.referrer).origin === window.location.origin; } catch { /* keep fallback */ }
  if (sameSite && window.history.length > 1) {
    event.preventDefault();
    window.history.back();
  }
});

/* Simple bio under the page title on every route: pages that already
   carry a subtitle keep it; where the title stands alone, the page's
   own meta description (first sentence) fills the line — no invented
   copy, and nothing is added when a page has no description. */
function initRouteBio() {
  const path = window.location.pathname;
  if (path === '/' || path === '/index.html') return;
  const main = document.querySelector('main');
  if (!main || main.querySelector('.route-bio')) return;
  const title = main.querySelector('.page-header h1, .hero h1, .compact-route-hero h1, .compact-route-hero h2, .route-hero h1, .route-hero h2, .panel-head h1, .panel-head h2, header h1, h1');
  if (!title) return;
  const next = title.nextElementSibling;
  if (next && next.tagName === 'P' && next.textContent.trim() && next.textContent.trim() !== '—') return;
  const desc = document.querySelector('meta[name="description"]')?.content?.trim();
  if (!desc) return;
  const bio = document.createElement('p');
  bio.className = 'route-bio';
  bio.textContent = desc.split(/(?<=[.!?])\s/)[0].slice(0, 160);
  title.after(bio);
}


/* Founder avatar: official X profile photo where the card already carries a
   verified personal X link; initials stay when there is no photo/handle.
   fallback=false makes a missing photo a real 404, never a generic avatar. */
function initFounderPfps() {
  const reserved = new Set(['home','explore','search','notifications','messages','i','settings','login','signup','share','intent','hashtag']);
  const scan = () => {
    document.querySelectorAll('.founder-card, .founder').forEach((card) => {
      if (card.dataset.pfp) return;
      const avatar = card.querySelector('.founder-avatar, .f-ava');
      if (!avatar) return;
      const link = card.querySelector('a[href^="https://x.com/"]');
      const handle = link?.getAttribute('href')?.match(/^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})(?:[/?#]|$)/)?.[1];
      card.dataset.pfp = '1';
      if (!handle || reserved.has(handle.toLowerCase())) return;
      const img = document.createElement('img');
      img.className = 'founder-pfp';
      img.alt = '';
      img.loading = 'lazy';
      img.referrerPolicy = 'no-referrer';
      img.onerror = () => img.remove();
      img.src = `https://unavatar.io/x/${handle}?fallback=false`;
      avatar.append(img);
    });
  };
  scan();
  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; scan(); });
  }).observe(document.body, { childList: true, subtree: true });
}

/* Timeline brand logos render full-bleed in a 48px squircle; static
   Upcoming pages ship Google favicons at sz=64, too soft at that size.
   Upgrade those to sz=128 (Airdrop rows already request 128). */
function initTimelineLogos() {
  const hideDash = () => document.querySelectorAll('.f-tl-yr').forEach((el) => {
    if (/^[\u2014\u2013-]$/.test(el.textContent.trim())) el.style.display = 'none';
  });
  hideDash();
  if (!window.__fTlDashObs) { window.__fTlDashObs = new MutationObserver(hideDash); window.__fTlDashObs.observe(document.body, { childList: true, subtree: true }); }
  document.querySelectorAll('.f-tl-ico img').forEach((img) => {
    if (img.src.includes('google.com/s2/favicons') && img.src.includes('sz=64')) {
      img.src = img.src.replace('sz=64', 'sz=128');
    }
  });
}

function initSharedUi() {
  ensureThemeIcons();
  applyTheme(root.dataset.theme || 'dark');
  initI18n();
  initAppShell();
  initRouteBack();
  initRouteBio();
  hydrateSourceLinks();
  initMotion();
  initUiUpgrades();
  initFootClock();
  initFounderPfps();
  initTimelineLogos();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initSharedUi);
else initSharedUi();
