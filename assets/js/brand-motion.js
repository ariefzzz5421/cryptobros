const INTRO_KEY = 'cryptobros-intro-seen';
const INTRO_MS = 1300;
const FAILSAFE_MS = 2200;
const BRAND_MOTION_CSS = '/assets/css/brand-motion.css?v=20261224a';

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
export function logoMatrixMarkup(label = 'Loading', variant = 'page') {
  const v = ['page','chart','inline','micro'].includes(variant) ? variant : 'page';
  return `<span class="cb-matrix-loader" role="status" aria-label="${escapeAttribute(label)}"><span class="cb-logo-matrix cb-logo-matrix--${v}" aria-hidden="true">${'<span></span>'.repeat(9)}</span></span>`;
}
export const metricMatrixSlot = (label='Loading') => `<span class="cb-metric-slot">${logoMatrixMarkup(label,'inline')}</span>`;
export const chartLoadingFrame = (label='Loading chart') => `<div class="cb-chart-frame panel-loading">${logoMatrixMarkup(label,'chart')}</div>`;
export const syncPill = () => `<span class="cb-sync-pill">${logoMatrixMarkup('Syncing','micro')}syncing</span>`;
export const inlineErrorState = (message='Unavailable') => `<div class="cb-inline-error" role="alert"><span>${escapeAttribute(message)}</span><button type="button" onclick="location.reload()">Retry</button></div>`;
export const isAbortLike = (e) => e?.name==='AbortError' || /Load failed|Failed to fetch/i.test(String(e?.message||e||''));
let activeFetches=0;
export function installGlobalFetchProgress(){
  if (window.__cbFetchProgress || !window.fetch) return; window.__cbFetchProgress=true;
  const orig=window.fetch.bind(window);
  window.fetch=async (...args)=>{ activeFetches++; let bar=document.querySelector('.cb-fetch-bar');
    if(!bar){bar=document.createElement('span');bar.className='cb-fetch-bar';document.body?.append(bar);}
    bar.classList.remove('is-done');bar.classList.add('is-active');
    try{return await orig(...args);}finally{activeFetches=Math.max(0,activeFetches-1);
      if(!activeFetches){bar.classList.remove('is-active');bar.classList.add('is-done');setTimeout(()=>bar.classList.remove('is-done'),250);}}};
}
if (typeof window!=='undefined') installGlobalFetchProgress();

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
    /* Scoped route loading: hairline + Official Logo Matrix 3x3 in the
       content area only. The navbar stays mounted and visible; this is
       never a full-screen splash (that is the once-per-session intro). */
    loader.innerHTML = '<span class="cb-route-bar"></span>'
      + '<div class="cb-route-matrix">' + logoMatrixMarkup('Loading page') + '</div>';
    document.body.append(loader);
  }

  loader.classList.toggle('is-arrival', arrival);
  loader.classList.remove('is-leaving');
  /* Visible in the same frame the content hides: a rAF-deferred fade-in
     painted one blank ambient frame between click and loader. */
  loader.classList.add('is-visible');
  return loader;
}

export function hideRouteLoader() {
  if (routeLoaderHideTimer) { window.clearTimeout(routeLoaderHideTimer); routeLoaderHideTimer = null; }
  const loader = document.querySelector('.cb-route-loader');
  /* Reveal the page first, then crossfade the loader out over it so
     route changes never pop or flash a blank frame. The static loader
     is display:none without cb-route-pending, so unmark it first or it
     would vanish instantly instead of crossfading. */
  loader?.removeAttribute('data-route-loader-static');
  document.documentElement.classList.remove('cb-route-pending');
  if (!loader) return;
  loader.classList.add('is-leaving');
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
