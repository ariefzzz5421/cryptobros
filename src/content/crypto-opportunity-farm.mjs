// USD planning estimates only. Each phase includes ALL simultaneously committed principal.
export function farmBudget({ phases, reserveUSD, budgetUSD=null, officialPoints=null }) {
  const valid = n => Number.isFinite(n) && n >= 0
  if (!Array.isArray(phases) || !phases.length) throw Error('Provide chronological phases')
  const known = n => {
    if (n === null || n === undefined) return false
    if (!valid(n)) throw Error('Use nonnegative finite numbers or null')
    return true
  }
  const cents = n => Math.ceil(n*100-1e-8)
  let fees=0, peak=0, principal=0, days=0, principalDays=0, minutes=0
  let complete=known(reserveUSD), hasTime=true, hasDuration=true
  const budgetKnown=known(budgetUSD), pointsKnown=known(officialPoints)
  for (const row of phases) {
    const p=known(row.committedUSD), d=known(row.days)
    if (!p) complete=false
    else principal=Math.max(principal,cents(row.committedUSD))
    if (p && d) principalDays+=row.committedUSD*row.days
    if (d) days+=row.days
    else hasDuration=false
    if(known(row.minutes)) minutes+=row.minutes
    else hasTime=false
    if (row.costsUSD===null || typeof row.costsUSD!=='object' || Array.isArray(row.costsUSD) || !Object.keys(row.costsUSD).length) complete=false
    else for (const cost of Object.values(row.costsUSD)) {
      if (known(cost)) fees+=cents(cost)
      else complete=false
    }
    if (complete) peak=Math.max(peak,cents(row.committedUSD)+fees)
  }
  const base={days:hasDuration?days:null,minutes:hasTime?minutes:null,knownCostsUSD:fees/100}
  if(!complete) return {...base,status:'incomplete',capitalUSD:null,spendUSD:null,withinBudget:null,usdDays:null,peakPrincipalUSD:null,usdPerPoint:null}
  const capitalUSD=(peak+cents(reserveUSD))/100
  return {...base,status:'estimated',capitalUSD,spendUSD:fees/100,peakPrincipalUSD:principal/100,
    usdDays:hasDuration?Math.round(principalDays*100)/100:null,
    withinBudget:budgetKnown?capitalUSD<=budgetUSD:null,
    usdPerPoint:pointsKnown && officialPoints>0?fees/100/officialPoints:null}
}
