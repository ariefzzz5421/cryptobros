import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../cases/index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../assets/css/style.css', import.meta.url), 'utf8');

test('Cases KPI hero mirrors Verified Records: centred huge gradient numbers, no cards', () => {
  assert.match(html, /hero-kpis cases-kpi-hero/);
  assert.match(html, /cases-kpi-primary[\s\S]*id="kpiCount"/);
  assert.match(html, /cases-kpi-secondary[\s\S]*id="kpiTotal"/);
  assert.match(css, /\.cases-kpi-primary strong \{[^}]*clamp\(88px, 24vw, 140px\)[^}]*font-weight: 900/);
  assert.match(css, /\.cases-kpi-secondary strong \{[^}]*clamp\(44px, 12vw, 72px\)[^}]*font-weight: 900/);
  assert.match(css, /\.cases-kpi-hero article \{[^}]*justify-items: center[^}]*border: 0[^}]*background: none/);
});
