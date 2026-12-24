---
name: crypto-upcoming-research
version: 1.1.0
description: >
  Research, audit, filter, and curate upcoming crypto opportunities (Pre-TGE, Post-TGE Season 2/3+,
  high-revenue Post-TGE protocols, NFT mints without tokens, and active claims) for Crypto Bros
  `/upcoming`. Enforces strict word caps (zero slop), granular capital tiers (`free` to `$1,000+`),
  verified `officialLinks` & typed `sources`, a 5-pillar due diligence scorecard, visual flow steps,
  and First-Mover verdict. Do NOT use for price predictions, financial advice, or leverage trading
  signals (pair with `gcr-crypto-rules` or `ai-trading-system` instead).
---

# Crypto Upcoming Project Research & Due Diligence (`v1.1.0`)

> **Core Mandate:** Curate **high-signal, still-actionable** opportunities with **zero word slop**. Keep research data strictly separated from UI meta-commentary so every entry renders cleanly inside the **Crypto Bros** card & dossier layout.

---

## 0. Hard Data Hygiene & Anti-Slop Rules

1. **Output Language Lock:** Always emit UI-facing fields in **English** (`Skipped / Red Zone`, never mixed ID/EN).
2. **Zero-Slop Word Caps:**
   - `summary`: **max 14 words** (1 crisp sentence, no hype adjectives).
   - `scores[pillar].note`: **max 10 words** (evidence only).
   - `chain`: short canonical name (`Arbitrum`, `Base`, `Ethereum`, `Arc`). Put migration notes inside the dossier, never in card chips.
   - `riskFlags`: short 2–4 word chips (e.g., `Burner wallet`, `Snapshot closed`, `Unverified tokenomics`).
3. **No Fabricated Data:** Never invent URLs, X handles, FDV, minimum capital, or allocation percentages. Use `null` or `"Unverified"` when unavailable.
4. **No Contradictory Labels:** Collections without a token (e.g., commemorative NFTs) **MUST** use `lifecycle: "no_token"` — **never** label them `pre_tge`.
5. **Single Source of Truth:** Publish this skill file directly from one source file (`src/content/crypto-opportunity-dd.md`) so the `/upcoming` **"Read Skill"** drawer always matches the active rules.

---

## 1. Eligibility, Lifecycle & Capital Tier Gates

Run these checks against the current date (**WIB `UTC+7`**) before scoring:

### Lifecycle Classification
- `pre_tge` — Has never launched a token; confirmed or credible points/airdrop/testnet.
- `multi_season` — Post-TGE protocol running Season 2, 3+ with active incentives.
- `post_tge_rev` — Post-TGE protocol with verified real revenue and sticky organic users.
- `no_token` — Collectible/NFT mint or utility with **no token planned**.

### Deadline Status (Auto-Computed)
- `ending_soon`: `deadlineIso` valid and `<= 7` days from now.
- `active`: Open now, `> 7` days left.
- `ongoing`: Open season with no published end date (`deadlineIso: null`).
- `upcoming`: `startIso` in the future.
- `expired`: Snapshot/deadline passed $\rightarrow$ **Move to `Expired`; never list as active.**

### Capital Tier (`capitalTier`)
Always assign one exact tier (if no hard minimum exists, set `capitalEstimated: true`):
- `free` — `$0` cost and no gas required (social/claim/testnet faucet).
- `gas_only` — Free mint/claim, gas `< $10` (e.g., Base L2 gas).
- `under_100` — `$10 – $99`.
- `100_499` — `$100+` (`$100 – $499`).
- `500_999` — `$500+` (`$500 – $999`).
- `1000_plus` — `$1,000+` liquidity/volume farming.
- `compute` — Hardware/GPU/agent resources instead of cash deposit.

---

## 2. The 5-Pillar Due Diligence Scorecard

Score every candidate `pass` (🟢), `warn` (🟡), or `fail` (🔴) with a **max 10-word** evidence note:

| Pillar | What to Audit | Deal-Breaker Trigger |
| :--- | :--- | :--- |
| **`product`** | Core problem, B2B/B2C, architecture (CLOB, AMM, RFQ, L2, NFT, AI). | Vaporware / no working product. |
| **`revenue`** | Real fees/mint/royalties, net margin, **Equity vs. Token value accrual**. | **HARD FAIL** if 100% revenue stays in equity. |
| **`founder`** | Background, exits, `doxxed` vs. `pseudonymous`, past rugs/exploits. | History of abandoned projects or exploits. |
| **`originality`** | First-mover innovation vs. fork, organic PMF before points/subsidies. | Pure copy-cat losing all users post-points. |
| **`tokenomics`** | Backers, valuation/FDV, community share (`>= 25%`), unlock/vesting risk. | **HARD FAIL** on predatory Low Float / High FDV. |

### Final Verdict Logic
- **`cook`** — Strong fundamentals, active deadline, `0` hard fails.
- **`watchlist`** — Promising setup/founder, but missing tokenomics, revenue, or confirmation.
- **`skip`** — Fails **both `revenue` AND `tokenomics`**, shutting down, or expired/low-signal.

---

## 3. Structured Links & Verification Sources (No `Sources: [1]`)

Never output anonymous footnote numbers (`[1]`). Always split into two structured blocks:

- **`officialLinks`:** `{ website, app, x, discord, telegram, docs, github, explorer, contract }` (each HTTPS URL or `null`).
- **`sources`:** array of `{ label, type: "official" | "analytics" | "explorer" | "audit" | "news", url, checkedAt }`.
  - Preferred verification sources: Official Docs, **DefiLlama**, **Tokenomist**, **CryptoRank**, **Token Terminal**, **Dune**, and on-chain explorers.
- **`Skipped / Red Zone` entries:** Always include `name`, `reason` (max 10 words), `checkedAt`, and `evidenceUrl`.

---

## 4. Output Schema (JSON Contract for Crypto Bros `/upcoming`)

```json
{
  "slug": "kebab-case-id",
  "name": "Project Name",
  "category": "airdrop | claim | nft | public_sale | red_zone",
  "lifecycle": "pre_tge | multi_season | post_tge_rev | no_token",
  "chain": "Arbitrum",
  "summary": "Max 14 words explaining what it is and the current action.",
  "capitalTier": "free | gas_only | under_100 | 100_499 | 500_999 | 1000_plus | compute",
  "capitalLabel": "Est. $100+",
  "capitalEstimated": true,
  "startIso": null,
  "deadlineIso": "2027-02-27T00:00:00Z",
  "deadlineLabel": "Feb 27, 2027 · 07:00 WIB",
  "verdict": "cook | watchlist | skip",
  "firstMoverVerdict": "first_mover | fast_follower | fork",
  "firstMoverReason": "1 concise sentence.",
  "estimatedValue": {
    "label": "$320M–$960M pool",
    "basis": "derived | verified | unverified"
  },
  "flowSteps": [
    { "actor": "User", "action": "Deposits USDC", "valueFlow": "Liquidity" }
  ],
  "founder": {
    "name": "Team / Founder",
    "status": "doxxed | pseudonymous | undisclosed",
    "trackRecord": ["1 crisp bullet"]
  },
  "revenueModel": {
    "source": "Trading fees / mint",
    "tokenVsEquity": "Clear accrual split",
    "marginNote": "Unverified"
  },
  "tokenomics": {
    "communityPct": "32%",
    "insiderPct": "50%",
    "unlockRisk": "12m cliff, 36m vesting"
  },
  "scores": {
    "product": { "status": "pass", "note": "Max 10 words." },
    "revenue": { "status": "pass", "note": "Max 10 words." },
    "founder": { "status": "warn", "note": "Max 10 words." },
    "originality": { "status": "pass", "note": "Max 10 words." },
    "tokenomics": { "status": "warn", "note": "Max 10 words." }
  },
  "actionChecklist": ["Concrete step before deadline"],
  "riskFlags": ["Burner wallet"],
  "officialLinks": {
    "website": "https://...",
    "app": "https://...",
    "x": "https://x.com/...",
    "discord": null,
    "telegram": null,
    "docs": "https://...",
    "github": null,
    "explorer": null,
    "contract": null
  },
  "sources": [
    { "label": "Official Docs", "type": "official", "url": "https://...", "checkedAt": "2026-12-24" }
  ],
  "asOf": "2026-12-24"
}
```

---

## Changelog
- **`v1.1.0`:**
  - Added granular `capitalTier` (`free` to `1000_plus` + `compute`) and `capitalEstimated`.
  - Added `lifecycle: "no_token"` to prevent mislabeling non-token NFTs as `PRE TGE`.
  - Enforced strict **English** output and **Zero-Slop Word Caps** (`summary <= 14 words`, `score note <= 10 words`, short `chain`).
  - Split `officialLinks` (X, Discord, Telegram, Docs, Explorer) from typed `sources` (removing anonymous `Sources: [1]`).
  - Added `checkedAt` + `evidenceUrl` requirement for `Skipped / Red Zone` items.