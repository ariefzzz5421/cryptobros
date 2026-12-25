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
  // connector strictly outside icon boxes: per-row 2px segment from the
  // icon bottom edge (top:36px) to the next icon top edge, no line
  // running behind/through the tiles
  assert.doesNotMatch(css,/\.f-tl ol:before/);
  assert.match(css,/\.f-tl ol li:not\(:last-child\):before\{content:"";position:absolute;left:17px;top:36px;bottom:0;width:2px;background:rgba\(56,189,248,\.8\)\}/);
  assert.match(css,/\.f-tl ol li\{position:relative;display:flex;align-items:stretch;gap:16px;padding:0\}/);
  assert.match(css,/\.f-tl ol li \.f-tl-main\{flex:1;min-width:0;padding:1px 0 22px\}/);
  // brand logos full-bleed in one 36px squircle (smaller than the
  // 44px/40px founder PFP), zero inner moat
  assert.match(css,/\.f-tl ol li \.f-tl-ico\{flex:0 0 36px;width:36px;height:36px;[^}]*border-radius:10px;overflow:hidden;padding:0;/);
  assert.match(css,/\.f-tl ol li \.f-tl-ico img\{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;border-radius:0;padding:0;[^}]*transform:scale\(1\.18\)\}/);
  assert.doesNotMatch(css,/\.f-tl-ico img\.f-tl-token\{border-radius:50%\}/);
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
test('narrative run and sources are flat collapsibles, nothing removed',()=>{
  const article=read('assets/js/airdrop-article.js');
  for(const id of ['mechanism','whyList','weaknessList','afterBoard','lessonList','caseSources'])
    assert.match(article,new RegExp("'"+id+"'"),id);
  assert.match(article,/doc-flat/);
  const css=read('assets/css/style.css');
  assert.match(css,/section\.panel\.doc-flat \{[^}]*background: transparent; border: 0; border-top: 1px solid/);
  assert.match(css,/\.doc-flat \.doc-factor \{[^}]*border: 0; border-top: 1px solid/);
  assert.match(css,/\.doc-flat \.case-source-row \{[^}]*border: 0; border-top: 1px solid[^}]*background: transparent;/);
});
