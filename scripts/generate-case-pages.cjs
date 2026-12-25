/* Regenerate cases/{slug}/index.html from the curated case definitions. */

const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const root = path.resolve(__dirname, '..');

const template = (item) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<script>try{var cbPt=+sessionStorage.getItem('cb-pt');sessionStorage.removeItem('cb-pt');if(cbPt&&Date.now()-cbPt<10000&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.classList.add('pt-enter')}}catch(e){}</script>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${item.name} (${item.sym}) — Memecoin Case Study</title>
<meta name="description" content="${item.name} case study with sourced identity, contract, creator attribution, current market facts, exact-pair DEX chart, and documented catalysts.">
<link rel="stylesheet" href="/assets/css/style.css">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600;700&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet">
<link rel="icon" type="image/svg+xml" href="/assets/img/brand/crypto-bros-hex.svg">
<link rel="alternate icon" type="image/png" href="/assets/img/brand/crypto-bros-favicon.png">
</head>
<body data-case="${item.slug}">
<a class="skip" href="#article">Skip to the article</a>
<header class="site-head">
  <div class="wrap head-inner">
    <a class="brand brand-link" href="/"><img class="brand-mark" src="/assets/img/brand/crypto-bros-hex.svg" alt="" width="44" height="44" decoding="async"><div><h1>Crypto Bros</h1><p class="brand-sub">Sourced memecoin case study</p></div></a>
    <nav class="primary-nav"></nav>
    <div class="head-actions"></div>
  </div>
</header>

<main class="wrap case-doc" id="article">
  <div class="detail-nav"><a class="back-btn" href="/cases/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg><span>Back</span></a><nav class="breadcrumb" aria-label="Breadcrumb"><a href="/cases/">Cases</a><span>/</span><span>${item.sym}</span></nav></div>

  <header class="doc-masthead">
    <img class="doc-logo" id="tokenLogo" src="${item.logo}" alt="${item.name} logo" width="104" height="104" decoding="async">
    <h2 class="doc-title"><span id="tokenName">${item.name}</span> <span class="doc-sym" id="tokenSym">${item.sym}</span></h2>
    <p class="doc-standfirst" id="articleSummary"><span class="cb-matrix-loader" role="status" aria-label="Loading summary"><span class="cb-logo-matrix cb-logo-matrix--inline" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></span></span></p>
    <div class="doc-meta" id="docMeta"></div>
  </header>

  <section class="token-lore-section" id="tokenLore" aria-label="Token lore"></section>

  <section class="panel doc-section">
    <h2>What this token actually priced</h2>
    <div class="doc-callouts">
      <div class="doc-callout"><p id="caseThesis"></p></div>
      <div class="doc-callout"><h3>Narrative</h3><p id="caseNarrative"></p></div>
    </div>
  </section>

  <section class="panel doc-section">
    <h2>The move, and what was behind it</h2>
    <div class="doc-prose" id="articleBody"></div>
    <div class="doc-callout"><h3>Why it crossed $100M</h3><p id="caseCrossingReason"></p></div>
  </section>

  <section class="panel doc-section">
    <h2>What carried the market cap</h2>
    <ul class="doc-factors" id="caseFactors"></ul>
  </section>

  <section class="panel doc-section">
    <h2>Key market facts</h2>
    <div class="detail-stats case-facts" id="caseFacts"></div>
  </section>

  <section class="panel dex-panel" aria-label="Live decentralized exchange chart">
    <div id="dexScreenerChart"></div>
  </section>

  <section class="panel doc-section">
    <h2>What triggered each move</h2>
    <ol class="doc-triggers" id="caseCatalysts"></ol>
    <p class="doc-note">Triggers are publicly dated events correlated with price movement — not proof of a single cause.</p>
  </section>

  <section class="panel doc-section">
    <h2>Creator, issuer, and contracts</h2>
    <p class="panel-sub">Attribution is deliberately qualified when an individual deployer is anonymous or not publicly verified.</p>
    <div class="identity-grid" id="caseIdentity"></div>
  </section>

  <section class="panel source-panel">
    <div><h2>Sources</h2><p class="panel-sub">Project identity, explorer, research, and exact-pair links.</p></div>
    <div class="source-links" id="caseSources"></div>
  </section>

</main>

<footer class="site-foot wrap"><p>Live market data: CoinGecko · DEX pair: DexScreener</p><div class="foot-bar"><a class="foot-brand" href="/"><img class="foot-mark" src="/assets/img/brand/crypto-bros-hex.svg" alt="" width="28" height="28" decoding="async"><span>Crypto Bros</span></a><p class="foot-clock num" data-foot-clock>—</p></div></footer>
<script type="module" src="/assets/js/theme.js"></script>
<script type="module" src="/assets/js/cases-article.js"></script>
</body>
</html>
`;

(async () => {
  const mod = await import(pathToFileURL(path.join(root, 'assets/js/cases-config.js')).href);
  for (const item of mod.CASES) {
    const dir = path.join(root, 'cases', item.slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), template(item));
    console.log(`cases/${item.slug}/index.html`);
  }
})();
