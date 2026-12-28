import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { assessCard } from '../src/content/crypto-opportunity-score.mjs';
import { activeRoute } from '../assets/js/routes.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const idx = read('upcoming-project/index.html');
const data = JSON.parse(idx.match(/id="upcoming-data">(.*?)<\/script>/s)[1]);
const review = JSON.parse(read('src/content/upcoming-review-2026-12-28.json'));
const detail = slug => read('upcoming-project/' + slug + '/index.html');

test('the guide and raw tab share the current methodology', () => {
  assert.equal(JSON.parse(idx.match(/const SKILL=(.+);\n/)[1]), read('src/content/crypto-opportunity-dd.md'));
  assert.equal(activeRoute('/upcoming-project/iceroot/').href, '/upcoming-project/');
  assert.equal(activeRoute('/upcoming-project').badge, undefined);
});

test('published research passes the scorecard and has consistent detail JSON', () => {
  assert.equal(new Set(data.map(d => d.slug)).size, data.length);
  for (const d of data) {
    const a = d.assessment;
    const result = assessCard(d, a.checks, d.farmPlan.checkedAt);
    assert.notEqual(result.verdict, 'skip', d.slug);
    assert.equal(result.verdict, d.verdict);
    assert.equal(result.total, d.score100, d.slug);
    assert.equal(result.tier, d.tier);
    assert.equal(result.deadlineStatus, a.deadlineStatus);
    assert.equal(result.earlyRadar, a.earlyRadar);
    assert.ok(idx.includes('data-slug="' + d.slug + '"'));
    const html = detail(d.slug);
    const raw = html.match(/id="api-json".*?<pre[^>]*>(.*?)<\/pre>/s)[1];
    assert.deepEqual(JSON.parse(raw.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&')), d);
    assert.ok(html.includes(d.score100 + '/100 · Tier ' + d.tier));
    assert.ok(d.sources.every(s => new URL(s.url).protocol === 'https:'));
    for (const factor of Object.keys(a.ratings)) {
      assert.ok(a.evidence.some(e => e.factor === factor && e.sourceUrls.length));
    }
    if (d.category === 'claim') {
      assert.equal(d.farmPlan.newUserEligible, false);
      assert.ok(d.deadlineIso);
    }
    if (d.farmPlan.routes.length) assert.equal(d.farmPlan.earningStatus, 'open');
    else assert.doesNotMatch(html, /How to farm/);
  }
});

test('pruned routes cannot advertise old actions or appear in the board JSON', () => {
  for (const slug of ['re-protocol-season-3','axis-robotics-season-2','reya-rcp-season-2','pacifica-points','kaisar-vkai']) {
    assert.ok(!data.some(d => d.slug === slug), slug);
    assert.ok(!idx.includes('data-slug="' + slug + '"'));
  }
  for (const slug of ['pacifica-points','kaisar-vkai','reya-rcp-season-2']) {
    assert.match(detail(slug), /noindex/);
    assert.doesNotMatch(detail(slug), /data-action|How to farm|href="https:/);
  }
  assert.ok(review.skipped.every(row => row.reason && row.checkedAt));
});

test('open tabs expire at the exact cutoff, including WIB year rollover', () => {
  const script = read('assets/js/upcoming-windows.js');
  for (const d of data.filter(r => r.deadlineIso)) {
    const end = Date.parse(d.deadlineIso);
    let now = end - 1, tick;
    const action = {}, label = {dataset:{}, textContent:'Claim only'};
    const node = { dataset:{end:d.deadlineIso}, classList:{toggle(){}},
      querySelector:() => label, querySelectorAll:() => [action] };
    runInNewContext(script, {
      document:{querySelectorAll:()=>[node],getElementById:()=>null,addEventListener(){},dispatchEvent(){}},
      window:{addEventListener(){}}, Date: {now:()=>now,parse:Date.parse},
      Event, clearTimeout(){}, setTimeout(fn,ms){tick=fn;assert.equal(ms,1)}
    });
    assert.equal(node.dataset.status, 'ending_soon');
    assert.equal(action.hidden,false);
    now=end;
    tick();
    assert.equal(node.dataset.status, 'expired');
    assert.equal(action.hidden,true);
    assert.match(label.textContent,/^Ended/);
  }
  assert.equal(data.find(d=>d.slug==='extended-xten').deadlineDate,'2027-01-01');
});

test('published scenario costs recalculate without assuming a payout', async () => {
  const { farmBudget } = await import('../src/content/crypto-opportunity-farm.mjs');
  for (const d of data) {
    for (const route of d.farmPlan.routes) {
      for (const name of ['low','base','stress']) {
        const {inputs, results} = route.scenarios[name];
        assert.deepEqual(farmBudget(inputs), results);
        assert.equal(results.usdPerPoint, null);
      }
    }
  }
});
