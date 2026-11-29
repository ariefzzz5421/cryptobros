# Design — Crypto Bros

A locked design system for this app. Every page reads this file before visual
changes. Extend this system instead of inventing route-specific themes.

## Genre

Modern-minimal market intelligence with a technical neon identity. The brand
art carries the colour; application surfaces remain graphite, quiet, and
evidence-led.

## Macrostructure family

- App dashboards: market workbench with one dominant data surface, a compact
  rail for controls or rankings, and dense tables only after the visual summary.
- Research index: compact evidence ledger first, short teaching context second,
  and screened/excluded records last.
- Research article: research dossier with identity header, milestone strip,
  dominant chart, evidence notes, and sources.

## Theme

- `--color-paper`: oklch(14% 0.015 255)
- `--color-paper-2`: oklch(18% 0.018 255)
- `--color-paper-3`: oklch(22% 0.02 255)
- `--color-ink`: oklch(96% 0.01 255)
- `--color-ink-2`: oklch(76% 0.018 255)
- `--color-muted`: oklch(59% 0.018 255)
- `--color-rule`: oklch(30% 0.022 255)
- `--color-accent`: oklch(68% 0.17 252)
- `--color-accent-soft`: oklch(31% 0.08 252)
- `--color-focus`: oklch(78% 0.15 252)
- `--color-positive`: oklch(72% 0.14 214)
- `--color-negative`: oklch(69% 0.16 24)
- `--color-warning`: oklch(79% 0.15 82)

The blue accent occupies no more than five percent of a viewport. The supplied
Crypto Bros artwork may contain neon magenta, cyan, and amber, but those colours
stay inside the brand mark or a single brand wash—not inside data states.

## Typography

- Display: Space Grotesk (Google Fonts), weight 600–700, roman. All headings
  (h1–h3, card titles, brand name) are weight 700 with `-0.02em` tracking.
- Body: Inter (Google Fonts), weight 400–600.
- Mono: JetBrains Mono (Google Fonts), weight 400–700, tabular figures on
  every price, percentage, clock, and table number.
- Geist remains in the stacks as the locally hosted fallback.
- Display tracking: `-0.02em` on headings.
- Type anchor: `--text-display: clamp(2.35rem, 5.4vw, 5.8rem)`.

## Spacing

Use a four-point scale through named tokens only:

- `--space-3xs`: 0.25rem
- `--space-2xs`: 0.5rem
- `--space-xs`: 0.75rem
- `--space-sm`: 1rem
- `--space-md`: 1.5rem
- `--space-lg`: 2rem
- `--space-xl`: 3rem
- `--space-2xl`: 4.5rem
- `--space-3xl`: 7rem

## Motion

- Motion-cut by default.
- Hover and focus transitions use `--ease-out` for 180–220 ms.
- Data refreshes update in place without toast, flash, countdown, or layout jump.
- Reduced motion removes transforms and keeps opacity transitions under 150 ms.

## Microinteractions stance

- Silent automatic data refresh.
- Focus is immediate and visibly outlined.
- Hover communicates clickability through rule/accent changes, never scale-heavy
  effects.
- Loading preserves final layout height.

## CTA voice

- Primary: compact blue rectangular control with a 10px radius.
- Secondary: transparent control with one-pixel rule.
- UI copy is literal and concise in English, Indonesian, Simplified Chinese,
  and Japanese. Sourced research prose and provider content stay in their
  original language unless a reviewed translation is supplied.

## Per-page allowances

- Dashboard routes use no decorative imagery; the data surface is the visual.
- Research cards may use official token logos.
- Research articles may use data charts only.

## What pages MUST share

- Wordmark, accent placement, font stack, navigation rhythm, 4-point spacing,
  control radius, data state colors, source treatment, and footer restraint.
- Section headings use an eyebrow only when it provides real scope or timeframe.

## What pages MAY differ on

- Workbench rail position.
- Table density.
- Article chart height.
- Which live metric receives the accent.

## Crypto Bros identity and navigation

- The user-supplied `Crypto Bros.png` is the canonical brand artwork. A locally
  optimised crop is the header mark and favicon; the full source stays in the
  repository for high-resolution use.
- The visible product name is **Crypto Bros** on every route. “Memecoin
  Heatmap” is a feature or route label, never the company identity.
- The desktop header contains the brand at left and two controls at right:
  theme and a three-line navigation button. The navigation button
  never includes the word “Menu”.
- The menu opens a viewport drawer/mega-panel organised into Market and
  Research columns. It is keyboard reachable, closes with Escape/backdrop/route
  selection, traps no content, and restores focus to the launcher.
- A compact language control sits beside the theme switch. It supports English,
  Indonesian, Simplified Chinese, and Japanese, persists the preference, and
  updates the document language. English is the fallback.

## 2026 extension: themes, identity, and source imagery

- The graphite-blue system remains the default dark theme. The light theme is a paper-blue translation of the same tokens, spacing, hierarchy, and data colors.
- The supplied neon Crypto Bros duo and Bitcoin mark is the product identity.
- Official chain marks identify a network in dense tables. Country flags identify jurisdictions in rankings and tables. Neither is decorative background imagery.
- Source panels use the existing border, radius, and type tokens. External links name both the source and the field it supports.
- The 2026 index uses short evidence previews with launch, crossing, documented market-cap peak, sourced price ATH/date, and calendar days from launch to price ATH. Creator attribution, contract, current snapshot, article, chart, and direct sources live on one routed dossier per token.
- Light/dark switching redraws canvas and SVG data visualizations with refreshed CSS-token values.

## Compact evidence-ledger extension

- The 2026 route is a two-column preview ledger on wide screens and a
  single-column ledger on narrow screens. Each preview leads with the token and
  network, then gives launch, crossing, documented market-cap peak, price ATH/date,
  and calendar days to ATH.
- Each 2026 token has a routed research dossier with a static article-first
  render. Current data enriches in place and the historical chart loads after
  the article so a slow provider never blocks the research.
- Source links are icon-led and use locally stored official brand marks. Labels
  remain literal; icons never replace source names.
- Case dossiers use one dominant interactive history surface. Price and market
  cap share the same controls, range choices, log-scale plot, sourced arrow
  markers, and explicit unavailable states.
- Launch price and market cap are displayed only when a historical source
  returns them. The interface never interpolates or visually invents a missing
  launch value.

## DEX evidence and fast-path extension

- DexScreener frames are click-to-load. The page renders its article, internal
  chart, and cached market snapshot before any third-party iframe is created.
- The official DexScreener API supplies contract-matched pair identity,
  creation time, current price, liquidity, volume, FDV, and market cap. It is
  not treated as an OHLCV history source.
- “First 15m mcap proxy” means the first public 15-minute GeckoTerminal close
  multiplied by the current DexScreener-implied circulating supply. If only FDV
  is available, the label becomes “First 15m FDV estimate.” Neither is labeled
  as an exact historical market cap.
- Missing OHLCV, supply, or exact pair identity remains unavailable. Ticker-only
  pair matching is forbidden.
- The overview category total comes from CoinGecko’s `meme-token` category.
  When that category is unavailable, the interface says “tracked basket” and
  never presents the partial sum as the total category.
- Map provenance uses one short source label and its locally stored brand mark.
  It does not repeat field descriptions already explained by the data-boundary note.
- Background polling updates changed market sections only. Historical routes and
  first-launch evidence use longer server caches, and below-fold dossier
  sections use `content-visibility`.

## Route shell and resilience extension

- Every route uses the same compact header. Navigation stays behind the 44px
  three-line launcher at every viewport width so the research title remains
  the visual anchor.
- The drawer becomes a two-column mega-panel on wide screens and one-column
  sheet below 48rem. Escape, backdrop click, route selection, and focus return
  work without moving page content.
- Active navigation uses the existing blue signal and an inset rule. Inactive
  routes remain neutral; the panel is navigation, not a decorative accent block.
- Source marks are stored locally and shown beside source names. A
  logo never replaces the readable company or project label.
- Below-fold hourly candles activate near the viewport. Failed background
  refreshes back off instead of producing a ten-second error loop.
- Detail routes require only the CoinGecko id. Symbols enrich chart labels and
  Yahoo mapping when present, but a missing symbol no longer breaks the page.

## Market-tape and ATH evidence extension

- The home market tape contains BTC, ETH, SOL, HYPE, and ZEC. CoinGecko is the
  primary price source. HYPE falls back only to Hyperliquid's official spot API;
  validated Yahoo Finance identities fill other missing assets. A silent
  ten-second refresh never introduces a manual refresh control.
- The repeated tape moves left to right without pausing on hover and becomes static
  when reduced motion is requested.
- Price ATH values and dates come from the live CoinGecko market record. Days
  from launch to ATH are UTC calendar-day differences, never estimates.
- Exact launch price and valuation appear only when a public first-15-minute
  candle resolves for the contract-matched DEX pair. Otherwise the UI labels
  the earliest provider row as “First public” and does not call it launch data.
- Source links show a local brand mark plus a short readable name. External-link
  arrows and the word “Official” are intentionally omitted from link chrome.
- The light theme is a cool paper surface, while dark remains graphite-blue.
  Theme changes use a short document transition when the browser supports it.

## Compact multilingual research lists

- Research indexes use content-sized leaderboard rows; each record owns its
  project-specific evidence links. Rows do not inherit decorative card minimum
  heights, and sources stay with the record they describe.
- True numeric datasets remain semantic tables with right-aligned tabular
  numbers and a contained horizontal scroller on narrow screens.
- The shared language menu is keyboard operable and localizes site-owned
  navigation, labels, and standard states. Token tickers, names, addresses,
  provider values, and source prose are not translated automatically.
- Shared interface translations live in `assets/js/i18n.js`; locale-aware
  number/date formatting uses `Intl` tags for `en-US`, `id-ID`, `zh-CN`, and
  `ja-JP`.

## Homepage Command Deck extension

- The homepage opens with a Stat-Led Command Deck: one short market thesis,
  one dominant memecoin market-cap metric, a four-value market rail, market
  composition, and paired gainers/losers lists.
- Gainers and losers use the same eligible universe: CoinGecko's top 100
  memecoin-category records with market cap of at least $10M and reported 24h
  volume of at least $100K. Missing timeframe values are excluded, never read
  as zero.
- The timeframe control is limited to 1D, 1W, 1M, and 1Y. Every row keeps token
  identity, current market cap, and percentage performance visible.
- Existing maps, trading-hour analysis, heatmap, and research routes remain
  below the Command Deck. Their introductory copy is reduced to one factual
  sentence so the data surface carries the page.
- Entry motion is one short opacity/vertical cut and is removed when reduced
  motion is requested. The command surface uses no decorative imagery.

## Exports

The portable source of truth is `assets/css/tokens.css`.

### Tailwind v4

```css
@theme {
  --color-paper: oklch(13% 0.008 255);
  --color-paper-2: oklch(19% 0.008 255);
  --color-paper-3: oklch(23% 0.01 255);
  --color-ink: oklch(98% 0.004 255);
  --color-ink-2: oklch(79% 0.01 255);
  --color-muted: oklch(61% 0.012 255);
  --color-rule: oklch(100% 0 0 / 0.11);
  --color-accent: oklch(62% 0.17 253);
  --color-focus: oklch(78% 0.15 252);
  --font-display: "Space Grotesk", "Geist", ui-sans-serif, system-ui, sans-serif;
  --font-body: "Inter", "Geist", ui-sans-serif, system-ui, sans-serif;
  --font-outlier: "JetBrains Mono", ui-monospace, "SFMono-Regular", monospace;
  --spacing-3xs: 0.25rem;
  --spacing-2xs: 0.5rem;
  --spacing-xs: 0.75rem;
  --spacing-sm: 1rem;
  --spacing-md: 1.5rem;
  --spacing-lg: 2rem;
  --spacing-xl: 3rem;
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-in: cubic-bezier(0.7, 0, 0.84, 0);
  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);
}
```

### DTCG

```json
{
  "$schema": "https://design-tokens.github.io/community-group/format/",
  "color": {
    "paper": { "$value": "oklch(13% 0.008 255)", "$type": "color" },
    "paper-2": { "$value": "oklch(19% 0.008 255)", "$type": "color" },
    "paper-3": { "$value": "oklch(23% 0.01 255)", "$type": "color" },
    "ink": { "$value": "oklch(98% 0.004 255)", "$type": "color" },
    "muted": { "$value": "oklch(61% 0.012 255)", "$type": "color" },
    "accent": { "$value": "oklch(62% 0.17 253)", "$type": "color" }
  },
  "font": {
    "display": { "$value": "Space Grotesk, Geist, ui-sans-serif, system-ui, sans-serif", "$type": "fontFamily" },
    "body": { "$value": "Inter, Geist, ui-sans-serif, system-ui, sans-serif", "$type": "fontFamily" },
    "outlier": { "$value": "JetBrains Mono, ui-monospace, SFMono-Regular, monospace", "$type": "fontFamily" }
  },
  "duration": {
    "micro": { "$value": "120ms", "$type": "duration" },
    "short": { "$value": "220ms", "$type": "duration" },
    "long": { "$value": "420ms", "$type": "duration" }
  }
}
```

### shadcn/ui

```css
:root {
  --background: 13% 0.008 255;
  --foreground: 98% 0.004 255;
  --card: 19% 0.008 255;
  --card-foreground: 98% 0.004 255;
  --popover: 19% 0.008 255;
  --popover-foreground: 98% 0.004 255;
  --primary: 62% 0.17 253;
  --primary-foreground: 100% 0.004 255;
  --secondary: 23% 0.01 255;
  --secondary-foreground: 79% 0.01 255;
  --muted: 23% 0.01 255;
  --muted-foreground: 61% 0.012 255;
  --accent: 62% 0.17 253;
  --accent-foreground: 100% 0.004 255;
  --border: 30% 0.022 255;
  --input: 30% 0.022 255;
  --ring: 78% 0.15 252;
  --radius: 0.5rem;
}
```
