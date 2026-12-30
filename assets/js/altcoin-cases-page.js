import { canonicalChain } from './chain-brands.js';
const $=id=>document.getElementById(id);
const fmt=v=>v==null?'—':'$'+(v>=1e12?(v/1e12).toFixed(2)+'T':v>=1e9?(v/1e9).toFixed(2)+'B':v>=1e6?(v/1e6).toFixed(1)+'M':Math.round(v).toLocaleString());
const esc=s=>String(s??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let DATA=[],sort='peak',limit=30;
const slugOf=r=>(r.slug||r.name).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const statusOf=r=>r.status||((r.currentMarketCapUsd||0)>=1e9?'Still ≥$1B':(r.currentMarketCapUsd||0)>=1e8?'Below now':'Dead / faded');

/* Category glyphs: one relevant stroke icon per category family. */
const CAT_ICONS={
 layers:'<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>',
 exchange:'<path d="M4 7h13l-3-3M20 17H7l3 3"/>',
 payments:'<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M2.5 10h19"/>',
 defi:'<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.6"/><circle cx="17" cy="17" r="2.6"/>',
 game:'<path d="M6 9h12a4 4 0 0 1 4 4.6c0 2-1.6 3.4-3.4 3.4-1 0-1.9-.5-2.6-1.3H7.9c-.6.8-1.5 1.3-2.5 1.3C3.6 17 2 15.6 2 13.6A4 4 0 0 1 6 9Z"/><path d="M7 12v3M5.5 13.5h3"/><circle cx="16" cy="12" r=".6"/><circle cx="18.5" cy="14.5" r=".6"/>',
 oracle:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
 privacy:'<path d="M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6Z"/><path d="m9.5 12 2 2 3.5-4"/>',
 storage:'<ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
 link:'<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 1 0-6-6l-1.5 1.5"/><path d="M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 1 0 6 6L12.5 17.5"/>',
 ai:'<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M12 2.5V7M12 17v4.5M2.5 12H7M17 12h4.5M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
 building:'<path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/><path d="M16 9h3a1.5 1.5 0 0 1 1.5 1.5V21M2.5 21h19"/><path d="M8 7h2M8 11h2M8 15h2M12 7h.01M12 11h.01M12 15h.01"/>',
 globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a13.5 13.5 0 0 1 0 18M12 3a13.5 13.5 0 0 0 0 18"/>',
 identity:'<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
 chart:'<path d="M4 4v16h16"/><path d="m7 14 4-4 3 3 5-6"/>',
 users:'<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 5.6a3.5 3.5 0 0 1 0 5.8M17.5 14.2A6.5 6.5 0 0 1 21.5 20"/>',
 message:'<path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5Z"/><path d="M8.5 11h7M8.5 14h4"/>',
 mega:'<path d="m3 11 14-5v12L3 13Z"/><path d="M7 13v5a2 2 0 0 0 4 0v-3.5M20 9a4 4 0 0 1 0 6"/>',
 heart:'<path d="M12 20.5S4 15.5 4 9.8A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.8c0 5.7-8 10.7-8 10.7Z"/>',
 box:'<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9Z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>',
 wifi:'<path d="M2.5 9a15 15 0 0 1 19 0M5.5 12.5a10 10 0 0 1 13 0M8.6 16a5.5 5.5 0 0 1 6.8 0"/><circle cx="12" cy="19.5" r="1"/>',
 play:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10.5 9.5 5 2.5-5 2.5Z"/>',
 dollar:'<circle cx="12" cy="12" r="9"/><path d="M12 6.5v11M15 8.8c-.6-1-1.7-1.4-3-1.4-1.8 0-3 .9-3 2.2 0 3 6.2 1.5 6.2 4.2 0 1.4-1.4 2.3-3.2 2.3-1.4 0-2.6-.6-3.2-1.7"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/>',
 droplet:'<path d="M12 3.5S6 10 6 14.5a6 6 0 0 0 12 0C18 10 12 3.5 12 3.5Z"/>',
 phone:'<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>',
 rocket:'<path d="M12 15c5-3.5 6.5-8.5 6.5-12.5C15 2.5 9.5 4 6 9.5L3.5 12l3.5-.5c.5 1.5 1.5 2.5 3 3l-.5 3.5Z"/><circle cx="14" cy="8" r="1.8"/><path d="M5 15c-1.5 1-2.5 3.5-2.5 6 2.5 0 5-1 6-2.5"/>',
 activity:'<path d="M3 12h4l2.5-6 4 12L16 12h5"/>',
 archive:'<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V9M10 13h4"/>',
 hub:'<circle cx="12" cy="12" r="3"/><circle cx="5" cy="5" r="2"/><circle cx="19" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="m6.5 6.5 3.5 3.5M17.5 6.5 14 10M6.5 17.5 10 14M17.5 17.5 14 14"/>',
 branch:'<circle cx="6" cy="5" r="2.5"/><circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="7" r="2.5"/><path d="M6 7.5v9M18 9.5c0 4-6 3.5-9 6"/>',
 file:'<path d="M6 2.5h8L19 7.5v14H6Z"/><path d="M14 2.5v5h5M9 13h6M9 17h6"/>',
 antenna:'<path d="M12 21v-8"/><circle cx="12" cy="10" r="1.6"/><path d="M7.5 5.5a6.5 6.5 0 0 0 0 9M16.5 5.5a6.5 6.5 0 0 1 0 9M5 3a10 10 0 0 0 0 14M19 3a10 10 0 0 1 0 14"/>',
};
function catIcon(cat){
 const c=String(cat||'').toLowerCase();
 const pick=/game|metaverse|move-to-earn/.test(c)?'game':/privacy/.test(c)?'privacy':/oracle/.test(c)?'oracle'
 :/storage|hosting/.test(c)?'storage':/exchange/.test(c)?'exchange':/payment/.test(c)?'payments'
 :/defi|dex|lending|yield|perps|derivative|liquid staking/.test(c)?'defi':/ai/.test(c)?'ai'
 :/rwa|enterprise|supply|invoice/.test(c)?'building':/depin/.test(c)?'antenna':/identity/.test(c)?'identity'
 :/prediction/.test(c)?'chart':/social/.test(c)?'users':/messaging|wallet/.test(c)?'message'
 :/advertising/.test(c)?'mega':/fan/.test(c)?'heart':/iot/.test(c)?'wifi':/media/.test(c)?'play'
 :/synthetic|stablecoin/.test(c)?'dollar':/indexing/.test(c)?'search':/mobile/.test(c)?'phone'
 :/launchpad/.test(c)?'rocket':/permanent/.test(c)?'archive':/relay/.test(c)?'hub':/child/.test(c)?'branch'
 :/interoperab|cross-chain|messaging/.test(c)?'link':/compute|modular|infrastructure|dag|layer|l1|l2|scaling|zk/.test(c)?'layers':'globe';
 return `<svg class="case-btn-icon" viewBox="0 0 24 24" aria-hidden="true">${CAT_ICONS[pick]}</svg>`;
}
/* Chain cell: official chain mark from the shared registry; own-chain
   coins wear their own official logo; never an empty box. */

/* Verified official chain/coin marks for chains outside the shared
   registry (DeFiLlama chain icons + CoinGecko coin images, HEAD-checked
   29 Dec 2026; NXT via CoinMarketCap coin image). */
const LL='https://icons.llamao.fi/icons/chains/rsz_',CG='https://coin-images.coingecko.com/coins/images/';
const CHAIN_LOGOS={
 'NEM':LL+'nem.jpg','MANTRA':LL+'mantra.jpg','MultiversX':LL+'multiversx.jpg','Fantom':LL+'fantom.jpg',
 'Tezos':LL+'tezos.jpg','Waves':LL+'waves.jpg','ICON':LL+'icon.jpg','THORChain':LL+'thorchain.jpg',
 'Lisk':LL+'lisk.jpg','Zilliqa':LL+'zilliqa.jpg','Stratis':LL+'stratis.jpg','Ravencoin':LL+'ravencoin.jpg',
 'Osmosis':LL+'osmosis.jpg','Harmony':LL+'harmony.jpg','Arweave':LL+'arweave.jpg','Oasis':LL+'oasis.jpg',
 'Kusama':LL+'kusama.jpg','IoTeX':LL+'iotex.jpg','Kaspa':LL+'kaspa.png','Morph':LL+'morph.jpg',
 'KuCoin':LL+'kucoin.jpg','KCC':LL+'kcc.jpg','Cosmos':LL+'cosmos.jpg','Stacks':LL+'stacks.jpg',
 'Flow':LL+'flow.jpg','Conflux':LL+'conflux.jpg','Movement':LL+'movement.jpg','Story':LL+'story.jpg',
 'Pi Network':LL+'pi-network.jpg','Dymension':LL+'dymension.jpg','XDC Network':LL+'xdc.jpg',
 'Nano':CG+'756/large/nano.png?1696501910','Bitcoin SV':CG+'6799/large/BSV.png?1696507128',
 'Chiliz Chain':CG+'8834/large/CHZ_Token_updated.png?1696508986','Verge':CG+'203/large/Verge_Coin_%28native%29_icon_200x200.jpg?1699220755',
 'Decred':CG+'329/large/dcr.png?1762890696','Sia':CG+'289/large/shard_transparent_200.png?1752867579',
 'BitShares':CG+'95/large/bts.png?1696501477','DigiByte':CG+'63/large/digibyte.png?1696501454',
 'Steem':CG+'398/large/steem.png?1696501691','Ardor':CG+'525/large/Ardor_Vertical_1.png?1696501746',
 'Komodo':CG+'611/large/Icon-Light-500.png?1700052011','Bitfinex':CG+'8418/large/leo-token.png?1696508607',
 'Whitechain':CG+'27045/large/wbt_token.png?1696526096','Bitget':CG+'11610/large/Bitget_logo.png?1736925727',
 'OKX':CG+'4463/large/WeChat_Image_20220118095654.png?1696505053','GateChain':CG+'8183/large/200X200.png?1735246724',
 'Render Network':CG+'11636/large/rndr.png?1696511529','Fetch':CG+'5681/large/ASI.png?1719827289',
 'Helium':CG+'4284/large/helium_logo_use.png?1748092589',
 'Bitcoin Gold':'https://cdn.jsdelivr.net/gh/trustwallet/assets@master/blockchains/bitcoingold/info/logo.png',
 'Nxt':'https://s2.coinmarketcap.com/static/img/coins/64x64/66.png',
};

function chainCell(r){
 const parts=String(r.chain||'').split('/').map(x=>x.trim());
 const logo=parts.map(x=>canonicalChain(x).logo||CHAIN_LOGOS[x]).find(Boolean)||r.logo;
 return `<span class="chain-badge">${logo?`<img class="chain-badge-logo" src="${esc(logo)}" alt="" width="18" height="18" loading="lazy" decoding="async" onerror="this.remove()">`:''}<span class="chain-badge-name">${esc(r.chain)}</span></span>`;
}

function rows(){
 const q=$('altSearch').value.trim().toLowerCase(),cat=$('altCategory').value,st=$('altStatus').value;
 let out=DATA.filter(r=>(!q||`${r.name} ${r.symbol} ${r.category} ${r.chain}`.toLowerCase().includes(q))&&(!cat||r.category===cat)&&(!st||statusOf(r)===st));
 out.sort((a,b)=>sort==='peak'?(b.peakMarketCapUsd||0)-(a.peakMarketCapUsd||0):String(a.launchDate||'9999').localeCompare(String(b.launchDate||'9999')));
 return out;
}
function chart(){
 const by={};DATA.forEach(r=>{const src=/^\d{4}/.test(r.crossedAt||'')?r.crossedAt:r.peakDate;const y=(src||'').slice(0,4);if(/^\d{4}$/.test(y))(by[y]=by[y]||[]).push(r)});
 const years=Object.keys(by).sort();let cum=0;const pts=years.map(y=>({y,v:cum+=by[y].length,n:by[y].length,coins:by[y]}));
 const max=Math.max(...pts.map(p=>p.v),1),W=900,H=342,P=56,PX=8,IN=3;
 /* One precise column per year: the upper band is trimmed by the same
    IN inset as the year tab below, so band and tab share the exact same
    x and width (bandW) and line up edge to edge. PX slimmed 14->8 to
    expand into the side space; edge tabs still clear the card edge. */
 const colW=(W-2*PX)/Math.max(pts.length,1),bandW=colW-2*IN;
 const X=i=>PX+colW*(i+.5),Y=v=>H-P-(v/max)*(H-2*P);
 const line=pts.map((p,i)=>`${i?'L':'M'}${X(i).toFixed(1)},${Y(p.v).toFixed(1)}`).join(' ');
 const cols=pts.map((p,i)=>`<rect data-col="${i}" x="${(PX+colW*i+IN).toFixed(1)}" y="${P-14}" width="${bandW.toFixed(1)}" height="${H-2*P+14}" rx="9" fill="var(--chart-1,#3b82f6)" fill-opacity="${i%2?'.08':'.035'}" stroke="var(--border)" stroke-width="1.5"/>`).join('')
  +`<line x1="${PX+IN}" y1="${H-P}" x2="${W-PX-IN}" y2="${H-P}" stroke="var(--axis,var(--border))" stroke-width="2"/>`;
 $('altChart').innerHTML=`<svg id="altChartSvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Cumulative altcoins crossing one billion dollars by peak year" style="width:100%;height:auto;display:block;touch-action:pan-y;cursor:crosshair"><style>[data-tab],[data-col],[data-pt],#altChartDot{transform-box:fill-box;transform-origin:center}[data-col]{transform-origin:50% 100%;transition:fill-opacity .25s ease,stroke .25s ease}[data-tab-box]{transition:fill-opacity .25s ease,stroke .25s ease}</style>
 ${cols}
 <path d="${line} L${X(pts.length-1)},${H-P} L${X(0)},${H-P} Z" fill="var(--chart-1,#3b82f6)" opacity=".14"/>
 <path d="${line}" fill="none" stroke="var(--chart-1,#3b82f6)" stroke-width="4" stroke-linejoin="round"/>
 <line id="altChartGuide" y1="${P-8}" y2="${H-P}" stroke="var(--muted)" stroke-dasharray="4 4" opacity="0"/>
 ${pts.map((p,i)=>`<circle data-pt="${i}" cx="${X(i)}" cy="${Y(p.v)}" r="7" fill="var(--chart-1,#3b82f6)"><title>${p.y}: ${p.v} (+${p.n})</title></circle><g data-tab="${i}" style="cursor:pointer"><rect data-tab-box="${i}" x="${(PX+colW*i+IN).toFixed(1)}" y="${H-P+8}" width="${bandW.toFixed(1)}" height="42" rx="11" fill="var(--chart-1,#3b82f6)" fill-opacity=".1" stroke="var(--muted)" stroke-opacity=".45" stroke-width="2"/><text x="${X(i)}" y="${H-14}" text-anchor="middle" fill="var(--ink)" font-size="23" font-weight="800" letter-spacing=".2" textLength="${Math.min(60,bandW-8).toFixed(1)}" lengthAdjust="spacingAndGlyphs">${p.y}</text></g><text x="${X(i)}" y="${Y(p.v)-18}" text-anchor="middle" fill="var(--ink)" font-size="26" font-weight="800">${p.v}</text>`).join('')}
 <circle id="altChartDot" r="11" fill="none" stroke="var(--ink)" stroke-width="2.5" opacity="0"/></svg>
 <div id="altChartTip" class="panel-sub" role="status" aria-live="polite" style="min-height:44px;padding-top:8px"></div>`;
 const svg=$('altChartSvg'),tip=$('altChartTip'),guide=$('altChartGuide'),dot=$('altChartDot');
 const tabs=[...svg.querySelectorAll('[data-tab-box]')],tabGs=[...svg.querySelectorAll('[data-tab]')],colEls=[...svg.querySelectorAll('[data-col]')],ptEls=[...svg.querySelectorAll('[data-pt]')];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;let cur=-1;
 const show=(i,animate)=>{const p=pts[i],changed=i!==cur;cur=i;guide.setAttribute('x1',X(i));guide.setAttribute('x2',X(i));guide.setAttribute('opacity','.7');
  tabs.forEach((t,j)=>{const on=j===i;t.setAttribute('fill-opacity',on?'.22':'.1');t.setAttribute('stroke',on?'var(--chart-1,#3b82f6)':'var(--muted)');t.setAttribute('stroke-opacity',on?'1':'.45');t.setAttribute('stroke-width',on?'2.5':'2')});
  colEls.forEach((c,j)=>{const on=j===i;c.setAttribute('fill-opacity',on?'.16':(j%2?'.08':'.035'));c.setAttribute('stroke',on?'var(--chart-1,#3b82f6)':'var(--border)');c.setAttribute('stroke-width',on?'2.5':'1.5')});
  dot.setAttribute('cx',X(i));dot.setAttribute('cy',Y(p.v));dot.setAttribute('opacity','1');
  if(animate&&!reduced){const ease='cubic-bezier(.22,1,.36,1)';
   tabGs[i].animate([{transform:'scale(1)'},{transform:'scale(1.14)'},{transform:'scale(1)'}],{duration:380,easing:ease});
   colEls[i].animate([{transform:'scaleY(.96)',opacity:.55},{transform:'scaleY(1)',opacity:1}],{duration:420,easing:ease});
   ptEls[i].animate([{transform:'scale(1)'},{transform:'scale(1.9)'},{transform:'scale(1)'}],{duration:420,easing:ease});
   dot.animate([{transform:'scale(.4)',opacity:.4},{transform:'scale(1.5)',opacity:1},{transform:'scale(1)',opacity:1}],{duration:460,easing:ease});}
  tip.innerHTML=`<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px"><strong>${p.y}</strong><strong>${p.v}</strong><span>(+${p.n})</span>${p.coins.map(r=>`<span style="display:inline-flex;align-items:center;gap:5px;padding:3px 8px 3px 4px;border:1px solid var(--line,rgba(255,255,255,.12));border-radius:999px">${r.logo?`<img src="${esc(r.logo)}" alt="" width="18" height="18" loading="lazy" decoding="async" style="width:18px;height:18px;border-radius:50%;object-fit:cover" onerror="this.remove()">`:''}<span>${esc(r.symbol)}</span></span>`).join('')}</div>`;
  if(animate&&changed&&!reduced)[...tip.firstElementChild.children].forEach((el,k)=>el.animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:320,delay:Math.min(k*28,280),easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'}));};
 const pick=(e,animate)=>{const rect=svg.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width*W;
  let best=0,bd=1e9;pts.forEach((p,i)=>{const d=Math.abs(X(i)-x);if(d<bd){bd=d;best=i}});show(best,animate)};
 svg.addEventListener('pointermove',e=>pick(e,false));svg.addEventListener('pointerdown',e=>pick(e,true));
 svg.addEventListener('pointerleave',()=>{guide.setAttribute('opacity','0');dot.setAttribute('opacity','0')});
 show(pts.length-1);
 const note=$('altChartNote');if(note){note.textContent='';note.hidden=true;note.style.display='none'}
}
const ROW_ICONS={
 launch:'<path d="M12 15c5-3.5 6.5-8.5 6.5-12.5C15 2.5 9.5 4 6 9.5L3.5 12l3.5-.5c.5 1.5 1.5 2.5 3 3l-.5 3.5Z"/><circle cx="14" cy="8" r="1.8"/><path d="M5 15c-1.5 1-2.5 3.5-2.5 6 2.5 0 5-1 6-2.5"/>',
 crossed:'<path d="M5 21V4"/><path d="M5 4h12l-2.5 4L17 12H5"/>',
 peak:'<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
 current:'<path d="M3 12h4l2.5-6 4 12L16 12h5"/>',
 status:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 basis:'<path d="M6 2.5h8L19 7.5v14H6Z"/><path d="M14 2.5v5h5M9 13h6M9 17h6"/>',
};
const rowIcon=k=>`<svg class="case-btn-icon" viewBox="0 0 24 24" aria-hidden="true" style="flex:none">${ROW_ICONS[k]}</svg>`;
const rowHead=(k,label)=>`<span style="display:inline-flex;align-items:center;gap:7px">${rowIcon(k)}<span>${label}</span></span>`;
function detail(r){
 $('altDetail').innerHTML=`<button class="alt-close" aria-label="Close">×</button>
 <div style="display:flex;gap:14px;align-items:center"><span class="coin-mark" style="width:52px;height:52px;flex:none"><span class="coin-mono">${esc((r.symbol||'?')[0])}</span>${r.logo?`<img class="coin-mark-img" src="${esc(r.logo)}" alt="" onerror="this.remove()">`:''}</span><div style="min-width:0"><h3 style="margin:0">${esc(r.name)} <small>$${esc(r.symbol)}</small></h3><p class="panel-sub" style="display:flex;align-items:center;flex-wrap:wrap;gap:6px 8px;margin:6px 0 0"><span class="alt-cat" style="display:inline-flex;align-items:center;gap:6px">${catIcon(r.category)}<span>${esc(r.category)}</span></span><span aria-hidden="true">·</span><span style="display:inline-flex;align-items:center">${chainCell(r)}</span></p></div></div>
 <dl class="alt-dl">
 <dt>${rowHead('launch','Launch')}</dt><dd>${esc(r.launchDate)}</dd><dt>${rowHead('crossed','Crossed $1B')}</dt><dd>${esc(r.crossedAt)}</dd>
 <dt>${rowHead('peak','Peak mcap')}</dt><dd>${fmt(r.peakMarketCapUsd)}${r.peakDate?` · ${esc(r.peakDate)}`:''}</dd>
 <dt>${rowHead('current','Current mcap')}</dt><dd>${fmt(r.currentMarketCapUsd)}</dd><dt>${rowHead('status','Status')}</dt><dd>${esc(statusOf(r))}</dd>
 <dt>${rowHead('basis','Basis')}</dt><dd>${esc(r.basis||'Sourced peak market cap')}</dd></dl>
 ${r.note?`<p>${esc(r.note)}</p>`:''}
 <p style="margin:16px 0 0"><a class="btn study-filter-done" href="/altcoin-cases/${slugOf(r)}/" style="display:flex;width:100%;box-sizing:border-box;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:0 18px;border-radius:12px;font-weight:700;text-decoration:none">Open Case <svg class="case-btn-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg></a></p>`;
 $('altDetailWrap').hidden=false;
 $('altDetail').querySelector('.alt-close').onclick=()=>$('altDetailWrap').hidden=true;
}
function render(){
 document.querySelectorAll('[data-alt-sort]').forEach(b=>{b.classList.toggle('is-active',b.dataset.altSort===sort);b.setAttribute('aria-pressed',b.dataset.altSort===sort)});
 const list=rows();$('altCount').textContent=`${list.length} altcoin cases`;
 $('altBoard').innerHTML=`<div class="study-board-wrap"><table class="data-table study-table"><thead><tr><th>#</th><th>Coin</th><th>Category</th><th>Chain</th><th>Launch</th><th>Crossed $1B</th><th class="r">Peak mcap</th><th class="r">Current</th><th>Status</th></tr></thead><tbody>
 ${list.slice(0,limit).map((r,i)=>`<tr class="clickable" data-i="${DATA.indexOf(r)}" tabindex="0"><td class="muted num">${i+1}</td>
 <td><span class="coin-cell"><span class="coin-mark"><span class="coin-mono">${esc((r.symbol||'?')[0])}</span>${r.logo?`<img class="coin-mark-img" src="${esc(r.logo)}" alt="" loading="lazy" onerror="this.remove()">`:''}</span><span><strong><a href="/altcoin-cases/${slugOf(r)}/">${esc(r.name)}</a></strong><small>$${esc(r.symbol)}</small></span></span></td>
 <td><span class="alt-cat">${catIcon(r.category)}<span>${esc(r.category)}</span></span></td><td>${chainCell(r)}</td><td class="study-date">${esc(r.launchDate)}</td><td class="study-date">${esc(r.crossedAt)}</td>
 <td class="r num"><span class="study-peak-value">${fmt(r.peakMarketCapUsd)}</span>${r.peakDate?`<small class="study-peak-date">${esc(r.peakDate)}</small>`:''}</td>
 <td class="r num">${fmt(r.currentMarketCapUsd)}</td>
 <td><span class="study-status" data-status="${statusOf(r).startsWith('Still')?'still':statusOf(r).startsWith('Dead')?'dead':'below'}">${esc(statusOf(r))}</span></td></tr>`).join('')||'<tr><td class="study-empty" colspan="9">No match</td></tr>'}
 </tbody></table></div>${list.length>limit?`<div class="study-more"><span class="muted">Showing ${limit} of ${list.length}</span><button class="btn" id="altMore" type="button">Show more</button></div>`:''}`;
 $('altBoard').querySelectorAll('tr[data-i]').forEach(tr=>{const open=e=>{if(e&&e.target.closest('a'))return;detail(DATA[+tr.dataset.i])};tr.onclick=open;tr.onkeydown=e=>{if(e.key==='Enter')open()}});
 const more=$('altMore');if(more)more.onclick=()=>{limit+=50;render()};
}
async function init(){
 const d=await(await fetch('/assets/data/altcoin-cases.json')).json();
 DATA=d.cases;window.__ALT_SNAPSHOT=d.snapshot;
 $('kpiCount').textContent=DATA.length;
 $('kpiStill').textContent=DATA.filter(r=>(r.currentMarketCapUsd||0)>=1e9).length;
 $('kpiPeak').textContent=fmt(Math.max(...DATA.map(r=>r.peakMarketCapUsd||0)));
 const cats=[...new Set(DATA.map(r=>r.category))].sort();
 $('altCategory').innerHTML='<option value="">All categories</option>'+cats.map(c=>`<option>${esc(c)}</option>`).join('');
 const sts=[...new Set(DATA.map(statusOf))];
 $('altStatus').innerHTML='<option value="">All status</option>'+sts.map(c=>`<option>${esc(c)}</option>`).join('');
 chart();render();
}

const filterBtn=$('altFilterBtn'),filterSheet=$('altFilterSheet'),filterBackdrop=$('altFilterBackdrop');
function syncFilterBadge(){
 const n=($('altCategory').value?1:0)+($('altStatus').value?1:0);
 const badge=$('altFilterCount');badge.textContent=n;badge.hidden=!n;
}
function setFilterOpen(open){
 filterSheet.hidden=!open;filterBackdrop.hidden=!open;
 filterBtn.setAttribute('aria-expanded',String(open));
 document.body.classList.toggle('study-filter-open',open);
 if(open)$('altCategory').focus();else filterBtn.focus();
}
filterBtn.addEventListener('click',()=>setFilterOpen(filterSheet.hidden));
filterBackdrop.addEventListener('click',()=>setFilterOpen(false));
$('altFilterClose').addEventListener('click',()=>setFilterOpen(false));
$('altFilterDone').addEventListener('click',()=>setFilterOpen(false));
$('altFilterReset').addEventListener('click',()=>{$('altCategory').value='';$('altStatus').value='';limit=30;syncFilterBadge();render()});
filterSheet.addEventListener('keydown',e=>{if(e.key==='Escape')setFilterOpen(false)});
['altCategory','altStatus'].forEach(id=>$(id).addEventListener('change',syncFilterBadge));

['altSearch','altCategory','altStatus'].forEach(id=>$(id).addEventListener('input',()=>{limit=30;render()}));
document.querySelectorAll('[data-alt-sort]').forEach(b=>b.onclick=()=>{sort=b.dataset.altSort;limit=30;render()});
$('altDetailWrap').addEventListener('click',e=>{if(e.target.id==='altDetailWrap')e.target.hidden=true});
addEventListener('keydown',e=>{if(e.key==='Escape')$('altDetailWrap').hidden=true});
init().catch(e=>{$('altBoard').innerHTML='<p class="study-empty">Data unavailable</p>'});
