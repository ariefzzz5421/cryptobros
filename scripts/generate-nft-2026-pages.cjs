/* Regenerate nft-2026/{slug}/index.html from the 2026 NFT research set. */

const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const root = path.resolve(__dirname, '..');

/* Official preview gallery, baked from the entry's previews[] (verified
   OpenSea CDN imagery) with the small official links under it. Entries with
   no reachable official imagery render no gallery at all — the Sources panel
   still carries their links. */
const gallery = (item) => {
  const previews = Array.isArray(item.previews) ? item.previews : [];
  if (!previews.length) return '';
  const links = [
    { kind: 'opensea', label: 'OpenSea', url: item.marketplace },
    item.official && item.official !== item.marketplace
      ? { kind: 'site', label: 'Official site', url: item.official }
      : null,
  ].filter(Boolean);
  const figures = previews.map((preview, index) => `      <figure class="doc-gallery-item"><img src="${preview.src}" alt="${item.name} — official preview ${index + 1}" loading="lazy" decoding="async" onerror="this.closest('.doc-gallery-item').hidden = true"></figure>`).join('\n');
  const linkRow = links.length
    ? `\n    <p class="doc-gallery-links">${links.map((link) => (link.kind === 'opensea'
      ? `<a class="doc-gallery-link" href="${link.url}" target="_blank" rel="noreferrer" aria-label="OpenSea"><img src="/assets/img/sources/opensea.svg" alt="" width="20" height="20" loading="lazy" decoding="async"></a>`
      : `<a class="doc-gallery-link" href="${link.url}" target="_blank" rel="noreferrer" aria-label="Official site"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg></a>`)).join('')}</p>`
    : '';
  return `
  <section class="panel doc-section doc-gallery-panel">
    <h2>From the collection</h2>
    <div class="doc-gallery">
${figures}
    </div>${linkRow}
  </section>
`;
};

const template = (item) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<script>try{var cbPt=+sessionStorage.getItem('cb-pt');sessionStorage.removeItem('cb-pt');if(cbPt&&Date.now()-cbPt<10000&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.classList.add('pt-enter')}}catch(e){}</script>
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
    <a class="brand brand-link" href="/"><img class="brand-mark" src="/assets/img/brand/crypto-bros-hex.svg" alt="" width="44" height="44" decoding="async"><div><h1>Crypto Bros</h1><p class="brand-sub">Sourced NFT floor research</p></div></a>
    <nav class="primary-nav"></nav>
    <div class="head-actions"></div>
  </div>
</header>

<main class="wrap case-doc" id="article">
  <div class="detail-nav"><a class="back-btn" href="/nft/2026/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg><span>Back</span></a><nav class="breadcrumb" aria-label="Breadcrumb"><a href="/nft/">NFT</a><span>/</span><a href="/nft/2026/">2026</a><span>/</span><span>${item.short}</span></nav></div>

  <header class="doc-masthead">
    <img class="doc-logo" id="docLogo" src="${item.logo}" alt="${item.name} collection logo" width="104" height="104" decoding="async" onerror="this.onerror=null;this.src='${item.logoFallback}'">
    <h2 class="doc-title" id="docTitle">${item.name}</h2>
    <p class="doc-standfirst" id="docStandfirst"><span class="cb-matrix-loader" role="status" aria-label="Loading summary"><span class="cb-logo-matrix cb-logo-matrix--inline" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></span></span></p>
    <div class="doc-meta" id="docMeta"></div>
  </header>
${gallery(item)}
  <section class="panel doc-section">
    <h2>What this collection actually priced</h2>
    <div class="doc-callouts">
      <div class="doc-callout"><p id="docThesis"></p></div>
      <div class="doc-callout"><h3>Narrative</h3><p id="docNarrative"></p></div>
    </div>
  </section>

  <section class="panel doc-section">
    <h2>The move, and what was behind it</h2>
    <div class="doc-prose" id="docWhy"></div>
  </section>

  <section class="panel doc-section">
    <h2>The story of the collection</h2>
    <div class="doc-prose" id="docLore"></div>
  </section>

  <section class="panel doc-section">
    <h2>What carried the floor</h2>
    <ul class="doc-factors" id="docFactors"></ul>
  </section>

  <section class="panel doc-section">
    <h2>What success means in this case</h2>
    <p class="doc-lead" id="docSuccessClaim"></p>
    <ul class="doc-markers" id="docSuccessMarkers"></ul>
  </section>

  <section class="panel doc-section">
    <h2>Sourced floor milestones</h2>
    <div id="floorChart"></div>
  </section>

  <section class="panel doc-section">
    <h2>What triggered each move</h2>
    <ol class="doc-triggers" id="docTriggers"></ol>
    <p class="doc-note">Triggers are publicly dated events that correlate with a floor move. Correlation is not proof that a single event caused the repricing.</p>
  </section>

  <section class="panel doc-section">
    <h2>Creator and contract</h2>
    <div class="identity-grid" id="docIdentity"></div>
  </section>

  <section class="panel source-panel">
    <div><h2>Sources</h2><p class="panel-sub">Project pages, the verified contract, and every publication cited above.</p></div>
    <div class="source-links" id="docSources"></div>
  </section>

</main>

<footer class="site-foot wrap"><div class="foot-bar"><a class="foot-brand" href="/"><img class="foot-mark" src="/assets/img/brand/crypto-bros-hex.svg" alt="" width="28" height="28" decoding="async"><span>Crypto Bros</span></a><p class="foot-clock num" data-foot-clock>—</p></div></footer>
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
