import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const theme = readFileSync(new URL('../assets/js/theme.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../assets/css/style.css', import.meta.url), 'utf8');

test('visual flow removed everywhere', () => {
  assert.doesNotMatch(theme, /initVisualFlowLearn/);
  assert.doesNotMatch(css, /\.vf-/);
  const base = new URL('../upcoming-project/', import.meta.url);
  for (const dir of readdirSync(base, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    const html = readFileSync(new URL(`${dir.name}/index.html`, base), 'utf8');
    assert.doesNotMatch(html, /Visual Flow|data-flow3d|three@|class="flow"/, dir.name);
  }
});
