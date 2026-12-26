/* ============================================================
   chain-brands.js — one table for every chain name and mark.

   Chain names arrive from three different places and in three different
   shapes: hand-written research config ("BNB Chain"), CoinGecko and
   DexScreener platform ids ("binance-smart-chain", "solana"), and DeFiLlama
   slugs. Each renderer used to carry its own partial map, so the same chain
   appeared as "Solana" on one route and "solana" on another, with a logo on
   one and nothing on the other.

   Everything resolves through canonicalChain() here, so a chain added once is
   named and illustrated the same way site-wide.
   ============================================================ */

/* Canonical display name -> official mark. Local brand assets win; chains
   without a local asset use the official chain icon DeFiLlama serves from
   its icons CDN (icons.llamao.fi/icons/chains/rsz_<slug>), each one
   HEAD-verified as a live image on 2026-11-30.
   Six chains the payments table names needed better sources on 2026-11-30:
   the llamao Optimism file serves the wrong artwork entirely (a red
   sparkle, not the OP mark) and its Stellar/Gnosis files are 28px
   thumbnails, so Optimism, Stellar, Polygon and Gnosis use the chains'
   official marks from the TrustWallet asset registry (served via the
   jsDelivr GitHub CDN, byte-identical to the registry files), while Arc
   and Plasma keep their llamao files, whose artwork was visually verified
   as the real marks. */
const LLAMA_CHAIN = 'https://icons.llamao.fi/icons/chains/';
const CHAINS = {
  Ethereum: { logo: '/assets/img/chains/ethereum.png' },
  Solana: { logo: '/assets/img/chains/solana.svg' },
  'BNB Chain': { logo: '/assets/img/chains/bnb.svg' },
  Base: { logo: '/assets/img/chains/base.png' },
  Arbitrum: { logo: '/assets/img/chains/arbitrum.png' },
  Hyperliquid: { logo: '/assets/img/chains/hyperliquid.png' },
  'Robinhood Chain': { logo: '/assets/img/chains/robinhood.png' },
  MegaETH: { logo: '/assets/img/chains/megaeth.png' },
  Monad: { logo: '/assets/img/chains/monad.svg' },
  'X Layer': { logo: '/assets/img/chains/xlayer.png' },
  Dogecoin: { logo: '/assets/img/coins/doge.png' },
  Starknet: { logo: `${LLAMA_CHAIN}rsz_starknet.png` },
  Celestia: { logo: `${LLAMA_CHAIN}rsz_celestia.png` },
  Polygon: { logo: 'https://cdn.jsdelivr.net/gh/trustwallet/assets@master/blockchains/polygon/info/logo.png' },
  Avalanche: { logo: `${LLAMA_CHAIN}rsz_avalanche.jpg` },
  Tron: { logo: `${LLAMA_CHAIN}rsz_tron.jpg` },
  Optimism: { logo: 'https://cdn.jsdelivr.net/gh/trustwallet/assets@master/blockchains/optimism/info/logo.png' },
  Stellar: { logo: 'https://cdn.jsdelivr.net/gh/trustwallet/assets@master/blockchains/stellar/info/logo.png' },
  Gnosis: { logo: 'https://cdn.jsdelivr.net/gh/trustwallet/assets@master/blockchains/xdai/info/logo.png' },
  Arc: { logo: `${LLAMA_CHAIN}rsz_arc.jpg` },
  Plasma: { logo: `${LLAMA_CHAIN}rsz_plasma.jpg` },
  Aster: { logo: `${LLAMA_CHAIN}rsz_aster.jpg` },
  Bitcoin: { logo: `${LLAMA_CHAIN}rsz_bitcoin.jpg` },
  TON: { logo: `${LLAMA_CHAIN}rsz_ton.jpg` },
  Sui: { logo: `${LLAMA_CHAIN}rsz_sui.jpg` },
  Near: { logo: `${LLAMA_CHAIN}rsz_near.jpg` },
  Mantle: { logo: `${LLAMA_CHAIN}rsz_mantle.jpg` },
  Sei: { logo: `${LLAMA_CHAIN}rsz_sei.jpg` },
  Aptos: { logo: `${LLAMA_CHAIN}rsz_aptos.jpg` },
  Cardano: { logo: `${LLAMA_CHAIN}rsz_cardano.jpg` },
  Cronos: { logo: `${LLAMA_CHAIN}rsz_cronos.jpg` },
  'ZKsync Era': { logo: `${LLAMA_CHAIN}rsz_zksync-era.jpg` },
  Unichain: { logo: `${LLAMA_CHAIN}rsz_unichain.jpg` },
  Ink: { logo: `${LLAMA_CHAIN}rsz_ink.jpg` },
  Berachain: { logo: `${LLAMA_CHAIN}rsz_berachain.jpg` },
  Linea: { logo: `${LLAMA_CHAIN}rsz_linea.jpg` },
  Scroll: { logo: `${LLAMA_CHAIN}rsz_scroll.jpg` },
  Sonic: { logo: `${LLAMA_CHAIN}rsz_sonic.jpg` },
  'World Chain': { logo: `${LLAMA_CHAIN}rsz_world-chain.jpg` },
  Kaia: { logo: `${LLAMA_CHAIN}rsz_kaia.jpg` },
  Injective: { logo: `${LLAMA_CHAIN}rsz_injective.jpg` },
  Hedera: { logo: `${LLAMA_CHAIN}rsz_hedera.jpg` },
  Flare: { logo: `${LLAMA_CHAIN}rsz_flare.jpg` },
  Kadena: { logo: `${LLAMA_CHAIN}rsz_kadena.jpg` },
  WAX: { logo: `${LLAMA_CHAIN}rsz_wax.jpg` },
  /* Own-chain memecoins: the chain mark is the coin's own mark, using the
     same CoinGecko image the Cases dataset already carries for the coin.
     Both the bare name (icon lookup after the qualifier is stripped) and
     the qualified dataset spelling resolve, so the filter label keeps its
     "(own chain)" qualifier while the row still wears a real logo. */
  Monacoin: { logo: 'https://coin-images.coingecko.com/coins/images/99/large/monacoin.png?1696501481' },
  'Monacoin (own chain)': { logo: 'https://coin-images.coingecko.com/coins/images/99/large/monacoin.png?1696501481' },
  Reddcoin: { logo: 'https://coin-images.coingecko.com/coins/images/40/large/redd_logo.png?1696501440' },
  'Reddcoin (own chain)': { logo: 'https://coin-images.coingecko.com/coins/images/40/large/redd_logo.png?1696501440' },
  Potcoin: { logo: 'https://coin-images.coingecko.com/coins/images/51/large/potcoin.png?1696501447' },
  'Potcoin (own chain)': { logo: 'https://coin-images.coingecko.com/coins/images/51/large/potcoin.png?1696501447' },
  Vertcoin: { logo: 'https://coin-images.coingecko.com/coins/images/18/large/vertcoin-logo-2018.png?1696501422' },
  'Vertcoin (own chain)': { logo: 'https://coin-images.coingecko.com/coins/images/18/large/vertcoin-logo-2018.png?1696501422' },
  Luckycoin: { logo: 'https://coin-images.coingecko.com/coins/images/207/large/luckycoin.png?1696501576' },
  'Luckycoin (own chain)': { logo: 'https://coin-images.coingecko.com/coins/images/207/large/luckycoin.png?1696501576' },
  Bellscoin: { logo: 'https://coin-images.coingecko.com/coins/images/33822/large/IMG_6067.jpeg?1703118812' },
  'Bellscoin (own chain)': { logo: 'https://coin-images.coingecko.com/coins/images/33822/large/IMG_6067.jpeg?1703118812' },
  'Bitcoin-era': { logo: '/assets/img/coins/doge.png' },
  'Bitcoin-era (own chain)': { logo: '/assets/img/coins/doge.png' },
};

/* Every spelling seen in the wild, lower-cased, mapped to the canonical name. */
const ALIASES = new Map(Object.entries({
  eth: 'Ethereum',
  ethereum: 'Ethereum',
  'ethereum-mainnet': 'Ethereum',
  erc20: 'Ethereum',
  sol: 'Solana',
  solana: 'Solana',
  bsc: 'BNB Chain',
  bnb: 'BNB Chain',
  'bnb-chain': 'BNB Chain',
  binancecoin: 'BNB Chain',
  'binance-smart-chain': 'BNB Chain',
  base: 'Base',
  arbitrum: 'Arbitrum',
  'arbitrum-one': 'Arbitrum',
  hyperliquid: 'Hyperliquid',
  'hyperliquid-l1': 'Hyperliquid',
  hyperevm: 'Hyperliquid',
  robinhood: 'Robinhood Chain',
  'robinhood-chain': 'Robinhood Chain',
  megaeth: 'MegaETH',
  monad: 'Monad',
  xlayer: 'X Layer',
  'x-layer': 'X Layer',
  doge: 'Dogecoin',
  dogecoin: 'Dogecoin',
  starknet: 'Starknet',
  celestia: 'Celestia',
  'arbitrum one': 'Arbitrum',
  'hyperliquid l1': 'Hyperliquid',
  'op mainnet': 'Optimism',
  opmainnet: 'Optimism',
  optimism: 'Optimism',
  polygon: 'Polygon',
  matic: 'Polygon',
  avalanche: 'Avalanche',
  avax: 'Avalanche',
  tron: 'Tron',
  stellar: 'Stellar',
  gnosis: 'Gnosis',
  xdai: 'Gnosis',
  arc: 'Arc',
  plasma: 'Plasma',
  aster: 'Aster',
  bitcoin: 'Bitcoin',
  btc: 'Bitcoin',
  ton: 'TON',
  'the open network': 'TON',
  sui: 'Sui',
  near: 'Near',
  mantle: 'Mantle',
  sei: 'Sei',
  aptos: 'Aptos',
  cardano: 'Cardano',
  ada: 'Cardano',
  cronos: 'Cronos',
  zksync: 'ZKsync Era',
  'zksync era': 'ZKsync Era',
  unichain: 'Unichain',
  ink: 'Ink',
  berachain: 'Berachain',
  linea: 'Linea',
  scroll: 'Scroll',
  sonic: 'Sonic',
  'world chain': 'World Chain',
  worldchain: 'World Chain',
  kaia: 'Kaia',
  injective: 'Injective',
  hedera: 'Hedera',
  flare: 'Flare',
  kadena: 'Kadena',
  wax: 'WAX',
  monacoin: 'Monacoin',
  reddcoin: 'Reddcoin',
  potcoin: 'Potcoin',
  vertcoin: 'Vertcoin',
  luckycoin: 'Luckycoin',
  bellscoin: 'Bellscoin',
}));

/* A chain this table has never seen still gets a readable label rather than a
   raw slug: "some-new-chain" becomes "Some New Chain". */
function titleCase(value) {
  return String(value)
    .replace(/[-_]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => (word.length <= 3 && word === word.toUpperCase()
      ? word
      : word[0].toUpperCase() + word.slice(1).toLowerCase()))
    .join(' ');
}

export function canonicalChain(raw) {
  const key = String(raw ?? '').trim();
  if (!key) return { name: null, logo: null, known: false };
  const canonical = ALIASES.get(key.toLowerCase()) || (CHAINS[key] ? key : null);
  if (canonical) return { name: canonical, logo: CHAINS[canonical].logo, known: true };
  return { name: titleCase(key), logo: null, known: false };
}

/** Compact badge label: names longer than 10 characters drop a trailing
 * " Chain" (Robinhood Chain -> Robinhood); short names keep it (BNB Chain). */
export function chainShortLabel(raw) {
  const name = canonicalChain(raw).name;
  if (!name) return null;
  return name.length > 10 && name.endsWith(' Chain') ? name.slice(0, -6) : name;
}

/** Display name only — capitalised, never a raw lower-case slug. */
export function chainLabel(raw, fallback = 'Unavailable') {
  return canonicalChain(raw).name || fallback;
}

/**
 * Logo + capitalised name as one inline unit.
 * A chain with no stored mark renders the name alone rather than a broken
 * image or an empty box.
 */
export function chainBadge(raw, { size = 18, className = '' } = {}) {
  const chain = canonicalChain(raw);
  const node = document.createElement('span');
  node.className = `chain-badge${className ? ` ${className}` : ''}`;
  if (!chain.name) {
    node.textContent = 'Unavailable';
    node.classList.add('is-unknown');
    return node;
  }
  if (chain.logo) {
    const img = document.createElement('img');
    img.className = 'chain-badge-logo';
    img.src = chain.logo;
    img.alt = '';
    img.width = size;
    img.height = size;
    img.loading = 'lazy';
    img.decoding = 'async';
    /* A chain whose art fails to load falls back to the name, which is the
       information that actually matters. */
    img.addEventListener('error', () => img.remove(), { once: true });
    node.append(img);
  }
  node.title = chain.name;
  node.append(Object.assign(document.createElement('span'), {
    className: 'chain-badge-name',
    textContent: chainShortLabel(chain.name),
  }));
  return node;
}

/** Several chains as one list, for tokens deployed on more than one network. */
export function chainBadges(list = [], options) {
  const node = document.createElement('span');
  node.className = 'chain-badge-set';
  const names = [...new Set(list.map((entry) => chainLabel(entry, '')).filter(Boolean))];
  if (!names.length) {
    node.textContent = 'Unavailable';
    return node;
  }
  names.forEach((name) => node.append(chainBadge(name, options)));
  return node;
}
