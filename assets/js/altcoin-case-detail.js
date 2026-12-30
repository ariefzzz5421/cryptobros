/* Altcoin case reference sections: funding rounds & backers,
   tokenomics pie, price history (ATH + live). Data is embedded
   per page from sourced research; unavailable fields are hidden, never
   invented. Live price/history: CoinGecko public API.
   Backer marks: official firm icons via vc-logos.js registry. */
import { fundingSectionHtml, ensureFundingCss } from './funding-section.js';
import { drawPriceChart, ensurePriceChartCss } from './price-chart.js';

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
  const money = v => v == null ? '—' : '$' + (v >= 1e9 ? (v/1e9).toFixed(2)+'B' : v >= 1e6 ? (v/1e6).toFixed(v>=1e8?1:1).replace(/\.0$/,'')+'M' : Math.round(v).toLocaleString('en-US'));
  const price = v => v == null ? '—' : '$' + (v >= 1 ? v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}) : v.toPrecision(3));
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
.alt-tok-section{padding-top:26px;padding-bottom:26px}.alt-tok-section .alt-tok-title{display:block;text-align:center;margin:0 auto 10px!important;width:100%!important;max-width:none!important}
.alt-tok-wrap{display:grid;justify-items:center;gap:22px;text-align:center;max-width:640px;margin:0 auto;width:100%}
.alt-tok-pie{width:220px;height:220px;display:block;margin:4px auto 0;outline:none}.alt-tok-pie:focus,.alt-tok-pie:focus-visible,.alt-pie-seg:focus,.alt-pie-seg:focus-visible,.alt-tok-legend li:focus,.alt-tok-legend li:focus-visible{outline:none}
.alt-pie-seg{cursor:pointer;transition:opacity .35s ease}
#altPieCenter{font-variant-numeric:tabular-nums;transform-box:fill-box;transform-origin:center;transition:opacity .22s ease,transform .22s ease}
#altPieCenter.is-swapping{opacity:.3;transform:scale(.92)}
@media(prefers-reduced-motion:reduce){.alt-pie-seg,#altPieCenter,.alt-tok-legend li{transition:none}}
.alt-tok-readout{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;text-align:center}.alt-tok-r-top{display:flex;align-items:center;gap:8px}.alt-tok-readout img{width:34px;height:34px;border-radius:50%;object-fit:cover}.alt-tok-readout .alt-tok-r-ticker{font-weight:800;font-size:17px}.alt-tok-readout .alt-tok-r-label{font-weight:750;font-size:17px;margin-top:5px}.alt-tok-readout .alt-tok-r-pct{font-size:36px;font-weight:800;font-variant-numeric:tabular-nums;line-height:1}.alt-tok-readout .alt-tok-r-amt{color:var(--muted);font-variant-numeric:tabular-nums;font-weight:650}
.alt-tok-legend{list-style:none;margin:2px auto 0;padding:0;display:grid;gap:8px;width:100%;max-width:560px;text-align:left}
.alt-tok-legend li{display:flex;align-items:center;gap:9px;cursor:pointer;padding:7px 10px;border-radius:10px;transition:background .3s ease,transform .3s ease}
.alt-tok-legend li.is-active{background:var(--surface-2,#1c2333);transform:translateX(2px)}
.alt-tok-legend .alt-tok-vals{margin-left:auto;text-align:right}
.alt-tok-legend strong{display:block;font-variant-numeric:tabular-nums}
.alt-tok-legend small{display:block;color:var(--muted);font-variant-numeric:tabular-nums}
.alt-tok-src{display:flex;justify-content:center;margin-top:18px}

.alt-price-head{display:grid;grid-template-columns:1fr 1fr;gap:14px 18px;align-items:end;margin-bottom:10px}
.alt-price-head>div{min-width:0}
.alt-price-head small{display:flex;align-items:center;gap:6px;color:var(--muted);font-size:11px;letter-spacing:.07em;text-transform:uppercase;font-weight:700}
.alt-price-head small svg{width:14px;height:14px;flex:none}
.alt-live-dot{width:8px;height:8px;border-radius:50%;background:#22c55e;box-shadow:0 0 8px rgba(34,197,94,.8);flex:none}
.alt-price-val{display:flex;align-items:center;gap:9px;margin-top:3px}
.alt-price-val img{width:30px;height:30px;border-radius:50%;object-fit:cover;flex:none}
.alt-price-head strong{font-size:clamp(18px,5vw,22px);font-variant-numeric:tabular-nums;white-space:nowrap}
.alt-price-head strong .alt-ath-date{font-size:inherit;color:var(--muted);font-weight:400}
.alt-range-box{display:flex;align-items:center;gap:5px;justify-self:end;border:1px solid var(--border);border-radius:9px;padding:1px 4px 1px 8px;background:rgba(10,14,24,.35)}
.alt-range-box svg{width:13px;height:13px;color:var(--muted);flex:none}
.alt-range-box select{appearance:none;border:0;background:transparent;color:var(--ink);font:inherit;font-weight:750;font-size:13px;padding:4px 18px 4px 1px;cursor:pointer;background-image:linear-gradient(45deg,transparent 50%,currentColor 50%),linear-gradient(135deg,currentColor 50%,transparent 50%);background-position:calc(100% - 11px) 55%,calc(100% - 7px) 55%;background-size:4px 4px;background-repeat:no-repeat}
.alt-range-box select option{color:#111}
.alt-price-src{display:flex;justify-content:flex-start;margin-top:8px}
@media(max-width:560px){.alt-price-head{gap:12px}.alt-range-box{justify-self:start}}
.alt-price-title-row{display:flex;align-items:center;justify-content:space-between;gap:12px}.alt-price-title-row h2{margin:0}.alt-ath-date{font-size:1em;font-weight:400}.alt-price-summary{border:1px solid var(--border);border-radius:16px;overflow:hidden;margin:0 0 12px}
.alt-price-summary>div{padding:13px 18px;background:var(--surface,#11141B)}
.alt-price-summary>div+div{border-top:1px solid var(--border)}
.alt-price-summary .alt-price-live-row{background:rgba(100,116,139,.15)}
.alt-price-summary small{display:flex;align-items:center;gap:6px;color:var(--muted);font-size:11px;letter-spacing:.08em;text-transform:uppercase;font-weight:700}
.alt-price-summary small svg{width:14px;height:14px}
.alt-peak-row .alt-price-val,.alt-fly-row .alt-price-val{justify-content:space-between}
.alt-peak-fly.is-ath{color:#f59e0b}.alt-peak-fly.is-ath:hover,.alt-peak-fly.is-ath:focus-visible{background:rgba(245,158,11,.16)}
.alt-peak-fly.is-launch{color:#22c55e}.alt-peak-fly.is-launch:hover,.alt-peak-fly.is-launch:focus-visible{background:rgba(34,197,94,.16)}
.alt-peak-fly.is-now{color:#38bdf8}.alt-peak-fly.is-now:hover,.alt-peak-fly.is-now:focus-visible{background:rgba(56,189,248,.16)}
.alt-price-live-row .alt-price-val{justify-content:flex-start}.alt-price-live-row .alt-peak-fly{margin-left:auto}
.alt-peak-fly{margin-left:auto;flex:none;width:38px;height:38px;display:grid;place-items:center;border-radius:50%;border:1px solid var(--border);background:transparent;color:#8b5cf6;cursor:pointer;transition:transform .25s ease,background .25s ease,color .25s ease}
.alt-peak-fly svg{width:19px;height:19px}
.alt-peak-fly:hover,.alt-peak-fly:focus-visible{background:rgba(139,92,246,.16);transform:translateY(-1px) scale(1.06);outline:none}
.alt-peak-fly:active{transform:scale(.96)}
@media(prefers-reduced-motion:reduce){.alt-peak-fly{transition:none}}
/* Flyover bar below the price readout: divided titled columns */
.alt-fly-bar{display:flex;border:1px solid var(--border);border-radius:14px;overflow:hidden;margin:8px 0 12px;background:var(--surface,#11141B)}
.alt-fly-col{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;gap:7px;padding:11px 6px 12px;text-align:center}
.alt-fly-col+.alt-fly-col{border-left:1px solid var(--border)}
.alt-fly-col small{display:flex;align-items:center;gap:5px;color:var(--muted);font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;font-weight:700;white-space:nowrap}
.alt-fly-col small svg{width:13px;height:13px;flex:none}
.alt-fly-col .alt-peak-fly{margin-left:0}
@media(max-width:420px){.alt-fly-col small{font-size:9.5px;letter-spacing:.04em;gap:4px}.alt-fly-col{padding:10px 3px 11px}}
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
      const dashAttr = `stroke-dasharray="${Math.max(dash-2,0)} ${C-dash+2}" stroke-dashoffset="${off}" transform="rotate(-90 90 90)"`;
      return `<circle class="alt-pie-seg" data-i="${i}" cx="90" cy="90" r="${R}" fill="none" stroke="${COLORS[i%COLORS.length]}" stroke-width="34" ${dashAttr}><title>${esc(t.label)}: ${t.pct}%</title></circle>`;
    }).join('');
    const supply = p.tokenSupply || TOKEN_SUPPLY[p.coingeckoId];
    const fmtTokens = v => v == null ? null : (v>=1e9?(v/1e9).toFixed(2).replace(/\.?0+$/,'')+'B':v>=1e6?(v/1e6).toFixed(1).replace(/\.0$/,'')+'M':v>=1e3?(v/1e3).toFixed(1).replace(/\.0$/,'')+'K':Math.round(v).toLocaleString('en-US'));
    const amountLine = t => {
      if (Number.isFinite(t.amount)) return `<small>${fmtTokens(t.amount)} Tokens</small>`;
      if (supply?.amount && Number.isFinite(t.pct)) return `<small>${fmtTokens(supply.amount * t.pct / 100)} Tokens</small>`;
      return '';
    };
    const docs = p.tokenomicsDocs || TOKEN_DOCS[p.coingeckoId];
    html += `<section class="panel doc-section alt-tok-section"><h2 class="alt-tok-title">Tokenomics</h2>
      <div class="alt-tok-wrap"><svg viewBox="0 0 180 180" class="alt-pie alt-tok-pie" role="img" aria-label="Token allocation pie">${segs}
      <text id="altPieCenter" x="90" y="90" text-anchor="middle" dominant-baseline="central" fill="var(--ink)" font-size="21" font-weight="800">${total ? total.toFixed(total%1?1:0)+'%' : '—'}</text>
      </svg>
      <div class="alt-tok-readout" id="altTokReadout" aria-live="polite"></div>
      <ul class="alt-pie-legend alt-tok-legend">${p.tokenomics.map((t,i)=>`<li data-i="${i}" tabindex="0"><span class="alt-dot" style="background:${COLORS[i%COLORS.length]}"></span><span>${esc(t.label)}</span><span class="alt-tok-vals"><strong>${t.pct}%</strong>${amountLine(t)}</span></li>`).join('')}</ul></div>
      ${docs ? `<div class="alt-tok-src"><a class="alt-source" href="${esc(docs.url)}" target="_blank" rel="noreferrer"><img src="https://www.google.com/s2/favicons?domain=${esc(docs.domain)}&sz=64" alt="" width="18" height="18" loading="lazy" onerror="this.remove()"><span>Official docs · ${esc(docs.domain)}</span></a></div>` : ''}
      </section>`;
  }
  const fmtMcap = v => v == null ? '—' : '$' + (v >= 1e12 ? (v/1e12).toFixed(2)+'T' : v >= 1e9 ? (v/1e9).toFixed(2)+'B' : v >= 1e6 ? (v/1e6).toFixed(1)+'M' : Math.round(v).toLocaleString('en-US'));
  const tokenLogo = document.querySelector('.doc-logo')?.src || p.logo || '';
  const fmtParenDate = d => { const m = String(d||'').match(/^(\d{4})-(\d{2})-(\d{2})$/); if (m) return `${m[3]}-${m[2]}-${m[1]}`; const m2 = String(d||'').match(/^(\d{4})-(\d{2})$/); return m2 ? `${m2[2]}-${m2[1]}` : d; };
  const launchDate = (() => { const st = [...document.querySelectorAll('.stat')].find(x => /launch date/i.test(x.querySelector('.stat-l')?.textContent || '')); const v = st?.querySelector('.stat-v')?.textContent.trim(); return v && v !== '—' ? v : null; })();
  /* Current market cap stat (snapshot) anchors the chart tooltip's
     MCap figure alongside the sourced peak; unparseable = omitted. */
  const currentMcapUsd = (() => {
    const st = [...document.querySelectorAll('.stat')].find(x => /current market cap/i.test(x.querySelector('.stat-l')?.textContent || ''));
    const m = (st?.querySelector('.stat-v')?.textContent || '').replace(/,/g, '').match(/\$\s*([\d.]+)\s*([TBMK])?/i);
    if (!m) return null;
    const mult = { T: 1e12, B: 1e9, M: 1e6, K: 1e3 }[(m[2] || '').toUpperCase()] || 1;
    const v = parseFloat(m[1]) * mult;
    return Number.isFinite(v) && v > 0 ? v : null;
  })();
  const athVal = () => `${price(p.athPriceUsd)}${p.athDate ? ` <span class="alt-ath-date">(${esc(fmtParenDate(p.athDate))})</span>` : ''}`;
  const cgSource = `<div class="alt-price-src"><a class="alt-source" href="https://www.coingecko.com" target="_blank" rel="noreferrer"><img src="https://www.google.com/s2/favicons?domain=coingecko.com&sz=64" alt="" width="18" height="18" loading="lazy" onerror="this.remove()"><span id="altPriceSrc">Source · CoinGecko</span></a></div>`;
  const priceSummary = `<div class="alt-price-summary">
      <div class="alt-price-live-row"><div class="alt-price-val">${tokenLogo ? `<img src="${esc(tokenLogo)}" alt="" loading="lazy" onerror="this.remove()">` : ''}<strong id="altLivePrice">${p.coingeckoId ? '…' : '—'}</strong><span id="altLiveChange" class="panel-sub"></span>${p.coingeckoId ? `<button type="button" class="alt-peak-fly is-now" id="altNowFly" aria-label="Fly to current price on chart" title="Fly to current price on chart">${icon(ICONS.target)}</button>` : ''}</div></div>
      <div class="alt-peak-row"><small>${icon(ICONS.peak)}Peak market cap</small><div class="alt-price-val"><strong>${fmtMcap(p.peakMarketCapUsd)}${p.peakDate ? ` <span class="alt-ath-date">(${esc(fmtParenDate(p.peakDate))})</span>` : ''}</strong>${p.coingeckoId && p.peakDate && p.peakMarketCapUsd ? `<button type="button" class="alt-peak-fly" id="altPeakFly" aria-label="Fly to Peak market cap on chart" title="Fly to Peak on chart">${icon(ICONS.target)}</button>` : ''}</div></div>
      ${p.coingeckoId ? `<div class="alt-fly-row"><small>${icon(ICONS.trophy)}PRICE ALL-TIME HIGH</small><div class="alt-price-val"><strong id="altAthPrice">${athVal()}</strong><button type="button" class="alt-peak-fly is-ath" id="altAthFly" aria-label="Fly to price all-time high on chart" title="Fly to ATH on chart">${icon(ICONS.target)}</button></div></div>` : ''}
      ${launchDate ? `<div class="alt-fly-row"><small>${icon(ICONS.rocket)}Launch</small><div class="alt-price-val"><strong>${esc(fmtParenDate(launchDate))}</strong>${p.coingeckoId ? `<button type="button" class="alt-peak-fly is-launch" id="altLaunchFly" aria-label="Fly to launch on chart" title="Fly to Launch on chart">${icon(ICONS.target)}</button>` : ''}</div></div>` : ''}
    </div>`;
  /* Extra flyover bar below the readout (originals above stay):
     one divided, titled column per available flyover. */
  const flyCols = [
    { key: '_focusNow', title: 'Now', cls: 'is-now', ic: ICONS.pulse, show: !!p.coingeckoId, label: 'Fly to current price on chart' },
    { key: '_focusPeak', title: 'Peak', cls: '', ic: ICONS.peak, show: !!(p.coingeckoId && p.peakDate && p.peakMarketCapUsd), label: 'Fly to Peak market cap on chart' },
    { key: '_focusAth', title: 'ATH', cls: 'is-ath', ic: ICONS.trophy, show: !!p.coingeckoId, label: 'Fly to price all-time high on chart' },
    { key: '_focusLaunch', title: 'Launch', cls: 'is-launch', ic: ICONS.rocket, show: !!(p.coingeckoId && launchDate), label: 'Fly to launch on chart' },
  ].filter(c => c.show);
  const flyBar = flyCols.length ? `<div class="alt-fly-bar" role="group" aria-label="Fly to chart point">${flyCols.map(c => `<div class="alt-fly-col"><small>${icon(c.ic)}${c.title}</small><button type="button" class="alt-peak-fly ${c.cls}" data-fly="${c.key}" aria-label="${c.label}" title="${c.label}">${icon(ICONS.target)}</button></div>`).join('')}</div>` : '';
  ensurePriceChartCss();
  const priceHtml = p.coingeckoId
    ? `<section class="panel doc-section">${priceSummary}<div class="chart-head"><h2>Price history</h2><label class="range-select"><span class="sr-only">Price timeframe</span><select id="altTfSelect" aria-label="Price timeframe"><option value="7">1W</option><option value="30">30D</option><option value="90">90D</option><option value="365">1Y</option><option value="1825">5Y</option><option value="max" selected>MAX</option></select></label></div>
      <p class="readout" id="altPriceReadout">—</p>
      ${flyBar}
      <div id="altPriceChart"><p class="panel-sub">Loading snapshot…</p></div>
      <p class="panel-sub" id="altPriceSource"></p></section>`
    : `<section class="panel doc-section">${priceSummary}<h2>Price history</h2>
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
      const amt = amtVal == null ? '' : `${amtVal>=1e9?(amtVal/1e9).toFixed(2).replace(/\.?0+$/,'')+'B':amtVal>=1e6?(amtVal/1e6).toFixed(1).replace(/\.0$/,'')+'M':amtVal>=1e3?(amtVal/1e3).toFixed(1).replace(/\.0$/,'')+'K':Math.round(amtVal).toLocaleString('en-US')} Tokens`;
      readout.innerHTML = `<span class="alt-tok-r-top">${logoSrc ? `<img src="${esc(logoSrc)}" alt="" loading="lazy" onerror="this.remove()">` : ''}<span class="alt-tok-r-ticker">$${esc(p.symbol||'')}</span></span><span class="alt-tok-r-label">${esc(t.label)}</span><span class="alt-tok-r-pct">${t.pct}%</span>${amt ? `<span class="alt-tok-r-amt">${esc(amt)}</span>` : ''}`; };
    setReadout(0);
    const set = i => { setReadout(i ?? 0); const next = i==null ? (total?total.toFixed(total%1?1:0)+'%':'—') : p.tokenomics[i].pct+'%';
      if (center.textContent !== next) { const tk = ++swapToken;
        center.classList.add('is-swapping');
        setTimeout(()=>{ if (tk !== swapToken) return; center.textContent = next;
          requestAnimationFrame(()=>center.classList.remove('is-swapping')); }, 110); }
      el.querySelectorAll('.alt-pie-seg').forEach(s=>{ const on = i==null||+s.dataset.i===i;
        s.style.opacity = on ? 1 : .22; });
      el.querySelectorAll('.alt-pie-legend li').forEach(s=>s.classList.toggle('is-active', i!=null&&+s.dataset.i===i)); };
    let held = null;
    el.querySelectorAll('.alt-pie-seg,.alt-pie-legend li').forEach(n=>{
      n.addEventListener('pointerenter',()=>set(+n.dataset.i));
      n.addEventListener('click',()=>{ held = +n.dataset.i; set(held); });
      n.addEventListener('focus',()=>set(+n.dataset.i));
      n.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); held=+n.dataset.i; set(held); } });
    });
    const wrap = el.querySelector('.alt-tok-wrap');
    wrap?.addEventListener('pointerleave',()=>set(held));
    wrap?.addEventListener('dblclick',e=>{ e.preventDefault(); held=null; set(null); });
  }

  /* Price chart — snapshot-first: visitor loads read only the static
     same-origin snapshot (assets/data/price-snapshots/<slug>.json, refreshed
     daily by scripts/refresh-price-snapshots.mjs). Zero runtime
     CoinGecko/Kraken calls, so a 429/hang can never stick the card. */
  const chartEl = document.getElementById('altPriceChart');
  if (chartEl && p.coingeckoId) {
    const slug = location.pathname.split('/').filter(Boolean).pop();
    let snap = null;
    const TF_LABEL = { 7:'1W', 30:'30D', 90:'90D', 365:'1Y', 1825:'5Y', max:'MAX' };
    const draw = async days => {
      try {
        if (!snap) {
          const r = await fetch(`/assets/data/price-snapshots/${slug}.json`, { signal: AbortSignal.timeout(10000) });
          if (!r.ok) throw 0;
          snap = await r.json();
        }
        const daily = snap.seriesDaily?.length ? snap.seriesDaily : snap.series;
        let data = (days === 'max' || days > 365) ? snap.series : daily;
        if (days !== 'max') { const cut = new Date(Date.now() - days*864e5).toISOString().slice(0,10); data = data.filter(x => x.time >= cut); }
        if (!data || data.length < 2) throw 0;
        if (p.athPriceUsd == null && snap.athPriceUsd != null) { p.athPriceUsd = snap.athPriceUsd; p.athDate = snap.athDate || null;
          const ah = document.getElementById('altAthPrice'); if (ah) ah.innerHTML = athVal(); }
        const livePx = snap.currentPriceUsd ?? data[data.length-1].value;
        const lp = document.getElementById('altLivePrice'); if (lp) lp.textContent = price(livePx);
        const fn = document.getElementById('altFactNow'); if (fn) fn.textContent = price(livePx);
        const fa = document.getElementById('altFactAth'); if (fa && p.athPriceUsd != null) fa.textContent = price(p.athPriceUsd);
        const ch = document.getElementById('altLiveChange');
        if (ch && Number.isFinite(snap.change24hPct)) { const v = snap.change24hPct; ch.textContent = `${v>=0?'+':''}${v.toFixed(2)}% 24h`; ch.style.color = v>=0 ? '#22c55e' : '#ef4444'; }
        const srcName = /kraken/i.test(snap.source||'') ? 'Kraken' : 'CoinGecko';
        drawPriceChart({
          box: chartEl,
          readout: document.getElementById('altPriceReadout'),
          sourceEl: document.getElementById('altPriceSource'),
          points: data.map(x => [Date.parse(x.time + 'T00:00:00Z'), x.value]),
          label: TF_LABEL[days] || days + 'D',
          symbol: p.symbol || '', image: tokenLogo,
          sourceName: srcName,
          sourceUrl: srcName === 'Kraken' ? 'https://www.kraken.com' : 'https://www.coingecko.com',
          ath: p.athDate && p.athPriceUsd ? { value: p.athPriceUsd, timeMs: Date.parse(p.athDate + 'T00:00:00Z') } : null,
          peak: p.peakDate && p.peakMarketCapUsd ? { label: 'Peak ' + fmtMcap(p.peakMarketCapUsd), timeMs: Date.parse((p.peakDate.length === 7 ? p.peakDate + '-01' : p.peakDate) + 'T00:00:00Z') } : null,
          launch: launchDate ? { timeMs: Date.parse((launchDate.length === 7 ? launchDate + '-01' : launchDate.length === 4 ? launchDate + '-01-01' : launchDate) + 'T00:00:00Z') } : null,
          mcap: {
            currentUsd: currentMcapUsd,
            currentPriceUsd: snap.currentPriceUsd ?? null,
            peakUsd: p.peakMarketCapUsd ?? null,
            peakTimeMs: p.peakDate ? Date.parse((p.peakDate.length === 7 ? p.peakDate + '-01' : p.peakDate) + 'T00:00:00Z') : null,
          },
        });
      } catch { chartEl.innerHTML = '<p class="panel-sub">Price history unavailable right now — peak above is sourced.</p>';
        const lp = document.getElementById('altLivePrice'); if (lp && lp.textContent === '…') lp.textContent = '—';
        const fn = document.getElementById('altFactNow'); if (fn && fn.textContent === '…') fn.textContent = '—'; }
    };
    document.getElementById('altTfSelect')?.addEventListener('change', e => draw(e.target.value === 'max' ? 'max' : +e.target.value));
    draw('max');
    const flyTo = fn => async () => {
      const sel = document.getElementById('altTfSelect');
      if (sel && sel.value !== 'max') { sel.value = 'max'; await draw('max'); }
      chartEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => chartEl[fn]?.(), 520);
    };
    document.querySelectorAll('[data-fly]').forEach(b => b.addEventListener('click', flyTo(b.dataset.fly)));
    document.getElementById('altPeakFly')?.addEventListener('click', flyTo('_focusPeak'));
    document.getElementById('altAthFly')?.addEventListener('click', flyTo('_focusAth'));
    document.getElementById('altLaunchFly')?.addEventListener('click', flyTo('_focusLaunch'));
    document.getElementById('altNowFly')?.addEventListener('click', flyTo('_focusNow'));
  }
}

