/* Regenerate altcoin-cases/{slug}/index.html + sitemap from assets/data/altcoin-cases.json */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(root, 'assets/data/altcoin-cases.json'), 'utf8'));
const slugify = (r) => (r.slug || r.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const esc = (s) => String(s ?? '—').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (v) => v == null ? '—' : '$' + (v >= 1e12 ? (v / 1e12).toFixed(2) + 'T' : v >= 1e9 ? (v / 1e9).toFixed(2) + 'B' : v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : Math.round(v).toLocaleString('en-US'));
const statusOf = (r) => r.status || ((r.currentMarketCapUsd || 0) >= 1e9 ? 'Still ≥$1B' : (r.currentMarketCapUsd || 0) >= 1e8 ? 'Below now' : 'Dead / faded');
const cases = [...data.cases].sort((a, b) => (b.peakMarketCapUsd || 0) - (a.peakMarketCapUsd || 0));
const seen = new Set();
for (const r of cases) { r._slug = slugify(r); if (seen.has(r._slug)) r._slug += '-' + r.symbol.toLowerCase(); seen.add(r._slug); }

const hostOf = (s) => { try { return new URL(s).hostname.replace(/^www\./, ''); } catch { return s; } };
const sourceChip = (s) => `<a class="alt-source" href="${esc(s)}" target="_blank" rel="noreferrer"><img src="https://www.google.com/s2/favicons?domain=${esc(hostOf(s))}&sz=64" alt="" width="18" height="18" loading="lazy" onerror="this.remove()"><span>${esc(hostOf(s))}</span></a>`;
const pnCard = (c, dir) => c ? `<a class="alt-pn ${dir}" href="/altcoin-cases/${c._slug}/" aria-label="${dir === 'prev' ? 'Previous' : 'Next'} case ${esc(c.name)}">${dir === 'prev' ? '<span class="alt-pn-arrow">←</span>' : ''}${c.logo ? `<img src="${esc(c.logo)}" alt="" width="30" height="30" loading="lazy" onerror="this.remove()">` : `<span class="mono">${esc(String(c.symbol || '?').slice(0, 2))}</span>`}<span>$${esc(c.symbol)}</span>${dir === 'next' ? '<span class="alt-pn-arrow">→</span>' : ''}</a>` : '<span></span>';

const template = (r, i) => {
  const prev = cases[i - 1], next = cases[i + 1];
  const dd = r.peakMarketCapUsd && r.currentMarketCapUsd != null ? ((r.currentMarketCapUsd / r.peakMarketCapUsd - 1) * 100).toFixed(1) + '%' : '—';
  const dates = [
    ['Launch', r.launchDate || '—', 'Project / token launch date'],
    ['Crossed $1B', r.crossedAt || '—', 'First verified $1B market-cap crossing'],
    ['Peak market cap', r.peakDate || '—', fmt(r.peakMarketCapUsd)],
    ['Snapshot', data.snapshot || '—', 'Current values dated, not live'],
  ];
  return `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8">
<script>try{var cbPt=+sessionStorage.getItem('cb-pt');sessionStorage.removeItem('cb-pt');if(cbPt&&Date.now()-cbPt<10000&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.classList.add('pt-enter')}}catch(e){}</script>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(r.name)} (${esc(r.symbol)}) — Altcoin Case Study</title>
<meta name="description" content="${esc(r.name)} altcoin case: launched ${esc(r.launchDate || '—')}, crossed $1B ${esc(r.crossedAt || '—')}, peak market cap ${fmt(r.peakMarketCapUsd)}${r.peakDate ? ' (' + esc(r.peakDate) + ')' : ''}, status ${esc(statusOf(r))}. Sourced, unverified fields show —.">
<link rel="canonical" href="https://cryptobros-maps.vercel.app/altcoin-cases/${r._slug}/">
<link rel="stylesheet" href="/assets/css/style.css?v=20261228odo2">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600;700&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet">
<link rel="icon" type="image/svg+xml" href="/assets/img/brand/crypto-bros-hex.svg">
<style>
.alt-timeline{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:0;margin:6px 0 2px}
.alt-tl{position:relative;padding:18px 14px 4px;border-top:2px solid var(--border)}
.alt-tl::before{content:"";position:absolute;top:-7px;left:14px;width:12px;height:12px;border-radius:50%;background:var(--chart-1,#2563eb);box-shadow:0 0 0 4px var(--surface)}
.alt-tl small{display:block;color:var(--muted);font-size:11px;letter-spacing:.07em;text-transform:uppercase;font-weight:650}
.alt-tl strong{display:block;font-size:19px;margin:3px 0 2px;font-variant-numeric:tabular-nums}
.alt-tl span{color:var(--muted);font-size:13px}
.alt-sources{display:flex;flex-wrap:wrap;gap:8px}
.alt-source{display:inline-flex;align-items:center;gap:8px;padding:7px 13px 7px 8px;border:1px solid var(--border);border-radius:999px;font-weight:600;font-size:13px;text-decoration:none}
.alt-source img{width:18px;height:18px;border-radius:5px;background:#fff}
.alt-prevnext{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:22px 0 6px}
.alt-pn{display:flex;align-items:center;gap:10px;padding:12px 14px;border:1px solid var(--border);border-radius:14px;text-decoration:none;font-weight:750}
.alt-pn.next{justify-content:flex-end}
.alt-pn img,.alt-pn .mono{width:30px;height:30px;border-radius:50%;flex:none}
.alt-pn .mono{display:grid;place-items:center;background:var(--surface-2,#1c2333);font-size:11px}
.alt-pn-arrow{color:var(--muted)}
.alt-ref-list{display:grid;gap:0}
.alt-ref-row{display:grid;grid-template-columns:1fr auto;gap:4px 14px;padding:12px 0;border-top:1px solid var(--border)}
.alt-ref-row small{display:block;color:var(--muted)}
.alt-ref-amt{font-weight:800;font-variant-numeric:tabular-nums}
.alt-ref-backers{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:6px}
.alt-pie-wrap{display:flex;gap:22px;align-items:center;flex-wrap:wrap}
.alt-pie{width:190px;height:190px;flex:none}
.alt-pie-seg{cursor:pointer;transition:opacity .15s}
.alt-pie-legend{list-style:none;margin:0;padding:0;display:grid;gap:7px;flex:1;min-width:210px}
.alt-pie-legend li{display:flex;align-items:center;gap:9px;cursor:pointer;padding:5px 8px;border-radius:9px}
.alt-pie-legend li.is-active{background:var(--surface-2,#1c2333)}
.alt-pie-legend strong{margin-left:auto;font-variant-numeric:tabular-nums}
.alt-dot{width:11px;height:11px;border-radius:3px;flex:none}
.alt-price-head{display:flex;gap:26px;align-items:end;flex-wrap:wrap;margin-bottom:8px}
.alt-price-head small{display:block;color:var(--muted);font-size:11px;letter-spacing:.07em;text-transform:uppercase;font-weight:650}
.alt-price-head strong{font-size:21px;font-variant-numeric:tabular-nums}
.alt-range{margin-left:auto;display:flex;border:1px solid var(--border);border-radius:999px;overflow:hidden}
.alt-range button{border:0;background:transparent;color:var(--muted);padding:8px 14px;font-weight:700;cursor:pointer}
.alt-range button.is-active{background:var(--chart-1,#3b82f6);color:#fff}
</style></head><body>
<a class="skip" href="#article">Skip to the case</a>
<header class="site-head"><div class="wrap head-inner">
<a class="brand brand-link" href="/"><img class="brand-mark" src="/assets/img/brand/crypto-bros-hex.svg" alt="" width="44" height="44"><div><h1>Crypto Bros</h1><p class="brand-sub">Altcoin market-cap research</p></div></a>
<nav class="primary-nav"></nav><div class="head-actions"></div></div></header>
<main class="wrap case-doc" id="article">
<div class="detail-nav"><a class="back-btn" href="/altcoin-cases/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg><span>Back</span></a><nav class="breadcrumb" aria-label="Breadcrumb"><a href="/altcoin-cases/">Altcoin Cases</a><span>/</span><span>${esc(r.symbol)}</span></nav></div>
<header class="doc-masthead">
${r.logo ? `<img class="doc-logo" src="${esc(r.logo)}" alt="${esc(r.name)} logo" width="104" height="104" decoding="async" onerror="this.remove()">` : ''}
<h2 class="doc-title">${esc(r.name)} <span class="doc-sym">$${esc(r.symbol)}</span></h2>
<p class="doc-standfirst">${esc(r.category)} · ${esc(r.chain)} — verified to have crossed <strong>$1B market cap</strong>, peaking at <strong>${fmt(r.peakMarketCapUsd)}</strong>${r.peakDate ? ' in ' + esc(r.peakDate) : ''}.</p>
<div class="doc-meta"><span class="pill">#${i + 1} by peak</span><span class="pill ghost">${esc(statusOf(r))}</span><span class="pill ghost">${esc(r.category)}</span><span class="pill ghost">${esc(r.chain)}</span></div>
</header>
<section class="panel doc-section"><h2>Summary</h2>
<div class="doc-prose"><p>${esc(r.summary || `${r.name} ($${r.symbol}) is a ${String(r.category).toLowerCase()} project on ${r.chain}, launched ${r.launchDate || '—'}. It is in Altcoin Cases because its market cap verifiably crossed $1B, peaking at ${fmt(r.peakMarketCapUsd)}${r.peakDate ? ' in ' + r.peakDate : ''} (${r.basis || 'sourced peak market cap'}). At the ${data.snapshot || '—'} snapshot it stood at ${fmt(r.currentMarketCapUsd)} (${dd} from peak), status ${statusOf(r)}.`)}</p></div>
<div class="detail-stats case-facts">
<div class="stat"><span class="stat-l">Founder</span><span class="stat-v">${esc(r.founder || '—')}</span></div>
<div class="stat"><span class="stat-l">VC / backers</span><span class="stat-v">${esc(r.vc || '—')}</span></div>
<div class="stat"><span class="stat-l">Funding</span><span class="stat-v">${esc(r.funding || '—')}</span></div>
<div class="stat"><span class="stat-l">Category</span><span class="stat-v">${esc(r.category)}</span></div>
<div class="stat"><span class="stat-l">Chain</span><span class="stat-v">${esc(r.chain)}</span></div>
<div class="stat"><span class="stat-l">Status</span><span class="stat-v">${esc(statusOf(r))}</span></div>
</div>
<p class="doc-note">Founder, VC and funding are shown only when sourced; unknown fields show —, never guessed.</p></section>
<section class="panel doc-section"><h2>Key dates</h2>
<div class="alt-timeline">${dates.map(([l, d, s]) => `<div class="alt-tl"><small>${l}</small><strong>${esc(d)}</strong><span>${esc(s)}</span></div>`).join('')}</div>
<p class="doc-note">Exact $1B crossing dates are shown only when sourced; otherwise —, never guessed.</p></section>
<section class="panel doc-section"><h2>Key market facts</h2>
<div class="detail-stats case-facts">
<div class="stat"><span class="stat-l">Peak market cap</span><span class="stat-v num">${fmt(r.peakMarketCapUsd)}</span></div>
<div class="stat"><span class="stat-l">Peak date</span><span class="stat-v num">${esc(r.peakDate || '—')}</span></div>
<div class="stat"><span class="stat-l">Current market cap</span><span class="stat-v num">${fmt(r.currentMarketCapUsd)}</span></div>
<div class="stat"><span class="stat-l">From peak</span><span class="stat-v num">${dd}</span></div>
<div class="stat"><span class="stat-l">Launch date</span><span class="stat-v num">${esc(r.launchDate || '—')}</span></div>
<div class="stat"><span class="stat-l">Crossed $1B</span><span class="stat-v num">${esc(r.crossedAt || '—')}</span></div>
<div class="stat"><span class="stat-l">Status</span><span class="stat-v">${esc(statusOf(r))}</span></div>
<div class="stat"><span class="stat-l">Category / chain</span><span class="stat-v">${esc(r.category)} · ${esc(r.chain)}</span></div>
</div></section>
<div id="altRef"></div>
<script type="application/json" id="altProfile">${JSON.stringify({coingeckoId:r.coingeckoId||null,fundingRounds:r.fundingRounds||[],founderTimeline:r.founderTimeline||[],tokenomics:r.tokenomics||[],athPriceUsd:r.athPriceUsd??null,athDate:r.athDate||null}).replace(/</g,'\\u003c')}</script>
<section class="panel doc-section"><h2>Method &amp; basis</h2>
<p>${esc(r.basis || 'Sourced peak market cap')}</p>
${r.note ? `<p>${esc(r.note)}</p>` : ''}
<p class="doc-note">Current values are a dated snapshot (${esc(data.snapshot || '—')}), not live. Derived peaks are flagged above; conflicting bases are flagged, not blended.</p></section>
<section class="panel source-panel"><div><h2>Sources</h2><p class="panel-sub">Peak, identity and market references for this case.</p></div>
<div class="alt-sources">${[...(r.sources || []), ...(r.profileSources || [])].map(sourceChip).join('') || '<span>—</span>'}</div></section>
<nav class="alt-prevnext" aria-label="More altcoin cases">
${pnCard(prev, 'prev')}
${pnCard(next, 'next')}
</nav>
</main>
<footer class="site-foot wrap"><p><a href="/altcoin-cases/">Altcoin Cases</a> · <a href="https://www.coingecko.com/" target="_blank" rel="noreferrer">CoinGecko</a> · <a href="https://coinmarketcap.com/" target="_blank" rel="noreferrer">CoinMarketCap</a></p>
<div class="foot-bar"><a class="foot-brand" href="/"><img class="foot-mark" src="/assets/img/brand/crypto-bros-hex.svg" alt="" width="28" height="28"><span>Crypto Bros</span></a><p class="foot-clock num" data-foot-clock>—</p></div></footer>
<script type="module" src="/assets/js/altcoin-case-detail.js"></script>
<script type="module" src="/assets/js/theme.js"></script>
</body></html>
`;
};

cases.forEach((r, i) => {
  const dir = path.join(root, 'altcoin-cases', r._slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), template(r, i));
});
const urls = ['https://cryptobros-maps.vercel.app/altcoin-cases/', ...cases.map((r) => `https://cryptobros-maps.vercel.app/altcoin-cases/${r._slug}/`)];
fs.writeFileSync(path.join(root, 'altcoin-cases', 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(`altcoin-cases: ${cases.length} detail pages + sitemap (${urls.length} urls)`);
