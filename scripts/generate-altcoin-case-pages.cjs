/* Regenerate altcoin-cases/{slug}/index.html + sitemap from assets/data/altcoin-cases.json */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(root, 'assets/data/altcoin-cases.json'), 'utf8'));
const slugify = (r) => (r.slug || r.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const esc = (s) => String(s ?? '—').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (v) => v == null ? '—' : '$' + (v >= 1e12 ? (v / 1e12).toFixed(2) + 'T' : v >= 1e9 ? (v / 1e9).toFixed(2) + 'B' : v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : Math.round(v).toLocaleString('en-US'));
const statusOf = (r) => r.status || ((r.currentMarketCapUsd || 0) >= 1e9 ? 'Still ≥$1B' : (r.currentMarketCapUsd || 0) >= 1e8 ? 'Below now' : 'Dead / faded');
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const fmtDate=(d)=>{if(!d||d==='—')return '—';let m=String(d).match(/^(\d{4})-(\d{2})-(\d{2})$/);if(m)return `${MON[+m[2]-1]} ${+m[3]}, ${m[1]}`;m=String(d).match(/^(\d{4})-(\d{2})$/);if(m)return `${MON[+m[2]-1]} ${m[1]}`;return String(d);};
const fmtSnap=(d)=>{const m=String(d||'').match(/^(\d{1,2})\s+(\w{3})\s+\d{4}$/);return m?`${m[2]} ${+m[1]}`:fmtDate(d);};
const cases = [...data.cases].sort((a, b) => (b.peakMarketCapUsd || 0) - (a.peakMarketCapUsd || 0));
const seen = new Set();
for (const r of cases) { r._slug = slugify(r); if (seen.has(r._slug)) r._slug += '-' + r.symbol.toLowerCase(); seen.add(r._slug); }

const hostOf = (s) => { try { return new URL(s).hostname.replace(/^www\./, ''); } catch { return s; } };
const sourceChip = (s) => `<a class="alt-source" href="${esc(s)}" target="_blank" rel="noreferrer"><img src="https://www.google.com/s2/favicons?domain=${esc(hostOf(s))}&sz=64" alt="" width="18" height="18" loading="lazy" onerror="this.remove()"><span>${esc(hostOf(s))}</span></a>`;
const pnCard = (c, dir) => c ? `<a class="alt-pn ${dir}" href="/altcoin-cases/${c._slug}/" aria-label="${dir === 'prev' ? 'Previous' : 'Next'} case ${esc(c.name)}">${dir === 'prev' ? '<span class="alt-pn-arrow">←</span>' : ''}${c.logo ? `<img src="${esc(c.logo)}" alt="" width="30" height="30" loading="lazy" onerror="this.remove()">` : `<span class="mono">${esc(String(c.symbol || '?').slice(0, 2))}</span>`}<span>$${esc(c.symbol)}</span>${dir === 'next' ? '<span class="alt-pn-arrow">→</span>' : ''}</a>` : '<span></span>';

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
const svgIc=(paths)=>`<svg class="pill-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const catIcon=(cat)=>{const c=String(cat||'').toLowerCase();
 const pick=/game|metaverse|move-to-earn/.test(c)?'game':/privacy/.test(c)?'privacy':/oracle/.test(c)?'oracle'
 :/storage|hosting/.test(c)?'storage':/exchange/.test(c)?'exchange':/payment/.test(c)?'payments'
 :/defi|dex|lending|yield|perps|derivative|liquid staking/.test(c)?'defi':/ai/.test(c)?'ai'
 :/rwa|enterprise|supply|invoice/.test(c)?'building':/depin/.test(c)?'antenna':/identity/.test(c)?'identity'
 :/prediction/.test(c)?'chart':/social/.test(c)?'users':/messaging|wallet/.test(c)?'message'
 :/advertising/.test(c)?'mega':/fan/.test(c)?'heart':/iot/.test(c)?'wifi':/media/.test(c)?'play'
 :/synthetic|stablecoin/.test(c)?'dollar':/indexing/.test(c)?'search':/mobile/.test(c)?'phone'
 :/launchpad/.test(c)?'rocket':/permanent/.test(c)?'archive':/relay/.test(c)?'hub':/child/.test(c)?'branch'
 :/interoperab|cross-chain|messaging/.test(c)?'link':/compute|modular|infrastructure|dag|layer|l1|l2|scaling|zk/.test(c)?'layers':'globe';
 return svgIc(CAT_ICONS[pick]);};
const CROWN='<path d="m3 8 4.5 4L12 5l4.5 7L21 8l-1.6 10H4.6Z"/><path d="M5 21h14"/>';
const USER_IC='<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>';
const statusIcon=(st)=>svgIc(st.startsWith('Still')?'<path d="m4 17 6-6 4 4 6-7"/><path d="M14 8h6v6"/>':st.startsWith('Below')?'<path d="m4 7 6 6 4-4 6 7"/><path d="M14 16h6v-6"/>':'<path d="M3 12h4l2.5-6 4 12L16 12h5"/>');
/* Official chain marks: parsed from the shared registry + altcoin page
   extras so masthead pills wear the same logos as the table. */
const chainLogoOf=(()=>{try{
 const cb=fs.readFileSync(path.join(root,'assets/js/chain-brands.js'),'utf8');
 const pg=fs.readFileSync(path.join(root,'assets/js/altcoin-cases-page.js'),'utf8');
 const CHAINS={},ALIASES={},EXTRA={};
 for(const m of cb.matchAll(/(?:'([^']+)'|(\w+)):\s*\{\s*logo:\s*(?:'([^']+)'|`\$\{LLAMA_CHAIN\}([^`]+)`)/g))
   CHAINS[m[1]||m[2]]=m[3]||('https://icons.llamao.fi/icons/chains/'+m[4]);
 const am=cb.match(/const ALIASES = new Map\(Object\.entries\(\{([\s\S]*?)\}\)\);/);
 if(am)for(const m of am[1].matchAll(/(?:'([^']+)'|([\w-]+)):\s*'([^']+)'/g))ALIASES[(m[1]||m[2]).toLowerCase()]=m[3];
 const LL='https://icons.llamao.fi/icons/chains/rsz_',CG='https://coin-images.coingecko.com/coins/images/';
 const cl=pg.match(/const CHAIN_LOGOS=\{([\s\S]*?)\n\};/);
 if(cl)for(const m of cl[1].matchAll(/'([^']+)':(?:LL\+'([^']+)'|CG\+'([^']+)'|'([^']+)')/g))
   EXTRA[m[1]]=m[2]?LL+m[2]:m[3]?CG+m[3]:m[4];
 return (r)=>{for(const part of String(r.chain||'').split('/').map(x=>x.trim())){
   const canon=ALIASES[part.toLowerCase()]||(CHAINS[part]?part:null);
   if(canon&&CHAINS[canon])return CHAINS[canon];
   if(EXTRA[part])return EXTRA[part];}return r.logo||null;};
}catch{return (r)=>r.logo||null;}})();
const chainImg=(r)=>{const l=chainLogoOf(r);return l?`<img class="pill-logo" src="${esc(l)}" alt="" width="16" height="16" loading="lazy" onerror="this.remove()">`:'';};
const metaPills=(r,i)=>`<div class="doc-meta"><span class="pill">${svgIc(CROWN)}#${i+1} by peak</span><span class="pill ghost">${statusIcon(statusOf(r))}${esc(statusOf(r))}</span><span class="pill ghost">${catIcon(r.category)}${esc(r.category)}</span><span class="pill ghost">${chainImg(r)}${esc(r.chain)}</span></div>`;
const summaryStats=(r)=>`<div class="alt-founded-tge"><div class="alt-ftge-cell"><span class="alt-ftge-l">${svgIc('<rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>')}Founded</span><strong>${esc(fmtDate(r.foundedDate))}</strong></div><div class="alt-ftge-cell"><span class="alt-ftge-l">${svgIc(CAT_ICONS.rocket)}TGE</span><strong>${esc(fmtDate(r.tgeDate))}</strong></div></div><div class="detail-stats case-facts"><div class="stat"><span class="stat-l">${catIcon(r.category)}Category</span><span class="stat-v">${esc(r.category)}</span></div><div class="stat"><span class="stat-l">${chainImg(r)}Chain</span><span class="stat-v">${chainImg(r)}${esc(r.chain)}</span></div><div class="stat"><span class="stat-l">${statusIcon(statusOf(r))}Status</span><span class="stat-v">${esc(statusOf(r))}</span></div><div class="stat"><span class="stat-l">${svgIc(CAT_ICONS.chart)}Peak</span><span class="stat-v">${fmt(r.peakMarketCapUsd)}</span><small>${esc(fmtDate(r.peakDate))}</small></div></div>`;
const founderSection=(r)=>{const tl=r.founderTimeline||[];const people=r.founders||[];if(!people.length&&!r.founder&&!tl.length&&!r.former)return '';
 const initials=(n)=>String(n).replace(/\([^)]*\)/g,'').trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
 const X_IC='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.9 2H22l-6.8 7.8L23.3 22h-6.3l-4.9-6.4L6.5 22H3.4l7.3-8.3L2.7 2h6.4l4.4 5.9L18.9 2zm-1.1 18h1.7L7.1 3.9H5.3L17.8 20z"/></svg>';
 const LI_IC='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45z"/></svg>';
 const transition=(r)=>r.former?`<div class="alt-transition"><span class="alt-trans-side"><img src="https://www.google.com/s2/favicons?domain=${esc(r.former.domain)}&amp;sz=64" data-domain="${esc(r.former.domain)}" alt="" width="22" height="22" loading="lazy" onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='https://icon.horse/icon/'+this.dataset.domain}else{this.remove()}"><span>${esc(r.former.name)}</span></span><span class="alt-trans-arrow" aria-hidden="true">→</span><span class="alt-trans-side">${r.logo?`<img src="${esc(r.logo)}" alt="" width="22" height="22" loading="lazy" onerror="this.remove()">`:''}<span>${esc(r.name)} ($${esc(r.symbol)})</span></span></div>`:'';
 const orgIc=(orgs)=>{const list=(orgs||[]).filter(o=>o&&o.domain);return list.length?`<span class="alt-orgs">${list.map(o=>`<span class="alt-org" title="${esc(o.name||o.domain)}"><img src="https://www.google.com/s2/favicons?domain=${esc(o.domain)}&amp;sz=64" alt="${esc(o.name||o.domain)} logo" width="18" height="18" loading="lazy" onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='https://icon.horse/icon/'+this.dataset.domain}else{this.parentNode.remove()}" data-domain="${esc(o.domain)}"></span>`).join('')}</span>`:'';};
 const segOrgs=(orgs,seg,i,n)=>{const list=(orgs||[]).filter(o=>o&&o.domain);if(!list.length)return[];
  const low=seg.toLowerCase();const hit=list.filter(o=>{const nm=String(o.name||'').toLowerCase();const root=String(o.domain).split('.')[0].toLowerCase();
   return (o.match&&low.includes(String(o.match).toLowerCase()))||(nm&&low.includes(nm.split(/[ /]/)[0]))||(root.length>2&&low.includes(root));});
  if(hit.length)return hit;if(list.length===n)return [list[i]];return n===1?list:[];};
 const FALLBACK={tv:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="m8 3 4 4 4-4"/>',brief:'<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V6a3 3 0 0 1 6 0v2M3 13h18"/>',trophy:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 5H4a3 3 0 0 0 3 4M17 5h3a3 3 0 0 1-3 4"/>',grad:'<path d="m2 9 10-5 10 5-10 5Z"/><path d="M6 11.5V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.5M22 9v5"/>'};
 const fact=(label,orgs,text,extra='')=>{const raw=String(text||'—').split(';').map(x=>x.trim()).filter(Boolean);
  const segs=[];for(const seg of raw){if(segs.length&&/^[a-z]/.test(seg))segs[segs.length-1]+='; '+seg;else segs.push(seg);}
  const rows=(segs.length?segs:['—']).map((seg,i)=>{const orgsHtml=orgIc(segOrgs(orgs,seg,i,segs.length));
   const fb=/tv|television|host|media|broadcast/i.test(seg)?FALLBACK.tv:/track/i.test(label)?FALLBACK.trophy:/education/i.test(label)?FALLBACK.grad:FALLBACK.brief;
   const icHtml=orgsHtml||`<span class="alt-orgs"><span class="alt-org alt-org-fallback">${svgIc(fb)}</span></span>`;
   return `<dd class="alt-fact-row">${icHtml}<span>${esc(seg).replace(/\((\d{4}[^)]*)\)/g,'<span class="alt-fact-year">($1)</span>')}</span></dd>`;}).join('');
  return `<div><dt>${label}</dt>${rows}${extra}</div>`;};
 const cards=people.length?`<div class="alt-founder-grid">${people.map(f=>`<article class="alt-founder-card"><div class="alt-founder-person"><span class="alt-founder-photo"><span class="alt-founder-mono">${esc(initials(f.name))}</span>${f.photo?`<img src="${esc(f.photo)}" alt="${esc(f.name)}" width="52" height="52" loading="lazy" onerror="this.remove()">`:''}</span><div class="alt-founder-id"><strong>${esc(f.name)}</strong><small>${esc(f.role||('Founder · '+r.name))}</small><span class="alt-founder-socials">${f.anonymous?`<span class="alt-founder-x alt-founder-anon">${svgIc(USER_IC)}<span>Anonymous / pseudonymous</span></span>`:f.xHandle?`<a class="alt-founder-x" href="${esc(f.xUrl||('https://x.com/'+f.xHandle))}" target="_blank" rel="noreferrer">${X_IC}<span>@${esc(f.xHandle)}</span></a>`:''}${f.linkedinUrl?`<a class="alt-founder-x alt-founder-li" href="${esc(f.linkedinUrl)}" target="_blank" rel="noreferrer">${LI_IC}<span>LinkedIn</span></a>`:''}</span></div></div><dl class="alt-founder-facts">${fact('🎓 Education',f.educationOrgs,f.education)}${fact('💼 Before',f.priorOrgs,f.priorWork)}${fact('🏆 Track record',f.trackOrgs,f.trackRecord,transition(r))}</dl></article>`).join('')}</div>`
  :(r.founder?`<div class="alt-founder-person"><span class="alt-founder-mono">${esc(String(r.founder||'F').trim()[0].toUpperCase())}</span><div><strong>${esc(r.founder||'Founder')}</strong><small>Founder · ${esc(r.name)}</small></div></div>`:'<dl class="alt-founder-facts"><div><dt>🏆 Track record</dt>'+transition(r)+'</div></dl>');
 const tlIcon=(x)=>{const e=String(x.event||'').toLowerCase();
  if(/migrat|moves? (from|to)|swap|rebrand|renam/.test(e))return svgIc('<path d="M7 4 3 8l4 4"/><path d="M3 8h13"/><path d="m17 12 4 4-4 4"/><path d="M21 16H8"/>');
  if(/ico|ido|ieo|launch|mainnet|exchange opens|goes live|token sale|tge/.test(e))return svgIc(CAT_ICONS.rocket);
  if(/found|co-found|establish|incorporat/.test(e))return svgIc(CAT_ICONS.building);
  if(/acqui|merger|partner|invest|fund|rais/.test(e))return svgIc(CAT_ICONS.users);
  if(r.logo&&(e.includes(String(r.symbol||'').toLowerCase())||e.includes(String(r.name||'').toLowerCase())))return `<img src="${esc(r.logo)}" alt="" loading="lazy" onerror="this.remove()">`;
  return svgIc('<path d="M5 21V4"/><path d="M5 4h12l-2.5 4L17 12H5"/>');};
 const rows=tl.length?`<p class="alt-ft-label">Timeline</p><div class="alt-ft">${tl.map((x,j)=>`<div class="alt-ft-row"><span class="alt-ft-ic">${tlIcon(x)}</span><div class="alt-ft-card"><div><strong>${esc(x.event)}</strong><small>${esc(x.date)}</small></div>${j===tl.length-1?'<span class="alt-ft-now">Now</span>':''}</div></div>`).join('')}</div>`:'';
 return `<section class="panel doc-section"><div class="alt-founder-head"><span class="alt-fh-ic">${svgIc(USER_IC)}</span><h2 style="margin:0">Founder &amp; Track Record</h2></div>${cards}${rows}</section>\n`;};

const template = (r, i) => {
  const prev = cases[i - 1], next = cases[i + 1];
  const dd = r.peakMarketCapUsd && r.currentMarketCapUsd != null ? ((r.currentMarketCapUsd / r.peakMarketCapUsd - 1) * 100).toFixed(1) + '%' : '—';
  const nodeIc = (kind) => kind === 'peak'
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 17 6-6 4 4 6-7"/><path d="M14 8h6v6"/></svg>'
    : kind === 'unverified'
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M9.5 9a2.5 2.5 0 1 1 3.4 2.3c-.8.3-.9 1-.9 1.7"/><path d="M12 17h.01"/></svg>'
    : kind === 'snapshot'
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-2h6l2 2h3v11H4z"/><circle cx="12" cy="13" r="3.2"/></svg>'
    : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  const crossedOk = !!(r.crossedAt && r.crossedAt !== '—');
  const launchOk = !!(r.launchDate && r.launchDate !== '—');
  const infoIc = '<span class="alt-info" tabindex="0" role="note" aria-label="Exact $1B crossing dates are shown only when sourced; otherwise —, never guessed." data-tip="Exact $1B crossing dates are shown only when sourced; otherwise —, never guessed.">i</span>';
  const timeline = `<ol class="alt-timeline">
<li class="alt-tl ${launchOk ? 'is-verified' : 'is-unverified'}"><span class="alt-rail"><span class="alt-node" aria-hidden="true">${launchOk ? '<span class="alt-dot"></span>' : ''}</span><span class="alt-connector is-dashed-slate" aria-hidden="true"></span></span><div class="alt-tl-body"><strong>${esc(fmtDate(r.launchDate))}</strong><span class="alt-tl-label">Launch</span></div></li>
<li class="alt-tl ${crossedOk ? 'is-verified' : 'is-unverified'}"><span class="alt-rail"><span class="alt-node" aria-hidden="true">${crossedOk ? '<span class="alt-dot"></span>' : ''}</span><span class="alt-connector ${crossedOk ? 'is-solid-blue' : 'is-dashed-blue'}" aria-hidden="true"></span></span><div class="alt-tl-body">${crossedOk ? `<strong>${esc(fmtDate(r.crossedAt))}</strong>` : `<strong class="alt-unverified">Unverified · — ${infoIc}</strong>`}<span class="alt-tl-label">Crossed $1B</span></div></li>
<li class="alt-tl is-peak"><span class="alt-rail"><span class="alt-node" aria-hidden="true">${nodeIc('peak')}</span></span><div class="alt-peak-card"><span class="alt-peak-stack"><small>Peak</small><strong>${esc(fmtDate(r.peakDate))}</strong></span><span class="alt-peak-pill">${fmt(r.peakMarketCapUsd)}</span></div></li>
</ol>`;
  return `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8">
<script>try{var cbPt=+sessionStorage.getItem('cb-pt');sessionStorage.removeItem('cb-pt');if(cbPt&&Date.now()-cbPt<10000&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.classList.add('pt-enter')}}catch(e){}</script>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(r.name)} (${esc(r.symbol)}) — Altcoin Case Study</title>
<meta name="description" content="${esc(r.name)} altcoin case: launched ${esc(r.launchDate || '—')}, crossed $1B ${esc(r.crossedAt || '—')}, peak market cap ${fmt(r.peakMarketCapUsd)}${r.peakDate ? ' (' + esc(r.peakDate) + ')' : ''}, status ${esc(statusOf(r))}. Sourced, unverified fields show —.">
<link rel="canonical" href="https://cryptobros-maps.vercel.app/altcoin-cases/${r._slug}/">
<link rel="stylesheet" href="/assets/css/style.css?v=20261228odo2">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet">
<link rel="icon" type="image/svg+xml" href="/assets/img/brand/crypto-bros-hex.svg">
<style>
.alt-kd{position:relative;overflow:hidden}
.alt-kd::before{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(420px 180px at 85% -40px,rgba(59,130,246,.14),transparent 70%)}
.alt-kd>*{position:relative}
.alt-kd-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.alt-kd-head h2{margin:0;font-family:"Space Grotesk",sans-serif;font-weight:700;letter-spacing:-.01em}
.alt-snapshot-pill{display:inline-flex;align-items:center;gap:7px;padding:6px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:#11141B;color:var(--ink);font-family:Inter,sans-serif;font-size:12.5px;font-weight:600;font-variant-numeric:tabular-nums}
.alt-info{display:inline-grid;place-items:center;width:15px;height:15px;border-radius:50%;border:1px solid currentColor;font-size:10px;font-style:italic;font-weight:700;cursor:help;position:relative;flex:none;vertical-align:2px}
.alt-info::after{content:attr(data-tip);position:absolute;right:0;bottom:calc(100% + 8px);width:220px;padding:9px 11px;border-radius:10px;background:#0B0F17;border:1px solid rgba(255,255,255,.16);color:#E4E4E7;font:500 12px/1.45 Inter,sans-serif;font-style:normal;opacity:0;pointer-events:none;transition:opacity .15s;z-index:5;text-align:left}
.alt-info:hover::after,.alt-info:focus-visible::after{opacity:1}
.alt-timeline{list-style:none;margin:20px 0 2px;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:0}
.alt-tl{position:relative;display:flex;flex-direction:column;align-items:center;gap:12px;min-width:0;text-align:center;padding:0 6px}
.alt-rail{display:flex;width:28px;flex:none;flex-direction:column;align-items:center}
.alt-node{display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:#11141B;border:1px solid rgba(255,255,255,.15);flex:none;position:relative;z-index:1}
.alt-dot{width:10px;height:10px;border-radius:50%;background:#3B82F6;box-shadow:0 0 10px rgba(59,130,246,.65)}
.alt-tl.is-unverified .alt-node{border:1px dashed rgba(255,255,255,.25);background:transparent}
.alt-tl.is-peak .alt-node{background:#3B82F6;border-color:transparent;color:#fff;box-shadow:0 0 16px rgba(59,130,246,.5)}
.alt-node svg{width:14px;height:14px}
.alt-connector{display:none}
.alt-tl:not(:last-child)::after{content:"";position:absolute;top:13.5px;left:calc(50% + 14px);right:calc(-50% + 14px);border-top:1.5px dashed rgba(255,255,255,.2)}
.alt-tl:nth-child(2):not(:last-child)::after{border-top-color:rgba(59,130,246,.65)}
.alt-tl.is-verified:nth-child(2)::after{border-top-style:solid;border-top-color:#3B82F6}
.alt-tl-body{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;width:100%;min-height:28px;border-radius:12px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);padding:10px 8px;box-sizing:border-box;flex:1}
.alt-tl-body strong{font-family:"JetBrains Mono",monospace;font-weight:600;font-size:16px;color:var(--ink);font-variant-numeric:tabular-nums}
.alt-tl.is-unverified .alt-tl-body strong{color:var(--muted)}
.alt-tl-label{font-family:Inter,sans-serif;color:var(--muted);font-size:13.5px;font-weight:700;white-space:nowrap}
.alt-peak-card{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;text-align:center;width:100%;border-radius:12px;border:1px solid rgba(59,130,246,.3);background:rgba(59,130,246,.08);padding:10px 14px;box-sizing:border-box}
.alt-peak-stack{display:flex;flex-direction:column;align-items:center;gap:1px}
.alt-peak-stack small{font-family:"JetBrains Mono",monospace;font-size:10px;letter-spacing:.09em;text-transform:uppercase;color:#60A5FA;font-weight:700}
.alt-peak-stack strong{font-family:"JetBrains Mono",monospace;font-weight:600;color:#fff;font-variant-numeric:tabular-nums}
.alt-peak-pill{border-radius:7px;border:1px solid rgba(255,255,255,.1);background:rgba(11,15,23,.7);padding:4px 10px;font-family:"JetBrains Mono",monospace;font-size:14px;font-weight:700;color:#fff;font-variant-numeric:tabular-nums;white-space:nowrap}
@media (max-width:767px){.alt-tl-body strong{font-size:13px}.alt-tl-label{font-size:12px;white-space:normal}.alt-peak-pill{font-size:12.5px}}
:root[data-theme="light"] .alt-snapshot-pill{background:#fff;border-color:rgba(0,0,0,.1)}
:root[data-theme="light"] .alt-tl-body{border-color:rgba(0,0,0,.1);background:rgba(0,0,0,.03)}
:root[data-theme="light"] .alt-node{background:#fff;border-color:rgba(0,0,0,.15)}
:root[data-theme="light"] .alt-dot{background:#1D4ED8;box-shadow:0 0 10px rgba(29,78,216,.5)}
:root[data-theme="light"] .alt-tl.is-unverified .alt-node{border-color:rgba(0,0,0,.25);background:transparent}
:root[data-theme="light"] .alt-tl.is-peak .alt-node{background:#1D4ED8;color:#fff}
:root[data-theme="light"] .alt-peak-card{border-color:rgba(29,78,216,.3);background:rgba(29,78,216,.06)}
:root[data-theme="light"] .alt-peak-stack small{color:#1D4ED8}
:root[data-theme="light"] .alt-peak-stack strong{color:var(--ink)}
:root[data-theme="light"] .alt-peak-pill{background:#fff;border-color:rgba(0,0,0,.1);color:var(--ink)}
:root[data-theme="light"] .alt-connector{border-left-color:rgba(0,0,0,.2)}
:root[data-theme="light"] .alt-connector.is-dashed-blue{border-left-color:rgba(29,78,216,.65)}
:root[data-theme="light"] .alt-connector.is-solid-blue{border-left-color:#1D4ED8}
:root[data-theme="light"] .alt-tl:not(:last-child)::after{border-top-color:rgba(0,0,0,.2)}
:root[data-theme="light"] .alt-tl:nth-child(2):not(:last-child)::after{border-top-color:rgba(29,78,216,.65)}
:root[data-theme="light"] .alt-tl.is-verified:nth-child(2)::after{border-top-color:#1D4ED8}
:root[data-theme="light"] .alt-info::after{background:#fff;color:#27272A;border-color:rgba(0,0,0,.14)}
.alt-sources{display:flex;flex-wrap:wrap;gap:8px}
.alt-source{display:inline-flex;align-items:center;gap:8px;padding:7px 13px 7px 8px;border:1px solid var(--border);border-radius:999px;font-weight:600;font-size:13px;text-decoration:none}
.alt-source img{width:18px;height:18px;border-radius:5px;background:#fff}
.alt-prevnext{display:grid;grid-template-columns:1fr 1fr;gap:0;max-width:620px;margin:18px auto 4px;border:1px solid var(--border);border-radius:14px;overflow:hidden}
.alt-pn{display:flex;align-items:center;justify-content:center;gap:8px;padding:10px 12px;text-decoration:none;font-weight:750}
.alt-pn.next{border-left:1px solid var(--border)}
.alt-pn img,.alt-pn .mono{width:30px;height:30px;border-radius:50%;flex:none}
.alt-pn .mono{display:grid;place-items:center;background:var(--surface-2,#1c2333);font-size:11px}
.alt-pn-arrow{color:var(--muted)}
.alt-ref-list{display:grid;gap:0}
.alt-ref-row{display:grid;grid-template-columns:1fr auto;gap:4px 14px;padding:12px 0;border-top:1px solid var(--border)}
.alt-ref-row small{display:block;color:var(--muted)}
.alt-ref-amt{font-weight:800;font-variant-numeric:tabular-nums}
.alt-ref-backers{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:6px}
.alt-pie-wrap{display:flex;gap:22px;align-items:center;flex-wrap:wrap}
.alt-pie{width:190px;height:190px;flex:none}
.alt-pie-seg{cursor:pointer;transition:opacity .15s}
.alt-pie-legend{list-style:none;margin:0;padding:0;display:grid;gap:7px;flex:1;min-width:210px}
.alt-pie-legend li{display:flex;align-items:center;gap:9px;cursor:pointer;padding:5px 8px;border-radius:9px}
.alt-pie-legend li.is-active{background:var(--surface-2,#1c2333)}
.alt-pie-legend strong{margin-left:auto;font-variant-numeric:tabular-nums}
.alt-dot{width:11px;height:11px;border-radius:3px;flex:none}
.alt-price-head{display:flex;gap:26px;align-items:end;flex-wrap:wrap;margin-bottom:8px}
.alt-price-head small{display:block;color:var(--muted);font-size:11px;letter-spacing:.07em;text-transform:uppercase;font-weight:650}
.alt-price-head strong{font-size:21px;font-variant-numeric:tabular-nums}
.alt-range{margin-left:auto;display:flex;border:1px solid var(--border);border-radius:999px;overflow:hidden}
.alt-range button{border:0;background:transparent;color:var(--muted);padding:8px 14px;font-weight:700;cursor:pointer}
.alt-range button.is-active{background:var(--chart-1,#3b82f6);color:#fff}
.doc-meta .pill{display:inline-flex;align-items:center;gap:6px}
.pill-ic{width:14px;height:14px;flex:none}
.pill-logo{width:16px;height:16px;border-radius:50%;flex:none;object-fit:cover}
.stat-l{display:flex;align-items:center;gap:6px}
.stat-v .pill-logo{vertical-align:-3px;margin-right:6px}
.alt-founder-head{display:flex;align-items:center;gap:10px}
.alt-founder-head .alt-fh-ic{display:grid;place-items:center;width:38px;height:38px;border-radius:11px;border:1px solid var(--border);color:var(--chart-1,#3b82f6)}
.alt-founder-head .alt-fh-ic svg{width:20px;height:20px}
.alt-founder-person{display:flex;align-items:center;gap:14px;margin:16px 0 4px}
.alt-founder-person img,.alt-founder-mono{width:52px;height:52px;border-radius:50%;flex:none;object-fit:cover}
.alt-founder-mono{display:grid;place-items:center;background:var(--surface-2,#1c2333);font-weight:800;font-size:19px}
.alt-founder-person strong{font-size:18px;display:block}
.alt-founder-person small{color:var(--muted);display:block;line-height:1.4}
.alt-founder-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:14px;margin:16px 0 4px}
.alt-founder-card{border:1px solid var(--border);border-radius:16px;padding:16px;background:var(--surface-2,rgba(127,127,127,.06))}
.alt-founder-card .alt-founder-person{margin:0 0 12px;align-items:flex-start}
.alt-founder-facts{display:grid;gap:10px;margin:0}
.alt-founder-facts div{border-top:1px solid var(--border);padding-top:9px}
.alt-founder-facts dt{color:var(--muted);font-size:11px;letter-spacing:.07em;text-transform:uppercase;font-weight:750;margin-bottom:3px}
.alt-founder-facts dd{margin:0;line-height:1.45;display:flex;align-items:flex-start;gap:8px}
.alt-founder-photo{position:relative;width:52px;height:52px;flex:none;border-radius:50%;overflow:hidden;background:var(--surface-2,#1c2333)}
.alt-founder-photo .alt-founder-mono{position:absolute;inset:0;width:100%;height:100%}
.alt-founder-photo img{position:relative;width:100%;height:100%;border-radius:50%;object-fit:cover;display:block}
.alt-founder-id{min-width:0}
.alt-founder-x{display:inline-flex;align-items:center;gap:6px;margin-top:7px;padding:4px 10px;border:1px solid var(--border);border-radius:999px;color:var(--ink);font-size:12.5px;font-weight:650;text-decoration:none}
.alt-founder-x svg{width:12px;height:12px;flex:none}
.alt-founder-x:hover{border-color:var(--chart-1,#3b82f6);color:var(--chart-1,#3b82f6)}
.alt-fact-row{display:flex;align-items:flex-start;gap:8px;padding:2px 0}.alt-org-fallback{background:var(--surface-2,#1c2333);color:var(--muted)}.alt-org-fallback svg{width:15px;height:15px}
.alt-fact-year{color:var(--muted);font-variant-numeric:tabular-nums;white-space:nowrap}
.alt-founder-socials{display:flex;flex-direction:column;align-items:flex-start;gap:6px;margin-top:10px}
.alt-founder-socials .alt-founder-x{margin-top:0}
.alt-founder-li svg{width:13px;height:13px;color:#0a66c2}
.alt-founder-anon{color:var(--muted);border-style:dashed}.alt-founder-anon svg{width:13px;height:13px}
.alt-orgs{display:inline-flex;gap:4px;flex:none;margin-top:1px}
.alt-org{display:grid;place-items:center;width:24px;height:24px;border-radius:7px;border:1px solid var(--border);background:#fff;overflow:hidden}
.alt-org img{width:17px;height:17px;object-fit:contain;display:block}
.alt-ft-label{color:var(--muted);font-size:11px;letter-spacing:.09em;text-transform:uppercase;font-weight:700;margin:18px 0 10px}
.alt-ft{display:grid;gap:0}
.alt-ft-row{position:relative;display:flex;gap:14px;padding:0 0 14px 0}
.alt-ft-row::before{content:"";position:absolute;left:25px;top:54px;bottom:-2px;width:2px;background:var(--chart-1,#3b82f6);opacity:.55}
.alt-ft-row:last-child::before{display:none}
.alt-ft-ic{width:52px;height:52px;flex:none;display:grid;place-items:center;border:1px solid var(--border);border-radius:14px;background:var(--surface-2,#141a28);overflow:hidden}
.alt-ft-ic img{width:34px;height:34px;border-radius:50%;object-fit:cover}
.alt-ft-ic svg{width:22px;height:22px;color:var(--chart-1,#3b82f6)}
.alt-ft-card{flex:1;min-width:0;border:1px solid var(--border);border-radius:14px;padding:13px 15px;display:flex;gap:10px;align-items:flex-start}
.alt-ft-card small{color:var(--muted);display:block;margin-top:3px}
.alt-ft-now{margin-left:auto;flex:none;background:linear-gradient(90deg,#2563eb,#0ea5a4);color:#fff;border-radius:999px;padding:5px 14px;font-weight:750;font-size:13px}
.alt-founded-tge{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px}
.alt-ftge-cell{padding:13px 16px;display:grid;gap:3px;min-width:0;background:var(--surface);border:1px solid var(--border-2);border-radius:var(--radius-sm)}
.alt-ftge-l{display:inline-flex;align-items:center;gap:7px;color:var(--muted);font-size:11px;letter-spacing:.07em;text-transform:uppercase;font-weight:700}
.alt-ftge-cell strong{font-family:"JetBrains Mono",monospace;font-size:17px;font-weight:700;color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap}
.alt-transition{display:flex;align-items:center;justify-content:flex-start;gap:10px;border:1px solid var(--border);border-radius:12px;padding:8px 12px;margin-top:9px;flex-wrap:wrap;font-size:13.5px;font-weight:650;background:var(--surface,transparent)}
.alt-trans-side{display:inline-flex;align-items:center;gap:8px;font-weight:700}
.alt-trans-side img{width:22px;height:22px;border-radius:50%;object-fit:cover;background:#fff}
.alt-trans-arrow{color:var(--muted);font-weight:800}
</style></head><body>
<a class="skip" href="#article">Skip to the case</a>
<header class="site-head"><div class="wrap head-inner">
<a class="brand brand-link" href="/"><img class="brand-mark" src="/assets/img/brand/crypto-bros-hex.svg" alt="" width="44" height="44"><div><h1>Crypto Bros</h1><p class="brand-sub">Altcoin market-cap research</p></div></a>
<nav class="primary-nav"></nav><div class="head-actions"></div></div></header>
<main class="wrap case-doc" id="article">
<div class="detail-nav"><a class="back-btn" href="/altcoin-cases/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg><span>Back</span></a><nav class="breadcrumb" aria-label="Breadcrumb"><a href="/altcoin-cases/">Altcoin Cases</a><span>/</span><span>${esc(r.symbol)}</span></nav></div>
<header class="doc-masthead">
${r.logo ? `<img class="doc-logo" src="${esc(r.logo)}" alt="${esc(r.name)} logo" width="104" height="104" decoding="async" onerror="this.remove()">` : ''}
<h2 class="doc-title">${esc(r.name)} <span class="doc-sym">$${esc(r.symbol)}</span></h2>
<p class="doc-standfirst">${esc(r.category)} · ${esc(r.chain)} — verified to have crossed <strong>$1B market cap</strong>, peaking at <strong>${fmt(r.peakMarketCapUsd)}</strong>${r.peakDate ? ' in ' + esc(r.peakDate) : ''}.</p>
${metaPills(r, i)}
</header>
${r.projectSummary ? `<section class="panel doc-section"><h2>Project summary</h2>
<div class="doc-prose"><p>${esc(r.projectSummary)}</p></div>
${r.projectSummarySource ? `<p class="alt-proj-src">${sourceChip(r.projectSummarySource)}</p>` : ''}</section>` : ''}
<section class="panel doc-section"><h2>Summary</h2>
<div class="doc-prose"><p>${esc(r.summary || `${r.name} ($${r.symbol}) is a ${String(r.category).toLowerCase()} project on ${r.chain}, launched ${r.launchDate || '—'}. It is in Altcoin Cases because its market cap verifiably crossed $1B, peaking at ${fmt(r.peakMarketCapUsd)}${r.peakDate ? ' in ' + r.peakDate : ''} (${r.basis || 'sourced peak market cap'}). At the ${data.snapshot || '—'} snapshot it stood at ${fmt(r.currentMarketCapUsd)} (${dd} from peak), status ${statusOf(r)}.`)}</p></div>
${summaryStats(r)}</section>
${founderSection(r)}
<section class="panel doc-section alt-kd"><div class="alt-kd-head"><h2>Key dates</h2></div>
${timeline}</section>
<section class="panel doc-section"><h2>Key market facts</h2>
<div class="detail-stats case-facts">
<div class="stat"><span class="stat-l">Peak market cap</span><span class="stat-v num">${fmt(r.peakMarketCapUsd)}</span></div>
<div class="stat"><span class="stat-l">Peak date</span><span class="stat-v num">${esc(r.peakDate || '—')}</span></div>
<div class="stat"><span class="stat-l">Current market cap</span><span class="stat-v num">${fmt(r.currentMarketCapUsd)}</span></div>
<div class="stat"><span class="stat-l">From peak</span><span class="stat-v num">${dd}</span></div>
<div class="stat"><span class="stat-l">Launch date</span><span class="stat-v num">${esc(r.launchDate || '—')}</span></div>
<div class="stat"><span class="stat-l">Crossed $1B</span><span class="stat-v num">${esc(r.crossedAt || '—')}</span></div>
<div class="stat"><span class="stat-l">Status</span><span class="stat-v">${esc(statusOf(r))}</span></div>
<div class="stat"><span class="stat-l">Category / chain</span><span class="stat-v">${esc(r.category)} · ${esc(r.chain)}</span></div>
</div></section>
<div id="altRef"></div>
<script type="application/json" id="altProfile">${JSON.stringify({coingeckoId:r.coingeckoId||null,fundingRounds:r.fundingRounds||[],raisedBy:r.raisedBy||null,founderTimeline:r.founderTimeline||[],tokenomics:r.tokenomics||[],athPriceUsd:r.athPriceUsd??null,athDate:r.athDate||null,symbol:r.symbol,peakMarketCapUsd:r.peakMarketCapUsd??null,peakDate:r.peakDate||null}).replace(/</g,'\\u003c')}</script>
<div id="altPrice"></div>
<section class="panel source-panel"><div><h2>Sources</h2></div>
<div class="alt-sources">${[...(r.sources || []), ...(r.profileSources || [])].map(sourceChip).join('') || '<span>—</span>'}</div></section>
<nav class="alt-prevnext" aria-label="More altcoin cases">
${pnCard(prev, 'prev')}
${pnCard(next, 'next')}
</nav>
</main>
<footer class="site-foot wrap"><p><a href="/altcoin-cases/">Altcoin Cases</a> · <a href="https://www.coingecko.com/" target="_blank" rel="noreferrer">CoinGecko</a> · <a href="https://coinmarketcap.com/" target="_blank" rel="noreferrer">CoinMarketCap</a></p>
<div class="foot-bar"><a class="foot-brand" href="/"><span aria-hidden="true">©</span><img class="foot-mark" src="/assets/img/brand/crypto-bros-hex.svg" alt="" width="28" height="28"><span>Crypto Bros</span></a></div></footer>
<script type="module" src="/assets/js/altcoin-case-detail.js"></script>
<script type="module" src="/assets/js/theme.js"></script>
</body></html>
`;
};

cases.forEach((r, i) => {
  const dir = path.join(root, 'altcoin-cases', r._slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), template(r, i));
});
const urls = ['https://cryptobros-maps.vercel.app/altcoin-cases/', ...cases.map((r) => `https://cryptobros-maps.vercel.app/altcoin-cases/${r._slug}/`)];
fs.writeFileSync(path.join(root, 'altcoin-cases', 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(`altcoin-cases: ${cases.length} detail pages + sitemap (${urls.length} urls)`);
