const $=id=>document.getElementById(id);
const fmt=v=>v==null?'—':'$'+(v>=1e12?(v/1e12).toFixed(2)+'T':v>=1e9?(v/1e9).toFixed(2)+'B':v>=1e6?(v/1e6).toFixed(1)+'M':Math.round(v).toLocaleString());
const esc=s=>String(s??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let DATA=[],sort='peak',limit=30;
const statusOf=r=>r.status||((r.currentMarketCapUsd||0)>=1e9?'Still ≥$1B':(r.currentMarketCapUsd||0)>=1e8?'Below now':'Dead / faded');
function rows(){
 const q=$('altSearch').value.trim().toLowerCase(),cat=$('altCategory').value,st=$('altStatus').value;
 let out=DATA.filter(r=>(!q||`${r.name} ${r.symbol} ${r.category} ${r.chain}`.toLowerCase().includes(q))&&(!cat||r.category===cat)&&(!st||statusOf(r)===st));
 out.sort((a,b)=>sort==='peak'?(b.peakMarketCapUsd||0)-(a.peakMarketCapUsd||0):String(a.launchDate||'9999').localeCompare(String(b.launchDate||'9999')));
 return out;
}
function chart(){
 const by={};DATA.forEach(r=>{const y=(r.crossedAt||r.peakDate||'').slice(0,4);if(y)by[y]=(by[y]||0)+1});
 const years=Object.keys(by).sort();let cum=0;const pts=years.map(y=>({y,v:cum+=by[y],n:by[y]}));
 const max=Math.max(...pts.map(p=>p.v),1),W=900,H=260,P=36;
 const X=i=>P+i*(W-2*P)/Math.max(pts.length-1,1),Y=v=>H-P-(v/max)*(H-2*P);
 const line=pts.map((p,i)=>`${i?'L':'M'}${X(i).toFixed(1)},${Y(p.v).toFixed(1)}`).join(' ');
 $('altChart').innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Cumulative altcoins crossing one billion dollars" style="width:100%;height:auto;display:block">
 <path d="${line} L${X(pts.length-1)},${H-P} L${P},${H-P} Z" fill="var(--chart-1,#3b82f6)" opacity=".14"/>
 <path d="${line}" fill="none" stroke="var(--chart-1,#3b82f6)" stroke-width="3" stroke-linejoin="round"/>
 ${pts.map((p,i)=>`<circle cx="${X(i)}" cy="${Y(p.v)}" r="4" fill="var(--chart-1,#3b82f6)"><title>${p.y}: ${p.v} cumulative (+${p.n})</title></circle><text x="${X(i)}" y="${H-10}" text-anchor="middle" fill="var(--muted)" font-size="12">${p.y}</text><text x="${X(i)}" y="${Y(p.v)-10}" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="700">${p.v}</text>`).join('')}</svg>`;
 $('altChartNote').textContent=`Cumulative verified cases by crossing year (peak year where exact crossing is —). ${DATA.length} cases · snapshot ${window.__ALT_SNAPSHOT||''}`;
}
function detail(r){
 $('altDetail').innerHTML=`<button class="alt-close" aria-label="Close">×</button>
 <div style="display:flex;gap:14px;align-items:center">${r.logo?`<img src="${esc(r.logo)}" alt="" width="52" height="52" style="border-radius:50%">`:''}<div><h3 style="margin:0">${esc(r.name)} <small>$${esc(r.symbol)}</small></h3><p class="panel-sub">${esc(r.category)} · ${esc(r.chain)}</p></div></div>
 <dl class="alt-dl">
 <dt>Launch</dt><dd>${esc(r.launchDate)}</dd><dt>Crossed $1B</dt><dd>${esc(r.crossedAt)}</dd>
 <dt>Peak mcap</dt><dd>${fmt(r.peakMarketCapUsd)}${r.peakDate?` · ${esc(r.peakDate)}`:''}</dd>
 <dt>Current mcap</dt><dd>${fmt(r.currentMarketCapUsd)}</dd><dt>Status</dt><dd>${esc(statusOf(r))}</dd>
 <dt>Basis</dt><dd>${esc(r.basis||'Sourced peak market cap')}</dd></dl>
 ${r.note?`<p>${esc(r.note)}</p>`:''}
 <p>${(r.sources||[]).map((s,i)=>`<a href="${esc(s)}" target="_blank" rel="noreferrer">Source ${i+1}</a>`).join(' · ')}</p>`;
 $('altDetailWrap').hidden=false;
 $('altDetail').querySelector('.alt-close').onclick=()=>$('altDetailWrap').hidden=true;
}
function render(){
 document.querySelectorAll('[data-alt-sort]').forEach(b=>{b.classList.toggle('is-active',b.dataset.altSort===sort);b.setAttribute('aria-pressed',b.dataset.altSort===sort)});
 const list=rows();$('altCount').textContent=`${list.length} altcoin cases`;
 $('altBoard').innerHTML=`<div class="study-board-wrap"><table class="data-table study-table"><thead><tr><th>#</th><th>Coin</th><th>Category</th><th>Chain</th><th>Crossed $1B</th><th class="r">Peak mcap</th><th class="r">Current</th><th>Status</th></tr></thead><tbody>
 ${list.slice(0,limit).map((r,i)=>`<tr class="clickable" data-i="${DATA.indexOf(r)}" tabindex="0"><td class="muted num">${i+1}</td>
 <td><span class="coin-cell"><span class="coin-mark"><span class="coin-mono">${esc((r.symbol||'?')[0])}</span>${r.logo?`<img class="coin-mark-img" src="${esc(r.logo)}" alt="" loading="lazy" onerror="this.remove()">`:''}</span><span><strong>${esc(r.name)}</strong><small>$${esc(r.symbol)}</small></span></span></td>
 <td>${esc(r.category)}</td><td>${esc(r.chain)}</td><td class="study-date">${esc(r.crossedAt)}</td>
 <td class="r num"><span class="study-peak-value">${fmt(r.peakMarketCapUsd)}</span>${r.peakDate?`<small class="study-peak-date">${esc(r.peakDate)}</small>`:''}</td>
 <td class="r num">${fmt(r.currentMarketCapUsd)}</td>
 <td><span class="study-status" data-status="${statusOf(r).startsWith('Still')?'still':statusOf(r).startsWith('Dead')?'dead':'below'}">${esc(statusOf(r))}</span></td></tr>`).join('')||'<tr><td class="study-empty" colspan="8">No match</td></tr>'}
 </tbody></table></div>${list.length>limit?`<div class="study-more"><span class="muted">Showing ${limit} of ${list.length}</span><button class="btn" id="altMore" type="button">Show more</button></div>`:''}`;
 $('altBoard').querySelectorAll('tr[data-i]').forEach(tr=>{const open=()=>detail(DATA[+tr.dataset.i]);tr.onclick=open;tr.onkeydown=e=>{if(e.key==='Enter')open()}});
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
 $('altRejected').innerHTML=(d.rejected||[]).map(r=>`<li><strong>${esc(r.name)}</strong> — ${esc(r.reason)}</li>`).join('');
 chart();render();
}
['altSearch','altCategory','altStatus'].forEach(id=>$(id).addEventListener('input',()=>{limit=30;render()}));
document.querySelectorAll('[data-alt-sort]').forEach(b=>b.onclick=()=>{sort=b.dataset.altSort;limit=30;render()});
$('altDetailWrap').addEventListener('click',e=>{if(e.target.id==='altDetailWrap')e.target.hidden=true});
addEventListener('keydown',e=>{if(e.key==='Escape')$('altDetailWrap').hidden=true});
init().catch(e=>{$('altBoard').innerHTML='<p class="study-empty">Data unavailable</p>'});
