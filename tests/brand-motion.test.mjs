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
  assert.match(css, /html\.cb-route-pending body > \*:not\(\.cb-route-loader\) \{\s*visibility: hidden !important;/);
  assert.match(css, /\.cb-route-loader \{[\s\S]*?inset: 0;[\s\S]*?background: var\(--plane/);
});

test('route loader lifecycle cannot trap or flash the destination', () => {
  const transitions = read('assets/js/page-transitions.js');
  const brand = read('assets/js/brand-motion.js');
  assert.match(transitions, /ROUTE_LOADER_MIN_MS = 560/);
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
