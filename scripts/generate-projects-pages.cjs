/* Regenerate projects/{slug}/index.html from the top-10 revenue snapshot.

   One template for every project, in the same shape as the NFT and
   airdrop generators. The numbers are not baked into the HTML:
   projects-detail.js hydrates each dashboard from
   assets/data/projects-revenue.json (30-day snapshot) and
   assets/data/projects-history.json (daily series), so the data has
   exactly one home and a corrected figure never needs a regeneration
   to take effect. */

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const snapshot = require(path.join(root, 'assets/data/projects-revenue.json'));

const escape = (value) => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');

/* Same mark as the index board: official icon, letter monogram fallback.
   The fallback is class-driven (the img hides itself on error via the
   inline handler, revealing the initials span) because this markup is
   static — projects-page.js wires the same behaviour in JS. */
const mark = (item) => {
  const words = item.name.replace(/[^A-Za-z0-9 ]/g, '').split(/\s+/).filter(Boolean);
  const initials = words.length > 1
    ? words.slice(0, 2).map((word) => word[0]).join('')
    : (words[0] || item.name).slice(0, 2);
  const img = item.icon
    ? `<img src="${escape(item.icon)}" alt="" loading="lazy" decoding="async" onerror="this.closest('.neobank-logo').classList.add('is-fallback')">`
    : '';
  return `<span class="neobank-logo is-large${item.icon ? '' : ' is-fallback'}" aria-hidden="true">${img}<span class="neobank-logo-fallback">${escape(initials.toUpperCase())}</span></span>`;
};

const template = (item) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<script>try{var cbPt=+sessionStorage.getItem('cb-pt');sessionStorage.removeItem('cb-pt');if(cbPt&&Date.now()-cbPt<10000&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.classList.add('pt-enter')}}catch(e){}</script>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(item.name)} — Project Revenue Dashboard — Crypto Bros</title>
<meta name="description" content="${escape(item.name)} revenue dashboard: revenue and fees over the last 30 days, the change against the prior 30 days, and the daily revenue chart.">
<link rel="stylesheet" href="/assets/css/style.css">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600;700&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet">
<link rel="icon" type="image/svg+xml" href="/assets/img/brand/crypto-bros-hex.svg">
<link rel="alternate icon" type="image/png" href="/assets/img/brand/crypto-bros-favicon.png">
</head>
<body data-project="${escape(item.slug)}">
<a class="skip" href="#projectMain">Skip to the project dashboard</a>
<header class="site-head">
  <div class="wrap head-inner">
    <a class="brand brand-link" href="/"><img class="brand-mark" src="/assets/img/brand/crypto-bros-hex.svg" alt="" width="44" height="44" decoding="async"><div><h1>Crypto Bros</h1><p class="brand-sub">Project revenue research</p></div></a>
    <nav class="primary-nav"></nav>
    <div class="head-actions"></div>
  </div>
</header>

<main class="wrap" id="projectMain">
  <div class="detail-nav"><a class="back-btn" href="/projects/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg><span>Back</span></a><nav class="breadcrumb" aria-label="Breadcrumb"><a href="/projects/">Projects</a><span>/</span><span>${escape(item.name)}</span></nav></div>

  <section class="panel">
    <div class="project-masthead">
      ${mark(item)}
      <div class="project-masthead-copy">
        <h2 class="doc-title">${escape(item.name)}</h2>
      </div>
    </div>
    <div class="hero-kpis project-kpis">
      <article><span>Revenue · 30d</span><strong class="num" id="kpiRevenue">—</strong><small>kept by the protocol</small></article>
      <article><span>Fees · 30d</span><strong class="num" id="kpiFees">—</strong><small>gross, before the revenue split</small></article>
      <article><span>Revenue change</span><strong class="num" id="kpiChange">—</strong><small id="kpiChangeNote">vs prior 30 days, from the daily series</small></article>
      <article><span>Chains</span><strong class="num" id="kpiChains">—</strong><small id="kpiChainsNote">with recorded revenue</small></article>
      <article><span>Cumulative revenue</span><strong class="num" id="kpiCumulative">—</strong><small id="kpiCumulativeNote">all recorded time</small></article>
      <article><span>Earnings · all time</span><strong class="num" id="kpiEarnings">—</strong><small id="kpiEarningsNote">not reported by DeFiLlama</small></article>
    </div>
  </section>

  <section class="panel">
    <div class="panel-head">
      <div>
        <h2>Daily revenue</h2>
      </div>
    </div>
    <div id="revChart"><div class="panel-loading cb-chart-frame"><span class="cb-matrix-loader" role="status" aria-label="Loading daily revenue…"><span class="cb-logo-matrix cb-logo-matrix--chart" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></span></span></div></div>
  </section>

</main>

<footer class="site-foot wrap"><p class="source-line"><span class="source-label">Source</span><span class="source-chips"><a class="source-chip" href="https://defillama.com/protocol/${escape(item.slug)}" target="_blank" rel="noopener noreferrer"><img class="source-ico" src="/assets/img/sources/defillama.ico" alt="" width="16" height="16" loading="lazy" decoding="async" onerror="this.remove()">DeFiLlama</a></span></p><div class="foot-bar"><a class="foot-brand" href="/"><img class="foot-mark" src="/assets/img/brand/crypto-bros-hex.svg" alt="" width="28" height="28" decoding="async"><span>Crypto Bros</span></a><p class="foot-clock num" data-foot-clock>—</p></div></footer>
<script type="module" src="/assets/js/theme.js"></script>
<script type="module" src="/assets/js/projects-detail.js"></script>
</body>
</html>
`;

for (const item of snapshot.projects) {
  const dir = path.join(root, 'projects', item.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), template(item));
  console.log(`projects/${item.slug}/index.html`);
}
