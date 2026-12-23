/* Market data service shared by Vercel Functions and the Sites worker.
   Upstream refresh is controlled here; the UI only polls this same-origin API. */

import { LAUNCHPAD_DEFINITIONS } from './launchpad-config.mjs';
import {
  PLATFORM_TO_DEX_CHAIN,
  buildCoinDirectory,
  calculateMarketCapComparison,
  chooseDexPair,
  enrichMarketCoins,
  pairMatchesContract,
  rankVerifiedLaunches,
  resolveCoinIdentity,
} from './token-utils.mjs';

const CG = 'https://api.coingecko.com/api/v3';
const YAHOO = 'https://query1.finance.yahoo.com/v8/finance/chart';
const HYPERLIQUID_INFO = 'https://api.hyperliquid.xyz/info';
const DEX = 'https://api.dexscreener.com';
const GECKO_TERMINAL = 'https://api.geckoterminal.com/api/v2';
const OPENSEA = 'https://opensea.io/collection';
/* Keyed OpenSea V2 access lives in its own module so the API key never travels
   with anything a browser can import. When no key is configured every call
   returns { available: false } and the NFT routes fall back to the sourced
   static research plus CoinGecko floors. */
import * as openSea from './providers/opensea.mjs';
const cache = new Map();
const inflight = new Map();

const TTL = {
  overview: 30_000,
  ticker: 10_000,
  history: 60 * 60 * 1000,
  sentiment: 60_000,
  meme2026: 60_000,
  caseWeekly: 6 * 60 * 60 * 1000,
  dexLaunch: 30_000,
  dexPair: 15 * 60_000,
  dexCandle: 24 * 60 * 60_000,
  tokenDirectory: 15 * 60_000,
  tokenSnapshot: 20_000,
  launchpads: 10 * 60_000,
  launchpadToken: 5 * 60_000,
  nftFloors: 5 * 60_000,
};

/* Research set for the NFT route. Each entry lists the CoinGecko NFT ids to
   try in order; a collection that no upstream id resolves is reported as
   unavailable rather than filled with an estimate. */
const NFT_COLLECTIONS = [
  { slug: 'cryptopunks', ids: ['cryptopunks'], openSeaSlug: 'cryptopunks' },
  { slug: 'bored-ape-yacht-club', ids: ['bored-ape-yacht-club'], openSeaSlug: 'boredapeyachtclub' },
  { slug: 'pudgy-penguins', ids: ['pudgy-penguins'], openSeaSlug: 'pudgypenguins' },
  { slug: 'azuki', ids: ['azuki'], openSeaSlug: 'azuki' },
  { slug: 'moonbirds', ids: ['proof-moonbirds', 'moonbirds'], openSeaSlug: 'proof-moonbirds' },
  { slug: 'fidenza', ids: ['fidenza-by-tyler-hobbs', 'fidenza'], openSeaSlug: 'fidenza-by-tyler-hobbs' },
  { slug: 'doodles', ids: ['doodles-official', 'doodles'], openSeaSlug: 'doodles-official' },
  { slug: 'clonex', ids: ['clone-x-x-takashi-murakami', 'clone-x', 'clonex'], openSeaSlug: 'clonex' },
  { slug: 'milady-maker', ids: ['milady-maker', 'milady'], openSeaSlug: 'milady-maker' },
  { slug: 'stonkbrokers', ids: ['stonkbrokers-434284142', 'stonkbrokers'], openSeaSlug: 'stonkbrokers' },
  { slug: 'mancers', ids: ['mancers-hyperevm', 'mancers'], openSeaSlug: 'mancers' },
  { slug: 'pyopyopyopyo', ids: ['py0py0py0py0', 'pyopyopyopyo'], openSeaSlug: 'pyopyopyopyo' },
  { slug: 'robinhood-minis', ids: [], openSeaSlug: 'robinhood-minis' },
  { slug: '8skullz', ids: ['8skullz'], openSeaSlug: '8skullz' },
];

/* `kind` separates the two things this tape carries. A crypto row is priced by
   CoinGecko with a Yahoo fallback; an index row has no CoinGecko id at all and
   is quoted in points rather than dollars, so the client must not format it as
   a currency. */
const TICKER_ASSETS = [
  { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin', kind: 'crypto', yahoo: 'BTC-USD', yahooName: /bitcoin/i },
  { id: 'ethereum', symbol: 'ETH', name: 'Ethereum', kind: 'crypto', yahoo: 'ETH-USD', yahooName: /ethereum/i },
  { id: 'solana', symbol: 'SOL', name: 'Solana', kind: 'crypto', yahoo: 'SOL-USD', yahooName: /solana/i },
  { id: 'binancecoin', symbol: 'BNB', name: 'BNB', kind: 'crypto', yahoo: 'BNB-USD', yahooName: /bnb|binance/i },
  { id: 'hyperliquid', symbol: 'HYPE', name: 'Hyperliquid', kind: 'crypto', officialFallback: 'hyperliquid' },
  { id: 'zcash', symbol: 'ZEC', name: 'Zcash', kind: 'crypto', yahoo: 'ZEC-USD', yahooName: /zcash/i },
  {
    id: 'sp500',
    symbol: 'S&P 500',
    name: 'S&P 500 index',
    kind: 'index',
    unit: 'points',
    indexOnly: true,
    yahoo: '^GSPC',
    yahooName: /s&p 500|gspc/i,
  },
];

/* CoinGecko's markets endpoint only knows the crypto rows; asking it for
   `sp500` would return nothing and waste a slot in the id list. */
const TICKER_COINGECKO_IDS = TICKER_ASSETS.filter((asset) => !asset.indexOnly).map((asset) => asset.id);

const DEX_PAIRS = {
  'shiba-inu': { chain: 'ethereum', pairAddress: '0xCF6dAAB95c476106ECa715D48DE4b13287ffDEAa' },
  pepe: { chain: 'ethereum', pairAddress: '0xA43fe16908251ee70EF74718545e4FE6C5cCEc9f' },
  dogwifcoin: { chain: 'solana', pairAddress: 'EP2ib6dYdEeqD8MfE2ezHCxX3kP3K2eLKkirfPm5eyMx' },
  bonk: { chain: 'solana', pairAddress: '3UwfrdLTpAjxTRni1boc5HUWe6hzc4HgE5yLdvEp2Noc' },
  'official-trump': { chain: 'solana', pairAddress: '9d9mb8kooFfaD3SctgZtkxQypkshx6ezhbKio89ixyy2' },
  floki: { chain: 'ethereum', pairAddress: '0xca7c2771D248dCBe09EABE0CE57A62e18dA178c0' },
  'pudgy-penguins': { chain: 'solana', pairAddress: 'DdMA1cHcHEqYfttc1z1sJEY978CcU1pyjNuTWTNmdvzU' },
  'the-white-whale': { chain: 'solana', pairAddress: '4qxSqMh6iEdbdvtMp8r5MK2psAGKNk57PfGeVo2VhczQ' },
  'nietzschean-penguin': { chain: 'solana', pairAddress: 'DRAf8QxQY86h7yeHdo9GytXAF6GoTTT8oZjknwXV6dCS' },
  'the-black-bull': { chain: 'solana', pairAddress: 'FnzKY6x7entQ1eR3D225dQyT7ybfka4PskBMQhb8L3CC' },
  'cash-cat': { chain: 'robinhood', pairAddress: '0xA70fc67C9F69da90B63a0e4C05D229954574E313' },
  troll: { chain: 'solana', pairAddress: '4w2cysotX6czaUGmmWg13hDpY4QEMG2CzeKYEQyK9Ama' },
};

const GECKO_NETWORKS = {
  ethereum: 'eth',
  solana: 'solana',
  bsc: 'bsc',
  base: 'base',
  arbitrum: 'arbitrum',
  polygon: 'polygon_pos',
  avalanche: 'avax',
  optimism: 'optimism',
};

const PLATFORMS = [
  { id: 'pumpfun', name: 'Pump.fun', slug: 'pump.fun', category: 'Launchpad', logo: '/assets/img/platforms/pump.fun.webp' },
  { id: 'fomo', name: 'Fomo', slug: 'fomo-wallet', category: 'Wallet spot', logo: '/assets/img/platforms/fomo-wallet.webp' },
  { id: 'gmgn', name: 'GMGN', slug: 'gmgn', category: 'Trading bot', logo: '/assets/img/platforms/gmgn.webp' },
  { id: 'pons', name: 'Pons Launchpad', slug: 'pons', category: 'Launchpad', logo: '/assets/img/platforms/pons.webp' },
  { id: 'virtuals', name: 'Virtuals Protocol', slug: 'virtuals-protocol', category: 'AI-agent launchpad', logo: '/assets/img/platforms/virtuals-protocol.webp' },
];

const MEME_IDS = new Map(Object.entries({
  DOGE: 'dogecoin',
  SHIB: 'shiba-inu',
  PEPE: 'pepe',
  PUMP: 'pump-fun',
  PENGU: 'pudgy-penguins',
  TRUMP: 'official-trump',
  SPX: 'spx6900',
  BONK: 'bonk',
  FLOKI: 'floki',
  WIF: 'dogwifcoin',
  FARTCOIN: 'fartcoin',
  BRETT: 'based-brett',
  MOG: 'mog-coin',
  TOSHI: 'toshi',
  BABYDOGE: 'baby-doge-coin',
  POPCAT: 'popcat',
  TURBO: 'turbo',
  PNUT: 'peanut-the-squirrel',
  BOME: 'book-of-meme',
  MEW: 'cat-in-a-dogs-world',
  NEIRO: 'first-neiro-on-ethereum',
  GIGA: 'gigachad-2',
  COQ: 'coq-inu',
  PONKE: 'ponke',
  MELANIA: 'melania-meme',
  DEGEN: 'degen-base',
}));

const EXCHANGE_COUNTRIES = {
  bitget: 'Seychelles',
  binance: 'Cayman Islands',
  okx: 'Seychelles',
  bybit: 'British Virgin Islands',
  gateio: 'Cayman Islands',
  gate: 'Cayman Islands',
  mexc: 'Seychelles',
  kucoin: 'Seychelles',
  huobi: 'Seychelles',
  htx: 'Seychelles',
  coinbase: 'United States',
  kraken: 'United States',
  upbit: 'South Korea',
  bitfinex: 'British Virgin Islands',
  whitebit: 'Lithuania',
  gemini: 'United States',
  bitstamp: 'Luxembourg',
  crypto_com: 'Cayman Islands',
  cryptocom: 'Cayman Islands',
  lbank: 'British Virgin Islands',
  bithumb: 'South Korea',
  bitmart: 'Cayman Islands',
  phemex: 'British Virgin Islands',
  coinex: 'Samoa',
  deribit: 'Panama',
  indodax: 'Indonesia',
  tokocrypto: 'Indonesia',
};

const CHAIN_META = {
  Solana: { logo: '/assets/img/chains/solana.png', sourceUrl: 'https://solana.com/branding' },
  BSC: { logo: '/assets/img/chains/bnb.svg', sourceUrl: 'https://www.bnbchain.org/en/brand-guidelines' },
  'BNB Chain': { logo: '/assets/img/chains/bnb.svg', sourceUrl: 'https://www.bnbchain.org/en/brand-guidelines' },
  'Robinhood Chain': { logo: '/assets/img/chains/robinhood.png', sourceUrl: 'https://robinhood.com/us/en/about/brand/' },
  Base: { logo: '/assets/img/chains/base.png', sourceUrl: 'https://www.base.org/brand-kit' },
  Ethereum: { logo: '/assets/img/chains/ethereum.png', sourceUrl: 'https://ethereum.org/en/assets/' },
  Monad: { logo: '/assets/img/chains/monad.svg', sourceUrl: 'https://www.monad.xyz/' },
  'Hyperliquid L1': { logo: '/assets/img/chains/hyperliquid.png', sourceUrl: 'https://hyperfoundation.org/' },
  Hyperliquid: { logo: '/assets/img/chains/hyperliquid.png', sourceUrl: 'https://hyperfoundation.org/' },
  MegaETH: { logo: '/assets/img/chains/megaeth.svg', sourceUrl: 'https://www.megaeth.com/brand-kit' },
};

const MEME_2026_EVENTS = [
  {
    id: 'the-white-whale',
    name: 'The White Whale',
    symbol: 'WHITEWHALE',
    chain: 'Solana',
    launchAt: '2025-10-13',
    crossedAt: '2026-01-07',
    launchCohort: 'Prior launch · crossed in 2026',
    documentedPeak: 200_000_000,
    contract: 'a3W4qutoEJA4232T2gwZUfgYJTetr96pU4SJMwppump',
    creator: 'Anonymous original deployer; later community takeover',
    explorer: 'https://solscan.io/token/a3W4qutoEJA4232T2gwZUfgYJTetr96pU4SJMwppump',
    officialX: 'https://x.com/WhiteWhaleMeme',
    coingecko: 'https://www.coingecko.com/en/coins/the-white-whale',
    note: 'Launched in 2025, but the documented $100M threshold event occurred on January 7, 2026.',
    evidence: [
      { label: 'Crypto Briefing · $100M event', url: 'https://cryptobriefing.com/whitewhale-memecoin-hits-100mn-with-50x-gains/' },
      { label: 'CoinGecko market record', url: 'https://www.coingecko.com/en/coins/the-white-whale' },
    ],
  },
  {
    id: 'nietzschean-penguin',
    name: 'Nietzschean Penguin',
    symbol: 'PENGUIN',
    chain: 'Solana',
    launchAt: '2026-01-17',
    crossedAt: '2026-01-24',
    launchCohort: '2026 launch',
    documentedPeak: 160_000_000,
    contract: '8Jx8AAHj86wbQgUTjGuj6GTTL5Ps3cqxKRTvpaJApump',
    creator: 'Anonymous Pump.fun deployer; community-led token',
    explorer: 'https://solscan.io/token/8Jx8AAHj86wbQgUTjGuj6GTTL5Ps3cqxKRTvpaJApump',
    officialX: null,
    socialNote: 'No single verified issuer account found; community-run.',
    coingecko: 'https://www.coingecko.com/en/coins/nietzschean-penguin',
    note: 'The market record reached an approximately $160M peak at the January 24 price high; no single verified issuer account was found.',
    evidence: [
      { label: 'CoinMarketCap Academy · breakout', url: 'https://coinmarketcap.com/academy/article/meme-coin-news-meme-coin-volumes-hit-2026-high-as-penguin-meme-sparks-breakout-and-more' },
      { label: 'KCEX contract listing', url: 'https://www.kcex.com/support/articles/43234799829400' },
    ],
  },
  {
    id: 'the-black-bull',
    name: 'The Black Bull',
    symbol: 'ANSEM',
    chain: 'Solana',
    launchAt: '2026-06-16',
    crossedAt: '2026-06-29',
    launchCohort: '2026 launch',
    documentedPeak: 185_000_000,
    contract: '9cRCn9rGT8V2imeM2BaKs13yhMEais3ruM3rPvTGpump',
    creator: 'Anonymous deployer; community tribute to Ansem',
    explorer: 'https://solscan.io/token/9cRCn9rGT8V2imeM2BaKs13yhMEais3ruM3rPvTGpump',
    officialX: 'https://x.com/blknoiz06',
    socialLabel: 'Ansem · referenced public account',
    coingecko: 'https://www.coingecko.com/en/coins/the-black-bull',
    note: 'A community-created tribute token. The linked X account is the referenced person, not proof that he deployed the contract.',
    evidence: [
      { label: 'Crypto Times · $125M event', url: 'https://www.cryptotimes.io/2026/06/29/inside-the-ansem-memecoin-surge-community-spirit-or-concentrated-control/' },
      { label: 'MEXC contract listing', url: 'https://www.mexc.co/en-NG/announcements/article/first-in-market-17827791536536' },
    ],
  },
  {
    id: 'cash-cat',
    name: 'Cash Cat',
    symbol: 'CASHCAT',
    chain: 'Robinhood Chain',
    launchAt: '2026-07-02',
    crossedAt: '2026-07-08',
    launchCohort: '2026 launch',
    documentedPeak: 156_000_000,
    contract: '0x020bfC650A365f8BB26819deAAbF3E21291018b4',
    creator: 'Anonymous deployer; not affiliated with Robinhood',
    explorer: 'https://robinhoodchain.blockscout.com/token/0x020bfC650A365f8BB26819deAAbF3E21291018b4',
    officialX: 'https://x.com/cashcat_token',
    coingecko: 'https://www.coingecko.com/en/coins/cash-cat',
    note: 'An independently created Robinhood Chain memecoin. Its use of the network does not imply Robinhood affiliation.',
    evidence: [
      { label: 'CoinDesk · Robinhood Chain memecoins', url: 'https://www.coindesk.com/tech/2026/07/13/robinhood-built-a-blockchain-for-tokenized-stocks-memecoins-took-over' },
      { label: 'Blockstream Media · $156M peak', url: 'https://blockstreammedia.com/2026/07/17/what-is-cashcat-robinhood-chains-memecoin/' },
    ],
  },
  {
    id: 'troll',
    marketId: 'troll-2',
    name: 'TROLL',
    symbol: 'TROLL',
    chain: 'Solana',
    launchAt: '2025-04-20',
    crossedAt: '2026-05-10',
    launchCohort: 'Prior launch · recrossed in 2026',
    documentedPeak: 100_000_000,
    contract: '5UUH9RTDiSpq6HKS6bp4NdU9PNJpXRXuiw6ShBTBhgH2',
    creator: 'Anonymous deployer; community-led token',
    explorer: 'https://solscan.io/token/5UUH9RTDiSpq6HKS6bp4NdU9PNJpXRXuiw6ShBTBhgH2',
    officialX: 'https://x.com/trololol_io',
    coingecko: 'https://www.coingecko.com/en/coins/troll-2',
    note: 'TROLL first exceeded $100M before 2026. This record is the sourced May 2026 recross, not a first-ever threshold event.',
    evidence: [
      { label: 'Phemex · May 2026 recross', url: 'https://phemex.com/blogs/what-is-troll-solana-memecoin' },
      { label: 'CoinGecko market record', url: 'https://www.coingecko.com/en/coins/troll-2' },
      { label: 'Official site', url: 'https://trololol.io/' },
    ],
  },

  {
    id: 'official-trump',
    name: 'Official Trump',
    symbol: 'TRUMP',
    chain: 'Solana',
    launchAt: '2025-01-17',
    crossedAt: '2025-01-17',
    launchCohort: '2025 launch',
    documentedPeak: 14_500_000_000,
    contract: '6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN',
    creator: 'CIC Digital LLC / Fight Fight Fight LLC (Trump-affiliated entities)',
    explorer: 'https://solscan.io/token/6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN',
    officialX: 'https://x.com/realDonaldTrump',
    socialLabel: 'Donald Trump · announcing account',
    coingecko: 'https://www.coingecko.com/en/coins/official-trump',
    note: 'Launched January 17, 2025 and crossed $100M the same day; CoinGecko research records a $14.5B peak market cap (peak FDV was far higher and is not the figure used here).',
    evidence: [
      { label: 'The Block · $9B within hours', url: 'https://www.theblock.co/news/ecosystems/2025-01-18-trump-posts-send-official-trump-memecoin-to-9-billion-market-cap-335528' },
      { label: 'CoinGecko research · $14.5B peak', url: 'https://www.coingecko.com/research/publications/bobbys-crypto-aggregate-2025-01' },
    ],
  },
  {
    id: 'melania-meme',
    name: 'Melania Meme',
    symbol: 'MELANIA',
    chain: 'Solana',
    launchAt: '2025-01-19',
    crossedAt: '2025-01-19',
    launchCohort: '2025 launch',
    documentedPeak: 2_200_000_000,
    contract: 'FUAfBo2jgks6gB4Z4LfZkqSZgzNucisEHqnNebaRxM1P',
    creator: 'Melania Trump / MKT World LLC',
    explorer: 'https://solscan.io/token/FUAfBo2jgks6gB4Z4LfZkqSZgzNucisEHqnNebaRxM1P',
    officialX: 'https://x.com/MELANIATRUMP',
    socialLabel: 'Melania Trump · announcing account',
    coingecko: 'https://www.coingecko.com/en/coins/melania-meme',
    note: 'Launched January 19, 2025 and crossed $100M within hours. Peak uses the reported ~$2.2B circulating market cap; some launch-day reports quoted fully diluted value instead.',
    evidence: [
      { label: 'Cointelegraph · launch-day surge', url: 'https://cointelegraph.com/news/melania-trump-memecoin-launches-notches-4-b-market-cap' },
      { label: 'CoinPaprika · ATH record', url: 'https://Coinpaprika.com/coin/melania-melania-meme' },
    ],
  },
  {
    id: 'vine',
    name: 'Vine Coin',
    symbol: 'VINE',
    chain: 'Solana',
    launchAt: '2025-01-23',
    crossedAt: '2025-01-23',
    launchCohort: '2025 launch',
    documentedPeak: 470_000_000,
    contract: '6AJcP7wuLwmRYLBNbi825wgguaPsWzPBEHcHndpRpump',
    creator: 'Rus Yusupov, Vine co-founder',
    explorer: 'https://solscan.io/token/6AJcP7wuLwmRYLBNbi825wgguaPsWzPBEHcHndpRpump',
    officialX: 'https://x.com/rus',
    socialLabel: 'Rus Yusupov · creator account',
    coingecko: 'https://www.coingecko.com/en/coins/vine',
    note: 'Launched on Pump.fun on January 23, 2025 and reached $100M within about an hour. Peak is the CoinGecko ATH price against the 1B supply (~$470M); some trackers recorded higher intraday prints.',
    evidence: [
      { label: 'HTX · 2025 memecoin rankings', url: 'https://www.htx.com/news/2025-meme-coin-rankings-from-banger-to-trash-QRwkzHq2/' },
      { label: 'CoinMarketCap · market record', url: 'https://coinmarketcap.com/currencies/vine-coin/' },
    ],
  },
  {
    id: 'libra',
    marketId: 'libra-5',
    name: 'Libra',
    symbol: 'LIBRA',
    chain: 'Solana',
    launchAt: '2025-02-14',
    crossedAt: '2025-02-14',
    launchCohort: '2025 launch',
    documentedPeak: 4_560_000_000,
    contract: 'Bo9jh3wsmcC2AjakLWzNmKJ3SgtZmXEcSaW7L2FAvUsU',
    creator: 'Kelsier Ventures (Hayden Davis); promoted by Javier Milei',
    explorer: 'https://solscan.io/token/Bo9jh3wsmcC2AjakLWzNmKJ3SgtZmXEcSaW7L2FAvUsU',
    officialX: null,
    socialNote: 'Promoted in a since-deleted post by Javier Milei; no official token account verified.',
    coingecko: 'https://www.coingecko.com/en/coins/libra-5',
    note: 'Launched February 14, 2025 and peaked near $4.56B the same day before collapsing within hours amid insider selling.',
    evidence: [
      { label: 'CoinDesk · LIBRA fiasco', url: 'https://www.coindesk.com/business/2025/02/18/will-argentina-president-milei-s-crypto-fisco-be-a-deathblow-for-memecoin-craze?rand=6792' },
      { label: 'TRM Labs · launch tracking', url: 'https://www.trmlabs.com/resources/blog/the-libra-affair-tracking-the-memecoin-that-launched-a-scandal-in-argentina' },
    ],
  },
  {
    id: 'mubarak',
    name: 'Mubarak',
    symbol: 'MUBARAK',
    chain: 'BNB Chain',
    launchAt: '2025-03-14',
    crossedAt: '2025-03-15',
    launchCohort: '2025 launch',
    documentedPeak: 211_000_000,
    contract: '0x5c85d6c6825ab4032337f11ee92a72df936b46f6',
    creator: 'Anonymous Four.meme deployer; community-led token',
    explorer: 'https://bscscan.com/token/0x5c85d6c6825ab4032337f11ee92a72df936b46f6',
    officialX: null,
    socialNote: 'No single verified issuer account found; community-run.',
    coingecko: 'https://www.coingecko.com/en/coins/mubarak',
    note: 'Launched on Four.meme in March 2025; after CZ publicly bought 1 BNB worth on March 15, reported market cap jumped to about $140M, peaking near $211M at the March 17 ATH.',
    evidence: [
      { label: 'Coinspeaker · CZ purchase surge', url: 'https://www.coinspeaker.com/auto-binance-based-mubarak-meme-coin-soars-325-after-changpeng-zhao-purchase/' },
      { label: 'GlobeNewswire · $140M after CZ buy', url: 'https://rss.globenewswire.com/news-release/2025/03/20/3046142/0/en/mubarak-and-mubarakah-now-available-for-trading-on-bydfi.html' },
    ],
  },
  {
    id: 'useless-coin',
    marketId: 'useless-3',
    name: 'Useless Coin',
    symbol: 'USELESS',
    chain: 'Solana',
    launchAt: '2025-05-10',
    crossedAt: '2025-06-15',
    launchCohort: '2025 launch',
    documentedPeak: 435_000_000,
    contract: 'Dz9mQ9NzkBcCsuGPFJ3r1bS4wgqKMHBPiVuniW8Mbonk',
    creator: 'Anonymous LetsBONK.fun deployer; community-led token',
    explorer: 'https://solscan.io/token/Dz9mQ9NzkBcCsuGPFJ3r1bS4wgqKMHBPiVuniW8Mbonk',
    officialX: 'https://x.com/theuselesscoin',
    coingecko: 'https://www.coingecko.com/en/coins/useless-3',
    note: 'Launched May 10, 2025 via LetsBONK.fun; BeInCrypto documented the first move above $100M ($101.9M) on June 15, 2025. Peak is the CoinGecko ATH price against the ~1B supply (~$435M).',
    evidence: [
      { label: 'BeInCrypto · $100M crossing', url: 'https://beincrypto.com/useless-coin-memecoin-solana-letsbonk/' },
      { label: 'CoinDesk · meme cult profile', url: 'https://www.coindesk.com/markets/2025/06/18/token-that-s-literally-useless-is-crypto-s-latest-meme-cult' },
    ],
  },

  {
    id: 'test',
    marketId: 'test-3',
    name: 'Test',
    symbol: 'TST',
    chain: 'BNB Chain',
    launchAt: '2025-02-05',
    crossedAt: '2025-02-09',
    launchCohort: '2025 launch',
    documentedPeak: 490_000_000,
    contract: '0x86bb94ddd16efc8bc58e6b056e8df71d9e666429',
    creator: 'BNB Chain team tutorial example; not an official token',
    explorer: 'https://bscscan.com/token/0x86bb94ddd16efc8bc58e6b056e8df71d9e666429',
    officialX: null,
    socialNote: 'No official token account; CZ publicly clarified it was only a tutorial test token.',
    coingecko: 'https://www.coingecko.com/en/coins/test-3',
    note: 'Created as the example token in a BNB Chain Four.meme tutorial video in February 2025; after CZ addressed it publicly and Binance listed it on February 9, market cap peaked near $490M.',
    evidence: [
      { label: 'The Block · tutorial token surge', url: 'https://www.theblock.co/news/business/2025-02-06-bnb-chain-test-memecoin-tst-surged-cz-339228' },
      { label: 'Coinspeaker · CZ explanation', url: 'https://www.coinspeaker.com/binance-founder-cz-explains-how-a-test-token-from-bnb-chain-tutorial-rose-to-41m-valuation/' },
    ],
  },
  {
    id: 'czs-dog',
    name: "CZ's Dog",
    symbol: 'BROCCOLI',
    chain: 'BNB Chain',
    launchAt: '2025-02-13',
    crossedAt: '2025-02-14',
    launchCohort: '2025 launch',
    documentedPeak: 254_000_000,
    contract: '0x6d5ad1592ed9d6d1df9b93c793ab759573ed6714',
    creator: 'Anonymous community deployer; not created by CZ',
    explorer: 'https://bscscan.com/token/0x6d5ad1592ed9d6d1df9b93c793ab759573ed6714',
    officialX: null,
    socialNote: 'Community token named after CZ’s dog Broccoli; CZ did not create or endorse it.',
    coingecko: 'https://www.coingecko.com/en/coins/czs-dog',
    note: 'Launched February 13, 2025 after CZ revealed his dog’s name; reported market cap reached about $151M on day one and a $254M record the next day.',
    evidence: [
      { label: 'BestChange · $254M record', url: 'https://www.bestchange.com/blog/broccoli-mem-token' },
      { label: 'Gate · BROCCOLI research', url: 'https://www.gate.com/crypto-wiki/article/is-cz-s-dog-broccoli-a-good-investment-a-comprehensive-analysis-of-meme-coin-viability-and-risk-assessment-in-the-cryptocurrency-market-20251221' },
    ],
  },
  {
    id: 'binance-life',
    marketId: 'bianrensheng',
    name: 'Binance Life',
    symbol: '币安人生',
    chain: 'BNB Chain',
    launchAt: '2025-10-04',
    crossedAt: '2025-10-07',
    launchCohort: '2025 launch',
    documentedPeak: 524_000_000,
    contract: '0x924fa68a0fc644485b8df8abfa0a41c2e7744444',
    creator: 'Anonymous Four.meme deployer; community-led token',
    explorer: 'https://bscscan.com/token/0x924fa68a0fc644485b8df8abfa0a41c2e7744444',
    officialX: null,
    socialNote: 'Community token; boosted by public replies from CZ and Yi He, not an official Binance token.',
    coingecko: 'https://www.coingecko.com/en/coins/bianrensheng',
    note: 'Launched October 4, 2025 via Four.meme; DL News records $50M by October 6 and an all-time high near $524M two days later, so the $100M crossing is dated to the October 7 Binance Alpha listing window.',
    evidence: [
      { label: 'DL News · $524M peak', url: 'https://www.dlnews.com/articles/defi/binance-life-memecoin-mints-millionaires-after-boost-from-cz-and-yi-he/' },
      { label: 'BeInCrypto · $500M surge', url: 'https://beincrypto.com/binance-life-meme-coin-surges-bnb-meme-season/' },
    ],
  },
];

const CASE_WEEKLY = {
  dogecoin: { launchAt: '2013-12-06', providers: ['binance', 'kraken', 'okx'], symbols: { binance: 'DOGEUSDT', kraken: 'XDGUSD', okx: 'DOGE-USDT' } },
  'shiba-inu': { launchAt: '2020-08-01', providers: ['okx', 'binance', 'kraken'], symbols: { binance: 'SHIBUSDT', kraken: 'SHIBUSD', okx: 'SHIB-USDT' } },
  pepe: { launchAt: '2023-04-14', providers: ['okx', 'binance', 'kraken'], symbols: { binance: 'PEPEUSDT', kraken: 'PEPEUSD', okx: 'PEPE-USDT' } },
  dogwifcoin: { launchAt: '2023-11-20', providers: ['kraken', 'binance', 'okx'], symbols: { binance: 'WIFUSDT', kraken: 'WIFUSD', okx: 'WIF-USDT' } },
  bonk: { launchAt: '2022-12-25', providers: ['kraken', 'binance', 'okx'], symbols: { binance: 'BONKUSDT', kraken: 'BONKUSD', okx: 'BONK-USDT' } },
  'official-trump': { launchAt: '2025-01-17', providers: ['okx', 'kraken', 'binance'], symbols: { binance: 'TRUMPUSDT', kraken: 'TRUMPUSD', okx: 'TRUMP-USDT' } },
  floki: { launchAt: '2021-06-25', providers: ['okx', 'binance', 'kraken'], symbols: { binance: 'FLOKIUSDT', kraken: 'FLOKIUSD', okx: 'FLOKI-USDT' } },
  'pudgy-penguins': { launchAt: '2024-12-17', providers: ['okx', 'kraken', 'binance'], symbols: { binance: 'PENGUUSDT', kraken: 'PENGUUSD', okx: 'PENGU-USDT' } },
};

const YAHOO_NAME_HINTS = {
  dogecoin: /dogecoin/i,
  'shiba-inu': /shiba\s+inu/i,
  pepe: /^pepe(?:\s|$)/i,
  dogwifcoin: /dogwifhat/i,
  bonk: /^bonk(?:\s|$)/i,
  'official-trump': /official\s+trump/i,
  floki: /^floki(?:\s|$)/i,
  'pudgy-penguins': /pudgy\s+penguins/i,
};

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchJSON(url, { timeout = 18_000, retries = 1 } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          accept: 'application/json',
          'user-agent': 'CryptoHeatmapVolume/1.0',
        },
      });
      if (response.status === 429 && attempt < retries) {
        await pause(900 * (attempt + 1));
        continue;
      }
      if (!response.ok) throw new Error(`${response.status} ${new URL(url).hostname}`);
      return await response.json();
    } catch (error) {
      lastError = error;
      if (attempt < retries) await pause(500 * (attempt + 1));
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError || new Error('Upstream unavailable');
}

async function fetchText(url, { timeout = 18_000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        accept: 'text/html,application/xhtml+xml',
        'user-agent': 'Mozilla/5.0 (compatible; CryptoBrosResearch/1.0)',
      },
    });
    if (!response.ok) throw new Error(`${response.status} ${new URL(url).hostname}`);
    return await response.text();
  } finally {
    clearTimeout(timer);
  }
}

function startCachedLoad(key, loader) {
  if (inflight.has(key)) return inflight.get(key);
  const job = Promise.resolve()
    .then(loader)
    .then((value) => {
      cache.set(key, { savedAt: Date.now(), value });
      return value;
    })
    .finally(() => inflight.delete(key));
  inflight.set(key, job);
  return job;
}

async function cached(key, ttl, loader, { staleWhileRevalidate = true } = {}) {
  const now = Date.now();
  const hit = cache.get(key);
  if (hit && now - hit.savedAt < ttl) {
    return { ...hit.value, cache: 'hit', ageMs: now - hit.savedAt };
  }
  if (hit && staleWhileRevalidate) {
    startCachedLoad(key, loader).catch(() => {});
    return {
      ...hit.value,
      cache: 'stale',
      ageMs: now - hit.savedAt,
      revalidating: true,
    };
  }
  try {
    const value = await startCachedLoad(key, loader);
    return { ...value, cache: 'miss', ageMs: 0 };
  } catch (error) {
    if (hit) {
      return {
        ...hit.value,
        cache: 'stale',
        ageMs: now - hit.savedAt,
        warning: `Live refresh failed: ${error.message}`,
      };
    }
    throw error;
  }
}

function slimExchange(row) {
  return {
    id: row.id,
    name: row.name,
    country: row.country,
    year: row.year_established,
    url: row.url,
    image: row.image,
    trust: row.trust_score,
    rank: row.trust_score_rank,
    volBtc: Number(row.trade_volume_24h_btc) || 0,
  };
}

function slimCoin(row) {
  return {
    id: row.id,
    sym: String(row.symbol || '').toUpperCase(),
    name: row.name,
    image: row.image,
    price: Number(row.current_price) || null,
    mcap: Number(row.market_cap) || null,
    rank: row.market_cap_rank,
    vol: Number(row.total_volume) || 0,
    ch1h: row.price_change_percentage_1h_in_currency,
    ch24h: row.price_change_percentage_24h_in_currency ?? row.price_change_percentage_24h,
    ch7d: row.price_change_percentage_7d_in_currency,
    ch30d: row.price_change_percentage_30d_in_currency,
    ch1y: row.price_change_percentage_1y_in_currency,
    high24: row.high_24h,
    low24: row.low_24h,
    ath: row.ath,
    athDate: row.ath_date,
    athPct: row.ath_change_percentage,
    circulatingSupply: row.circulating_supply,
  };
}

async function loadCoinDirectory() {
  const rows = await fetchJSON(`${CG}/coins/list?include_platform=true`, {
    timeout: 25_000,
    retries: 1,
  });
  return buildCoinDirectory(rows || []);
}

function coinDirectory() {
  return cached('coin-directory', TTL.tokenDirectory, loadCoinDirectory, {
    staleWhileRevalidate: true,
  });
}

const MOVER_TIMEFRAMES = {
  '1d': 'ch24h',
  '1w': 'ch7d',
  '1m': 'ch30d',
  '1y': 'ch1y',
};

export function buildMemeMovers(memecoins = []) {
  const eligibility = {
    categoryLimit: 100,
    minimumMarketCapUsd: 10_000_000,
    minimumVolume24hUsd: 100_000,
  };
  const eligible = memecoins.filter((coin) =>
    Number.isFinite(coin?.mcap)
    && coin.mcap >= eligibility.minimumMarketCapUsd
    && Number.isFinite(coin?.vol)
    && coin.vol >= eligibility.minimumVolume24hUsd);

  const frames = Object.fromEntries(Object.entries(MOVER_TIMEFRAMES).map(([timeframe, field]) => {
    const covered = eligible.filter((coin) => Number.isFinite(coin?.[field]));
    const gainers = covered
      .filter((coin) => coin[field] > 0)
      .sort((a, b) => b[field] - a[field])
      .slice(0, 5);
    const losers = covered
      .filter((coin) => coin[field] < 0)
      .sort((a, b) => a[field] - b[field])
      .slice(0, 5);
    return [timeframe, {
      field,
      covered: covered.length,
      eligible: eligible.length,
      gainers,
      losers,
    }];
  }));

  return { eligibility, frames };
}

async function yahooPrice(symbol, expectedName) {
  const json = await fetchJSON(`${YAHOO}/${encodeURIComponent(symbol)}?range=5d&interval=5m`, {
    timeout: 12_000,
  });
  const result = json?.chart?.result?.[0];
  const meta = result?.meta;
  if (!meta || !Number.isFinite(meta.regularMarketPrice)) throw new Error(`Yahoo ${symbol} empty`);
  const providerName = `${meta.shortName || ''} ${meta.longName || ''}`.trim();
  if (expectedName && !expectedName.test(providerName)) {
    throw new Error(`Yahoo ${symbol} identity mismatch`);
  }
  const previous = Number(meta.chartPreviousClose);
  return {
    price: meta.regularMarketPrice,
    previousClose: Number.isFinite(previous) ? previous : null,
    changePct: Number.isFinite(previous) && previous !== 0
      ? ((meta.regularMarketPrice - previous) / previous) * 100
      : null,
  };
}

async function yahooCryptoScreener() {
  const json = await fetchJSON(
    'https://query1.finance.yahoo.com/v1/finance/screener/predefined/saved' +
    '?count=250&scrIds=all_cryptocurrencies_us',
    { timeout: 15_000 },
  );
  return (json?.finance?.result?.[0]?.quotes || [])
    .map((row) => {
      const sym = String(row.fromCurrency || row.symbol?.replace(/-USD$/, '') || '').toUpperCase();
      const id = MEME_IDS.get(sym);
      if (!id) return null;
      return {
        id,
        sym,
        name: String(row.shortName || row.longName || sym).replace(/\s+USD$/, ''),
        image: row.coinImageUrl || row.logoUrl || null,
        price: Number(row.regularMarketPrice) || null,
        mcap: Number(row.marketCap) || null,
        rank: null,
        vol: Number(row.volume24Hr || row.regularMarketVolume) || 0,
        ch1h: null,
        ch24h: Number.isFinite(row.regularMarketChangePercent) ? row.regularMarketChangePercent : null,
        ch7d: null,
        ch30d: null,
        ch1y: null,
        high24: Number(row.regularMarketDayHigh) || null,
        low24: Number(row.regularMarketDayLow) || null,
        ath: null,
        athDate: null,
        athPct: null,
        circulatingSupply: Number(row.circulatingSupply) || null,
      };
    })
    .filter(Boolean);
}

async function coinPaprikaExchanges() {
  const rows = await fetchJSON('https://api.coinpaprika.com/v1/exchanges', {
    timeout: 20_000,
  });
  return (rows || [])
    .filter((row) => row.active && Number.isFinite(row.quotes?.USD?.adjusted_volume_24h))
    .sort((a, b) => b.quotes.USD.adjusted_volume_24h - a.quotes.USD.adjusted_volume_24h)
    .slice(0, 200);
}

function fallbackCountry(row) {
  const keys = [
    String(row.id || '').toLowerCase().replaceAll('-', '_'),
    String(row.name || '').toLowerCase().replaceAll(/[^a-z0-9]+/g, ''),
  ];
  for (const key of keys) {
    if (EXCHANGE_COUNTRIES[key]) return EXCHANGE_COUNTRIES[key];
    const partial = Object.keys(EXCHANGE_COUNTRIES).find((known) => key.includes(known));
    if (partial) return EXCHANGE_COUNTRIES[partial];
  }
  return null;
}

async function loadOverview() {
  const globalPromise = fetchJSON(`${CG}/global`);
  const btcPromise = fetchJSON(`${CG}/simple/price?ids=bitcoin&vs_currencies=usd`);
  const exchangesPromise = Promise.all([
    fetchJSON(`${CG}/exchanges?per_page=100&page=1`),
    fetchJSON(`${CG}/exchanges?per_page=100&page=2`),
  ]);
  const memesPromise = fetchJSON(
    `${CG}/coins/markets?vs_currency=usd&category=meme-token&order=market_cap_desc` +
    '&per_page=100&page=1&sparkline=false&price_change_percentage=1h,24h,7d,30d,1y',
  );
  const categoriesPromise = fetchJSON(`${CG}/coins/categories?order=market_cap_desc`);
  const directoryPromise = coinDirectory();

  const [globalResult, btcResult, exchangesResult, memesResult, categoriesResult, directoryResult] =
    await Promise.allSettled([
      globalPromise,
      btcPromise,
      exchangesPromise,
      memesPromise,
      categoriesPromise,
      directoryPromise,
    ]);

  const cgGlobal = globalResult.status === 'fulfilled' ? globalResult.value?.data : null;
  const cgBtc = btcResult.status === 'fulfilled' ? btcResult.value?.bitcoin?.usd : null;
  let yahooBtc = null;
  let exchangeRows = exchangesResult.status === 'fulfilled'
    ? exchangesResult.value.flat().map(slimExchange)
    : [];
  let yahooMemecoins = [];
  let memecoins = memesResult.status === 'fulfilled' && memesResult.value.length
    ? memesResult.value.map(slimCoin)
    : [];

  const fallbackJobs = [];
  if (!Number.isFinite(cgBtc)) {
    fallbackJobs.push(yahooPrice('BTC-USD').then((value) => { yahooBtc = value; }).catch(() => {}));
  }
  if (!memecoins.length) {
    fallbackJobs.push(yahooCryptoScreener()
      .then((value) => {
        yahooMemecoins = value;
        memecoins = value;
      })
      .catch(() => {}));
  }
  if (fallbackJobs.length) await Promise.all(fallbackJobs);
  if (directoryResult.status === 'fulfilled') {
    memecoins = enrichMarketCoins(memecoins, directoryResult.value);
  }

  const btcUsd = Number.isFinite(cgBtc) ? cgBtc : yahooBtc?.price ?? null;
  if (!exchangeRows.length && Number.isFinite(btcUsd)) {
    try {
      const paprikaRows = await coinPaprikaExchanges();
      exchangeRows = paprikaRows.map((row, index) => ({
        id: row.id,
        name: row.name,
        country: fallbackCountry(row),
        year: null,
        url: row.links?.website?.[0] || null,
        image: null,
        trust: null,
        rank: index + 1,
        volBtc: row.quotes.USD.adjusted_volume_24h / btcUsd,
      }));
    } catch {
      exchangeRows = [];
    }
  }

  if (!cgGlobal && !cgBtc && !yahooBtc && !exchangeRows.length && !memecoins.length) {
    throw new Error('CoinGecko and Yahoo Finance unavailable');
  }

  const categoryRow = categoriesResult.status === 'fulfilled'
    ? categoriesResult.value.find((row) => row.id === 'meme-token')
    : null;
  const trackedMcap = memecoins.reduce((sum, coin) => sum + (coin.mcap || 0), 0);
  const trackedVolume = memecoins.reduce((sum, coin) => sum + (coin.vol || 0), 0);
  const memeMarket = {
    marketCapUsd: Number(categoryRow?.market_cap) || trackedMcap || null,
    volume24hUsd: Number(categoryRow?.volume_24h) || trackedVolume || null,
    change24h: Number.isFinite(categoryRow?.market_cap_change_24h)
      ? categoryRow.market_cap_change_24h
      : null,
    shareOfCrypto: cgGlobal?.total_market_cap?.usd && (Number(categoryRow?.market_cap) || trackedMcap)
      ? ((Number(categoryRow?.market_cap) || trackedMcap) / cgGlobal.total_market_cap.usd) * 100
      : null,
    coverage: categoryRow ? 'CoinGecko meme-token category' : `tracked top ${memecoins.length} basket`,
    isCategoryTotal: Boolean(categoryRow),
    updatedAt: categoryRow?.updated_at ? Date.parse(categoryRow.updated_at) : Date.now(),
  };

  return {
    ok: true,
    fetchedAt: Date.now(),
    source: {
      global: cgGlobal ? 'CoinGecko' : null,
      btc: Number.isFinite(cgBtc) ? 'CoinGecko' : yahooBtc ? 'Yahoo Finance' : null,
      exchanges: exchangesResult.status === 'fulfilled' && exchangesResult.value.flat().length
        ? 'CoinGecko'
        : exchangeRows.length ? 'CoinPaprika volume + curated jurisdiction fallback' : null,
      memecoins: memesResult.status === 'fulfilled' && memesResult.value.length
        ? 'CoinGecko'
        : yahooMemecoins.length ? 'Yahoo Finance' : null,
      memeMarket: categoryRow ? 'CoinGecko category market data' : 'Tracked basket fallback',
      tokenIdentity: directoryResult.status === 'fulfilled'
        ? 'CoinGecko platforms directory'
        : null,
      fallbackReady: Boolean(yahooBtc || yahooMemecoins.length),
    },
    btcUsd,
    global: cgGlobal ? {
      mcapUsd: cgGlobal.total_market_cap?.usd || 0,
      volUsd: cgGlobal.total_volume?.usd || 0,
      btcDom: cgGlobal.market_cap_percentage?.btc || 0,
      markets: cgGlobal.markets || 0,
      coins: cgGlobal.active_cryptocurrencies || 0,
      mcapChange24h: cgGlobal.market_cap_change_percentage_24h_usd || 0,
    } : null,
    exchanges: exchangeRows,
    memecoins,
    memeMarket,
    movers: buildMemeMovers(memecoins),
    leaders: memecoins
      .filter((coin) => Number.isFinite(coin.ch24h))
      .sort((a, b) => b.ch24h - a.ch24h)
      .slice(0, 25),
    over100m: memecoins
      .filter((coin) => Number.isFinite(coin.mcap) && coin.mcap >= 100_000_000)
      .sort((a, b) => b.mcap - a.mcap),
  };
}

async function hyperliquidSpotPrice() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  try {
    const response = await fetch(HYPERLIQUID_INFO, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'user-agent': 'CryptoBros/1.0',
      },
      body: JSON.stringify({ type: 'spotMetaAndAssetCtxs' }),
    });
    if (!response.ok) throw new Error(`Hyperliquid ${response.status}`);
    const payload = await response.json();
    const meta = payload?.[0];
    const contexts = payload?.[1];
    const hype = meta?.tokens?.find((token) => token.name === 'HYPE');
    const usdc = meta?.tokens?.find((token) => token.name === 'USDC');
    if (!hype || !usdc || !Array.isArray(meta?.universe) || !Array.isArray(contexts)) {
      throw new Error('Hyperliquid HYPE metadata unavailable');
    }
    const pair = meta.universe.find((candidate) =>
      candidate?.tokens?.[0] === hype.index && candidate?.tokens?.[1] === usdc.index);
    const context = Number.isInteger(pair?.index) ? contexts[pair.index] : null;
    const price = Number(context?.midPx || context?.markPx);
    const previous = Number(context?.prevDayPx);
    if (!Number.isFinite(price) || price <= 0) throw new Error('Hyperliquid HYPE price unavailable');
    return {
      price,
      previousClose: Number.isFinite(previous) && previous > 0 ? previous : null,
      changePct: Number.isFinite(previous) && previous > 0
        ? ((price - previous) / previous) * 100
        : null,
    };
  } finally {
    clearTimeout(timer);
  }
}

async function loadTicker() {
  let coinGeckoRows = [];
  try {
    coinGeckoRows = await fetchJSON(
      `${CG}/coins/markets?vs_currency=usd&ids=${TICKER_COINGECKO_IDS.join(',')}` +
      '&order=market_cap_desc&per_page=20&page=1&sparkline=false&price_change_percentage=24h',
      { timeout: 12_000, retries: 0 },
    );
  } catch {
    coinGeckoRows = [];
  }

  const byId = new Map(coinGeckoRows.map((row) => [row.id, row]));
  const missing = TICKER_ASSETS.filter((asset) => !byId.has(asset.id));
  const fallbackRows = new Map();
  if (missing.length) {
    const fallbacks = await Promise.allSettled(missing.map(async (asset) => ({
      asset,
      value: asset.officialFallback === 'hyperliquid'
        ? await hyperliquidSpotPrice()
        : await yahooPrice(asset.yahoo, asset.yahooName),
    })));
    for (const result of fallbacks) {
      if (result.status === 'fulfilled') fallbackRows.set(result.value.asset.id, result.value.value);
    }
  }

  const assets = TICKER_ASSETS.map((asset) => {
    const row = byId.get(asset.id);
    if (row) {
      return {
        id: asset.id,
        symbol: asset.symbol,
        name: asset.name,
        kind: asset.kind || 'crypto',
        unit: asset.unit || 'usd',
        price: Number(row.current_price),
        change24h: Number.isFinite(row.price_change_percentage_24h)
          ? row.price_change_percentage_24h
          : null,
        source: 'CoinGecko',
      };
    }
    const fallback = fallbackRows.get(asset.id);
    if (!fallback) return null;
    return {
      id: asset.id,
      symbol: asset.symbol,
      name: asset.name,
      kind: asset.kind || 'crypto',
      unit: asset.unit || 'usd',
      price: fallback.price,
      change24h: fallback.changePct,
      source: asset.officialFallback === 'hyperliquid' ? 'Hyperliquid API' : 'Yahoo Finance',
    };
  }).filter((asset) => Number.isFinite(asset?.price));

  if (!assets.length) throw new Error('CoinGecko and verified fallback ticker data unavailable');
  return {
    ok: true,
    partial: assets.length !== TICKER_ASSETS.length,
    fetchedAt: Date.now(),
    refreshMs: TTL.ticker,
    assets,
  };
}

function llamaMetric(summary) {
  if (!summary) return null;
  const chainBreakdown = {};
  for (const [chain, values] of Object.entries(summary.chainBreakdown || {})) {
    chainBreakdown[chain] = {
      total24h: Number.isFinite(values?.total24h) ? values.total24h : null,
      previous24h: Number.isFinite(values?.total48hto24h) ? values.total48hto24h : null,
      change1d: Number.isFinite(values?.change_1d) ? values.change_1d : null,
    };
  }
  return {
    total24h: Number.isFinite(summary.total24h) ? summary.total24h : null,
    previous24h: Number.isFinite(summary.total48hto24h) ? summary.total48hto24h : null,
    change1d: Number.isFinite(summary.change_1d) ? summary.change_1d : null,
    total7d: Number.isFinite(summary.total7d) ? summary.total7d : null,
    chains: Array.isArray(summary.chains) ? summary.chains : [],
    chainBreakdown,
  };
}

function momentum(volume, revenue) {
  const changes = [volume?.change1d, revenue?.change1d].filter(Number.isFinite);
  if (!changes.length) return { key: 'unknown', label: 'Unavailable', score: null };
  const score = changes.reduce((sum, value) => sum + value, 0) / changes.length;
  const label = `${score >= 0 ? '+' : ''}${score.toFixed(1)}% / 24h`;
  if (score >= 20) return { key: 'hot', label, score };
  if (score >= 5) return { key: 'up', label, score };
  if (score <= -20) return { key: 'cold', label, score };
  if (score <= -5) return { key: 'down', label, score };
  return { key: 'flat', label, score };
}

async function llamaSummary(kind, slug) {
  const params = new URLSearchParams({
    excludeTotalDataChart: 'true',
    excludeTotalDataChartBreakdown: 'false',
  });
  if (kind === 'fees') params.set('dataType', 'dailyRevenue');
  return fetchJSON(`https://api.llama.fi/summary/${kind}/${encodeURIComponent(slug)}?${params}`);
}

function buildChains(platforms) {
  const rows = new Map();
  for (const platform of platforms) {
    const names = new Set([
      ...Object.keys(platform.volume?.chainBreakdown || {}),
      ...Object.keys(platform.revenue?.chainBreakdown || {}),
    ]);
    for (const name of names) {
      if (!rows.has(name)) {
        rows.set(name, {
          name,
          volume24h: 0,
          revenue24h: 0,
          platforms: new Set(),
          logo: CHAIN_META[name]?.logo || null,
          sourceUrl: CHAIN_META[name]?.sourceUrl || null,
        });
      }
      const row = rows.get(name);
      const volume = platform.volume?.chainBreakdown?.[name]?.total24h;
      const revenue = platform.revenue?.chainBreakdown?.[name]?.total24h;
      if (Number.isFinite(volume)) row.volume24h += volume;
      if (Number.isFinite(revenue)) row.revenue24h += revenue;
      if (Number.isFinite(volume) || Number.isFinite(revenue)) row.platforms.add(platform.name);
    }
  }
  return [...rows.values()]
    .map((row) => ({ ...row, platforms: [...row.platforms] }))
    .sort((a, b) => b.volume24h - a.volume24h || b.revenue24h - a.revenue24h);
}

async function loadSentiment() {
  const platforms = await Promise.all(PLATFORMS.map(async (definition) => {
    const [volumeResult, revenueResult] = await Promise.allSettled([
      llamaSummary('dexs', definition.slug),
      llamaSummary('fees', definition.slug),
    ]);
    const volume = volumeResult.status === 'fulfilled' ? llamaMetric(volumeResult.value) : null;
    const revenue = revenueResult.status === 'fulfilled' ? llamaMetric(revenueResult.value) : null;
    return {
      ...definition,
      volume,
      revenue,
      momentum: momentum(volume, revenue),
      volumeNote: volume
        ? 'Spot / swap volume tracked by DeFiLlama'
        : '24h volume unavailable from the source',
      revenueNote: revenue
        ? 'Protocol revenue tracked by DeFiLlama'
        : '24h revenue unavailable from the source',
    };
  }));
  const chains = buildChains(platforms);
  return {
    ok: true,
    platforms,
    chains,
    hottestChain: chains[0] || null,
    fetchedAt: Date.now(),
    source: 'DeFiLlama',
  };
}

async function llamaOverview(dataType) {
  const params = new URLSearchParams({
    excludeTotalDataChart: 'true',
    excludeTotalDataChartBreakdown: 'true',
    dataType,
  });
  return fetchJSON(`https://api.llama.fi/overview/fees?${params}`, {
    timeout: 6_000,
    retries: 0,
  });
}

function sumProtocolMetric(protocolsBySlug, slugs, field) {
  const values = slugs
    .map((slug) => Number(protocolsBySlug.get(slug)?.[field]))
    .filter(Number.isFinite);
  return values.length ? values.reduce((sum, value) => sum + value, 0) : null;
}

function launchpadMetric(definition, feesBySlug, revenueBySlug) {
  return {
    fees24h: sumProtocolMetric(feesBySlug, definition.feeSlugs, 'total24h'),
    fees7d: sumProtocolMetric(feesBySlug, definition.feeSlugs, 'total7d'),
    fees30d: sumProtocolMetric(feesBySlug, definition.feeSlugs, 'total30d'),
    revenue24h: sumProtocolMetric(revenueBySlug, definition.feeSlugs, 'total24h'),
    revenue7d: sumProtocolMetric(revenueBySlug, definition.feeSlugs, 'total7d'),
    revenue30d: sumProtocolMetric(revenueBySlug, definition.feeSlugs, 'total30d'),
  };
}

export function launchpadMetricWithFallback(definition, feesBySlug, revenueBySlug) {
  const live = launchpadMetric(definition, feesBySlug, revenueBySlug);
  const fallback = definition.metricsFallback || {};
  const fields = ['fees24h', 'fees7d', 'fees30d', 'revenue24h', 'revenue7d', 'revenue30d'];
  const metrics = Object.fromEntries(fields.map((field) => [
    field,
    Number.isFinite(live[field]) ? live[field] : Number.isFinite(fallback[field]) ? fallback[field] : null,
  ]));
  const staleFields = fields.filter((field) => !Number.isFinite(live[field]) && Number.isFinite(fallback[field]));
  return {
    metrics,
    metricsStale: staleFields.length > 0,
    metricsAsOf: staleFields.length ? fallback.asOf || null : new Date().toISOString(),
    metricsSource: fallback.source || 'DeFiLlama',
  };
}

async function categoryMarketRows(categoryId) {
  if (!categoryId) return [];
  return fetchJSON(
    `${CG}/coins/markets?vs_currency=usd&category=${encodeURIComponent(categoryId)}` +
    '&order=market_cap_desc&per_page=100&page=1&sparkline=false&price_change_percentage=24h',
    { timeout: 6_000, retries: 0 },
  );
}

function launchpadCoinDirectory() {
  return cached('launchpad-coin-directory', TTL.tokenDirectory, async () => {
    const rows = await fetchJSON(`${CG}/coins/list?include_platform=true`, {
      timeout: 6_000,
      retries: 0,
    });
    return buildCoinDirectory(rows || []);
  });
}

function explorerFor(chain, contract) {
  const normalized = String(chain || '').toLowerCase();
  if (normalized === 'solana') return `https://solscan.io/token/${contract}`;
  if (normalized === 'base') return `https://basescan.org/token/${contract}`;
  if (normalized === 'bsc') return `https://bscscan.com/token/${contract}`;
  if (normalized === 'ethereum') return `https://etherscan.io/token/${contract}`;
  if (normalized === 'robinhood') return `https://robinhoodchain.blockscout.com/token/${contract}`;
  return null;
}

function verifiedLaunchIdentity(definition, launch) {
  return {
    id: launch.id,
    sym: launch.symbol,
    name: launch.name,
    image: launch.image || null,
    price: null,
    mcap: null,
    vol: null,
    ch24h: null,
    chain: launch.chain,
    contract: launch.contract,
    explorer: launch.explorer || explorerFor(launch.chain, launch.contract),
    identityVerified: true,
    launchpadVerified: true,
    launchpadSource: launch.source || definition.categoryUrl || definition.officialUrl,
    marketSource: null,
    marketStatus: 'unavailable',
    dexScreenerUrl: `https://dexscreener.com/${encodeURIComponent(launch.chain)}/${encodeURIComponent(launch.contract)}`,
  };
}

function mergeVerifiedMarket(definition, launch, market = {}) {
  const identity = verifiedLaunchIdentity(definition, launch);
  return {
    ...identity,
    ...market,
    id: launch.id,
    sym: market.sym || launch.symbol,
    name: market.name || launch.name,
    chain: launch.chain,
    contract: launch.contract,
    explorer: identity.explorer,
    identityVerified: true,
    launchpadVerified: true,
    launchpadSource: identity.launchpadSource,
  };
}

function dexMarketRow(definition, launch, pair) {
  if (!pair) return null;
  return mergeVerifiedMarket(definition, launch, {
    sym: pair.baseToken?.symbol,
    name: pair.baseToken?.name,
    image: pair.info?.imageUrl || null,
    price: Number(pair.priceUsd) || null,
    mcap: Number(pair.marketCap) || null,
    fdv: Number(pair.fdv) || null,
    vol: Number(pair.volume?.h24) || 0,
    ch24h: Number.isFinite(Number(pair.priceChange?.h24)) ? Number(pair.priceChange.h24) : null,
    marketSource: 'DEX Screener exact contract',
    marketStatus: Number(pair.marketCap) > 0 ? 'live' : 'partial',
    marketAsOf: Date.now(),
    dexScreenerUrl: pair.url || `https://dexscreener.com/${launch.chain}/${pair.pairAddress}`,
  });
}

function geckoMarketRow(definition, launch, payload) {
  const attributes = payload?.data?.attributes;
  if (!attributes) return null;
  const network = GECKO_NETWORKS[launch.chain];
  return mergeVerifiedMarket(definition, launch, {
    sym: attributes.symbol,
    name: attributes.name,
    image: attributes.image_url || null,
    price: Number(attributes.price_usd) || null,
    mcap: Number(attributes.market_cap_usd) || null,
    fdv: Number(attributes.fdv_usd) || null,
    vol: Number(attributes.volume_usd?.h24) || 0,
    marketSource: 'GeckoTerminal exact contract',
    marketStatus: Number(attributes.market_cap_usd) > 0 ? 'live' : 'partial',
    marketAsOf: Date.now(),
    geckoTerminalUrl: `https://www.geckoterminal.com/${network}/tokens/${launch.contract}`,
  });
}

async function loadExactContractMarket(definition, launch) {
  const cacheKey = `launchpad-token:${launch.chain}:${String(launch.contract).toLowerCase()}`;
  return cached(cacheKey, TTL.launchpadToken, async () => {
    try {
      const pairs = await fetchJSON(
        `${DEX}/token-pairs/v1/${encodeURIComponent(launch.chain)}/${encodeURIComponent(launch.contract)}`,
        { timeout: 5_000, retries: 0 },
      );
      const pair = chooseDexPair(Array.isArray(pairs) ? pairs : [], launch.chain, launch.contract);
      const dexRow = dexMarketRow(definition, launch, pair);
      if (dexRow) return dexRow;
    } catch {
      // GeckoTerminal remains an independent exact-contract fallback.
    }

    const geckoNetwork = GECKO_NETWORKS[launch.chain];
    if (geckoNetwork) {
      try {
        const payload = await fetchJSON(
          `${GECKO_TERMINAL}/networks/${geckoNetwork}/tokens/${encodeURIComponent(launch.contract)}`,
          { timeout: 5_000, retries: 0 },
        );
        const geckoRow = geckoMarketRow(definition, launch, payload);
        if (geckoRow) return geckoRow;
      } catch {
        // Identity-only output below is intentional; values are never guessed.
      }
    }
    return verifiedLaunchIdentity(definition, launch);
  });
}

async function verifiedContractMarkets(definition, coinGeckoMarkets = new Map()) {
  return Promise.all((definition.verifiedLaunches || []).map(async (launch) => {
    const coinGecko = coinGeckoMarkets.get(launch.id);
    if (coinGecko) {
      return mergeVerifiedMarket(definition, launch, {
        ...coinGecko,
        marketSource: 'CoinGecko current market snapshot',
        marketStatus: Number(coinGecko.mcap) > 0 ? 'live' : 'partial',
        marketAsOf: Date.now(),
      });
    }
    return loadExactContractMarket(definition, launch);
  }));
}

function preferCoinGeckoLaunchMarkets(definition, coinGeckoMarkets, exactRows = []) {
  const exactById = new Map(exactRows.map((row) => [row.id, row]));
  return (definition.verifiedLaunches || []).map((launch) => {
    const coinGecko = coinGeckoMarkets.get(launch.id);
    if (!coinGecko) return exactById.get(launch.id) || verifiedLaunchIdentity(definition, launch);
    return mergeVerifiedMarket(definition, launch, {
      ...coinGecko,
      marketSource: 'CoinGecko current market snapshot',
      marketStatus: Number(coinGecko.mcap) > 0 ? 'live' : 'partial',
      marketAsOf: Date.now(),
    });
  });
}

async function exactNativeMarket(definition) {
  if (!definition.nativeToken?.chain || !definition.nativeToken?.contract) return null;
  return loadExactContractMarket(definition, {
    ...definition.nativeToken,
    name: definition.nativeToken.symbol,
  });
}

async function launchTokenMarkets(definitions) {
  const ids = [...new Set(definitions.flatMap((item) => [
    item.nativeToken?.id,
    ...(item.verifiedCoinIds || []),
  ]).filter(Boolean))];
  if (!ids.length) return new Map();
  const rows = await fetchJSON(
    `${CG}/coins/markets?vs_currency=usd&ids=${encodeURIComponent(ids.join(','))}` +
    '&order=market_cap_desc&sparkline=false&price_change_percentage=24h',
    { timeout: 6_000, retries: 0 },
  );
  return new Map((rows || []).map((row) => [row.id, slimCoin(row)]));
}

function sourceCoverage(definition, categoryAvailable, fallbackRows, metricsAvailable, metricsStale = false) {
  const marketSources = [...new Set(fallbackRows.map((row) => row.marketSource).filter(Boolean))];
  return {
    fees: metricsAvailable ? `DeFiLlama${metricsStale ? ' fallback snapshot' : ''}` : null,
    launches: categoryAvailable
      ? 'CoinGecko launchpad ecosystem category'
      : fallbackRows.length ? 'Curated exact-contract provenance set' : null,
    provenance: definition.docsUrl || definition.officialUrl,
    market: categoryAvailable
      ? 'CoinGecko current market snapshot'
      : marketSources.length ? marketSources.join(' + ') : 'Identity only; live market unavailable',
  };
}

async function loadLaunchpads() {
  const categoryPromise = Promise.all(LAUNCHPAD_DEFINITIONS.map(async (definition) => {
    if (!definition.categoryId) return [definition.id, { rows: [], warning: null }];
    try {
      return [definition.id, { rows: await categoryMarketRows(definition.categoryId), warning: null }];
    } catch {
      return [definition.id, { rows: [], warning: 'CoinGecko category delayed; exact-contract fallbacks are active.' }];
    }
  }));
  const exactProjectsPromise = Promise.all(LAUNCHPAD_DEFINITIONS.map(async (definition) => [
    definition.id,
    await verifiedContractMarkets(definition, new Map()),
  ]));
  const exactNativesPromise = Promise.all(LAUNCHPAD_DEFINITIONS.map(async (definition) => [
    definition.id,
    await exactNativeMarket(definition),
  ]));
  const [feesResult, revenueResult, directoryResult, nativeResult, categoryResult, exactProjectsResult, exactNativesResult] = await Promise.allSettled([
    llamaOverview('dailyFees'),
    llamaOverview('dailyRevenue'),
    launchpadCoinDirectory(),
    launchTokenMarkets(LAUNCHPAD_DEFINITIONS),
    categoryPromise,
    exactProjectsPromise,
    exactNativesPromise,
  ]);
  const feesBySlug = new Map(
    (feesResult.status === 'fulfilled' ? feesResult.value?.protocols : []).map((row) => [row.slug, row]),
  );
  const revenueBySlug = new Map(
    (revenueResult.status === 'fulfilled' ? revenueResult.value?.protocols : [])
      .map((row) => [row.slug, row]),
  );
  const directory = directoryResult.status === 'fulfilled' ? directoryResult.value : null;
  const launchMarketById = nativeResult.status === 'fulfilled' ? nativeResult.value : new Map();
  const categoryByLaunchpad = new Map(categoryResult.status === 'fulfilled' ? categoryResult.value : []);
  const exactProjectsByLaunchpad = new Map(exactProjectsResult.status === 'fulfilled' ? exactProjectsResult.value : []);
  const exactNativesByLaunchpad = new Map(exactNativesResult.status === 'fulfilled' ? exactNativesResult.value : []);
  const measuredDefinitions = LAUNCHPAD_DEFINITIONS
    .map((definition) => ({ ...definition, ...launchpadMetricWithFallback(definition, feesBySlug, revenueBySlug) }));
  const ranked = measuredDefinitions
    .filter((definition) => Number.isFinite(definition.metrics.fees30d))
    .sort((left, right) => right.metrics.fees30d - left.metrics.fees30d)
    .slice(0, 5);
  const unranked = measuredDefinitions.filter((definition) =>
    definition.alwaysDisplay && !ranked.some((row) => row.id === definition.id));
  const selected = [...ranked, ...unranked];

  const launchpads = [];
  for (const [index, definition] of selected.entries()) {
    const categoryState = categoryByLaunchpad.get(definition.id) || { rows: [], warning: definition.categoryId
      ? 'CoinGecko category delayed; exact-contract fallbacks are active.' : null };
    const categoryRows = categoryState.rows;
    let categoryWarning = categoryState.warning;

    const verifiedIds = new Set(definition.verifiedCoinIds || []);
    const categoryAvailable = categoryRows.length > 0;
    const fallbackRows = preferCoinGeckoLaunchMarkets(
      definition,
      launchMarketById,
      exactProjectsByLaunchpad.get(definition.id) || [],
    );
    const fallbackIds = new Set(fallbackRows.map((row) => row.id));
    const dynamicCandidates = categoryAvailable && directory
      ? enrichMarketCoins(categoryRows.map(slimCoin), directory)
      .map((coin) => {
        const allowlistVerifiesLaunch = definition.provenanceMode === 'allowlist' && verifiedIds.has(coin.id);
        return {
          ...coin,
          launchpadVerified: Boolean(coin.identityVerified
            && (definition.provenanceMode === 'category' || allowlistVerifiesLaunch)),
          launchpadSource: definition.categoryUrl || definition.officialUrl,
          marketSource: 'CoinGecko current market snapshot',
          marketStatus: 'live',
          dexScreenerUrl: coin.chain && coin.contract
            ? `https://dexscreener.com/${encodeURIComponent(coin.chain)}/${encodeURIComponent(coin.contract)}`
            : null,
        };
      })
      : [];
    const fallbackKeys = new Set(fallbackRows.map((row) => `${row.chain}:${String(row.contract).toLowerCase()}`));
    const candidates = [
      ...dynamicCandidates.filter((row) => !fallbackIds.has(row.id)
        && !fallbackKeys.has(`${row.chain}:${String(row.contract).toLowerCase()}`)),
      ...fallbackRows,
    ];
    if (!categoryAvailable && fallbackRows.length && !categoryWarning && definition.categoryId) {
      categoryWarning = `Showing ${fallbackRows.length} exact-contract fallback record${fallbackRows.length === 1 ? '' : 's'}.`;
    }
    const projects = rankVerifiedLaunches(candidates, {
      excludeIds: definition.excludeProjectIds,
      maximum: 10,
    });
    let nativeMarket = definition.nativeToken ? launchMarketById.get(definition.nativeToken.id) || null : null;
    if (!nativeMarket) nativeMarket = exactNativesByLaunchpad.get(definition.id) || null;
    const projectsWithComparison = projects.map((project) => ({
      ...project,
      platformComparison: nativeMarket
        ? calculateMarketCapComparison(nativeMarket.mcap, project.mcap)
        : null,
    }));
    launchpads.push({
      id: definition.id,
      rank: ranked.some((row) => row.id === definition.id) ? index + 1 : null,
      rankingStatus: definition.rankingStatus || 'ranked',
      name: definition.name,
      chain: definition.chain,
      category: definition.category,
      logo: definition.logo,
      metrics: definition.metrics,
      metricsStale: definition.metricsStale,
      metricsAsOf: definition.metricsAsOf,
      nativeToken: definition.nativeToken ? {
        ...definition.nativeToken,
        marketCap: nativeMarket?.mcap || null,
        price: nativeMarket?.price || null,
      } : null,
      verifiedLaunchedTokens: candidates.filter((coin) => coin.launchpadVerified).length,
      topLaunchedToken: projectsWithComparison[0] || null,
      projects: projectsWithComparison,
      warning: categoryWarning,
      note: definition.note || null,
      coverage: sourceCoverage(
        definition,
        categoryAvailable,
        fallbackRows,
        Number.isFinite(definition.metrics.fees30d),
        definition.metricsStale,
      ),
      sources: [
        { label: definition.name, url: definition.officialUrl, logo: definition.logo },
        definition.docsUrl ? { label: definition.docsLabel || 'Docs', url: definition.docsUrl, logo: definition.logo } : null,
        ...(definition.researchSources || []),
        definition.feeSlugs[0]
          ? { label: 'DeFiLlama', url: `https://defillama.com/protocol/${definition.feeSlugs[0]}?fees=true` }
          : null,
        definition.categoryUrl ? { label: 'CoinGecko category', url: definition.categoryUrl } : null,
        { label: 'DEX Screener API', url: 'https://docs.dexscreener.com/api/reference' },
        { label: 'GeckoTerminal API', url: 'https://api.geckoterminal.com/docs/index.html' },
      ].filter(Boolean),
    });
  }

  return {
    ok: true,
    fetchedAt: Date.now(),
    metric: {
      key: 'fees30d',
      label: '30-day platform fees',
      source: 'DeFiLlama',
    },
    partial: launchpads.some((item) => item.warning || item.metricsStale || item.projects.length === 0),
    launchpads,
    candidateCount: LAUNCHPAD_DEFINITIONS.length,
    methodology: 'The ranked Top 5 uses DeFiLlama 30-day fees. Project rows require an exact contract and explicit provenance; CoinGecko, DEX Screener, and GeckoTerminal are used in that order without ticker matching.',
  };
}

async function loadMeme2026() {
  let marketRows = [];
  let marketWarning = null;
  try {
    const ids = MEME_2026_EVENTS.map((event) => event.marketId || event.id).join(',');
    marketRows = await fetchJSON(
      `${CG}/coins/markets?vs_currency=usd&ids=${encodeURIComponent(ids)}` +
      '&order=market_cap_desc&sparkline=false&price_change_percentage=24h',
      { timeout: 18_000 },
    );
  } catch (error) {
    marketWarning = `Current CoinGecko snapshot unavailable: ${error.message}`;
  }

  const currentById = new Map(marketRows.map((row) => [row.id, slimCoin(row)]));
  const calendarDaysBetween = (start, end) => {
    const startDay = Date.parse(`${String(start || '').slice(0, 10)}T00:00:00Z`);
    const endDay = Date.parse(`${String(end || '').slice(0, 10)}T00:00:00Z`);
    return Number.isFinite(startDay) && Number.isFinite(endDay)
      ? Math.max(0, Math.round((endDay - startDay) / 86_400_000))
      : null;
  };
  return {
    ok: true,
    partial: Boolean(marketWarning) || currentById.size < MEME_2026_EVENTS.length,
    fetchedAt: Date.now(),
    cutoffAt: '2026-08-11T23:59:59+07:00',
    source: 'CoinGecko live snapshots + linked threshold evidence',
    warning: marketWarning,
    methodology: {
      thresholdUsd: 100_000_000,
      windowStart: '2025-01-01',
      windowEnd: '2026-08-11',
      rule: 'The documented market-cap crossing must occur inside the 2025-2026 window; the token may have launched earlier.',
      completeness: 'Public-source set verified under the stated two-source method at the research cutoff; not an exhaustive on-chain census.',
    },
    events: MEME_2026_EVENTS.map((event) => {
      const current = currentById.get(event.marketId || event.id) || null;
      const athAt = current?.athDate || null;
      const athPrice = Number(current?.ath);
      return {
        ...event,
        current,
        priceAth: Number.isFinite(athPrice) && athPrice > 0 && athAt ? {
          price: athPrice,
          at: athAt,
          daysFromLaunch: calendarDaysBetween(event.launchAt, athAt),
          source: 'CoinGecko',
        } : null,
      };
    }),
  };
}

function slimNft(id, row) {
  const floorNative = Number(row?.floor_price?.native_currency);
  const floorUsd = Number(row?.floor_price?.usd);
  const change = Number(
    row?.floor_price_24h_percentage_change?.native_currency
    ?? row?.floor_price_in_usd_24h_percentage_change,
  );
  return {
    id,
    name: row?.name || null,
    image: row?.image?.small_2x || row?.image?.small || null,
    currency: row?.native_currency_symbol?.toUpperCase() || 'ETH',
    floorNative: Number.isFinite(floorNative) ? floorNative : null,
    floorUsd: Number.isFinite(floorUsd) ? floorUsd : null,
    floorChange24h: Number.isFinite(change) ? change : null,
    marketCapUsd: Number.isFinite(Number(row?.market_cap?.usd)) ? Number(row.market_cap.usd) : null,
    volume24hNative: Number.isFinite(Number(row?.volume_24h?.native_currency))
      ? Number(row.volume_24h.native_currency)
      : null,
    owners: Number.isFinite(Number(row?.number_of_unique_addresses))
      ? Number(row.number_of_unique_addresses)
      : null,
  };
}

/* Last good floor per collection. CoinGecko's public tier is a per-minute
   budget and one collection costs one request, so nine in a row is over the
   line no matter how they are paced — the first few succeed and the rest 429.
   Instead each pass refreshes only a slice, oldest first, and every other
   collection is served from this memo. Across a few passes the whole set stays
   current while the burst never exceeds the budget. */
const nftFloorMemo = new Map();
const NFT_MEMO_MAX_AGE = 60 * 60_000;
const NFT_SLICE = 4;
const NFT_REQUEST_GAP = 900;
const NFT_TIME_BUDGET = 40_000;

function slimOpenSeaCollection(slug, html) {
  const normalized = html.replaceAll('\\"', '"').replaceAll('\\/', '/');
  const marker = `"collectionBySlug":{"__typename":"Collection","slug":"${slug}"`;
  const offset = normalized.indexOf(marker);
  if (offset < 0) throw new Error(`OpenSea ${slug} collection payload missing`);
  const block = normalized.slice(offset, offset + 120_000);
  const number = (pattern) => {
    const match = block.match(pattern);
    return match && Number.isFinite(Number(match[1])) ? Number(match[1]) : null;
  };
  const text = (pattern) => block.match(pattern)?.[1] || null;
  const floorNative = number(/"floorPrice":\{"pricePerItem":\{"token":\{"unit":([0-9.eE+-]+)/);
  const currency = text(/"floorPrice":\{"pricePerItem":\{"token":\{"unit":[0-9.eE+-]+,"symbol":"([^"]+)"/);
  if (!Number.isFinite(floorNative) || !currency) throw new Error(`OpenSea ${slug} floor unavailable`);
  return {
    id: slug,
    name: text(/"name":"([^"]+)"/) || slug,
    image: text(/"imageUrl":"([^"]+)"/),
    currency,
    floorNative,
    floorUsd: number(/"floorPrice":\{"pricePerItem":\{.*?"usd":([0-9.eE+-]+)/),
    floorChange24h: number(/"oneDay":\{"floorPriceChange":([0-9.eE+-]+)/),
    marketCapUsd: null,
    volume24hNative: number(/"oneDay":\{.*?"volume":\{.*?"native":\{"symbol":"[^"]+","unit":([0-9.eE+-]+)/),
    owners: number(/"ownerCount":([0-9]+)/),
    provider: 'OpenSea',
  };
}

async function fetchOpenSeaCollection(slug) {
  const html = await fetchText(`${OPENSEA}/${encodeURIComponent(slug)}/overview`, { timeout: 16_000 });
  return slimOpenSeaCollection(slug, html);
}

async function fetchNftCollection(collection) {
  let lastError = null;
  for (const id of collection.ids) {
    try {
      const row = await fetchJSON(`${CG}/nfts/${encodeURIComponent(id)}`, {
        timeout: 12_000,
        retries: 0,
      });
      return { value: slimNft(id, row) };
    } catch (error) {
      lastError = error;
      /* Only a 404 means this candidate id is wrong and the next is worth a
         request. Anything else would fail the same way and just burn budget. */
      if (!/^404\b/.test(error.message || '')) break;
      await pause(NFT_REQUEST_GAP);
    }
  }
  if (collection.openSeaSlug) {
    try {
      return { value: await fetchOpenSeaCollection(collection.openSeaSlug) };
    } catch (error) {
      lastError = error;
    }
  }
  return { error: lastError };
}

async function loadNftFloors(requestedSlugs = []) {
  const startedAt = Date.now();
  const now = Date.now();
  const requested = new Set(requestedSlugs);
  const selected = requested.size
    ? NFT_COLLECTIONS.filter((collection) => requested.has(collection.slug))
    : NFT_COLLECTIONS;

  /* Never-fetched collections sort first, then the longest-since-refreshed. */
  const due = [...selected]
    .sort((a, b) => {
      const aAge = now - (nftFloorMemo.get(a.slug)?.savedAt ?? 0);
      const bAge = now - (nftFloorMemo.get(b.slug)?.savedAt ?? 0);
      return bAge - aAge;
    })
    .slice(0, NFT_SLICE);

  const warnings = [];
  let first = true;
  for (const collection of due) {
    if (Date.now() - startedAt > NFT_TIME_BUDGET) {
      warnings.push(`${collection.slug}: skipped, upstream time budget exhausted`);
      continue;
    }
    if (!first) await pause(NFT_REQUEST_GAP);
    first = false;

    const { value, error } = await fetchNftCollection(collection);
    if (value) {
      nftFloorMemo.set(collection.slug, { value, savedAt: Date.now() });
    } else {
      warnings.push(`${collection.slug}: ${error?.message || 'no upstream id resolved'}`);
    }
  }

  const collections = {};
  for (const collection of selected) {
    const memo = nftFloorMemo.get(collection.slug);
    if (!memo) continue;
    const age = Date.now() - memo.savedAt;
    if (age > NFT_MEMO_MAX_AGE) continue;
    collections[collection.slug] = age > 60_000
      ? { ...memo.value, stale: true, ageMs: age }
      : memo.value;
  }

  /* Lifetime volume is the second half of the historical inclusion rule and
     only OpenSea publishes it. Without a key this returns unavailable for
     every collection and the page keeps its sourced research — it never
     fails, and it never substitutes a 24h volume for a lifetime one. */
  const openSeaConfigured = openSea.isConfigured();
  let openSeaStats = {};
  if (openSeaConfigured) {
    openSeaStats = await openSea.getManyCollectionStats(
      selected.map((collection) => collection.openSeaSlug).filter(Boolean),
    );
    for (const collection of selected) {
      const stats = collection.openSeaSlug ? openSeaStats[collection.openSeaSlug] : null;
      if (!stats?.available) continue;
      const existing = collections[collection.slug] || { id: collection.slug };
      collections[collection.slug] = {
        ...existing,
        /* CoinGecko stays the floor of record where it resolved, so the two
           providers are never averaged into one number. */
        floorNative: existing.floorNative ?? stats.floorEth,
        lifetimeVolumeEth: stats.lifetimeVolumeEth,
        volume24hEth: stats.volume24hEth,
        owners: existing.owners ?? stats.owners,
        sales: stats.sales,
        openSeaFloorEth: stats.floorEth,
        openSeaFetchedAt: stats.fetchedAt,
        volumeSource: 'OpenSea',
        volumeCurrency: 'ETH',
      };
    }
  }

  const missing = selected.length - Object.keys(collections).length;
  return {
    ok: true,
    partial: missing > 0,
    fetchedAt: Date.now(),
    source: openSeaConfigured
      ? 'CoinGecko NFT API + OpenSea V2 collection stats'
      : 'CoinGecko NFT API + OpenSea public collection pages',
    /* Historical inclusion is now two conditions, not one floor threshold. */
    thresholds: {
      historicalPeakFloorEth: 0.1,
      historicalLifetimeVolumeEth: 25,
      nft2026Eth: 0.1,
    },
    openSea: openSeaConfigured
      ? { available: true, source: 'OpenSea V2', ttl: openSea.TTL }
      : { available: false, reason: openSea.MISSING_KEY.reason },
    memoMaxAgeMs: NFT_MEMO_MAX_AGE,
    refreshedThisPass: due.map((row) => row.slug),
    warning: missing ? `Live floor still filling in for ${missing} collection(s)` : null,
    warnings,
    collections,
  };
}

async function exchangeWeekly(provider, symbol) {
  if (provider === 'binance') {
    let lastError;
    for (const base of ['https://api.binance.com', 'https://api-gcp.binance.com', 'https://api1.binance.com']) {
      try {
        const rows = await fetchJSON(`${base}/api/v3/klines?symbol=${symbol}&interval=1w&limit=1000`, {
          timeout: 12_000,
          retries: 0,
        });
        return rows.map((row) => ({
          t: Number(row[0]), o: Number(row[1]), h: Number(row[2]),
          l: Number(row[3]), c: Number(row[4]), q: Number(row[7]),
        }));
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError || new Error('Binance unavailable');
  }

  if (provider === 'kraken') {
    const json = await fetchJSON(
      `https://api.kraken.com/0/public/OHLC?pair=${encodeURIComponent(symbol)}&interval=10080`,
      { timeout: 15_000, retries: 0 },
    );
    if (json.error?.length) throw new Error(json.error.join(', '));
    const key = Object.keys(json.result || {}).find((name) => name !== 'last');
    return (json.result?.[key] || []).map((row) => ({
      t: Number(row[0]) * 1000, o: Number(row[1]), h: Number(row[2]),
      l: Number(row[3]), c: Number(row[4]), q: Number(row[6]) * Number(row[5]),
    }));
  }

  if (provider === 'okx') {
    const json = await fetchJSON(
      `https://www.okx.com/api/v5/market/candles?instId=${encodeURIComponent(symbol)}&bar=1W&limit=300`,
      { timeout: 15_000, retries: 0 },
    );
    if (json.code !== '0') throw new Error(json.msg || `OKX ${json.code}`);
    return (json.data || []).map((row) => ({
      t: Number(row[0]), o: Number(row[1]), h: Number(row[2]),
      l: Number(row[3]), c: Number(row[4]), q: Number(row[7]),
    })).reverse();
  }

  throw new Error(`Unsupported provider ${provider}`);
}

async function loadCaseWeekly(id) {
  const definition = CASE_WEEKLY[id];
  if (!definition) throw new Error(`Unknown curated case ${id}`);
  const failed = [];
  for (const provider of definition.providers) {
    const symbol = definition.symbols[provider];
    if (!symbol) continue;
    try {
      const rows = (await exchangeWeekly(provider, symbol)).filter((row) =>
        [row.t, row.o, row.h, row.l, row.c].every(Number.isFinite) && row.c > 0);
      if (rows.length < 8) throw new Error('history is too short');
      return {
        ok: true,
        fetchedAt: Date.now(),
        provider: provider === 'okx' ? 'OKX' : provider === 'kraken' ? 'Kraken' : 'Binance',
        rows,
        failed,
      };
    } catch (error) {
      failed.push(`${provider}: ${error.message}`);
    }
  }
  throw new Error(`All weekly candle sources failed — ${failed.join('; ')}`);
}

function downsample(rows, maximum = 1200) {
  if (rows.length <= maximum) return rows;
  const step = Math.ceil(rows.length / maximum);
  return rows.filter((_, index) => index % step === 0 || index === rows.length - 1);
}

function nearest(rows, timestamp, tolerance = Number.POSITIVE_INFINITY) {
  if (!rows.length) return null;
  const best = rows.reduce((candidate, row) =>
    Math.abs(row.t - timestamp) < Math.abs(candidate.t - timestamp) ? row : candidate, rows[0]);
  return Math.abs(best.t - timestamp) <= tolerance ? best : null;
}

function buildPriceMilestones(rows, coin, launchAt, launchSnapshots = {}) {
  const launchT = Date.parse(launchAt);
  const day = 86400000;
  const launch = launchSnapshots.launch || {
    t: launchT,
    requestedAt: launchT,
    price: null,
    mcap: null,
    source: null,
    unavailable: true,
  };
  if (!rows.length) {
    return {
      launch,
      day7: launchSnapshots.day7 || null,
      day30: launchSnapshots.day30 || null,
      ath: Number.isFinite(coin?.ath)
        ? { t: Date.parse(coin.athDate), price: coin.ath, source: 'CoinGecko' }
        : null,
    };
  }
  const first = rows[0];
  const day7 = launchSnapshots.day7 || nearest(rows, launchT + 7 * day, 2 * day);
  const day30 = launchSnapshots.day30 || nearest(rows, launchT + 30 * day, 2 * day);
  const chartAth = rows.reduce((best, row) => row.price > best.price ? row : best, first);
  const ath = Number.isFinite(coin?.ath)
    ? { t: Date.parse(coin.athDate), price: coin.ath, source: 'CoinGecko' }
    : { ...chartAth, source: 'Yahoo Finance' };
  return {
    launch,
    first,
    day7,
    day30,
    ath,
  };
}

async function yahooHistory(symbol, id) {
  const json = await fetchJSON(
    `${YAHOO}/${encodeURIComponent(symbol)}?period1=0&period2=${Math.floor(Date.now() / 1000)}` +
    '&interval=1d&events=history',
    { timeout: 22_000 },
  );
  const result = json?.chart?.result?.[0];
  const expectedName = YAHOO_NAME_HINTS[id];
  const yahooName = `${result?.meta?.shortName || ''} ${result?.meta?.longName || ''}`.trim();
  if (expectedName && !expectedName.test(yahooName)) {
    throw new Error(`Yahoo ticker collision: ${symbol} resolved to ${yahooName || 'another asset'}`);
  }
  const timestamps = result?.timestamp || [];
  const closes = result?.indicators?.quote?.[0]?.close || [];
  const rows = timestamps
    .map((seconds, index) => ({ t: seconds * 1000, price: Number(closes[index]) }))
    .filter((row) => Number.isFinite(row.t) && Number.isFinite(row.price) && row.price > 0);
  if (!rows.length) throw new Error(`Yahoo history ${symbol} empty`);
  return rows;
}

async function coingeckoHistory(id) {
  let lastError;
  for (const days of ['max', '365']) {
    try {
      const json = await fetchJSON(
        `${CG}/coins/${encodeURIComponent(id)}/market_chart?vs_currency=usd&days=${days}&interval=daily`,
        { timeout: 22_000, retries: 0 },
      );
      return {
        prices: (json.prices || [])
          .map(([t, price]) => ({ t, price: Number(price) }))
          .filter((row) => Number.isFinite(row.price) && row.price > 0),
        marketCaps: (json.market_caps || [])
          .map(([t, mcap]) => ({ t, mcap: Number(mcap) }))
          .filter((row) => Number.isFinite(row.mcap) && row.mcap > 0),
        window: days === 'max' ? 'full public history' : '365d public window',
      };
    } catch (error) {
      lastError = error;
      await pause(700);
    }
  }
  throw lastError || new Error('CoinGecko history unavailable');
}

const historyDate = (timestamp) => {
  const date = new Date(timestamp);
  return [
    String(date.getUTCDate()).padStart(2, '0'),
    String(date.getUTCMonth() + 1).padStart(2, '0'),
    date.getUTCFullYear(),
  ].join('-');
};

async function coingeckoSnapshot(id, requestedAt) {
  const json = await fetchJSON(
    `${CG}/coins/${encodeURIComponent(id)}/history?date=${historyDate(requestedAt)}&localization=false`,
    { timeout: 18_000, retries: 1 },
  );
  const price = Number(json?.market_data?.current_price?.usd);
  const mcap = Number(json?.market_data?.market_cap?.usd);
  if (!(price > 0) && !(mcap > 0)) throw new Error(`no market snapshot for ${historyDate(requestedAt)}`);
  return {
    t: requestedAt,
    requestedAt,
    price: price > 0 ? price : null,
    mcap: mcap > 0 ? mcap : null,
    source: 'CoinGecko historical snapshot',
  };
}

async function coingeckoLaunchSnapshots(id, launchAt) {
  const launchT = Date.parse(launchAt);
  if (!Number.isFinite(launchT)) return { snapshots: {}, failures: ['invalid launch date'] };
  const day = 86400000;
  const definitions = [
    ['launch', launchT],
    ['day7', launchT + 7 * day],
    ['day30', launchT + 30 * day],
  ];
  const snapshots = {};
  const failures = [];
  for (const [key, timestamp] of definitions) {
    try {
      snapshots[key] = await coingeckoSnapshot(id, timestamp);
    } catch (error) {
      failures.push(`${key}: ${error.message || 'unavailable'}`);
    }
    await pause(900);
  }
  return { snapshots, failures };
}

async function currentCoin(id) {
  const rows = await fetchJSON(
    `${CG}/coins/markets?vs_currency=usd&ids=${encodeURIComponent(id)}` +
    '&order=market_cap_desc&sparkline=false&price_change_percentage=24h,7d',
  );
  if (!rows?.[0]) throw new Error(`CoinGecko coin ${id} empty`);
  return slimCoin(rows[0]);
}

async function loadTokenResearch({ id, chain, contract }) {
  let directory = null;
  try {
    directory = await coinDirectory();
  } catch {
    directory = null;
  }
  const identity = resolveCoinIdentity(directory, { id, chain, contract }) || {
    id: id || null,
    coingeckoId: id || null,
    symbol: null,
    name: null,
    chain: chain || null,
    contract: contract || null,
    explorer: null,
    verified: false,
  };

  let coin = null;
  let marketWarning = null;
  if (identity.coingeckoId) {
    try {
      coin = await currentCoin(identity.coingeckoId);
    } catch (error) {
      marketWarning = `Current market data unavailable: ${error.message}`;
    }
  } else {
    marketWarning = 'Market research unavailable for this token.';
  }

  return {
    ok: true,
    fetchedAt: Date.now(),
    identity: {
      ...identity,
      symbol: identity.symbol || coin?.sym || null,
      name: identity.name || coin?.name || null,
    },
    coin,
    partial: !coin,
    warning: marketWarning,
    sources: [
      identity.explorer ? { label: 'Explorer', url: identity.explorer } : null,
      identity.coingeckoId ? {
        label: 'CoinGecko',
        url: `https://www.coingecko.com/en/coins/${encodeURIComponent(identity.coingeckoId)}`,
      } : null,
    ].filter(Boolean),
  };
}

function slimDexPair(pair) {
  if (!pair) return null;
  return {
    chain: pair.chainId,
    dexName: pair.dexId,
    pairAddress: pair.pairAddress,
    url: pair.url,
    base: pair.baseToken?.symbol || null,
    quote: pair.quoteToken?.symbol || null,
    baseAddress: pair.baseToken?.address || null,
    quoteAddress: pair.quoteToken?.address || null,
    priceUsd: Number(pair.priceUsd) || null,
    marketCap: Number(pair.marketCap) || null,
    fdv: Number(pair.fdv) || null,
    liquidityUsd: Number(pair.liquidity?.usd) || null,
    volume24h: Number(pair.volume?.h24) || null,
    change24h: Number(pair.priceChange?.h24),
    pairCreatedAt: Number(pair.pairCreatedAt) || null,
  };
}

async function configuredDexPair({ id, chain, contract, pairAddress }) {
  const config = pairAddress && chain ? { chain, pairAddress } : DEX_PAIRS[id];
  if (!config) return null;
  const json = await fetchJSON(
    `${DEX}/latest/dex/pairs/${encodeURIComponent(config.chain)}/${encodeURIComponent(config.pairAddress)}`,
    { timeout: 12_000, retries: 1 },
  );
  const rawPair = json?.pair || json?.pairs?.[0];
  if (contract && !pairMatchesContract(rawPair, config.chain, contract)) return null;
  return slimDexPair(rawPair);
}

async function discoverDexPair({ id, chain: requestedChain, contract: requestedContract }) {
  let chain = requestedChain;
  let address = requestedContract;
  if (!chain || !address || address === 'native') {
    if (!id) return null;
    const metadata = await fetchJSON(
      `${CG}/coins/${encodeURIComponent(id)}?localization=false&tickers=false&market_data=false` +
      '&community_data=false&developer_data=false&sparkline=false',
      { timeout: 18_000, retries: 0 },
    );
    const platformEntry = Object.entries(metadata?.platforms || {})
      .find(([platform, contract]) => PLATFORM_TO_DEX_CHAIN[platform] && String(contract || '').trim());
    if (!platformEntry) return null;
    const [platform, contract] = platformEntry;
    chain = PLATFORM_TO_DEX_CHAIN[platform];
    address = contract;
  }
  const rows = await fetchJSON(
    `${DEX}/token-pairs/v1/${encodeURIComponent(chain)}/${encodeURIComponent(address)}`,
    { timeout: 12_000, retries: 1 },
  );
  return slimDexPair(chooseDexPair(Array.isArray(rows) ? rows : [], chain, address));
}

async function resolveDexPair(args) {
  let pair = null;
  let warning = null;
  try {
    pair = await configuredDexPair(args);
  } catch {
    pair = null;
  }
  if (!pair) {
    try {
      pair = await discoverDexPair(args);
    } catch {
      warning = 'DEX pair discovery is temporarily unavailable.';
    }
  }
  return { pair, warning };
}

async function firstFifteenMinuteCandle(pair) {
  const network = GECKO_NETWORKS[pair?.chain];
  if (!network || !pair?.pairAddress || !pair?.pairCreatedAt) return null;
  const before = Math.floor(pair.pairCreatedAt / 1000) + 6 * 60 * 60;
  const url = `${GECKO_TERMINAL}/networks/${encodeURIComponent(network)}` +
    `/pools/${encodeURIComponent(pair.pairAddress)}/ohlcv/minute` +
    `?aggregate=15&before_timestamp=${before}&limit=100&currency=usd&token=base`;
  const json = await fetchJSON(url, { timeout: 9_000, retries: 0 });
  const candles = (json?.data?.attributes?.ohlcv_list || [])
    .map((row) => ({
      t: Number(row[0]) * 1000,
      open: Number(row[1]),
      high: Number(row[2]),
      low: Number(row[3]),
      close: Number(row[4]),
      volume: Number(row[5]),
    }))
    .filter((row) => Number.isFinite(row.t) && row.close > 0)
    .sort((a, b) => a.t - b.t);
  const lower = pair.pairCreatedAt - 15 * 60 * 1000;
  const upper = pair.pairCreatedAt + 24 * 60 * 60 * 1000;
  return candles.find((row) => row.t >= lower && row.t <= upper) || null;
}

async function loadDexLaunch({ id, chain, contract, pairAddress }) {
  const resolutionKey = `dexpair:${chain || 'auto'}:${contract || id}:${pairAddress || 'resolve'}`;
  const resolved = await cached(
    resolutionKey,
    TTL.dexPair,
    () => resolveDexPair({ id, chain, contract, pairAddress }),
  );
  let pair = resolved.pair || null;
  let discoveryWarning = resolved.warning || null;
  if (pair && resolved.cache !== 'miss') {
    try {
      pair = await configuredDexPair({
        chain: pair.chain,
        contract: contract || pair.baseAddress,
        pairAddress: pair.pairAddress,
      });
    } catch {
      pair = { ...pair, stale: true };
      discoveryWarning = 'Live DEX refresh delayed; the last exact-pair snapshot is shown.';
    }
  }
  if (!pair) {
    return {
      ok: true,
      fetchedAt: Date.now(),
      id,
      chain: chain || null,
      contract: contract || null,
      pair: null,
      launch: null,
      warning: discoveryWarning || 'No exact contract-matched DEX pair was found.',
    };
  }

  let candle = null;
  try {
    const candleKey = `dexcandle:${pair.chain}:${pair.pairAddress}`;
    const priorCandle = cache.get(candleKey)?.value?.candle;
    const candleResult = await cached(
      candleKey,
      priorCandle ? TTL.dexCandle : 60 * 60_000,
      async () => ({ candle: await firstFifteenMinuteCandle(pair) }),
    );
    candle = candleResult.candle;
  } catch {
    candle = null;
  }
  const impliedSupply = pair.priceUsd > 0 && pair.marketCap > 0
    ? pair.marketCap / pair.priceUsd
    : pair.priceUsd > 0 && pair.fdv > 0
      ? pair.fdv / pair.priceUsd
      : null;
  const metricKind = pair.marketCap > 0 ? 'market-cap proxy' : pair.fdv > 0 ? 'FDV estimate' : null;
  const valuation = candle?.close > 0 && impliedSupply > 0 ? candle.close * impliedSupply : null;

  return {
    ok: true,
    fetchedAt: Date.now(),
    id,
    chain: chain || pair.chain,
    contract: contract || pair.baseAddress,
    pair,
    launch: candle ? {
      t: candle.t,
      price: candle.close,
      valuation,
      metricKind,
      candleMinutes: 15,
      source: 'GeckoTerminal 15m OHLCV + DEX Screener current implied supply',
      methodology: metricKind
        ? `First 15m close multiplied by current implied ${pair.marketCap > 0 ? 'circulating' : 'fully diluted'} supply.`
        : 'First 15m close; valuation unavailable because current implied supply is unavailable.',
    } : null,
    warning: discoveryWarning || (candle
      ? 'Launch valuation is a proxy, not an exact historical circulating-supply snapshot.'
      : 'The first 15-minute OHLCV candle was not returned by the public source.'),
  };
}

async function loadHistory(id, symbol) {
  const eventRecord = MEME_2026_EVENTS.find((event) => event.id === id);
  const marketId = eventRecord?.marketId || id;
  const launchAt = CASE_WEEKLY[id]?.launchAt || eventRecord?.launchAt || null;
  const overviewCoin = cache.get('overview')?.value?.memecoins?.find((row) => row.id === marketId) || null;
  let prefetchedCoin = overviewCoin;
  let resolvedSymbol = String(symbol || overviewCoin?.sym || '').trim().toUpperCase();
  if (!resolvedSymbol) {
    try {
      prefetchedCoin = await currentCoin(marketId);
      resolvedSymbol = String(prefetchedCoin?.sym || '').trim().toUpperCase();
    } catch {
      prefetchedCoin = null;
    }
  }
  const yahooSymbol = resolvedSymbol ? `${resolvedSymbol}-USD` : '';
  const [coinResult, yahooResult, geckoResult] = await Promise.allSettled([
    prefetchedCoin ? Promise.resolve(prefetchedCoin) : currentCoin(marketId),
    YAHOO_NAME_HINTS[id] && yahooSymbol
      ? yahooHistory(yahooSymbol, id)
      : Promise.reject(new Error('No verified Yahoo identity mapping')),
    coingeckoHistory(marketId),
  ]);
  const coin = coinResult.status === 'fulfilled' ? coinResult.value : null;
  const yahooRows = yahooResult.status === 'fulfilled' ? yahooResult.value : [];
  const gecko = geckoResult.status === 'fulfilled'
    ? geckoResult.value
    : { prices: [], marketCaps: [], window: null };
  const priceRows = gecko.prices.length ? gecko.prices : yahooRows;

  if (!coin && !priceRows.length && !gecko.marketCaps.length && !CASE_WEEKLY[id] && !eventRecord) {
    throw new Error('Historical data unavailable');
  }

  const marketCapPeak365d = gecko.marketCaps.length
    ? gecko.marketCaps.reduce((best, row) => row.mcap > best.mcap ? row : best, gecko.marketCaps[0])
    : null;

  return {
    ok: true,
    partial: !coin?.ath || !gecko.marketCaps.length,
    fetchedAt: Date.now(),
    id,
    symbol: resolvedSymbol,
    launchAt,
    coin,
    priceHistory: downsample(priceRows),
    marketCapHistory365d: downsample(gecko.marketCaps),
    milestones: buildPriceMilestones(
      priceRows,
      coin,
      launchAt || new Date(priceRows[0]?.t || Date.now()).toISOString(),
      {},
    ),
    launchHistoryFailures: ['First 15m launch data is loaded separately from the DEX launch endpoint.'],
    marketCapPeak365d,
    source: {
      priceHistory: gecko.prices.length ? `CoinGecko (${gecko.window})` : yahooRows.length ? 'Yahoo Finance' : null,
      marketCapHistory: gecko.marketCaps.length ? `CoinGecko (${gecko.window})` : null,
      launchMilestones: null,
      current: coin ? 'CoinGecko' : null,
    },
    sources: [
      {
        label: 'CoinGecko market data',
        url: `https://www.coingecko.com/en/coins/${encodeURIComponent(id)}`,
      },
      {
        label: 'Yahoo Finance price history',
        url: yahooSymbol
          ? `https://finance.yahoo.com/quote/${encodeURIComponent(yahooSymbol)}/history/`
          : null,
      },
    ].filter((source) => source.url),
  };
}

export async function getMarketPayload(urlLike) {
  const url = urlLike instanceof URL ? urlLike : new URL(urlLike, 'http://localhost');
  const resource = url.searchParams.get('resource') || 'overview';

  if (resource === 'health') {
    return { ok: true, fetchedAt: Date.now(), service: 'market-data' };
  }
  if (resource === 'ticker') {
    return cached('ticker', TTL.ticker, loadTicker);
  }
  if (resource === 'token') {
    const id = url.searchParams.get('id');
    const chain = url.searchParams.get('chain');
    const contract = url.searchParams.get('contract');
    if (!id && !(chain && contract)) {
      return { ok: false, status: 400, error: 'chain + contract or id is required' };
    }
    const key = `token:${chain || 'auto'}:${contract || id}`;
    return cached(key, TTL.tokenSnapshot, () => loadTokenResearch({ id, chain, contract }));
  }
  if (resource === 'history') {
    const id = url.searchParams.get('id');
    const symbol = url.searchParams.get('symbol');
    if (!id) {
      return { ok: false, status: 400, error: 'id is required' };
    }
    const key = `history:${id}:${symbol || 'auto'}`;
    const partial = cache.get(key)?.value?.partial;
    return cached(key, partial ? 10 * 60_000 : TTL.history, () => loadHistory(id, symbol));
  }
  if (resource === 'dexlaunch') {
    const id = url.searchParams.get('id');
    const chain = url.searchParams.get('chain');
    const contract = url.searchParams.get('contract');
    const pairAddress = url.searchParams.get('pairAddress');
    if (!id && !(chain && contract)) {
      return { ok: false, status: 400, error: 'chain + contract or id is required' };
    }
    const key = `dexlaunch:${chain || 'auto'}:${contract || id}:${pairAddress || 'resolve'}`;
    return cached(key, TTL.dexLaunch, () => loadDexLaunch({ id, chain, contract, pairAddress }));
  }
  if (resource === 'sentiment') {
    return cached('sentiment', TTL.sentiment, loadSentiment);
  }
  if (resource === 'launchpads') {
    return cached('launchpads', TTL.launchpads, loadLaunchpads);
  }
  if (resource === 'meme2026') {
    return cached('meme2026', TTL.meme2026, loadMeme2026);
  }
  if (resource === 'nft') {
    /* A rate-limited pass is retried sooner than a complete one, so the set
       fills in over a few cycles instead of waiting out the full TTL. */
    const slugs = [...new Set((url.searchParams.get('slugs') || '').split(',').map((value) => value.trim()).filter(Boolean))].sort();
    const key = `nft:${slugs.join(',') || 'all'}`;
    const partial = cache.get(key)?.value?.partial;
    return cached(key, partial ? 60_000 : TTL.nftFloors, () => loadNftFloors(slugs));
  }
  if (resource === 'caseweekly') {
    const id = url.searchParams.get('id');
    if (!id) return { ok: false, status: 400, error: 'id is required' };
    return cached(`caseweekly:${id}`, TTL.caseWeekly, () => loadCaseWeekly(id));
  }
  return cached('overview', TTL.overview, loadOverview);
}
