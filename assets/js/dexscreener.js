import { logoMatrixMarkup } from './brand-motion.js?v=20261224a';
import { el, fmtPct, fmtPrice, fmtUsd } from './utils.js';

function embedUrl(pair) {
  if (!pair?.chain || !pair?.pairAddress) return '';
  const theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
  const params = new URLSearchParams({
    embed: '1',
    theme,
    trades: '0',
    info: '0',
  });
  return `https://dexscreener.com/${encodeURIComponent(pair.chain)}/${encodeURIComponent(pair.pairAddress)}?${params}`;
}

function pairUrl(pair) {
  return pair?.url || (pair?.chain && pair?.pairAddress
    ? `https://dexscreener.com/${encodeURIComponent(pair.chain)}/${encodeURIComponent(pair.pairAddress)}`
    : '');
}

export async function fetchDexLaunch(input) {
  const token = typeof input === 'string' ? { id: input } : (input || {});
  const query = new URLSearchParams({ resource: 'dexlaunch' });
  const id = token.coingeckoId || token.id;
  if (id) query.set('id', id);
  if (token.chain) query.set('chain', token.chain);
  if (token.contract) query.set('contract', token.contract);
  if (token.dexScreener?.pairAddress) query.set('pairAddress', token.dexScreener.pairAddress);
  const response = await fetch(`/api/market/?${query}`, {
    headers: { accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`DEX launch HTTP ${response.status}`);
  const payload = await response.json();
  if (!payload?.ok) throw new Error(payload?.error || 'DEX launch data unavailable');
  return payload;
}

function snapshotFacts(pair) {
  const facts = [];
  if (Number.isFinite(pair?.priceUsd)) facts.push(['DEX price', fmtPrice(pair.priceUsd)]);
  if (Number.isFinite(pair?.marketCap)) facts.push(['Market cap', fmtUsd(pair.marketCap)]);
  else if (Number.isFinite(pair?.fdv)) facts.push(['FDV', fmtUsd(pair.fdv)]);
  if (Number.isFinite(pair?.liquidityUsd)) facts.push(['Liquidity', fmtUsd(pair.liquidityUsd)]);
  if (Number.isFinite(pair?.change24h)) facts.push(['24h', fmtPct(pair.change24h, 1)]);
  return facts;
}


function ensureDexLogoStyles() {
  if (document.getElementById('dex-logo-styles')) return;
  const style = document.createElement('style');
  style.id = 'dex-logo-styles';
  style.textContent = `
.dex-chart-copy.dex-logo-only{display:flex;justify-content:center;padding:6px 0 2px}
.dex-logo-link{position:relative;display:grid;place-items:center;width:72px;height:72px;border-radius:16px;transition:transform .18s ease}
.dex-logo-link:hover,.dex-logo-link:focus-visible{transform:translateY(-1px) scale(1.04)}
.dex-logo-img{width:52px;height:52px;object-fit:contain;position:relative;z-index:1}
@media (prefers-reduced-motion:reduce){.dex-logo-link{transition:none}}
.dex-chart-copy.dex-logo-only{position:relative;overflow:hidden}
.dex-claw{position:absolute;inset:0;pointer-events:none}
.dex-claw i{position:absolute;top:-18%;height:140%;width:7px;border-radius:99px;background:linear-gradient(180deg,transparent,rgba(148,196,255,.55) 30%,rgba(255,255,255,.85) 50%,rgba(148,196,255,.25) 72%,transparent);transform:rotate(24deg);filter:blur(.4px);animation:dex-claw-swipe 3.6s ease-in-out infinite}
.dex-claw i:nth-child(1){left:calc(50% - 58px)}
.dex-claw i:nth-child(2){left:calc(50% - 38px);animation-delay:.12s;width:9px}
.dex-claw i:nth-child(3){left:calc(50% + 34px);animation-delay:.24s}
.dex-claw i:nth-child(4){left:calc(50% + 54px);animation-delay:.36s;width:6px}
@keyframes dex-claw-swipe{0%,72%,100%{opacity:.35;translate:0 -4%}82%{opacity:1;translate:0 5%}}
@media (prefers-reduced-motion:reduce){.dex-claw i{animation:none;opacity:.4}}

`;
  document.head.append(style);
}

export function renderDexScreenerChart(holder, pair, tokenName, launchPayload = null) {
  ensureDexLogoStyles();
  holder.replaceChildren();
  const resolvedPair = launchPayload?.pair || pair;
  const shell = el('div', { class: 'dex-chart-shell' });
  const copy = el('div', { class: 'dex-chart-copy dex-logo-only' });

  if (!resolvedPair) {
    shell.append(
      copy,
      el('p', { class: 'dex-empty-note' },
        'No verified DexScreener pair available. Ticker-only matching is disabled.'),
    );
    holder.append(shell);
    return;
  }

  const url = pairUrl(resolvedPair);
  const claw = el('span', { class: 'dex-claw', 'aria-hidden': 'true' },
    el('i'), el('i'), el('i'), el('i'));
  copy.append(claw, el('a', {
    class: 'dex-logo-link', href: url, target: '_blank', rel: 'noreferrer',
    'aria-label': `Open ${tokenName} on DEX Screener`, title: 'DEX Screener',
  }, el('img', {
    class: 'dex-logo-img', src: '/assets/img/sources/dexscreener.ico', alt: '',
    width: '52', height: '52', loading: 'lazy', decoding: 'async',
  })));

  const facts = snapshotFacts(resolvedPair);
  const frameWrap = el('div', { class: 'dex-frame-wrap is-deferred' },
    el('div', { class: 'dex-frame-skeleton', 'aria-live': 'polite' },
      (()=>{const d=document.createElement('span');d.innerHTML=logoMatrixMarkup('Preparing exact-pair chart','chart');return d;})(),
    ),
  );

  const loadFrame = () => {
    if (frameWrap.querySelector('iframe')) return;
    frameWrap.classList.remove('is-deferred');
    frameWrap.replaceChildren(el('iframe', {
      class: 'dex-frame',
      src: embedUrl(resolvedPair),
      title: `${tokenName} live DEX chart`,
      loading: 'lazy',
      referrerpolicy: 'no-referrer',
      allowfullscreen: 'true',
    }));
  };
  if (holder._dexObserver) holder._dexObserver.disconnect();
  if ('IntersectionObserver' in window) {
    holder._dexObserver = new IntersectionObserver((entries, observer) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      loadFrame();
    }, { rootMargin: '500px 0px' });
    holder._dexObserver.observe(frameWrap);
  } else {
    loadFrame();
  }

  if (holder._dexThemeHandler) {
    window.removeEventListener('themechange', holder._dexThemeHandler);
  }
  holder._dexThemeHandler = () => {
    const iframe = frameWrap.querySelector('iframe');
    if (iframe) iframe.src = embedUrl(resolvedPair);
  };
  window.addEventListener('themechange', holder._dexThemeHandler);

  shell.append(...[
    copy,
    facts.length
      ? el('div', { class: 'dex-snapshot-grid' },
          ...facts.map(([label, value]) => el('div', {},
            el('span', {}, label),
            el('strong', { class: 'num' }, value),
          )))
      : null,
    frameWrap,
  ].filter(Boolean));
  holder.append(shell);
}
