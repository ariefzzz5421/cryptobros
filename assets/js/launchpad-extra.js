/* ============================================================
   launchpad-extra.js — build-time snapshots merged into the live
   launchpad payload at render time.

   Two datasets the live API does not carry:
   - LAUNCHPAD_VOLUME: trailing-30d DEX trading volume per launchpad,
     from DeFiLlama's DEX overview (the launchpad's own DEX protocol —
     for Pump.fun that is the bonding-curve protocol "pump.fun", not
     the separate PumpSwap AMM). Launchpads with no launchpad-specific
     DEX series on DeFiLlama (Bags, BONK.fun — its tokens trade inside
     Raydium LaunchLab's aggregate — and Ansem.io, which launches
     through Pump.fun) are absent here and render "—".
   - TOKEN_CREATORS: the verified creator/deployer address of record
     per token contract. Basis per launchpad:
       Pump.fun + Ansem.io — the coin record on pump.fun (creator
         field; Ansem.io launches through Pump.fun infrastructure).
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
  /* Ansem.io — pump.fun coin records (launches run on Pump.fun) */
  'RmtMAYVTTFv2iK9muMrXEoAnSSsZPPgRPbqZCKwNDYk': 'HztgKwxJGh3UiL8fzMa5UJQZFbi2rMMYpUQxetdoAsNT',
  '7MQSupJTpY31HGChEHUAsS1pQhLSrHS5CCsB9bnaN3eS': '3Eyhmimbx7siKXqqGs4vY2TtXuzi2wUUS9nVypTP72nW',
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
   name (Pump.fun → pump-fun, Ansem.io → ansem-io). The generator
   (scripts/generate-launchpad-pages.cjs) carries the same rule, so
   the index links and the generated paths cannot drift apart. */
export function launchpadSlug(name) {
  return String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
