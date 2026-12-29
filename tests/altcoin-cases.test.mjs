import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(root, 'assets/data/altcoin-cases.json'), 'utf8'));
const slugOf = (r) => (r.slug || r.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
test('every altcoin case has its own endpoint with dates', () => {
  assert.ok(data.cases.length >= 55);
  const slugs = new Set();
  for (const r of data.cases) {
    const slug = slugOf(r);
    assert.ok(!slugs.has(slug), `duplicate slug ${slug}`); slugs.add(slug);
    const html = fs.readFileSync(path.join(root, 'altcoin-cases', slug, 'index.html'), 'utf8');
    for (const marker of ['Key dates', 'Launch', 'Crossed $1B', 'Peak market cap', 'Sources', r.symbol]) assert.ok(html.includes(marker), `${slug} missing ${marker}`);
    assert.ok(r.peakMarketCapUsd == null || r.peakMarketCapUsd >= 1e9, `${r.symbol} peak below $1B`);
  }
  const sitemap = fs.readFileSync(path.join(root, 'altcoin-cases/sitemap.xml'), 'utf8');
  assert.equal((sitemap.match(/<url>/g) || []).length, data.cases.length + 1);
});
