const INTRO_KEY = 'cryptobros-intro-seen';
const INTRO_MS = 1300;
const FAILSAFE_MS = 2200;
const BRAND_MOTION_CSS = '/assets/css/brand-motion.css?v=20261223l';

let routeLoaderHideTimer = null;

function escapeAttribute(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

/* The label is accessible status text only. The visible loader is the
   Logo Matrix itself, with no “Loading” word under it. */
export function logoMatrixMarkup(label = 'Loading') {
  return `<span class="cb-matrix-loader" role="status" aria-label="${escapeAttribute(label)}"><span class="cb-logo-matrix" aria-hidden="true">${'<span></span>'.repeat(9)}</span></span>`;
}

/* Route pages receive this stylesheet in the production build. Loading it
   as soon as page transitions initialise also covers source/dev pages, so
   the first route click never paints an unstyled loader while CSS arrives. */
export function ensureBrandMotionStyles() {
  if (document.querySelector('link[href*="/assets/css/brand-motion.css"]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = BRAND_MOTION_CSS;
  document.head.append(link);
}

export function showRouteLoader({ arrival = false } = {}) {
  ensureBrandMotionStyles();
  /* Content area only: navbar/header stays visible and anchored. */
  document.documentElement.classList.add('cb-route-pending');
  if (routeLoaderHideTimer) {
    window.clearTimeout(routeLoaderHideTimer);
    routeLoaderHideTimer = null;
  }

  let loader = document.querySelector('.cb-route-loader');
  if (!loader) {
    loader = document.createElement('div');
    loader.className = 'cb-route-loader';
    loader.setAttribute('aria-hidden', 'true');
    /* Scoped route loading: hairline + layout-matched skeleton in the
       content area only. The navbar stays mounted and visible; this is
       never a full-screen splash (that is the once-per-session intro). */
    loader.innerHTML = '<span class="cb-route-bar"></span>'
      + '<div class="cb-route-skeleton">'
      + '<span class="cb-skel cb-skel-title"></span>'
      + '<span class="cb-skel cb-skel-line"></span>'
      + '<div class="cb-skel-grid">'
      + '<span class="cb-skel cb-skel-card"></span>'.repeat(4)
      + '</div><span class="cb-skel cb-skel-panel"></span></div>';
    document.body.append(loader);
  }

  loader.classList.toggle('is-arrival', arrival);
  loader.classList.remove('is-leaving');
  return loader;
}

export function hideRouteLoader() {
  if (routeLoaderHideTimer) { window.clearTimeout(routeLoaderHideTimer); routeLoaderHideTimer = null; }
  document.querySelector('.cb-route-loader')?.remove();
  document.documentElement.classList.remove('cb-route-pending');
}

export function removeRouteLoader() {
  if (routeLoaderHideTimer) {
    window.clearTimeout(routeLoaderHideTimer);
    routeLoaderHideTimer = null;
  }
  document.documentElement.classList.remove('cb-route-pending');
  document.querySelector('.cb-route-loader')?.remove();
}

function initIntro() {
  const root = document.documentElement;
  const intro = document.querySelector('.cb-intro');
  if (!intro || !root.classList.contains('cb-intro-pending')) {
    intro?.remove();
    return;
  }
  try { sessionStorage.setItem(INTRO_KEY, '1'); } catch { /* private mode */ }
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    intro.classList.add('is-leaving');
    window.setTimeout(() => {
      intro.remove();
      root.classList.remove('cb-intro-pending');
    }, 300);
  };
  window.setTimeout(finish, INTRO_MS);
  window.setTimeout(finish, FAILSAFE_MS);
}

if (document.querySelector('.cb-intro')) initIntro();
