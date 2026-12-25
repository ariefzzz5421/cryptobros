import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const css = fs.readFileSync(new URL('../assets/css/style.css', import.meta.url), 'utf8');
test('global typography system is the final layer', () => {
  const layer = css.slice(css.lastIndexOf('Global typography system'));
  assert.match(layer, /--font-display:"Space Grotesk"/);
  assert.match(layer, /--font-body:"Inter"/);
  assert.match(layer, /--font-mono:"JetBrains Mono"/);
  assert.match(layer, /\.panel-head h2,\.panel>h2/);
  assert.match(layer, /font-variant-numeric:tabular-nums/);
  assert.doesNotMatch(layer, /Playfair/);
});
