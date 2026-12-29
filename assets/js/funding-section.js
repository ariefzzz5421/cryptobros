/* Shared Funding section — ONE renderer for every endpoint that shows
   funding (altcoin cases, airdrop cases). Stacked summary card +
   Round | Amount | Backers table, DFINITY reference design.
   Data honesty: total = sum of disclosed rounds only; an undisclosed
   round renders — and adds nothing; no entity in data = no subtitle,
   never a site-name fallback. */
import { vcLogoUrl } from './vc-logos.js';

const esc = s => String(s ?? '—').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/* 2014-07-22/2014-09-02 -> Jul – Sep 2014 · 2015-09/2017-01 -> Sep 2015 – Jan 2017
   2017-02 -> Feb 2017 · 2016-09-23 -> Sep 23, 2016 · anything else passes through. */
export function fmtFundingDate(d) {
  if (!d || d === '—') return '—';
  const part = s => {
    let m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) return { y: m[1], mo: +m[2], day: +m[3] };
    m = String(s).match(/^(\d{4})-(\d{2})$/);
    if (m) return { y: m[1], mo: +m[2] };
    m = String(s).match(/^(\d{4})$/);
    if (m) return { y: m[1] };
    return null;
  };
  const [a, b] = String(d).split('/').map(part);
  if (!a) return String(d);
  const one = p => p.mo ? `${MON[p.mo - 1]}${p.day ? ' ' + p.day + ',' : ''} ${p.y}` : p.y;
  if (!b) return one(a);
  if (a.y === b.y && a.mo && b.mo) return `${MON[a.mo - 1]} – ${MON[b.mo - 1]} ${a.y}`;
  return `${a.mo ? MON[a.mo - 1] + ' ' : ''}${a.y} – ${b.mo ? MON[b.mo - 1] + ' ' : ''}${b.y}`;
}

export function fmtFundingUsd(v) {
  if (!Number.isFinite(v)) return '—';
  const trim = n => n.toLocaleString('en-US', { maximumFractionDigits: 2 });
  if (v >= 1e9) return `$${trim(v / 1e9)}B`;
  if (v >= 1e6) return `$${trim(v / 1e6)}M`;
  return `$${Math.round(v).toLocaleString('en-US')}`;
}

/* Official-domain overrides for backers missing from vc-logos.js
   (verified 2026-12-29). Defunct firms with no live official mark
   keep the monogram tile. */
const VC_EXTRA = {
  'Foundation Capital': 'foundationcapital.com', 'Distributed Global': 'distributedglobal.com',
  'Slow Ventures': 'slow.co', 'Andreessen Horowitz (a16z)': 'a16z.com',
  'Andreessen Horowitz (a16z crypto)': 'a16z.com', 'Polychain Capital': 'polychain.capital',
  'Binance Labs': 'labs.binance.com', 'Coinbase Ventures': 'coinbase.com',
  'FF Angel LLC': 'foundersfund.com', 'Google Ventures': 'gv.com',
  'IDG Capital Partners': 'idgcapital.com', 'Seagate Technology': 'seagate.com',
  'AME Cloud Ventures': 'amecloudventures.com', 'Standard Chartered': 'sc.com',
  'Accenture': 'accenture.com', 'SBI Holdings': 'sbigroup.co.jp', 'CME Group': 'cmegroup.com',
  'Tetragon': 'tetragoninv.com', 'Route 66 Ventures': 'route66ventures.com',
  'Fenbushi': 'fenbushi.vc', 'Shapeshift': 'shapeshift.com',
  'Initialized Capital': 'initialized.com', 'Bitmain': 'bitmain.com', 'USV': 'usv.com',
  'Binance Launchpad': 'binance.com', 'Sequoia Capital India': 'sequoiacap.com',
  'SoftBank Vision Fund 2': 'softbank.com', 'OKEx': 'okx.com', 'Huobi Capital': 'htx.com',
};

function backerPill(name, isLead, leadLabel) {
  const clean = String(name).trim();
  const domain = VC_EXTRA[clean];
  const url = domain ? `https://www.google.com/s2/favicons?domain=${domain}&sz=128`
    : vcLogoUrl(clean) || vcLogoUrl(clean.replace(/\s*\([^)]*\)\s*$/, ''));
  const initials = clean.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  const mark = url
    ? `<img class="fund-logo" src="${url}" alt="" width="20" height="20" loading="lazy" data-i="${esc(initials)}" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'fund-mono',textContent:this.dataset.i}))">`
    : `<span class="fund-mono">${esc(initials)}</span>`;
  return `<span class="fund-backer">${mark}<span class="fund-backer-name">${esc(clean)}</span>${isLead ? `<span class="fund-lead">${esc(leadLabel)}</span>` : ''}</span>`;
}

function seriesKey(name) {
  const n = String(name || '').toLowerCase();
  if (/pre-seed|preseed/.test(n)) return 'pre-seed';
  if (/seed|angel/.test(n)) return 'seed';
  if (/strategic/.test(n)) return 'strategic';
  if (/series a/.test(n)) return 'series-a';
  if (/series b/.test(n)) return 'series-b';
  if (/series c/.test(n)) return 'series-c';
  if (/series d/.test(n)) return 'series-d';
  if (/grant/.test(n)) return 'grant';
  if (/ico|ido|ieo|presale|pre-sale|crowdsale|public|community|token sale|launchpad|voucher|founding|private/.test(n)) return 'community';
  return 'undisclosed';
}

export function ensureFundingCss() {
  if (document.getElementById('fundingSectionCss')) return;
  const style = document.createElement('style');
  style.id = 'fundingSectionCss';
  style.textContent = `
.fund-title{margin:0;font-family:'Space Grotesk',var(--font-head,inherit);font-weight:700;letter-spacing:-.01em}
.fund-entity{margin:6px 0 0;color:var(--muted);font-size:13.5px}
.fund-summary{margin-top:16px;border:1px solid var(--border);border-radius:16px;overflow:hidden}
.fund-summary>div{padding:14px 18px;background:var(--surface,#11141B)}
.fund-summary>div+div{border-top:1px solid var(--border)}
.fund-summary .fund-total-row{background:rgba(100,116,139,.15)}
.fund-summary small{display:block;color:var(--muted);font-size:11px;letter-spacing:.09em;text-transform:uppercase;font-weight:700}
.fund-summary b{display:block;font-family:'JetBrains Mono',ui-monospace,monospace;font-variant-numeric:tabular-nums;font-size:26px;line-height:1.2;font-weight:800;margin-top:3px;overflow-wrap:anywhere}
.fund-summary span{color:var(--muted);font-size:13px}
.fund-note{color:var(--muted);font-size:12.5px;margin:10px 0 0}
.fund-table-wrap{margin-top:16px;overflow-x:auto;max-width:100%;-webkit-overflow-scrolling:touch}
.fund-table{width:100%;border-collapse:separate;border-spacing:0;border:1px solid var(--border);border-radius:14px;overflow:hidden}
.fund-table th{text-align:left;color:var(--muted);font-size:11px;letter-spacing:.09em;text-transform:uppercase;padding:10px 14px;border-bottom:1px solid var(--border)}
.fund-table td{padding:16px;border-bottom:1px solid var(--border);vertical-align:top;background:transparent}
.fund-table td:first-child{padding-left:20px}
.fund-table tbody tr:last-child td{border-bottom:0}
.fund-table tr[data-series]{--series:#94a3b8;background:linear-gradient(90deg,color-mix(in srgb,var(--series) 13%,transparent),transparent 70%)}
.fund-table tr[data-series=pre-seed]{--series:#34d399}.fund-table tr[data-series=seed]{--series:#14b8a6}
.fund-table tr[data-series=strategic]{--series:#8b5cf6}.fund-table tr[data-series=series-a]{--series:#3b82f6}
.fund-table tr[data-series=series-b]{--series:#f59e0b}.fund-table tr[data-series=series-c]{--series:#fb7185}
.fund-table tr[data-series=series-d]{--series:#e879f9}.fund-table tr[data-series=community]{--series:#64748b}
.fund-table tr[data-series=grant]{--series:#22d3ee}
.fund-table tr[data-series] td:first-child{box-shadow:inset 3px 0 0 var(--series)}
.fund-round-name{display:block;font-weight:700;color:var(--series,#94a3b8);overflow-wrap:anywhere}
.fund-round-date{display:block;color:var(--muted);font-size:12.5px;margin-top:2px;font-variant-numeric:tabular-nums;white-space:nowrap}
.fund-table td:nth-child(2){text-align:right;vertical-align:top}
.fund-amt{font-family:'JetBrains Mono',ui-monospace,monospace;font-variant-numeric:tabular-nums;font-weight:800;font-size:16px;white-space:nowrap}
.fund-backers{display:flex;flex-wrap:wrap;gap:7px;min-width:0}
.fund-backer{display:inline-flex;align-items:center;gap:7px;max-width:100%;padding:5px 12px 5px 6px;border:1px solid var(--border);border-radius:999px;font-size:13px;font-weight:650}
.fund-backer-name{overflow-wrap:anywhere}
.fund-logo{width:20px;height:20px;border-radius:50%;object-fit:cover;background:#fff;flex:none}
.fund-mono{display:grid;place-items:center;width:20px;height:20px;border-radius:50%;flex:none;background:#334155;color:#e2e8f0;font-size:9px;font-weight:800}
.fund-lead{flex:none;white-space:nowrap;font-size:10px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:var(--series,#94a3b8);background:color-mix(in srgb,var(--series,#94a3b8) 16%,transparent);border:1px solid color-mix(in srgb,var(--series,#94a3b8) 40%,transparent);border-radius:999px;padding:2px 7px}
.fund-none-backers{color:var(--muted);font-size:13px}
@media(max-width:640px){
.fund-summary b{font-size:23px}
.fund-table thead{display:none}
.fund-table,.fund-table tbody{display:block;width:100%}
.fund-table tr{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:16px;row-gap:14px;padding:18px 16px 18px 20px;border-bottom:1px solid var(--border)}
.fund-table tr[data-series]{box-shadow:inset 3px 0 0 var(--series)}
.fund-table tr[data-series] td:first-child{box-shadow:none;padding-left:0}
.fund-table tbody tr:last-child{border-bottom:0}
.fund-table td{display:block;border:0;padding:0;background:transparent;min-width:0}
.fund-table td:nth-child(2){text-align:right;align-self:start}
.fund-table td:nth-child(3){grid-column:1/-1}
.fund-backer{padding:4px 10px 4px 5px;font-size:12.5px}}`;
  document.head.appendChild(style);
}

/* rounds: [{name|round, date, amountUsd, backers:[], lead:[]}]
   labels: optional i18n overrides; defaults are the English chrome. */
export function fundingSectionHtml({ entity = null, rounds = [], totalRaisedUsd = null, labels = {} } = {}) {
  const L = {
    title: 'Funding', raisedBy: 'Raised by {entity}', total: 'Total Raised',
    disclosed: 'Sum of disclosed rounds', rounds: 'Rounds', latest: 'Latest Round',
    roundCol: 'Round', amountCol: 'Amount', backersCol: 'Backers', lead: 'Lead',
    noBackers: 'Public / No disclosed VCs', undisclosedNote: '{n} round(s) undisclosed, excluded from Total Raised.',
    ...labels,
  };
  const disclosed = rounds.filter(r => Number.isFinite(r.amountUsd));
  const total = Number.isFinite(totalRaisedUsd) ? totalRaisedUsd
    : disclosed.reduce((a, r) => a + r.amountUsd, 0);
  const latest = rounds[rounds.length - 1];
  const rows = rounds.map(r => {
    const name = r.name || r.round || '—';
    const leads = new Set(r.lead || []);
    const backers = [...(r.backers || [])].sort((a, b) => Number(leads.has(b)) - Number(leads.has(a)));
    return `<tr data-series="${seriesKey(name)}">
      <td><span class="fund-round-name">${esc(name)}</span><span class="fund-round-date">${esc(fmtFundingDate(r.date))}</span></td>
      <td><span class="fund-amt">${fmtFundingUsd(r.amountUsd)}</span></td>
      <td><div class="fund-backers">${backers.length ? backers.map(n => backerPill(n, leads.has(n), L.lead)).join('') : `<span class="fund-none-backers">${esc(L.noBackers)}</span>`}</div></td>
    </tr>`;
  }).join('');
  return `<h2 class="fund-title">${esc(L.title)}</h2>
    ${entity ? `<p class="fund-entity">${esc(L.raisedBy.replace('{entity}', entity))}</p>` : ''}
    <div class="fund-summary">
      <div class="fund-total-row"><small>${esc(L.total)}</small><b>${fmtFundingUsd(total)}</b><span>${esc(L.disclosed)}</span></div>
      <div><small>${esc(L.rounds)}</small><b>${rounds.length}</b></div>
      ${latest ? `<div><small>${esc(L.latest)}</small><b>${esc(latest.name || latest.round || '—')}</b><span>${esc(fmtFundingDate(latest.date))}</span></div>` : ''}
    </div>
    ${disclosed.length < rounds.length ? `<p class="fund-note">${esc(L.undisclosedNote.replace('{n}', rounds.length - disclosed.length))}</p>` : ''}
    <div class="fund-table-wrap"><table class="fund-table"><thead><tr><th>${esc(L.roundCol)}</th><th>${esc(L.amountCol)}</th><th>${esc(L.backersCol)}</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
