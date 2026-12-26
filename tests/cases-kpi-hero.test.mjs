import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../cases/index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../assets/css/style.css', import.meta.url), 'utf8');
const js = readFileSync(new URL('../assets/js/cases-page.js', import.meta.url), 'utf8');

test('Cases KPI hero mirrors Verified Records: centred huge gradient numbers, no cards', () => {
  assert.match(html, /hero-kpis cases-kpi-hero/);
  assert.match(html, /cases-kpi-primary[\s\S]*id="kpiCount"/);
  assert.match(html, /cases-kpi-secondary[\s\S]*id="kpiTotal"/);
  assert.match(css, /\.cases-kpi-primary strong \{[^}]*clamp\(88px, 24vw, 140px\)[^}]*font-weight: 900/);
  assert.match(css, /\.cases-kpi-secondary strong \{[^}]*clamp\(44px, 12vw, 72px\)[^}]*font-weight: 900/);
  assert.match(css, /\.cases-kpi-hero article \{[^}]*justify-items: center[^}]*border: 0[^}]*background: none/);
});

test('Cases hero spacing: breathing room between title, numbers and subs', () => {
  assert.match(css, /\.cases-kpi-hero \{[^}]*margin-top: 28px/);
  assert.match(css, /\.cases-kpi-hero article \{[^}]*gap: 10px/);
  assert.match(css, /\.cases-kpi-primary strong \{[^}]*line-height: 1\.04/);
  assert.match(css, /\.cases-kpi-secondary \{[^}]*margin-top: 30px[^}]*padding-top: 28px/);
  assert.match(css, /\.cases-kpi-secondary strong \{[^}]*line-height: 1\.08/);
});

test('Cases chart mark carries its value chip above the dot, clamped', () => {
  assert.match(js, /peak-mark-chip/);
  assert.match(js, /chipY = Math\.max\(4, sy - 11 - chipH - 8\)/);
  assert.match(js, /chipX = Math\.min\(Math\.max\(sx - chipW \/ 2/);
  assert.match(css, /\.peak-mark-value \{[^}]*font-weight: 700/);
});

test('Cases bottom space trimmed, safe-area still honoured', () => {
  assert.match(css, /\.cases-main \{ padding-bottom: max\(2rem, calc\(env\(safe-area-inset-bottom/);
  assert.doesNotMatch(css, /\.cases-main \{ padding-bottom: max\(6\.5rem/);
});
