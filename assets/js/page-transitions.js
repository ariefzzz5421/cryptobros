/* Page transitions — the fallback half of the site's route transitions.
 *
 * Browsers whose engines run cross-document View Transitions
 * (Chromium 126+, Safari 26+) animate navigations themselves from the
 * stylesheet's @view-transition opt-in, and this module deliberately
 * stays out of their way there.
 *
 * Everywhere else, eligible same-origin link clicks get a short fade-
 * out, a slim progress bar across the load gap, and a CSS enter
 * animation on the destination. The destination's enter state is set
 * BEFORE first paint: the click handler flags the navigation in
 * sessionStorage, and a one-line inline script in every page's <head>
 * turns the flag into html.pt-enter while the document is still
 * parsing — the new page is never painted visible and then hidden.
 * The flag is only ever set on this fallback path, so the two
 * mechanisms can never double-animate.
 *
 * The motion is opacity + a small translateY only. An earlier version
 * also animated a full-page blur(4px); a filter over a whole-viewport
 * snapshot is the most expensive frame a phone GPU can be handed and
 * it read as a stutter, so the blur is gone for good.
 *
 * Failure discipline: the hard-guard timer is armed before anything
 * that could throw, and navigation itself is wrapped so it happens
 * exactly once, fade or no fade. */

import { showRouteLoader, hideRouteLoader } from './brand-motion.js';

const root = document.documentElement;
const EXIT_MS = 140;
const HARD_GUARD_MS = 800;
const NAV_FLAG_KEY = 'cb-pt';
const ROUTE_LOADER_KEY = 'cb-route-loading';

const reducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Cross-document transitions are what the @view-transition opt-in
   drives, and CSS.supports('view-transition-name: none') is NOT a
   proxy for them: the property exists wherever the same-document
   machinery does (Safari 18+, Firefox 144+), while cross-document
   navigation transitions only shipped in Chromium 126+ and
   Safari 26+. Gating on the property alone left iOS Safari 18–25
   with no transition at all — the fallback returned early AND the
   stylesheet suppressed its enter animation. Gate on the engines
   that actually run cross-document transitions instead. */
function crossDocumentVTSupported() {
  if (typeof CSS === 'undefined' || typeof CSS.supports !== 'function') return false;
  if (!CSS.supports('view-transition-name: none')) return false;
  const ua = window.navigator.userAgent || '';
  const chromium = /(?:Chrome|Chromium)\/(\d+)/.exec(ua);
  if (chromium) return Number(chromium[1]) >= 126;
  /* Every iOS browser is WebKit under the hood, so the Version/
     token (the Safari release) is the deciding signal there too. */
  const webkit = /Version\/(\d+)/.exec(ua);
  if (webkit && ua.includes('Safari/')) return Number(webkit[1]) >= 26;
  return false;
}

function clearLeaveState() {
  root.classList.remove('page-leaving');
}

/* ---------------- Progress bar ----------------
   A 2px brand bar (.pt-bar in style.css) that trickles on the source
   page from the click and completes on the destination, so a slow
   document load reads as one continuous glide instead of a dead
   pause between two fades. */

let bar = null;
let barTimers = [];

function clearBarTimers() {
  barTimers.forEach((timer) => clearTimeout(timer));
  barTimers = [];
}

function ensureBar() {
  if (bar && bar.isConnected) return bar;
  bar = document.createElement('div');
  bar.className = 'pt-bar';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);
  return bar;
}

function setBar(widthPercent, durationMs) {
  const el = ensureBar();
  el.style.transition = durationMs > 0
    ? `width ${durationMs}ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease`
    : 'none';
  el.style.width = `${widthPercent}%`;
}

function startBar() {
  clearBarTimers();
  const el = ensureBar();
  el.style.opacity = '1';
  setBar(0, 0);
  void el.offsetWidth; /* settle the 0% start before the trickle runs */
  setBar(42, 180);
  barTimers.push(setTimeout(() => setBar(68, 700), 190));
  barTimers.push(setTimeout(() => setBar(84, 1600), 900));
}

function completeBar() {
  clearBarTimers();
  const el = ensureBar();
  el.style.opacity = '1';
  setBar(84, 0);
  void el.offsetWidth;
  setBar(100, 240);
  barTimers.push(setTimeout(() => { el.style.opacity = '0'; }, 280));
  barTimers.push(setTimeout(() => {
    el.remove();
    if (bar === el) bar = null;
  }, 560));
}

function removeBar() {
  clearBarTimers();
  if (bar) {
    bar.remove();
    bar = null;
  }
}

function eligibleUrl(anchor) {
  if (!anchor || anchor.hasAttribute('download')) return null;
  if (anchor.target && anchor.target !== '_self') return null;
  if (anchor.hasAttribute('data-no-transition')) return null;
  let url;
  try {
    url = new URL(anchor.href, window.location.href);
  } catch {
    return null;
  }
  if (url.origin !== window.location.origin) return null;
  /* Same path + query means an in-page anchor jump (or a self link):
     the browser's native handling is the right behaviour there. */
  if (url.pathname === window.location.pathname && url.search === window.location.search) {
    return null;
  }
  return url;
}

export function initPageTransitions() {
  /* A bfcache restore must never come back to a faded page or a stale
     progress bar: both are dropped on the way out and again when a
     persisted page is shown. */
  window.addEventListener('pagehide', () => {
    clearLeaveState();
    removeBar();
  });
  try {
    if (window.sessionStorage.getItem(ROUTE_LOADER_KEY)) {
      window.sessionStorage.removeItem(ROUTE_LOADER_KEY);
      showRouteLoader();
      if (document.readyState === 'complete') hideRouteLoader();
      else window.addEventListener('load', hideRouteLoader, { once: true });
      window.setTimeout(hideRouteLoader, 4000);
    }
  } catch { /* storage can be disabled */ }
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      clearLeaveState();
      removeBar();
    }
  });

  /* Arrived via the fallback: the inline head script has already put
     this page into its enter state (html.pt-enter) before first
     paint, so all that remains is the progress bar's completion leg. */
  if (root.classList.contains('pt-enter') && !reducedMotion()) {
    completeBar();
  }

  if (crossDocumentVTSupported()) {
    document.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || reducedMotion()) return;
      const anchor = event.target?.closest?.('a[href]');
      if (!eligibleUrl(anchor)) return;
      try { window.sessionStorage.setItem(ROUTE_LOADER_KEY, '1'); } catch { /* ignore */ }
      showRouteLoader();
    });
    return;
  }

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented) return;
    if (event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (reducedMotion()) return;
    const anchor = event.target?.closest?.('a[href]');
    const url = eligibleUrl(anchor);
    if (!url) return;

    event.preventDefault();
    let navigated = false;
    const go = () => {
      if (navigated) return;
      navigated = true;
      window.location.href = url.href;
    };
    /* Armed first, so navigation is guaranteed even if the fade throws. */
    setTimeout(go, HARD_GUARD_MS);
    /* Flag the arrival for the destination's head script. A storage
       failure (private mode, quotas) only costs the enter animation —
       navigation proceeds either way. */
    try {
      window.sessionStorage.setItem(NAV_FLAG_KEY, String(Date.now()));
      window.sessionStorage.setItem(ROUTE_LOADER_KEY, '1');
    } catch {
      /* destination simply skips its enter animation */
    }
    try {
      showRouteLoader();
      startBar();
      root.classList.add('page-leaving');
      setTimeout(go, EXIT_MS);
    } catch {
      go();
    }
  });
}
