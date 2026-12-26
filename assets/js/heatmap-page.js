/* ============================================================
   heatmap-page.js — halaman /heatmap/
   Visualisasi heatmap memecoin (ubin treemap + legenda + tabel +
   kartu insight) dipindah dari section #meme beranda ke rute
   sendiri, dirender dari modul treemap.js yang sama. Beranda kini
   hanya menyimpan baris statistik + komposisi pasar dan sebuah
   tautan pintu ke sini.
   ============================================================ */

import { fetchMemecoins } from './datasource.js';
import { renderTreemap, renderDivLegend, renderCoinTable, CHANGE_FIELDS } from './treemap.js';
import { tokenDetailHref } from './token-registry.js';
import { fmtUsd, fmtPct, el, debounce } from './utils.js';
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
function visibleCoins(){let c=[...state.coins]; if(state.excl)c=c.filter(x=>!['DOGE','SHIB'].includes(x.sym)); return c;}
function eraOf(c){const y=+(String(c.peakDate||'').slice(0,4)); return y<=2021?'2021':y<=2023?'2022-23':String(y);}
function caseRows(){return state.cases.filter(c=>c.peakMarketCapUsd>0&&(state.era==='all'||eraOf(c)===state.era)).map(c=>{
 const live=state.coins.slice(0,40).find(x=>(c.coingeckoId&&x.id===c.coingeckoId)||(norm(x.sym)===norm(c.symbol)&&norm(x.name)===norm(c.name)));
 const cur=live?.mcap||c.currentMarketCapUsd||null;
 const dd=cur&&c.peakMarketCapUsd?(cur/c.peakMarketCapUsd-1)*100:null;
 return {...c,sym:c.symbol,vol:c.peakMarketCapUsd,mcap:cur||0,price:null,ch24h:dd,athPct:dd,_case:c,_live:!!live,_dd:dd};});}
function survivalBg(c){const dd=c._dd; if(dd==null||c._case.currentStatus==='dead'&&dd<=-95)return '#7f1d1d';
 if(dd<=-95)return '#991b1b'; if(dd<=-70)return '#92400e'; if(dd<=-40)return '#475569'; return '#2563eb';}
function closeSheet(){$('heatSheet').hidden=true;$('heatSheetBackdrop').hidden=true;}
function openSheet(html){const sh=$('heatSheet');sh.innerHTML=`<button class="heat-sheet-x" type="button" aria-label="Close">×</button>${html}`;sh.hidden=false;$('heatSheetBackdrop').hidden=false;sh.querySelector('.heat-sheet-x').onclick=closeSheet;}
const esc=(x)=>String(x??'').replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
function peekLive(coin){const c=matchCase(coin);const turn=coin.mcap?coin.vol/coin.mcap*100:null;
 const then=c?`<h4>Then vs Now</h4><dl class="tip-grid"><dt>Peak era</dt><dd>${esc(String(c.peakDate||'—').slice(0,4))}</dd><dt>Peak MCap</dt><dd class="num">${fmtUsd(c.peakMarketCapUsd)}</dd><dt>Current vs Peak</dt><dd class="num">${c.peakMarketCapUsd&&coin.mcap?fmtPct((coin.mcap/c.peakMarketCapUsd-1)*100,1):'—'}</dd></dl><a class="command-link" href="/cases/${esc(c.id)}/">Open Case Study →</a>`:'';
 openSheet(`<h3>${esc(coin.name)} <span>${esc(coin.sym)}</span></h3><dl class="tip-grid"><dt>MCap</dt><dd class="num">${fmtUsd(coin.mcap)}</dd><dt>24h Vol</dt><dd class="num">${fmtUsd(coin.vol)}</dd><dt>Vol/MCap</dt><dd class="num">${turn==null?'—':turn.toFixed(2)+'%'}</dd><dt>Price %</dt><dd class="num">${fmtPct(coin[CHANGE_FIELDS[state.changeField].key],1)}</dd><dt>% from ATH</dt><dd class="num">${fmtPct(coin.athPct,1)}</dd></dl>${then}<p><a class="command-link" href="${tokenDetailHref(coin)}">Token page →</a></p>`);}
function peekCase(row){const c=row._case;openSheet(`<h3>${esc(c.name)} <span>${esc(c.symbol)}</span></h3><dl class="tip-grid"><dt>Peak Date</dt><dd>${esc(c.peakDate||'—')}</dd><dt>Peak MCap</dt><dd class="num">${fmtUsd(c.peakMarketCapUsd)}</dd><dt>Chain</dt><dd>${esc(c.chain||'—')}</dd><dt>Survival</dt><dd>${row._live?'Still in live Top-40':row._dd==null?'Unmatched / Inactive':fmtPct(row._dd,1)+' vs peak'}</dd></dl><p class="heat-sheet-note">${esc(c.studyNote||c.currentStatus||'')}</p><a class="command-link" href="/cases/${esc(c.id)}/">Open Case Study →</a>`);}
function renderHeatmap() {
  const coins = visibleCoins();
  if (!state.coins.length && state.mode==='live') return;
  const history = state.mode==='history';
  renderDivLegend($('memeLegend'), state.changeField, history?'survival':state.lens);
  if(history) renderHistoryKpis(); else renderHeatKpis(coins);
  const sub = $('heatSub');
  if (sub) sub.textContent = history ? 'Archive view: Area = individual peak mcap · Color = survival vs current'
    : `Top-${state.count} basket${state.excl?' excl. DOGE/SHIB':''} · Area = ${state.metric==='turnover'?'Vol/MCap turnover':state.metric==='mcap'?'market cap':'24h volume'} · Color = ${state.lens==='ath'?'% from ATH':state.lens==='btc'?'vs BTC':'price change'}.`;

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
  const card = (label, value, sub, coin) => {
    const node = el(coin ? 'button' : 'div', { class: 'heat-kpi', type: coin ? 'button' : null },
      el('span', { class: 'heat-kpi-label' }, label),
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
    card('Basket Volume', fmtUsd(totalVol), `Top ${top.length} basket · Vol/MCap ${turn.toFixed(2)}% · ${label}`),
    card('Largest Volume', leader?leader.sym:'—', leader?fmtUsd(leader.vol):'—', leader),
    card('Coins Up', `${gainers.length}/${withCh.length}`, `${upPct.toFixed(0)}% up · ${t(field.labelKey, field.label)}`),
    card('Top Turnover / Outlier', outlier?outlier.sym:'—', outlier?`Vol/MCap ${(outlier.vol/outlier.mcap*100).toFixed(2)}% · ${fmtPct(outlier[field.key],1)}`:'—', outlier),
  );
  const bar = el('div', { class: 'heat-breadth-bar', 'aria-hidden': 'true' },
    el('span', { style: { width: `${upPct}%` } }));
  g.append(bar);
}


function renderHistoryKpis(){const g=$('memeKpis');const rows=caseRows();const dds=rows.map(r=>r._dd).filter(Number.isFinite).sort((a,b)=>a-b);
 const med=dds.length?dds[Math.floor(dds.length/2)]:null;
 const chains={};rows.forEach(r=>{if(r.chain)chains[r.chain]=(chains[r.chain]||0)+1;});
 const dom=Object.entries(chains).sort((a,b)=>b[1]-a[1])[0];
 g.innerHTML='';const card=(l,v,sub)=>el('div',{class:'heat-kpi'},el('span',{class:'heat-kpi-label'},l),el('strong',{class:'heat-kpi-value num'},v),el('span',{class:'heat-kpi-sub num'},sub));
 g.append(card('Cases Shown',String(rows.length),state.era==='all'?'All Eras':state.era),
  card('Still in Live Top-40',String(rows.filter(r=>r._live).length),'matched live'),
  card('Median Drawdown',med==null?'—':fmtPct(med,1),'vs individual peak'),
  card('Dominant Chain',dom?dom[0]:'—',dom?`${dom[1]} cases`:'—'));}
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
    { tag: t('home.memeVolTag'), big: fmtUsd(totalVol), sub: t('home.topCoins').replace('{count}', String(top.length)),
      body: t('home.memeVolBody')
        .replace('{pct}', (turnover * 100).toFixed(1))
        .replace('{total}', fmtUsd(totalMcap)) },
    { tag: t('home.largestVolTag'), big: leader.sym, sub: fmtUsd(leader.vol),
      body: t('home.largestVolBody')
        .replace('{name}', leader.name)
        .replace('{pct}', ((leader.vol / totalVol) * 100).toFixed(1))
        .replace('{top3}', (top3Share * 100).toFixed(0)) },
    { tag: t('home.coinsUpTag'), big: `${gainers}/${withCh.length}`, sub: t('home.overField').replace('{field}', fieldLabel),
      body: t('home.coinsUpBody')
        .replaceAll('{gainers}', String(gainers))
        .replace('{total}', String(withCh.length))
        .replace('{field}', fieldLabel) },
  ];

  for (const c of cards) {
    g.append(el('article', { class: 'insight' },
      el('span', { class: 'insight-tag' }, c.tag),
      el('p', { class: 'insight-big' }, c.big),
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
