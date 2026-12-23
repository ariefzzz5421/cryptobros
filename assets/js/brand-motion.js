const INTRO_KEY = 'cryptobros-intro-seen';
const INTRO_MS = 1300;
const FAILSAFE_MS = 2200;

export function logoMatrixMarkup(label = 'Loading') {
  return `<span class="cb-matrix-loader" role="status" aria-label="${label}"><span class="cb-logo-matrix" aria-hidden="true">${'<span></span>'.repeat(9)}</span><span>${label}</span></span>`;
}

export function showRouteLoader() {
  if (document.querySelector('.cb-route-loader')) return;
  if (!document.querySelector('link[href="/assets/css/brand-motion.css"]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/assets/css/brand-motion.css';
    document.head.append(link);
  }
  const loader = document.createElement('div');
  loader.className = 'cb-route-loader';
  loader.innerHTML = logoMatrixMarkup('Loading');
  document.body.append(loader);
}

export function hideRouteLoader() {
  const loader = document.querySelector('.cb-route-loader');
  if (!loader) return;
  loader.classList.add('is-leaving');
  window.setTimeout(() => loader.remove(), 240);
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
