import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=(p)=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('airdrop live price counter wired to allowlisted endpoint',()=>{
  const chart=read('assets/js/airdrop-price-chart.js');
  assert.match(chart,/airdrop-live-counter/);
  assert.match(chart,/resource=airdropprice/);
  assert.match(chart,/20_000/);
  const server=read('server/market-service.mjs');
  assert.match(server,/AIRDROP_PRICE_TOKENS/);
  assert.match(server,/data-api\.binance\.vision/);
  assert.match(server,/resource === 'airdropprice'/);
});
test('founder track record covers every airdrop case',()=>{
  const founders=JSON.parse(read('assets/data/airdrop-founders.json'));
  const cases=JSON.parse(read('assets/data/airdrops.json')).cases;
  for(const c of cases){
    const rec=founders[c.slug]||founders[c.slug.replace(/-season-2$/,'')];
    assert.ok(rec?.founders?.length,c.slug);
    assert.ok(rec.sources?.length,c.slug+' sources');
  }
  const article=read('assets/js/airdrop-article.js');
  assert.match(article,/Founder|founderTitle/);
  assert.match(article,/f-tl/);
});

test('timeline line is one colour and airdrop timeline carries firm + token logos',()=>{
  const css=read('assets/css/style.css');
  // one full continuous line behind the logo tiles, no per-row segments
  assert.match(css,/\.f-tl ol:before\{[^}]*left:17px;top:24px;bottom:24px[^}]*background:#38bdf8/);
  assert.match(css,/\.f-tl li:not\(:last-child\):before\{content:none!important;display:none!important\}/);
  assert.doesNotMatch(css,/\.f-tl ol:before\{[^}]*linear-gradient/);
  const article=read('assets/js/airdrop-article.js');
  assert.match(article,/FOUNDER_LOGO_DOMAINS/);
  assert.match(article,/hudsonrivertrading\.com/);
  assert.match(article,/tokenLogo: airdropLogoUrl\(logoRecord\(item\)\)/);
  assert.match(article,/f-tl-token/);
});

test('founder avatar uses official X profile photo with initials fallback',()=>{
  const theme=read('assets/js/theme.js');
  assert.match(theme,/initFounderPfps/);
  assert.match(theme,/unavatar\.io\/x\/\$\{handle\}\?fallback=false/);
  assert.match(theme,/img\.onerror = \(\) => img\.remove\(\)/);
  const css=read('assets/css/style.css');
  assert.match(css,/\.founder-avatar img\.founder-pfp,\.f-ava img\.founder-pfp\{[^}]*object-fit:cover/);
});

test('airdrop live counter shows token icon + $ticker + mcap/fdv, source backend only',()=>{
  const chart=read('assets/js/airdrop-price-chart.js');
  assert.match(chart,/airdrop-live-token/);
  assert.match(chart,/airdropLogoUrl\(\{ symbol: item\.tokenSymbol \}\)/);
  assert.match(chart,/\$\$\{item\.tokenSymbol\}/);
  assert.match(chart,/airdrop-live-stats/);
  assert.match(chart,/'MCap'/);
  assert.match(chart,/'FDV'/);
  assert.match(chart,/fmtCompactUsd\(Number\(data\?\.mcap\)\)/);
  assert.match(chart,/fmtCompactUsd\(Number\(data\?\.fdv\)\)/);
  // source + clock no longer printed on the counter
  assert.doesNotMatch(chart,/airdrop-live-meta/);
  assert.doesNotMatch(chart,/metaNode/);
  assert.doesNotMatch(chart,/case\.livePrice/);
  const server=read('server/market-service.mjs');
  assert.match(server,/loadAirdropMarketCap/);
  assert.match(server,/airdropmcap:/);
  assert.match(server,/mcapSource: 'CoinGecko'/);
  assert.match(server,/source: 'Binance'/); // attribution kept in backend payload
  const css=read('assets/css/style.css');
  assert.match(css,/\.airdrop-live-stats\{/);
  assert.match(css,/\.airdrop-live-icon\{/);
});

test('founder X button uses the official X logo, not a plain cross',()=>{
  const article=read('assets/js/airdrop-article.js');
  assert.match(article,/M18\.9 2H22l-6\.8 7\.8L23\.2 22h-6\.3/);
  assert.doesNotMatch(article,/M4 4l16 16M20 4L4 20/);
});

test('airdrop chart carries a Now marker for the current price, cached between visits',()=>{
  const chart=read('assets/js/airdrop-price-chart.js');
  assert.match(chart,/price-now-dot/);
  assert.match(chart,/price-now-chip/);
  assert.match(chart,/Now · \$\{fmtPrice\(price\)\}/);
  assert.match(chart,/cb-airdrop-live:\$\{slug\}/);
  assert.match(chart,/sessionStorage/);
  assert.match(chart,/livePrice\?\.set\(data\.price\)/);
  assert.match(chart,/publisherIcon\(series\.source\)/);
  // Now chip carries the token's own logo, shared with the live counter
  assert.match(chart,/price-now-icon/);
  assert.match(chart,/livePrice\?\.setIcon\(src\)/);
  assert.match(chart,/icon: airdropLogoUrl\(\{ symbol: item\.tokenSymbol \}\)/);
  const css=read('assets/css/style.css');
  assert.match(css,/\.price-now-chip \{/);
  assert.match(css,/\.price-now-icon \{/);
  assert.match(css,/\.chart-shadcn \.price-now-halo/);
});

test('distribution panels are collapsible and tidy on phone',()=>{
  const article=read('assets/js/airdrop-article.js');
  assert.match(article,/makeDistributionCollapsibles/);
  assert.match(article,/doc-collapse-btn/);
  assert.match(article,/aria-expanded/);
  assert.match(article,/closest\('section'\)/);
  assert.match(article,/\$\('tokenomicsSection'\)/);
  const css=read('assets/css/style.css');
  assert.match(css,/\.doc-collapse-body \{ display: grid; grid-template-rows: 0fr;/);
  assert.match(css,/\.doc-collapsible\.is-open \.doc-collapse-body \{ grid-template-rows: 1fr; \}/);
  assert.match(css,/\.doc-collapsible \.tokenomics-grid \{ grid-template-columns: 1fr 1fr;/);
});
