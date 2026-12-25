import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../assets/css/style.css', import.meta.url), 'utf8');
const upgradesCss = readFileSync(new URL('../assets/css/ui-upgrades.css', import.meta.url), 'utf8');
const upgradesJs = readFileSync(new URL('../assets/js/ui-upgrades.js', import.meta.url), 'utf8');
const shellJs = readFileSync(new URL('../assets/js/app-shell.js', import.meta.url), 'utf8');

test('desktop header hides clock and brand subtitle, trims hero', () => {
  assert.match(css, /@media \(min-width: 60rem\) \{[^}]*\.brand-sub \{ display: none !important; \}/s);
  assert.match(css, /\.head-actions \.clock \{ display: none !important; \}/);
  assert.match(css, /\.command-hero \{ min-height: 300px; \}/);
  assert.match(css, /\.command-primary-metric \{ align-content: center;/);
});

test('dominance rail columns are centred in their cells', () => {
  assert.match(css, /\.command-metric-rail article \{ justify-items: center; text-align: center; \}/);
  assert.match(css, /\.command-metric-rail \.rail-label \{ justify-content: center; \}/);
});

test('desktop search moves into the sidebar drawer, phone keeps header', () => {
  assert.match(upgradesJs, /matchMedia\('\(min-width: 60rem\)'\)/);
  assert.match(upgradesJs, /shell\.classList\.add\('is-in-nav'\)/);
  assert.match(upgradesJs, /nav\.prepend\(shell\)/);
  assert.match(upgradesJs, /desktopSearch\.addEventListener\?\.\('change', placeSearch\)/);
  assert.match(upgradesCss, /\.head-actions \.site-search \{ display: none; \}/);
  assert.match(upgradesCss, /\.primary-nav \.site-search-trigger \{[^}]*width: 100%;/s);
  assert.match(upgradesCss, /\.primary-nav \.site-search-panel \{ left: 0; right: 0; width: auto;/);
});

test('drawer rebuild preserves search and Escape closes search first', () => {
  assert.match(shellJs, /nav\.querySelector\(':scope > \.site-search'\)/);
  assert.match(shellJs, /site-search-panel:not\(\[hidden\]\)/);
});
