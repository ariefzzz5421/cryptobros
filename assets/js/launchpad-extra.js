/* ============================================================
   launchpad-extra.js — build-time snapshots merged into the live
   launchpad payload at render time.

   Two datasets the live API does not carry:
   - LAUNCHPAD_VOLUME: trailing-30d DEX trading volume per launchpad,
     from DeFiLlama's DEX overview (the launchpad's own DEX protocol —
     for Pump.fun that is the bonding-curve protocol "pump.fun", not
     the separate PumpSwap AMM). Launchpads with no launchpad-specific
     DEX series on DeFiLlama (Bags, and BONK.fun — its tokens trade
     inside Raydium LaunchLab's aggregate) are absent here and
     render "—".
   - TOKEN_CREATORS: the verified creator/deployer address of record
     per token contract. Basis per launchpad:
       Pump.fun — the coin record on pump.fun (creator field).
       Virtuals (Base) + Pons (Robinhood Chain) — the chain
         explorer's contract-creator record (Blockscout
         creator_address_hash; for several tokens this is the
         launchpad's own deployer/factory contract).
       BONK.fun — the Metaplex metadata verified creator (share 100,
         signed). All three tokens record one platform wallet.
       Bags — first signer of the mint's creation transaction.
     Tokens absent here have no creator verified from a primary
     record and render no creator row. Four.meme tokens are absent:
     BscScan is key-walled and public BSC RPCs are not archival, so
     no creator record could be verified for them.

   Captured 2026-11-30. Nothing here is estimated.
   ============================================================ */

export const LAUNCHPAD_VOLUME_AS_OF = '2026-11-30';

export const LAUNCHPAD_VOLUME = {
  pumpfun: { volume30dUsd: 2948406558, dexSlug: 'pump.fun', sourceUrl: 'https://api.llama.fi/summary/dexs/pump.fun' },
  pons: { volume30dUsd: 76444475, dexSlug: 'pons-v2', sourceUrl: 'https://api.llama.fi/summary/dexs/pons-v2' },
  fourmeme: { volume30dUsd: 19723165, dexSlug: 'four.meme', sourceUrl: 'https://api.llama.fi/summary/dexs/four.meme' },
  virtuals: { volume30dUsd: 335105, dexSlug: 'virtuals-protocol', sourceUrl: 'https://api.llama.fi/summary/dexs/virtuals-protocol' },
  montra: { volume30dUsd: 219718049, dexSlug: 'montra', sourceUrl: 'https://api.llama.fi/summary/dexs/montra' },
};

export function launchpadVolume(id) {
  return LAUNCHPAD_VOLUME[id] || null;
}

/* Keys: Solana mints exactly as issued; EVM contracts lowercased. */
export const TOKEN_CREATORS = {
  /* Pump.fun — pump.fun coin records */
  '9BB6NFEcjBCtnNLFko2FqVQBq8HHM13kCyYcdQbgpump': 'HyYNVYmnFmi87NsQqWzLJhUTPBKQUfgfhdbBa554nMFF',
  'Dfh5DzRgSvvCFDoYc2ciTkMrbDfRKybA4SoFbPmApump': '4t7dHZcUzNC96d79won5TRZsvwP1bumhPNf3awR5BHdu',
  '9cRCn9rGT8V2imeM2BaKs13yhMEais3ruM3rPvTGpump': 'yHCxHBEaJW5tbndqC8JciSThr7U1cqLpdcsvHcx6PRe',
  'J1Wpmugrooj1yMyQKrdZ2vwRXG5rhfx3vTnYE39gpump': 'D6UYStkCPETm5uAyF7sBbt5yKgvuC5P6PmmYRaNTE3pW',
  '9PR7nCP9DpcUotnDPVLUBUZKu5WAYkwrCUx9wDnSpump': '5W7UZNQk6oCFbNdPowRJZpByErqzifQFVNVtN4uKb3cV',
  /* Virtuals Protocol (Base) — Blockscout contract-creator records */
  '0xa4a2e2ca3fbfe21aed83471d28b6f65a233c6e00': '0x71B8EFC8BCaD65a5D9386D07f2Dff57ab4EAf533',
  '0x407a5fb66cb1b3d50004f7091c08a27b42ba6d6f': '0x29ED8D74877F5a4aBC7D324aD83ed9BA750Dbcb2',
  '0x4f9fd6be4a90f2620860d680c0d4d5fb53d1a825': '0x71B8EFC8BCaD65a5D9386D07f2Dff57ab4EAf533',
  '0x55cd6469f597452b5a7536e2cd98fde4c1247ee4': '0x41a0F5b16B10748d594B471850bD7488F929bebA',
  '0x1c4cca7c5db003824208adda61bd749e55f463a3': '0x94Bf9622348Cf5598D9A491Fa809194Cf85A0D61',
  '0x731814e491571a2e9ee3c5b1f7f3b962ee8f4870': '0x71B8EFC8BCaD65a5D9386D07f2Dff57ab4EAf533',
  '0x1185cb5122edad199bdbc0cbd7a0457e448f23c7': '0x94Bf9622348Cf5598D9A491Fa809194Cf85A0D61',
  '0x6112b8714221bbd96ae0a0032a683e38b475d06c': '0x71B8EFC8BCaD65a5D9386D07f2Dff57ab4EAf533',
  '0x4f81837c2f4a189a0b69370027cc2627d93785b4': '0x71B8EFC8BCaD65a5D9386D07f2Dff57ab4EAf533',
  /* Pons (Robinhood Chain) — Blockscout contract-creator records */
  '0x7fe995a80075df3dc8ae11a9b82c7fe4202cd87f': '0xA5aAb3F0c6EeadF30Ef1D3Eb997108E976351feB',
  '0x62c71cd34a52c30d894419cbcc55db2afa8032ea': '0xA5aAb3F0c6EeadF30Ef1D3Eb997108E976351feB',
  '0x51fb76be80ab6daaa345d818f4e06441816b4fea': '0xA5aAb3F0c6EeadF30Ef1D3Eb997108E976351feB',
  '0x8ecea3d0e648db646d824aa51eedeb16ac3d6878': '0x0c37a24F5D23A486FA692d1500881d698B1F77a4',
  /* Bags — fee payer of the mint-creation transaction (first signer).
     Only HoldFlow's history is short enough to page to its creation
     transaction; the other Bags mints carry six-figure signature
     histories that could not be paged back to their creation. */
  'Es4RvTdJNyJZ3iCDvQ2vnd1QhB49dWB8Pug4kbrNBAGS': 'ADMNwg6TjZz6hs9F9rgH7PDLoTcJEVuCcXML6oQkJXU2',
  /* BONK.fun — Metaplex metadata verified creator (platform wallet) */
  'Dz9mQ9NzkBcCsuGPFJ3r1bS4wgqKMHBPiVuniW8Mbonk': 'WLHv2UAZm6z4KyaaELi5pjdbJh6RESMva1Rnn8pJVVh',
  '8SkfuQkYNTskoQUbbjr2JbZQeqQV9egnJXgfMXf5bonk': 'WLHv2UAZm6z4KyaaELi5pjdbJh6RESMva1Rnn8pJVVh',
  'HtTYHz1Kf3rrQo6AqDLmss7gq5WrkWAaXn3tupUZbonk': 'WLHv2UAZm6z4KyaaELi5pjdbJh6RESMva1Rnn8pJVVh',
};

export function tokenCreator(contract) {
  if (!contract) return null;
  return TOKEN_CREATORS[contract] || TOKEN_CREATORS[String(contract).toLowerCase()] || null;
}

/* The detail-endpoint slug for a launchpad, derived from its display
   name (Pump.fun → pump-fun, BONK.fun → bonk-fun). The generator
   (scripts/generate-launchpad-pages.cjs) carries the same rule, so
   the index links and the generated paths cannot drift apart. */
export function launchpadSlug(name) {
  return String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/* ------------------------------------------------------------
   Round #28 additions — two more build-time snapshots.

   LAUNCHPAD_CUMULATIVE: all-time protocol revenue per launchpad,
   the sum of the full daily revenue series on DeFiLlama
   (api.llama.fi/summary/fees/<feeSlug>?dataType=dailyRevenue,
   totalDataChart) — the same source and method as the Projects
   cumulative totals. Pons sums its two protocol slugs (pons-v1 +
   pons-v2); firstDate is the first recorded day across them.
   TOKEN_MARKET_CAPS: current market cap per verified launch
   token, from the DEX Screener API
   (api.dexscreener.com/latest/dex/tokens/<contract>) — the
   highest-liquidity pair reporting a figure wins; basis records
   whether that figure was the pair's marketCap or only its fdv.
   Tokens DEX Screener does not index at all (WAI Combinator and
   Seraph by Virtuals returned no pairs) are absent and render
   "—". Keys follow TOKEN_CREATORS: Solana mints exactly as
   issued, EVM contracts lowercased.

   Captured 2026-12-01. Nothing here is estimated.
   ------------------------------------------------------------ */

export const LAUNCHPAD_SNAPSHOT_AS_OF = '2026-12-01';

export const LAUNCHPAD_CUMULATIVE = {
  pumpfun: { revenueAllTime: 1213586862, firstDate: '2024-03-01', feeSlugs: ['pump.fun'], sourceUrl: 'https://api.llama.fi/summary/fees/pump.fun?dataType=dailyRevenue' },
  pons: { revenueAllTime: 37225985, firstDate: '2026-07-13', feeSlugs: ['pons-v1', 'pons-v2'], sourceUrl: 'https://api.llama.fi/summary/fees/pons-v1?dataType=dailyRevenue' },
  virtuals: { revenueAllTime: 42249902, firstDate: '2024-10-16', feeSlugs: ['virtuals-protocol'], sourceUrl: 'https://api.llama.fi/summary/fees/virtuals-protocol?dataType=dailyRevenue' },
  fourmeme: { revenueAllTime: 98161858, firstDate: '2024-09-24', feeSlugs: ['four.meme'], sourceUrl: 'https://api.llama.fi/summary/fees/four.meme?dataType=dailyRevenue' },
  bags: { revenueAllTime: 32437297, firstDate: '2025-05-11', feeSlugs: ['bags'], sourceUrl: 'https://api.llama.fi/summary/fees/bags?dataType=dailyRevenue' },
  bonkfun: { revenueAllTime: 46853800, firstDate: '2025-05-04', feeSlugs: ['bonk.fun-launchpad'], sourceUrl: 'https://api.llama.fi/summary/fees/bonk.fun-launchpad?dataType=dailyRevenue' },
  montra: { revenueAllTime: 901934, firstDate: '2026-11-05', feeSlugs: ['montra'], sourceUrl: 'https://api.llama.fi/summary/fees/montra?dataType=dailyRevenue' },
};

export function launchpadCumulative(id) {
  return LAUNCHPAD_CUMULATIVE[id] || null;
}

/* Round #43: company facts per launchpad — founding year, the people
   or team running it, and the source each fact was taken from.
   Sources stay in the data (the owner's backend-only rule); the UI
   renders only the year and the runners line. foundedNote carries
   the fuller dated detail for the record and is not rendered.
   name / logo / chain mirror server/launchpad-config.mjs verbatim so
   the company board can render all seven launchpads from baked data
   alone — the live payload's own selection omits Virtuals, the board
   must not. iconChain is the chain whose mark sits beside the name
   (Virtuals is multi-chain; its native token lives on Base). */
export const LAUNCHPAD_COMPANY = {
  pumpfun: {
    name: 'Pump.fun', logo: '/assets/img/platforms/pump.fun.webp', chain: 'Solana', iconChain: 'Solana',
    founded: '2023',
    foundedNote: 'Baton Corporation Ltd, incorporated Mar 2023; product launched 19 Jan 2024',
    runners: 'Noah Tweedale, Alon Cohen, Dylan Kerler',
    source: { label: 'CoinDesk — Pump.fun FAQ', url: 'https://www.coindesk.com/price/pump-fun/news' },
  },
  fourmeme: {
    name: 'Four.meme', logo: '/assets/img/platforms/four.meme.webp', chain: 'BNB Chain', iconChain: 'BNB Chain',
    founded: '2024',
    foundedNote: 'Product launched 3 Jul 2024, incubated by the BinaryX team (now Four)',
    runners: 'BinaryX (Four) team — founders undisclosed',
    source: { label: 'Gate Learn — Four.meme explainer', url: 'https://www.gate.com/learn/articles/xploring-four-meme-the-bnb-chain-memecoin-launchpad/8692' },
  },
  bonkfun: {
    name: 'BONK.fun', logo: '/assets/img/platforms/bonk.fun.webp', chain: 'Solana', iconChain: 'Solana',
    founded: '2025',
    foundedNote: 'Launched 25 Apr 2025 as LetsBonk.fun, built by BONK community members on Raydium LaunchLab',
    runners: 'BONK community team · Tom (@SolportTom)',
    source: { label: 'CoinDesk via Cointeeth', url: 'https://www.cointeeth.com/en/news-flash/792231' },
  },
  pons: {
    name: 'Pons', logo: '/assets/img/platforms/pons.webp', chain: 'Robinhood Chain', iconChain: 'Robinhood Chain',
    founded: '2026',
    foundedNote: 'Launched 13 Jul 2026 on Robinhood Chain; operated by Pons Labs, LLC',
    runners: 'Ozzy (@MEADGod) — team pseudonymous',
    source: { label: 'DataWallet — Pons Explained', url: 'https://www.datawallet.com/crypto/pons-explained' },
  },
  bags: {
    name: 'Bags', logo: 'https://bags.fm/icon.png?e952db43040dbe33', chain: 'Solana', iconChain: 'Solana',
    founded: '2025',
    foundedNote: 'Launched May 2025 (DL News); Bags Holdings, Inc.',
    runners: 'Finn Bags (founder & CEO)',
    source: { label: 'DL News', url: 'https://www.dlnews.com/articles/defi/pump-fun-rival-bags-secures-1bn-user-trading-volume/' },
  },
  virtuals: {
    name: 'Virtuals Protocol', logo: '/assets/img/platforms/virtuals-protocol.webp', chain: 'Multi-chain', iconChain: 'Base',
    founded: '2021',
    foundedNote: 'Founded 2021 as PathDAO; relaunched as Virtuals Protocol Dec 2023–Jan 2024',
    runners: 'Jansen Teng, Wee Kee Tiew',
    source: { label: 'Blockworks Intel — Virtuals Protocol FAQ', url: 'https://app.blockworks.com/projects/virtuals-protocol/faq' },
  },
  montra: {
    name: 'Montra', logo: 'https://icons.llamao.fi/icons/protocols/montra?w=48&h=48', chain: 'Elysium', iconChain: 'Elysium',
    founded: '2026',
    foundedNote: 'Launched 9 Nov 2026 alongside Elysium mainnet (Kinetiq L2); MONTRA token launched 10 Nov 2026; team previously ran the LetsCash launchpad for Cash Cat',
    runners: 'Spinor (@spinor_) — team pseudonymous, founders undisclosed',
    source: { label: 'Outposts (Kinetiq)', url: 'https://outposts.io/project/kinetiq/article/montra-celebrates-a-week-of-launches-on-elysium-cmwmej0k6000408lcy1xmku28' },
  },
};

export function launchpadCompany(id) {
  return LAUNCHPAD_COMPANY[id] || null;
}

export const TOKEN_MARKET_CAPS = {
  'Dfh5DzRgSvvCFDoYc2ciTkMrbDfRKybA4SoFbPmApump': { marketCapUsd: 15096487, basis: 'marketCap', chainId: 'solana' },
  '9BB6NFEcjBCtnNLFko2FqVQBq8HHM13kCyYcdQbgpump': { marketCapUsd: 85218571, basis: 'marketCap', chainId: 'solana' },
  '9cRCn9rGT8V2imeM2BaKs13yhMEais3ruM3rPvTGpump': { marketCapUsd: 16567818, basis: 'marketCap', chainId: 'solana' },
  'J1Wpmugrooj1yMyQKrdZ2vwRXG5rhfx3vTnYE39gpump': { marketCapUsd: 3933391, basis: 'marketCap', chainId: 'solana' },
  '9PR7nCP9DpcUotnDPVLUBUZKu5WAYkwrCUx9wDnSpump': { marketCapUsd: 50098895, basis: 'marketCap', chainId: 'solana' },
  '0x7fe995a80075df3dc8ae11a9b82c7fe4202cd87f': { marketCapUsd: 6554030, basis: 'marketCap', chainId: 'robinhood' },
  '0x62c71cd34a52c30d894419cbcc55db2afa8032ea': { marketCapUsd: 220620, basis: 'marketCap', chainId: 'robinhood' },
  '0x51fb76be80ab6daaa345d818f4e06441816b4fea': { marketCapUsd: 4502, basis: 'marketCap', chainId: 'robinhood' },
  '0x8ecea3d0e648db646d824aa51eedeb16ac3d6878': { marketCapUsd: 10510, basis: 'marketCap', chainId: 'robinhood' },
  '0xa4a2e2ca3fbfe21aed83471d28b6f65a233c6e00': { marketCapUsd: 54252896, basis: 'marketCap', chainId: 'base' },
  '0x407a5fb66cb1b3d50004f7091c08a27b42ba6d6f': { marketCapUsd: 7146679, basis: 'marketCap', chainId: 'base' },
  '0x4f9fd6be4a90f2620860d680c0d4d5fb53d1a825': { marketCapUsd: 12716572, basis: 'marketCap', chainId: 'base' },
  '0x55cd6469f597452b5a7536e2cd98fde4c1247ee4': { marketCapUsd: 2283041, basis: 'marketCap', chainId: 'base' },
  '0x1c4cca7c5db003824208adda61bd749e55f463a3': { marketCapUsd: 2206974, basis: 'marketCap', chainId: 'base' },
  '0x731814e491571a2e9ee3c5b1f7f3b962ee8f4870': { marketCapUsd: 644313, basis: 'marketCap', chainId: 'base' },
  '0x1185cb5122edad199bdbc0cbd7a0457e448f23c7': { marketCapUsd: 33589, basis: 'marketCap', chainId: 'base' },
  '0x924fa68a0fc644485b8df8abfa0a41c2e7744444': { marketCapUsd: 473595237, basis: 'marketCap', chainId: 'bsc' },
  '0x997a58129890bbda032231a52ed1ddc845fc18e1': { marketCapUsd: 18400509, basis: 'marketCap', chainId: 'bsc' },
  '0xeccbb861c0dda7efd964010085488b69317e4444': { marketCapUsd: 14489157, basis: 'marketCap', chainId: 'bsc' },
  '0xcaae2a2f939f51d97cdfa9a86e79e3f085b799f3': { marketCapUsd: 10597520, basis: 'marketCap', chainId: 'bsc' },
  '4UeLCRqARmfb6e6KQijtiktqqXUxbfk6jZng7DhuBAGS': { marketCapUsd: 307252, basis: 'marketCap', chainId: 'solana' },
  'HmTi3CQfKfXWbn1tNoiAxH7GzMV7L3tDAmPWabZEBAGS': { marketCapUsd: 6207, basis: 'marketCap', chainId: 'solana' },
  'FBaQqJAuYkuKQpAcDuHtuupSPpqi33fbTxKXSjLDQory': { marketCapUsd: 100641, basis: 'marketCap', chainId: 'solana' },
  'Es4RvTdJNyJZ3iCDvQ2vnd1QhB49dWB8Pug4kbrNBAGS': { marketCapUsd: 4454, basis: 'marketCap', chainId: 'solana' },
  '5c4HyD2rSShqnTsf5z3SaoD2H3GE452u2CUuYjviBAGS': { marketCapUsd: 90108, basis: 'marketCap', chainId: 'solana' },
  'Dz9mQ9NzkBcCsuGPFJ3r1bS4wgqKMHBPiVuniW8Mbonk': { marketCapUsd: 91997762, basis: 'marketCap', chainId: 'solana' },
  '8SkfuQkYNTskoQUbbjr2JbZQeqQV9egnJXgfMXf5bonk': { marketCapUsd: 50451, basis: 'marketCap', chainId: 'solana' },
  'HtTYHz1Kf3rrQo6AqDLmss7gq5WrkWAaXn3tupUZbonk': { marketCapUsd: 1773588, basis: 'marketCap', chainId: 'solana' },
};

export function tokenMarketCap(contract) {
  if (!contract) return null;
  return TOKEN_MARKET_CAPS[contract] || TOKEN_MARKET_CAPS[String(contract).toLowerCase()] || null;
}

/* The direct DEX Screener token URL (dexscreener.com/<chain>/<contract>).
   The chain slug comes from the baked pair record when the token is
   indexed; otherwise the launch config's own chain value, which for
   every chain these launchpads use is already the DexScreener slug. */
const DEXSCREENER_CHAIN_SLUGS = new Set(['solana', 'base', 'bsc', 'robinhood', 'ethereum']);

export function dexScreenerTokenUrl(contract, chain) {
  if (!contract) return null;
  const baked = tokenMarketCap(contract);
  const slug = baked?.chainId || (DEXSCREENER_CHAIN_SLUGS.has(String(chain || '').toLowerCase())
    ? String(chain).toLowerCase() : null);
  return slug ? `https://dexscreener.com/${slug}/${contract}` : null;
}

/* Creator-address explorer links, per chain: the address page on the
   chain's canonical explorer (the same hosts server/market-service.mjs
   uses for token explorer links; accounts use /account/ on Solscan and
   /address/ on the EVM explorers and Robinhood Chain's Blockscout). */
const CREATOR_EXPLORERS = {
  solana: { name: 'Solscan', url: (address) => `https://solscan.io/account/${address}` },
  base: { name: 'Basescan', url: (address) => `https://basescan.org/address/${address}` },
  bsc: { name: 'BscScan', url: (address) => `https://bscscan.com/address/${address}` },
  ethereum: { name: 'Etherscan', url: (address) => `https://etherscan.io/address/${address}` },
  robinhood: { name: 'Blockscout', url: (address) => `https://robinhoodchain.blockscout.com/address/${address}` },
};

export function creatorExplorer(creator, chain) {
  if (!creator) return null;
  const explorer = CREATOR_EXPLORERS[String(chain || '').toLowerCase()];
  return explorer ? { name: explorer.name, url: explorer.url(creator) } : null;
}
