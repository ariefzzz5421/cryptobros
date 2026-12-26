import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../assets/css/style.css', import.meta.url), 'utf8');
const js = readFileSync(new URL('../assets/js/cases-page.js', import.meta.url), 'utf8');

test('Club panel links are precise pill buttons with icons', () => {
  const link = css.match(/\.club-link \{[^}]*\}/)[0];
  assert.match(link, /display: inline-flex/);
  assert.match(link, /height: 30px/);
  assert.match(link, /border: 1px solid/);
  assert.match(link, /border-radius: 999px/);
  assert.match(css, /\.club-links \{ display: flex; gap: 6px;/);
  assert.match(css, /\.club-view \{[^}]*linear-gradient/);
});

test('X link uses the official X logo, not a text X', () => {
  assert.match(js, /club-link club-link-x/);
  assert.match(js, /xLogoIcon\(\)/);
  assert.match(js, /M18\.901 1\.153h3\.68/);
  assert.doesNotMatch(js, /officialX[^)]*}, 'X'\)/);
  assert.match(css, /\.club-x-logo \{[^}]*fill: currentColor/);
  assert.match(css, /\.club-link-x \{ width: 30px; min-width: 30px; padding: 0; flex: 0 0 30px; \}/);
});

test('Official site and View case carry relevant icons', () => {
  assert.match(js, /caseIcon\('globe', 'case-btn-icon club-link-icon'\)/);
  assert.match(js, /caseIcon\('external', 'case-btn-icon club-link-ext'\)/);
  assert.match(js, /caseIcon\('eye', 'case-btn-icon club-link-icon'\)/);
  assert.match(js, /caseIcon\('arrowRight', 'case-btn-icon club-link-arrow'\)/);
  assert.doesNotMatch(js, /viewCase'\)\} →/);
});

test('Buttons uniform one row with short Site / Case labels', () => {
  assert.match(css, /\.club-links \{[^}]*flex-wrap: nowrap/);
  assert.match(css, /\.club-link \{[^}]*flex: 0 1 auto; min-width: 86px;/);
  assert.doesNotMatch(css, /\.club-link \{[^}]*flex: 1 1 0/);
  assert.match(js, /t\('table\.site'\)/);
  assert.match(js, /t\('airdrop\.case'\)/);
  assert.doesNotMatch(js, /el\('span', \{\}, t\('common\.officialSite'\)\)/);
  assert.doesNotMatch(js, /el\('span', \{\}, t\('cases\.viewCase'\)\)/);
});

test('Chain and Creator rows carry relevant icons', () => {
  assert.match(js, /club-fact-icon is-chain[^]*caseIcon\('chain'\)/);
  assert.match(js, /club-fact-icon is-creator[^]*caseIcon\('user'\)/);
  assert.match(js, /user: '<circle cx="12" cy="8" r="4"\/>/);
  assert.match(css, /\.club-fact-icon\.is-chain \{[^}]*#60a5fa/);
  assert.match(css, /\.club-fact-icon\.is-creator \{[^}]*#fbbf24/);
});

test('Collapsible glides smooth and double click cannot cancel it', () => {
  assert.match(css, /\.club-panel \{[^}]*grid-template-rows 340ms cubic-bezier\(0\.22, 1, 0\.36, 1\)/);
  assert.match(css, /\.club-row\.is-open \.club-panel-inner \{[^}]*opacity: 1; transform: translateY\(0\)/);
  assert.match(css, /\.club-row-head \{[^}]*touch-action: manipulation/);
  assert.match(js, /item\.id === lastToggleId && now - lastToggleAt < 350/);
  assert.match(js, /ondblclick: \(event\) => event\.preventDefault\(\)/);
});
