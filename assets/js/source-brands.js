import { el } from './utils.js';

/* Publisher / media marks: the official site's own favicon (same pattern
   the founder timeline and case timelines already use), so every source
   link carries its publisher's icon — CoinDesk, Decrypt, The Block and
   the rest — not just the handful with a bundled local asset. */
const favicon = (domain) => `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
const publisher = (domain, name) => ({
  test: (host) => host === domain || host.endsWith(`.${domain}`),
  name,
  logo: favicon(domain),
});

const BRANDS = [
  { test: (host) => host === 'defillama.com' || host.endsWith('.defillama.com'), name: 'DeFiLlama', logo: '/assets/img/sources/defillama.ico' },
  { test: (host) => host === 'dexscreener.com' || host.endsWith('.dexscreener.com'), name: 'DEX Screener', logo: '/assets/img/sources/dexscreener.ico' },
  { test: (host) => host === 'ansem.io' || host.endsWith('.ansem.io'), name: 'Ansem.io', logo: '/assets/img/platforms/ansem.ico' },
  { test: (host) => host === 'x.com' || host.endsWith('.x.com'), name: 'X', logo: '/assets/img/sources/x.svg', lightAsset: true },
  { test: (host) => host === 'opensea.io' || host.endsWith('.opensea.io'), name: 'OpenSea', logo: '/assets/img/sources/opensea.svg' },
  { test: (host) => host.includes('coingecko.com'), name: 'CoinGecko', logo: '/assets/img/sources/coingecko.svg' },
  { test: (host) => host.includes('coinpaprika.com'), name: 'CoinPaprika', logo: '/assets/img/sources/coinpaprika.png' },
  { test: (host) => host.includes('naturalearthdata.com'), name: 'Natural Earth', logo: '/assets/img/sources/natural-earth.png' },
  { test: (host) => host.includes('flagpedia.net') || host.includes('flagcdn.com'), name: 'Flagpedia', logo: '/assets/img/sources/flagpedia.png' },
  { test: (host) => host.includes('finance.yahoo.com'), name: 'Yahoo Finance', logo: '/assets/img/sources/yahoo.ico' },
  { test: (host) => host.includes('coinmarketcap.com'), name: 'CoinMarketCap', logo: '/assets/img/sources/coinmarketcap.ico' },
  { test: (host) => host.includes('cointelegraph.com'), name: 'Cointelegraph', logo: '/assets/img/sources/cointelegraph.svg' },
  { test: (host) => host.includes('geckoterminal.com'), name: 'GeckoTerminal', logo: '/assets/img/sources/geckoterminal.png' },
  { test: (host) => host.includes('cryptobriefing.com'), name: 'Crypto Briefing', logo: '/assets/img/sources/crypto-briefing.png', wide: true, mono: true },
  { test: (host) => host.includes('cryptotimes.io'), name: 'Crypto Times', logo: '/assets/img/sources/crypto-times.svg', wide: true, mono: true },
  { test: (host) => host.includes('kcex.com'), name: 'KCEX', logo: '/assets/img/sources/kcex.png' },
  { test: (host) => host.includes('mexc.com'), name: 'MEXC', logo: '/assets/img/sources/mexc.png' },
  { test: (host) => host.includes('coindesk.com'), name: 'CoinDesk', logo: '/assets/img/sources/coindesk.svg' },
  { test: (host) => host.includes('blockstreammedia.com'), name: 'Blockstream Media', logo: '/assets/img/sources/blockstream-media.png' },
  { test: (host) => host.includes('phemex.com'), name: 'Phemex', logo: '/assets/img/sources/phemex.png' },
  { test: (host) => host.includes('stonkbrokers.cash'), name: 'StonkBrokers', logo: '/assets/img/nft/stonkbrokers.png' },
  { test: (host) => host.includes('mancers.xyz'), name: 'Mancers', logo: '/assets/img/nft/mancers.png' },
  { test: (host) => host.includes('trololol.io'), name: 'TROLL', logo: '/assets/img/coins/troll.png' },
  { test: (host) => host.includes('etherscan.io'), name: 'Etherscan', logo: '/assets/img/sources/etherscan.ico' },
  { test: (host) => host.includes('bscscan.com'), name: 'BscScan', logo: '/assets/img/sources/bscscan.ico' },
  { test: (host) => host.includes('solscan.io'), name: 'Solscan', logo: '/assets/img/sources/solscan.ico' },
  { test: (host) => host.includes('blockchair.com'), name: 'Blockchair', logo: '/assets/img/sources/blockchair.ico' },
  publisher('decrypt.co', 'Decrypt'),
  publisher('theblock.co', 'The Block'),
  publisher('dlnews.com', 'DL News'),
  publisher('odaily.news', 'Odaily'),
  publisher('bloomberg.com', 'Bloomberg'),
  publisher('reuters.com', 'Reuters'),
  publisher('forbes.com', 'Forbes'),
  publisher('ft.com', 'Financial Times'),
  publisher('blockworks.co', 'Blockworks'),
  publisher('cryptoslate.com', 'CryptoSlate'),
  publisher('beincrypto.com', 'BeInCrypto'),
  publisher('u.today', 'U.Today'),
  publisher('ambcrypto.com', 'AMBCrypto'),
  publisher('cryptopotato.com', 'CryptoPotato'),
  publisher('bitcoinmagazine.com', 'Bitcoin Magazine'),
  publisher('thedefiant.io', 'The Defiant'),
  publisher('bankless.com', 'Bankless'),
  publisher('messari.io', 'Messari'),
  publisher('cryptorank.io', 'CryptoRank'),
  publisher('coinranking.com', 'Coinranking'),
  publisher('cryptonews.net', 'CryptoNews'),
  publisher('sec.gov', 'SEC'),
  publisher('binance.com', 'Binance'),
  publisher('coinbase.com', 'Coinbase'),
  publisher('okx.com', 'OKX'),
  publisher('kraken.com', 'Kraken'),
  publisher('hyperliquid.xyz', 'Hyperliquid'),
  publisher('bybit.com', 'Bybit'),
  publisher('bitget.com', 'Bitget'),
  publisher('kucoin.com', 'KuCoin'),
  publisher('gate.io', 'Gate.io'),
  publisher('htx.com', 'HTX'),
  publisher('tradingview.com', 'TradingView'),
  publisher('phantom.com', 'Phantom'),
  publisher('uniswap.org', 'Uniswap'),
  publisher('pancakeswap.finance', 'PancakeSwap'),
  publisher('raydium.io', 'Raydium'),
  publisher('jup.ag', 'Jupiter'),
  publisher('paymentscan.xyz', 'Paymentscan'),
  publisher('dune.com', 'Dune'),
  publisher('nansen.ai', 'Nansen'),
  publisher('arkhamintelligence.com', 'Arkham'),
  publisher('glassnode.com', 'Glassnode'),
  publisher('github.com', 'GitHub'),
  publisher('wikipedia.org', 'Wikipedia'),
  { test: (host) => host.includes('robinhoodchain.blockscout.com'), name: 'Robinhood Chain explorer', logo: '/assets/img/chains/robinhood.png' },
];

export function sourceBrand(url, fallback = {}) {
  let host = '';
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return fallback;
  }
  const known = BRANDS.find((brand) => brand.test(host));
  if (known) return { ...known, ...fallback };
  /* Unknown publisher: its own domain favicon is still its icon, so no
     source link is left icon-less. If the favicon 404s the wrap hides
     itself (see sourceLogo) and the label stands alone. */
  return { name: host.replace(/^www\./, ''), logo: favicon(host), ...fallback };
}

export function sourceLogo(url, fallback = {}) {
  const brand = sourceBrand(url, fallback);
  if (!brand.logo) return null;
  return el('span', {
    class: `source-logo-wrap${brand.wide ? ' is-wide' : ''}${brand.mono ? ' is-mono' : ''}${brand.lightAsset ? ' is-light-asset' : ''}`,
    'aria-hidden': 'true',
  }, el('img', {
    class: 'source-logo',
    src: brand.logo,
    alt: '',
    width: brand.wide ? '36' : '24',
    height: '24',
    loading: 'lazy',
    onerror: (event) => {
      event.currentTarget.closest('.source-logo-wrap')?.setAttribute('hidden', '');
    },
  }));
}

function cleanSourceLabel(value, fallback = 'Source') {
  const cleaned = String(value || '')
    .replace(/\bofficial\b/gi, '')
    .replace(/[↗→]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^[·|:\-\s]+|[·|:\-\s]+$/g, '')
    .trim();
  return cleaned || fallback;
}

export function brandedSourceLink({
  label,
  url,
  note = '',
  logo = '',
  className = 'source-link',
  disabled = false,
}) {
  const brand = sourceBrand(url, logo ? { logo } : {});
  const mark = sourceLogo(url, logo ? { logo } : {});
  const cleanLabel = cleanSourceLabel(label, brand.name || 'Source');
  const cleanNote = cleanSourceLabel(note, '');
  /* Without a brand mark the link drops the logo column entirely, otherwise
     the copy would be laid into the 34px slot and truncate to nothing. */
  const linkClass = mark ? className : `${className} has-no-logo`;
  const content = [
    mark,
    el('span', { class: 'source-copy' },
      el('strong', {}, cleanLabel),
      cleanNote ? el('small', {}, cleanNote) : null,
    ),
  ];
  if (disabled || !url) {
    return el('span', {
      class: `${linkClass} is-disabled`,
      'aria-disabled': 'true',
      title: cleanNote || 'Source unavailable',
    }, ...content);
  }
  return el('a', {
    class: linkClass,
    href: url,
    target: '_blank',
    rel: 'noreferrer',
    'aria-label': cleanLabel.toLowerCase() === String(brand.name || '').toLowerCase()
      ? cleanLabel
      : `${cleanLabel} (${brand.name || new URL(url).hostname})`,
  }, ...content);
}

export function hydrateSourceLinks(root = document) {
  root.querySelectorAll('.source-link.source-only[href], .source-button[href]').forEach((link) => {
    if (!link.querySelector('.source-copy')) {
      link.textContent = cleanSourceLabel(link.textContent, sourceBrand(link.href).name || 'Source');
    }
    if (link.querySelector('.source-logo-wrap')) return;
    const logo = sourceLogo(link.href);
    if (!logo) return;
    link.classList.add('is-branded-source');
    link.prepend(logo);
  });
}

/* Icon for a publisher named in plain text (chart source footers such as
   "Source: Binance"), matched against the same brand table by name. */
export function publisherIcon(name) {
  const wanted = String(name || '').trim().toLowerCase();
  if (!wanted) return null;
  const brand = BRANDS.find((entry) => entry.name.toLowerCase() === wanted);
  if (!brand?.logo) return null;
  return el('img', {
    class: 'chart-source-logo publisher-icon',
    src: brand.logo,
    alt: '',
    width: '16',
    height: '16',
    loading: 'lazy',
    decoding: 'async',
    onerror: (event) => event.currentTarget.remove(),
  });
}
