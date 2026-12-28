---
name: crypto-upcoming-research
version: 2.1
description: >
  Research early projects, pre-TGE opportunities, later seasons, claims and NFT launches for Crypto Bros.
  Score the evidence, separate action eligibility, and maintain an independent NFT benchmark since 2026.
---

# Crypto Bros Research v2.1
**Asia/Jakarta (WIB, UTC+7)**

Rank research priority from 0 to 100. Show evidence quality, action availability and risk separately. A high score can mean “watch this founder closely” even when there is nothing to claim. Never present the score as a price forecast, return estimate, airdrop guarantee or trading instruction.

[Discovery](#1-discovery-and-eligibility) · [Scoring](#2-scorecard-and-tiers) · [NFT cases](#3-nft-research) · [Verdicts](#4-verdict-confidence-and-deadlines) · [JSON](#5-sources-and-output-schema)

## 1. Discovery and eligibility

- Research without a preset maximum on candidates, sources, search passes, project age or report length. Follow credible leads across official announcements, grant cohorts, hackathons, developer activity, testnets, launches, marketplaces, explorer records and independent analytics. Search both emerging teams and established protocols. Trace founders back to previous work. Seek disconfirming evidence.
- Follow related accounts, contracts, competitors and new leads until more checks stop changing material findings or accessible evidence runs out. Deduplicate by project, chain, contract and action window. If constrained, label coverage partial, report the gap and retain a continuation list. Never silently truncate to a top N. Keep concise card limits separate from research depth.
- Verify first-party identity, eligibility, dates, fees, minimum capital, risks and official destinations. Check active windows in WIB. Treat a closed earning snapshot and an open claim as different actions. Keep an existing-holder claim visible only to eligible users. Never imply a new user can farm it.
- Maintain distinct lists for **Open**, **Upcoming**, **Early Radar**, **NFTs**, **Expired** and **Skipped / Red Zone**. Show each candidate once with applicable filters. Sort by score within the relevant track and availability, breaking ties by confidence then nearest verified deadline. Make urgent eligible claims easy to find regardless of grade.
- Record `pre_tge` for a project with evidence of no prior native token event. Record whether a token or reward is actually confirmed separately. Check predecessor tokens, migrations and rebrands. Points alone do not prove a future distribution. Use `multi_season` for post-TGE Season 2+, `post_tge_rev` only for post-TGE projects with verified revenue and retained users, and `post_tge` for other launched tokens. Prefer `multi_season` when both apply. Use `no_token` for standalone collectibles without a token plan, `unknown` for unresolved history. Never infer pre-TGE from an NFT mint.
- Use **early** for concept, prototype and pre-revenue teams without a known prior TGE. Use **protocol** for operating products and all post-TGE opportunities. Use **nft** whenever the opportunity is the collectible itself. For a hybrid, assess token dependencies as risks and score any distinct token campaign separately. Keep a standalone non-token product outside token-stage scoring when no crypto opportunity exists.

## 2. Scorecard and tiers

Give each applicable factor an integer rating from 0 to 10. Use 0 for demonstrated failure, 2 for weak evidence, 5 for credible baseline, 8 for strong differentiated evidence and 10 for exceptional proof. Interpolate with a reason. Record unavailable evidence as `null`, contributing zero **confirmed points** with an explicit gap. Never treat a gap as a failed test. Use the right stage-specific weights so missing future milestones do not count against an early team.

| Factor | Early | Protocol | NFT |
|---|---:|---:|---:|
| Founder or creator | 25 | 20 | 20 |
| Originality and first mover | 25 | 15 | 20 |
| Product or experiment | 10 | 10 | — |
| Moat | 10 | 10 | — |
| Network effects | 5 | 10 | — |
| Revenue model | 5 | 10 | — |
| Token economics | — | 5 | — |
| TGE stage | 10 | 10 | — |
| Supply and mint design | — | — | 15 |
| Collector demand | — | — | 15 |
| Durability | — | — | 10 |
| Market quality | — | — | 10 |
| Organic hype | 10 | 10 | 10 |
| **Total** | **100** | **100** | **100** |

For every row except stage and hype, multiply weight by rating and divide by 10. Sum these contributions. Add hype as `hypeScore / 10` and stage as direct points exactly once. Keep one decimal. Assign **S ≥85**, **A ≥75**, **B ≥60**, **C ≥45**, **D <45**. These are editorial research priorities. Do not translate them into probabilities.

### Founder and creator

Use the strongest verified route for a contributing founder. Show a separate founder grade of S for 9–10, A for 8, B for 7, C for 5–6, D below 5 and Unverified for null. Record their role, dates, evidence and continued involvement. Do not add credentials across people, count advisers as founders or give the same achievement multiple bonuses.

| Rating | Evidence route |
|---:|---|
| 10 | Founded or led a shipped product with verified sales or revenue over US$10M, or a documented acquisition over US$10M. Separate sale price from operating revenue. |
| 9 | Repeated relevant launches with independently verified adoption or exceptional creator delivery. |
| 8 | Verified study at an Ivy League or top US institution such as Stanford, MIT or Caltech, **or** ownership of a significant relevant launch. Document the basis for other schools. |
| 7 | Meaningful prior work on a relevant product, protocol, research project or public creative body with attributable contributions. |
| 5 | Credible domain experience or an attributable, technically specific design without verified delivery. |
| 1–4 | Weak role evidence or a substantiated pattern of execution problems. |

Report program, degree status and source accurately. Distinguish coursework and short certificates from enrollment. Verify the US$10M measure, period, currency and role. Exclude fundraising, valuation, TVL, gross trading volume and unrelated employer sales. A self-report alone cannot unlock the top route. Credit pseudonymous creators through signed releases, linked work and verifiable provenance. Keep originality independent of biography.

### Product, originality and economics

- **Product** — Identify project type, customer and painful alternative. Map actor → action → value received. For early teams assess a falsifiable experiment, feasibility, working demo and milestone. For live products require repeat use or retention after rewards decline.
- **Originality** — Compare dated predecessors in the same market. Give 9–10 for a demonstrated first model or experiment with meaningful advantage, 8 for a compelling testable mechanism even before launch, 6–7 for a material improvement, 3–5 for modest adaptation and 0–2 for a cosmetic fork. Record `first_mover`, `fast_follower`, `fork` or null. Explain who did what first and what persists once copied. With incomplete prior art, use “first observed” and avoid categorical claims.
- **Moat** — Identify the scarce asset and replication cost, such as exclusive distribution, proprietary data, integrations, trust or switching friction. Score an untested mechanism at most 6. Reserve 8+ for evidence competitors struggle to replicate it.
- **Network** — State who benefits when one more participant joins, through which mechanism and by how much. Look for better fills, greater matching probability or more useful reusable contributions. Score models without observed effects at most 6. Followers and referral loops alone do not demonstrate network effects.
- **Revenue** — Trace payer → fee or price × activity → supplier share → protocol revenue → incentives and costs → equity, treasury or token holders. For a DEX separate LP fees from take rate, for lending separate interest paid from reserve income, for infrastructure examine usage fees, for a marketplace separate GMV from commission. Label period, currency, recurring share and net margin where available. For early projects score plausible payer, pricing and unit economics even at zero sales. Label modeled inputs and never report forecasts as earned revenue.
- **Tokenomics** — Inspect circulating supply, FDV, float, backers, vesting, next unlocks, insider share and incentive budget. Check community share against the 25% reference and explain actual access. Make 100% equity capture a hard failure for a thesis reliant on token cash flows. Reject documented predatory float and insider unlock structures. Never mark unreleased tokenomics as evidence of abuse.

### TGE stage points

| Stage key | Points | Rule |
|---|---:|---|
| `never` | 10 | Verified no prior TGE, including a pre-TGE Season 2 |
| `unknown` | 5 | Unresolved history, watchlist only |
| `post` | 6 | Already launched, first or unspecified season |
| `s2` | 3 | Post-TGE Season 2 |
| `s3plus` | 1 | Post-TGE Season 3 or later |

For a launched token with **verified current circulating market cap strictly above US$1,000,000,000**, restore the stage row to 10. Preserve the actual lifecycle. Check timestamped circulating supply × spot USD price against an independent market source and reconcile conflicting estimates. Keep historical peak, launch FDV, current FDV, company valuation, TVL and NFT floor cap separate. At exactly US$1B, unknown supply, stale quotes or unresolved disagreement, retain ordinary points. Never waive risk or eligibility checks. With 71 other points, a protocol scores 81 before TGE, 77 after launch, 74 in S2, 72 in S3+, or 81 with the exception.

### Hype Score · 0–100

Compare the latest seven complete days with the prior seven and similar stages, chains, categories and supply sizes. For fresh launches use aligned hours since announcement or mint, state the shorter window and lower confidence. Collect timestamps and denominators. Rate each dimension 0–10 using the same anchors.

1. `velocity` — Growth of independent authors or search interest relative to baseline. Avoid ratios from zero.
2. `quality` — Share of substantive, unsponsored discussion or original work by credible participants.
3. `breadth` — Spread across unrelated communities, platforms or collector groups after deduplication.
4. `conversion` — Share moving from attention to observable demos, contributions, eligible registrations or distinct bidders.
5. `persistence` — Continued engagement after the announcement, giveaway or campaign ends.

Compute `2 × sum(five ratings)`. Exclude bots, referrals, recycled posts, paid promotion, circular trades and related wallets where identifiable. Cap at 20/100 for substantiated coordinated manipulation and show the evidence. Cap an uncorroborated social-only signal at 3 per observed dimension. Never substitute raw followers, sold-out status or a single influencer for organic demand. Use independent inputs for the level of demand and change in attention. Show missing dimensions, mark all-missing hype as unmeasured and give it no confirmed points.

## 3. NFT research

Evaluate art, PFPs, generative systems, memberships, games and experiments on their own terms. Skip all token, TGE and protocol revenue rows. A deliberate no-token launch incurs no deduction.

| Factor | What to establish |
|---|---|
| Creator | Apply the founder routes to relevant creators. Check attribution, delivery, prior collector retention, provenance and rights. |
| Originality | Identify the visual or technical contribution and compare predecessors. Reward a genuinely new format, interaction or experiment even before a mint. |
| Supply | Compare effective float, reserves, team wallets, dilution, price plus gas, mint caps, reveal and distribution fairness with realistic demand. |
| Collectors | Pre-mint, verify distinct engaged collectors and credible commitments relative to supply. Post-mint, check independent buyers, repeat participation, holder concentration and retention. |
| Durability | Identify what survives the launch. Consider art, provenance, metadata permanence, enforceable access, community creation or repeat use. An art collection needs no utility promise. |
| Market | Pre-mint, examine pricing versus comparable sales, transferability and access. Post-mint, inspect listings near floor, spread, bids, sales near floor, volume and buyer diversity. Cap at 2/10 when the only price evidence is one unsupported listing. |
| Hype | Use the five dimensions above. Distinguish durable collector interest from allowlist farming. |

### Post-launch benchmark since 1 January 2026

1. Refresh the cohort on every NFT research run. Match canonical collection, chain and contract. Verify the first public mint or release on or after 2026-01-01 and before the observation. Separate editions, remints, derivatives and migrations. Group ETH-denominated L2 observations separately. Do not mix converted prices into the native ETH cohort.
2. Record mint price, supply, earliest documented post-launch **collection floor >0.1000 ETH**, observed high, latest floor, best bid, nearby listings, sales and independent buyers with dates and sources. Distinguish `from_below` (earlier floor ≤0.1 proven), `above_at_first_observation` and `unverified`. A free mint, a high mint price, a rare sale, a bid or an average cannot prove a crossing. Do not call a first observed quote the first-ever crossing.
3. Keep separate labels for a quoted hit, market support and persistence. Require multiple independent sellers near floor plus at least three unrelated near-floor sales within 24 hours for a supported hit. Define near as within 10% of the reference floor. Require seven consecutive daily closes above 0.1 for sustained status. Flag wash risk and suspicious gaps. Mark missing history unknown. Capture D1, D7 and D30 after mint, drawdown from documented high and net change versus paid mint after fees, where available. For free mints report the ETH difference, never an infinite multiple.
4. Match controls on chain, period, category, mint price, supply and creator maturity. Compare the same age windows. Separate collection-only and token-linked cases. Use only information available at the prediction cutoff for pre-mint scoring. Never award extra points for a future outcome. Report sample size, missingness and selection bias before suggesting any weight changes.

### Historical cases · reviewed 25 December 2026

Use these examples to test specific hypotheses. The seven above-threshold examples and two comparisons form a selected sample. Do not infer a population hit rate. Prices are historical collection asks. Recheck mutable pages and contracts before live use. Do not infer sustained demand from any row alone.

- **Argonauts · Ethereum, August.** [NFT Culture](https://www.nftculture.com/nft-news/argonauts-sells-out-in-minutes-and-it-might-signal-a-return-to-what-nfts-were-supposed-to-be/) reported a mint around 0.12 ETH. [OpenSea](https://opensea.io/blog/articles/opensea-digest-august-28-2026) describes a.c.k.'s on-chain art. [24 Dec market data](https://egamers.io/nft-collections/argonauts/) showed 0.264 ETH, a 0.25 WETH top offer and 739 sales in 30 days. The bid was about 5.3% below the ask. Examine prior creator demand and market depth. Launch pricing already exceeded the threshold.
- **Slonks · Ethereum, May.** [Odaily](https://www.odaily.news/en/post/5210638) dates the launch to 1 May. [Foresight News](https://www.bitget.com/amp/news/detail/12560605401070) reported 0.151 ETH on 7 May. [Gate](https://miniapp.gate.com/blog/slonks-nft-surges-over-25x-in-two-days-why-is-the-nft-market-turning-back-to-ai-generated-assets) reports a move from below 0.01 on 6 May to above 0.25 on 8 May. This is a reported crossing from below. Score the AI experiment separately from linked token mechanics and check survival after the spike.
- **Identity MD · Ethereum, May.** [Bankless](https://www.bankless.com/read/inside-imd-ethereum-s-new-ai-swarm-experiment) links the free mint to Fren Pet's developer and NFT-gated agents. Its [24 Sep report](https://www.bankless.com/read/new-nft-cathedrals-are-going-up-everywhere) quotes 1.7 ETH. Investigate what holders actually do and whether usage survives token rewards. Never backfill September functionality into the May score.
- **StonkBrokers · Robinhood Chain, July.** [PANews](https://panews.io/articles/019fff9e-bd0d-7459-9735-1abd16a77c05) reports 4,444 free mints on 17 July and a floor above 11 ETH on 14 August. Track token-bound assets, activation costs and dependence on the chain separately. The same report puts Spritehood Wisps at 0.0125 ETH despite a 53-minute sellout. Supply and launch excitement alone give weak comparisons.
- **The Doomed Machine · Ethereum, September.** [OpenSea](https://opensea.io/collection/the-doomed-machine/overview) describes 150 programmable art editions. [24 Dec data](https://egamers.io/nft-collections/the-doomed-machine/) showed a 1 ETH historical high, 0.05 ETH floor and two 30-day sales. Treat the 95% decline from the quoted high as a warning about thin editions. The precise high date is unresolved.
- **Crawlers by Slava Rybin · Ethereum, October.** [24 Dec data](https://egamers.io/nft-collections/crawlers-by-slava-rybin/) showed a 0.138 ETH floor high, 0.0437 ETH later and 136 sales in 30 days. [Gargoyle](https://egamers.io/nft-collections/gargoyle/) in the same month and art category had 1,211 sales in 30 days but a high of 0.016 ETH. Compare turnover per item given 1,111 versus 6,888 items. This is a partial match only.
- **Biomorphic · Ethereum, October.** An [OpenSea snapshot](https://opensea.io/collection/biomorphic-by-cexagon/overview) reviewed 25 Dec showed 0.25 ETH with one listed item, no top offer and zero 24-hour volume. Tag as a thin quoted hit. Verify minted supply against the contract because page copy and minted counts differ.

## 4. Verdict, confidence and deadlines

Apply these rules in order. Never let a prestigious credential, a market cap exception or hype override a hard failure.

1. **Exclude unsafe or closed actions.** Send confirmed impersonation, malicious contracts, proven fraud, shutdowns and documented economic hard failures to `skip`. Archive expired actions. Keep unresolved security issues on hold without an action link. Explain verified risks without speculating about people.
2. **Keep Early Radar.** Always list an identifiable early project with a credible public artifact and either founder ≥7 **or** originality ≥8, even below normal cutoffs, with no revenue, token plan, campaign or live demo. A dated thesis with a testable mechanism can qualify. Include the strongest evidence, one falsifier and a concrete milestone to revisit. Use `watchlist` until actionable. Include original pre-mint NFT experiments under the same rule using creator or originality. Avoid showing the same project twice.
3. **Cook** — Require score ≥75, medium or high confidence, a verified open action, current official terms, known cost and eligibility, no hard failures or unresolved material safety concerns. For protocols require material economic terms relevant to the specific action. For NFT mints verify contract, mint terms and supply. Never require an NFT token launch. A genuinely free public demo or testnet can qualify before revenue. Keep the Early Radar flag as a filter when promoted. Describe only the verified action.
4. **Watchlist** — Keep remaining scores ≥60, credible upcoming launches, strong early exceptions and eligible claims requiring attention. Include any pre-revenue concept with a verified strong route in Early Radar even when the public artifact is only a written proposal. Clearly label claim-only cases and separate them from new opportunities. For scores below 60 without a retention reason use `skip` and log why.

**Confidence** — High requires primary evidence and independent corroboration of material claims. Medium requires a reliable primary record with only noncritical gaps. Low applies to unresolved material claims or a single uncorroborated thesis. Mark material conflicts and unknown lifecycle as watchlist at best. For an assessment with no credible evidence, hold for verification rather than inventing a numerical rank.

**Deadlines** — Compute at runtime. Use `expired` when the relevant end has passed, `upcoming` when the start is future, `ending_soon` when open with ≤7 days remaining, `active` when open longer and `ongoing` when expressly open without a published end. Use `unconfirmed` if opening cannot be established. Validate that start precedes end. Store ISO timestamps with offsets and display WIB. Never invent a midnight deadline.

**Capital tiers** — Use `free` for zero cost with no gas, `gas_only` for gas alone below $10, `under_100` for other positive amounts under $100, `100_499` for $100 to under $500, `500_999` for $500 to under $1,000, `1000_plus` from $1,000 and `compute` for hardware or agent requirements. Split nonrefundable fees, gas, recoverable deposits and volume requirements. Mark sourced estimates with `capitalEstimated: true`. Leave unsupported minimums null. Do not call unknown costs free.

## 5. Sources and output schema

Use English in Crypto Bros UI fields. Answer conversational questions in the user's language. Keep `summary` to one sentence of ≤14 words, each evidence note ≤10 words and each risk flag 2–4 words. Use canonical short chains. Put details, dates, calculations and uncertainties in the dossier. No research word cap. Supply a human-readable label and HTTPS URL for each verified source. Separate official links from evidence. Prefer first-party docs, explorer records, marketplace history, audited accounts, DefiLlama, Tokenomist, CryptoRank, Token Terminal and reproducible Dune queries. Identify syndicated duplicates.

For a normal scan show name, type, stage, tier, total, hype, confidence, verdict, next action or milestone, deadline, cost, top risk and evidence links. For machine output use the following contract. Retain the original card fields and put new calculations in `assessment`. Keep `scores` as the legacy five evidence indicators. Use `pass` for well-supported ≥7 ratings, `warn` for uncertainty or mixed evidence, `fail` only for verified material weakness. Use null for inapplicable indicators and render as N/A. For NFTs show the seven NFT rows from `assessment` instead of protocol indicators. Never coerce a new enum or null into a misleading legacy value. With a strict v1 importer, keep incompatible records and extra fields in a separate dossier keyed by slug pending UI support.

### Calibration examples

| Hypothetical case | Result | Editorial action |
|---|---|---|
| Every protocol input 8/10, S3, $1B circulating cap, $3B FDV | 72 + 1 = 73 · B | Watchlist. Exactly $1B does not qualify. |
| Same evidence, $1.1B verified circulating cap | 72 + 10 = 82 · A | Cook only when all action and safety checks pass. |
| No-token art mint with every NFT input 8/10 | 80 · A | Watchlist until opening is verified. |
| Verified $14M founder exit, public concept paper, no TGE, all other inputs 3/10 | 25 + 19.5 + 10 = 54.5 · C | Retain on Early Radar. Revisit the first prototype. |

**Synthetic Early Radar example** — This illustrates calculation and shape only. Replace all illustrative data and populate evidence before using a real record.

```json
{
  "slug": "demo-routing-lab",
  "name": "Demo Routing Lab",
  "category": "research",
  "lifecycle": "pre_tge",
  "chain": "Ethereum",
  "summary": "A routing experiment tests shared liquidity before a public demo.",
  "capitalTier": null, "capitalLabel": null, "capitalEstimated": false,
  "startIso": null, "deadlineIso": null, "deadlineLabel": null,
  "verdict": "watchlist",
  "firstMoverVerdict": null,
  "firstMoverReason": "The mechanism is distinct, but priority remains unresolved.",
  "estimatedValue": {"label": null, "basis": "unverified"},
  "flowSteps": [{"actor": "Researcher", "action": "Reviews design", "valueFlow": "No funds required"}],
  "founder": {"name": null, "status": "pseudonymous", "trackRecord": ["Previously shipped a routing library."]},
  "revenueModel": {"source": "Proposed execution fee", "tokenVsEquity": null, "marginNote": "Pre-revenue"},
  "tokenomics": {"communityPct": null, "insiderPct": null, "unlockRisk": null},
  "scores": {
    "product": {"status": "warn", "note": "Prototype lacks public results."},
    "revenue": {"status": "warn", "note": "Pricing hypothesis only."},
    "founder": {"status": "pass", "note": "Shipped routing library."},
    "originality": {"status": "pass", "note": "Distinct aggregation method with testable costs."},
    "tokenomics": null
  },
  "assessment": {
    "version": "2.1", "track": "early", "stage": "never", "projectType": "DEX router",
    "verifiedCurrentMarketCapUSD": null, "exception": false,
    "ratings": {"founder":8,"originality":8,"product":6,"moat":5,"network":4,"revenue":6},
    "hype": {"velocity":6,"quality":7,"breadth":4,"conversion":3,"persistence":5},
    "manipulation": false, "founderGrade": "A", "hypeScore": 50, "total": 71, "tier": "B",
    "confidence": "low", "earlyRadar": true, "deadlineStatus": "unconfirmed",
    "tokenConfirmed": false, "rewardConfirmed": false,
    "milestone": "Publish reproducible routing benchmarks.",
    "falsifier": "No cost improvement over existing routers.",
    "evidence": [], "nftBenchmark": null
  },
  "actionChecklist": ["Check for a reproducible public benchmark."],
  "riskFlags": ["No live demo", "Unconfirmed rewards"],
  "officialLinks": {"website":null,"app":null,"x":null,"discord":null,"telegram":null,"docs":null,"github":null,"explorer":null,"contract":null},
  "sources": [], "asOf": "2026-12-25"
}
```

- Use `airdrop`, `claim`, `nft`, `public_sale`, `research` or `red_zone` for category. Retain `doxxed`, `pseudonymous` or `undisclosed` for founder status and `derived`, `verified` or `unverified` for value basis. Never fabricate links, names, allocations, dates or valuations.
- For protocol ratings add `tokenomics` to the early rating keys. For NFT pre-mint cases set `preMint` to true. For NFT ratings use exactly `creator, originality, supply, collectors, durability, market`. Omit stage or use null for NFTs. Store `nftBenchmark` with chain, contract, mint date and price, timestamped floor observations, comparison class, crossing evidence, liquidity, persistence and missing history. Leave facts unknown where unsupported.
- Populate `sources` with `{label, type, url, checkedAt}`. Use `official`, `analytics`, `explorer`, `audit` or `news`. Attach `{factor, note, sourceUrls, observedAt}` evidence to the assessment for every material input. Distinguish observation time from check date. Include season, cap source, adjustment reason, per-factor points and gaps in the dossier. Keep skipped rows as `{name, reason, checkedAt, evidenceUrl}` with reason ≤10 words and null if no verified URL.
- Before delivery, recompute totals and tiers, test exact thresholds, confirm claim and snapshot windows separately, remove duplicate records, and check all active links. Render the website's Rendered Guide and Raw .md views from one methodology source.

## 6. Efficient farming and capital planning

Run this check for every project and every refresh, including previously rejected routes with material changes. Show a Farm Plan only for a genuine earning or participation opportunity. Do not change the research score or NFT benchmark. Rank farmability separately. Zero new qualified projects and zero worthwhile paid routes are valid outcomes. Keep evidence gaps distinct from both.

### Decide whether someone can still participate

1. Verify the official URL, contract where applicable, chain, terms, region, eligibility, new versus existing user, start, snapshot, deadline, withdrawal window and current tracking dashboard. Timestamp the check in WIB. Use official current rules over old guides. Cite each condition and cost, including quote time and unit. An unknown personal condition means conditional eligibility, never assume the user qualifies.
2. Record separate fields for earningStatus (open, upcoming, claim_only, closed, unverified, none), incentive (confirmed_reward, confirmed_points, speculative, none) and newUserEligible (true, false or null). Confirmed points do not prove token conversion. Check prior TGE and season resets. If the old snapshot closed, evaluate any new season independently.
3. Give a plan only for verified open actions. For claim_only, provide official eligibility check, claim cost and deadline for existing users separately. For upcoming or unverified access, show a watch trigger only. A tokenless NFT mint or early idea is not inherently farmable. For a live product with speculative incentives, limit recommendations to free exploration or ordinary use the user already intended. Never prescribe paid activity solely for a hypothetical drop. For confirmed points with no guaranteed conversion, provide the cost comparison for a points goal only. Prefer skipping when the only motivation is an unconfirmed payout.
4. Hard fails override any ranking. Do not guide geographic evasion, wash trading, self-referrals, fake activity or multi-wallet abuse. Never request keys or seed phrases, direct blind signatures, execute transactions or imply guaranteed eligibility. Verify destination and approvals, limit permissions and state withdrawal risks. Avoid borrowing or leverage to farm. When a paid route fails review, preserve an otherwise credible project on watchlist.

### Find the least costly useful route

- Define the target first, such as verifying a badge, completing an eligible action, reaching a published tier or earning an explicitly defined number of points. Record the evidence for each step as official requirement, optional documented boost or historical analogy. Never turn analogies into thresholds.
- Compare the cheapest legitimate route against a practical alternative and doing nothing. Consider funds already on-chain versus bridging, sponsored gas versus paid gas, direct versus additional protocol exposure, time locked and exit costs. Only compare routes with equivalent eligibility and a common horizon. Always include the user's constraints. If budget is unknown show estimates without assuming affordability.
- Prefer the simplest lower-risk route meeting the goal within the cash, expense and time limits. Remove a more expensive route when another achieves the same outcome with no worse exposure, effort or duration. Explain trade-offs where neither dominates. Only show an upgrade if independently verified incremental benefit justifies considering it. Show extra cost, extra capital, extra time and additional documented units. Stop when added effort has no documented benefit. If payout rules are opaque, label efficiency unknown and avoid invented daily tasks, volume targets or optimal deposits.
- Break down mandatory, optional and avoid actions. For each required step include ordered action, official link, chain, amount, timing or official cadence, purpose, incremental cost, completion proof and next check. Include prerequisites, enrollment, funding, tracker delay, verification, safe exit, cooldown and any later claim. Stop if credits fail to appear after the stated delay. Never repeat transactions just to test tracking.
- For DEX or perps measure fees on actual eligible notional, include both legs where relevant, spread, slippage, funding and liquidation exposure. Never generate artificial volume. For staking, lending and LPs examine time-weighting, caps, depeg, contract loss, withdrawal queues and impermanent loss. For bridges verify eligible routes, destination gas and the return leg. For testnets, quests and contributions check faucet, hardware, time and proof of accepted work. Never buy valueless test tokens for eligibility.

### Capital calculator

Quote native amounts and USD with time and conversion source. If useful include IDR with dated FX. Distinguish the official minimum from the practical starting balance. A missing minimum remains null. A verified absence of a minimum is different from a free route. If no budget is given, use the cheapest supported scenario as the baseline. If no defensible baseline exists, give the formula and ask only for missing details that would change the decision. Never assume deposited principal is guaranteed recoverable.

For each route provide low, base and stress costs using sourced quotes or visibly labeled sensitivity assumptions. Use the same target for each. Do not invent missing inputs. Quote both all-in starting balance and additional cash needed after usable existing balances, checking chain and asset. Budget fit alone never implies safety.

- Split the timeline into chronological non-overlapping phases at every principal, fee or duration change. Include entry, maintenance, withdrawal and return. Use all principal simultaneously committed in each phase, including locked positions and funds in transit. Do not sum reused principal or count trading volume as deposited cash. If exit gas must be paid before release, include it while principal remains committed.
- Sum all incremental nonrecoverable costs through each phase, including gas, approvals, bridge, protocol fees, execution losses and withdrawals. Avoid counting costs embedded in quotes twice. Include recurring fees multiplied by documented occurrences. Add any required nonspendable gas reserve once. Peak starting balance equals the largest phase principal plus cumulative spend at that phase, then add the reserve. Assume settled funds can be reused only when demonstrably available. Keep separate per-chain reserves if funds are not interchangeable.
- For ongoing programs state the horizon, first-week and recurring 30-day costs separately without duplicating one-time fees. Report peak principal, total spend, reserve, peak starting balance, USD-days (sum of principal × days), calendar duration and hands-on minutes. Report market and contract losses separately, including what could be lost if no reward arrives. If principal returns unchanged and rewards are zero, net cost is spend. Never count potential rewards as funding. Only compute spend per point when the official formula yields a defensible amount. Never convert points to dollars without binding terms.
- Use base peak starting balance for capitalTier, clearly mark estimates, and flag stress overruns. Known zero principal plus gas alone may use gas_only under the existing rule. If a material amount is unknown, return null totals, list known costs as partial and give the missing input or formula. Never call a partial quote free. Requote before use.

**Calculator input** — Pass one JSON object per route and scenario to farmBudget. Use a costsUSD object for every phase, even when verified zero. Use null for any unknown cost or principal. Reserve is additional cash held unused. The calculator cannot verify quotes, restrictions, market losses or missing rows.

```json
{"budgetUSD":55,"reserveUSD":1,"officialPoints":null,"phases":[
  {"committedUSD":50,"days":7,"minutes":8,"costsUSD":{"entry":1.2}},
  {"committedUSD":50,"days":0,"minutes":4,"costsUSD":{"exit":0.8}}
]}
```

Synthetic example only. The route needs $53 including $50 principal, $2 expenses and $1 reserve. Exposure is 350 USD-days and effort is 12 minutes. Doubling fees as a sensitivity test raises the balance to $55. This is not a campaign quote.

### Card and dossier output

Add a nullable farmPlan beside assessment in website records. Show status, incentive certainty, recommended route or skip reason, estimated peak cash, spend range and required time on the card. Keep details in a collapsible “How to farm” panel. Use this structure for each relevant entry.

- farmPlan fields — checkedAt, earningStatus, incentive, newUserEligible, eligibilityConditions, snapshotIso, deadlineIso, officialMinimumUSD, decision (participate, conditional, watch, claim_only, skip), reason, selectedRouteId, routes, stopConditions, nextCheck, historicalComparisons, sourceUrls.
- Each route — id, goal, eligibleAudience, prerequisites, ordered steps, optionalBoosts, avoid, scenarios (low, base, stress with inputs and results), incrementalCashUSD, exposureRisks, withdrawalPlan, completionProof, evidenceUrls. Include at least one concrete stop rule and the opportunity cost of doing nothing when known. Do not display a Farm CTA for closed, unsupported, unsafe or claim-only actions. Unknown fields remain null.
- On repeat runs retain first discovery, record changes in eligibility, caps, cost, route and rationale. Expire outdated recommendations when terms or windows change. Keep dated snapshots if storage is available. State when no prior data exists. Do not imply monitoring between runs.

### Historical calibration · six contrasting cases

Use historical size only for discovery. [CoinGecko's historical ranking](https://www.coingecko.com/research/publications/biggest-crypto-airdrops) uses peak prices, which cannot establish actual user profit. These retrospective examples were reviewed on 25 December 2026. Their rules do not transfer automatically to new airdrops.

| Historical distribution | Documented mechanism | Question for a new project |
|---|---|---|
| [Uniswap UNI](https://blog.uniswap.org/uni) | Historical callers had a flat 400 UNI allocation. LPs also had a separate time-sensitive calculation. | Does repeating the same action change the base award? Separate LP risk from basic participation. |
| [ENS](https://docs.ens.domains/dao/token/) | The 2021 distribution used an October 31 ownership cutoff. The documentation warns against assuming a repeat. | Is a new entrant already too late? Never spend on a historical condition alone. |
| [Optimism #1](https://github.com/ethereum-optimism/community-hub/blob/main/pages/op-token/airdrops/airdrop-1.mdx) | One repeat-user category required qualifying activity in four distinct weeks anchored to initial use, alongside base eligibility. | How does the campaign define a week? Can a new user still fit the required windows? |
| [Arbitrum ARB](https://docs.arbitrum.foundation/airdrop-eligibility-distribution) | Activity in different months and multiple qualifying categories mattered. Early qualifying points had special treatment and total points were capped. | Which milestone remains attainable? Avoid repeating completed criteria or assuming volume alone suffices. |
| [Jito JTO](https://www.jito.network/blog/jto-airdrop-eligibility-and-allocation-specifications/) | The JitoSOL points cohort had a 100-point threshold and tiered allocation. Other cohorts had different rules. | Does added capital reach a published tier? Compare marginal benefit and avoid extrapolating linearly. |
| [ZKsync ZK](https://docs.zknation.io/zk-token/faqs/zk-token-faqs) | The user allocation combined eligibility, time-weighted balances and multipliers. | Does remaining duration matter more than a last-minute deposit? Include USD-days and withdrawal risk. |

For each new plan cite the closest relevant mechanism and a counterexample, or state that none fit. Separate the facts visible before the snapshot from retrospective rules. When a distribution resolves, compare the saved plan with official outcomes, include disqualifications and zero-reward cases, and record unknowns. Track actual costs and timing only with evidence. Refresh comparisons when new public cases emerge. Do not quietly retune score weights, infer individual returns from aggregate size or claim automatic model training.
