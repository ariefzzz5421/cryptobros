/* Page transitions — the fallback half of the site's route transitions.
 *
 * Browsers with cross-document View Transitions animate navigations
 * themselves once the stylesheet opts in (@view-transition in style.css),
 * and this module deliberately stays out of their way: intercepting the
 * click and fading by hand would fight the browser's own snapshots.
 *
 * Everywhere else, eligible same-origin link clicks get a fade-out
 * before the navigation, and the stylesheet's CSS-only enter animation
 * (page-enter, gated to the same non-VT browsers) fades the new page
 * in. Both halves run the Fullstack UI Architect v12 §4 timing —
 * 0.35s, cubic-bezier(0.22, 1, 0.36, 1) — matching the View Transition
 * path. The enter side is a plain CSS keyframe animation, so it always
 * runs to completion on its own — no class removal is ever required to
 * make a page visible, and a script error can never leave a blank page.
 *
 * Failure discipline: the hard-guard timer is armed before anything that
 * could throw, and navigation itself is wrapped so it happens exactly
 * once, fade or no fade. */

const root = document.documentElement;
const FADE_MS = 350;
const HARD_GUARD_MS = 800;

const reducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* The stylesheet makes the same support call for the enter animation:
   view-transition-name is only a meaningful property where the View
   Transitions machinery exists. */
const viewTransitionsSupported = () =>
  typeof CSS !== 'undefined'
  && typeof CSS.supports === 'function'
  && CSS.supports('view-transition-name: none');

function clearLeaveState() {
  root.classList.remove('page-leaving');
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
  /* A bfcache restore must never come back to a faded page: the class is
     dropped on the way out and again when a persisted page is shown. */
  window.addEventListener('pagehide', clearLeaveState);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) clearLeaveState();
  });

  if (viewTransitionsSupported()) return;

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
    try {
      root.classList.add('page-leaving');
      setTimeout(go, FADE_MS);
    } catch {
      go();
    }
  });
}
