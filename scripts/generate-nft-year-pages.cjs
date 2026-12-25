/* Regenerate nft/<year>/index.html — the NFT section's year routes.

   One route per threshold-crossing year present across both research
   sets (the historical set's "broke 1 ETH" year; the 2026 cohort's
   crossing year is 2026), plus 2025: no collection crossed in 2025,
   but the total-market-cap series is measured through it, so its
   page is carried by that chart. 2024 has neither a crossing nor a
   chart and gets no route.

   The shells are thin on purpose — assets/js/nft-index.js renders
   every panel from the same unified rows as the /nft/ hub, scoped
   by the body's data-nft-year. The market-cap panel ships only on
   the years that have something verified to draw: 2026 and 2025
   (windowed readings) and 2022 (the isolated boom-peak anchor). */

const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const root = path.resolve(__dirname, '..');

const MARKET_PANEL_YEARS = new Set([2022, 2025, 2026]);

const marketPanel = `
  <section class="panel nft-market-panel">
    <div class="panel-head nftm-head">
      <div><h2 id="nftmTitle">Total NFT market cap</h2></div>
      <div class="nftm-scale-toggle" role="group" aria-label="Chart scale">
        <button type="button" data-nftm-scale="linear" aria-pressed="true">Linear</button>
        <button type="button" data-nftm-scale="log" aria-pressed="false">Log</button>
      </div>
    </div>
    <div id="nftmHero" class="nftm-hero num" aria-live="polite"></div>
    <div class="moment-chart-wrap"><div id="nftMarketChart" class="chart-shadcn"><div class="panel-loading cb-chart-frame"><span class="cb-matrix-loader" role="status" aria-label="Loading chart…"><span class="cb-logo-matrix cb-logo-matrix--chart" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></span></span></div></div></div>
    <div id="nftmFooter" class="nftm-footer"></div>
  </section>
`;

const template = (year) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<script>try{var cbPt=+sessionStorage.getItem('cb-pt');sessionStorage.removeItem('cb-pt');if(cbPt&&Date.now()-cbPt<10000&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.classList.add('pt-enter')}}catch(e){}</script>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>NFT · ${year} — Crypto Bros</title>
<meta name="description" content="The NFT collections that crossed their floor line in ${year}, ranked by documented peak floor — part of the Crypto Bros NFT research section.">
<link rel="stylesheet" href="/assets/css/style.css">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600;700&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet">
<link rel="icon" type="image/svg+xml" href="/assets/img/brand/crypto-bros-hex.svg">
<link rel="alternate icon" type="image/png" href="/assets/img/brand/crypto-bros-favicon.png">
</head>
<body data-nft-year="${year}">
<a class="skip" href="#collections">Skip to the collections</a>
<header class="site-head">
  <div class="wrap head-inner">
    <a class="brand brand-link" href="/"><img class="brand-mark" src="/assets/img/brand/crypto-bros-hex.svg" alt="" width="44" height="44"><div><h1>Crypto Bros</h1><p class="brand-sub">Sourced NFT floor research</p></div></a>
    <nav class="primary-nav"></nav>
    <div class="head-actions"></div>
  </div>
</header>

<main class="wrap">
  <section class="route-hero cases-hero">
    <div>
      <h2>NFT · ${year}</h2>
    </div>
  </section>

  <div class="nft-controls" id="nftYearSwitch"></div>
${MARKET_PANEL_YEARS.has(year) ? marketPanel : ''}
  <section class="panel nft-floor-panel">
    <div class="panel-head">
      <div><h2 id="nftfTitle">Peak floor by collection</h2></div>
    </div>
    <div id="nftFloorChart"><div class="panel-loading cb-chart-frame"><span class="cb-matrix-loader" role="status" aria-label="Loading chart…"><span class="cb-logo-matrix cb-logo-matrix--chart" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></span></span></div></div>
  </section>

  <section class="panel" id="collections">
    <div class="panel-head">
      <div><h2 id="nftBoardTitle">Collections, ranked by peak floor</h2></div>
    </div>
    <div id="nftBoard"><div class="panel-loading cb-chart-frame"><span class="cb-matrix-loader" role="status" aria-label="Loading collections…"><span class="cb-logo-matrix cb-logo-matrix--chart" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></span></span></div></div>
  </section>

</main>

<footer class="site-foot wrap"><div class="foot-bar"><a class="foot-brand" href="/"><img class="foot-mark" src="/assets/img/brand/crypto-bros-hex.svg" alt="" width="28" height="28" decoding="async"><span>Crypto Bros</span></a><p class="foot-clock num" data-foot-clock>—</p></div></footer>
<script type="module" src="/assets/js/theme.js"></script>
<script type="module" src="/assets/js/nft-index.js"></script>
</body>
</html>
`;

(async () => {
  const hist = await import(pathToFileURL(path.join(root, 'assets/js/nft-config.js')).href);
  const y26 = await import(pathToFileURL(path.join(root, 'assets/js/nft-2026-config.js')).href);
  const years = new Set([2025]);
  for (const item of [...hist.NFT_CASES, ...y26.CONFIRMED_NFT_2026]) {
    const year = Number(String(item.thresholdBreak?.d || '').slice(0, 4));
    if (Number.isFinite(year) && year) years.add(year);
  }
  for (const year of [...years].sort((a, b) => a - b)) {
    const dir = path.join(root, 'nft', String(year));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), template(year));
    console.log(`nft/${year}/index.html`);
  }
})();
