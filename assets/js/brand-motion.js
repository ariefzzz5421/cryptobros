const INTRO_KEY = 'cryptobros-intro-seen';
const INTRO_MS = 1300;
const FAILSAFE_MS = 2200;
const BRAND_MOTION_CSS = '/assets/css/brand-motion.css';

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
  if (document.querySelector(`link[href="${BRAND_MOTION_CSS}"]`)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = BRAND_MOTION_CSS;
  document.head.append(link);
}

export function showRouteLoader({ arrival = false } = {}) {
  ensureBrandMotionStyles();
  /* Hide header/main/footer immediately; only the loader may paint. */
  document.documentElement.classList.add('cb-route-pending');
  if (routeLoaderHideTimer) {
    window.clearTimeout(routeLoaderHideTimer);
    routeLoaderHideTimer = null;
  }

  let loader = document.querySelector('.cb-route-loader');
  if (!loader) {
    loader = document.createElement('div');
    loader.className = 'cb-route-loader';
    loader.innerHTML = logoMatrixMarkup('Loading');
    document.body.append(loader);
  }

  loader.classList.toggle('is-arrival', arrival);
  loader.classList.remove('is-leaving');
  return loader;
}

export function hideRouteLoader() {
  const loader = document.querySelector('.cb-route-loader');
  document.documentElement.classList.remove('cb-route-pending');
  if (!loader || loader.classList.contains('is-leaving')) return;

  loader.classList.add('is-leaving');
  if (routeLoaderHideTimer) window.clearTimeout(routeLoaderHideTimer);
  routeLoaderHideTimer = window.setTimeout(() => {
    loader.remove();
    routeLoaderHideTimer = null;
  }, 240);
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
