import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const idx = readFileSync(new URL('../upcoming-project/index.html', import.meta.url), 'utf8');
const data = JSON.parse(idx.match(/id="upcoming-data">(.*?)<\/script>/s)[1]);
test('Apyx Arcus Pacifica Kaisar added to Projects with details', () => {
  for (const slug of ['apyx-apyx-pips','arcus-points','pacifica-points','kaisar-vkai']) {
    assert.ok(data.some(d => d.slug === slug), slug);
    assert.match(idx, new RegExp(`data-slug="${slug}"`));
    assert.ok(existsSync(new URL(`../upcoming-project/${slug}/index.html`, import.meta.url)), slug);
    const detail = readFileSync(new URL(`../upcoming-project/${slug}/index.html`, import.meta.url), 'utf8');
    assert.match(detail, /v2 Scorecard/);
    assert.doesNotMatch(detail, /Visual Flow/);
  }
  assert.match(idx, /data-count="projects">11</);
});
test('Skip-verdict projects pruned from Upcoming index', () => {
  for (const slug of ['re-protocol-season-3','axis-robotics-season-2']) {
    assert.ok(!data.some(d => d.slug === slug), slug);
    assert.doesNotMatch(idx, new RegExp(`data-slug="${slug}"`));
  }
});
