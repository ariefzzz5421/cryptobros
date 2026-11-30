/* Regenerate airdrops/{slug}/index.html from the sourced airdrop research set.

   One template for every case, in the same shape as the memecoin and NFT
   generators. The numbers are not baked into the HTML: airdrop-article.js
   hydrates the page from assets/data/airdrops.json, so the data has exactly
   one home and a corrected figure never needs a regeneration to take effect. */

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const research = require(path.join(root, 'assets/data/airdrops.json'));

const escape = (value) => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');

const template = (item) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(item.project)} (${escape(item.tokenSymbol)}) — Airdrop Case Study</title>
<meta name="description" content="${escape(item.project)} airdrop case study: eligibility criteria, claimants versus observed recipient addresses, tokens distributed, value at distribution against peak value of the distributed allocation, and what happened afterwards. Every figure sourced.">
<link rel="stylesheet" href="/assets/css/style.css">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600;700&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet">
<link rel="icon" type="image/svg+xml" href="/assets/img/brand/crypto-bros-hex.svg">
<link rel="alternate icon" type="image/png" href="/assets/img/brand/crypto-bros-favicon.png">
</head>
<body data-airdrop="${escape(item.slug)}">
<a class="skip" href="#article">Skip to the article</a>
<header class="site-head">
  <div class="wrap head-inner">
    <a class="brand brand-link" href="/"><img class="brand-mark" src="/assets/img/brand/crypto-bros-hex.svg" alt="" width="44" height="44" decoding="async"><div><h1>Crypto Bros</h1><p class="brand-sub">Sourced airdrop distribution research</p></div></a>
    <nav class="primary-nav"></nav>
    <div class="head-actions"><button class="theme-toggle" type="button" data-theme-toggle aria-label="Switch theme"><svg class="theme-glyph" viewBox="0 0 24 24" aria-hidden="true"><circle class="theme-glyph-sun" cx="12" cy="12" r="4"></circle><path class="theme-glyph-rays" d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42"></path><path class="theme-glyph-moon" d="M20.2 15.2A8.2 8.2 0 0 1 8.8 3.8a8.5 8.5 0 1 0 11.4 11.4Z"></path></svg></button></div>
  </div>
  <div class="status-bar wrap"><span class="dot busy" id="statusDot"></span><span id="statusText">Loading case research…</span></div>
</header>

<main class="wrap case-doc" id="article">
  <nav class="breadcrumb" aria-label="Breadcrumb"><a href="/airdrops/">Airdrops</a><span>/</span><span>${escape(item.tokenSymbol)}</span></nav>

  <header class="doc-masthead airdrop-masthead">
    <div class="airdrop-doc-logo" id="docLogo"></div>
    <p class="doc-kicker" id="docKicker">Airdrop case study</p>
    <h2 class="doc-title"><span id="docTitle">${escape(item.project)}</span> <span class="doc-sym" id="docSym">${escape(item.tokenSymbol)}</span></h2>
    <p class="doc-standfirst" id="docStandfirst">Loading summary…</p>
    <div class="doc-meta" id="docMeta"></div>
    <div class="doc-official" id="docOfficial"></div>
    <div id="rankingFlag"></div>
  </header>

  <section class="panel doc-section" id="loreSection">
    <p class="eyebrow">Lore</p>
    <h2>The story of the drop</h2>
    <div class="doc-prose" id="docLore"></div>
  </section>

  <section class="panel doc-section">
    <p class="eyebrow">Evidence board</p>
    <h2>What was actually measured</h2>
    <p class="panel-sub">Eligible wallets, claimants and recipient addresses are three different populations. Where a figure was never published it says so — the count below it is not substituted in.</p>
    <div class="evidence-grid" id="evidenceCards"></div>
  </section>

  <section class="panel doc-section">
    <p class="eyebrow">Distribution</p>
    <h2>Airdrop distribution flow</h2>
    <ol class="distribution-flow" id="distributionFlow"></ol>
  </section>

  <section class="panel doc-section">
    <p class="eyebrow">Valuation</p>
    <h2>Two measurements, never mixed</h2>
    <div class="valuation-board" id="valuationBoard"></div>
  </section>

  <section class="panel doc-section" id="tokenomicsSection">
    <p class="eyebrow">Tokenomics</p>
    <h2>Tokenomics &amp; distribution</h2>
    <dl class="tokenomics-grid" id="tokenomicsPanel"></dl>
  </section>

  <section class="panel doc-section">
    <p class="eyebrow">Mechanism</p>
    <h2>How the distribution worked</h2>
    <p class="doc-lead" id="mechanism"></p>
    <h3 class="doc-subhead">Anti-sybil rules</h3>
    <ul class="doc-list" id="antiSybil"></ul>
  </section>

  <section class="panel doc-section">
    <p class="eyebrow">Why this airdrop worked</p>
    <h2>What carried the distribution</h2>
    <ul class="doc-factors" id="whyList"></ul>
  </section>

  <section class="panel doc-section">
    <p class="eyebrow">Weaknesses</p>
    <h2>What did not hold up</h2>
    <ul class="doc-factors" id="weaknessList"></ul>
  </section>

  <section class="panel doc-section">
    <p class="eyebrow">Afterwards</p>
    <h2>What happened after</h2>
    <div id="afterBoard"></div>
  </section>

  <section class="panel doc-section">
    <p class="eyebrow">Lessons</p>
    <h2>What can we learn?</h2>
    <ol class="doc-triggers lesson-list" id="lessonList"></ol>
  </section>

  <section class="panel source-panel">
    <div><h2>Sources</h2><p class="panel-sub">Every source used for this case, labelled official, on-chain, research or press. An on-chain figure is an estimate from observed transfers, not a project disclosure.</p></div>
    <div class="source-links" id="caseSources"></div>
  </section>

</main>

<footer class="site-foot wrap"><p>Sources linked per claim · <span id="updatedAt">—</span></p></footer>
<script type="module" src="/assets/js/theme.js"></script>
<script type="module" src="/assets/js/airdrop-article.js"></script>
</body>
</html>
`;

for (const item of research.cases) {
  const dir = path.join(root, 'airdrops', item.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), template(item));
  console.log(`airdrops/${item.slug}/index.html`);
}
