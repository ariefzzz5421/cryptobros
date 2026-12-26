import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const theme = readFileSync(new URL('../assets/js/theme.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../assets/css/style.css', import.meta.url), 'utf8');

test('visual flow learn engine transforms detail flow steps', () => {
  assert.match(theme, /function initVisualFlowLearn\(\)/);
  assert.match(theme, /querySelector\('\[data-flow3d\]'\)/);
  assert.match(theme, /querySelectorAll\('\.fstep'\)/);
  assert.match(theme, /Easy explanation/);
  assert.match(theme, /Summary: every stop working together/);
  assert.match(theme, /initVisualFlowLearn\(\);/);
  assert.match(css, /\.vf-stage\{[^}]*background:#faf3e9/);
  assert.match(css, /\.vf-packet\{/);
  assert.match(css, /\.vf-easy summary\{[^}]*min-height:44px/);
});
