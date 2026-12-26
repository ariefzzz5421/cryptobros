import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const css = fs.readFileSync(new URL('../assets/css/style.css', import.meta.url), 'utf8');
const page = fs.readFileSync(new URL('../2026-memecoins/index.html', import.meta.url), 'utf8');

test('Verified Records hero is centred with a big bold count', () => {
  assert.match(page, /<div class="verified-records-hero"><h2>Verified Records<\/h2><p class="verified-records-number" id="verifiedCount"/);
  assert.match(css, /\.verified-records-hero \{[^}]*justify-items: center;[^}]*text-align: center;/);
  assert.match(css, /\.verified-records-hero h2 \{[^}]*text-align: center;/);
  assert.match(css, /\.verified-records-number \{[^}]*font-size: clamp\(88px, 24vw, 140px\);[^}]*font-weight: 900;[^}]*text-align: center;/);
});
