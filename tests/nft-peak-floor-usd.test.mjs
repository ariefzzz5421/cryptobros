import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const js = fs.readFileSync(new URL('../assets/js/nft-index.js', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../assets/css/style.css', import.meta.url), 'utf8');

test('peak floor USD is a parenthetical line, peak date below it', () => {
  // Historical figure kept where verified; live-ETH estimate only as
  // fallback for records whose historical USD is withheld.
  assert.match(js, /function peakFloorUsdDisplay\(item\)/);
  assert.match(js, /const historical = peakFloorUsdText\(item\);/);
  assert.match(js, /text: `\(≈\$\{fmtUsdWhole\(eth \* ethUsdLive\)\}\)`/);
  assert.match(js, /title: `Estimate at ETH \$\{fmtUsdWhole\(ethUsdLive\)\} now`/);
  assert.match(js, /return \{ text: '\(≈—\)', title: '' \};/);
  // Own line under the ETH figure, month/year on the next line —
  // no combined "USD · date" sub-line, parentheses not stripped.
  assert.match(js, /class: 'nftf-peak-usd num', title: peakUsd\.title \}, peakUsd\.text/);
  assert.doesNotMatch(js, /peakUsd\.replace/);
  const usdAt = js.indexOf('nftf-peak-usd num');
  const dateAt = js.indexOf('fmtResearchDate(item.peakFloor.at', usdAt);
  assert.ok(usdAt > 0 && dateAt > usdAt, 'peak date renders after the USD line');
  assert.match(css, /\.nft-floor-panel \.nftf-peak-usd,/);
});

test('phone peak-floor bars preview shows 10, still draggable', () => {
  assert.match(js, /count > 10\) \{\s*fcState\.zoom = \{ z0: 0, z1: 10 \};/);
  assert.doesNotMatch(js, /z1: 12/);
  // Drag pan/scrub machinery untouched.
  assert.match(js, /stage\.style\.touchAction = 'pan-y'/);
  assert.match(js, /Scroll preview: header follows the bar under the finger/);
});
