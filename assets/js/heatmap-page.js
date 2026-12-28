/* ============================================================
   heatmap-page.js — halaman /heatmap/
   Visualisasi heatmap memecoin (ubin treemap + legenda + tabel +
   kartu insight) dipindah dari section #meme beranda ke rute
   sendiri, dirender dari modul treemap.js yang sama. Beranda kini
   hanya menyimpan baris statistik + komposisi pasar dan sebuah
   tautan pintu ke sini.
   ============================================================ */

import { fetchMemecoins, fetchMemeMarket } from './datasource.js';
import { renderTreemap, renderDivLegend, renderCoinTable, CHANGE_FIELDS } from './treemap.js';
import { tokenDetailHref, findToken } from './token-registry.js';
import { fmtUsd, fmtUsdShort, fmtPct, el, debounce } from './utils.js';
import { t } from './i18n.js';

const $ = (id) => document.getElementById(id);

const state = {
  coins: [],
  changeField: '24h',
  memeView: 'map',
  metric: 'vol',
  mode: 'live', lens: 'price', excl: false, era: 'all',
  cases: [], btcChange: {},
  count: 40,
  refreshing: false,
};

/* Pages no longer render a status bar (the readiness line lives in the
   backend now); the machinery stays, it just no-ops without one. */
function status(text, kind = 'busy', source = '') {
  const textEl = $('statusText');
  if (!textEl) return;
  textEl.textContent = text;
  const sourceEl = $('statusSource');
  if (sourceEl) sourceEl.textContent = source;
  const dotEl = $('statusDot');
  if (dotEl) dotEl.className = `dot ${kind}`;
}


const norm=(x)=>String(x||'').toLowerCase().replace(/[^a-z0-9]/g,'');
function matchCase(coin){return state.cases.find(c=>c.coingeckoId&&coin.id&&c.coingeckoId===coin.id)||state.cases.find(c=>norm(c.symbol)===norm(coin.sym)&&norm(c.name)===norm(coin.name))||null;}
/* Case page slug differs from study id (official-trump -> trump);
   registry articlePath is the real route, null when no page exists. */
const caseHref=(c)=>c?findToken({id:c.coingeckoId||c.id})?.articlePath||null:null;
const caseBtn=(c)=>{const h=caseHref(c);return h?`<a class="command-link" href="${esc(h)}">Cases →</a>`:'';};
function visibleCoins(){let c=[...state.coins]; if(state.excl)c=c.filter(x=>!['DOGE','SHIB'].includes(x.sym)); return c;}
function eraOf(c){const y=+(String(c.peakDate||'').slice(0,4)); return y<=2021?'2021':y<=2023?'2022-23':String(y);}
function caseRows(){return state.cases.filter(c=>c.peakMarketCapUsd>0&&(state.era==='all'||eraOf(c)===state.era)).map(c=>{
 const live=state.coins.slice(0,40).find(x=>(c.coingeckoId&&x.id===c.coingeckoId)||(norm(x.sym)===norm(c.symbol)&&norm(x.name)===norm(c.name)));
 const cur=live?.mcap||c.currentMarketCapUsd||null;
 const dd=cur&&c.peakMarketCapUsd?(cur/c.peakMarketCapUsd-1)*100:null;
 return {...c,sym:c.symbol,vol:c.peakMarketCapUsd,mcap:cur||0,price:null,ch24h:dd,athPct:dd,_case:c,_live:!!live,_dd:dd};});}
function survivalBg(c){const dd=c._dd; if(dd==null||c._case.currentStatus==='dead'&&dd<=-95)return '#7f1d1d';
 if(dd<=-95)return '#991b1b'; if(dd<=-70)return '#92400e'; if(dd<=-40)return '#475569'; return '#2563eb';}
function closeSheet(){$('heatSheet').hidden=true;$('heatSheetBackdrop').hidden=true;sheetAnchor=null;}
/* Anchor the detail popup to the clicked tile/button: remember the
   last pointer position, then place the sheet beside it (below,
   flipping above near the bottom edge), clamped in the viewport.
   Keyboard opens keep the default bottom-sheet position. */
let lastPointer=null;
document.addEventListener('pointerdown',(e)=>{lastPointer={x:e.clientX,y:e.clientY};},true);
/* Place the sheet near the click but ALWAYS fully inside the visible
   viewport (visualViewport on iOS, where innerHeight includes area
   hidden behind the browser chrome): prefer below the click, flip
   above only when it fully fits there, otherwise cap the height to
   the space below/above and scroll inside — title + close button
   stay visible immediately, never offscreen above. */
function sheetPlacement(px,py,w,h,vw,vh,topMin){
 const gap=12,margin=12;
 const x=Math.min(Math.max(px-w/2,margin),Math.max(margin,vw-w-margin));
 const belowTop=py+gap,belowSpace=vh-margin-belowTop;
 const aboveSpace=py-gap-topMin;
 let top,maxH;
 if(h<=belowSpace){top=belowTop;maxH=h;}
 else if(h<=aboveSpace){top=py-gap-h;maxH=h;}
 else if(belowSpace>=aboveSpace&&belowSpace>=220){top=belowTop;maxH=belowSpace;}
 else if(aboveSpace>=220){maxH=Math.min(h,aboveSpace);top=py-gap-maxH;}
 else{top=topMin;maxH=vh-margin-topMin;}
 top=Math.min(Math.max(top,topMin),Math.max(topMin,vh-margin-Math.min(maxH,h)));
 return{x,top,maxH:Math.min(maxH,vh-margin-top)};
}
let sheetAnchor=null;
function positionSheet(){
 const sh=$('heatSheet');if(!sh||sh.hidden||!sheetAnchor)return;
 const vv=window.visualViewport;
 const vw=vv?vv.width:innerWidth,vh=vv?vv.height:innerHeight;
 const ox=vv?vv.offsetLeft:0,oy=vv?vv.offsetTop:0;
 const head=document.querySelector('.site-head');
 const headBottom=head?head.getBoundingClientRect().bottom:0;
 const topMin=Math.max(12,Math.min(headBottom+8,vh*0.35));
 sh.style.maxHeight='';
 const w=sh.offsetWidth,h=sh.offsetHeight;
 const p=sheetPlacement(sheetAnchor.x-ox,sheetAnchor.y-oy,w,h,vw,vh,topMin);
 sh.style.left=(ox+p.x)+'px';sh.style.top=(oy+p.top)+'px';
 sh.style.maxHeight=p.maxH+'px';sh.scrollTop=0;
}
function openSheet(html){const sh=$('heatSheet');sh.innerHTML=`<button class="heat-sheet-x" type="button" aria-label="Close">×</button>${html}`;sh.hidden=false;$('heatSheetBackdrop').hidden=false;sh.querySelector('.heat-sheet-x').onclick=closeSheet;
 if(lastPointer){sh.classList.add('is-anchored');sheetAnchor=lastPointer;positionSheet();
  requestAnimationFrame(positionSheet);
 }else{sh.classList.remove('is-anchored');sheetAnchor=null;sh.style.left='';sh.style.top='';sh.style.maxHeight='';}
 lastPointer=null;}
window.addEventListener('resize',positionSheet);
if(window.visualViewport)window.visualViewport.addEventListener('resize',positionSheet);
const esc=(x)=>String(x??'').replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
const sheetIcon=(src)=>/^https?:\/\//i.test(src||'')?`<img class="heat-sheet-icon" src="${esc(src)}" alt="" width="28" height="28" loading="lazy" onerror="this.remove()">`:'';
function peekLive(coin){const c=matchCase(coin);const turn=coin.mcap?coin.vol/coin.mcap*100:null;
 const then=c?`<h4>Then vs Now</h4><dl class="tip-grid"><dt>Peak era</dt><dd>${esc(String(c.peakDate||'—').slice(0,4))}</dd><dt>Peak MCap</dt><dd class="num">${fmtUsd(c.peakMarketCapUsd)}</dd><dt>Current vs Peak</dt><dd class="num">${c.peakMarketCapUsd&&coin.mcap?fmtPct((coin.mcap/c.peakMarketCapUsd-1)*100,1):'—'}</dd></dl>`:'';
 openSheet(`<h3 class="heat-sheet-title">${sheetIcon(coin.image||c?.logo)}<span class="heat-sheet-name">${esc(coin.name)} <span>${esc(coin.sym)}</span></span></h3><dl class="tip-grid"><dt>MCap</dt><dd class="num">${fmtUsd(coin.mcap)}</dd><dt>24h Vol</dt><dd class="num">${fmtUsd(coin.vol)}</dd><dt>Vol/MCap</dt><dd class="num">${turn==null?'—':turn.toFixed(2)+'%'}</dd><dt>Price %</dt><dd class="num">${fmtPct(coin[CHANGE_FIELDS[state.changeField].key],1)}</dd><dt>% from ATH</dt><dd class="num">${fmtPct(coin.athPct,1)}</dd></dl>${then}<div class="heat-sheet-actions">${caseBtn(c)}<a class="command-link" href="${tokenDetailHref(coin)}">Token page →</a></div>`);}
function peekCase(row){const c=row._case;const live=state.coins.find(x=>(c.coingeckoId&&x.id===c.coingeckoId)||(norm(x.sym)===norm(c.symbol)&&norm(x.name)===norm(c.name)));openSheet(`<h3 class="heat-sheet-title">${sheetIcon(c.logo||live?.image)}<span class="heat-sheet-name">${esc(c.name)} <span>${esc(c.symbol)}</span></span></h3><dl class="tip-grid"><dt>Peak Date</dt><dd>${esc(c.peakDate||'—')}</dd><dt>Peak MCap</dt><dd class="num">${fmtUsd(c.peakMarketCapUsd)}</dd><dt>Chain</dt><dd>${esc(c.chain||'—')}</dd><dt>Survival</dt><dd>${row._live?'Still in live Top-40':row._dd==null?'Unmatched / Inactive':fmtPct(row._dd,1)+' vs peak'}</dd></dl><p class="heat-sheet-note">${esc(c.studyNote||c.currentStatus||'')}</p><div class="heat-sheet-actions">${caseBtn(c)}</div>`);}
/* ============================================================
   Total memecoin market cap chart (akk 26 Dec 2026): the Cases
   card brought to the top of /heatmap/ — historical CoinGecko
   Meme (Tokens) category series (memecoin-market-cap.json,
   monthly snapshot, Dogecoin-only proxy 2020–Oct 2021 flagged)
   with the LIVE full-category total appended as the terminal
   point, marked with a pulsing halo + value chip. If the live
   category total is unavailable the last snapshot point is the
   mark and is labelled Snapshot — never invented.
   ============================================================ */
const hm={points:[],live:null,scale:'linear',sel:-1,meta:null,follow:true,zoom:null};
let hmQueued=false;
const hmSchedule=()=>{if(hmQueued)return;hmQueued=true;requestAnimationFrame(()=>{hmQueued=false;renderHeatMcap();});};
const hmFmtDate=(ms)=>new Intl.DateTimeFormat('en-US',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(ms));
function hmSeries(){
  const pts=hm.points.filter(([t,v])=>Number.isFinite(t)&&Number.isFinite(v)&&v>0)
    .sort((a,b)=>a[0]-b[0]).map(([t,v])=>({t,v,live:false}));
  const lv=hm.live?.marketCapUsd;
  if(Number.isFinite(lv)&&lv>0){
    const now=Date.now();
    if(pts.length&&now>pts[pts.length-1].t)pts.push({t:now,v:lv,live:true});
    else if(pts.length)pts[pts.length-1]={t:pts[pts.length-1].t,v:lv,live:true};
  }
  return pts;
}
function renderHeatMcap(){
  const host=$('heatMcapChart'),hero=$('heatMcapHero'),foot=$('heatMcapFooter');
  if(!host||!hero)return;
  const pts=hmSeries(); if(!pts.length)return;
  if(hm.follow||hm.sel<0||hm.sel>=pts.length)hm.sel=pts.length-1;
  const sel=pts[hm.sel],terminal=pts[pts.length-1];
  const isLive=sel.live&&hm.live?.isCategoryTotal!==false;
  const yearAgo=[...pts].reverse().find(p=>p.t<=sel.t-330*864e5);
  const delta=sel.live&&Number.isFinite(hm.live?.change24h)?hm.live.change24h
    :yearAgo?(sel.v/yearAgo.v-1)*100:null;
  const deltaLabel=sel.live&&Number.isFinite(hm.live?.change24h)?'24h':'vs ~1y ago';
  hero.innerHTML=`<strong class="nftm-hero-value num">${fmtUsd(sel.v)}</strong>`
    +(sel.live?`<span class="heat-mcap-live"><i></i>${hm.live?.isCategoryTotal===false?'BASKET':'LIVE'}</span>`:'')
    +(delta==null?'':`<span class="nftm-hero-delta num ${delta>=0?'is-up':'is-down'}">${delta>=0?'+':''}${delta.toFixed(1)}% <small>${deltaLabel}</small></span>`)
    +`<span class="nftm-hero-date num">${sel.live?'Now · ':''}${hmFmtDate(sel.t)}</span>`;
  const width=Math.max(300,host.clientWidth||720),height=width<560?320:380;
  const view={left:52,right:18,top:26,bottom:30};
  view.plotH=height-view.top-view.bottom;view.plotW=width-view.left-view.right;
  const full0=pts[0].t,full1=terminal.t;
  if(hm.zoom&&(hm.zoom.t1<=full0||hm.zoom.t0>=full1))hm.zoom=null;
  const t0=hm.zoom?Math.max(full0,hm.zoom.t0):full0,t1=hm.zoom?Math.min(full1,hm.zoom.t1):full1;
  const xFor=(t)=>view.left+((t-t0)/(t1-t0))*view.plotW;
  const vis=pts.filter(p=>p.t>=t0-(t1-t0)*0.05&&p.t<=t1+(t1-t0)*0.05);
  const maxV=Math.max(...(vis.length?vis:pts).map(p=>p.v)),minV=Math.min(...(vis.length?vis:pts).map(p=>p.v));
  let ticks,yFor;
  if(hm.scale==='log'){
    const lo=Math.floor(Math.log10(minV)),hi=Math.ceil(Math.log10(maxV));
    ticks=[];for(let e=lo;e<=hi;e++)ticks.push(10**e);
    yFor=(v)=>view.top+view.plotH-((Math.log10(Math.max(v,10**lo))-lo)/(hi-lo))*view.plotH;
  }else{
    const target=maxV*1.18,mag=10**Math.floor(Math.log10(target/5));let step=mag*10,domain=Infinity;
    for(const f of [1,1.25,1.5,2,2.5,3,4,5,6,7.5,10]){const s=mag*f,d=Math.ceil(maxV*1.15/s)*s;
      if(d/s>7)continue;if(Math.abs(d-target)<Math.abs(domain-target)){step=s;domain=d;}}
    ticks=[];for(let v=0;v<=domain+step*.001;v+=step)ticks.push(v);
    yFor=(v)=>view.top+view.plotH-(v/domain)*view.plotH;
  }
  const tickFmt=(v)=>fmtUsdShort(v).replace(/[.,]0([A-Z])$/,'$1');
  const NS='http://www.w3.org/2000/svg';
  const mk=(tag,attrs={},text)=>{const n=document.createElementNS(NS,tag);
    for(const[k,v]of Object.entries(attrs))n.setAttribute(k,String(v));
    if(text!=null)n.textContent=text;return n;};
  const svg=mk('svg',{class:'moment-chart-svg',viewBox:`0 0 ${width} ${height}`,tabindex:'0',
    'aria-label':'Total memecoin market cap over time, live terminal point marked. Drag to scrub or pan, pinch or scroll to zoom, double-tap to reset. Arrow keys step through readings.'});
  const defs=mk('defs');
  const grad=mk('linearGradient',{id:'heat-mcap-gradient',x1:'0',y1:'0',x2:'0',y2:'1'});
  grad.append(mk('stop',{offset:'0%',class:'peak-area-stop-top'}),mk('stop',{offset:'100%',class:'peak-area-stop-bottom'}));
  const clip=mk('clipPath',{id:'heat-mcap-clip'});
  clip.append(mk('rect',{x:view.left,y:view.top,width:view.plotW,height:view.plotH}));
  defs.append(grad,clip);svg.append(defs);
  const plot=mk('g',{'clip-path':'url(#heat-mcap-clip)'});
  for(const tick of ticks){const y=yFor(tick);
    svg.append(mk('line',{class:'chart-grid-line',x1:view.left,x2:width-view.right,y1:y,y2:y}),
      mk('text',{class:'chart-axis-label',x:view.left-8,y:y+4,'text-anchor':'end'},tickFmt(tick)));}
  const spanY=(t1-t0)/315576e5;
  const tickStepMs=spanY>4?2*315576e5:spanY>1.5?315576e5:spanY>0.6?157788e5:spanY>0.25?78894e5:26298e5;
  const firstTick=Math.ceil(t0/tickStepMs)*tickStepMs;
  for(let tt=firstTick;tt<=t1;tt+=tickStepMs){const x=xFor(tt);
    if(x<view.left+14||x>width-view.right-14)continue;
    const d=new Date(tt);
    const lab=spanY>1.5?String(d.getUTCFullYear())
      :d.toLocaleDateString('en-US',{month:'short',year:'2-digit',timeZone:'UTC'});
    svg.append(mk('line',{class:'chart-grid-line',x1:x,x2:x,y1:view.top,y2:view.top+view.plotH}),
      mk('text',{class:'chart-axis-label',x,y:height-8,'text-anchor':'middle'},lab));}
  if(hm.scale==='bar'){
    /* Same readings as bars: one bar per monthly point (live point
       included), honest values on the linear domain, selected and
       live bars highlighted; scrub/hero/chip logic unchanged. */
    const baseY=view.top+view.plotH;
    const spacing=view.plotW*(26298e5/(t1-t0));
    const barW=Math.max(2,Math.min(14,spacing*0.72));
    pts.forEach((p,i)=>{
      const y=yFor(p.v);
      plot.append(mk('rect',{class:`heat-mcap-bar${i===hm.sel?' is-selected':''}${p.live?' is-live':''}`,
        x:Math.min(Math.max(xFor(p.t)-barW/2,view.left),view.left+view.plotW-barW).toFixed(1),y:y.toFixed(1),width:barW.toFixed(1),
        height:Math.max(1,baseY-y).toFixed(1),rx:Math.min(2,barW/2)}));
    });
  }else{
    let line='';pts.forEach((p,i)=>{line+=`${i?'L':'M'}${xFor(p.t).toFixed(1)} ${yFor(p.v).toFixed(1)}`;});
    plot.append(mk('path',{class:'peak-area',d:`${line}L${(view.left+view.plotW).toFixed(1)} ${view.top+view.plotH}L${view.left} ${view.top+view.plotH}Z`,fill:'url(#heat-mcap-gradient)'}),
      mk('path',{class:'moment-line peak-line',d:line}));
  }
  /* Live mark: dashed guide + pulsing halo + dot + value chip,
     chip clamped inside the plot so it never clips the phone edge. */
  const mx=xFor(terminal.t),my=yFor(terminal.v);
  plot.append(mk('line',{class:'heat-mcap-mark-line',x1:mx,x2:mx,y1:view.top,y2:view.top+view.plotH}),
    mk('circle',{class:'heat-mcap-mark-halo',cx:mx,cy:my,r:11}),
    mk('circle',{class:'heat-mcap-mark-dot',cx:mx,cy:my,r:5}));
  if(hm.sel!==pts.length-1){
    plot.append(mk('circle',{class:'peak-sel-ring',cx:xFor(sel.t),cy:yFor(sel.v),r:11}),
      mk('circle',{class:'peak-sel-dot',cx:xFor(sel.t),cy:yFor(sel.v),r:6}));
  }
  svg.append(plot);
  const chipText=`${terminal.live?(hm.live?.isCategoryTotal===false?'Basket ':'Live '):'Snapshot '}${fmtUsd(terminal.v)}`;
  const chipW=chipText.length*6.8+18,chipH=22;
  const chipX=Math.min(Math.max(mx-chipW/2,view.left),width-view.right-chipW);
  const chipY=Math.min(Math.max(my-chipH-14,view.top-4),view.top+view.plotH-chipH);
  svg.append(mk('rect',{class:'heat-mcap-chip',x:chipX,y:chipY,width:chipW,height:chipH,rx:11}),
    mk('text',{class:'heat-mcap-chip-text',x:chipX+chipW/2,y:chipY+15,'text-anchor':'middle'},chipText));
  /* Interactive: drag scrubs at full span, pans when zoomed;
     pinch / wheel zoom around the pointer, double-tap/click
     resets. Window clamped to the data range; renders are
     rAF-coalesced and the rect is cached per gesture. */
  const MIN_SPAN=90*864e5;
  const setZoom=(start,span)=>{
    const full=full1-full0;
    const cs=Math.min(Math.max(span,Math.min(MIN_SPAN,full)),full);
    const c0=Math.min(Math.max(start,full0),full1-cs);
    hm.zoom=cs>=full?null:{t0:c0,t1:c0+cs};
  };
  const pointers=new Map();let gesture=null,rect=null,lastTap=0;
  const toX=(clientX)=>(clientX-rect.left)/rect.width*width;
  const timeAt=(clientX)=>t0+((toX(clientX)-view.left)/view.plotW)*(t1-t0);
  const pick=(clientX)=>{
    const tt=timeAt(clientX);let best=0,bd=Infinity;
    pts.forEach((p,i)=>{const d=Math.abs(p.t-tt);if(d<bd){bd=d;best=i;}});
    hm.follow=best===pts.length-1;
    if(best!==hm.sel){hm.sel=best;hmSchedule();}
  };
  svg.addEventListener('pointerdown',(e)=>{
    rect=svg.getBoundingClientRect();
    svg.setPointerCapture?.(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size===2){
      const [a,b]=[...pointers.values()];
      gesture={kind:'pinch',d:Math.hypot(a.x-b.x,a.y-b.y),span:t1-t0,
        midT:timeAt((a.x+b.x)/2),midX:(a.x+b.x)/2};
    }else{
      gesture={kind:'drag',x:e.clientX,moved:false,win:{t0,t1}};
      if(!hm.zoom)pick(e.clientX);
    }
  });
  svg.addEventListener('pointermove',(e)=>{
    if(!pointers.has(e.pointerId)||!gesture)return;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(gesture.kind==='pinch'&&pointers.size===2){
      const [a,b]=[...pointers.values()];
      const d=Math.max(10,Math.hypot(a.x-b.x,a.y-b.y));
      const span=gesture.span*(gesture.d/d);
      const midX=(a.x+b.x)/2;
      const frac=(toX(midX)-view.left)/view.plotW;
      setZoom(gesture.midT-frac*span,span);hmSchedule();
    }else if(gesture.kind==='drag'){
      const dx=e.clientX-gesture.x;
      if(Math.abs(dx)>4)gesture.moved=true;
      if(hm.zoom&&gesture.moved){
        const dt=-(dx/rect.width*width)/view.plotW*(gesture.win.t1-gesture.win.t0);
        setZoom(gesture.win.t0+dt,gesture.win.t1-gesture.win.t0);hmSchedule();
      }else if(!hm.zoom)pick(e.clientX);
    }
  });
  const endPointer=(e)=>{
    const wasDrag=gesture?.kind==='drag'&&!gesture.moved;
    pointers.delete(e.pointerId);
    if(!pointers.size){
      if(wasDrag&&e.type==='pointerup'){
        const now=Date.now();
        if(now-lastTap<350){hm.zoom=null;hm.follow=true;hm.sel=pts.length-1;lastTap=0;hmSchedule();}
        else{lastTap=now;pick(e.clientX);}
      }
      gesture=null;
    }else if(pointers.size===1){
      const [a]=[...pointers.values()];
      gesture={kind:'drag',x:a.x,moved:true,win:hm.zoom?{...hm.zoom}:{t0:full0,t1:full1}};
    }
  };
  svg.addEventListener('pointerup',endPointer);
  svg.addEventListener('pointercancel',endPointer);
  svg.addEventListener('wheel',(e)=>{
    e.preventDefault();rect=svg.getBoundingClientRect();
    const span=(t1-t0)*Math.exp(e.deltaY*0.0015);
    const frac=(toX(e.clientX)-view.left)/view.plotW;
    setZoom(timeAt(e.clientX)-frac*span,span);hmSchedule();
  },{passive:false});
  svg.addEventListener('dblclick',()=>{hm.zoom=null;hm.follow=true;hm.sel=pts.length-1;hmSchedule();});
  svg.addEventListener('keydown',(e)=>{
    if(e.key==='ArrowLeft'){hm.follow=false;hm.sel=Math.max(0,hm.sel-1);renderHeatMcap();e.preventDefault();}
    if(e.key==='ArrowRight'){hm.sel=Math.min(pts.length-1,hm.sel+1);hm.follow=hm.sel===pts.length-1;renderHeatMcap();e.preventDefault();}});
  host.replaceChildren(svg);
  const anchor=hm.meta?.anchor;
  foot.innerHTML=`<span class="nftm-source"><img src="/assets/img/sources/coingecko.svg" alt="" width="16" height="16" loading="lazy" onerror="this.remove()">Source: CoinGecko — Meme (Tokens) category (2020–Oct 2021: Dogecoin-only proxy)</span>`
    +`<span class="nftm-snapshot num">${terminal.live?'Live full-category total · history snapshot':'Snapshot'} · ${hm.meta?.asOf?hmFmtDate(Date.parse(hm.meta.asOf+'T00:00:00Z')):'—'}</span>`
    +(anchor?`<span class="nftm-peak-meta num">All-time peak · ${hmFmtDate(Date.parse(anchor.date+'T00:00:00Z'))} · ${fmtUsd(anchor.totalMarketCapUsd)}</span>`:'');
}
async function loadHeatMcap(force=false){
  try{
    const [series,live]=await Promise.allSettled([
      hm.points.length?Promise.resolve(null):fetch('/assets/data/memecoin-market-cap.json').then(r=>r.json()),
      fetchMemeMarket({force})]);
    if(series.status==='fulfilled'&&series.value){hm.points=series.value.points||[];hm.meta=series.value;}
    if(live.status==='fulfilled'&&live.value)hm.live=live.value;
    if(hm.sel<0)hm.sel=Number.MAX_SAFE_INTEGER;
    renderHeatMcap();
  }catch(e){console.warn('total memecoin mcap chart failed',e);}
}

function renderHeatmap() {
  const coins = visibleCoins();
  if (!state.coins.length && state.mode==='live') return;
  const history = state.mode==='history';
  renderDivLegend($('memeLegend'), state.changeField, history?'survival':state.lens);
  if(history) renderHistoryKpis(); else renderHeatKpis(coins);

  if (state.memeView === 'map') {
    $('treemap').hidden = false;
    $('memeTable').hidden = true;
    if(history){const rows=caseRows();const colorFn=(c)=>c._dd; colorFn.bg=survivalBg;
      renderTreemap($('treemap'),rows,{tooltip:$('memeTip'),changeField:'24h',limit:rows.length,metric:'vol',colorFn,
        pctLabelOf:(c)=>c._dd==null?'Unmatched / Inactive':fmtPct(c._dd,0),onSelect:peekCase});}
    else renderTreemap($('treemap'), coins, {
      tooltip: $('memeTip'), changeField: state.changeField, limit: state.count,
      metric: state.metric, colorLens: state.lens,
      btcChange: state.btcChange[state.changeField] ?? null, onSelect: peekLive,
    });
  } else {
    $('treemap').hidden = true;
    $('memeTable').hidden = false;
    if(history){const rows=caseRows();renderCoinTable($('memeTable'),rows,rows.length,{onSelect:peekCase});}
    else renderCoinTable($('memeTable'), coins, state.count, { onSelect: peekLive, hrefFor: tokenDetailHref });
  }

  $('memeInsights').hidden=history; if(!history) renderMemeInsights(coins);
}


/* KPI strip above the legend: breadth + extremes for the visible
   basket, all from the same fetched rows (no extra requests). */
const KPI_ICONS={
 volume:'<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
 largest:'<path d="M3 8l4 4 5-6 5 6 4-4v9H3z"/><path d="M3 21h18"/>',
 up:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
 turnover:'<path d="M17 3l4 4-4 4"/><path d="M21 7H8a5 5 0 0 0-5 5"/><path d="M7 21l-4-4 4-4"/><path d="M3 17h13a5 5 0 0 0 5-5"/>',
 cases:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 live:'<path d="M3 12h4l3-8 4 16 3-8h4"/>',
 drawdown:'<path d="M3 7l6 6 4-4 8 8"/><path d="M15 17h6v-6"/>',
 chain:'<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.5 1.5"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7L12.5 19"/>',
};
const kpiIcon=(name)=>{const d=document.createElement('span');d.className='heat-kpi-ico-svg';d.setAttribute('aria-hidden','true');
 d.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${KPI_ICONS[name]||''}</svg>`;return d;};
function renderHeatKpis(coins) {
  const g = $('memeKpis');
  if (!g) return;
  const field = CHANGE_FIELDS[state.changeField];
  const top = coins.slice(0, state.count);
  const withCh = top.filter((c) => Number.isFinite(c[field.key]));
  const gainers = withCh.filter((c) => c[field.key] > 0);
  const losers = withCh.filter((c) => c[field.key] < 0);
  const sorted = [...withCh].sort((a, b) => b[field.key] - a[field.key]);
  const best = sorted[0];
  const worst = sorted[sorted.length - 1];
  const totalVol = top.reduce((sum, c) => sum + (c.vol || 0), 0);
  const upPct = withCh.length ? (gainers.length / withCh.length) * 100 : 0;
  g.innerHTML = '';
  const card = (label, value, sub, coin, icon) => {
    const node = el(coin ? 'button' : 'div', { class: 'heat-kpi', type: coin ? 'button' : null },
      el('span', { class: 'heat-kpi-label' }, icon?kpiIcon(icon):null, label),
      el('strong', { class: 'heat-kpi-value num' },
        coin?.image ? el('img',{class:'heat-kpi-ico',src:coin.image,alt:'',width:'22',height:'22',loading:'lazy',onerror:e=>{e.currentTarget.remove();}}) : null,
        value),
      el('span', { class: 'heat-kpi-sub num' }, sub));
    if (coin) node.addEventListener('click', () => peekLive(coin));
    return node;
  };
  const totalMcap=top.reduce((s,c)=>s+(c.mcap||0),0); const turn=totalMcap?totalVol/totalMcap*100:0;
  const label=turn>=10?'Active':turn>=4?'Moderate':'Quiet';
  const outlier=[...top].filter(c=>c.mcap>0).sort((a,b)=>b.vol/b.mcap-a.vol/a.mcap)[0];
  const leader=[...top].sort((a,b)=>b.vol-a.vol)[0];
  g.append(
    card('Basket Volume', fmtUsd(totalVol), `Top ${top.length} basket · Vol/MCap ${turn.toFixed(2)}% · ${label}`, null, 'volume'),
    card('Largest Volume', leader?leader.sym:'—', leader?fmtUsd(leader.vol):'—', leader, 'largest'),
    card('Coins Up', `${gainers.length}/${withCh.length}`, `${upPct.toFixed(0)}% up · ${t(field.labelKey, field.label)}`, null, 'up'),
    card('Top Turnover / Outlier', outlier?outlier.sym:'—', outlier?`Vol/MCap ${(outlier.vol/outlier.mcap*100).toFixed(2)}% · ${fmtPct(outlier[field.key],1)}`:'—', outlier, 'turnover'),
  );
  const bar = el('div', { class: 'heat-breadth-bar', 'aria-hidden': 'true' },
    el('span', { style: { width: `${upPct}%` } }));
  g.append(bar);
}


function renderHistoryKpis(){const g=$('memeKpis');const rows=caseRows();const dds=rows.map(r=>r._dd).filter(Number.isFinite).sort((a,b)=>a-b);
 const med=dds.length?dds[Math.floor(dds.length/2)]:null;
 const chains={};rows.forEach(r=>{if(r.chain)chains[r.chain]=(chains[r.chain]||0)+1;});
 const dom=Object.entries(chains).sort((a,b)=>b[1]-a[1])[0];
 g.innerHTML='';const card=(l,v,sub,icon)=>el('div',{class:'heat-kpi'},el('span',{class:'heat-kpi-label'},icon?kpiIcon(icon):null,l),el('strong',{class:'heat-kpi-value num'},v),el('span',{class:'heat-kpi-sub num'},sub));
 g.append(card('Cases Shown',String(rows.length),state.era==='all'?'All Eras':state.era,'cases'),
  card('Still in Live Top-40',String(rows.filter(r=>r._live).length),'matched live','live'),
  card('Median Drawdown',med==null?'—':fmtPct(med,1),'vs individual peak','drawdown'),
  card('Dominant Chain',dom?dom[0]:'—',dom?`${dom[1]} cases`:'—','chain'));}
/* Kartu insight di bawah heatmap — dipindah dari app.js apa adanya. */
function renderMemeInsights(coins) {
  const g = $('memeInsights');
  if (!g) return;
  g.innerHTML = '';
  const field = CHANGE_FIELDS[state.changeField];
  const fieldLabel = t(field.labelKey, field.label);
  const top = coins.slice(0, state.count);
  const totalVol = top.reduce((s, c) => s + c.vol, 0);
  const totalMcap = top.reduce((s, c) => s + (c.mcap || 0), 0);
  const leader = top[0];
  const withCh = top.filter((c) => Number.isFinite(c[field.key]));
  const gainers = withCh.filter((c) => c[field.key] > 0).length;
  const turnover = totalMcap > 0 ? totalVol / totalMcap : 0;
  const top3Share = totalVol > 0 ? top.slice(0, 3).reduce((s, c) => s + c.vol, 0) / totalVol : 0;

  const cards = [
    { icon:'volume', tag: t('home.memeVolTag'), big: fmtUsd(totalVol), sub: t('home.topCoins').replace('{count}', String(top.length)),
      body: t('home.memeVolBody')
        .replace('{pct}', (turnover * 100).toFixed(1))
        .replace('{total}', fmtUsd(totalMcap)) },
    { icon:'largest', coin:leader, tag: t('home.largestVolTag'), big: leader.sym, sub: fmtUsd(leader.vol),
      body: t('home.largestVolBody')
        .replace('{name}', leader.name)
        .replace('{pct}', ((leader.vol / totalVol) * 100).toFixed(1))
        .replace('{top3}', (top3Share * 100).toFixed(0)) },
    { icon:'up', tag: t('home.coinsUpTag'), big: `${gainers}/${withCh.length}`, sub: t('home.overField').replace('{field}', fieldLabel),
      body: t('home.coinsUpBody')
        .replaceAll('{gainers}', String(gainers))
        .replace('{total}', String(withCh.length))
        .replace('{field}', fieldLabel) },
  ];

  for (const c of cards) {
    g.append(el('article', { class: 'insight' },
      el('span', { class: 'insight-tag' }, kpiIcon(c.icon), c.tag),
      el('p', { class: 'insight-big' },
        c.coin?.image ? el('img',{class:'heat-kpi-ico',src:c.coin.image,alt:'',width:'26',height:'26',loading:'lazy',onerror:e=>{e.currentTarget.remove();}}) : null,
        c.big),
      el('p', { class: 'insight-sub' }, c.sub),
      el('p', { class: 'insight-body' }, c.body),
    ));
  }
}

function observeWidth(node, fn) {
  if (!node) return;
  let lastW = node.clientWidth;
  const run = debounce(() => {
    const w = node.clientWidth;
    if (w < 2 || Math.abs(w - lastW) < 2) return;
    lastW = w;
    fn();
  }, 120);

  new ResizeObserver(run).observe(node);
  window.addEventListener('resize', run);
}

function wireControls() {
  /* v8 §7.1: the change period is a compact dropdown box, not a pill
     row — the select carries the same three windows the seg buttons
     did, and changing it re-renders with the new field. */
  const changeSelect = $('changeSelect');
  if (changeSelect) {
    changeSelect.value = state.changeField;
    changeSelect.addEventListener('change', () => {
      state.changeField = changeSelect.value;
      renderHeatmap();
    });
  }

  document.querySelectorAll('[data-metric]').forEach((b) => {
    b.addEventListener('click', () => {
      state.metric = b.dataset.metric;
      document.querySelectorAll('[data-metric]').forEach((x) => x.classList.toggle('is-on', x === b));
      renderHeatmap();
    });
  });

  const countSelect = $('countSelect');
  if (countSelect) {
    countSelect.value = String(state.count);
    countSelect.addEventListener('change', () => {
      state.count = Number(countSelect.value) || 40;
      renderHeatmap();
    });
  }


  document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>{state.mode=b.dataset.mode;
    document.querySelectorAll('[data-mode]').forEach(x=>x.classList.toggle('is-on',x===b));
    const h=state.mode==='history'; $('eraSeg').hidden=!h; $('areaSeg').hidden=h; $('colorSeg').hidden=h; $('exclChip').hidden=h;
    closeSheet(); renderHeatmap();}));
  document.querySelectorAll('[data-lens]').forEach(b=>b.addEventListener('click',()=>{state.lens=b.dataset.lens;
    document.querySelectorAll('[data-lens]').forEach(x=>x.classList.toggle('is-on',x===b)); renderHeatmap();}));
  document.querySelectorAll('[data-era]').forEach(b=>b.addEventListener('click',()=>{state.era=b.dataset.era;
    document.querySelectorAll('[data-era]').forEach(x=>x.classList.toggle('is-on',x===b)); renderHeatmap();}));
  $('exclChip')?.addEventListener('click',e=>{state.excl=!state.excl;e.currentTarget.classList.toggle('is-on',state.excl);
    e.currentTarget.setAttribute('aria-pressed',String(state.excl)); renderHeatmap();});
  $('heatSheetBackdrop')?.addEventListener('click',closeSheet);
  $('heatRefresh')?.addEventListener('click', () => refreshHeatmap());
  document.querySelectorAll('[data-heat-mcap-scale]').forEach((b)=>b.addEventListener('click',()=>{
    hm.scale=b.dataset.heatMcapScale;
    document.querySelectorAll('[data-heat-mcap-scale]').forEach((x)=>{
      x.classList.toggle('is-active',x===b);x.setAttribute('aria-pressed',String(x===b));});
    renderHeatMcap();}));
  observeWidth($('heatMcapChart'),()=>renderHeatMcap());
  const filterSheet=$('heatFilterSheet'), filterBackdrop=$('heatFilterBackdrop'), filterBtn=$('heatFilterBtn');
  const positionFilter=()=>{ if(!filterSheet||!filterBtn||filterSheet.hidden) return;
    const r=filterBtn.getBoundingClientRect(), w=Math.min(400,innerWidth-24);
    const left=Math.max(12,Math.min(r.right-w,innerWidth-w-12)), top=r.bottom+8;
    filterSheet.style.width=w+'px'; filterSheet.style.left=left+'px'; filterSheet.style.top=top+'px';
    filterSheet.style.maxHeight=Math.max(240,innerHeight-top-12)+'px';
    const a=filterSheet.getBoundingClientRect();
    if(Math.abs(a.left-left)>1) filterSheet.style.left=(left+(left-a.left))+'px';
    if(Math.abs(a.top-top)>1) filterSheet.style.top=(top+(top-a.top))+'px'; };
  const setFilterOpen=(open)=>{ if(!filterSheet) return; filterSheet.hidden=!open; if(filterBackdrop) filterBackdrop.hidden=!open;
    filterBtn?.setAttribute('aria-expanded',String(open)); if(open){ positionFilter(); $('heatFilterDone')?.focus(); } else filterBtn?.focus(); };
  addEventListener('resize',positionFilter); addEventListener('scroll',positionFilter,{passive:true,capture:true});
  filterBtn?.addEventListener('click',()=>setFilterOpen(filterSheet?.hidden));
  $('heatFilterClose')?.addEventListener('click',()=>setFilterOpen(false));
  $('heatFilterDone')?.addEventListener('click',()=>setFilterOpen(false));
  filterBackdrop?.addEventListener('click',()=>setFilterOpen(false));
  document.addEventListener('keydown',(e)=>{ if(e.key==='Escape'&&filterSheet&&!filterSheet.hidden) setFilterOpen(false); });

  document.querySelectorAll('[data-view]').forEach((b) => {
    b.addEventListener('click', () => {
      state.memeView = b.dataset.view;
      document.querySelectorAll('[data-view]').forEach((x) => x.classList.toggle('is-on', x === b));
      renderHeatmap();
    });
  });

  observeWidth($('treemap'), () => {
    if ((state.coins.length||state.mode==='history') && state.memeView === 'map') renderHeatmap();
  });
}

function stampUpdated() {
  const node = $('heatUpdated');
  if (node) node.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

async function refreshHeatmap() {
  if (state.refreshing) return;
  state.refreshing = true;
  $('heatRefresh')?.classList.add('is-spinning');
  try {
    const coins = await fetchMemecoins({ limit: 100, force: true });
    if (coins.length) { state.coins = coins; renderHeatmap(); stampUpdated(); }
    loadHeatMcap(true);
  } catch (e) {
    console.warn('memecoin refresh failed, keeping last good data', e);
  } finally {
    state.refreshing = false;
    $('heatRefresh')?.classList.remove('is-spinning');
  }
}

async function boot() {
  status(t('home.loadingMarketData'), 'busy');
  try {
    const [coins,cases,btc]=await Promise.allSettled([fetchMemecoins({limit:100}),
      fetch('/assets/data/memecoin-study.json').then(r=>r.json()),
      fetch('/api/v1/tokenomics/bitcoin').then(r=>r.json())]);
    state.coins=coins.status==='fulfilled'?coins.value:[];
    if(cases.status==='fulfilled')state.cases=cases.value.cases||[];
    if(btc.status==='fulfilled')state.btcChange={'24h':btc.value.data?.change24hPct,'7d':btc.value.data?.profile?.priceChangePct?.['7d']};
  } catch (e) {
    console.warn('memecoin request failed', e);
    state.coins = [];
  }
  if (state.coins.length) stampUpdated();
  setInterval(() => { if (!document.hidden) refreshHeatmap(); }, 60000);
  if (state.coins.length) {
    renderHeatmap();
    status(t('home.marketDataReady'), 'ok');
  } else {
    $('treemap').innerHTML = `<p class="error">${t('home.memecoinUnavailable')}</p>`;
    status(t('home.marketDataReady'), 'ok');
  }
}

function init() {
  wireControls();
  loadHeatMcap();
  boot().catch((e) => {
    console.error(e);
    status(t('home.marketDataReady'), 'ok');
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

window.addEventListener('localechange', () => {
  if (state.coins.length) renderHeatmap();
});
