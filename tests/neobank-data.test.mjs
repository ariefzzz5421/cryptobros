/* Data-integrity tests for the stablecoin payments set (Paymentscan).

   The distinctions these guard: an October 2026 figure is a published
   Paymentscan number or it is null — never estimated; a September 2026
   card trend point is derived from the published month-on-month change
   and is flagged as such, while the ramp trend points are published
   figures in the series Paymentscan restated on 30 November 2026; card
   spend, ramp volume, commerce and agentic counts are four different
   measurements and are never substituted. */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const research = JSON.parse(readFileSync(
  fileURLToPath(new URL('../assets/data/neobanks.json', import.meta.url)),
  'utf8',
));
const { totals, cardPrograms, rampProviders, chains, monthly, methodology } = research;

test('the totals carry the published October 2026 figures for all four categories', () => {
  assert.equal(research.asOf, 'October 2026');
  assert.equal(totals.cards.octUsd, 1_380_000_000);
  assert.equal(totals.cards.momPct, 11.3);
  assert.equal(totals.cards.allTimeUsd, 13_900_000_000);
  assert.equal(totals.ramps.octUsd, 3_170_118_187);
  assert.equal(totals.ramps.momPct, 9.4);
  assert.equal(totals.ramps.allTimeUsd, 28_730_000_000);
  assert.equal(totals.commerce.octUsd, 5_670_000);
  assert.equal(totals.commerce.allTimeUsd, 350_000_000);
  assert.equal(totals.agentic.octCount, 4_806_674);
  assert.equal(totals.agentic.allTimeCount, 254_000_000);
});

test('the card set holds 33 programs with unique url-safe ids', () => {
  assert.equal(cardPrograms.length, 33);
  const ids = cardPrograms.map((program) => program.id);
  assert.equal(new Set(ids).size, ids.length, 'duplicate id');
  for (const id of ids) assert.match(id, /^[a-z0-9-]+$/, `id not url-safe: ${id}`);
  for (const program of cardPrograms) assert.ok(program.name?.length > 1, `${program.id} has no name`);
});

test('card figures are finite, all-time is positive, and October is never negative', () => {
  for (const program of cardPrograms) {
    assert.ok(Number.isFinite(program.allTimeUsd) && program.allTimeUsd > 0,
      `${program.id}.allTimeUsd must be a positive published figure`);
    assert.ok(Number.isFinite(program.octUsd) && program.octUsd >= 0,
      `${program.id}.octUsd must be a published figure (a published $0 is allowed)`);
    assert.ok(program.allTimeUsd >= program.octUsd,
      `${program.id}: all-time volume is below its October figure`);
  }
});

test('RedotPay, EtherFi and KAST lead October card spend in that order', () => {
  const byOct = [...cardPrograms].sort((a, b) => b.octUsd - a.octUsd);
  assert.deepEqual(byOct.slice(0, 3).map((program) => program.name), ['RedotPay', 'EtherFi', 'KAST']);
  /* Paymentscan's FAQ states the October shares as 31%, 10% and 9%. */
  const share = (program) => Math.round((program.octUsd / totals.cards.octUsd) * 100);
  assert.deepEqual(byOct.slice(0, 3).map(share), [31, 10, 9]);
});

test('the listed October card spend stays below the published total', () => {
  /* The $1.38B total also covers spend programs report themselves, which the
     per-program onchain table does not fully enumerate — so the sum of the
     listed programs must be positive but below the total, never above it. */
  const listed = cardPrograms.reduce((sum, program) => sum + program.octUsd, 0);
  assert.ok(listed > 0, 'no October card spend listed');
  assert.ok(listed < totals.cards.octUsd, `listed October spend ${listed} exceeds the published total`);
});

test('ramp providers publish an October split only for the top three, with shares', () => {
  const withOct = rampProviders.filter((provider) => provider.octUsd != null);
  assert.deepEqual(withOct.map((provider) => provider.name), ['Bridge', 'Tazapay', 'Monerium']);
  assert.deepEqual(withOct.map((provider) => provider.octUsd), [2_295_979_467, 648_389_990, 105_892_463]);
  assert.deepEqual(withOct.map((provider) => provider.sharePct), [72, 20, 3]);
  for (const provider of rampProviders) {
    if (provider.octUsd == null) {
      assert.equal(provider.sharePct, null, `${provider.id}: a share without an October figure`);
    }
    assert.ok(Number.isFinite(provider.allTimeUsd) && provider.allTimeUsd > 0,
      `${provider.id}.allTimeUsd must be a positive published figure`);
  }
  assert.equal(rampProviders[0].name, 'Bridge');
});

test('the chain table leads with Base on cards, Ethereum on ramps, Polygon on agentic', () => {
  assert.equal(chains.length, 10);
  const top = (pick) => [...chains].sort((a, b) => (pick(b) ?? -1) - (pick(a) ?? -1))[0].name;
  assert.equal(top((chain) => chain.cardUsd), 'Base');
  assert.equal(top((chain) => chain.rampUsd), 'Ethereum');
  assert.equal(top((chain) => chain.agenticCount), 'Polygon');
  for (const chain of chains) {
    assert.ok(Number.isFinite(chain.cardUsd) && chain.cardUsd > 0, `${chain.name}: no card spend`);
    for (const value of [chain.rampUsd, chain.commerceUsd, chain.agenticCount]) {
      assert.ok(value == null || (Number.isFinite(value) && value >= 0),
        `${chain.name}: an unpublished chain figure must be null, not zero`);
    }
  }
});

test('the trend series ends at the published October totals and flags derived points', () => {
  const cardsOct = monthly.cards.at(-1);
  assert.deepEqual([cardsOct.month, cardsOct.usd, cardsOct.derived], ['2026-10', totals.cards.octUsd, false]);
  const cardsSep = monthly.cards.at(-2);
  assert.equal(cardsSep.month, '2026-09');
  assert.equal(cardsSep.derived, true, 'September card spend must be flagged derived');
  /* Derived = October restated through the published MoM change. */
  assert.ok(Math.abs(cardsSep.usd * (1 + totals.cards.momPct / 100) - totals.cards.octUsd) < 10,
    'September card point does not derive from the published +11.3%');

  const rampsOct = monthly.ramps.at(-1);
  assert.deepEqual([rampsOct.month, rampsOct.usd, rampsOct.derived], ['2026-10', totals.ramps.octUsd, false]);
  const rampsSep = monthly.ramps.at(-2);
  /* September 2026 ramp volume is a published figure in the series
     Paymentscan restated on 30 November 2026 — not derived. The stored
     MoM must match that series' September → October change (+9.4%). */
  assert.deepEqual([rampsSep.month, rampsSep.usd, rampsSep.derived], ['2026-09', 2_898_348_574, false]);
  assert.ok(Math.abs(((totals.ramps.octUsd / rampsSep.usd) - 1) * 100 - totals.ramps.momPct) < 0.05,
    'the stored ramp MoM does not match the restated September → October series');
  const rampsYearAgo = monthly.ramps[0];
  assert.deepEqual([rampsYearAgo.month, rampsYearAgo.usd, rampsYearAgo.derived], ['2025-10', 983_000_000, false]);
});

test('issuers and settlement currencies carry published October figures, USDC first', () => {
  assert.deepEqual(research.issuers.map((issuer) => issuer.name), ['Rain', 'StraitsX', 'Wirex']);
  for (const issuer of research.issuers) {
    assert.ok(Number.isFinite(issuer.octUsd) && issuer.octUsd > 0, `${issuer.name}: no October figure`);
  }
  assert.equal(research.currencies[0].symbol, 'USDC');
  assert.equal(research.currencies[0].octUsd, 482_000_000);
});

test('the set is attributed to Paymentscan and the caveats are stated', () => {
  assert.equal(research.source.url, 'https://paymentscan.xyz');
  assert.ok(research.source.label?.length > 3, 'source has no label');
  for (const field of ['rankingRule', 'cardsCaveat', 'rampsCaveat', 'derivedCaveat']) {
    assert.ok(methodology[field]?.length > 40, `methodology.${field} is missing or too thin`);
  }
});
