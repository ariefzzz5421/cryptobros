import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('Logo Matrix loader has no visible Loading word', () => {
  const js = read('assets/js/brand-motion.js');
  const home = read('index.html');
  assert.match(js, /aria-label="\$\{escapeAttribute\(label\)\}"/);
  assert.doesNotMatch(js, /<span>\$\{label\}<\/span>/);
  assert.doesNotMatch(home, /<span>Loading map geometry…<\/span>/);
});

test('Logo Matrix wave is diagonal and starts mid-cycle', () => {
  const css = read('assets/css/brand-motion.css');
  const delays = [...css.matchAll(/nth-child\((\d)\) \{[^}]*animation-delay: (-?\d+)ms/g)]
    .map((match) => Number(match[2]));
  assert.deepEqual(delays, [0, -90, -180, -90, -180, -270, -180, -270, -360]);
  assert.match(css, /aspect-ratio: 816 \/ 1060/);
  assert.match(css, /html\.cb-route-pending main,[\s\S]*?visibility: hidden !important;/);
  assert.match(css, /html\.cb-route-pending \.market-tape \{/);
  assert.doesNotMatch(css, /cb-route-pending body > \*/);
  assert.match(css, /\.cb-route-loader \{[\s\S]*?top: var\(--head-h/);
  assert.match(css, /\.cb-route-bar \{[\s\S]*?height: 2px;/);
  assert.doesNotMatch(css, /\.cb-skel/);
});

test('route loader lifecycle cannot trap or flash the destination', () => {
  const transitions = read('assets/js/page-transitions.js');
  const brand = read('assets/js/brand-motion.js');
  assert.match(transitions, /ROUTE_LOADER_MIN_MS = 340/);
  assert.match(transitions, /ROUTE_LOADER_MAX_MS = 1800/);
  assert.match(transitions, /DOMContentLoaded/);
  assert.doesNotMatch(transitions, /addEventListener\('load', hideRouteLoader/);
  assert.match(transitions, /event\.persisted[\s\S]*removeRouteLoader\(\)/);
  assert.match(brand, /routeLoaderHideTimer/);
  assert.match(brand, /loader\.classList\.remove\('is-leaving'\)/);
});

test('production build gives every routed page loader CSS and pre-paint gate', () => {
  const build = read('scripts/build.cjs');
  assert.match(build, /injectRouteMotion\(client\)/);
  assert.match(build, /brand-motion\.css/);
  assert.match(build, /cb-route-pending/);
  assert.match(build, /pt-enter/);
});


test('built footer is one compact brand/clock line without source copy', () => {
  const build = read('scripts/build.cjs');
  const css = read('assets/css/style.css');
  assert.match(build, /function normalizeFooters\(directory\)/);
  assert.match(build, /site-foot\(\[\^"\]\*\)/);
  assert.match(css, /\.site-foot > p \{ display: none !important; \}/);
  assert.match(css, /\.site-foot \{[\s\S]*?margin-top: 20px;[\s\S]*?padding-top: 10px;/);
  assert.match(css, /\.foot-bar \{[\s\S]*?flex-wrap: nowrap;[\s\S]*?min-height: 24px;/);
});


test('tokenomics pie logos fit, selection does not navigate, endpoint button below', () => {
  const page = read('tokenomics/index.html');
  assert.match(page, /const fit = 2 \* Math\.min\(ring \* Math\.sin\(half\), R - ring\) - 5/);
  assert.match(page, /Every slice shows its token logo only/);
  assert.match(page, /\.slice\.sel \{ fill: #F59E0B/);
  assert.doesNotMatch(page, /<text x=/);
  assert.match(page, /\(2 \* R \* Math\.sin\(half\)\) \/ \(3 \* half\)/);
  assert.match(page, /id="pie-open-endpoint"/);
  assert.match(page, /Selecting a slice\/chip only selects it/);
  assert.doesNotMatch(page, /const pick = i => \{ const p = PARTS\[i\]; readout\(p\); if \(p\.t\) goDetail/);
});


test('tokenomics detail topbar has Back left and API icon right', () => {
  const page = read('tokenomics/detail/index.html');
  assert.match(page, /class="token-topbar"[\s\S]*class="back-button" href="\/tokenomics\/"/);
  assert.match(page, /back-button[\s\S]*id="api-preview"/);
  assert.match(page, /\.token-topbar\{display:flex;align-items:center;justify-content:space-between/);
  assert.doesNotMatch(page, /class="breadcrumb"/);
  assert.doesNotMatch(read('tokenomics/index.html'), /class="breadcrumb"/);
  assert.match(read('tokenomics/index.html'), /api-chip[\s\S]*<span>API<\/span>/);
  assert.match(page, /Combined share[\s\S]*<span>Updated/);
});


test('price chart is wide with pan and zoom gestures', () => {
  const page = read('tokenomics/detail/index.html');
  assert.match(page, /W < 520 \? 300 : 380/);
  assert.match(page, /addEventListener\('wheel'/);
  assert.match(page, /pinchStart/);
  assert.match(page, /panStart\.moved/);
  assert.match(page, /dblclick/);
});


test('Upcoming Project coming-soon route is in nav and build', () => {
  assert.match(read('assets/js/routes.js'), /href: '\/upcoming-project\/'[\s\S]*badge: 'Soon'/);
  assert.match(read('upcoming-project/index.html'), /Coming soon/);
  assert.match(read('scripts/build.cjs'), /'upcoming-project'/);
});


test('footer is full width and flush with page bottom', () => {
  const css = read('assets/css/style.css');
  assert.match(css, /body \{ padding-bottom: 0 !important; \}/);
  assert.match(css, /\.site-foot \{[\s\S]*?width: 100vw;[\s\S]*?margin: 20px calc\(50% - 50vw\) 0;/);
});

test('every routed page gets previous-page Back and footer flushes via svh', () => {
  const theme = read('assets/js/theme.js');
  const css = read('assets/css/style.css');
  assert.match(theme, /function initRouteBack\(\)/);
  assert.match(theme, /querySelector\('\.back-btn, \.back-button'\)/);
  assert.match(theme, /window\.history\.back\(\)/);
  assert.match(theme, /document\.referrer/);
  assert.match(css, /body \{ min-height: 100vh; min-height: 100svh; \}/);
  assert.match(css, /\.route-back-row \{/);
  assert.match(theme, /MutationObserver\(dedupe\)/);
  assert.match(theme, /route-back-row/);
});

test('regional geography icons and Full Data jurisdiction button', () => {
  const app = read('assets/js/app.js');
  for (const r of ['Asia-Pacific','Europe','North America','Latin America','Middle East & Africa','Offshore / islands'])
    assert.match(app, new RegExp(r.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(app, /regionIcon\(g\.region\)/);
  for (const rel of ['index.html','globe/index.html']) {
    assert.match(read(rel), /full-data-btn[\s\S]*Full Data/);
    assert.match(read(rel), /full-data-ico/);
  }
});

test('copy actions carry icons and animated Copied/Disalin state', () => {
  for (const rel of ['developers/index.html','tokenomics/detail/index.html']) {
    const page = read(rel);
    assert.equal((page.match(/copy-action/g) || []).length >= 3, true, rel);
    assert.match(page, /Disalin/); assert.match(page, /copy-check/); assert.match(page, /is-copied/);
  }
  assert.doesNotMatch(read('upcoming-project/index.html'), /Back to Dashboard/);
});

test('route loading scoped: navbar stays, drawer closes instantly, launchpad null guard', () => {
  const transitions = read('assets/js/page-transitions.js');
  const brand = read('assets/js/brand-motion.js');
  const launchpads = read('assets/js/launchpads-page.js');
  const style = read('assets/css/style.css');
  assert.match(brand, /cb-route-matrix/);
  assert.doesNotMatch(brand, /cb-route-skeleton|cb-skel/);
  assert.match(brand, /cb-route-bar/);
  assert.match(transitions, /removeAttribute\('data-nav-open'\)/);
  assert.match(style, /html\.pt-enter main \{ animation: page-enter 220ms/);
  assert.match(launchpads, /replaceChildren\(\.\.\.\[[\s\S]*?\]\.filter\(Boolean\)\)/);
});

test('header icons and route loader ship statically, drawer closes instantly', () => {
  const build = read('scripts/build.cjs');
  const brandCss = read('assets/css/brand-motion.css');
  const brand = read('assets/js/brand-motion.js');
  const transitions = read('assets/js/page-transitions.js');
  const shell = read('assets/js/app-shell.js');
  const upgrades = read('assets/js/ui-upgrades.js');
  /* Static Search + Menu in built HTML, adopted by the JS shell. */
  assert.match(build, /STATIC_SEARCH/);
  assert.match(build, /STATIC_LAUNCHER/);
  assert.match(build, /injectStaticChrome/);
  assert.match(build, /ui-upgrades\.css\?v=20261224a/);
  assert.match(shell, /querySelector\('\.nav-launcher'\) \|\| buildLauncher/);
  assert.match(upgrades, /actions\.querySelector\('\[data-site-search\]'\)/);
  /* Static loader visible pre-paint on arrival, hidden otherwise. */
  assert.match(build, /data-route-loader-static/);
  assert.match(brandCss, /html:not\(\.cb-route-pending\) \.cb-route-loader\[data-route-loader-static\] \{ display: none; \}/);
  assert.match(brandCss, /html\.cb-route-pending \.cb-route-loader\[data-route-loader-static\] \{ opacity: 1;/);
  /* No fade-in blank frame; exit crossfade only. */
  assert.match(brand, /loader\.classList\.add\('is-visible'\);/);
  assert.doesNotMatch(brand, /requestAnimationFrame\(\(\) => loader\.classList\.add\('is-visible'\)\)/);
  assert.match(brandCss, /\.cb-route-loader\.is-leaving \{ opacity: 0; transition: opacity 240ms/);
  /* Drawer + search panel instant-close, header locked visible. */
  assert.match(brandCss, /html\.cb-route-pending \.primary-nav,[\s\S]*?transition: none !important;[\s\S]*?visibility: hidden !important;/);
  assert.match(brandCss, /html\.cb-route-pending \.site-search-panel \{ display: none !important; \}/);
  assert.match(brandCss, /html\.cb-route-pending \.site-head,[\s\S]*?visibility: visible !important;/);
  assert.match(transitions, /site-search-panel'\)\?\.setAttribute\('hidden', ''\)/);
});
