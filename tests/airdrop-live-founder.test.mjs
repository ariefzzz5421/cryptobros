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

test('founder timeline is vertical columns with connector line, role under the name, firm + token logos',()=>{
  const css=read('assets/css/style.css');
  // stops stack top-to-bottom as full-width column cards
  // card: logo top, name, role under the name, year pill top-right;
  // connector line only in the gap between cards, outside icon boxes
  assert.doesNotMatch(css,/\.f-tl ol:before/);
  assert.match(css,/\.f-tl ol\{list-style:none;margin:0;padding:0;display:flex;flex-direction:column\}/);
  assert.match(css,/\.f-tl ol li\{position:relative;display:flex;flex-direction:row;align-items:flex-start;gap:12px;padding:12px;margin:0 0 18px;/);
  assert.match(css,/\.f-tl ol li:not\(:last-child\):before\{content:\"\";position:absolute;left:28px;top:calc\(100% - 1px\);width:2px;height:20px;background:rgba\(56,189,248,\.8\)/);
  assert.match(css,/\.f-tl ol li \.f-tl-main\{flex:1 1 auto;min-width:0;/);
  assert.match(css,/\.f-tl-main small\{display:block;[^}]*margin-top:2px;/);
  assert.match(css,/\.f-tl ol li \.f-tl-yr\{flex:0 0 auto;/);
  // brand logos full-bleed in one 36px squircle (smaller than the
  // 44px/40px founder PFP), zero inner moat
  assert.match(css,/\.f-tl ol li \.f-tl-ico\{flex:0 0 32px;width:32px;height:32px;[^}]*border-radius:10px;overflow:hidden;padding:0;/);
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
  // every founder gets a PFP: verified registry for cards shipped
  // without an X link + avatar rows for News/Early Radar founder boxes
  assert.match(theme,/const FOUNDER_X = \{/);
  assert.match(theme,/"Lucas Schuermann": "variational_lvs"/);
  assert.match(theme,/"Edward Yu": "edward_yu_var"/);
  assert.match(theme,/er-founder/);
  assert.match(css,/\.er-founder \.er-ava\{[^}]*width:40px;height:40px;border-radius:50%/);
  // airdrop founders: only anonymous/pseudonymous + Vlasov stay handle-less
  const founders=JSON.parse(read('assets/data/airdrop-founders.json'));
  const noX=Object.values(founders).flatMap(r=>r.founders).filter(f=>!f.x).map(f=>f.name);
  assert.deepEqual(noX.sort(),['Alexandr Vlasov','Anonymous team','Dev Bear (pseudonymous)','Guts (pseudonymous)','iliensinc']);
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
  assert.doesNotMatch(chart,/Now ·/); assert.match(chart,/isLive \? fmtPrice\(price\) : ''/);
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
  // Chip centered directly above the mark dot.
  assert.match(chart,/refs\.mx - chipWidth \/ 2/);
  assert.match(chart,/const top = my - chipHeight - 12;/);
});

test('campus icons use domains whose favicons actually resolve',()=>{
  const article=read('assets/js/airdrop-article.js');
  assert.match(article,/\['Technische Universität Berlin', 'tu\.berlin'\]/);
  assert.doesNotMatch(article,/tu-berlin\.de/);
  assert.match(article,/technion\.ac\.il\/wp-content\/themes\/technion2023\/dist\/images\/favicon/);
  assert.match(article,/row\.domain\.startsWith\('http'\)/);
  const flop=read('upcoming-project/flop-network/index.html');
  assert.match(flop,/domain=upenn\.edu/);
  assert.doesNotMatch(flop,/wharton\.upenn\.edu/);
  const axis=read('upcoming-project/axis-robotics-season-2/index.html');
  assert.match(axis,/domain=www\.sjtu\.edu\.cn/);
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

test('funding backers scroll sideways on phone instead of wrapping',()=>{
  const css=read('assets/css/style.css');
  assert.match(css,/@media \(max-width:40rem\)\{[\s\S]*?\.funding \.backers\{flex-wrap:nowrap;overflow-x:auto;/);
  assert.match(css,/\.funding \.backer\{flex:0 0 auto;white-space:nowrap\}/);
  assert.match(css,/\.funding \.fund-head,\.funding \.fund-row\{grid-template-columns:96px 56px minmax\(0,1fr\);/);
  assert.match(css,/\.backer-chips\{flex-wrap:nowrap;overflow-x:auto;/);
  assert.match(css,/\.funding-table-wrap\{overflow-x:auto;/);
});

test('funding rounds are colour-graded by series',()=>{
  const css=read('assets/css/style.css');
  const article=read('assets/js/airdrop-article.js');
  for(const slug of ['pre-seed','seed','strategic','series-a','series-b','series-c','community','grant','undisclosed'])
    assert.match(css,new RegExp(`\\.fund-row\\[data-series=${slug}\\],\\.funding-table tr\\[data-series=${slug}\\]\\{--series:#[0-9a-f]{6}\\}`),slug);
  assert.match(css,/\.funding \.fund-row\[data-series\]\{border-left:3px solid var\(--series\);[^}]*background:linear-gradient\(90deg,color-mix\(in srgb,var\(--series\) 16%,transparent\)/);
  assert.match(css,/\.funding-table tr\[data-series\] \.funding-round-name\{color:var\(--series\)\}/);
  assert.match(article,/function fundingSeriesKey\(name\)/);
  assert.match(article,/'data-series': fundingSeriesKey\(round\.name\)/);
});

test('timeline Now pill is clear and founder RESEARCH chips are gone',()=>{
  const css=read('assets/css/style.css');
  // deep blue->emerald, white 900 text: readable on dark and light cards
  assert.match(css,/\.f-tl ol li \.f-tl-yr\.now\{color:#fff;border-color:#1d4ed8;background:linear-gradient\(135deg,#1d4ed8,#047857\);padding:4px 11px;font-size:12px;font-weight:900;/);
  assert.doesNotMatch(css,/#38bdf8,#34d399/);
  const article=read('assets/js/airdrop-article.js');
  assert.doesNotMatch(article,/founder-sources/);
  assert.doesNotMatch(css,/\.founder-sources\{/);
  // source data itself stays in the backend JSON
  const founders=JSON.parse(read('assets/data/airdrop-founders.json'));
  assert.ok(Object.values(founders).every((r)=>r.sources?.length));
});
