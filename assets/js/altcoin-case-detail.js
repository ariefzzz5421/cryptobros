/* Altcoin case reference sections: funding rounds, founder timeline,
   tokenomics allocation pie, price history (ATH + live). Data is embedded
   per page from sourced research; unavailable fields are hidden, never
   invented. Live price/history: CoinGecko public API. */
const el = document.getElementById('altRef');
const raw = document.getElementById('altProfile');
if (el && raw) {
  const p = JSON.parse(raw.textContent);
  const esc = s => String(s ?? '—').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = v => v == null ? '—' : '$' + (v >= 1e9 ? (v/1e9).toFixed(2)+'B' : v >= 1e6 ? (v/1e6).toFixed(v>=1e8?0:1)+'M' : Math.round(v).toLocaleString());
  const price = v => v == null ? '—' : '$' + (v >= 100 ? v.toLocaleString(undefined,{maximumFractionDigits:2}) : v >= 1 ? v.toFixed(2) : v.toPrecision(3));
  const COLORS = ['#3b82f6','#8b5cf6','#22c55e','#f59e0b','#ef4444','#06b6d4','#ec4899','#84cc16','#f97316','#64748b'];
  let html = '';

  if (p.fundingRounds?.length) {
    html += `<section class="panel doc-section"><h2>Funding rounds &amp; backers</h2><div class="alt-ref-list">` +
      p.fundingRounds.map(r => `<div class="alt-ref-row"><div><strong>${esc(r.round)}</strong><small>${esc(r.date)}</small></div><div class="alt-ref-amt">${money(r.amountUsd)}</div><div class="alt-ref-backers">${(r.backers||[]).map(b=>`<span class="pill ghost">${esc(b)}</span>`).join('') || '<span class="muted">Backers —</span>'}</div></div>`).join('') +
      `</div></section>`;
  }
  if (p.founderTimeline?.length) {
    html += `<section class="panel doc-section"><h2>Founder track</h2><div class="alt-timeline">` +
      p.founderTimeline.map(t => `<div class="alt-tl"><small>${esc(t.date)}</small><span>${esc(t.event)}</span></div>`).join('') +
      `</div></section>`;
  }
  if (p.tokenomics?.length) {
    const total = p.tokenomics.reduce((a,t)=>a+(t.pct||0),0);
    let acc = 0; const R = 70, C = 2*Math.PI*R;
    const segs = p.tokenomics.map((t,i)=>{
      const frac = total ? t.pct/total : 0, dash = frac*C, off = -acc*C; acc += frac;
      return `<circle class="alt-pie-seg" data-i="${i}" cx="90" cy="90" r="${R}" fill="none" stroke="${COLORS[i%COLORS.length]}" stroke-width="34" stroke-dasharray="${Math.max(dash-2,0)} ${C-dash+2}" stroke-dashoffset="${off}" transform="rotate(-90 90 90)"><title>${esc(t.label)}: ${t.pct}%</title></circle>`;
    }).join('');
    html += `<section class="panel doc-section"><h2>Tokenomics allocation</h2>
      <div class="alt-pie-wrap"><svg viewBox="0 0 180 180" class="alt-pie" role="img" aria-label="Token allocation pie">${segs}
      <text id="altPieCenter" x="90" y="86" text-anchor="middle" fill="var(--ink)" font-size="17" font-weight="750">${total ? total.toFixed(total%1?1:0)+'%' : '—'}</text>
      <text x="90" y="104" text-anchor="middle" fill="var(--muted)" font-size="10">allocated</text></svg>
      <ul class="alt-pie-legend">${p.tokenomics.map((t,i)=>`<li data-i="${i}" tabindex="0"><span class="alt-dot" style="background:${COLORS[i%COLORS.length]}"></span>${esc(t.label)}<strong>${t.pct}%</strong></li>`).join('')}</ul></div>
      <p class="doc-note">Sourced allocation only; tap a slice or legend row. Percentages as published${Math.abs(total-100)>0.6?` (published total ${total.toFixed(1)}%)`:''}.</p></section>`;
  }
  if (p.coingeckoId) {
    html += `<section class="panel doc-section"><h2>Price history</h2>
      <div class="alt-price-head"><div><small>Live</small><strong id="altLivePrice">…</strong></div>
      <div><small>All-time high</small><strong>${price(p.athPriceUsd)}${p.athDate?` <span class="muted">${esc(p.athDate)}</span>`:''}</strong></div>
      <div class="alt-range" role="group" aria-label="Chart range">${[30,90,365].map(d=>`<button data-days="${d}" class="${d===365?'is-active':''}">${d===365?'1Y':d+'D'}</button>`).join('')}</div></div>
      <div id="altPriceChart"><p class="panel-sub">Loading price history…</p></div>
      <p class="doc-note">CoinGecko market chart; dashed line = sourced ATH. Scrub / hover / tap.</p></section>`;
  }
  el.innerHTML = html;

  /* Pie interaction */
  const center = document.getElementById('altPieCenter');
  if (center && p.tokenomics?.length) {
    const total = p.tokenomics.reduce((a,t)=>a+(t.pct||0),0);
    const set = i => { center.textContent = i==null ? (total?total.toFixed(total%1?1:0)+'%':'—') : p.tokenomics[i].pct+'%';
      el.querySelectorAll('.alt-pie-seg').forEach(s=>s.style.opacity = i==null||+s.dataset.i===i ? 1 : .25);
      el.querySelectorAll('.alt-pie-legend li').forEach(s=>s.classList.toggle('is-active', i!=null&&+s.dataset.i===i)); };
    el.querySelectorAll('.alt-pie-seg,.alt-pie-legend li').forEach(n=>{
      n.addEventListener('pointerenter',()=>set(+n.dataset.i));
      n.addEventListener('click',()=>set(+n.dataset.i));
      n.addEventListener('focus',()=>set(+n.dataset.i));
    });
    el.querySelector('.alt-pie-wrap')?.addEventListener('pointerleave',()=>set(null));
  }

  /* Price chart */
  const chartEl = document.getElementById('altPriceChart');
  if (chartEl && p.coingeckoId) {
    const draw = async days => {
      chartEl.innerHTML = '<p class="panel-sub">Loading price history…</p>';
      try {
        const [hist, live] = await Promise.all([
          fetch(`https://api.coingecko.com/api/v3/coins/${p.coingeckoId}/market_chart?vs_currency=usd&days=${days}`).then(r=>{if(!r.ok)throw 0;return r.json()}),
          fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${p.coingeckoId}&vs_currencies=usd`).then(r=>r.json()).catch(()=>null),
        ]);
        const pts = (hist.prices||[]).filter((_,i,a)=>i%Math.ceil(a.length/240)===0||i===a.length-1);
        if (!pts.length) throw 0;
        const livePx = live?.[p.coingeckoId]?.usd;
        const lp = document.getElementById('altLivePrice'); if (lp) lp.textContent = price(livePx ?? pts[pts.length-1][1]);
        const W=900,H=280,P=44, vals=pts.map(x=>x[1]);
        const max=Math.max(...vals, p.athPriceUsd||0)*1.05, min=Math.min(...vals)*0.95;
        const X=i=>P+i*(W-2*P)/(pts.length-1), Y=v=>H-P-((v-min)/(max-min))*(H-2*P);
        const line=pts.map((x,i)=>`${i?'L':'M'}${X(i).toFixed(1)},${Y(x[1]).toFixed(1)}`).join(' ');
        chartEl.innerHTML=`<svg id="altPxSvg" viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;touch-action:pan-y;cursor:crosshair" role="img" aria-label="Price history chart">
          <path d="${line} L${X(pts.length-1)},${H-P} L${P},${H-P} Z" fill="var(--chart-1,#3b82f6)" opacity=".13"/>
          <path d="${line}" fill="none" stroke="var(--chart-1,#3b82f6)" stroke-width="2.5" stroke-linejoin="round"/>
          ${p.athPriceUsd?`<line x1="${P}" x2="${W-P}" y1="${Y(p.athPriceUsd)}" y2="${Y(p.athPriceUsd)}" stroke="#f59e0b" stroke-dasharray="6 5"/><text x="${W-P}" y="${Y(p.athPriceUsd)-8}" text-anchor="end" fill="#f59e0b" font-size="12" font-weight="700">ATH ${price(p.athPriceUsd)}</text>`:''}
          <line id="altPxGuide" y1="${P-10}" y2="${H-P}" stroke="var(--muted)" stroke-dasharray="4 4" opacity="0"/>
          <circle id="altPxDot" r="6" fill="var(--chart-1,#3b82f6)" stroke="var(--surface)" stroke-width="2" opacity="0"/>
          <text x="${P}" y="${H-12}" fill="var(--muted)" font-size="12">${new Date(pts[0][0]).toISOString().slice(0,10)}</text>
          <text x="${W-P}" y="${H-12}" text-anchor="end" fill="var(--muted)" font-size="12">now</text></svg>
          <div id="altPxTip" class="panel-sub" role="status" style="min-height:24px"></div>`;
        const svg=document.getElementById('altPxSvg'),tip=document.getElementById('altPxTip'),
              guide=document.getElementById('altPxGuide'),dot=document.getElementById('altPxDot');
        const show=i=>{guide.setAttribute('x1',X(i));guide.setAttribute('x2',X(i));guide.setAttribute('opacity','.7');
          dot.setAttribute('cx',X(i));dot.setAttribute('cy',Y(pts[i][1]));dot.setAttribute('opacity','1');
          tip.innerHTML=`<strong>${new Date(pts[i][0]).toISOString().slice(0,10)}</strong> · <strong>${price(pts[i][1])}</strong>`;};
        const pick=e=>{const r=svg.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*W;
          show(Math.max(0,Math.min(pts.length-1,Math.round((x-P)/(W-2*P)*(pts.length-1)))))};
        svg.addEventListener('pointermove',pick); svg.addEventListener('pointerdown',pick);
        show(pts.length-1);
      } catch { chartEl.innerHTML='<p class="panel-sub">Price history unavailable right now — ATH above is sourced.</p>'; }
    };
    el.querySelectorAll('.alt-range button').forEach(b=>b.onclick=()=>{
      el.querySelectorAll('.alt-range button').forEach(x=>x.classList.toggle('is-active',x===b)); draw(+b.dataset.days);});
    draw(365);
  }
}
