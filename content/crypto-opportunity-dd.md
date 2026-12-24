---
name: crypto-upcoming-research
version: 1.0.0
description: >
  Research, audit, filter, and curate upcoming crypto opportunities (Pre-TGE airdrops, Post-TGE
  Season 2/3+ farms with real revenue & active users, NFT mints, and claim windows) for the
  Crypto Bros Upcoming Project radar. Evaluates founder track record, how the project works with
  a visual flow diagram, revenue vs. token value accrual, VC/tokenomics deal-breakers, First-Mover
  Advantage verdict, and active deadline gating. Do NOT use for price predictions, financial advice,
  leverage trading signals (pair with `gcr-crypto-rules` or `ai-trading-system` instead).
---

# Crypto Upcoming Project Research & Due Diligence Skill

> **Core Mandate:** Curate **high-signal, still-actionable** opportunities for **Crypto Bros / Upcoming Project**. Prioritize real revenue, verified users, transparent token value accrual, and active deadlines—whether **Pre-TGE (never launched a token)** or **Post-TGE (Season 2, 3+)** if the fundamentals are genuinely strong.

---

## 0. Eligibility & Deadline Gate (Run First)

Before doing a deep dive, verify the project passes these three gates against the current date (`WIB / UTC+7`):

1. **Lifecycle Fit (Allowed):**
   - **Pre-TGE:** Has never launched a token; confirmed or credible points/airdrop/testnet/early mint.
   - **Post-TGE (Season 2, 3+):** Already has a token **ONLY IF** it proves real protocol revenue, sticky active users, and ongoing meaningful rewards (not dead emission farming).
2. **Deadline Status (Auto-Classify):**
   - `ending_soon`: Closes within `<= 7` days (prioritize at the top).
   - `active`: Open now, ongoing season, or `> 7` days left.
   - `upcoming`: Announced start date in the future.
   - `expired`: Snapshot passed or deadline closed $\rightarrow$ **Archive to `Expired`; never list as actionable.**
3. **Safety & Wallet Hygiene:**
   - Verify HTTPS official links only (flag unverified X/Telegram links).
   - Tag speculative/free NFT mints with **`Burner Wallet`**.
   - Move shutting-down, limited-mode, or exploit-hit protocols to **`Red Zone / Skip`**.

---

## 1. The 5-Pillar Due Diligence Scorecard

Score every candidate project `PASS` (🟢), `WARN` (🟡), or `FAIL` (🔴) with a 1-line evidence-backed reason:

| Pillar | What to Audit | Deal-Breaker Trigger |
| :--- | :--- | :--- |
| **1. Product & Mechanics** | Core problem solved, B2B vs. B2C, architecture (CLOB, AMM, RFQ, L2 rollup, AI/compute, NFT), external dependencies. | Vaporware with no working product/demo or pure ponzi loop. |
| **2. Revenue & Value Accrual** | Real cash flow source (fees, spread, mint, royalties, SaaS), net margin, **Equity vs. Token split**, buyback/burn, real yield, or fee sharing. | **HARD FAIL** if all revenue stays in private equity with zero value accrual to the token. |
| **3. Founder & Track Record** | Education, prior exits/roles (HFT, Big Tech, Tier-1 DeFi), `doxxed` vs. `pseudonymous`, past rug pulls/exploits, **engineer vs. marketing ratio**. | History of abandoned NFTs, unexplained exploits, or anonymous team asking for high TVL. |
| **4. First-Mover & PMF** | Ground-up innovation vs. fork/copy-cat, organic users/volume **before** points/incentives, retention once subsidies stop, moat (liquidity, switching cost). | Pure copy-cat losing all TVL/volume the moment points end. |
| **5. Tokenomics & VC Structure** | Backers, raise valuation/FDV, community allocation (`>= 25–30%` healthy) vs. VC + team (`> 40–50%` risk), cliff/vesting, **Low Float / High FDV**. | **HARD FAIL** on predatory unlock schedules or extreme Low Float / High FDV dilution. |

### Final Verdict Logic
- **`COOK` (High Conviction):** Strong fundamentals + active deadline + `0` hard fails (Pre-TGE or high-revenue Post-TGE S2/S3+).
- **`WATCHLIST`:** Promising early tech or founder, but missing tokenomics/revenue clarity or unconfirmed reward mechanics.
- **`SKIP` (Deal-Breaker):** Fails **Pillar 2 (Revenue/Value Accrual)** AND **Pillar 5 (Tokenomics/VC)**—do **not** allocate serious capital or long-term farming time regardless of hype.

---

## 2. Mandatory Breakdown Structure (Per Project Dossier)

For every researched project, output all 7 blocks concisely (no filler prose):

1. **Executive Summary (1–2 Sentences):** What it is, lifecycle (`Pre-TGE` vs. `Post-TGE S2/S3+`), chain, cost (`Free` / `Capital` / `Compute`), and exact deadline (`WIB`).
2. **Founder & Team Track Record:** Doxxed status, notable background, past shipped products (or failed/abandoned ones), and engineering credibility.
3. **Visual Flow Diagram (How It Works & Money Flow):** Always include a clean Mermaid or ASCII flow diagram showing:
   ```text
   [User / LP] ──(Action/Capital)──► [Core Protocol] ──(Fees/Yield)──► [Revenue Pool / Treasury]
                                            │                                     │
                                     (Points / Token / NFT)             (Buyback / Yield / Equity)
                                            ▼                                     ▼
                                     [Reward Distribution]             [Token Holder vs. Equity]
   ```
4. **How They Make Money (Monetization & Funding):** Revenue sources, latest verified TVL/volume/users, backers/raises, and clear answer to: *"Does protocol revenue benefit token holders or only equity shareholders?"*
5. **First-Mover Advantage (FMA) Verdict:** Classify strictly as:
   - **`First-Mover`** (genuinely new primitive/market with moat),
   - **`Fast Follower`** (improved UX/architecture over an existing leader), or
   - **`Fork / Copy-Cat`** (minimal differentiation).
   Add 1–2 sentences explaining why (network effect, liquidity, tech edge, or pure incentive farming).
6. **5-Pillar Scorecard Table:** `🟢 PASS` / `🟡 WARN` / `🔴 FAIL` + 1-line proof per pillar + final verdict (`COOK` / `WATCHLIST` / `SKIP`).
7. **Action Checklist & Risk Flags:** Step-by-step tasks that can still be done **before the deadline**, estimated cost, Sybil/dilution note, `Burner Wallet` warning (if speculative NFT/new site), and clickable `Source:` links with `asOf` date.

---

## 3. Research & Data Hygiene Rules

- **Never fabricate numbers or URLs:** If FDV, allocation %, revenue, or official links are unavailable, mark them explicitly as `Not disclosed` / `Unverified`.
- **Always stamp `asOf`:** Include the exact research date (`YYYY-MM-DD`) so deadlines and Season 2/3+ metrics stay auditable.
- **Anti-Sybil & Capital Efficiency:** Note whether farming rewards capital volume, unique transactions, compute, or social/builder contribution.
- **One-Paragraph Summary Cap:** Keep card summaries strictly 1 sentence and move deep tables/founder bios into collapsible dossier sections for mobile (`360px+`) readability.

---

## 4. Integration Contract (For Crypto Bros `/upcoming`)

When formatting output for the **Crypto Bros** codebase, map each project into these fields:
- `slug`, `name`, `category` (`airdrop | claim | nft | public_sale | red_zone`), `lifecycle` (`pre_tge | post_tge_season`)
- `chain`, `costType` (`free | capital | compute`), `startIso`, `deadlineIso`, `deadlineLabel`, `officialUrl`
- `firstMoverVerdict` (`first_mover | fast_follower | fork`), `firstMoverReason`
- `founder`, `revenueModel`, `tokenomics`, `flowSteps[]`
- `scores` (`product | revenue | founder | originality | tokenomics`), `verdict` (`cook | watchlist | skip`)
- `actionChecklist[]`, `riskFlags[]`, `asOf`, `sources[]`