/**
 * Crypto Bros website scoring module v2.0.0 — no dependencies.
 * import { score, assessCard } from "./crypto-opportunity-score.mjs"
 * score(card.assessment) returns the arithmetic only.
 * assessCard(card, checks, now) also applies editorial rules.
 * Supply reviewed facts, never infer safety from a numerical score.
 * checks: { verifiedOpen, officialTerms, knownCost, eligible, safe, materialTerms,
 *   credibleArtifact, credibleUpcoming, eligibleClaim, hardFail, closed }
 * Booleans must describe the specific action, e.g. claim vs earning window.
 * Use ISO timestamps with timezone offsets for startIso, deadlineIso and now.
 */
export const weights = {
  early: { founder:25, originality:25, product:10, moat:10, network:5, revenue:5, hype:10, stage:10 },
  protocol: { founder:20, originality:15, product:10, moat:10, network:10, revenue:10, tokenomics:5, hype:10, stage:10 },
  nft: { creator:20, originality:20, supply:15, collectors:15, durability:10, market:10, hype:10 }
}
const stages = { never:10, unknown:5, post:6, s2:3, s3plus:1 }
const hypeKeys = ['velocity','quality','breadth','conversion','persistence']
const check = (ok, msg) => { if (!ok) throw Error(msg) }
const owns = (obj, k) => Object.prototype.hasOwnProperty.call(obj,k)
function rating(x,k) {
  check(x === null || (Number.isInteger(x) && x >= 0 && x <= 10), k+' needs 0–10 or null')
  return x ?? 0
}
export function score({track, ratings, hype, stage, verifiedCurrentMarketCapUSD=null, manipulation=false, preMint=false}) {
  check(owns(weights,track), 'Unknown track')
  check(typeof manipulation === 'boolean','Boolean manipulation flag required')
  const w = weights[track], expected=Object.keys(w).filter(k=>!['hype','stage'].includes(k))
  check(ratings && Object.keys(ratings).length===expected.length && expected.every(k=>owns(ratings,k)), 'Use exactly these ratings: '+expected.join(', '))
  check(hype && Object.keys(hype).length===5 && hypeKeys.every(k=>owns(hype,k)), 'Provide five hype ratings')
  const raw = 2*hypeKeys.reduce((sum,k)=>sum+rating(hype[k],k),0)
  const hypeScore = Math.min(raw,manipulation?20:100)
  const nft = track==='nft'
  if (!nft) {
    check(owns(stages,stage),'Invalid stage')
    check(track!=='early'||['never','unknown'].includes(stage),'Use protocol for a prior TGE')
    check(verifiedCurrentMarketCapUSD===null || (Number.isFinite(verifiedCurrentMarketCapUSD) && verifiedCurrentMarketCapUSD>=0),'Invalid market cap')
  }
  const exception = !nft && ['post','s2','s3plus'].includes(stage) && verifiedCurrentMarketCapUSD>1_000_000_000
  const tenths = {}, unknown = []
  for (const k of expected) {
    if (ratings[k]===null) unknown.push(k)
    tenths[k]=rating(ratings[k],k)*w[k]
  }
  for (const k of hypeKeys) if (hype[k]===null) unknown.push('hype.'+k)
  tenths.hype=hypeScore
  if (!nft) {
    tenths.stage=10*(exception ? 10 : stages[stage])
    if (stage==='unknown') unknown.push('stage')
  }
  const total=Object.values(tenths).reduce((a,b)=>a+b,0)/10
  const tier=total>=85?'S':total>=75?'A':total>=60?'B':total>=45?'C':'D'
  const earlyRadar=(track==='early' && (ratings.founder>=7 || ratings.originality>=8)) ||
    (nft && preMint===true && (ratings.creator>=7 || ratings.originality>=8))
  const leader=nft?ratings.creator:ratings.founder
  const founderGrade=leader===null?'Unverified':leader>=9?'S':leader>=8?'A':leader>=7?'B':leader>=5?'C':'D'
  return {track, total, tier, founderGrade, hypeScore, exception, earlyRadar, unknown,
    points:Object.fromEntries(Object.entries(tenths).map(([k,v])=>[k,v/10]))}
}
function isoTime(s) {
  if (s == null) return null
  check(typeof s==='string' && /T.*(?:Z|[+-]\d\d:\d\d)$/.test(s) && Number.isFinite(Date.parse(s)), 'Expected ISO timestamp with offset')
  return Date.parse(s)
}
export function assessCard(card, checks={}, now=new Date().toISOString()) {
  const a=card.assessment, result=score(a)
  const start=isoTime(card.startIso), end=isoTime(card.deadlineIso), t=isoTime(now)
  check(t!==null && (start===null || end===null || start<end),'Invalid action window')
  const expired=checks.closed===true || (end!==null && end<=t)
  const future=start!==null && start>t
  const open=checks.verifiedOpen===true && !expired && !future
  const deadlineStatus=expired?'expired':future?'upcoming':!open?'unconfirmed':
    end===null?'ongoing':end-t<=7*86400000?'ending_soon':'active'
  const earlyRadar=result.earlyRadar && checks.credibleArtifact===true && !expired && checks.hardFail!==true
  const qualified=['high','medium'].includes(a.confidence) &&
    (a.track==='nft' || a.stage!=='unknown') &&
    ['officialTerms','knownCost','eligible','safe','materialTerms'].every(k=>checks[k]===true)
  const retain=earlyRadar || result.total>=60 || checks.credibleUpcoming===true || checks.eligibleClaim===true
  const verdict=expired || checks.hardFail===true?'skip':
    open && qualified && result.total>=75?'cook':retain?'watchlist':'skip'
  return { ...result, earlyRadar, deadlineStatus, verdict }
}
