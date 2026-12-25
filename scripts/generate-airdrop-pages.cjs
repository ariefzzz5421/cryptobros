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
<script>try{var cbPt=+sessionStorage.getItem('cb-pt');sessionStorage.removeItem('cb-pt');if(cbPt&&Date.now()-cbPt<10000&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.classList.add('pt-enter')}}catch(e){}</script>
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
    <div class="head-actions"></div>
  </div>
</header>

<main class="wrap case-doc" id="article">
  <div class="detail-nav"><a class="back-btn" href="/airdrops/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg><span>Back</span></a><nav class="breadcrumb" aria-label="Breadcrumb"><a href="/airdrops/">Airdrops</a><span>/</span><span>${escape(item.tokenSymbol)}</span></nav></div>

  <header class="doc-masthead airdrop-masthead">
    <div class="airdrop-doc-logo" id="docLogo"></div>
    <p class="doc-sym" id="docSym">${escape(item.tokenSymbol)}</p>
    <h2 class="doc-title"><span id="docTitle">${escape(item.project)}</span></h2>
    <p class="doc-standfirst" id="docStandfirst"><span class="cb-matrix-loader" role="status" aria-label="Loading summary"><span class="cb-logo-matrix cb-logo-matrix--inline" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></span></span></p>
    <div class="doc-meta" id="docMeta"></div>
    <div class="doc-official" id="docOfficial"></div>
    <div id="rankingFlag"></div>
  </header>

  <section class="panel doc-section" id="loreSection">
    <h2>The story of the drop</h2>
    <div class="doc-prose" id="docLore"></div>
  </section>

  <section class="panel doc-section">
    <h2>What was actually measured</h2>
    <p class="panel-sub">Eligible wallets, claimants and recipient addresses are three different populations. Where a figure was never published it says so — the count below it is not substituted in.</p>
    <div class="evidence-grid" id="evidenceCards"></div>
  </section>

  <section class="panel doc-section">
    <h2>Airdrop distribution flow</h2>
    <ol class="distribution-flow" id="distributionFlow"></ol>
  </section>

  <section class="panel doc-section">
    <h2>Two measurements, never mixed</h2>
    <div class="valuation-board" id="valuationBoard"></div>
  </section>

  <section class="panel doc-section" id="tokenomicsSection">
    <h2>Tokenomics &amp; distribution</h2>
    <dl class="tokenomics-grid" id="tokenomicsPanel"></dl>
  </section>

  <section class="panel doc-section" id="priceSection">
    <h2>Token price history</h2>
    <div id="priceChart" class="price-chart-holder" data-no-i18n></div>
  </section>

  <section class="panel doc-section">
    <h2>How the distribution worked</h2>
    <p class="doc-lead" id="mechanism"></p>
    <h3 class="doc-subhead">Anti-sybil rules</h3>
    <ul class="doc-list" id="antiSybil"></ul>
  </section>

  <section class="panel doc-section">
    <h2>What carried the distribution</h2>
    <ul class="doc-factors" id="whyList"></ul>
  </section>

  <section class="panel doc-section">
    <h2>What did not hold up</h2>
    <ul class="doc-factors" id="weaknessList"></ul>
  </section>

  <section class="panel doc-section">
    <h2>What happened after</h2>
    <div id="afterBoard"></div>
  </section>

  <section class="panel doc-section">
    <h2>What can we learn?</h2>
    <ol class="doc-triggers lesson-list" id="lessonList"></ol>
  </section>

  <section class="panel source-panel">
    <div><h2>Sources</h2></div>
    <div class="source-links" id="caseSources"></div>
  </section>

</main>

<footer class="site-foot wrap"><div class="foot-bar"><a class="foot-brand" href="/"><img class="foot-mark" src="/assets/img/brand/crypto-bros-hex.svg" alt="" width="28" height="28" decoding="async"><span>Crypto Bros</span></a><p class="foot-clock num" data-foot-clock>—</p></div></footer>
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
