/* Altcoin case reference sections: funding rounds & backers,
   tokenomics pie, price history (ATH + live). Data is embedded
   per page from sourced research; unavailable fields are hidden, never
   invented. Live price/history: CoinGecko public API.
   Backer marks: official firm icons via vc-logos.js registry. */
import { vcLogoUrl } from './vc-logos.js';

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
  /* Official-domain overrides for backers missing from vc-logos.js
     (verified 2026-12-29). Defunct firms with no live official mark
     (e.g. Alameda Research) keep the monogram tile. */
  const VC_EXTRA = {
    'Foundation Capital': 'foundationcapital.com',
    'Distributed Global': 'distributedglobal.com',
    'Slow Ventures': 'slow.co',
    'Andreessen Horowitz (a16z)': 'a16z.com',
    'Polychain Capital': 'polychain.capital',
    'Binance Labs': 'labs.binance.com',
    'Coinbase Ventures': 'coinbase.com',
    'FF Angel LLC': 'foundersfund.com',
    'Google Ventures': 'gv.com',
    'IDG Capital Partners': 'idgcapital.com',
    'Seagate Technology': 'seagate.com',
    'AME Cloud Ventures': 'amecloudventures.com',
    'Standard Chartered': 'sc.com',
    'Accenture': 'accenture.com',
    'SBI Holdings': 'sbigroup.co.jp',
    'CME Group': 'cmegroup.com',
    'Tetragon': 'tetragoninv.com',
    'Route 66 Ventures': 'route66ventures.com',
    'Fenbushi': 'fenbushi.vc',
    'Shapeshift': 'shapeshift.com',
    'Initialized Capital': 'initialized.com',
    'Bitmain': 'bitmain.com',
    'USV': 'usv.com',
    'Binance Launchpad': 'binance.com',
    'Sequoia Capital India': 'sequoiacap.com',
    'SoftBank Vision Fund 2': 'softbank.com',
    'OKEx': 'okx.com',
    'Huobi Capital': 'htx.com',
    'Andreessen Horowitz (a16z crypto)': 'a16z.com',
  };
  const backerPill = name => {
    const clean = String(name).trim();
    const domain = VC_EXTRA[clean];
    const url = domain ? `https://www.google.com/s2/favicons?domain=${domain}&sz=128`
      : vcLogoUrl(clean) || vcLogoUrl(clean.replace(/\s*\([^)]*\)\s*$/, ''));
    const initials = clean.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
    const mark = url
      ? `<img class="alt-fund-logo" src="${url}" alt="" width="20" height="20" loading="lazy" data-i="${esc(initials)}" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'alt-fund-mono',textContent:this.dataset.i}))">`
      : `<span class="alt-fund-mono">${esc(initials)}</span>`;
    return `<span class="alt-fund-backer">${mark}<span>${esc(clean)}</span></span>`;
  };

  if (!document.getElementById('altFundCss')) {
    const style = document.createElement('style');
    style.id = 'altFundCss';
    style.textContent = `
.alt-fund-head{display:flex;align-items:center;gap:10px}
.alt-fund-head .alt-fund-hic{display:grid;place-items:center;width:38px;height:38px;border-radius:11px;border:1px solid var(--border);color:#22c55e;background:linear-gradient(135deg,rgba(34,197,94,.18),rgba(59,130,246,.14))}
.alt-fund-head .alt-fund-hic svg{width:20px;height:20px}
.alt-fund-total{margin:14px 0 12px;border:1px solid var(--border);border-radius:16px;padding:16px 18px;background:linear-gradient(120deg,rgba(34,197,94,.22),rgba(14,165,164,.14) 45%,rgba(59,130,246,.20))}
.alt-fund-total small{display:block;color:var(--muted);font-size:11px;letter-spacing:.08em;text-transform:uppercase;font-weight:700}
.alt-fund-total strong{display:block;font-size:34px;line-height:1.1;font-weight:850;font-variant-numeric:tabular-nums;margin:2px 0}
.alt-fund-total .alt-fund-sub{color:var(--muted);font-size:13px}
.alt-fund-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:12px}
.alt-fund-grid div{border:1px solid var(--border);border-radius:12px;padding:10px 12px;background:rgba(10,14,24,.35)}
.alt-fund-grid b{display:block;font-size:17px;font-variant-numeric:tabular-nums}
.alt-fund-list{display:grid;gap:10px}
.alt-fund-row{position:relative;border:1px solid var(--border);border-radius:16px;padding:14px 16px 14px 18px;overflow:hidden}
.alt-fund-row::before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--fund-accent,#3b82f6)}
.alt-fund-row:nth-child(6n+1){--fund-accent:#22c55e;background:linear-gradient(115deg,rgba(34,197,94,.16),transparent 55%)}
.alt-fund-row:nth-child(6n+2){--fund-accent:#3b82f6;background:linear-gradient(115deg,rgba(59,130,246,.16),transparent 55%)}
.alt-fund-row:nth-child(6n+3){--fund-accent:#8b5cf6;background:linear-gradient(115deg,rgba(139,92,246,.16),transparent 55%)}
.alt-fund-row:nth-child(6n+4){--fund-accent:#f59e0b;background:linear-gradient(115deg,rgba(245,158,11,.15),transparent 55%)}
.alt-fund-row:nth-child(6n+5){--fund-accent:#ec4899;background:linear-gradient(115deg,rgba(236,72,153,.14),transparent 55%)}
.alt-fund-row:nth-child(6n+6){--fund-accent:#06b6d4;background:linear-gradient(115deg,rgba(6,182,212,.15),transparent 55%)}
.alt-fund-top{display:flex;align-items:flex-start;gap:12px}
.alt-fund-ric{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:12px;border:1px solid var(--border);color:var(--fund-accent);background:rgba(10,14,24,.4)}
.alt-fund-ric svg{width:20px;height:20px}
.alt-fund-name{font-weight:800;font-size:16px}
.alt-fund-date{display:flex;align-items:center;gap:5px;color:var(--muted);font-size:13px;margin-top:2px}
.alt-fund-date svg{width:13px;height:13px}
.alt-fund-amt{margin-left:auto;text-align:right;font-weight:850;font-size:20px;font-variant-numeric:tabular-nums;white-space:nowrap}
.alt-fund-share{display:block;color:var(--muted);font-size:12px;font-weight:650}
.alt-fund-bar{height:5px;border-radius:99px;background:rgba(148,163,184,.18);margin:12px 0 10px;overflow:hidden}
.alt-fund-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,var(--fund-accent),#22c55e)}
.alt-fund-backers{display:flex;flex-wrap:wrap;gap:7px}
.alt-fund-backer{display:inline-flex;align-items:center;gap:7px;padding:5px 12px 5px 6px;border:1px solid var(--border);border-radius:999px;font-size:13px;font-weight:650;background:rgba(10,14,24,.35)}
.alt-fund-logo{width:20px;height:20px;border-radius:50%;object-fit:cover;background:#fff;flex:none}
.alt-fund-mono{display:grid;place-items:center;width:20px;height:20px;border-radius:50%;flex:none;background:linear-gradient(135deg,#334155,#1e293b);color:#e2e8f0;font-size:9px;font-weight:800}
.alt-fund2-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.alt-fund2-raised{display:inline-flex;align-items:center;gap:8px;border:1px solid var(--border);border-radius:999px;padding:5px 14px 5px 6px;font-size:13px;color:var(--muted);background:rgba(10,14,24,.35)}
.alt-fund2-raised img{width:22px;height:22px;border-radius:50%;object-fit:cover}
.alt-fund2-raised b{color:var(--ink);font-weight:800}
.alt-fund2-stats{display:grid;grid-template-columns:1.4fr 1fr 1.4fr;gap:10px;margin:16px 0 14px}
.alt-fund2-stats>div{border:1px solid var(--border);border-radius:14px;padding:12px 14px;background:linear-gradient(120deg,rgba(34,197,94,.14),rgba(59,130,246,.10))}
.alt-fund2-stats small{display:block;color:var(--muted);font-size:11px;letter-spacing:.08em;text-transform:uppercase;font-weight:700}
.alt-fund2-stats b{display:block;font-size:24px;line-height:1.15;font-weight:850;font-variant-numeric:tabular-nums;margin-top:2px}
.alt-fund2-stats span{color:var(--muted);font-size:12.5px}
.alt-fund2-note{color:var(--muted);font-size:12.5px;margin:-6px 0 12px}
.alt-fund2-table{width:100%;border-collapse:separate;border-spacing:0;border:1px solid var(--border);border-radius:14px;overflow:hidden}
.alt-fund2-table th{text-align:left;color:var(--muted);font-size:11px;letter-spacing:.08em;text-transform:uppercase;padding:10px 14px;background:rgba(148,163,184,.08);border-bottom:1px solid var(--border)}
.alt-fund2-table td{padding:12px 14px;border-bottom:1px solid var(--border);vertical-align:top}
.alt-fund2-table tr:last-child td{border-bottom:0}
.alt-fund2-round{display:flex;gap:10px;align-items:flex-start;min-width:150px}
.alt-fund2-amt{font-weight:850;font-size:17px;font-variant-numeric:tabular-nums;white-space:nowrap}
.alt-fund2-amt span{display:block;color:var(--muted);font-size:12px;font-weight:650}
@media(max-width:640px){.alt-fund2-stats{grid-template-columns:1fr 1fr}.alt-fund2-stats>div:first-child{grid-column:1/-1}
.alt-fund2-table thead{display:none}.alt-fund2-table,.alt-fund2-table tbody,.alt-fund2-table tr,.alt-fund2-table td{display:block;width:100%}
.alt-fund2-table tr{padding:12px 14px;border-bottom:1px solid var(--border)}.alt-fund2-table tr:last-child{border-bottom:0}
.alt-fund2-table td{border:0;padding:0}.alt-fund2-table td:nth-child(2){margin:8px 0}.alt-fund2-round{min-width:0}}
.alt-tok-title{text-align:center}
.alt-tok-wrap{display:grid;justify-items:center;gap:18px;text-align:center}
.alt-tok-pie{width:220px;height:220px}
.alt-pie-seg{cursor:pointer;transition:opacity .35s ease,stroke-width .35s ease}
.alt-pie-seg.is-active{stroke-width:38}
#altPieCenter{font-variant-numeric:tabular-nums;transform-box:fill-box;transform-origin:center;transition:opacity .22s ease,transform .22s ease}
#altPieCenter.is-swapping{opacity:.3;transform:scale(.92)}
@media(prefers-reduced-motion:reduce){.alt-pie-seg,#altPieCenter,.alt-tok-legend li{transition:none}}
.alt-tok-legend{list-style:none;margin:0;padding:0;display:grid;gap:7px;width:100%;max-width:560px;text-align:left}
.alt-tok-legend li{display:flex;align-items:center;gap:9px;cursor:pointer;padding:7px 10px;border-radius:10px;transition:background .3s ease,transform .3s ease}
.alt-tok-legend li.is-active{background:var(--surface-2,#1c2333);transform:translateX(2px)}
.alt-tok-legend .alt-tok-vals{margin-left:auto;text-align:right}
.alt-tok-legend strong{display:block;font-variant-numeric:tabular-nums}
.alt-tok-legend small{display:block;color:var(--muted);font-variant-numeric:tabular-nums}
.alt-tok-src{display:flex;justify-content:center;margin-top:14px}
@media(max-width:560px){.alt-fund-grid{grid-template-columns:1fr 1fr}.alt-fund-total strong{font-size:29px}.alt-fund-amt{font-size:17px}}
.alt-price-head{display:grid;grid-template-columns:1fr 1fr;gap:14px 18px;align-items:end;margin-bottom:10px}
.alt-price-head>div{min-width:0}
.alt-price-head small{display:flex;align-items:center;gap:6px;color:var(--muted);font-size:11px;letter-spacing:.07em;text-transform:uppercase;font-weight:700}
.alt-price-head small svg{width:14px;height:14px;flex:none}
.alt-live-dot{width:8px;height:8px;border-radius:50%;background:#22c55e;box-shadow:0 0 8px rgba(34,197,94,.8);flex:none}
.alt-price-val{display:flex;align-items:center;gap:9px;margin-top:3px}
.alt-price-val img{width:30px;height:30px;border-radius:50%;object-fit:cover;flex:none}
.alt-price-head strong{font-size:clamp(18px,5vw,22px);font-variant-numeric:tabular-nums;white-space:nowrap}
.alt-price-head strong .alt-ath-date{font-size:inherit;color:var(--muted);font-weight:650}
.alt-range-box{display:flex;align-items:center;gap:8px;justify-self:end;border:1px solid var(--border);border-radius:12px;padding:4px 6px 4px 12px;background:rgba(10,14,24,.35)}
.alt-range-box svg{width:16px;height:16px;color:var(--muted);flex:none}
.alt-range-box select{appearance:none;border:0;background:transparent;color:var(--ink);font:inherit;font-weight:750;padding:7px 22px 7px 2px;cursor:pointer;background-image:linear-gradient(45deg,transparent 50%,currentColor 50%),linear-gradient(135deg,currentColor 50%,transparent 50%);background-position:calc(100% - 14px) 55%,calc(100% - 9px) 55%;background-size:5px 5px;background-repeat:no-repeat}
.alt-range-box select option{color:#111}
.alt-price-src{display:flex;justify-content:flex-start;margin-top:8px}
@media(max-width:560px){.alt-price-head{gap:12px}.alt-range-box{justify-self:start}}`;
    document.head.appendChild(style);
  }

  let html = '';

  if (p.fundingRounds?.length) {
    const rounds = p.fundingRounds;
    const disclosed = rounds.filter(r => Number.isFinite(r.amountUsd));
    const total = disclosed.reduce((a, r) => a + r.amountUsd, 0);
    const latest = rounds[rounds.length - 1];
    const projName = (document.querySelector('h1')?.textContent || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
    const projLogo = document.querySelector('.doc-logo')?.src || p.logo || '';
    html += `<section class="panel doc-section">
      <div class="alt-fund2-head"><div class="alt-fund-head"><span class="alt-fund-hic">${icon(ICONS.wallet)}</span><h2 style="margin:0">Funding</h2></div>
      ${projName ? `<span class="alt-fund2-raised">${projLogo ? `<img src="${esc(projLogo)}" alt="" loading="lazy" onerror="this.remove()">` : ''}Raised by <b>${esc(projName)}</b></span>` : ''}</div>
      <div class="alt-fund2-stats">
        <div><small>Total Raised</small><b>${money(total)}</b><span>${disclosed.length} disclosed round${disclosed.length === 1 ? '' : 's'}</span></div>
        <div><small>Rounds</small><b>${rounds.length}</b><span>sourced rounds</span></div>
        <div><small>Latest</small><b>${esc(latest.round)}</b><span>${esc(latest.date)}</span></div>
      </div>
      ${disclosed.length < rounds.length ? `<p class="alt-fund2-note">${rounds.length - disclosed.length} round${rounds.length - disclosed.length === 1 ? '' : 's'} undisclosed, excluded from Total Raised.</p>` : ''}
      <table class="alt-fund2-table"><thead><tr><th>Round</th><th>Amount</th><th>Backers</th></tr></thead><tbody>` +
      rounds.map(r => `<tr>
        <td><div class="alt-fund2-round"><span class="alt-fund-ric">${icon(roundIcon(r.round))}</span>
        <div><div class="alt-fund-name">${esc(r.round)}</div>
        <div class="alt-fund-date">${icon(ICONS.calendar)}${esc(r.date)}</div></div></div></td>
        <td><div class="alt-fund2-amt">${money(r.amountUsd)}${total && Number.isFinite(r.amountUsd) ? `<span>${(r.amountUsd / total * 100).toFixed(1)}% of total</span>` : ''}</div></td>
        <td><div class="alt-fund-backers">${(r.backers || []).map(backerPill).join('') || '<span class="muted">Backers —</span>'}</div></td>
      </tr>`).join('') +
      `</tbody></table></section>`;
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
      <ul class="alt-pie-legend alt-tok-legend">${p.tokenomics.map((t,i)=>`<li data-i="${i}" tabindex="0"><span class="alt-dot" style="background:${COLORS[i%COLORS.length]}"></span><span>${esc(t.label)}</span><span class="alt-tok-vals"><strong>${t.pct}%</strong>${amountLine(t)}</span></li>`).join('')}</ul></div>
      ${docs ? `<div class="alt-tok-src"><a class="alt-source" href="${esc(docs.url)}" target="_blank" rel="noreferrer"><img src="https://www.google.com/s2/favicons?domain=${esc(docs.domain)}&sz=64" alt="" width="18" height="18" loading="lazy" onerror="this.remove()"><span>Official docs · ${esc(docs.domain)}</span></a></div>` : ''}
      </section>`;
  }
  const fmtMcap = v => v == null ? '—' : '$' + (v >= 1e12 ? (v/1e12).toFixed(2)+'T' : v >= 1e9 ? (v/1e9).toFixed(2)+'B' : v >= 1e6 ? (v/1e6).toFixed(1)+'M' : Math.round(v).toLocaleString());
  const tokenLogo = document.querySelector('.doc-logo')?.src || p.logo || '';
  const athVal = () => `${price(p.athPriceUsd)}${p.athDate ? ` <span class="alt-ath-date">(${esc(p.athDate)})</span>` : ''}`;
  const cgSource = `<div class="alt-price-src"><a class="alt-source" href="https://www.coingecko.com" target="_blank" rel="noreferrer"><img src="https://www.google.com/s2/favicons?domain=coingecko.com&sz=64" alt="" width="18" height="18" loading="lazy" onerror="this.remove()"><span>Source · CoinGecko</span></a></div>`;
  const priceHtml = p.coingeckoId
    ? `<section class="panel doc-section"><h2>Price history</h2>
      <div class="alt-price-head">
      <div><small><span class="alt-live-dot"></span>${icon(ICONS.pulse)}Live</small><div class="alt-price-val">${tokenLogo ? `<img src="${esc(tokenLogo)}" alt="" loading="lazy" onerror="this.remove()">` : ''}<strong id="altLivePrice">…</strong></div></div>
      <div><small>${icon(ICONS.trophy)}All-time high</small><div class="alt-price-val"><strong id="altAthPrice">${athVal()}</strong></div></div>
      <div><small>${icon(ICONS.peak)}Peak market cap</small><div class="alt-price-val"><strong>${fmtMcap(p.peakMarketCapUsd)}${p.peakDate ? ` <span class="alt-ath-date">(${esc(p.peakDate)})</span>` : ''}</strong></div></div>
      <label class="alt-range-box">${icon(ICONS.clock)}<select id="altRange" aria-label="Chart timeframe"><option value="30">30D</option><option value="90">90D</option><option value="365" selected>1Y</option></select></label></div>
      <div id="altPriceChart"><p class="panel-sub">Loading price history…</p></div>
      ${cgSource}</section>`
    : `<section class="panel doc-section"><h2>Price history</h2>
      <div class="alt-price-head"><div><small><span class="alt-live-dot"></span>${icon(ICONS.pulse)}Live</small><div class="alt-price-val">${tokenLogo ? `<img src="${esc(tokenLogo)}" alt="" loading="lazy" onerror="this.remove()">` : ''}<strong>—</strong></div></div>
      <div><small>${icon(ICONS.peak)}Peak market cap</small><div class="alt-price-val"><strong>${fmtMcap(p.peakMarketCapUsd)}${p.peakDate ? ` <span class="alt-ath-date">(${esc(p.peakDate)})</span>` : ''}</strong></div></div></div>
      <p class="panel-sub">Live price unavailable — not listed on CoinGecko. Peak above is sourced.</p></section>`;
  el.innerHTML = html;
  const priceEl = document.getElementById('altPrice');
  if (priceEl) priceEl.innerHTML = priceHtml; else el.insertAdjacentHTML('beforeend', priceHtml);

  /* Pie interaction */
  const center = document.getElementById('altPieCenter');
  if (center && p.tokenomics?.length) {
    const total = p.tokenomics.reduce((a,t)=>a+(t.pct||0),0);
    let swapToken = 0;
    const set = i => { const next = i==null ? (total?total.toFixed(total%1?1:0)+'%':'—') : p.tokenomics[i].pct+'%';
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
        const [hist, live] = await Promise.all([
          fetch(`https://api.coingecko.com/api/v3/coins/${p.coingeckoId}/market_chart?vs_currency=usd&days=${days}`).then(r=>{if(!r.ok)throw 0;return r.json()}),
          fetch(`https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${p.coingeckoId}`).then(r=>r.json()).catch(()=>null),
        ]);
        const pts = (hist.prices||[]).filter((_,i,a)=>i%Math.ceil(a.length/240)===0||i===a.length-1);
        if (!pts.length) throw 0;
        const mkt = Array.isArray(live) ? live[0] : null;
        const livePx = mkt?.current_price;
        if (p.athPriceUsd == null && mkt?.ath != null) { p.athPriceUsd = mkt.ath; p.athDate = (mkt.ath_date||'').slice(0,10) || null;
          const ah = document.getElementById('altAthPrice');
          if (ah) ah.innerHTML = athVal(); }
        const lp = document.getElementById('altLivePrice'); if (lp) lp.textContent = price(livePx ?? pts[pts.length-1][1]);
        const W=900,H=280,P=44, vals=pts.map(x=>x[1]);
        const rawMax=Math.max(...vals), rawMin=Math.min(...vals), pad=(rawMax-rawMin)*0.08||rawMax*0.05||1, max=rawMax+pad, min=Math.max(0,rawMin-pad);
        const X=i=>P+i*(W-2*P)/(pts.length-1), Y=v=>H-P-((v-min)/(max-min))*(H-2*P);
        const line=pts.map((x,i)=>`${i?'L':'M'}${X(i).toFixed(1)},${Y(x[1]).toFixed(1)}`).join(' ');
        chartEl.innerHTML=`<svg id="altPxSvg" viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;touch-action:pan-y;cursor:crosshair" role="img" aria-label="Price history chart">
          <path d="${line} L${X(pts.length-1)},${H-P} L${P},${H-P} Z" fill="var(--chart-1,#3b82f6)" opacity=".13"/>
          <path d="${line}" fill="none" stroke="var(--chart-1,#3b82f6)" stroke-width="2.5" stroke-linejoin="round"/>
          ${p.athPriceUsd&&p.athPriceUsd<=max&&p.athPriceUsd>=min?`<line x1="${P}" x2="${W-P}" y1="${Y(p.athPriceUsd)}" y2="${Y(p.athPriceUsd)}" stroke="#f59e0b" stroke-dasharray="6 5"/><text x="${W-P}" y="${Y(p.athPriceUsd)-8}" text-anchor="end" fill="#f59e0b" font-size="12" font-weight="700">ATH ${price(p.athPriceUsd)}</text>`:p.athPriceUsd?`<text x="${W-P}" y="${P-18}" text-anchor="end" fill="#f59e0b" font-size="12" font-weight="700">ATH ${price(p.athPriceUsd)} ↑</text>`:''}
          <line x1="${P}" x2="${W-P}" y1="${Y(rawMax)}" y2="${Y(rawMax)}" stroke="var(--border)" stroke-dasharray="3 5"/><text x="${P}" y="${Y(rawMax)-7}" fill="var(--muted)" font-size="12">${price(rawMax)}</text>
          <line x1="${P}" x2="${W-P}" y1="${Y(rawMin)}" y2="${Y(rawMin)}" stroke="var(--border)" stroke-dasharray="3 5"/><text x="${P}" y="${Y(rawMin)+17}" fill="var(--muted)" font-size="12">${price(rawMin)}</text>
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
      } catch { chartEl.innerHTML='<p class="panel-sub">Price history unavailable right now — peak above is sourced.</p>'; }
    };
    document.getElementById('altRange')?.addEventListener('change', e => draw(+e.target.value));
    draw(365);
  }
}

