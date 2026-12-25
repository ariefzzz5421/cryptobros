import test from 'node:test'
import assert from 'node:assert/strict'
import { score, assessCard } from '../src/content/crypto-opportunity-score.mjs'

const all8 = { founder: 8, originality: 8, product: 8, moat: 8, network: 8, revenue: 8, tokenomics: 8 }
const hype8 = { velocity: 8, quality: 8, breadth: 8, conversion: 8, persistence: 8 }
const checks = { verifiedOpen: true, officialTerms: true, knownCost: true, eligible: true, safe: true, materialTerms: true, credibleArtifact: true }
const now = '2026-12-25T12:00:00+07:00'

test('calibration: exactly $1B does not qualify', () => {
  const r = score({ track: 'protocol', ratings: all8, hype: hype8, stage: 's3plus', verifiedCurrentMarketCapUSD: 1_000_000_000 })
  assert.equal(r.total, 73); assert.equal(r.tier, 'B'); assert.equal(r.exception, false)
})
test('calibration: $1.1B verified cap restores stage points', () => {
  const r = score({ track: 'protocol', ratings: all8, hype: hype8, stage: 's3plus', verifiedCurrentMarketCapUSD: 1_100_000_000 })
  assert.equal(r.total, 82); assert.equal(r.tier, 'A'); assert.equal(r.exception, true)
})
test('calibration: no-token NFT all 8 = 80 A', () => {
  const r = score({ track: 'nft', ratings: { creator: 8, originality: 8, supply: 8, collectors: 8, durability: 8, market: 8 }, hype: hype8 })
  assert.equal(r.total, 80); assert.equal(r.tier, 'A')
})
test('calibration: strong founder early concept = 54.5 C, Early Radar', () => {
  const r = score({ track: 'early', ratings: { founder: 10, originality: 3, product: 3, moat: 3, network: 3, revenue: 3 }, hype: { velocity: 3, quality: 3, breadth: 3, conversion: 3, persistence: 3 }, stage: 'never' })
  assert.equal(r.total, 54.5); assert.equal(r.tier, 'C'); assert.equal(r.earlyRadar, true); assert.equal(r.founderGrade, 'S')
})
test('missing evidence is null gap, zero confirmed points, not failure', () => {
  const r = score({ track: 'early', ratings: { founder: 8, originality: null, product: null, moat: null, network: null, revenue: null }, hype: { velocity: null, quality: null, breadth: null, conversion: null, persistence: null }, stage: 'never' })
  assert.equal(r.total, 30); assert.ok(r.unknown.includes('originality')); assert.ok(r.unknown.includes('hype.velocity'))
})
test('expired action is skip', () => {
  const card = { startIso: '2026-12-01T00:00:00+07:00', deadlineIso: '2026-12-20T00:00:00+07:00', assessment: { track: 'protocol', ratings: all8, hype: hype8, stage: 'post', confidence: 'high' } }
  const r = assessCard(card, checks, now)
  assert.equal(r.deadlineStatus, 'expired'); assert.equal(r.verdict, 'skip')
})
test('closed snapshot with separate live claim: claim window governs', () => {
  const card = { startIso: '2026-12-24T00:00:00+07:00', deadlineIso: '2026-12-28T20:30:00+07:00', assessment: { track: 'protocol', ratings: all8, hype: hype8, stage: 's2', confidence: 'high' } }
  const r = assessCard(card, { ...checks, eligibleClaim: true }, now)
  assert.equal(r.deadlineStatus, 'ending_soon'); assert.equal(r.verdict, 'cook')
})
