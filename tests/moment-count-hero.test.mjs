import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../moment/index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../assets/css/style.css', import.meta.url), 'utf8');
const js = readFileSync(new URL('../assets/js/moment-page.js', import.meta.url), 'utf8');

test('Moment count hero: centred huge gradient number like Verified Records', () => {
  assert.match(html, /moment-count-hero[\s\S]*id="momentCount"/);
  assert.match(css, /\.moment-count-hero \{[^}]*justify-items: center[^}]*text-align: center/);
  assert.match(css, /\.moment-count-hero strong \{[^}]*clamp\(88px, 24vw, 140px\)[^}]*font-weight: 900/);
});

test('Moment count is synced from the real events dataset', () => {
  assert.match(js, /momentCount'\)[\s\S]*state\.events\.length/);
  assert.match(js, /momentCountSub/);
});
