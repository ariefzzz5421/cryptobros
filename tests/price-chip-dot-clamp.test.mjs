import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('price chip has no live dot and clamps by actual size on all charts', () => {
  const detail = read('tokenomics/detail/index.html');
  assert.doesNotMatch(detail, /now-dot|nowPulse/);
  assert.match(detail, /const chipHalf = \(nowChip\.offsetWidth \|\| 96\) \/ 2;/);
  assert.match(detail, /const half = \(tip\.offsetWidth \|\| 144\) \/ 2;/);
  const airdrop = read('assets/js/airdrop-price-chart.js');
  assert.doesNotMatch(airdrop, /class: 'now-dot'/);
  assert.match(airdrop, /const chipWidth = refs\.chip\.offsetWidth \|\| 110;/);
  assert.match(airdrop, /Math\.max\(refs\.mx - chipWidth \/ 2, 4\)/);
});
