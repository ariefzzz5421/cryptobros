import { refreshPalette } from './utils.js';
import { initMotion } from './motion.js';
import { initPageTransitions } from './page-transitions.js?v=20261224a';
import { initAppShell } from './app-shell.js?v=20261224a';
import { hydrateSourceLinks } from './source-brands.js';
import { initI18n, t } from './i18n.js';
import { initUiUpgrades } from './ui-upgrades.js?v=20261224a';
import { initFootClock } from './foot-clock.js';

const STORAGE_KEY = 'heatmap-volume-theme';
const root = document.documentElement;
const media = window.matchMedia('(prefers-color-scheme: light)');

function savedTheme() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

function themeIcon() {
  return `<svg class="theme-glyph" viewBox="0 0 24 24" aria-hidden="true">
    <circle class="theme-glyph-sun" cx="12" cy="12" r="4"></circle>
    <path class="theme-glyph-rays" d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42"></path>
    <path class="theme-glyph-moon" d="M20.2 15.2A8.2 8.2 0 0 1 8.8 3.8a8.5 8.5 0 1 0 11.4 11.4Z"></path>
  </svg>`;
}

function ensureThemeIcons() {
  document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
    if (button.querySelector('.nav-theme-toggle-name')) return;
    button.replaceChildren();
    button.insertAdjacentHTML('afterbegin', themeIcon());
  });
}

function commitTheme(theme, persist = false) {
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  if (persist) {
    try { localStorage.setItem(STORAGE_KEY, theme); } catch { /* storage can be disabled */ }
  }

  document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
    const next = theme === 'dark' ? 'light' : 'dark';
    const label = t(next === 'light' ? 'theme.light' : 'theme.dark');
    button.setAttribute('aria-label', label);
    button.setAttribute('title', label);
    const name = button.querySelector('.nav-theme-toggle-name');
    if (name) name.textContent = t(theme === 'light' ? 'theme.lightShort' : 'theme.darkShort', theme === 'light' ? 'Light' : 'Dark');
  });
  /* Sidebar Light/Dark columns: exactly the active theme is pressed. */
  document.querySelectorAll('[data-theme-choice]').forEach((button) => {
    const active = button.dataset.themeChoice === theme;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });

  requestAnimationFrame(() => {
    refreshPalette();
    window.dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
    window.dispatchEvent(new Event('resize'));
  });
}

let themeRevealBusy = false;
function applyTheme(theme, persist = false, originButton = null) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!originButton || reduced || themeRevealBusy || theme === root.dataset.theme) {
    commitTheme(theme, persist);
    return;
  }
  const rect = originButton.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.style.setProperty('--theme-reveal-x', `${x}px`);
  root.style.setProperty('--theme-reveal-y', `${y}px`);
  root.style.setProperty('--theme-reveal-r', `${radius}px`);
  themeRevealBusy = true;
  const done = () => { themeRevealBusy = false; root.classList.remove('theme-circle-reveal'); };
  if (document.startViewTransition) {
    root.classList.add('theme-circle-reveal');
    const transition = document.startViewTransition(() => commitTheme(theme, persist));
    transition.finished.finally(done);
    return;
  }
  // Fallback: expanding circle in the incoming canvas colour, then commit.
  const veil = document.createElement('div');
  veil.className = 'theme-reveal-veil';
  veil.style.background = theme === 'light' ? '#F6F5F1' : '#090B10';
  veil.style.clipPath = `circle(0px at ${x}px ${y}px)`;
  document.body.append(veil);
  requestAnimationFrame(() => {
    veil.style.clipPath = `circle(${radius}px at ${x}px ${y}px)`;
    setTimeout(() => {
      commitTheme(theme, persist);
      veil.style.opacity = '0';
      setTimeout(() => { veil.remove(); done(); }, 180);
    }, 520);
  });
}

applyTheme(savedTheme() || (media.matches ? 'light' : 'dark'));

/* Registered at module scope, before any page script runs, so the click
   interception and the bfcache guard are live from the first paint. */
initPageTransitions();

document.addEventListener('click', (event) => {
  const choice = event.target.closest('[data-theme-choice]');
  if (choice) {
    applyTheme(choice.dataset.themeChoice, true, choice);
    return;
  }
  const button = event.target.closest('[data-theme-toggle]');
  if (!button) return;
  applyTheme(root.dataset.theme === 'dark' ? 'light' : 'dark', true, button);
});

media.addEventListener?.('change', (event) => {
  if (!savedTheme()) applyTheme(event.matches ? 'light' : 'dark');
});

/* Back on every routed page: goes to the actual previous page when the
   visitor arrived from this site, otherwise falls back to the parent
   route (detail pages keep their existing parent href). Homepage has
   no Back. Existing .back-btn/.back-button controls are reused, never
   duplicated; routes without one get the same pill at the top of main. */
function initRouteBack() {
  const path = window.location.pathname;
  if (path === '/' || path === '/index.html') return;
  const main = document.querySelector('main');
  if (!main) return;
  const label = path.startsWith('/2026-memecoins/') ? 'Back' : t('common.back', 'Back');
  /* One standard row as the first child of main on every route, so the
     Back pill lands at the exact same position everywhere. A page-owned
     Back (detail-nav, token topbar, async render) is moved into this
     row — with its breadcrumb / API action kept beside it — instead of
     staying wherever that page's markup happened to put it. */
  let row = main.querySelector(':scope > .route-back-row');
  if (!row) {
    row = document.createElement('div');
    row.className = 'route-back-row';
    main.prepend(row);
  }
  const adopt = (back) => {
    const parent = back.parentElement;
    const extras = parent && parent !== row
      ? [...parent.querySelectorAll(':scope > .breadcrumb, :scope > .api-button')]
      : [];
    row.prepend(back);
    extras.forEach((el) => row.append(el));
    if (parent && parent !== row && !parent.children.length) parent.remove();
    row.classList.toggle('has-actions', !!row.querySelector('.api-button'));
    back.dataset.routeBack = '';
    back.setAttribute('aria-label', label);
    const span = back.querySelector('span');
    if (span) span.textContent = label;
    return back;
  };
  let back = main.querySelector('.back-btn, .back-button');
  if (!back) {
    const parts = path.split('/').filter(Boolean);
    const parent = parts.length > 1 ? `/${parts.slice(0, -1).join('/')}/` : '/';
    back = document.createElement('a');
    back.className = 'back-btn';
    back.href = parent;
    back.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg><span></span>';
    row.append(back);
  }
  adopt(back);
  /* Async detail pages (e.g. Tokenomics) render their own Back after
     this runs. Keep exactly one, in the same standard row: the
     page-owned control replaces the injected pill in place. */
  const dedupe = () => {
    const all = [...main.querySelectorAll('.back-btn, .back-button')];
    if (all.length < 2) return;
    const injected = all.find((el) => el.parentElement === row);
    const keep = all.find((el) => el !== injected) || all[0];
    all.forEach((el) => { if (el !== keep) el.remove(); });
    adopt(keep);
  };
  dedupe();
  new MutationObserver(dedupe).observe(main, { childList: true, subtree: true });
}

document.addEventListener('click', (event) => {
  const back = event.target.closest?.('[data-route-back]');
  if (!back || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  let sameSite = false;
  try { sameSite = !!document.referrer && new URL(document.referrer).origin === window.location.origin; } catch { /* keep fallback */ }
  if (sameSite && window.history.length > 1) {
    event.preventDefault();
    window.history.back();
  }
});

/* Simple bio under the page title on every route: pages that already
   carry a subtitle keep it; where the title stands alone, the page's
   own meta description (first sentence) fills the line — no invented
   copy, and nothing is added when a page has no description. */
function initRouteBio() {
  const path = window.location.pathname;
  if (path === '/' || path === '/index.html') return;
  const main = document.querySelector('main');
  if (!main || main.querySelector('.route-bio')) return;
  const title = main.querySelector('.page-header h1, .hero h1, .compact-route-hero h1, .compact-route-hero h2, .route-hero h1, .route-hero h2, .panel-head h1, .panel-head h2, header h1, h1');
  if (!title) return;
  const next = title.nextElementSibling;
  if (next && next.tagName === 'P' && next.textContent.trim() && next.textContent.trim() !== '—') return;
  const desc = document.querySelector('meta[name="description"]')?.content?.trim();
  if (!desc) return;
  const bio = document.createElement('p');
  bio.className = 'route-bio';
  bio.textContent = desc.split(/(?<=[.!?])\s/)[0].slice(0, 160);
  title.after(bio);
}


/* Founder PFP for every founder (akk 26 Dec 2026): official X profile
   photo first, initials stay when there is no verified personal handle
   or the account has no photo. Handles already linked on the card win;
   FOUNDER_X below is the verified registry for founders whose static
   card shipped without an X link (Upcoming detail + News/Early Radar
   founder boxes) - every entry was checked against a source linking
   the person and role to that handle; project accounts are never used
   as a founder photo. fallback=false makes a missing photo a real
   404, never a generic avatar. */
const FOUNDER_X = {
  "Arthur Hayes": "CryptoHayes",
  "Nathan Allman": "nathanlallman",
  "Devin Finzer": "dfinzer",
  "Shayne Coplan": "shayne_coplan",
  "Kevin Kim": "Kevinkim",
  "Artur Begyan": "arturbegyan",
  "Matt Huang": "matthuang",
  "Lewis Tuff": "tuffleuk",
  "Lucas Schuermann": "variational_lvs",
  "Edward Yu": "edward_yu_var",
  "Evan Kuo": "evankuo",
  "Brandon Iles": "brandoniles",
  "Wasif Rashid": "wasifEth",
  "Albert Castellana": "kstellana",
  "Edgars Nemše": "EdgarsNemse",
  "José María Lago": "josemlago",
  "Andrej Radonjic": "0xdrej",
  "Marko Jurina": "zord4n",
  "Ben Nadareski": "ben_solstice",
  "Aaron Gong": "StandX_AG",
  "Justin Cheng": "StandX_Justin",
  "Leroy Hofer": "HoferLeroy",
  "Nico Prugger": "NIPR17",
  "David Choi": "0xZergs",
  "Conor Moore": "_ConorMoore"
};
const FOUNDER_X_PATH = 'M18.9 2H22l-6.8 7.8L23.2 22h-6.3l-4.9-6.4L6.4 22H3.3l7.3-8.3L2.8 2h6.4l4.4 5.9L18.9 2Zm-1.1 18h1.7L7.1 3.9H5.3L17.8 20Z';
function initFounderPfps() {
  const reserved = new Set(['home','explore','search','notifications','messages','i','settings','login','signup','share','intent','hashtag']);
  const cleanName = (value) => (value || '').replace(/\s*[\u2014-]\s*(Co-)?[Ff]ounder.*$/, '').replace(/\s*\(.*\)\s*$/, '').trim();
  const registryHandle = (name) => FOUNDER_X[name] || FOUNDER_X[cleanName(name)] || null;
  const addPhoto = (avatar, handle) => {
    if (!avatar || !handle || reserved.has(handle.toLowerCase())) return;
    const img = document.createElement('img');
    img.className = 'founder-pfp';
    img.alt = '';
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    img.onerror = () => img.remove();
    img.src = `https://unavatar.io/x/${handle}?fallback=false`;
    avatar.append(img);
  };
  const addXLink = (host, name, handle, className) => {
    if (!host || !handle || host.querySelector('a[href^="https://x.com/"]')) return;
    const a = document.createElement('a');
    a.className = className;
    a.href = `https://x.com/${handle}`;
    a.target = '_blank';
    a.rel = 'noopener';
    a.setAttribute('aria-label', `${name} on X`);
    a.title = `@${handle}`;
    a.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" class="fill"><path d="${FOUNDER_X_PATH}"/></svg>`;
    host.append(a);
  };
  const scan = () => {
    document.querySelectorAll('.founder-card, .founder').forEach((card) => {
      if (card.dataset.pfp) return;
      const avatar = card.querySelector('.founder-avatar, .f-ava');
      if (!avatar) return;
      card.dataset.pfp = '1';
      const name = card.querySelector('b')?.textContent?.trim() || '';
      const link = card.querySelector('a[href^="https://x.com/"]');
      const linked = link?.getAttribute('href')?.match(/^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})(?:[/?#]|$)/)?.[1];
      const handle = linked || registryHandle(name);
      if (!linked && handle) addXLink(card.querySelector('.f-top'), cleanName(name), handle, 'f-link');
      addPhoto(avatar, handle);
    });
    /* News / Early Radar founder boxes ship as plain text rows with no
       avatar at all: give every founder the same round PFP (photo when
       a verified handle exists, initials otherwise) plus the X link. */
    document.querySelectorAll('.er-box[style*="margin:8px"]').forEach((box) => {
      if (box.dataset.pfp) return;
      const nameEl = box.querySelector(':scope > b');
      if (!nameEl) return;
      box.dataset.pfp = '1';
      const name = cleanName(nameEl.textContent.trim());
      const handle = registryHandle(name);
      const initials = name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
      const avatar = document.createElement('span');
      avatar.className = 'f-ava er-ava';
      avatar.setAttribute('aria-hidden', 'true');
      avatar.textContent = initials;
      const body = document.createElement('div');
      body.className = 'er-founder-body';
      while (box.firstChild) body.append(box.firstChild);
      box.classList.add('er-founder');
      box.append(avatar, body);
      if (handle) addXLink(body, name, handle, 'f-link er-x');
      addPhoto(avatar, handle);
    });
  };
  scan();
  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; scan(); });
  }).observe(document.body, { childList: true, subtree: true });
}

/* Timeline brand logos render full-bleed in a 48px squircle; static
   Upcoming pages ship Google favicons at sz=64, too soft at that size.
   Upgrade those to sz=128 (Airdrop rows already request 128). */
function initTimelineLogos() {
  const hideDash = () => document.querySelectorAll('.f-tl-yr').forEach((el) => {
    if (/^[\u2014\u2013-]$/.test(el.textContent.trim())) el.style.display = 'none';
  });
  hideDash();
  if (!window.__fTlDashObs) { window.__fTlDashObs = new MutationObserver(hideDash); window.__fTlDashObs.observe(document.body, { childList: true, subtree: true }); }
  document.querySelectorAll('.f-tl-ico img').forEach((img) => {
    if (img.src.includes('google.com/s2/favicons') && img.src.includes('sz=64')) {
      img.src = img.src.replace('sz=64', 'sz=128');
    }
  });
}

function initSharedUi() {
  ensureThemeIcons();
  applyTheme(root.dataset.theme || 'dark');
  initI18n();
  initAppShell();
  initRouteBack();
  initRouteBio();
  hydrateSourceLinks();
  initMotion();
  initUiUpgrades();
  initFootClock();
  initFounderPfps();
  initTimelineLogos();
  initVisualFlowLearn();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initSharedUi);
else initSharedUi();

/* Visual Flow — Learn-style explorable explanation (Explorable Explanation
   Architect skill). Transforms each detail page's static .flow steps into an
   isometric paper stage: actors on platforms, a packet travelling the elbow
   route between stops, HUD chips, numbered stepper, narrative card and a
   collapsible easy explanation. Data comes only from the page's own step
   labels — nothing invented. Old 3D canvas + fallback list stay in the DOM
   (hidden) as the data source. */
function initVisualFlowLearn() {
  const host = document.querySelector('[data-flow3d]');
  if (!host || host.dataset.vfLearn) return;
  const flowList = host.parentElement.querySelector('.flow');
  if (!flowList) return;
  const labels = [...flowList.querySelectorAll('.fstep')].map((e) => e.textContent.trim()).filter(Boolean);
  if (labels.length < 3) return;
  host.dataset.vfLearn = '1';

  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const n = labels.length;
  const total = n + 1; // + auto summary step
  const roles = labels.map((_, i) => (i === 0 ? 'Start' : i === n - 1 ? 'Reward' : i === 1 ? 'Your action' : i === n - 2 ? 'Check / qualify' : 'What happens'));
  const fills = ['#fca5a5', '#7dd3fc', '#fde68a', '#a7f3d0', '#ddd6fe', '#fcdcbd', '#bae6fd'];

  const iconFor = (label, i) => {
    const s = label.toLowerCase();
    const P = {
      user: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c1.4-3.4 4-5 7-5s5.6 1.6 7 5"/>',
      wallet: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18M16.5 15h.01"/>',
      chart: '<path d="M4 19V5M4 19h16"/><path d="m7 15 4-5 3 3 5-7"/>',
      coin: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v10M15 9.2c-.7-1-1.7-1.4-3-1.4-1.8 0-3 .9-3 2.2 0 3 6 1.6 6 4 0 1.3-1.2 2.2-3 2.2-1.3 0-2.3-.5-3-1.5"/>',
      star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9Z"/>',
      check: '<circle cx="12" cy="12" r="8.5"/><path d="m8.2 12.4 2.6 2.6 5-5.4"/>',
      clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
      shield: '<path d="M12 3.5 5 6v5.5c0 4.6 3 7.6 7 9 4-1.4 7-4.4 7-9V6Z"/><path d="m9 11.6 2.2 2.2 4-4.2"/>',
      gift: '<rect x="4" y="10" width="16" height="4"/><path d="M6 14v6.5h12V14M12 10v10.5M12 10a2.6 2.6 0 1 1 2.6-2.6c0 1.7-2.6 2.6-2.6 2.6Zm0 0a2.6 2.6 0 1 0-2.6-2.6c0 1.7 2.6 2.6 2.6 2.6Z"/>',
      layers: '<path d="m12 3.5 9 4.7-9 4.7-9-4.7Z"/><path d="m3.5 12.7 8.5 4.5 8.5-4.5M3.5 17l8.5 4.5L20.5 17"/>',
      zap: '<path d="M13 2.5 4.5 13.5H11L9.8 21.5 18.5 10H12Z"/>',
      lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5M12 15.5h.01"/>',
    };
    let key = 'layers';
    if (/trader|user|you|wallet|account|holder|player|miner|farmer|depositor/.test(s)) key = 'user';
    if (/wallet|deposit|fund|stake|bridge|mint|buy|spend|pay/.test(s)) key = 'wallet';
    if (/volume|swap|fee|revenue|liquidity|market/.test(s)) key = 'chart';
    if (/point|score|xp|badge|stamp/.test(s)) key = 'star';
    if (/claim|reward|airdrop|token|pool|allocat|convert|conversion|tge|launch|distribut/.test(s)) key = 'gift';
    if (/check|qualif|eligib|verif|kyc|snapshot|hold/.test(s)) key = 'check';
    if (/season|epoch|deadline|wait|vesting|unlock/.test(s)) key = 'clock';
    if (/secur|risk|hedge|protect/.test(s)) key = 'shield';
    if (i === n - 1) key = 'coin';
    return `<svg viewBox="0 0 24 24" fill="none" stroke="#1d1b18" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[key]}</svg>`;
  };

  // Actor placement: spread left→right on an alternating low/high wave.
  const pos = labels.map((_, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    return { x: 13 + t * 74, y: i % 2 === 0 ? 30 : 50 };
  });
  const elbow = (a, b) => {
    const mx = (a.x + b.x) / 2;
    return [[a.x, a.y], [mx, a.y], [mx, b.y], [b.x, b.y]];
  };
  const pathD = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');

  const stepText = (i) => {
    if (i === n) return `Every stop working together: ${labels.join(' → ')}. Tap any numbered circle to replay a single handoff.`;
    if (i === 0) return `Start here: ${labels[0]}. This is where the flow begins — every later stop builds on this one.`;
    if (i === n - 1) return `End goal: ${labels[i]}. This is the outcome the whole flow is aiming for. Check the checklist and risks below before acting — conversion and eligibility are only real when officially published.`;
    return `From ${labels[i - 1]}, the flow moves to ${labels[i]}.${i + 1 < n ? ` Next, it leads to ${labels[i + 1]}.` : ''}`;
  };
  const easy = `Think of it like a relay with stamps: ${labels[0]} hands over to each next stop, and ${labels[n - 1]} is the finish line. Progress usually only counts when each handoff actually happens, so doing the stops in order matters more than doing one stop a lot. The analogy drops the exact rules — the checklist below is the real source.`;

  const wrap = document.createElement('div');
  wrap.className = 'vf-learn';
  wrap.tabIndex = 0;
  wrap.setAttribute('aria-label', 'Interactive visual flow explanation');
  wrap.innerHTML = `
    <div class="vf-stage">
      <svg class="vf-grid" viewBox="0 0 100 72" preserveAspectRatio="none" aria-hidden="true">
        ${labels.slice(1).map((_, i) => `<path class="vf-route" data-route="${i + 1}" d="${pathD(elbow(pos[i], pos[i + 1]))}"/>`).join('')}
      </svg>
      <div class="vf-hud">
        <span class="vf-chip"><small>Status</small><b data-vf-role></b></span>
        <span class="vf-chip"><small>End goal</small><b>${esc(labels[n - 1])}</b></span>
      </div>
      <div class="vf-tools">
        <button type="button" data-vf-reset aria-label="Reset flow">↺</button>
        <button type="button" data-vf-play aria-label="Play or pause flow">▶</button>
        <button type="button" data-vf-full aria-label="Fullscreen flow">⛶</button>
      </div>
      ${labels.map((label, i) => `
        <button type="button" class="vf-actor" data-actor="${i}" style="left:${pos[i].x}%;top:${(pos[i].y / 72) * 100}%" aria-label="Step ${i + 1}: ${esc(label)}">
          <span class="vf-disc" style="background:${fills[i % fills.length]}">${iconFor(label, i)}</span>
          <span class="vf-pill">${esc(label)}</span>
        </button>`).join('')}
      <span class="vf-packet" aria-hidden="true"></span>
      <span class="vf-legend" data-vf-legend></span>
    </div>
    <div class="vf-stepper">
      <div class="vf-step-head"><span>In this flow</span><span class="num" data-vf-count></span></div>
      <div class="vf-rail"><span class="vf-rail-fill"></span>
        ${Array.from({ length: total }, (_, i) => `<button type="button" class="vf-dot" data-dot="${i}" aria-label="${i === n ? 'Summary' : `Step ${i + 1}: ${esc(labels[i])}`}">${i === n ? '★' : i + 1}</button>`).join('')}
      </div>
      <p class="vf-dot-label" data-vf-dotlabel></p>
    </div>
    <div class="vf-card">
      <div class="vf-meta"><span class="num" data-vf-meta></span><span class="vf-cat" data-vf-cat></span></div>
      <h3 data-vf-title></h3>
      <p data-vf-text></p>
      <details class="vf-easy">
        <summary><span class="vf-bulb" aria-hidden="true">💡</span>Easy explanation<span class="vf-chev" aria-hidden="true">▾</span></summary>
        <p>${esc(easy)}</p>
      </details>
      <div class="vf-nav">
        <button type="button" data-vf-back>← Back</button>
        <button type="button" data-vf-next>Next →</button>
      </div>
    </div>`;

  host.before(wrap);
  host.style.display = 'none';
  flowList.style.display = 'none';
  const hint = host.querySelector('.f3hint');
  if (hint) hint.remove();

  const $ = (s) => wrap.querySelector(s);
  const packet = $('.vf-packet');
  let cur = 0;
  let playing = false;
  let timer = null;
  let raf = null;

  const movePacket = (i) => {
    cancelAnimationFrame(raf);
    if (i === 0 || i === n) { packet.style.opacity = '0'; return; }
    const pts = elbow(pos[i - 1], pos[i]).map(([x, y]) => [x, (y / 72) * 100]);
    const segs = [];
    let len = 0;
    for (let k = 1; k < pts.length; k++) {
      const d = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
      segs.push({ a: pts[k - 1], b: pts[k], d, at: len });
      len += d;
    }
    packet.style.opacity = '1';
    if (reduced) {
      const mid = segs[Math.floor(segs.length / 2)];
      packet.style.left = `${(mid.a[0] + mid.b[0]) / 2}%`;
      packet.style.top = `${(mid.a[1] + mid.b[1]) / 2}%`;
      return;
    }
    const t0 = performance.now();
    const dur = 2100;
    const tick = (now) => {
      const t = Math.min(1, (now - t0) / dur);
      const dist = t * len;
      const seg = segs.find((s) => dist <= s.at + s.d) || segs[segs.length - 1];
      const f = seg.d ? (dist - seg.at) / seg.d : 0;
      packet.style.left = `${seg.a[0] + (seg.b[0] - seg.a[0]) * f}%`;
      packet.style.top = `${seg.a[1] + (seg.b[1] - seg.a[1]) * f}%`;
      if (t < 1 && cur === i) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  };

  const render = () => {
    const summary = cur === n;
    wrap.querySelectorAll('.vf-actor').forEach((el, i) => {
      el.classList.toggle('is-active', summary || i === cur || i === cur - 1);
      el.classList.toggle('is-done', !summary && i < cur - 0 && i !== cur);
      el.classList.toggle('is-dim', !summary && i > cur);
    });
    wrap.querySelectorAll('.vf-route').forEach((el) => {
      const r = +el.dataset.route;
      el.classList.toggle('is-live', summary || r === cur);
      el.classList.toggle('is-done', !summary && r < cur);
    });
    wrap.querySelectorAll('.vf-dot').forEach((el, i) => {
      el.classList.toggle('is-cur', i === cur);
      el.classList.toggle('is-done', i < cur);
    });
    $('.vf-rail-fill').style.width = `${total === 1 ? 100 : (cur / (total - 1)) * 100}%`;
    $('[data-vf-count]').textContent = `Step ${cur + 1} of ${total}`;
    $('[data-vf-dotlabel]').textContent = summary ? 'Summary' : labels[cur].split(/\s+/).slice(0, 3).join(' ');
    $('[data-vf-role]').textContent = summary ? 'Summary' : roles[cur];
    $('[data-vf-meta]').textContent = `STEP ${cur + 1} / ${total}`;
    $('[data-vf-cat]').textContent = summary ? 'Summary' : roles[cur];
    $('[data-vf-title]').textContent = summary ? 'Summary: every stop working together' : labels[cur];
    $('[data-vf-text]').textContent = stepText(cur);
    $('[data-vf-legend]').textContent = summary ? '● Every handoff' : cur === 0 ? '● Start here' : '● Packet = progress moving';
    $('[data-vf-back]').disabled = cur === 0;
    $('[data-vf-next]').disabled = cur === total - 1;
    $('[data-vf-play]').textContent = playing ? '❚❚' : '▶';
    movePacket(cur);
  };

  const stopPlay = () => { playing = false; clearInterval(timer); timer = null; };
  const go = (i, manual = true) => {
    if (manual) stopPlay();
    cur = Math.max(0, Math.min(total - 1, i));
    render();
  };
  wrap.querySelectorAll('.vf-actor').forEach((el, i) => el.addEventListener('click', () => go(i)));
  wrap.querySelectorAll('.vf-dot').forEach((el, i) => el.addEventListener('click', () => go(i)));
  $('[data-vf-back]').addEventListener('click', () => go(cur - 1));
  $('[data-vf-next]').addEventListener('click', () => go(cur + 1));
  $('[data-vf-reset]').addEventListener('click', () => go(0));
  $('[data-vf-play]').addEventListener('click', () => {
    if (playing) { stopPlay(); render(); return; }
    if (cur === total - 1) cur = 0;
    playing = true;
    render();
    timer = setInterval(() => {
      if (cur >= total - 1) { stopPlay(); render(); return; }
      cur += 1;
      render();
    }, 3000);
  });
  $('[data-vf-full]').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (wrap.requestFullscreen) wrap.requestFullscreen();
  });
  wrap.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
    if (e.key === ' ') { e.preventDefault(); $('[data-vf-play]').click(); }
    if (e.key.toLowerCase() === 'r') go(0);
  });
  render();
}
