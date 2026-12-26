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

test('market share pie geometry is exact, clipped, top5 icons centered bigger on large slices, Others merged with aligned dots icon', () => {
  const list = fs.readFileSync(new URL('../tokenomics/index.html', import.meta.url), 'utf8');
  // Raw market caps, Others as exact remainder, angles sum to 360deg.
  assert.match(list, /const others = Math\.max\(0, totalMarketCap - sumTop\)/);
  assert.match(list, /const sweep = p\.value \/ totalMarketCap \* Math\.PI \* 2/);
  assert.match(list, /i === PARTS\.length - 1 \? start0 \+ Math\.PI \* 2/);
  assert.doesNotMatch(list, /shareOfTop100Pct|minAngle\s*[:=]/);
  // Master + per-slice clips contain strokes/highlights/icons.
  assert.match(list, /<clipPath id="pie-bounds">/);
  assert.match(list, /clipPath id="slice-clip-\$\{i\}"/);
  assert.match(list, /<g clip-path="url\(#pie-bounds\)">/);
  assert.match(list, /\.slice \{[^}]*stroke-width: 2;/);
  assert.doesNotMatch(list, /\.slice\.sel \{[^}]*stroke-width: 3/);
  // Only Top 5 slices exist besides one merged Others slice. Top 5
  // carry their asset icon and Others an ellipsis dots icon, all
  // centered in the middle of the wedge (bisector at 62% radius),
  // sized close to the wedge fit (x0.9, cap 20) so large slices
  // carry a bigger icon, clipped to it. No outer orbit/leader lines.
  // Legend/readout icons below are 24px, and the Others dots are
  // scoped (.others-dots > i, .legend-chip > i) so the chip color-dot
  // rule can never inflate them out of their circle.
  assert.match(list, /const top = TOKENS\.slice\(0, 5\);/);
  assert.match(list, /const R = 172, c = 200;/);
  assert.match(list, /if \(i < 5 \? p\.t\?\.image : true\)/);
  assert.match(list, /Math\.min\(20, Math\.floor\(sinHalf \* ir \/ \(1 \+ sinHalf\) \* 0\.9\)\)/);
  assert.match(list, /\.legend-chip img \{ width: 24px; height: 24px;/);
  assert.match(list, /#pie-readout img \{ width: 24px; height: 24px; border-radius: 50%; vertical-align: -6px;/);
  assert.match(list, /\.others-dots \{[^}]*width: 24px; height: 24px;/);
  assert.match(list, /\.others-dots > i \{ width: 4px; height: 4px;/);
  assert.match(list, /\.legend-chip > i \{ width: 10px;/);
  assert.doesNotMatch(list, /\.legend-chip i \{/);
  assert.match(list, /class="dot"/);
  assert.match(list, /others-dots/);
  assert.match(list, /const ir = R \* 0\.62;/);
  assert.match(list, /class="inside-icon" data-i=/);
  assert.doesNotMatch(list, /orbit-icon|orbit-leader|isOthers/);
  assert.match(list, /querySelectorAll\('\.inside-icon'\)/);
  // One source, 2-decimal percentages in readout, legend and table.
  assert.match(list, /sharePct\(t\)\.toFixed\(2\)/);
  assert.match(list, /\$\{p\.label\} \$\{p\.pct\.toFixed\(2\)\}%/);
  assert.match(list, /padding-bottom: max\(6\.5rem, calc\(env\(safe-area-inset-bottom\) \+ 5rem\)\)/);
});

test('back pill uses one standard row position on every route', () => {
  const theme = fs.readFileSync(new URL('../assets/js/theme.js', import.meta.url), 'utf8');
  const css = fs.readFileSync(new URL('../assets/css/style.css', import.meta.url), 'utf8');
  assert.match(theme, /main\.querySelector\(':scope > \.route-back-row'\)/);
  assert.match(theme, /row\.prepend\(back\)/);
  assert.match(css, /main:has\(> \.route-back-row\) \{ padding-top: 0 !important; \}/);
  assert.match(css, /\.route-back-row \{ display: flex; align-items: center; gap: 12px; padding-top: 14px; margin-bottom: 10px; \}/);
});

test('route bio fills only titles without a subtitle, from meta description', () => {
  const theme = fs.readFileSync(new URL('../assets/js/theme.js', import.meta.url), 'utf8');
  assert.match(theme, /function initRouteBio\(\)/);
  assert.match(theme, /meta\[name="description"\]/);
  assert.match(theme, /next\.tagName === 'P'/);
});

test('BTC ticker is boxless centered huge counting below Global above Top 10', () => {
  const index = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const ticker = fs.readFileSync(new URL('../assets/js/btc-live-ticker.js', import.meta.url), 'utf8');
  assert.ok(index.indexOf('id="heroBtcLive"') > index.indexOf('command-metric-rail'));
  assert.ok(index.indexOf('id="heroBtcLive"') < index.indexOf('id="top10"'));
  assert.match(ticker, /minimumFractionDigits: 2, maximumFractionDigits: 2/);
  assert.match(ticker, /btc-price-cur/);
  assert.match(ticker, /btc-price-dec/);
  assert.match(ticker, /Count smoothly between the previous and latest real tick/);
  assert.doesNotMatch(index.slice(index.indexOf('id="heroBtcLive"'), index.indexOf('id="top10"')), />LIVE</);
  assert.doesNotMatch(index.slice(index.indexOf('id="heroBtcLive"'), index.indexOf('id="top10"')), /EST\.|heroBtcLiveMode|btc-live-change">—/);
  assert.doesNotMatch(ticker, /heroBtcLiveMode|'EST\.'|'LIVE'/);
  const css = fs.readFileSync(new URL('../assets/css/style.css', import.meta.url), 'utf8');
  assert.match(css, /\.btc-live \{[\s\S]*?border: 0; border-radius: 0; background: transparent;/);
  assert.match(css, /\.btc-live strong \{[\s\S]*?font-size: clamp\(46px, 13\.5vw, 82px\)/);
  assert.match(css, /\.btc-live strong \{[\s\S]*?color: var\(--ink\);/);
  assert.match(css, /btc-price-cur,\.btc-live \.btc-price-dec\{font-size:\.55em;[^}]*opacity:\.5\}/);
  assert.match(css, /\.btc-live\.is-up strong\{color:/);
  assert.doesNotMatch(css, /\.btc-live strong \{[^}]*--accent/);
});

test('regional icons are filled geographic silhouettes', () => {
  const app = fs.readFileSync(new URL('../assets/js/app.js', import.meta.url), 'utf8');
  assert.match(app, /Real geographic silhouettes/);
  assert.match(app, /fill="currentColor"/);
  for (const r of ['Asia-Pacific', 'Europe', 'North America', 'Latin America', 'Middle East & Africa', 'Offshore / islands'])
    assert.ok(app.includes(`'${r}':`), r);
});

test('price chart Now mark carries the token icon', () => {
  assert.match(drawPrice, /price-now-chip/);
  assert.doesNotMatch(drawPrice, /Now ·/); assert.match(drawPrice, /now-dot\"><\/span>\$\{price\(pts\[pts\.length - 1\]\[1\]\)\}/);
  assert.match(drawPrice, /price-now-halo/);
  assert.match(detail, /\.price-now-chip img \{ width:18px/);
  // Chip centered directly above the mark, not left of it.
  assert.match(detail, /transform:translate\(-50%,calc\(-100% - 14px\)\)/);
});
