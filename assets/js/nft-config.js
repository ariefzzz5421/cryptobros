/* ============================================================
   nft-config.js — sourced NFT research set.

   The set is curated around one event: the floor broke above 1 ETH. Every
   collection here has a documented peak floor above that line, and each entry
   records when the break happened (thresholdBreak) at the granularity the
   sources support — a month stays a month, and where no public source dates
   the first print, the entry says so instead of inventing one.

   Historical inclusion rule (both conditions required):

     documented peak floor    >= 1 ETH
     documented lifetime volume >= 25 ETH

   This is historical research, so the test is on the peak floor a collection
   reached, never on where its floor sits today. A collection that once met the
   threshold stays a historical qualifier even if it trades below it now.

   Lifetime volume means cumulative collection trading volume. Only OpenSea
   publishes it. Each entry carries a snapshot of it — totalVolumeEth, read
   from OpenSea's collection stats on totalVolumeAsOf (2026-11-30) with the
   endpoint recorded in totalVolumeSource — and the runtime provider still
   overrides it when a key is configured. Where OpenSea publishes no ETH
   figure the snapshot is null and the page says so, rather than a 24h volume
   standing in for a lifetime one.

   Every number below is attributable to a linked source. Where no single
   peak-floor figure is publicly sourced, the field says so instead of
   inventing one.
   ============================================================ */

export const HISTORICAL_RULE = Object.freeze({
  peakFloorEth: 1,
  lifetimeVolumeEth: 25,
  summary: 'Peak floor ≥ 1 ETH AND lifetime volume ≥ 25 ETH',
});

/* Kept so the /nft/ route can still say where a floor sits today. It is a
   display threshold only — it is not part of the inclusion rule. */
export const FLOOR_THRESHOLD_ETH = HISTORICAL_RULE.peakFloorEth;

export const RESEARCH_CUTOFF = '2026-11-29';

export const NFT_CASES = [
  {
    id: 'cryptopunks',
    slug: 'cryptopunks',
    name: 'CryptoPunks',
    short: 'PUNKS',
    chain: 'Ethereum',
    supply: 10000,
    launch: '2017-06-23',
    launchNote: 'Claimed for free by anyone with an Ethereum wallet; only gas was paid',
    mint: 'Free claim',
    creator: 'Matt Hall and John Watkinson (Larva Labs). The IP was acquired by Yuga Labs in March 2022.',
    contract: '0xb47e3cd837dDF8e4c57F05d70Ab865de6e193BBB',
    explorer: 'https://etherscan.io/address/0xb47e3cd837dDF8e4c57F05d70Ab865de6e193BBB',
    official: 'https://www.cryptopunks.app/',
    marketplace: 'https://opensea.io/collection/cryptopunks',
    logo: '/assets/img/nft/cryptopunks.png',
    logoFallback: '/assets/img/nft/cryptopunks.png',
    previews: [
      { src: 'https://i2c.seadn.io/ethereum/41f13fa2cbb64d908a9add3243345bbc/cfa3fd0989cd1eebc2da6547cbd97b/90cfa3fd0989cd1eebc2da6547cbd97b.png?w=800', sourcePage: 'https://opensea.io/collection/cryptopunks' },
      { src: 'https://i2c.seadn.io/ethereum/41f13fa2cbb64d908a9add3243345bbc/1194e761a0b66a30a8e6e233b402ae/a91194e761a0b66a30a8e6e233b402ae.png?w=800', sourcePage: 'https://opensea.io/collection/cryptopunks' },
      { src: 'https://i2c.seadn.io/ethereum/41f13fa2cbb64d908a9add3243345bbc/3e5bc4e125dfb8d2f9e964c37c98f1/f03e5bc4e125dfb8d2f9e964c37c98f1.png?w=800', sourcePage: 'https://opensea.io/collection/cryptopunks' },
      { src: 'https://i2c.seadn.io/ethereum/0xb47e3cd837ddf8e4c57f05d70ab865de6e193bbb/9e3f41ab1ee6bdba7c5c594b00c4e8/679e3f41ab1ee6bdba7c5c594b00c4e8.png?w=800', sourcePage: 'https://opensea.io/collection/cryptopunks' },
    ],
    totalVolumeEth: 1385088.6,
    totalVolumeAsOf: '2026-11-30',
    totalVolumeSource: 'OpenSea collection stats · opensea.io/collection/cryptopunks',
    peakFloor: { eth: 123.99, label: '≈124 ETH', at: '2021-08', note: 'late August 2021 across public floor trackers (CCN’s history puts the record at 125 ETH)' },
    ethPriceAtPeak: { usd: 3429.2, date: '2021-08-31', basis: 'Month precision in config; note says late August 2021 -> last day of the month', approx: true },
    thresholdBreak: { d: '2020-05', note: 'CCN’s floor history: after roughly three years near 0.1 ETH, the floor first broke past 1 ETH in May 2020' },
    lore: 'In June 2017 two software developers in Brooklyn gave away 10,000 pixel faces for the cost of gas, keeping 1,000 for themselves. For about three years the set traded like a curiosity — the floor sat near 0.1 ETH — until May 2020, when it first broke past 1 ETH and never came back. What followed was less a market rally than a change of category: Christie’s sold nine Punks for $16.9M in May 2021, Visa bought one that August, and by the end of that month the floor printed near 124 ETH. A single alien Punk, #5822, sold for 8,000 ETH in February 2022.\n\nThe lore of CryptoPunks is that there is nothing left to announce. No roadmap followed, no token, no second collection from the original contract — the artefact simply stayed fixed while everything around it repriced. Yuga Labs bought the IP in March 2022, and in July 2025 the floor returned to 2022 levels on a 416% weekly volume spike. Nine years after a free claim, the cheapest Punk is still the reference price of the whole category.',
    success: {
      claim: "Success here means the collection set the terms every later project was measured against, and kept its bid through two full cycles.",
      markers: [
        "Defined the 10,000-piece PFP format that the entire category copied.",
        "Cleared the art market: Christie’s sold nine Punks for $16.9M in May 2021.",
        "Record single sale of 8,000 ETH (about $23.7M) for Punk #5822.",
        "Still the highest floor in this set at more than 30 ETH, nine years after a free claim.",
      ],
    },
    standfirst: 'The collection that created the format. 10,000 pixel characters given away for free in 2017, later the highest-priced blue chip in the market and still the floor other collections are measured against.',
    narrative: 'Provenance as the product',
    thesis: 'CryptoPunks is priced as a historical artefact rather than as a utility asset. The supply was fixed in 2017, the distribution was free, and nothing about the collection has been changed since — which is exactly why institutional and auction-house demand concentrated here first.',
    whyItPumped: 'The 2021 repricing did not come from a roadmap. It came from third parties treating Punks as collectible art: Christie’s auctioned nine Punks for $16.9M in May 2021, Visa bought Punk #7610, and profile-picture adoption spread through crypto Twitter. Once auction houses and corporates set public comparables, the floor followed the headline sales.',
    factors: [
      { label: 'Fixed, unrepeatable distribution', detail: 'All 10,000 were claimable for free in 2017 and no further supply can be issued, so later demand had nowhere to go except the secondary floor.' },
      { label: 'Auction-house validation', detail: 'Christie’s and Sotheby’s sales gave outside buyers a public price reference that no purely on-chain market had provided before.' },
      { label: 'Status signalling', detail: 'A Punk as a profile picture became the cheapest legible proof of being early, which turns the asset into a positional good rather than a speculation.' },
      { label: 'Concentrated IP ownership', detail: 'Yuga Labs’ March 2022 acquisition of the Larva Labs IP moved the collection into the same house as BAYC, tying it to a much larger commercial operation.' },
    ],
    triggers: [
      { d: '2017-06-23', t: 'Larva Labs releases 10,000 CryptoPunks; 9,000 are claimable for free and the founders keep 1,000.' },
      { d: '2021-05', t: 'Christie’s sells a lot of nine CryptoPunks for $16.9M, the first major auction-house validation of the collection.' },
      { d: '2021-08', t: 'Visa buys CryptoPunk #7610 for about $150,000, and the Punk profile picture becomes a mainstream status marker.' },
      { d: '2022-02', t: 'Punk #5822, an alien, sells for 8,000 ETH (about $23.7M) — the collection’s record single sale.' },
      { d: '2022-03-11', t: 'Yuga Labs acquires the CryptoPunks and Meebits IP from Larva Labs.' },
      { d: '2025-07', t: 'Floor returns to 2022 levels as weekly volume rises 416%, and the floor later prints a three-year high around $208,000.' },
    ],
    floorMilestones: [
      { d: '2017-06', eth: 0, label: 'Free claim' },
      { d: '2020-05', eth: 1, label: 'Crossed 1 ETH' },
      { d: '2021-08', eth: 123.99, label: 'Peak floor' },
      { d: '2026-08', eth: null, label: 'Live floor', live: true },
    ],
    sources: [
      ['CryptoPunks official', 'https://www.cryptopunks.app/'],
      ['Wikipedia · launch and history', 'https://en.wikipedia.org/wiki/CryptoPunks'],
      ['CCN · floor price history, 1 ETH break and record', 'https://www.ccn.com/cryptopunks-upunk-price-prediction/'],
      ['Invezz · floor back to 2022 highs', 'https://invezz.com/news/2025/07/31/cryptopunks-floor-price-hits-2022-highs-as-weekly-volume-soars-416/'],
      ['The Defiant · three-year high floor', 'https://thedefiant.io/news/nfts-and-web3/cryptopunks-floor-price-hits-3-year-high-of-usd208-000'],
      ['CoinGecko · live floor record', 'https://www.coingecko.com/en/nft/cryptopunks'],
    ],
  },
  {
    id: 'bored-ape-yacht-club',
    slug: 'bored-ape-yacht-club',
    name: 'Bored Ape Yacht Club',
    short: 'BAYC',
    chain: 'Ethereum',
    supply: 10000,
    launch: '2021-04-23',
    launchNote: 'Flat-price mint that sold out in roughly 12 hours',
    mint: '0.08 ETH',
    creator: 'Yuga Labs (founders originally pseudonymous; publicly identified in February 2022)',
    contract: '0xBC4CA0EdA7647A8aB7C2061c2E118A18a936f13D',
    explorer: 'https://etherscan.io/address/0xBC4CA0EdA7647A8aB7C2061c2E118A18a936f13D',
    official: 'https://boredapeyachtclub.com/',
    marketplace: 'https://opensea.io/collection/boredapeyachtclub',
    logo: '/assets/img/nft/bored-ape-yacht-club.png',
    logoFallback: '/assets/img/nft/bored-ape-yacht-club.png',
    previews: [
      { src: 'https://i2c.seadn.io/collection/boredapeyachtclub/banner/3ddcabd06bb257af35f029b3c17163/e13ddcabd06bb257af35f029b3c17163.jpeg?w=800', sourcePage: 'https://opensea.io/collection/boredapeyachtclub' },
      { src: 'https://i2c.seadn.io/ethereum/0xbc4ca0eda7647a8ab7c2061c2e118a18a936f13d/b914b10245ec5afa5b0ea4db313929/75b914b10245ec5afa5b0ea4db313929.png?w=800', sourcePage: 'https://opensea.io/collection/boredapeyachtclub' },
      { src: 'https://i2c.seadn.io/ethereum/0xbc4ca0eda7647a8ab7c2061c2e118a18a936f13d/d3fe5053cada0919bbad8ee87c25a2/38d3fe5053cada0919bbad8ee87c25a2.png?w=800', sourcePage: 'https://opensea.io/collection/boredapeyachtclub' },
      { src: 'https://i2c.seadn.io/ethereum/0xbc4ca0eda7647a8ab7c2061c2e118a18a936f13d/365e081ede5df72e842c40d6fffc2d/db365e081ede5df72e842c40d6fffc2d.png?w=800', sourcePage: 'https://opensea.io/collection/boredapeyachtclub' },
    ],
    totalVolumeEth: 1587224.8,
    totalVolumeAsOf: '2026-11-30',
    totalVolumeSource: 'OpenSea collection stats · opensea.io/collection/boredapeyachtclub',
    peakFloor: { eth: 152, label: '≈152 ETH', at: '2022-04-29', note: 'about $429,000 at the time; CoinGecko’s series records 153.7 ETH on 1 May 2022' },
    ethPriceAtPeak: { usd: 2817.13, date: '2022-04-29', basis: 'Day precision in config', approx: true },
    thresholdBreak: { d: '2021-07', note: 'press through July 2021 put the floor in a $3,000–$15,000 band — above 1 ETH inside the first quarter; DL News records 9.5 ETH by late August 2021' },
    lore: 'The Bored Ape Yacht Club began as a fiction first: a swamp club of wealthy, bored apes, drawn before it was a market. The mint on 23 April 2021 cost 0.08 ETH and sold out in about twelve hours. The floor crossed 1 ETH inside its first quarter, and then the collection started paying its holders — a kennel dog in June, a mutant serum in August that turned every ape into two assets, an ApeCoin allocation in March 2022, and land the following month. Each distribution thinned the sell side at the moment attention peaked, and on 29 April 2022 the floor touched roughly 152 ETH.\n\nThe same flywheel ran in reverse. With no next distribution to price, the floor gave back more than 90% from the high; by November 2026 a Bored Ape changed hands at a 5.79 ETH floor — still about 72 times the mint in ETH terms, and a fraction of the headline the club once commanded. The lore that survives is the mechanism itself: BAYC taught the market that an NFT could be priced as a claim on everything its issuer would do next.',
    success: {
      claim: "Success here is measured in what holders were paid, not only in floor price — the collection distributed several assets on top of the original mint.",
      markers: [
        "A 0.08 ETH mint reached a 152 ETH floor inside twelve months.",
        "Holders received Mutant Apes, an ApeCoin allocation, and Otherdeed land.",
        "Sotheby’s sold a 101-ape lot for $24.4M, an auction-house comparable.",
        "Commercial IP rights turned individual apes into working licences for brands and bars.",
      ],
    },
    standfirst: 'The clearest example of a mint price becoming irrelevant. 0.08 ETH in April 2021, a 152 ETH floor twelve months later, and a sequence of airdrops that repriced the collection on the way up.',
    narrative: 'Membership plus repeated airdrops',
    thesis: 'BAYC priced holders on expected future distributions, not on the artwork. Every major leg up in the floor lines up with something being given to holders — a companion collection, a token, or land — which is a different mechanism from CryptoPunks’ scarcity story and a far more reflexive one.',
    whyItPumped: 'The mint sold out in about twelve hours at 0.08 ETH. From there the collection ran a distribution flywheel: Mutant Apes in August 2021, an ApeCoin allocation in March 2022, and Otherdeed land in April 2022. Each event gave the market a reason to hold rather than sell, so supply on the order book thinned exactly while attention peaked. The floor topped out at about 152 ETH on April 29, 2022 — days before the Otherside land sale and the end of that cycle.',
    factors: [
      { label: 'Airdrops paid to the floor', detail: 'Mutant Apes, ApeCoin, and Otherdeed were all distributed to holders, so buying the floor was a claim on the next distribution.' },
      { label: 'Commercial IP rights', detail: 'Holders received commercial rights to their ape, which pulled in brands, musicians, and restaurants that needed a licence they could actually use.' },
      { label: 'Celebrity concentration', detail: 'High-profile buyers in late 2021 turned the collection into a media object, and coverage priced the floor as a headline number.' },
      { label: 'Reflexivity cuts both ways', detail: 'The same mechanism unwound after April 2022: with no new distribution pending, the floor fell more than 90% from its high.' },
    ],
    triggers: [
      { d: '2021-04-23', t: 'Mint opens at 0.08 ETH and 10,000 apes sell out in roughly 12 hours.' },
      { d: '2021-08-28', t: 'Mutant Ape Yacht Club launches; every BAYC holder receives a serum, adding a second asset to the position.' },
      { d: '2021-09', t: 'Sotheby’s sells a 101-ape lot for $24.4M, giving the collection an auction-house comparable.' },
      { d: '2022-03-17', t: 'ApeCoin is airdropped to holders, worth tens of thousands of dollars per ape at launch prices.' },
      { d: '2022-04-29', t: 'Floor peaks near 152 ETH (about $429,000).' },
      { d: '2022-04-30', t: 'The Otherdeed land sale closes the cycle; the floor never revisits the April high.' },
    ],
    floorMilestones: [
      { d: '2021-04', eth: 0.08, label: 'Mint' },
      { d: '2021-07', eth: 1, label: 'Crossed 1 ETH' },
      { d: '2022-04', eth: 152, label: 'Peak floor' },
      { d: '2026-08', eth: null, label: 'Live floor', live: true },
    ],
    sources: [
      ['Bored Ape Yacht Club official', 'https://boredapeyachtclub.com/'],
      ['DL News · floor back below 10 ETH; 9.5 ETH by Aug 2021', 'https://www.dlnews.com/articles/web3/bored-ape-yacht-club-nft-floor-is-less-than-10-eth/'],
      ['Grey Area Labs · the 2026 numbers (record 153.7 ETH, May 2022)', 'https://greyarealabs.co/2026/11/15/what-happened-to-bored-apes/'],
      ['The Block · record floor above $430,000', 'https://www.theblock.co/post/144399/bored-ape-nft-floor-price-hits-record-high-above-430000'],
      ['Bitcoin.com News · floor taps 152 ETH', 'https://news.bitcoin.com/the-floor-value-of-bored-ape-yacht-clubs-nft-collection-taps-152-eth/'],
      ['The Block · down more than 90% from the high', 'https://www.theblock.co/post/288565/bored-apes-floor-price-hits-lowest-point-since-2021-down-more-than-90-from-all-time-high'],
      ['CoinGecko · live floor record', 'https://www.coingecko.com/en/nft/bored-ape-yacht-club'],
    ],
  },
  {
    id: 'mutant-ape-yacht-club',
    slug: 'mutant-ape-yacht-club',
    name: 'Mutant Ape Yacht Club',
    shortName: 'Mutant Apes',
    short: 'MAYC',
    chain: 'Ethereum',
    supply: 20000,
    launch: '2021-08-28',
    launchNote: '10,000 mutants created by serum airdropped to BAYC holders, plus a 10,000-piece public Dutch auction',
    mint: 'Dutch auction from 3 ETH (cleared ≈2.79 ETH)',
    creator: 'Yuga Labs',
    contract: '0x60E4d786628Fea6478F785A6d7e704777c86a7c6',
    explorer: 'https://etherscan.io/address/0x60E4d786628Fea6478F785A6d7e704777c86a7c6',
    official: 'https://boredapeyachtclub.com/',
    marketplace: 'https://opensea.io/collection/mutant-ape-yacht-club',
    logo: '/assets/img/nft/mutant-ape-yacht-club.svg',
    logoFallback: '/assets/img/nft/mutant-ape-yacht-club.svg',
    previews: [
      { src: 'https://i2c.seadn.io/collection/mutant-ape-yacht-club/banner/07d76505d9dedc6502fbc3ca4e9178/0807d76505d9dedc6502fbc3ca4e9178.png?w=800', sourcePage: 'https://opensea.io/collection/mutant-ape-yacht-club' },
      { src: 'https://i2c.seadn.io/ethereum/0x60e4d786628fea6478f785a6d7e704777c86a7c6/1dbd5a28a62036caeae762481db95b/651dbd5a28a62036caeae762481db95b.png?w=800', sourcePage: 'https://opensea.io/collection/mutant-ape-yacht-club' },
      { src: 'https://i2c.seadn.io/ethereum/0x60e4d786628fea6478f785a6d7e704777c86a7c6/6d3009363e8b560b03fb044d7fd492/2c6d3009363e8b560b03fb044d7fd492.png?w=800', sourcePage: 'https://opensea.io/collection/mutant-ape-yacht-club' },
      { src: 'https://i2c.seadn.io/ethereum/0x60e4d786628fea6478f785a6d7e704777c86a7c6/61ab87e1a658d705bdd508ac1b52cd/4161ab87e1a658d705bdd508ac1b52cd.png?w=800', sourcePage: 'https://opensea.io/collection/mutant-ape-yacht-club' },
    ],
    totalVolumeEth: 1127901.5,
    totalVolumeAsOf: '2026-11-30',
    totalVolumeSource: 'OpenSea collection stats · opensea.io/collection/mutant-ape-yacht-club',
    peakFloor: { eth: 43, label: '≈43 ETH', at: '2022-04-26', note: 'all-time high recorded by Cointelegraph from OpenSea data; other trackers put the peak near 40 ETH' },
    ethPriceAtPeak: { usd: 2809.67, date: '2022-04-26', basis: 'Day precision in config', approx: true },
    thresholdBreak: { d: '2021-08-28', note: 'the public Dutch auction cleared at ≈2.79 ETH inside an hour — the floor opened above 1 ETH and never had to cross it from below' },
    lore: 'The mutants were the first proof that the Bored Ape machine could manufacture a second blue chip on demand. On 28 August 2021 every Bored Ape holder received a vial of serum — drink it, and your ape mutated into a second, grosser asset — while the public half of the supply sold through a Dutch auction that started at 3 ETH and cleared near 2.79 ETH in about an hour, raising roughly $96M. The floor opened above 1 ETH and spent its first months bouncing between 5 and 7 ETH, the cheaper ticket into the same club.\n\nWhen the Otherside land sale approached, the mutant floor ran with everything Yuga touched: an ApeCoin allocation in March 2022, then an all-time high near 43 ETH on 26 April 2022, days before the land mint. The unwind was just as faithful — by 2026 the mutant floor sat near 1.1 ETH, down more than 97% from the peak. The lore is inheritance: MAYC never had to build a story of its own, because it was born inside one — and priced accordingly, in both directions.',
    success: {
      claim: "Success here is a second collection reaching blue-chip scale entirely on inheritance — distribution, not discovery.",
      markers: [
        "A public Dutch auction cleared ≈2.79 ETH in about an hour, raising roughly $96M on day one.",
        "Holders of the parent collection created half the supply for free with airdropped serum.",
        "Floor reached an all-time high near 43 ETH on 26 April 2022, ahead of the Otherside sale.",
        "Still trades near 1 ETH in 2026 — above the line this page is drawn at, five years on.",
      ],
    },
    standfirst: 'BAYC’s second collection, manufactured by airdrop: half the supply was created free by Bored Ape holders, the public half cleared a Dutch auction near 2.79 ETH, and the floor peaked near 43 ETH in April 2022.',
    narrative: 'Inherited demand, priced as a claim on Yuga',
    thesis: 'MAYC never had to find its own buyers. Its floor was a discounted claim on the same distributions as BAYC — ApeCoin, land, and whatever came next — so it tracked the parent collection at a ratio rather than on its own fundamentals.',
    whyItPumped: 'The launch structure did the work: serum made 10,000 mutants free for existing holders, and the public Dutch auction cleared at ≈2.79 ETH in under an hour because the auction never had time to fall. Through early 2022 the floor held 5–7 ETH as the accessible Yuga ticket. The final leg was the Otherside run-up — ApeCoin’s March 2022 airdrop paid MAYC holders directly, and by 26 April 2022 the floor printed an all-time high near 43 ETH, four days before the land sale that ended the cycle.',
    factors: [
      { label: 'Distribution by inheritance', detail: 'Half the supply was minted by BAYC holders from airdropped serum, seeding the collection with the parent’s entire holder base at zero cost.' },
      { label: 'A Dutch auction that never descended', detail: 'Starting at 3 ETH and selling out in about an hour at ≈2.79 ETH told the market the clearing price was the story — the floor opened above 1 ETH.' },
      { label: 'Same claims, lower ticket', detail: 'ApeCoin and Otherdeed allocations extended to mutant holders, so MAYC priced as BAYC exposure at a discount rather than as separate art.' },
      { label: 'Ratio, not independence', detail: 'When the parent’s distribution engine stopped, the mutant floor fell with it — more than 97% from the April 2022 high by 2026.' },
    ],
    triggers: [
      { d: '2021-08-28', t: 'Serum is airdropped to BAYC holders and the public Dutch auction clears ≈2.79 ETH in about an hour (≈$96M raised).' },
      { d: '2022-03-17', t: 'ApeCoin is airdropped to ape holders, mutant holders included, adding a token claim to the floor.' },
      { d: '2022-04-26', t: 'Floor reaches an all-time high near 43 ETH as the Otherside sale is confirmed.' },
      { d: '2022-04-30', t: 'The Otherdeed land sale closes the cycle; the mutant floor never revisits the April high.' },
      { d: '2026', t: 'Floor trades near 1.1 ETH — down more than 97% from the peak, but still above the 1 ETH line.' },
    ],
    floorMilestones: [
      { d: '2021-08', eth: 2.79, label: 'Dutch auction clear' },
      { d: '2022-04', eth: 43, label: 'Peak floor' },
      { d: '2026-08', eth: null, label: 'Live floor', live: true },
    ],
    sources: [
      ['Bored Ape Yacht Club official', 'https://boredapeyachtclub.com/'],
      ['Kraken · MAYC launch mechanics and auction', 'https://www.kraken.com/gb/learn/what-is-mutant-ape-yacht-club-nft'],
      ['nft now · a pillar of the BAYC universe', 'https://nftnow.com/guides/a-pillar-of-the-bayc-universe-meet-the-mutant-ape-yacht-club/'],
      ['Cointelegraph · MAYC all-time high at 43 ETH, 26 Apr 2022', 'https://cointelegraph.com/markets/apecoin-is-down-70-since-the-otherside-launch-can-yuga-labs-turn-the-ship-around'],
      ['NFT History archive · peak near 40 ETH, ≈1.1 ETH by 2026', 'https://www.nfthistory.net/'],
      ['CoinGecko · live floor record', 'https://www.coingecko.com/en/nft/mutant-ape-yacht-club'],
    ],
  },
  {
    id: 'pudgy-penguins',
    slug: 'pudgy-penguins',
    name: 'Pudgy Penguins',
    short: 'PPG',
    chain: 'Ethereum',
    supply: 8888,
    launch: '2021-07-22',
    launchNote: 'Mint cost roughly $90 including gas at the time',
    mint: '0.03 ETH',
    creator: 'Original anonymous founding team; acquired by Luca Netz in April 2022 and operated by Igloo Inc.',
    contract: '0xBd3531dA5CF5857e7CfAA92426877b022e612cf8',
    explorer: 'https://etherscan.io/address/0xBd3531dA5CF5857e7CfAA92426877b022e612cf8',
    official: 'https://pudgypenguins.com/',
    marketplace: 'https://opensea.io/collection/pudgypenguins',
    logo: '/assets/img/nft/pudgy-penguins.jpg',
    logoFallback: '/assets/img/nft/pudgy-penguins.jpg',
    previews: [
      { src: 'https://i2c.seadn.io/collection/pudgypenguins/banner/26e3de0f309089cbb1e5ab969fc0bc/8a26e3de0f309089cbb1e5ab969fc0bc.png?w=800', sourcePage: 'https://opensea.io/collection/pudgypenguins' },
      { src: 'https://i2c.seadn.io/ethereum/0xbd3531da5cf5857e7cfaa92426877b022e612cf8/e680634b0133705c24940714fbd831be.png?w=800', sourcePage: 'https://opensea.io/collection/pudgypenguins' },
      { src: 'https://i2c.seadn.io/ethereum/0xbd3531da5cf5857e7cfaa92426877b022e612cf8/ffea0dbf709cea76dfe63e693ef0b4/b3ffea0dbf709cea76dfe63e693ef0b4.png?w=800', sourcePage: 'https://opensea.io/collection/pudgypenguins' },
      { src: 'https://i2c.seadn.io/ethereum/0xbd3531da5cf5857e7cfaa92426877b022e612cf8/9e9896713148e908222d8c7fbf72328d.png?w=800', sourcePage: 'https://opensea.io/collection/pudgypenguins' },
    ],
    totalVolumeEth: 525343.2,
    totalVolumeAsOf: '2026-11-30',
    totalVolumeSource: 'OpenSea collection stats · opensea.io/collection/pudgypenguins',
    peakFloor: { eth: 34.1, label: '34.1 ETH', at: '2024-12', note: 'about $136,000, days before the PENGU airdrop' },
    ethPriceAtPeak: { usd: 3986.24, date: '2024-12-16', basis: 'Month precision in config; note/lore pin the peak to days before the 17 Dec 2024 PENGU airdrop (floor fell from >34 to ~16 ETH on airdrop day) -> last day at the peak, 2024-12-16' },
    thresholdBreak: { d: '2021-08', note: 'the floor went from 0.08 ETH on 5 Aug to 3.5 ETH on 13 Aug 2021 (on-chain roundup) — the 1 ETH cross sits inside that week' },
    lore: 'Pudgy Penguins minted on 22 July 2021 for 0.03 ETH, sold out in minutes, and for two weeks did nothing. Then NFT summer found them: the floor ran from 0.08 ETH on 5 August to 3.5 ETH eight days later, peaking at 3.8 ETH on 29 August, with a New York Times feature in between. The first lore is that speed. The second is the collapse — founder controversy emptied the community wallet story, the floor fell to 0.5 ETH by January 2022, and the project looked finished.\n\nWhat makes Pudgy the only resurrection in this set is that the second act was built outside the market that killed the first: a community buyout in April 2022 (about 750 ETH), plush toys in Walmart and Target from 2023, and finally a token — PENGU, December 2024 — that let the floor be priced against a claim of 1.7M tokens per NFT. The floor hit 34.1 ETH before the airdrop and halved the day it landed. In April 2026 it broke back above 5 ETH and flipped BAYC. The penguins’ lore is a brand that outlived its own market twice.',
    success: {
      claim: "Success here is a recovery: this is the only major 2021 collection that rebuilt its floor after the collapse, on demand created outside crypto.",
      markers: [
        "Bought out of a community revolt for about 750 ETH, then rebuilt under new operators.",
        "Physical toys placed in Walmart, Target, and Walgreens — revenue independent of the NFT market.",
        "Floor reached an all-time high of 34.1 ETH in December 2024, above its 2021 peak.",
        "PENGU gave each NFT a measurable token claim, and the collection flipped BAYC in 2026.",
      ],
    },
    standfirst: 'The only major 2021 collection that rebuilt its floor after the collapse. A change of ownership, a physical toy line, and a token airdrop took the floor from a distressed sale to 34 ETH.',
    narrative: 'Brand rebuild, then tokenisation',
    thesis: 'Pudgy Penguins is the counter-example to the idea that a dead NFT collection stays dead. The recovery was not a market beta trade: it came from an owner change in 2022, distribution into physical retail from 2023, and a token that finally gave the NFT a measurable cash-flow-like claim in 2024.',
    whyItPumped: 'The collection was bought out of a community revolt in April 2022 for roughly 750 ETH. From there the operator pushed the brand outside crypto — plush toys in Walmart, Target, and Walgreens — which kept the name alive through a market with no bid. The decisive repricing came in December 2024: with a PENGU token airdrop pending, each NFT became a claim on 1.7 million tokens, and the floor ran to 34.1 ETH. On airdrop day it fell to just above 16 ETH, which is the clearest illustration on this page of a floor pricing an expected distribution rather than the art.',
    factors: [
      { label: 'Ownership change reset the project', detail: 'The April 2022 acquisition replaced an operator the community had lost confidence in, and the floor roughly doubled within days of the announcement.' },
      { label: 'Distribution outside crypto', detail: 'Physical toys in thousands of retail stores gave the brand a demand source that does not depend on the NFT market being open.' },
      { label: 'A token claim per NFT', detail: 'Each Pudgy Penguin carried an allocation of 1.7M PENGU, so the floor could be modelled against a token price for the first time.' },
      { label: 'Sell-the-news risk is explicit', detail: 'The floor halved from 34.1 ETH to about 16 ETH on the day the airdrop landed — the claim, not the art, had been the price.' },
    ],
    triggers: [
      { d: '2021-07-22', t: '8,888 penguins mint at 0.03 ETH, roughly $90 including gas.' },
      { d: '2022-04', t: 'Luca Netz acquires the project for about 750 ETH; the floor jumps from roughly $4,300 to $8,900 within three days.' },
      { d: '2023', t: 'Pudgy Toys launch in physical retail, later expanding to more than a thousand additional Walmart stores.' },
      { d: '2024-12', t: 'Floor reaches an all-time high of 34.1 ETH (about $136,000) with the PENGU airdrop pending.' },
      { d: '2024-12-17', t: 'PENGU launches and the floor falls from above 34 ETH to just over 16 ETH on the day of the claim.' },
      { d: '2026-04', t: 'Floor breaks back above 5 ETH with about 1,000 ETH of weekly volume, flipping BAYC in the process.' },
    ],
    floorMilestones: [
      { d: '2021-07', eth: 0.03, label: 'Mint' },
      { d: '2021-08', eth: 1, label: 'Crossed 1 ETH' },
      { d: '2021-08', eth: 3.8, label: '2021 peak' },
      { d: '2024-12', eth: 34.1, label: 'Peak floor' },
      { d: '2024-12', eth: 16, label: 'Airdrop day' },
      { d: '2026-08', eth: null, label: 'Live floor', live: true },
    ],
    sources: [
      ['Pudgy Penguins official', 'https://pudgypenguins.com/'],
      ['Web3 Academy · on-chain floor record, Aug 2021 run', 'https://paragraph.com/@web3academy/pudgy-penguins-comeback?utm_medium=referral&utm_source=opj'],
      ['Decrypt · all-time high floor', 'https://decrypt.co/295093/pudgy-penguins-all-time-high-nfts-rebound'],
      ['CoinDesk · PENGU token debut', 'https://www.coindesk.com/business/2024/12/17/pudgy-penguins-pengu-token-debuts-at-312-m-market-cap'],
      ['CoinDesk · 2026 floor rally', 'https://www.coindesk.com/markets/2026/04/27/pudgy-penguins-bayc-rally-masks-a-shrinking-nft-market-as-volumes-and-users-fall'],
      ['NFT Plazas · flipping BAYC', 'https://nftplazas.com/pudgy-penguins-flips-bayc/'],
      ['CoinGecko · live floor record', 'https://www.coingecko.com/en/nft/pudgy-penguins'],
    ],
  },
  {
    id: 'azuki',
    slug: 'azuki',
    name: 'Azuki',
    short: 'AZUKI',
    chain: 'Ethereum',
    supply: 10000,
    launch: '2022-01-12',
    launchNote: 'Dutch auction that never stepped down — it cleared at the opening price',
    mint: '1 ETH',
    creator: 'Chiru Labs',
    contract: '0xED5AF388653567Af2F388E6224dC7C4b3241C544',
    explorer: 'https://etherscan.io/address/0xED5AF388653567Af2F388E6224dC7C4b3241C544',
    official: 'https://www.azuki.com/',
    marketplace: 'https://opensea.io/collection/azuki',
    logo: '/assets/img/nft/azuki.webp',
    logoFallback: '/assets/img/nft/azuki.webp',
    previews: [
      { src: 'https://i2c.seadn.io/collection/azuki/banner/b000858106506fccba695f90c3a7fc/2fb000858106506fccba695f90c3a7fc.jpeg?w=800', sourcePage: 'https://opensea.io/collection/azuki' },
      { src: 'https://i2c.seadn.io/ethereum/0xed5af388653567af2f388e6224dc7c4b3241c544/7d5073e28f517eb739627921ac3924/bc7d5073e28f517eb739627921ac3924.png?w=800', sourcePage: 'https://opensea.io/collection/azuki' },
      { src: 'https://i2c.seadn.io/ethereum/0xed5af388653567af2f388e6224dc7c4b3241c544/fab7fe58fa01c2b927d8117a4d8605/46fab7fe58fa01c2b927d8117a4d8605.png?w=800', sourcePage: 'https://opensea.io/collection/azuki' },
      { src: 'https://i2c.seadn.io/ethereum/0xed5af388653567af2f388e6224dc7c4b3241c544/2cee394837c2c7653e655ea85bfd05/aa2cee394837c2c7653e655ea85bfd05.png?w=800', sourcePage: 'https://opensea.io/collection/azuki' },
    ],
    totalVolumeEth: 832157.9,
    totalVolumeAsOf: '2026-11-30',
    totalVolumeSource: 'OpenSea collection stats · opensea.io/collection/azuki',
    peakFloor: { eth: 29, label: '≈29 ETH', at: '2022-05', note: 'public floor history; an earlier 25 ETH print is dated April 7, 2022' },
    /* ethPriceAtPeak is baked but NOT displayed (display: false): the config
       stamps this peak at 2022-05, whose month-end ETH close ($1,941.90) values
       the 29 ETH floor at ~$56,315, while the spring-2022 pricing this record
       describes (~$68k class) implies ETH at ~$3,200+ (late Mar / early Apr
       2022). The two cannot both hold, so no USD parenthetical renders for
       this row until the peak date is pinned. */
    ethPriceAtPeak: { usd: 1941.9, date: '2022-05-31', basis: 'Month precision in config; no narrower pin -> month-end close convention', approx: true, display: false },
    thresholdBreak: { d: '2022-01-12', note: 'minted at exactly 1 ETH and the floor never traded below the mint — the break is the mint itself' },
    lore: 'Azuki’s lore starts with an auction that failed in the most bullish way possible. On 12 January 2022 Chiru Labs opened a Dutch auction designed to step down from 1 ETH toward 0.15 ETH; instead, 8,700 pieces cleared at the full opening price in minutes. The mechanism never found a lower price because there wasn’t one — demand had been misjudged by the sellers themselves. Secondary volume passed $300M within weeks and the floor ran into double digits, printing about 25 ETH on 7 April and peaking near 29 ETH in May.\n\nThen the cycle ended on top of it. Terra collapsed days after the peak, the floor bottomed at 5.8 ETH that August, and a founder-history disclosure the same spring had already shown how quickly the story could turn. What survived is the art direction: Azuki’s anime line became the reference other collections copied, and the collection closed 2022 near 13.5 ETH — the last great launch of the first NFT boom, frozen at the top of it.',
    success: {
      claim: "Success here is proof that a high mint price is not a ceiling when the art is differentiated enough to hold its own buyer base.",
      markers: [
        "A 1 ETH Dutch auction cleared at the opening price in minutes — the mechanism never had to discover a lower one.",
        "More than $300M in secondary volume followed within weeks.",
        "Floor reached roughly 29 ETH, a 29x on the mint, before the cycle turned.",
        "Its anime direction became a reference point that later collections imitated.",
      ],
    },
    standfirst: 'A 1 ETH mint that sold out in minutes and still tripled on the secondary market — the last major launch before the 2022 NFT market broke.',
    narrative: 'Art direction as the moat',
    thesis: 'Azuki showed that a high mint price is not a ceiling when the art is differentiated enough. The Dutch auction was designed to fall to 0.15 ETH and never had to; that single fact told the market the demand curve was far steeper than the launch assumed.',
    whyItPumped: 'The collection cleared 8,700 pieces at the 1 ETH opening price in about three to four minutes, so the auction mechanism never discovered a lower price. Over $300M in secondary volume followed and the floor moved into double digits within weeks. The peak near 29 ETH in May 2022 arrived immediately before Terra collapsed and took the first NFT boom with it; the floor bottomed at 5.8 ETH that August.',
    factors: [
      { label: 'Distinctive art direction', detail: 'The anime style was unlike the PFP collections that preceded it, which gave buyers a reason to hold this collection specifically rather than the category.' },
      { label: 'A failed Dutch auction is a bullish signal', detail: 'Clearing at the opening price told the market that supply was mispriced low, and secondary buyers acted on that immediately.' },
      { label: 'Mint price filtered holders', detail: 'A 1 ETH entry excluded most flippers at launch, so early order books were thin in a direction that supported price.' },
      { label: 'Macro ended the run', detail: 'The May 2022 peak and the subsequent slide to 5.8 ETH track the Terra collapse far more closely than anything project-specific.' },
    ],
    triggers: [
      { d: '2022-01-12', t: 'Dutch auction opens at 1 ETH; 8,700 Azukis sell out in minutes without a single price step down.' },
      { d: '2022-01', t: 'Secondary volume passes $300M and the floor moves into double-digit ETH.' },
      { d: '2022-04-07', t: 'Floor prints about 25 ETH during the last leg of the cycle.' },
      { d: '2022-05', t: 'Floor peaks near 29 ETH, then falls as the Terra collapse ends the first NFT boom.' },
      { d: '2022-08-26', t: 'Cycle-low floor of 5.8 ETH; the collection closes 2022 near 13.5 ETH.' },
    ],
    floorMilestones: [
      { d: '2022-01', eth: 1, label: 'Mint' },
      { d: '2022-05', eth: 29, label: 'Peak floor' },
      { d: '2022-08', eth: 5.8, label: 'Cycle low' },
      { d: '2026-08', eth: null, label: 'Live floor', live: true },
    ],
    sources: [
      ['Azuki official', 'https://www.azuki.com/'],
      ['NFT Price Floor · Azuki floor history', 'https://nftpricefloor.com/azuki'],
      ['CCN · mint mechanics and floor path', 'https://www.ccn.com/azuki-nft-price-prediction/'],
      ['CoinGecko · live floor record', 'https://www.coingecko.com/en/nft/azuki'],
    ],
  },
  {
    id: 'proof-moonbirds',
    slug: 'moonbirds',
    name: 'Moonbirds',
    short: 'BIRDS',
    chain: 'Ethereum',
    supply: 10000,
    launch: '2022-04-16',
    launchNote: 'Allowlist mint restricted to PROOF Collective holders and invitees',
    mint: '2.5 ETH',
    creator: 'PROOF Collective (Kevin Rose)',
    contract: '0x23581767a106ae21c074b2276D25e5C3e136a68b',
    explorer: 'https://etherscan.io/address/0x23581767a106ae21c074b2276D25e5C3e136a68b',
    official: 'https://www.moonbirds.xyz/',
    marketplace: 'https://opensea.io/collection/proof-moonbirds',
    logo: '/assets/img/nft/moonbirds.webp',
    logoFallback: '/assets/img/nft/moonbirds.webp',
    previews: [
      { src: 'https://i2c.seadn.io/ethereum/02f4daa0c2a8426ab05f54e625779067/d3006fb5a1f09d1619a024762f5aee/f0d3006fb5a1f09d1619a024762f5aee.png?w=800', sourcePage: 'https://opensea.io/collection/moonbirds' },
      { src: 'https://i2c.seadn.io/ethereum/0x23581767a106ae21c074b2276d25e5c3e136a68b/14dd6cdc4f80de25581f61494260b2/a414dd6cdc4f80de25581f61494260b2.png?w=800', sourcePage: 'https://opensea.io/collection/moonbirds' },
      { src: 'https://i2c.seadn.io/ethereum/0x23581767a106ae21c074b2276d25e5c3e136a68b/dd90ed0ddc7754cdb614faed2ce879/fcdd90ed0ddc7754cdb614faed2ce879.png?w=800', sourcePage: 'https://opensea.io/collection/moonbirds' },
      { src: 'https://i2c.seadn.io/ethereum/0x23581767a106ae21c074b2276d25e5c3e136a68b/909a5b0ed48ed70c0152065610cd47/da909a5b0ed48ed70c0152065610cd47.png?w=800', sourcePage: 'https://opensea.io/collection/moonbirds' },
    ],
    totalVolumeEth: 381521.6,
    totalVolumeAsOf: '2026-11-30',
    totalVolumeSource: 'OpenSea collection stats · opensea.io/collection/moonbirds',
    peakFloor: { eth: 38.5, label: '38.5 ETH', at: '2022-04', note: 'reached within 48 hours of the mint' },
    ethPriceAtPeak: { usd: 2988.06, date: '2022-04-17', basis: 'Month precision in config; note says the peak was reached within 48 hours of the 16 Apr 2022 mint -> 2022-04-17' },
    thresholdBreak: { d: '2022-04-16', note: 'a 2.5 ETH allowlist mint — above the line from its first trade, and at 38.5 ETH within 48 hours' },
    lore: 'Moonbirds is the story of a door most people couldn’t walk through. The mint on 16 April 2022 was restricted to PROOF Collective members and their invitees at 2.5 ETH, which meant the entire public demand for the most anticipated drop of the season had to be met on the secondary market from the first block. It was: more than 66,000 ETH — about $191M — changed hands in under 48 hours, and the floor reached 38.5 ETH almost immediately. Nesting, which locked birds away for future benefits, drained the sell side further.\n\nThe lore has a second half that the launch concealed: there was no second act. No airdrop sequence followed at comparable scale, the broader market broke within weeks, and the launch premium drained away over the following months. Moonbirds remains the cleanest specimen in this set of launch mechanics as destiny — a closed list, a high price, and peak-cycle liquidity can manufacture a 15x in two days, and none of it obliges the market to stay.',
    success: {
      claim: "Success here is narrow and honest: the launch itself was one of the most effective ever executed, and very little after it was.",
      markers: [
        "A 2.5 ETH allowlist mint traded to a 38.5 ETH floor within 48 hours.",
        "More than 66,000 ETH (about $191M) changed hands in under two days.",
        "Nesting removed sellable supply at the moment attention peaked.",
        "The counterweight: no comparable distribution followed, and the floor has not returned.",
      ],
    },
    standfirst: 'The fastest repricing in this set and the shortest-lived. A 2.5 ETH mint traded to a 38.5 ETH floor inside two days — and the launch marked the top of the cycle.',
    narrative: 'Closed allowlist meets peak liquidity',
    thesis: 'Moonbirds is the cleanest study of launch mechanics rather than fundamentals. A closed allowlist at a high mint price concentrated supply among a small group at the exact moment the market had its maximum willingness to pay, which produces a violent gap up and very little that sustains it.',
    whyItPumped: 'The mint was gated to PROOF Collective holders and invitees, so on day one the free float was small relative to the audience that wanted in. More than 66,000 ETH (about $191M) traded in under 48 hours and the floor reached 38.5 ETH almost immediately. Nesting — locking a Moonbird for future benefits — removed more supply from the order book. The structure that produced the spike had no second act, and the launch coincided with the last days of the 2021–2022 NFT cycle.',
    factors: [
      { label: 'Allowlist scarcity at launch', detail: 'A gated mint meant most demand had to be met on the secondary market from the first block.' },
      { label: 'Founder distribution', detail: 'Kevin Rose’s audience gave the drop an immediate, concentrated pool of buyers who did not need to be convinced of the concept.' },
      { label: 'Nesting locked supply', detail: 'Holders who nested removed their birds from the sellable float, thinning the book while attention was highest.' },
      { label: 'No repeat catalyst', detail: 'Unlike BAYC, no further distribution followed at comparable scale, so the floor had nothing to price after week one.' },
    ],
    triggers: [
      { d: '2022-04-16', t: 'Allowlist mint at 2.5 ETH; 10,000 Moonbirds are issued.' },
      { d: '2022-04-18', t: 'More than 66,000 ETH (about $191M) trades in under 48 hours and the floor reaches 38.5 ETH.' },
      { d: '2022-04', t: 'Nesting launches, encouraging holders to lock their Moonbirds and reduce sellable supply.' },
      { d: '2022-05', t: 'The broader market turns; the floor gives back the launch premium over the following months.' },
    ],
    floorMilestones: [
      { d: '2022-04', eth: 2.5, label: 'Mint' },
      { d: '2022-04', eth: 38.5, label: 'Peak floor' },
      { d: '2026-08', eth: null, label: 'Live floor', live: true },
    ],
    sources: [
      ['Moonbirds official', 'https://www.moonbirds.xyz/'],
      ['NFT Plazas · mint, volume, and 38.5 ETH floor', 'https://nftplazas.com/moonbirds-guide-2024/'],
      ['CoinGecko · live floor record', 'https://www.coingecko.com/en/nft/moonbirds'],
    ],
  },
  {
    id: 'fidenza-by-tyler-hobbs',
    slug: 'fidenza',
    name: 'Fidenza',
    short: 'FIDENZA',
    chain: 'Ethereum',
    supply: 999,
    launch: '2021-06',
    launchNote: 'Released through Art Blocks as a generative long-form series',
    mint: '0.17 ETH',
    creator: 'Tyler Hobbs, released via Art Blocks',
    contract: '0xa7d8d9ef8D8Ce8992Df33D8b8CF4Aebabd5bD270',
    explorer: 'https://etherscan.io/address/0xa7d8d9ef8D8Ce8992Df33D8b8CF4Aebabd5bD270',
    official: 'https://www.tylerxhobbs.com/fidenza',
    marketplace: 'https://opensea.io/collection/fidenza-by-tyler-hobbs',
    logo: '/assets/img/nft/fidenza.png',
    logoFallback: '/assets/img/nft/fidenza.png',
    previews: [
      { src: 'https://i2c.seadn.io/collection/fidenza-by-tyler-hobbs/banner/2c459a8ae055f06e76a22d8b1c468c/ef2c459a8ae055f06e76a22d8b1c468c.jpeg?w=800', sourcePage: 'https://opensea.io/collection/fidenza-by-tyler-hobbs' },
      { src: 'https://i2c.seadn.io/ethereum/0xa7d8d9ef8d8ce8992df33d8b8cf4aebabd5bd270/e19a9b3e9a67e49c44b31ba1b7e516/5fe19a9b3e9a67e49c44b31ba1b7e516.png?w=800', sourcePage: 'https://opensea.io/collection/fidenza-by-tyler-hobbs' },
      { src: 'https://i2c.seadn.io/ethereum/0xa7d8d9ef8d8ce8992df33d8b8cf4aebabd5bd270/5ecfdd4d3fdd71aeca9dc38c160273/b05ecfdd4d3fdd71aeca9dc38c160273.png?w=800', sourcePage: 'https://opensea.io/collection/fidenza-by-tyler-hobbs' },
      { src: 'https://i2c.seadn.io/ethereum/0xa7d8d9ef8d8ce8992df33d8b8cf4aebabd5bd270/7c86eefb7cd280afb95fc04fd38c33/597c86eefb7cd280afb95fc04fd38c33.png?w=800', sourcePage: 'https://opensea.io/collection/fidenza-by-tyler-hobbs' },
    ],
    totalVolumeEth: 69729.5,
    totalVolumeAsOf: '2026-11-30',
    totalVolumeSource: 'OpenSea collection stats · opensea.io/collection/fidenza-by-tyler-hobbs',
    peakFloor: { eth: 92.5, label: '≈92.5 ETH', at: '2021', note: 'CoinGecko all-time-high floor; NFT Price Floor showed the floor near 90 ETH on 30 Nov 2021 (Bitwise fund memorandum)' },
    ethPriceAtPeak: { usd: 4630.26, date: '2021-11-30', basis: 'YEAR precision only in config (at: 2021); priced at 2021-11-30, the only dated near-peak print the config itself cites (NFT Price Floor showed the floor near 90 ETH on 30 Nov 2021)', approx: true },
    thresholdBreak: { d: '2021-07', note: 'secondary sales were already multiples of 1 ETH by mid-July 2021 — Fidenza #284 resold at 7.5 ETH on 13 July (Decrypt); the first floor print above 1 ETH is not separately published' },
    lore: 'Fidenza began as an algorithm looking for a wall. Tyler Hobbs wrote a flow-field program that bends ribbons of colour around invisible currents, and in June 2021 Art Blocks released 999 outputs at 0.17 ETH — about $400. One of them, #313, changed hands the day it was minted for 0.58 ETH. Two months later it sold for 1,000 ETH. On 23 August 2021, 45 Fidenzas traded at an average of 210 ETH each, and by the end of November the floor itself sat near 90 ETH, on its way to a CoinGecko-recorded high around 92.5 ETH.\n\nThe lore is authorship. Every other collection in this set is a membership or a brand; Fidenza is a named artist’s canonical series, supply 999, bought by collectors who hold rather than flip. That is why its floor has moved in steps around individual sales — Christie’s and Sotheby’s lots among them — instead of breathing with the market, and why a 2021 mint at $400 still trades in the tens of ETH while PFP floors from the same season sit in single digits.',
    success: {
      claim: "Success here is art-market success — a named artist, a canonical series, and collectors who hold rather than trade.",
      markers: [
        "A 0.17 ETH mint on a series of only 999 outputs.",
        "45 pieces traded at an average 210 ETH (about $527,000 each) in a single day in August 2021.",
        "Established Art Blocks generative work as collectible art with outside comparables.",
        "Still trades around 20 ETH with very low turnover, the least reflexive floor in this set.",
      ],
    },
    standfirst: 'The generative-art outlier: 999 algorithmic works minted at 0.17 ETH that ended up trading in the hundreds of ETH, on a supply an order of magnitude smaller than any PFP collection here.',
    narrative: 'Scarcity plus authorship',
    thesis: 'Fidenza is priced as art with a named author, not as membership. That changes the buyer base — collectors rather than traders — and it explains why the floor has been far less reflexive than the PFP collections, despite a much smaller supply that would normally amplify volatility.',
    whyItPumped: 'The mint was 0.17 ETH, roughly $400 at the time, on a series of only 999 outputs from Tyler Hobbs’s flow-field algorithm. As generative art gained institutional attention through 2021, demand concentrated in the small number of series considered canonical, and Fidenza was one of them. On August 23, 2021, 45 Fidenzas changed hands at an average of 210 ETH — about $527,000 each — for a total near 9,445 ETH.',
    factors: [
      { label: 'Supply is 999, not 10,000', detail: 'A tenth of the usual PFP supply means a small amount of demand moves the floor a long way.' },
      { label: 'Named artist, single algorithm', detail: 'Authorship gives the work an art-market frame with comparables outside crypto.' },
      { label: 'Canon formation', detail: 'Once the market agreed on which generative series were historically important, capital concentrated into a handful of them rather than spreading across the category.' },
      { label: 'Collector base holds longer', detail: 'Turnover is far lower than PFP collections, so the floor moves in steps around individual sales rather than continuously.' },
    ],
    triggers: [
      { d: '2021-06', t: 'Fidenza mints on Art Blocks at 0.17 ETH; 999 outputs are generated.' },
      { d: '2021-08-23', t: '45 Fidenzas sell at an average 210 ETH (about $527,000 each), roughly 9,445 ETH in a single day.' },
      { d: '2021', t: 'Generative art gains institutional attention and the canonical Art Blocks series decouple from the rest of the category.' },
    ],
    floorMilestones: [
      { d: '2021-06', eth: 0.17, label: 'Mint' },
      { d: '2021-07', eth: 1, label: 'Crossed 1 ETH' },
      { d: '2021-08', eth: 210, label: 'Avg sale, 23 Aug' },
      { d: '2021-11', eth: 90, label: 'Floor ≈90 ETH' },
      { d: '2026-08', eth: null, label: 'Live floor', live: true },
    ],
    sources: [
      ['Tyler Hobbs · Fidenza', 'https://www.tylerxhobbs.com/fidenza'],
      ['Art Blocks · collection page', 'https://www.artblocks.io/collection/fidenza-by-tyler-hobbs'],
      ['DappRadar · mint price and August 2021 sales', 'https://dappradar.com/blog/fidenza-the-nft-collection-leading-generative-art-revolution'],
      ['Bitwise fund memorandum · floor ≈90 ETH on 30 Nov 2021 (NFT Price Floor)', 'https://s3.amazonaws.com/static.bitwiseinvestments.com/FundDocs/nftFund/Bitwise-Blue-Chip-NFT-Index-Fund-Private-Placement-Memorandum.pdf'],
      ['SMC Researchers · CoinGecko all-time-high floor record', 'https://www.smcresearchers.com/article/fidenza'],
      ['Decrypt · the August 2021 repricing and the 1,000 ETH sale', 'https://decrypt.co/79534/what-is-art-blocks-why-nfts-suddenly-selling-millions-ethereum'],
      ['OpenSea · live collection', 'https://opensea.io/collection/fidenza-by-tyler-hobbs'],
    ],
  },
  {
    id: 'doodles-official',
    slug: 'doodles',
    name: 'Doodles',
    short: 'DOODLE',
    chain: 'Ethereum',
    supply: 10000,
    launch: '2021-10-17',
    launchNote: 'Public mint by three professional animators',
    mint: '0.123 ETH',
    creator: 'Burnt Toast (Scott Martin), Evan Keast, and Jordan Castro',
    contract: '0x8a90CAb2b38dba80c64b7734e58Ee1dB38B8992e',
    explorer: 'https://etherscan.io/address/0x8a90CAb2b38dba80c64b7734e58Ee1dB38B8992e',
    official: 'https://doodles.app/',
    marketplace: 'https://opensea.io/collection/doodles-official',
    logo: '/assets/img/nft/doodles.jpg',
    logoFallback: '/assets/img/nft/doodles.jpg',
    previews: [
      { src: 'https://i2c.seadn.io/collection/doodles-official/banner/655fc54f4f95819d23d65dbb346edb/99655fc54f4f95819d23d65dbb346edb.jpeg?w=800', sourcePage: 'https://opensea.io/collection/doodles-official' },
      { src: 'https://i2c.seadn.io/ethereum/0x8a90cab2b38dba80c64b7734e58ee1db38b8992e/ff1f044f24ddaa1eda3f38b602ff61/b4ff1f044f24ddaa1eda3f38b602ff61.png?w=800', sourcePage: 'https://opensea.io/collection/doodles-official' },
      { src: 'https://i2c.seadn.io/ethereum/0x8a90cab2b38dba80c64b7734e58ee1db38b8992e/890ab468e493506ba6b152ae9dc5794c.png?w=800', sourcePage: 'https://opensea.io/collection/doodles-official' },
      { src: 'https://i2c.seadn.io/ethereum/0x8a90cab2b38dba80c64b7734e58ee1db38b8992e/5c5a6f8ad3a4dc723f7a87cd1e6121cd.png?w=800', sourcePage: 'https://opensea.io/collection/doodles-official' },
    ],
    totalVolumeEth: 354635.7,
    totalVolumeAsOf: '2026-11-30',
    totalVolumeSource: 'OpenSea collection stats · opensea.io/collection/doodles-official',
    peakFloor: { eth: 21, label: '≈21 ETH', at: '2022-05', note: 'floor peaked above 21 ETH — an entry price of about $68,000 — in spring 2022' },
    /* ethPriceAtPeak is baked but NOT displayed (display: false): the config
       stamps this peak at 2022-05, whose month-end ETH close ($1,941.90) values
       the 21 ETH floor at ~$40,780, while the record's own note quotes an
       entry price of about $68,000, implying ETH at ~$3,200+ (late Mar / early
       Apr 2022). The two cannot both hold, so no USD parenthetical renders
       for this row until the peak date is pinned. */
    ethPriceAtPeak: { usd: 1941.9, date: '2022-05-31', basis: 'Month precision in config; no narrower pin -> month-end close convention', approx: true, display: false },
    thresholdBreak: { d: '2021-10', note: 'the floor surpassed 1.5 ETH within the first 10 days of trading (DappRadar, 3 Nov 2021), then consolidated near 0.9 ETH before the winter run' },
    lore: 'Doodles arrived late to the 2021 PFP season with the one advantage the season’s other collections couldn’t copy: the drawings were unmistakably professional. Burnt Toast — illustrator Scott Martin — and two Dapper Labs veterans minted 10,000 pastel characters on 17 October 2021 at 0.123 ETH, and the floor surpassed 1.5 ETH within ten days before settling near 0.9 ETH. The real run came with the winter market: the floor stood at 10.5 ETH by mid-January 2022, Doodle #6914 sold for 296 ETH, and by May the floor peaked above 21 ETH — an entry price near $68,000.\n\nThe second half of the lore is a pivot. In June 2022 the project raised capital, installed Pharrell Williams as chief brand officer, and steered toward entertainment and a second collection off Ethereum; by March 2023 its leadership was saying it was “no longer an NFT project.” The floor never returned to its 2022 range. Doodles remains the set’s clearest case that craft can carry a collection to the top of a cycle — and that the top of the cycle is exactly when the story gets rewritten.',
    success: {
      claim: "Success here was aesthetic rather than mechanical: the collection was bought by people who wanted the picture.",
      markers: [
        "A 0.123 ETH mint from three professional animators, priced for wide distribution.",
        "Doodle #6914 sold for 296 ETH (about $1.1M) at the January 2022 peak.",
        "One of the most-traded PFP sets of that quarter on craft alone, with no airdrop promise.",
        "The counterweight: the later pivot into entertainment changed the proposition, and the floor has not recovered.",
      ],
    },
    standfirst: 'A 0.123 ETH mint in October 2021 that became one of the defining collections of the January 2022 peak, carried by illustration quality rather than utility promises.',
    narrative: 'Illustration-led collectible',
    thesis: 'Doodles priced on craft. Three professional animators produced a coherent, immediately legible visual language, and the collection was bought by people who wanted the picture — which is a narrower but more durable demand base than airdrop farming.',
    whyItPumped: 'The mint was cheap and the art was unmistakably professional in a market full of derivative PFPs. Demand built through late 2021 and peaked with the rest of the market in January 2022, when Doodle #6914 sold for 296 ETH — about $1.1M at the time. The collection later moved toward media and music production, which changed the story but not the fact that the original repricing was aesthetic.',
    factors: [
      { label: 'Professional illustration', detail: 'Real animation experience produced a consistent style that read as designed rather than generated.' },
      { label: 'Low mint, wide distribution', detail: 'At 0.123 ETH a large number of holders could enter, which built a broad community before the price moved.' },
      { label: 'Peak-cycle timing', detail: 'The high-water sale lands in January 2022, the same window as the market-wide top.' },
      { label: 'Pivot risk', detail: 'The later move into entertainment production changed what holders were buying, and the floor has not returned to its 2022 range.' },
    ],
    triggers: [
      { d: '2021-10-17', t: '10,000 Doodles mint at 0.123 ETH.' },
      { d: '2021-12', t: 'Collection becomes one of the most-traded PFP sets of the quarter as the market peaks.' },
      { d: '2022-01', t: 'Doodle #6914 sells for 296 ETH (about $1.1M).' },
    ],
    floorMilestones: [
      { d: '2021-10', eth: 0.123, label: 'Mint' },
      { d: '2021-10', eth: 1.5, label: 'First 1.5 ETH print' },
      { d: '2022-01', eth: 296, label: '#6914 sale' },
      { d: '2022-05', eth: 21, label: 'Peak floor' },
      { d: '2026-08', eth: null, label: 'Live floor', live: true },
    ],
    sources: [
      ['Doodles official', 'https://doodles.app/'],
      ['nft now · Doodles background and #6914 sale', 'https://nftnow.com/guides/top-nft-avatar-projects/'],
      ['DappRadar · floor above 1.5 ETH in the first 10 days (Nov 2021 report)', 'https://dappradar.com/blog/new-dapps-report-nft-collectibles-november-edition'],
      ['The Wealth Mastery · floor peak above 21 ETH by May 2022', 'https://thewealthmastery.io/what-are-doodles-nfts/'],
      ['CoinGecko · live floor record', 'https://www.coingecko.com/en/nft/doodles-official'],
    ],
  },
  {
    id: 'clone-x',
    slug: 'clonex',
    name: 'CLONE X',
    short: 'CLONEX',
    chain: 'Ethereum',
    supply: 20000,
    launch: '2021-11',
    launchNote: 'Blind-box release by RTFKT with Takashi Murakami',
    mint: '3 ETH',
    creator: 'RTFKT Studios with Takashi Murakami; RTFKT was acquired by Nike in December 2021',
    contract: '0x49cF6f5d44E70224e2E23fDcdd2C053F30aDA28B',
    explorer: 'https://etherscan.io/address/0x49cF6f5d44E70224e2E23fDcdd2C053F30aDA28B',
    official: 'https://rtfkt.com/',
    marketplace: 'https://opensea.io/collection/clonex',
    logo: '/assets/img/nft/clonex.png',
    logoFallback: '/assets/img/nft/clonex.png',
    previews: [
      { src: 'https://i2c.seadn.io/ethereum/75db99053ab444cfa0d8fb55d1f60547/d546f6ace12273a83affe00f47a9f3/21d546f6ace12273a83affe00f47a9f3.png?w=800', sourcePage: 'https://opensea.io/collection/clonex' },
      { src: 'https://i2c.seadn.io/ethereum/0x49cf6f5d44e70224e2e23fdcdd2c053f30ada28b/6eceaf6411f13d5a556b61f5e67ff6/0e6eceaf6411f13d5a556b61f5e67ff6.png?w=800', sourcePage: 'https://opensea.io/collection/clonex' },
      { src: 'https://i2c.seadn.io/ethereum/0x49cf6f5d44e70224e2e23fdcdd2c053f30ada28b/16092f27e366d2a5780c99edb83fbe/4e16092f27e366d2a5780c99edb83fbe.png?w=800', sourcePage: 'https://opensea.io/collection/clonex' },
      { src: 'https://i2c.seadn.io/ethereum/0x49cf6f5d44e70224e2e23fdcdd2c053f30ada28b/a0243a570af0578a8d01448d7c9036/4ca0243a570af0578a8d01448d7c9036.png?w=800', sourcePage: 'https://opensea.io/collection/clonex' },
    ],
    totalVolumeEth: 422508.3,
    totalVolumeAsOf: '2026-11-30',
    totalVolumeSource: 'OpenSea collection stats · opensea.io/collection/clonex',
    peakFloor: { eth: 19, label: '≈19 ETH', at: '2022-05', note: 'about $63,000 — the all-time-high floor recorded by NFT Price Floor; January 2022 prints cluster near 15.5 ETH' },
    /* ethPriceAtPeak is baked but NOT displayed (display: false): the config
       stamps this peak at 2022-05, whose month-end ETH close ($1,941.90) values
       the 19 ETH floor at ~$36,896, while the record's own note quotes about
       $63,000, implying ETH at ~$3,200+ (late Mar / early Apr 2022). The two
       cannot both hold, so no USD parenthetical renders for this row until
       the peak date is pinned. */
    ethPriceAtPeak: { usd: 1941.9, date: '2022-05-31', basis: 'Month precision in config; no narrower pin -> month-end close convention', approx: true, display: false },
    thresholdBreak: { d: '2021-11', note: 'entered at a 3 ETH mint — above the line from its first sale' },
    lore: 'CLONE X was two audiences colliding. RTFKT had spent two years selling digital sneakers to streetwear culture; Takashi Murakami was one of the most recognisable living artists on earth. Their 20,000 avatars launched in late November 2021 at a 3 ETH entry — expensive for the season — and sold out anyway, above the 1 ETH line from the first trade. On 13 December 2021 Nike acquired RTFKT outright, and the collection acquired something no crypto-native project had: a public company standing behind it. The floor ran to roughly 19 ETH, about $63,000, by May 2022, and creator royalties reached the tens of millions.\n\nThe lore’s turn is that corporate backing is also corporate exposure. In December 2024 Nike wound RTFKT down, and the floor that had once printed $63,000 fell under $1,000 — average sale prices dropped more than 44% on the announcement alone. CLONE X remains the only collection in this set whose rise and fall were both authored by the same acquirer.',
    success: {
      claim: "Success here is corporate validation — the only collection in this set whose upside came from being acquired.",
      markers: [
        "Sold out from a 3 ETH entry price, unusually high for late 2021.",
        "Takashi Murakami’s involvement gave it an art-world reference point.",
        "Nike acquired RTFKT outright in December 2021, putting a global brand behind the collection.",
        "Generated tens of millions of dollars in cumulative creator royalties.",
      ],
    },
    standfirst: 'The collection that brought a global sportswear company into NFTs. Sold out at 3 ETH with Takashi Murakami attached, then repriced again when Nike acquired the studio behind it.',
    narrative: 'Fashion brand meets contemporary artist',
    thesis: 'CLONE X was the first large PFP collection whose upside came from corporate acquisition rather than crypto-native demand. The artist collaboration made it legible to the art world and the Nike deal made it legible to everyone else — two separate audiences validating the same asset.',
    whyItPumped: 'The drop sold out immediately even starting at 3 ETH, unusually high for late 2021, because it paired RTFKT’s existing sneaker-culture audience with Takashi Murakami, one of the most recognisable living contemporary artists. On December 13, 2021 Nike acquired RTFKT outright, which converted a speculative collaboration into a collection backed by a public company and drove the next leg of demand. The collection has since generated tens of millions of dollars in creator royalties.',
    factors: [
      { label: 'Artist collaboration', detail: 'Murakami’s involvement gave the collection an art-market reference point that pure PFP projects lacked.' },
      { label: 'Corporate acquisition', detail: 'Nike buying RTFKT in December 2021 is the single clearest dated catalyst in the collection’s history.' },
      { label: 'Existing non-crypto audience', detail: 'RTFKT came from sneaker and streetwear culture, so the buyer base did not have to be recruited from crypto Twitter.' },
      { label: 'Platform dependency', detail: 'Value is tied to what the corporate owner chooses to do next, which is a governance risk holders do not control.' },
    ],
    triggers: [
      { d: '2021-11', t: 'CLONE X launches with Takashi Murakami and sells out from a 3 ETH entry price.' },
      { d: '2021-12-13', t: 'Nike acquires RTFKT Studios, putting a global brand behind the collection.' },
      { d: '2022', t: 'Forging and wearable drops extend the collection, and cumulative creator royalties reach the tens of millions of dollars.' },
      { d: '2022-05', t: 'Floor peaks near 19 ETH (about $63,000, the all-time high recorded by NFT Price Floor).' },
      { d: '2024-12', t: 'Nike winds RTFKT down; average sale prices fall more than 44% on the news and the floor drops under $1,000.' },
    ],
    floorMilestones: [
      { d: '2021-11', eth: 3, label: 'Mint' },
      { d: '2022-05', eth: 19, label: 'Peak floor' },
      { d: '2026-08', eth: null, label: 'Live floor', live: true },
    ],
    sources: [
      ['RTFKT official', 'https://rtfkt.com/'],
      ['nft now · CLONE X and the Murakami collaboration', 'https://nftnow.com/guides/top-nft-avatar-projects/'],
      ['Decrypt · RTFKT shutdown; all-time-high floor above $63,000 (NFT Price Floor)', 'https://decrypt.co/294410/nike-killing-nft-sneaker-rtfkt%22?amp=1'],
      ['Block Consulting · floor from 19 ETH (May 2022) to 0.3 ETH', 'https://blockconsulting.substack.com/p/nft-edition-rtfkts-and-nikethe-rise'],
      ['CoinGecko research · royalties by project', 'https://www.coingecko.com/research/publications/most-profitable-nft-projects-ethereum'],
    ],
  },
  {
    id: 'milady-maker',
    slug: 'milady-maker',
    name: 'Milady Maker',
    short: 'MILADY',
    chain: 'Ethereum',
    supply: 10000,
    launch: '2021-08',
    launchNote: 'Tiered mint from 25 Aug 2021 (0.08 ETH for one, bulk tiers down to 0.06) that took eight months to sell out, completing 19 Apr 2022',
    mint: '0.06–0.08 ETH',
    creator: 'Remilia Collective',
    contract: '0x5Af0D9827E0c53E4799BB226655A1de152A425a5',
    explorer: 'https://etherscan.io/address/0x5Af0D9827E0c53E4799BB226655A1de152A425a5',
    official: 'https://remilia.org/',
    marketplace: 'https://opensea.io/collection/milady',
    logo: '/assets/img/nft/milady-maker.webp',
    logoFallback: '/assets/img/nft/milady-maker.webp',
    previews: [
      { src: 'https://i2c.seadn.io/collection/milady/banner/f84f198f2e438965673947ebd9a784/70f84f198f2e438965673947ebd9a784.png?w=800', sourcePage: 'https://opensea.io/collection/milady' },
      { src: 'https://i2c.seadn.io/ethereum/0x5af0d9827e0c53e4799bb226655a1de152a425a5/ce55476474012e194f10a148da3509/d3ce55476474012e194f10a148da3509.png?w=800', sourcePage: 'https://opensea.io/collection/milady' },
      { src: 'https://i2c.seadn.io/ethereum/0x5af0d9827e0c53e4799bb226655a1de152a425a5/fa500e7a4e2da6dcb1fab77ce369cb/d0fa500e7a4e2da6dcb1fab77ce369cb.png?w=800', sourcePage: 'https://opensea.io/collection/milady' },
      { src: 'https://i2c.seadn.io/ethereum/0x5af0d9827e0c53e4799bb226655a1de152a425a5/de742300d30c51a9d77f09938c3960/51de742300d30c51a9d77f09938c3960.png?w=800', sourcePage: 'https://opensea.io/collection/milady' },
    ],
    totalVolumeEth: 180234.4,
    totalVolumeAsOf: '2026-11-30',
    totalVolumeSource: 'OpenSea collection stats · opensea.io/collection/milady',
    peakFloor: { eth: 7.35, label: '7.35 ETH', at: '2024-12-01', note: 'record floor in November 2026 market retrospectives; the May 2023 Musk spike printed ≈7.3 ETH intraday before it' },
    ethPriceAtPeak: { usd: 3707.61, date: '2024-12-01', basis: 'Day precision in config' },
    thresholdBreak: { d: '2023-05', note: 'recorded at the first fully documented level above the line: the floor stood at 3.75 ETH immediately before Elon Musk’s 10 May 2023 post. 2022 coverage records single sales near $6,000 and a >50% drawdown that May, but no public source dates the first sustained 1 ETH floor print' },
    lore: 'Milady Maker minted slowly on purpose, or at least behaved that way: a tiered mint from 25 August 2021 that took eight months to sell out, building a dense, weird subculture — the Remilia Collective’s neochibi portraits, scored for aesthetic coherence (“drip”) rather than trait rarity — before it built a price. The floor was 0.2 ETH at the end of 2021. In May 2022 a cancellation campaign against founder Charlotte Fang knocked more than half off the floor; the community’s response — debunking, commemorating a “cancelversary” — became part of the mythology, and the market value recovered past its pre-controversy level.\n\nThen the lore became measurable in single posts. On 10 May 2023 Elon Musk tweeted a Milady meme and the floor jumped from 3.75 ETH to above 7 ETH within hours. In January 2025 Vitalik Buterin bought Milady #9286 for 5.82 ETH and wore it as his profile picture; on New Year’s Day 2026 he did it again and the floor jumped from 0.68 to about 1.07 ETH overnight. The record floor, 7.35 ETH, was set quietly in between, on 1 December 2024. By November 2026 the floor sat near 0.69 ETH — a collection whose price is a seismograph for attention, still swinging on single accounts.',
    success: {
      claim: "Success here is attention, measured directly: no roadmap, no airdrop, no company — and two 50% moves from single posts.",
      markers: [
        "A tiered 0.06–0.08 ETH mint with nothing promised, so nothing could be missed.",
        "Elon Musk’s May 2023 post moved the floor more than 50% overnight.",
        "Vitalik Buterin’s January 2026 profile change moved it roughly 50% again.",
        "The counterweight: a price made of attention has no floor under it when attention leaves.",
      ],
    },
    standfirst: 'The clearest case of a floor priced by attention alone: two posts, two years apart, each moved it roughly 50% in a day.',
    narrative: 'Internet culture as the asset',
    thesis: 'Milady has no roadmap, no airdrop schedule, and no corporate backer. What it has is cultural reach — which makes it the purest available test of how much of an NFT floor is simply attention, and how quickly that attention can be redirected by one influential account.',
    whyItPumped: 'The collection minted at tiered 0.06–0.08 ETH from August 2021 and traded quietly relative to the blue chips. In May 2023 Elon Musk posted a Milady meme and the floor spiked more than 50% overnight with volume rising sharply. In January 2026 Vitalik Buterin changed his profile picture to a Milady and the floor rose roughly 50% again. Neither event changed anything about the collection itself, which is the point: the price is the attention.',
    factors: [
      { label: 'No utility to disappoint', detail: 'With nothing promised, there is no roadmap failure to reprice against — only interest levels.' },
      { label: 'Single-account catalysts', detail: 'Two separate 50% moves trace to one post each, from Elon Musk in 2023 and Vitalik Buterin in 2026.' },
      { label: 'Dense subculture', detail: 'A recognisable aesthetic and an active community keep the collection legible even in quiet markets.' },
      { label: 'Attention is not durable', detail: 'Moves driven by one post decay when the post does; this is a floor with no floor under it.' },
    ],
    triggers: [
      { d: '2021-08-25', t: 'Tiered mint opens (0.08 ETH for one, bulk tiers to 0.06); the collection takes eight months to sell out.' },
      { d: '2022-04-19', t: 'The mint completes; weeks later a cancellation campaign against the founder cuts the floor by more than half — it recovers past pre-controversy levels.' },
      { d: '2023-05-10', t: 'Elon Musk posts a Milady meme; the floor jumps from 3.75 ETH to above 7 ETH within hours.' },
      { d: '2024-12-01', t: 'Record floor of 7.35 ETH, set without a headline catalyst.' },
      { d: '2025-01', t: 'Vitalik Buterin buys Milady #9286 for 5.82 ETH and adopts it as his profile picture.' },
      { d: '2026-01', t: 'Vitalik Buterin switches his profile picture to a Milady again and the floor rises around 50%.' },
    ],
    floorMilestones: [
      { d: '2021-08', eth: 0.08, label: 'Mint' },
      { d: '2023-05', eth: 1, label: 'Crossed 1 ETH · documented' },
      { d: '2023-05', eth: 7.3, label: 'Musk spike' },
      { d: '2024-12', eth: 7.35, label: 'Peak floor' },
      { d: '2026-08', eth: null, label: 'Live floor', live: true },
    ],
    sources: [
      ['Remilia Collective', 'https://remilia.org/'],
      ['Remilia wiki · mint structure, sellout, and the Musk/Vitalik record', 'https://wiki.remilia.org/Milady_Maker'],
      ['BlockchainReporter · record floor 7.35 ETH (1 Dec 2024), Nov 2026 retrospective', 'https://blockchainreporter.net/are-nfts-dead/'],
      ['Crypto Times · Vitalik profile change and 50% move', 'https://www.cryptotimes.io/2026/01/02/milady-nft-floor-price-rises-50-after-vitaliks-profile-update/'],
      ['Datawallet · origins, mint price, and the 2023 Musk post', 'https://www.datawallet.com/crypto/what-is-milady-nft'],
      ['CoinGecko · live floor record', 'https://www.coingecko.com/en/nft/milady-maker'],
    ],
  },
];

export const NFT_BY_SLUG = Object.fromEntries(NFT_CASES.map((item) => [item.slug, item]));

/* Dated market updates for the "latest" block on the route index. */
export const NFT_UPDATES = [
  {
    d: '2026-11-14',
    t: 'A November 2026 retrospective of record floors puts Milady Maker’s record at 7.35 ETH (December 2024) against a current floor near 0.69 ETH — the widest gap between record and present in this set after the apes.',
    url: 'https://blockchainreporter.net/are-nfts-dead/',
    label: 'BlockchainReporter',
    collections: ['milady-maker'],
  },
  {
    d: '2026-11-12',
    t: 'Bored Ape Yacht Club’s floor prints 5.79 ETH — about 72× the 0.08 ETH mint in ETH terms, against CoinGecko’s record of 153.7 ETH set on 1 May 2022.',
    url: 'https://greyarealabs.co/2026/11/15/what-happened-to-bored-apes/',
    label: 'Grey Area Labs',
    collections: ['bored-ape-yacht-club'],
  },
  {
    d: '2026-07-22',
    t: 'Robinhood Chain NFTs take over the OpenSea rankings: pyopyopyopyo finishes the day second only to CryptoPunks after buys from OpenSea co-founder Devin Finzer and Robinhood founder Vlad Tenev.',
    url: 'https://www.kucoin.com/news/flash/robinhood-chain-nfts-surge-in-activity-seven-projects-hit-1500-eth-in-trading-volume',
    label: 'KuCoin',
    collections: ['pyopyopyopyo', 'cryptopunks'],
  },
  {
    d: '2026-07-17',
    t: 'StonkBrokers free-mints 4,444 pixel brokers on Robinhood Chain and runs to a multi-ETH floor within weeks — the largest new NFT launch of the year.',
    url: 'https://www.stonkbrokers.cash/',
    label: 'StonkBrokers',
    collections: ['stonkbrokers'],
  },
  {
    d: '2026-07-01',
    t: 'Robinhood Chain opens its public mainnet, and seven of its NFT projects clear 1,500 ETH in combined trading volume inside the first month.',
    url: 'https://opensea.io/blog/articles/robinhood-chain-is-live-on-opensea',
    label: 'OpenSea',
    collections: ['pyopyopyopyo', 'stonkbrokers', 'robinhood-minis'],
  },
  {
    d: '2026-04-27',
    t: 'Pudgy Penguins and BAYC floors rally while overall NFT volumes and unique buyers keep falling — the recovery is concentrated, not broad.',
    url: 'https://www.coindesk.com/markets/2026/04/27/pudgy-penguins-bayc-rally-masks-a-shrinking-nft-market-as-volumes-and-users-fall',
    label: 'CoinDesk',
    collections: ['pudgy-penguins', 'bored-ape-yacht-club'],
  },
  {
    d: '2026-04',
    t: 'Pudgy Penguins breaks back above a 5 ETH floor with roughly 1,000 ETH of weekly volume, flipping Bored Ape Yacht Club.',
    url: 'https://nftplazas.com/pudgy-penguins-flips-bayc/',
    label: 'NFT Plazas',
    collections: ['pudgy-penguins', 'bored-ape-yacht-club'],
  },
  {
    d: '2026-01-02',
    t: 'Milady Maker’s floor rises about 50% after Vitalik Buterin switches his profile picture to a Milady.',
    url: 'https://www.cryptotimes.io/2026/01/02/milady-nft-floor-price-rises-50-after-vitaliks-profile-update/',
    label: 'Crypto Times',
    collections: ['milady-maker'],
  },
  {
    d: '2025-07-31',
    t: 'CryptoPunks’ floor returns to 2022 levels as weekly volume rises 416%.',
    url: 'https://invezz.com/news/2025/07/31/cryptopunks-floor-price-hits-2022-highs-as-weekly-volume-soars-416/',
    label: 'Invezz',
    collections: ['cryptopunks'],
  },
  {
    d: '2025',
    t: 'CryptoPunks’ floor prints a three-year high near $208,000.',
    url: 'https://thedefiant.io/news/nfts-and-web3/cryptopunks-floor-price-hits-3-year-high-of-usd208-000',
    label: 'The Defiant',
    collections: ['cryptopunks'],
  },
];

/* --- Historical qualification -------------------------------------------

   Three states, because two conditions with one unsourced input cannot honestly
   collapse into a boolean:

     'qualified'   both conditions confirmed from available data
     'pending'     peak floor confirmed, lifetime volume not yet available
     'excluded'    a condition is documented as failing

   currentFloorEth, documentedPeakFloorEth and lifetimeVolumeEth are returned
   separately and never substituted for one another. A current floor is not a
   peak floor; a 24h volume is not a lifetime volume.
   ------------------------------------------------------------------------ */

export function nftMetrics(item, live = null) {
  const currentFloorEth = Number.isFinite(live?.floorNative) ? live.floorNative : null;
  const documentedPeakFloorEth = Number.isFinite(item.peakFloor?.eth) ? item.peakFloor.eth : null;
  /* The live provider wins when it answers; otherwise the OpenSea stats
     snapshot baked into the entry (totalVolumeEth, as of totalVolumeAsOf)
     is the lifetime volume of record. */
  const lifetimeVolumeEth = Number.isFinite(live?.lifetimeVolumeEth)
    ? live.lifetimeVolumeEth
    : Number.isFinite(item.totalVolumeEth) ? item.totalVolumeEth : null;
  const volume24hEth = Number.isFinite(live?.volume24hEth)
    ? live.volume24hEth
    : Number.isFinite(live?.volume24hNative) ? live.volume24hNative : null;

  const peakMeets = documentedPeakFloorEth == null
    ? null
    : documentedPeakFloorEth >= HISTORICAL_RULE.peakFloorEth;
  const volumeMeets = lifetimeVolumeEth == null
    ? null
    : lifetimeVolumeEth >= HISTORICAL_RULE.lifetimeVolumeEth;

  let qualifiesHistoricalRule = 'pending';
  if (peakMeets === false || volumeMeets === false) qualifiesHistoricalRule = 'excluded';
  else if (peakMeets === true && volumeMeets === true) qualifiesHistoricalRule = 'qualified';

  return {
    currentFloorEth,
    documentedPeakFloorEth,
    lifetimeVolumeEth,
    volume24hEth,
    volumeSource: live?.volumeSource || item.totalVolumeSource || null,
    volumeCurrency: live?.volumeCurrency || null,
    peakMeets,
    volumeMeets,
    qualifiesHistoricalRule,
  };
}

/* Why a collection sits in the state it does, in words rather than a colour. */
export function qualificationLabel(metrics) {
  if (metrics.qualifiesHistoricalRule === 'qualified') {
    return `Qualified · peak ${metrics.documentedPeakFloorEth} ETH, lifetime volume verified`;
  }
  if (metrics.qualifiesHistoricalRule === 'excluded') {
    return metrics.peakMeets === false
      ? `Below the ${HISTORICAL_RULE.peakFloorEth} ETH peak-floor condition`
      : `Below the ${HISTORICAL_RULE.lifetimeVolumeEth} ETH lifetime-volume condition`;
  }
  if (metrics.peakMeets === true) {
    return 'Peak floor confirmed · lifetime volume not published by OpenSea';
  }
  return 'Peak floor not sourced to a single figure · qualification pending';
}
