---
name: crypto-upcoming-research
version: 2.0.0
description: >
  Research early projects, pre-TGE opportunities, later seasons, claims and NFT launches for Crypto Bros.
  Score the evidence, separate action eligibility, and maintain an independent NFT benchmark since 2026.
---

# Crypto Bros · Upcoming Project Research & Due Diligence
**Methodology v2.0.0 · Asia/Jakarta (WIB, UTC+7)**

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
    "version": "2.0.0", "track": "early", "stage": "never", "projectType": "DEX router",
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
