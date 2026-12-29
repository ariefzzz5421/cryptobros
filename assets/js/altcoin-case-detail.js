/* Altcoin case reference sections: funding rounds & backers,
   tokenomics pie, price history (ATH + live). Data is embedded
   per page from sourced research; unavailable fields are hidden, never
   invented. Live price/history: CoinGecko public API.
   Backer marks: official firm icons via vc-logos.js registry. */
import { fundingSectionHtml, ensureFundingCss } from './funding-section.js';

/* Sourced supply basis + official docs for tokenomics amounts.
   Amounts under each % are derived (pct × basis) and flagged as such
   in the UI; cases without a defensible basis show % only. */
const TOKEN_SUPPLY = {
  'ethereum': { amount: 72009990, basis: 'genesis supply' },
  'ripple': { amount: 100000000000, basis: 'genesis/max supply' },
  'binancecoin': { amount: 200000000, basis: 'initial supply' },
  'solana': { amount: 500000000, basis: 'genesis supply' },
  'cardano': { amount: 45000000000, basis: 'max supply' },
  'tron': { amount: 100000000000, basis: 'genesis supply' },
  'hyperliquid': { amount: 1000000000, basis: 'max supply' },
  'chainlink': { amount: 1000000000, basis: 'total supply' },
  'zcash': { amount: 21000000, basis: 'max supply cap' },
  'polkadot': { amount: 1000000000, basis: 'genesis supply' },
  'avalanche-2': { amount: 720000000, basis: 'max supply cap' },
  'uniswap': { amount: 1000000000, basis: 'genesis supply' },
  'polygon-ecosystem-token': { amount: 10000000000, basis: 'initial supply' },
  'terra-luna': { amount: 1000000000, basis: 'genesis supply' },
  'internet-computer': { amount: 469213709, basis: 'genesis supply' },
  'eos': { amount: 2100000000, basis: 'fixed total supply' },
};
const TOKEN_DOCS = {
  'ethereum': { url: 'https://ethereum.org/what-is-ether/', domain: 'ethereum.org' },
  'ripple': { url: 'https://xrpl.org/docs/introduction/what-is-xrp', domain: 'xrpl.org' },
  'binancecoin': { url: 'https://www.bnbchain.org/en/blog/22nd-bnb-burn', domain: 'bnbchain.org' },
  'solana': { url: 'https://solana.com/upgrades/faster-sol-disinflation', domain: 'solana.com' },
  'cardano': { url: 'https://cardano.org/constitution/', domain: 'cardano.org' },
  'tron': { url: 'https://developers.tron.network/docs/tron-economic-model', domain: 'developers.tron.network' },
  'hyperliquid': { url: 'https://hyperfnd.medium.com/hype-genesis-1830a4dc2e3f', domain: 'hyperfnd.medium.com' },
  'chainlink': { url: 'https://chain.link/article/what-is-link-token', domain: 'chain.link' },
  'zcash': { url: 'https://z.cash/learn/what-are-the-economics-of-zcash/', domain: 'z.cash' },
  'polkadot': { url: 'https://developers.polkadot.com/wiki/learn/learn-DOT/', domain: 'developers.polkadot.com' },
  'avalanche-2': { url: 'https://support.avax.network/en/articles/6912428-tokenomics-faq', domain: 'support.avax.network' },
  'uniswap': { url: 'https://developers.uniswap.org/docs/ecosystem/governance/uni', domain: 'developers.uniswap.org' },
  'polygon-ecosystem-token': { url: 'https://docs.polygon.technology/pos/concepts/tokens/pol', domain: 'docs.polygon.technology' },
  'terra-luna': { url: 'https://docs.terra-classic.money/learn/protocol/', domain: 'docs.terra-classic.money' },
  'internet-computer': { url: 'https://docs.internetcomputer.org/concepts/network-economics/', domain: 'docs.internetcomputer.org' },
  'eos': { url: 'https://www.vaulta.com/resources/vaulta-token-swap-a-begins-may-14', domain: 'vaulta.com' },
};

const el = document.getElementById('altRef');
const raw = document.getElementById('altProfile');
if (el && raw) {
  const p = JSON.parse(raw.textContent);
  const esc = s => String(s ?? '—').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = v => v == null ? '—' : '$' + (v >= 1e9 ? (v/1e9).toFixed(2)+'B' : v >= 1e6 ? (v/1e6).toFixed(v>=1e8?1:1).replace(/\.0$/,'')+'M' : Math.round(v).toLocaleString());
  const price = v => v == null ? '—' : '$' + (v >= 100 ? v.toLocaleString(undefined,{maximumFractionDigits:2}) : v >= 1 ? v.toFixed(2) : v.toPrecision(3));
  const COLORS = ['#3b82f6','#8b5cf6','#22c55e','#f59e0b','#ef4444','#06b6d4','#ec4899','#84cc16','#f97316','#64748b'];
  const icon = (paths, cls='alt-fund-ic') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  const ICONS = {
    wallet: '<path d="M3 7a2 2 0 0 1 2-2h13a1 1 0 0 1 1 1v2"/><path d="M3 7v10a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1H5a2 2 0 0 1-2-2Z"/><circle cx="16.5" cy="14" r="1.3" fill="currentColor" stroke="none"/>',
    seed: '<path d="M12 21v-8"/><path d="M12 13c0-4 3-7 8-7 0 5-3 8-8 7Z"/><path d="M12 13c0-4-3-7-8-7 0 5 3 8 8 7Z"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M12 7v10M15 9.2c-.6-1-1.7-1.4-3-1.4-1.8 0-3 .9-3 2.2 0 3 6 1.6 6 4 0 1.3-1.3 2.2-3 2.2-1.4 0-2.6-.6-3.2-1.6"/>',
    rocket: '<path d="M5 15c-1.5 1.2-2 5-2 5s3.8-.5 5-2"/><path d="M14 4c3-2 7-2 7-2s0 4-2 7l-7 7-5-5 7-7Z"/><circle cx="15" cy="9" r="2"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 5.5a3.5 3.5 0 0 1 0 6.5M18.5 14.5A6 6 0 0 1 21 20"/>',
    gift: '<rect x="4" y="10" width="16" height="4"/><path d="M6 14v7h12v-7M12 10v11M12 10a3 3 0 1 1 3-3c0 2-3 3-3 3Zm0 0a3 3 0 1 0-3-3c0 2 3 3 3 3Z"/>',
    calendar: '<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
    doc: '<path d="M7 3h7l5 5v13H7Z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
    pulse: '<path d="M3 12h4l2.5-6 4 12 2.5-6H21"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 5H4a3 3 0 0 0 3 4M17 5h3a3 3 0 0 1-3 4"/>',
    peak: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  };
  const roundIcon = name => {
    const n = String(name || '').toLowerCase();
    if (/seed|pre-seed|angel/.test(n)) return ICONS.seed;
    if (/series|round [a-z]\b/.test(n)) return ICONS.layers;
    if (/ico|ido|ieo|launch|public sale/.test(n)) return ICONS.rocket;
    if (/crowdsale|community/.test(n)) return ICONS.users;
    if (/private/.test(n)) return ICONS.lock;
    if (/strategic/.test(n)) return ICONS.target;
    if (/grant/.test(n)) return ICONS.gift;
    if (/token|sale/.test(n)) return ICONS.coin;
    return ICONS.wallet;
  };
  if (!document.getElementById('altFundCss')) {
    const style = document.createElement('style');
    style.id = 'altFundCss';
    style.textContent = `
.alt-tok-title{text-align:center}
.alt-tok-wrap{display:grid;justify-items:center;gap:18px;text-align:center}
.alt-tok-pie{width:220px;height:220px}
.alt-pie-seg{cursor:pointer;transition:opacity .35s ease,stroke-width .35s ease}
.alt-pie-seg.is-active{stroke-width:38}
#altPieCenter{font-variant-numeric:tabular-nums;transform-box:fill-box;transform-origin:center;transition:opacity .22s ease,transform .22s ease}
#altPieCenter.is-swapping{opacity:.3;transform:scale(.92)}
@media(prefers-reduced-motion:reduce){.alt-pie-seg,#altPieCenter,.alt-tok-legend li{transition:none}}
.alt-tok-readout{display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;text-align:center}.alt-tok-readout img{width:34px;height:34px;border-radius:50%;object-fit:cover}.alt-tok-readout .alt-tok-r-ticker{font-weight:800;font-size:17px}.alt-tok-readout .alt-tok-r-label{color:var(--muted);font-weight:650}.alt-tok-readout .alt-tok-r-pct{font-size:30px;font-weight:800;font-variant-numeric:tabular-nums;line-height:1}.alt-tok-readout .alt-tok-r-amt{color:var(--muted);font-variant-numeric:tabular-nums;font-weight:650}
.alt-tok-legend{list-style:none;margin:0;padding:0;display:grid;gap:7px;width:100%;max-width:560px;text-align:left}
.alt-tok-legend li{display:flex;align-items:center;gap:9px;cursor:pointer;padding:7px 10px;border-radius:10px;transition:background .3s ease,transform .3s ease}
.alt-tok-legend li.is-active{background:var(--surface-2,#1c2333);transform:translateX(2px)}
.alt-tok-legend .alt-tok-vals{margin-left:auto;text-align:right}
.alt-tok-legend strong{display:block;font-variant-numeric:tabular-nums}
.alt-tok-legend small{display:block;color:var(--muted);font-variant-numeric:tabular-nums}
.alt-tok-src{display:flex;justify-content:center;margin-top:14px}

.alt-price-head{display:grid;grid-template-columns:1fr 1fr;gap:14px 18px;align-items:end;margin-bottom:10px}
.alt-price-head>div{min-width:0}
.alt-price-head small{display:flex;align-items:center;gap:6px;color:var(--muted);font-size:11px;letter-spacing:.07em;text-transform:uppercase;font-weight:700}
.alt-price-head small svg{width:14px;height:14px;flex:none}
.alt-live-dot{width:8px;height:8px;border-radius:50%;background:#22c55e;box-shadow:0 0 8px rgba(34,197,94,.8);flex:none}
.alt-price-val{display:flex;align-items:center;gap:9px;margin-top:3px}
.alt-price-val img{width:30px;height:30px;border-radius:50%;object-fit:cover;flex:none}
.alt-price-head strong{font-size:clamp(18px,5vw,22px);font-variant-numeric:tabular-nums;white-space:nowrap}
.alt-price-head strong .alt-ath-date{font-size:inherit;color:var(--muted);font-weight:400}
.alt-range-box{display:flex;align-items:center;gap:8px;justify-self:end;border:1px solid var(--border);border-radius:12px;padding:4px 6px 4px 12px;background:rgba(10,14,24,.35)}
.alt-range-box svg{width:16px;height:16px;color:var(--muted);flex:none}
.alt-range-box select{appearance:none;border:0;background:transparent;color:var(--ink);font:inherit;font-weight:750;padding:7px 22px 7px 2px;cursor:pointer;background-image:linear-gradient(45deg,transparent 50%,currentColor 50%),linear-gradient(135deg,currentColor 50%,transparent 50%);background-position:calc(100% - 14px) 55%,calc(100% - 9px) 55%;background-size:5px 5px;background-repeat:no-repeat}
.alt-range-box select option{color:#111}
.alt-price-src{display:flex;justify-content:flex-start;margin-top:8px}
@media(max-width:560px){.alt-price-head{gap:12px}.alt-range-box{justify-self:start}}
.alt-price-title-row{display:flex;align-items:center;justify-content:space-between;gap:12px}.alt-price-title-row h2{margin:0}.alt-ath-date{font-size:1em;font-weight:400}.alt-price-summary{border:1px solid var(--border);border-radius:16px;overflow:hidden;margin:14px 0}
.alt-price-summary>div{padding:13px 18px;background:var(--surface,#11141B)}
.alt-price-summary>div+div{border-top:1px solid var(--border)}
.alt-price-summary .alt-price-live-row{background:rgba(100,116,139,.15)}
.alt-price-summary small{display:flex;align-items:center;gap:6px;color:var(--muted);font-size:11px;letter-spacing:.08em;text-transform:uppercase;font-weight:700}
.alt-price-summary small svg{width:14px;height:14px}
.alt-tf-bar{display:flex;gap:6px;margin:0 0 12px}
.alt-tf-bar button{flex:1;padding:9px 0;border:1px solid var(--border);border-radius:10px;background:transparent;color:var(--muted);font:inherit;font-weight:750;cursor:pointer;font-variant-numeric:tabular-nums}
.alt-tf-bar button.is-active{background:linear-gradient(120deg,#2563eb,#7c3aed);color:#fff;border-color:transparent}
.alt-price-readout{display:flex;justify-content:space-between;gap:12px;min-height:24px;margin-top:6px;color:var(--muted);font-variant-numeric:tabular-nums}
.alt-price-readout strong{color:var(--ink)}
.alt-price-footer{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:8px;color:var(--muted);font-size:12.5px}`;
    document.head.appendChild(style);
  }

  let html = '';

  if (p.fundingRounds?.length) {
    ensureFundingCss();
    html += `<section class="panel doc-section">${fundingSectionHtml({ entity: p.raisedBy || null, rounds: p.fundingRounds })}</section>`;
  }
  if (p.tokenomics?.length) {
    const total = p.tokenomics.reduce((a,t)=>a+(t.pct||0),0);
    let acc = 0; const R = 70, C = 2*Math.PI*R;
    const segs = p.tokenomics.map((t,i)=>{
      const frac = total ? t.pct/total : 0, dash = frac*C, off = -acc*C; acc += frac;
      return `<circle class="alt-pie-seg" data-i="${i}" cx="90" cy="90" r="${R}" fill="none" stroke="${COLORS[i%COLORS.length]}" stroke-width="34" stroke-dasharray="${Math.max(dash-2,0)} ${C-dash+2}" stroke-dashoffset="${off}" transform="rotate(-90 90 90)"><title>${esc(t.label)}: ${t.pct}%</title></circle>`;
    }).join('');
    const supply = p.tokenSupply || TOKEN_SUPPLY[p.coingeckoId];
    const fmtTokens = v => v == null ? null : Math.round(v).toLocaleString('en-US');
    const amountLine = t => {
      if (Number.isFinite(t.amount)) return `<small>${fmtTokens(t.amount)} Tokens</small>`;
      if (supply?.amount && Number.isFinite(t.pct)) return `<small>${fmtTokens(supply.amount * t.pct / 100)} Tokens</small>`;
      return '';
    };
    const docs = p.tokenomicsDocs || TOKEN_DOCS[p.coingeckoId];
    html += `<section class="panel doc-section"><h2 class="alt-tok-title">Tokenomics</h2>
      <div class="alt-tok-wrap"><svg viewBox="0 0 180 180" class="alt-pie alt-tok-pie" role="img" aria-label="Token allocation pie">${segs}
      <text id="altPieCenter" x="90" y="90" text-anchor="middle" dominant-baseline="central" fill="var(--ink)" font-size="21" font-weight="800">${total ? total.toFixed(total%1?1:0)+'%' : '—'}</text>
      </svg>
      <div class="alt-tok-readout" id="altTokReadout" aria-live="polite"></div>
      <ul class="alt-pie-legend alt-tok-legend">${p.tokenomics.map((t,i)=>`<li data-i="${i}" tabindex="0"><span class="alt-dot" style="background:${COLORS[i%COLORS.length]}"></span><span>${esc(t.label)}</span><span class="alt-tok-vals"><strong>${t.pct}%</strong>${amountLine(t)}</span></li>`).join('')}</ul></div>
      ${docs ? `<div class="alt-tok-src"><a class="alt-source" href="${esc(docs.url)}" target="_blank" rel="noreferrer"><img src="https://www.google.com/s2/favicons?domain=${esc(docs.domain)}&sz=64" alt="" width="18" height="18" loading="lazy" onerror="this.remove()"><span>Official docs · ${esc(docs.domain)}</span></a></div>` : ''}
      </section>`;
  }
  const fmtMcap = v => v == null ? '—' : '$' + (v >= 1e12 ? (v/1e12).toFixed(2)+'T' : v >= 1e9 ? (v/1e9).toFixed(2)+'B' : v >= 1e6 ? (v/1e6).toFixed(1)+'M' : Math.round(v).toLocaleString());
  const tokenLogo = document.querySelector('.doc-logo')?.src || p.logo || '';
  const fmtParenDate = d => { const m = String(d||'').match(/^(\d{4})-(\d{2})-(\d{2})$/); if (m) return `${m[3]}-${m[2]}-${m[1]}`; const m2 = String(d||'').match(/^(\d{4})-(\d{2})$/); return m2 ? `${m2[2]}-${m2[1]}` : d; };
  const athVal = () => `${price(p.athPriceUsd)}${p.athDate ? ` <span class="alt-ath-date">(${esc(fmtParenDate(p.athDate))})</span>` : ''}`;
  const cgSource = `<div class="alt-price-src"><a class="alt-source" href="https://www.coingecko.com" target="_blank" rel="noreferrer"><img src="https://www.google.com/s2/favicons?domain=coingecko.com&sz=64" alt="" width="18" height="18" loading="lazy" onerror="this.remove()"><span id="altPriceSrc">Source · CoinGecko</span></a></div>`;
  const priceSummary = `<div class="alt-price-summary">
      <div class="alt-price-live-row"><small><span class="alt-live-dot"></span>${icon(ICONS.pulse)}Live</small><div class="alt-price-val">${tokenLogo ? `<img src="${esc(tokenLogo)}" alt="" loading="lazy" onerror="this.remove()">` : ''}<strong id="altLivePrice">${p.coingeckoId ? '…' : '—'}</strong><span id="altLiveChange" class="panel-sub"></span></div></div>
      <div><small>${icon(ICONS.peak)}Peak market cap</small><div class="alt-price-val"><strong>${fmtMcap(p.peakMarketCapUsd)}${p.peakDate ? ` <span class="alt-ath-date">(${esc(fmtParenDate(p.peakDate))})</span>` : ''}</strong></div></div>
      ${p.coingeckoId ? `<div><small>${icon(ICONS.trophy)}PRICE ALL-TIME HIGH</small><div class="alt-price-val"><strong id="altAthPrice">${athVal()}</strong></div></div>` : ''}
    </div>`;
  const priceHtml = p.coingeckoId
    ? `<section class="panel doc-section"><div class="alt-price-title-row"><h2>Price history</h2><label class="alt-range-box">${icon(ICONS.clock)}<select id="altTfSelect" aria-label="Chart timeframe"><option value="7">1W</option><option value="30">30D</option><option value="90">90D</option><option value="365">1Y</option><option value="1825">5Y</option><option value="max" selected>MAX</option></select></label></div>${priceSummary}
      <div id="altPriceChart"><p class="panel-sub">Loading price history…</p></div>
      <div class="alt-price-footer">${cgSource}</div></section>`
    : `<section class="panel doc-section"><h2>Price history</h2>${priceSummary}
      <p class="panel-sub">Live price unavailable — not listed on CoinGecko. Peak above is sourced.</p></section>`;

  /* Key market facts: relevant icons + Price ATH / Price now above Peak mcap */
  (() => {
    const head = [...document.querySelectorAll('h2')].find(h => h.textContent.trim() === 'Key market facts');
    const grid = head?.parentElement?.querySelector('.detail-stats.case-facts');
    if (!grid || grid.dataset.altFacts) return;
    grid.dataset.altFacts = '1';
    const factIcon = label => /peak market/i.test(label) ? ICONS.peak
      : /peak date|launch date/i.test(label) ? ICONS.calendar
      : /current market/i.test(label) ? ICONS.chart
      : /from peak/i.test(label) ? ICONS.pulse
      : /crossed/i.test(label) ? ICONS.target
      : /status/i.test(label) ? ICONS.pulse
      : /category/i.test(label) ? ICONS.layers : ICONS.coin;
    grid.querySelectorAll('.stat-l').forEach(l => {
      if (!l.querySelector('svg,img')) l.insertAdjacentHTML('afterbegin', icon(factIcon(l.textContent), 'alt-fact-ic'));
    });
    grid.insertAdjacentHTML('afterbegin',
      `<div class="stat"><span class="stat-l">${icon(ICONS.trophy,'alt-fact-ic')}PRICE ALL-TIME HIGH</span><span class="stat-v num" id="altFactAth">${p.athPriceUsd != null ? price(p.athPriceUsd) : (p.coingeckoId ? '…' : '—')}</span>${p.athDate ? `<small>${esc(p.athDate)}</small>` : ''}</div>` +
      `<div class="stat"><span class="stat-l">${icon(ICONS.pulse,'alt-fact-ic')}Price now</span><span class="stat-v num" id="altFactNow">${p.coingeckoId ? '…' : '—'}</span></div>`);
    const st = document.createElement('style');
    st.textContent = '.case-facts .stat-l{display:inline-flex;align-items:center;gap:6px}.alt-fact-ic{width:14px;height:14px;flex:none}';
    document.head.appendChild(st);
  })();
  el.innerHTML = html;
  const priceEl = document.getElementById('altPrice');
  if (priceEl) priceEl.innerHTML = priceHtml; else el.insertAdjacentHTML('beforeend', priceHtml);

  /* Pie interaction */
  const center = document.getElementById('altPieCenter');
  if (center && p.tokenomics?.length) {
    const total = p.tokenomics.reduce((a,t)=>a+(t.pct||0),0);
    let swapToken = 0;
    const readout = document.getElementById('altTokReadout');
    const logoSrc = document.querySelector('.doc-logo')?.src || '';
    const setReadout = i => { if (!readout) return; const t = p.tokenomics[i ?? 0]; if (!t) { readout.innerHTML=''; return; }
      const supply = p.tokenSupply || TOKEN_SUPPLY[p.coingeckoId];
      const amtVal = Number.isFinite(t.amount) ? t.amount : (supply?.amount && Number.isFinite(t.pct) ? supply.amount * t.pct / 100 : null);
      const amt = amtVal == null ? '' : `${Math.round(amtVal).toLocaleString('en-US')} Tokens`;
      readout.innerHTML = `${logoSrc ? `<img src="${esc(logoSrc)}" alt="" loading="lazy" onerror="this.remove()">` : ''}<span class="alt-tok-r-ticker">$${esc(p.symbol||'')}</span><span class="alt-tok-r-label">${esc(t.label)}</span><span class="alt-tok-r-pct">${t.pct}%</span>${amt ? `<span class="alt-tok-r-amt">${esc(amt)}</span>` : ''}`; };
    setReadout(0);
    const set = i => { setReadout(i ?? 0); const next = i==null ? (total?total.toFixed(total%1?1:0)+'%':'—') : p.tokenomics[i].pct+'%';
      if (center.textContent !== next) { const tk = ++swapToken;
        center.classList.add('is-swapping');
        setTimeout(()=>{ if (tk !== swapToken) return; center.textContent = next;
          requestAnimationFrame(()=>center.classList.remove('is-swapping')); }, 110); }
      el.querySelectorAll('.alt-pie-seg').forEach(s=>{ const on = i==null||+s.dataset.i===i;
        s.style.opacity = on ? 1 : .22; s.classList.toggle('is-active', i!=null&&+s.dataset.i===i); });
      el.querySelectorAll('.alt-pie-legend li').forEach(s=>s.classList.toggle('is-active', i!=null&&+s.dataset.i===i)); };
    el.querySelectorAll('.alt-pie-seg,.alt-pie-legend li').forEach(n=>{
      n.addEventListener('pointerenter',()=>set(+n.dataset.i));
      n.addEventListener('click',()=>set(+n.dataset.i));
      n.addEventListener('focus',()=>set(+n.dataset.i));
    });
    el.querySelector('.alt-tok-wrap')?.addEventListener('pointerleave',()=>set(null));
  }

  /* Price chart */
  const chartEl = document.getElementById('altPriceChart');
  if (chartEl && p.coingeckoId) {
    const draw = async days => {
      chartEl.innerHTML = '<p class="panel-sub">Loading price history…</p>';
      try {
        /* MAX/5Y: CoinGecko public API caps history at 365d, so use Kraken
           15-day candles (monthly-scale, back to listing) for the long view;
           fall back to CoinGecko 365d honestly when the pair is not on Kraken. */
        const krakenHist = async () => {
          const pairMap = {BTC:'XBTUSD',DOGE:'XDGUSD'};
          const pair = pairMap[p.symbol] || ((p.symbol||'') + 'USD');
          const r = await fetch(`https://api.kraken.com/0/public/OHLC?pair=${pair}&interval=21600`);
          if (!r.ok) throw 0;
          const j = await r.json();
          const rows = j.result && Object.values(j.result).find(Array.isArray);
          if (!rows || rows.length < 24) throw 0;
          let prices = rows.map(c=>[c[0]*1000, parseFloat(c[4])]).filter(x=>x[1]>0);
          if (days !== 'max') { const cut = Date.now() - days*864e5; prices = prices.filter(x=>x[0]>=cut); }
          if (prices.length < 12) throw 0;
          return {prices, src:'Kraken'};
        };
        const cgHist = async d => {
          const r = await fetch(`https://api.coingecko.com/api/v3/coins/${p.coingeckoId}/market_chart?vs_currency=usd&days=${d}`);
          if (!r.ok) throw 0;
          const j = await r.json();
          return {prices:j.prices||[], src:'CoinGecko'};
        };
        const [hist, live] = await Promise.all([
          (days==='max'||days>365) ? krakenHist().catch(()=>cgHist(365)) : cgHist(days),
          fetch(`https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${p.coingeckoId}`).then(r=>r.json()).catch(()=>null),
        ]);
        const srcEl = document.getElementById('altPriceSrc');
        if (srcEl) srcEl.textContent = 'Source · ' + hist.src;
        const pts = (hist.prices||[]).filter((_,i,a)=>i%Math.ceil(a.length/360)===0||i===a.length-1);
        if (!pts.length) throw 0;
        const mkt = Array.isArray(live) ? live[0] : null;
        const livePx = mkt?.current_price;
        if (p.athPriceUsd == null && mkt?.ath != null) { p.athPriceUsd = mkt.ath; p.athDate = (mkt.ath_date||'').slice(0,10) || null;
          const ah = document.getElementById('altAthPrice');
          if (ah) ah.innerHTML = athVal(); }
        const lp = document.getElementById('altLivePrice'); if (lp) lp.textContent = price(livePx ?? pts[pts.length-1][1]);
        const fn = document.getElementById('altFactNow'); if (fn) fn.textContent = price(livePx ?? pts[pts.length-1][1]);
        const fa = document.getElementById('altFactAth'); if (fa && p.athPriceUsd != null) fa.textContent = price(p.athPriceUsd);
        const ch = document.getElementById('altLiveChange');
        if (ch && Number.isFinite(mkt?.price_change_percentage_24h)) { const v=mkt.price_change_percentage_24h; ch.textContent=`${v>=0?'+':''}${v.toFixed(2)}% 24h`; ch.style.color=v>=0?'#22c55e':'#ef4444'; }
        const W=960,H=540,P=84,B=H-36, vals=pts.map(x=>x[1]), t0=pts[0][0], t1=pts[pts.length-1][0];
        const rawMax=Math.max(...vals), rawMin=Math.min(...vals), pad=(rawMax-rawMin)*0.08||rawMax*0.05||1, max=rawMax+pad, min=Math.max(0,rawMin-pad);
        const XT=t=>P+(t-t0)/Math.max(1,t1-t0)*(W-2*P), X=i=>XT(pts[i][0]), Y=v=>B-((v-min)/(max-min))*(B-64);
        const line=pts.map((x,i)=>`${i?'L':'M'}${X(i).toFixed(1)},${Y(x[1]).toFixed(1)}`).join(' ');
        chartEl.innerHTML=`<svg id="altPxSvg" viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;touch-action:pan-y;cursor:crosshair" role="img" aria-label="Price history chart">
          <path d="${line} L${X(pts.length-1)},${B} L${P},${B} Z" fill="var(--chart-1,#3b82f6)" opacity=".13"/>
          <path d="${line}" fill="none" stroke="var(--chart-1,#3b82f6)" stroke-width="2.5" stroke-linejoin="round"/>
          ${(()=>{const at=p.athDate?Date.parse(p.athDate):NaN;return p.athPriceUsd&&!(at>=t0&&at<=t1)?`<text x="${W-P}" y="30" text-anchor="end" fill="#f59e0b" font-size="15" font-weight="800">ATH ${price(p.athPriceUsd)}${p.athDate?' · '+p.athDate.slice(0,4):''} ↑</text>`:''})()}
          ${[0,.25,.5,.75,1].map(f=>{const v=min+(max-min)*f;return `<line x1="${P}" x2="${W-P}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--border)" stroke-dasharray="3 5" opacity=".7"/><text x="${P-6}" y="${Y(v)+4}" text-anchor="end" fill="var(--muted)" font-size="17" font-weight="700">${price(v)}</text>`}).join('')}
          <line x1="${P}" x2="${P}" y1="40" y2="${B}" stroke="var(--muted)" stroke-width="1.5" opacity=".55"/><line x1="${P}" x2="${W-P}" y1="${B}" y2="${B}" stroke="var(--muted)" stroke-width="1.5" opacity=".55"/>
          ${(()=>{const at=p.athDate?Date.parse(p.athDate):NaN;
            if(p.athPriceUsd&&at>=t0&&at<=t1){let ni=0;pts.forEach((x,i)=>{if(Math.abs(x[0]-at)<Math.abs(pts[ni][0]-at))ni=i});
              const ax=XT(at),ay=Y(Math.min(max,Math.max(min,pts[ni][1])));
              return `<line x1="${ax}" x2="${ax}" y1="40" y2="${B}" stroke="#f59e0b" stroke-dasharray="5 5" opacity=".85"/><circle cx="${ax}" cy="${ay}" r="7" fill="#f59e0b" stroke="var(--surface,#11141B)" stroke-width="2"/><text x="${Math.min(Math.max(ax,P+110),W-P-110)}" y="30" text-anchor="middle" fill="#f59e0b" font-size="17" font-weight="800">ATH ${price(p.athPriceUsd)} · ${p.athDate.slice(0,4)}</text>`}
            const pi=vals.indexOf(rawMax);return `<line x1="${X(pi)}" x2="${X(pi)}" y1="40" y2="${Y(rawMax)}" stroke="#f59e0b" stroke-dasharray="5 5"/><circle cx="${X(pi)}" cy="${Y(rawMax)}" r="7" fill="#f59e0b" stroke="var(--surface,#11141B)" stroke-width="2"/><text x="${Math.min(Math.max(X(pi),P+90),W-P-90)}" y="30" text-anchor="middle" fill="#f59e0b" font-size="17" font-weight="800">Peak ${price(rawMax)} · ${new Date(pts[pi][0]).getUTCFullYear()}</text>`})()}
          ${(()=>{const lv=livePx??pts[pts.length-1][1],lx=X(pts.length-1),ly=Y(Math.min(max,Math.max(min,lv))),label=price(lv),bw=Math.max(96,label.length*11+28),bx=lx-bw-20,by=Math.min(Math.max(ly-21,8),B-42);return `<g id="altLiveMarker"><polygon points="${bx+bw},${by+12} ${lx-9},${ly} ${bx+bw},${by+30}" fill="#22c55e"/><rect x="${bx}" y="${by}" width="${bw}" height="42" rx="10" fill="#22c55e"/><text x="${bx+bw/2}" y="${by+28}" text-anchor="middle" fill="#fff" font-size="18" font-weight="800" font-variant-numeric="tabular-nums">${label}</text><circle cx="${lx}" cy="${ly}" r="13" fill="#22c55e" opacity=".25"/><circle cx="${lx}" cy="${ly}" r="7" fill="#22c55e" stroke="var(--surface,#11141B)" stroke-width="2.5"/></g>`})()}
          <line id="altPxGuide" y1="40" y2="${B}" stroke="var(--muted)" stroke-dasharray="4 4" opacity="0"/>
          <circle id="altPxDot" r="6" fill="var(--chart-1,#3b82f6)" stroke="var(--surface)" stroke-width="2" opacity="0"/>
</svg>`;
        const svg=document.getElementById('altPxSvg'),
              guide=document.getElementById('altPxGuide'),dot=document.getElementById('altPxDot');
        const show=i=>{guide.setAttribute('x1',X(i));guide.setAttribute('x2',X(i));guide.setAttribute('opacity','.7');
          dot.setAttribute('cx',X(i));dot.setAttribute('cy',Y(pts[i][1]));dot.setAttribute('opacity','1');};
        const pick=e=>{const r=svg.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*W;
          const t=t0+(x-P)/(W-2*P)*(t1-t0);let ni=0;pts.forEach((q,i)=>{if(Math.abs(q[0]-t)<Math.abs(pts[ni][0]-t))ni=i});show(ni)};
        svg.addEventListener('pointermove',pick); svg.addEventListener('pointerdown',pick);
        show(pts.length-1);
      } catch { chartEl.innerHTML='<p class="panel-sub">Price history unavailable right now — peak above is sourced.</p>'; }
    };
    document.getElementById('altTfSelect')?.addEventListener('change',e=>draw(e.target.value==='max'?'max':+e.target.value));
    draw('max');
  }
}

