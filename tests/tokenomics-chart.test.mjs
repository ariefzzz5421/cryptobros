import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const detail = fs.readFileSync(new URL('../tokenomics/detail/index.html', import.meta.url), 'utf8');
const drawPrice = detail.slice(detail.indexOf('function drawPrice'), detail.indexOf('function pieSlices'));

test('price chart redraws in place so pan/pinch gestures survive', () => {
  // One static SVG build; the update path must never replace the DOM
  // (that dropped pointer capture and blanked the line mid-pan).
  assert.equal((drawPrice.match(/box\.innerHTML = `<div class="price-wrap">/g) || []).length, 1);
  const update = drawPrice.slice(drawPrice.indexOf('const update = () => {'), drawPrice.indexOf('const scrub ='));
  assert.doesNotMatch(update, /innerHTML = `<div/);
  assert.match(update, /lineEl\.setAttribute\('d', d\)/);
  assert.match(drawPrice, /setPointerCapture/);
});

test('price chart view is clamped finite and segment is interpolated', () => {
  assert.match(drawPrice, /Number\.isFinite\(vx0\)/);
  assert.match(drawPrice, /clamp\(vx1 - vx0, fullSpan \/ 60, fullSpan\)/);
  assert.match(drawPrice, /\[\[vx0, valueAt\(vx0\)\]/);
  assert.match(drawPrice, /\[vx1, valueAt\(vx1\)\]\]/);
  assert.match(drawPrice, /W < 440 \? \[0, 0\.5, 1\]/);
});

test('pie logos sit at exact sector centroid, smaller and wedge-fitted', () => {
  const list = fs.readFileSync(new URL('../tokenomics/index.html', import.meta.url), 'utf8');
  assert.match(list, /\(2 \* R \* Math\.sin\(half\)\) \/ \(3 \* half\)/);
  assert.match(list, /p\.pct > 20 \? 34/);
  assert.match(list, /const fit = 2 \* Math\.min\(ring \* Math\.sin\(half\), R - ring\) - 5/);
  assert.doesNotMatch(list, /smallIdx|ringFrac/);
});
