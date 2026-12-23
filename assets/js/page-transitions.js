/* Page transitions — the fallback half of the site's route transitions.
 *
 * Browsers whose engines run cross-document View Transitions
 * (Chromium 126+, Safari 26+) animate navigations themselves from the
 * stylesheet's @view-transition opt-in, and this module deliberately
 * stays out of their way there.
 *
 * Eligible same-origin link clicks show the Logo Matrix route loader;
 * everywhere else, the destination also gets a CSS enter animation.
 * The destination's enter state is set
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

import {
  ensureBrandMotionStyles,
  showRouteLoader,
  hideRouteLoader,
  removeRouteLoader,
} from './brand-motion.js';

const root = document.documentElement;
const EXIT_MS = 140;
const HARD_GUARD_MS = 800;
const NAV_FLAG_KEY = 'cb-pt';
const ROUTE_LOADER_KEY = 'cb-route-loading';
const ROUTE_LOADER_MIN_MS = 560;
const ROUTE_LOADER_MAX_MS = 1800;
const ROUTE_LOADER_SOURCE_FAILSAFE_MS = 6000;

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

function markRouteLoaderStart() {
  const startedAt = Date.now();
  try { window.sessionStorage.setItem(ROUTE_LOADER_KEY, String(startedAt)); } catch { /* ignore */ }
  showRouteLoader();
  /* If navigation is cancelled or the destination never commits, the source
     page must not stay trapped behind the loader. A committed navigation
     unloads this document and its timers with it. */
  window.setTimeout(hideRouteLoader, ROUTE_LOADER_SOURCE_FAILSAFE_MS);
  return startedAt;
}

function initArrivalRouteLoader() {
  let raw = null;
  try {
    raw = window.sessionStorage.getItem(ROUTE_LOADER_KEY);
    if (raw) window.sessionStorage.removeItem(ROUTE_LOADER_KEY);
  } catch { /* storage can be disabled */ }

  if (!raw || reducedMotion()) {
    root.classList.remove('cb-route-pending');
    return;
  }

  const parsed = Number(raw);
  const startedAt = parsed === 1 ? Date.now() : parsed;
  if (!Number.isFinite(startedAt) || Date.now() - startedAt > 10000) {
    root.classList.remove('cb-route-pending');
    return;
  }

  showRouteLoader({ arrival: true });

  let hideScheduled = false;
  const scheduleHide = () => {
    if (hideScheduled) return;
    hideScheduled = true;
    const remaining = Math.max(0, ROUTE_LOADER_MIN_MS - (Date.now() - startedAt));
    window.setTimeout(hideRouteLoader, remaining);
  };

  /* DOMContentLoaded is the right release point: the routed page is parsed
     and usable even if a slow image or font keeps window load pending. The
     old window-load gate could hold a black loader for up to four seconds. */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      window.requestAnimationFrame(scheduleHide);
    }, { once: true });
  } else {
    window.requestAnimationFrame(scheduleHide);
  }
  window.setTimeout(hideRouteLoader, ROUTE_LOADER_MAX_MS);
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
  ensureBrandMotionStyles();

  /* A bfcache restore must never come back to a faded page, a stale
     progress bar, or a route loader frozen over the restored document. */
  window.addEventListener('pagehide', () => {
    clearLeaveState();
    removeBar();
  });
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    clearLeaveState();
    removeBar();
    removeRouteLoader();
    try { window.sessionStorage.removeItem(ROUTE_LOADER_KEY); } catch { /* ignore */ }
  });

  initArrivalRouteLoader();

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
      markRouteLoaderStart();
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
    } catch {
      /* destination simply skips its enter animation */
    }
    try {
      markRouteLoaderStart();
      setTimeout(go, EXIT_MS);
    } catch {
      go();
    }
  });
}
