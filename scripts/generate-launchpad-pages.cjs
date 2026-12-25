/* Regenerate launchpads/{slug}/index.html for every launchpad in the
   server config — the detail endpoints the index cards link to
   (round #24 moved the token evidence blocks off the index and into
   these pages).

   The launchpad set comes from server/launchpad-config.mjs, the same
   definitions the live API serves, so an endpoint exists for exactly
   the launchpads the index covers. The config's verified launches are
   baked into the page as JSON: launchpad-detail.js renders the token
   table from them immediately, then hydrates the masthead stats (and
   re-renders the table with live market rows) from the same
   /api/market/?resource=launchpads payload the index uses. No number
   is baked into the HTML itself.

   The URL slug is the kebab-case of the display name (Pump.fun →
   pump-fun); assets/js/launchpad-extra.js carries the same rule for
   the index's links. */

const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const root = path.resolve(__dirname, '..');

const escape = (value) => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');

const slugify = (name) => String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const template = (item, slug) => {
  const baked = {
    id: item.id,
    name: item.name,
    chain: item.chain,
    category: item.category || '',
    logo: item.logo,
    officialUrl: item.officialUrl || '',
    verifiedLaunches: (item.verifiedLaunches || []).map((token) => ({
      id: token.id,
      name: token.name,
      symbol: token.symbol,
      chain: token.chain,
      contract: token.contract,
    })),
  };
  const bakedJson = JSON.stringify(baked).replaceAll('</', '<\\/');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<script>try{var cbPt=+sessionStorage.getItem('cb-pt');sessionStorage.removeItem('cb-pt');if(cbPt&&Date.now()-cbPt<10000&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.classList.add('pt-enter')}}catch(e){}</script>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(item.name)} — Launchpad — Crypto Bros</title>
<meta name="description" content="${escape(item.name)} launchpad detail: chain, 30-day volume, fees and revenue, and the verified tokens launched on the platform with their contracts and creators.">
<link rel="stylesheet" href="/assets/css/style.css">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600;700&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet">
<link rel="icon" type="image/svg+xml" href="/assets/img/brand/crypto-bros-hex.svg">
<link rel="alternate icon" type="image/png" href="/assets/img/brand/crypto-bros-favicon.png">
</head>
<body data-launchpad="${escape(item.id)}">
<a class="skip" href="#launchpadMain">Skip to the launchpad detail</a>
<header class="site-head">
  <div class="wrap head-inner">
    <a class="brand brand-link" href="/"><img class="brand-mark" src="/assets/img/brand/crypto-bros-hex.svg" alt="" width="44" height="44" decoding="async"><div><h1>Crypto Bros</h1><p class="brand-sub">Contract-first launchpad research</p></div></a>
    <nav class="primary-nav"></nav>
    <div class="head-actions"></div>
  </div>
</header>

<main class="wrap" id="launchpadMain">
  <div class="detail-nav"><a class="back-btn" href="/launchpads/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg><span>Back</span></a><nav class="breadcrumb" aria-label="Breadcrumb"><a href="/launchpads/">Launchpads</a><span>/</span><span>${escape(item.name)}</span></nav></div>

  <section class="panel">
    <div class="project-masthead">
      <img class="platform-logo" src="${escape(item.logo)}" alt="" width="54" height="54" decoding="async" onerror="this.src='/assets/img/brand/crypto-bros-hex.svg'">
      <div class="project-masthead-copy">
        <h2 class="doc-title">${escape(item.name)}</h2>
        <p class="muted" id="lpChainLine">${escape(item.chain)}${item.category ? ` · ${escape(item.category)}` : ''}</p>
      </div>
    </div>
    <div class="hero-kpis project-kpis" id="lpKpis"><div class="panel-loading cb-chart-frame"><span class="cb-matrix-loader" role="status" aria-label="Loading launchpad stats…"><span class="cb-logo-matrix cb-logo-matrix--chart" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></span></span></div></div>
  </section>

  <section class="panel">
    <div class="panel-head">
      <div>
        <h2>Top tokens launched here</h2>
      </div>
    </div>
    <div id="lpTokens"><div class="panel-loading cb-chart-frame"><span class="cb-matrix-loader" role="status" aria-label="Loading tokens…"><span class="cb-logo-matrix cb-logo-matrix--chart" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></span></span></div></div>
  </section>

</main>

<footer class="site-foot wrap"><div class="foot-bar"><a class="foot-brand" href="/"><img class="foot-mark" src="/assets/img/brand/crypto-bros-hex.svg" alt="" width="28" height="28" decoding="async"><span>Crypto Bros</span></a><p class="foot-clock num" data-foot-clock>—</p></div></footer>
<script type="application/json" id="lpConfig">${bakedJson}</script>
<script type="module" src="/assets/js/theme.js"></script>
<script type="module" src="/assets/js/launchpad-detail.js"></script>
</body>
</html>
`;
};

(async () => {
  const configUrl = pathToFileURL(path.join(root, 'server/launchpad-config.mjs')).href;
  const { LAUNCHPAD_DEFINITIONS } = await import(configUrl);
  for (const item of LAUNCHPAD_DEFINITIONS) {
    const slug = slugify(item.name);
    const dir = path.join(root, 'launchpads', slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), template(item, slug));
    console.log(`launchpads/${slug}/index.html`);
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
