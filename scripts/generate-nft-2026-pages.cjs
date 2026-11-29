/* Regenerate nft-2026/{slug}/index.html from the 2026 NFT research set. */

const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const root = path.resolve(__dirname, '..');

const template = (item) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${item.name} (${item.short}) — Crypto Bros NFT Research</title>
<meta name="description" content="${item.name} sourced NFT case study: launch, market record, thesis, success factors, contract, OpenSea collection, and dated triggers.">
<link rel="stylesheet" href="/assets/css/style.css">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600;700&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet">
<link rel="icon" type="image/svg+xml" href="/assets/img/brand/crypto-bros-hex.svg">
<link rel="alternate icon" type="image/png" href="/assets/img/brand/crypto-bros-favicon.png">
</head>
<body data-nft="${item.slug}">
<a class="skip" href="#article">Skip to the article</a>
<header class="site-head">
  <div class="wrap head-inner">
    <a class="brand brand-link" href="/"><img class="brand-mark" src="/assets/img/brand/crypto-bros-hex.svg" alt="" width="44" height="44" decoding="async"><div><h1>Crypto Bros</h1><p class="brand-sub">2026 NFT breakout research</p></div></a>
    <nav class="primary-nav"></nav>
    <div class="head-actions"><button class="theme-toggle" type="button" data-theme-toggle aria-label="Switch theme"><span class="theme-icon theme-icon-sun" aria-hidden="true">☀</span><span class="theme-icon theme-icon-moon" aria-hidden="true">☾</span></button></div>
  </div>
  <div class="status-bar wrap"><span class="dot busy" id="statusDot"></span><span id="statusText">Loading live floor…</span></div>
</header>

<main class="wrap case-doc" id="article">
  <nav class="breadcrumb" aria-label="Breadcrumb"><a href="/nft-2026/">NFT 2026</a><span>/</span><span>${item.short}</span></nav>

  <header class="doc-masthead">
    <img class="doc-logo" id="docLogo" src="${item.logo}" alt="${item.name} collection logo" width="104" height="104" decoding="async" onerror="this.onerror=null;this.src='${item.logoFallback}'">
    <p class="doc-kicker" id="docKicker">NFT case study</p>
    <h2 class="doc-title" id="docTitle">${item.name}</h2>
    <p class="doc-standfirst" id="docStandfirst">Loading summary…</p>
    <div class="doc-meta" id="docMeta"></div>
    <div class="doc-flags" id="liveSnapshot" aria-live="polite"></div>
  </header>

  <section class="panel doc-section">
    <p class="eyebrow">Thesis</p>
    <h2>What this collection actually priced</h2>
    <div class="doc-callouts">
      <div class="doc-callout is-accent"><h3>Thesis</h3><p id="docThesis"></p></div>
      <div class="doc-callout"><h3>Narrative</h3><p id="docNarrative"></p></div>
    </div>
  </section>

  <section class="panel doc-section">
    <p class="eyebrow">Why it pumped</p>
    <h2>The move, and what was behind it</h2>
    <div class="doc-prose" id="docWhy"></div>
  </section>

  <section class="panel doc-section">
    <p class="eyebrow">Lore</p>
    <h2>The story of the collection</h2>
    <div class="doc-prose" id="docLore"></div>
  </section>

  <section class="panel doc-section">
    <p class="eyebrow">Reasons and factors</p>
    <h2>What carried the floor</h2>
    <ul class="doc-factors" id="docFactors"></ul>
  </section>

  <section class="panel doc-section">
    <p class="eyebrow">Why it counts as a success</p>
    <h2>What success means in this case</h2>
    <p class="doc-lead" id="docSuccessClaim"></p>
    <ul class="doc-markers" id="docSuccessMarkers"></ul>
  </section>

  <section class="panel doc-section">
    <p class="eyebrow">Floor history</p>
    <h2>Sourced floor milestones</h2>
    <div id="floorChart"></div>
  </section>

  <section class="panel doc-section">
    <p class="eyebrow">Triggers</p>
    <h2>What triggered each move</h2>
    <ol class="doc-triggers" id="docTriggers"></ol>
    <p class="doc-note">Triggers are publicly dated events that correlate with a floor move. Correlation is not proof that a single event caused the repricing.</p>
  </section>

  <section class="panel doc-section">
    <p class="eyebrow">Identity</p>
    <h2>Creator and contract</h2>
    <div class="identity-grid" id="docIdentity"></div>
  </section>

  <section class="panel source-panel">
    <div><h2>Sources</h2><p class="panel-sub">Project pages, the verified contract, and every publication cited above.</p></div>
    <div class="source-links" id="docSources"></div>
  </section>

</main>

<footer class="site-foot wrap"><p>Live floors: CoinGecko NFT API · sourced research is linked per claim · <span id="updatedAt">—</span></p></footer>
<script type="module" src="/assets/js/theme.js"></script>
<script type="module" src="/assets/js/nft-2026-article.js"></script>
</body>
</html>
`;

(async () => {
  const mod = await import(pathToFileURL(path.join(root, 'assets/js/nft-2026-config.js')).href);
  for (const item of mod.NFT_2026) {
    const dir = path.join(root, 'nft-2026', item.slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), template(item));
    console.log(`nft-2026/${item.slug}/index.html`);
  }
})();
