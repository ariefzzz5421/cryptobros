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
.dex-panel{background:transparent!important;border:0!important;border-radius:0;box-shadow:none!important;padding:0!important}
.dex-chart-shell{background:transparent!important;border:0!important;box-shadow:none!important}
.dex-chart-copy.dex-logo-only{display:flex;justify-content:center;padding:6px 0 14px;background:transparent;border:0;box-shadow:none}
.dex-logo-link{display:grid;place-items:center;width:64px;height:64px;background:transparent;border:0;border-radius:0;box-shadow:none;transition:transform .18s ease}
.dex-logo-link:hover,.dex-logo-link:focus-visible{transform:scale(1.05)}
.dex-logo-img{width:56px;height:56px;object-fit:contain;background:transparent;border:0}
:root[data-theme="light"] .dex-logo-img{filter:invert(1)}
.dex-snapshot-grid{border:1px solid var(--border);border-radius:var(--radius,12px);overflow:hidden}
@media (prefers-reduced-motion:reduce){.dex-logo-link{transition:none}}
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
  copy.append(el('a', {
    class: 'dex-logo-link', href: url, target: '_blank', rel: 'noreferrer',
    'aria-label': `Open ${tokenName} on DEX Screener`, title: 'DEX Screener',
  }, el('img', {
    class: 'dex-logo-img', src: '/assets/img/sources/dexscreener-white.svg', alt: '',
    width: '56', height: '56', loading: 'lazy', decoding: 'async',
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
