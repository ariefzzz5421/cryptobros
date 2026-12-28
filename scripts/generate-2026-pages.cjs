/* Regenerate 2026-memecoins/{id}/index.html from sourced event research. */

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');

const events = [
  {
    id: 'the-white-whale',
    name: 'The White Whale',
    symbol: 'WHITEWHALE',
    chain: 'Solana',
    cohort: 'Prior launch · crossed in 2026',
    launchAt: '2025-10-13',
    crossedAt: '2026-01-07',
    peak: '$200M',
    logo: '/assets/img/coins/the-white-whale.jpg',
    creator: 'Anonymous original deployer; later community takeover',
    contract: 'a3W4qutoEJA4232T2gwZUfgYJTetr96pU4SJMwppump',
    explorer: 'https://solscan.io/token/a3W4qutoEJA4232T2gwZUfgYJTetr96pU4SJMwppump',
    narrative: 'Community-takeover revival',
    thesis: 'The event shows that attention can reprice an older launch when a community gives it a new identity. It does not prove that community takeovers are repeatable or liquid.',
    reason: 'The sourced crossing followed a fast speculative repricing and renewed community attention. Crypto Briefing documented the $100M event and 50x gains; that timing is evidence of correlation, not a single proven cause.',
    success: {
      claim: "Success here is a second life: an October 2025 launch that the market had largely forgotten was repriced to $100M three months later by its own holders.",
      markers: [
        "Documented $100M market-cap crossing on January 7, 2026.",
        "Crypto Briefing recorded roughly 50x gains around the threshold event.",
        "Survived the handover from an absent deployer to a community-run project.",
        "The counterweight: a quoted market cap is not exit capacity, and no verified issuer stands behind it.",
      ],
    },
    factors: [
      { label: "Attention can reprice an old launch", detail: "The token launched in October 2025; the documented crossing came on January 7, 2026, so the event was a repricing rather than a launch." },
      { label: "Community takeover as the story", detail: "After the original anonymous deployer stepped back the project ran as a community takeover, which became the narrative buyers traded." },
      { label: "Speed of the move", detail: "Crypto Briefing documented roughly 50x gains around the $100M event — a compressed move, not an accumulation." },
      { label: "Attribution stays qualified", detail: "No verified issuer is claimed, so the record separates the public narrative from proof of control." },
    ],
    triggers: [
      { d: "2025-10-13", t: "The White Whale launches on Solana under an anonymous deployer." },
      { d: "2026-01", t: "Renewed community attention reframes the token as a community-owned asset." },
      { d: "2026-01-07", t: "Documented $100M market-cap crossing; Crypto Briefing reports roughly 50x gains around the event." },
    ],
    article: [
      'The White Whale launched on Solana in October 2025. It belongs in this register because the documented $100M market-cap crossing happened on January 7, 2026—not because it was a new 2026 launch.',
      'Its market path was led by culture and community ownership rather than a product release. The original deployer remained anonymous and the project later operated as a community takeover, so issuer attribution stays qualified.',
      'The important research signal is the gap between launch and breakout. An older token can return to the market’s attention, but a quoted market cap does not reveal how much liquidity was available to buyers and sellers.',
    ],
    sources: [
      ['CoinGecko market record', 'https://www.coingecko.com/en/coins/the-white-whale'],
      ['Crypto Briefing · $100M event', 'https://cryptobriefing.com/whitewhale-memecoin-hits-100mn-with-50x-gains/'],
      ['Contract explorer', 'https://solscan.io/token/a3W4qutoEJA4232T2gwZUfgYJTetr96pU4SJMwppump'],
      ['X', 'https://x.com/WhiteWhaleMeme'],
    ],
  },
  {
    id: 'nietzschean-penguin',
    name: 'Nietzschean Penguin',
    symbol: 'PENGUIN',
    chain: 'Solana',
    cohort: '2026 launch',
    launchAt: '2026-01-17',
    crossedAt: '2026-01-24',
    peak: '$160M',
    logo: '/assets/img/coins/nietzschean-penguin.png',
    creator: 'Anonymous Pump.fun deployer; community-led token',
    contract: '8Jx8AAHj86wbQgUTjGuj6GTTL5Ps3cqxKRTvpaJApump',
    explorer: 'https://solscan.io/token/8Jx8AAHj86wbQgUTjGuj6GTTL5Ps3cqxKRTvpaJApump',
    narrative: 'Viral image meme meets anti-herd philosophy',
    thesis: 'PENGUIN converted a broadly understood visual meme into a liquid ticker during a concentrated attention window. The narrative was instantly legible, but the attention cycle was exceptionally fast.',
    reason: 'The crossing coincided with a viral social-media wave and a widely shared White House penguin post. Cointelegraph reported a market cap above $136M and $244M in 24-hour volume; the higher peak in this record comes from the linked market-history sources.',
    success: {
      claim: "Success here is reach per day alive: a January launch turned an image into a nine-figure ticker inside a week.",
      markers: [
        "Crossed $100M seven days after launching on Pump.fun.",
        "Cointelegraph documented a market cap above $136M against $244M of 24-hour volume.",
        "Carried by a meme legible without explanation, amplified through a White House social post.",
        "The counterweight: turnover larger than market cap is a crowd passing through, not holders arriving.",
      ],
    },
    factors: [
      { label: "An instantly legible image", detail: "A lone penguin walking away from its colony needed no explanation, so the story travelled faster than the contract." },
      { label: "A borrowed philosophical frame", detail: "Communities read the clip as a symbol of individualism, which gave the ticker a meaning beyond the picture." },
      { label: "Amplification from an unexpected account", detail: "A penguin image shared through a White House social account pushed the meme far outside crypto timelines." },
      { label: "A very short attention window", detail: "Cointelegraph recorded a market cap above $136M against $244M of 24-hour volume — turnover on that scale is not accumulation." },
    ],
    triggers: [
      { d: "2026-01-17", t: "Nietzschean Penguin launches on Pump.fun around a viral penguin clip." },
      { d: "2026-01", t: "A penguin image circulated through a White House social account accelerates attention." },
      { d: "2026-01-24", t: "Documented $100M market-cap crossing; Cointelegraph reports a market cap above $136M and $244M in 24-hour volume." },
    ],
    article: [
      'Nietzschean Penguin launched on Pump.fun in January 2026 around a viral clip of a lone penguin walking away from its colony. Online communities reframed the image as a symbol of individualism, which gave the token a clear story before most buyers ever saw its contract.',
      'Attention accelerated after a penguin image was shared through a White House social account. Public reporting recorded a sharp move in both market cap and trading volume, while exchange listings made the ticker easier to access.',
      'No single verified issuer account was found. The research therefore treats PENGUIN as a community-led market event and separates the public narrative from proof of who deployed or controlled the contract.',
    ],
    sources: [
      ['CoinGecko market record', 'https://www.coingecko.com/en/coins/nietzschean-penguin'],
      ['Cointelegraph · breakout report', 'https://cointelegraph.com/news/penguin-memecoin-surge-564-white-house'],
      ['CoinMarketCap Academy · breakout', 'https://coinmarketcap.com/academy/article/meme-coin-news-meme-coin-volumes-hit-2026-high-as-penguin-meme-sparks-breakout-and-more'],
      ['Contract explorer', 'https://solscan.io/token/8Jx8AAHj86wbQgUTjGuj6GTTL5Ps3cqxKRTvpaJApump'],
    ],
  },
  {
    id: 'the-black-bull',
    name: 'The Black Bull',
    symbol: 'ANSEM',
    chain: 'Solana',
    cohort: '2026 launch',
    launchAt: '2026-06-16',
    crossedAt: '2026-06-29',
    peak: '$185M',
    logo: '/assets/img/coins/the-black-bull.jpg',
    creator: 'Anonymous deployer; community tribute to Ansem',
    contract: '9cRCn9rGT8V2imeM2BaKs13yhMEais3ruM3rPvTGpump',
    explorer: 'https://solscan.io/token/9cRCn9rGT8V2imeM2BaKs13yhMEais3ruM3rPvTGpump',
    narrative: 'Influencer-adjacent community tribute',
    thesis: 'ANSEM shows how a public persona can become a market narrative without proving that the referenced person created the token. That distinction is central to the dossier.',
    reason: 'The crossing coincided with intense community attention around Ansem and rapid Pump.fun distribution. Crypto Times documented the surge and also raised concentration concerns, so momentum and ownership risk must be read together.',
    success: {
      claim: "Success here is distribution speed — a tribute token with no product reached the threshold in under two weeks.",
      markers: [
        "Documented $100M crossing thirteen days after launch.",
        "Pump.fun distribution took it from a niche launch to a widely traded ticker.",
        "A first-in-market exchange listing widened access beyond on-chain venues.",
        "The counterweight: Crypto Times reported concentrated ownership alongside the surge.",
      ],
    },
    factors: [
      { label: "A public persona as the narrative", detail: "The token traded on its association with the trader known as Ansem, without any claim that he issued it." },
      { label: "Launchpad distribution speed", detail: "Pump.fun took the token from a niche launch to a widely discussed ticker in under two weeks." },
      { label: "Exchange access extended the reach", detail: "A first-in-market listing widened the buyer base beyond on-chain traders." },
      { label: "Concentration is the counterweight", detail: "Public reporting raised concerns about concentrated ownership, so the market-cap milestone and exit capacity must be read separately." },
    ],
    triggers: [
      { d: "2026-06-16", t: "The Black Bull appears on Solana as an anonymous community tribute to Ansem." },
      { d: "2026-06", t: "A first-in-market exchange listing extends access beyond on-chain venues." },
      { d: "2026-06-29", t: "Documented $100M crossing; Crypto Times reports the surge alongside concentrated-ownership concerns." },
    ],
    article: [
      'The Black Bull appeared on Solana in June 2026 as a community tribute to the trader known online as Ansem. The deployer was anonymous; linking Ansem’s public X account provides narrative context, not proof that he issued the token.',
      'The token moved from a niche launch into a widely discussed ticker in less than two weeks. That speed made the public identity around the meme more important than a conventional product roadmap.',
      'Public reporting also raised questions about concentrated ownership. A market-cap milestone can be real while the exit capacity available to holders remains much smaller, so the event should not be read as a quality score.',
    ],
    sources: [
      ['CoinGecko market record', 'https://www.coingecko.com/en/coins/the-black-bull'],
      ['Crypto Times · threshold event', 'https://www.cryptotimes.io/2026/06/29/inside-the-ansem-memecoin-surge-community-spirit-or-concentrated-control/'],
      ['MEXC contract listing', 'https://www.mexc.co/en-NG/announcements/article/first-in-market-17827791536536'],
      ['Contract explorer', 'https://solscan.io/token/9cRCn9rGT8V2imeM2BaKs13yhMEais3ruM3rPvTGpump'],
    ],
  },
  {
    id: 'cash-cat',
    name: 'Cash Cat',
    symbol: 'CASHCAT',
    chain: 'Robinhood Chain',
    cohort: '2026 launch',
    launchAt: '2026-07-02',
    crossedAt: '2026-07-08',
    peak: '$156M',
    logo: '/assets/img/coins/cash-cat.jpg',
    creator: 'Anonymous deployer; not affiliated with Robinhood',
    contract: '0x020bfC650A365f8BB26819deAAbF3E21291018b4',
    explorer: 'https://robinhoodchain.blockscout.com/token/0x020bfC650A365f8BB26819deAAbF3E21291018b4',
    narrative: 'First breakout meme on a new chain',
    thesis: 'CASHCAT benefited from first-mover attention on Robinhood Chain and a memorable connection to Robinhood’s early mascot history. The project itself remained independent.',
    reason: 'The crossing arrived during the network’s first speculative activity wave. CoinDesk documented a market value above $100M, strong trading activity, and thin liquidity—evidence that visibility and exit capacity were very different numbers.',
    success: {
      claim: "Success here is a land-grab: being the first memecoin the market noticed on a brand-new chain was worth more than anything about the token itself.",
      markers: [
        "Crossed $100M six days after launching on a chain that was days old.",
        "Documented peak of $156M.",
        "Became the reference memecoin for Robinhood Chain’s opening weeks.",
        "The counterweight: CoinDesk recorded roughly $6.6M of liquidity behind that $100M+ valuation.",
      ],
    },
    factors: [
      { label: "First-mover position on a new chain", detail: "Being the first widely reported memecoin on Robinhood Chain concentrated the network's early speculative attention on one ticker." },
      { label: "A recognisable origin story", detail: "The name referenced an early Robinhood mascot, which made the token memorable without any endorsement from Robinhood." },
      { label: "New trading support", detail: "Fresh venue support arrived while the network was still establishing its identity, so access widened as attention peaked." },
      { label: "Liquidity far below market cap", detail: "CoinDesk documented a value above $100M against roughly $6.6M in liquidity — the gap is the risk." },
    ],
    triggers: [
      { d: "2026-07-02", t: "Cash Cat launches independently on Robinhood Chain shortly after the network opens." },
      { d: "2026-07-08", t: "Documented $100M market-cap crossing." },
      { d: "2026-07-09", t: "CoinDesk reports a market value above $100M alongside roughly $6.6M in liquidity." },
      { d: "2026-07-17", t: "Blockstream Media documents the $156M peak." },
    ],
    article: [
      'Cash Cat launched independently on Robinhood Chain shortly after the network opened. Its name referenced an early Robinhood mascot, but the token was not created or endorsed by Robinhood.',
      'The ticker became the chain’s first widely reported memecoin breakout. Novelty, a recognizable origin story, and new trading support helped concentrate attention while the network itself was still establishing its identity.',
      'CoinDesk reported a market value above $100M alongside roughly $6.6M in liquidity at the time. That gap is the central risk: a large quoted market cap does not mean every holder can exit near the displayed valuation.',
    ],
    sources: [
      ['CoinGecko market record', 'https://www.coingecko.com/en/coins/cash-cat'],
      ['CoinDesk · breakout and liquidity', 'https://www.coindesk.com/tech/2026/07/09/cashcat-trader-turns-usd800-into-over-usd1-million-on-robinhood-s-brand-new-blockchain'],
      ['Blockstream Media · $156M peak', 'https://blockstreammedia.com/2026/07/17/what-is-cashcat-robinhood-chains-memecoin/'],
      ['Contract explorer', 'https://robinhoodchain.blockscout.com/token/0x020bfC650A365f8BB26819deAAbF3E21291018b4'],
    ],
  },
  {
    id: 'troll',
    name: 'TROLL',
    symbol: 'TROLL',
    chain: 'Solana',
    cohort: 'Prior launch · recrossed in 2026',
    launchAt: '2025-04-20',
    crossedAt: '2026-05-10',
    peak: '$100M+ in 2026',
    logo: '/assets/img/coins/troll.png',
    creator: 'Anonymous deployer; community-led token',
    contract: '5UUH9RTDiSpq6HKS6bp4NdU9PNJpXRXuiw6ShBTBhgH2',
    explorer: 'https://solscan.io/token/5UUH9RTDiSpq6HKS6bp4NdU9PNJpXRXuiw6ShBTBhgH2',
    narrative: 'A survivor meme returned above the threshold',
    thesis: 'TROLL is different from a fresh 2026 launch: the market repriced an older, already-proven meme after listings, broader distribution, and renewed Solana meme rotation.',
    reason: 'Phemex documented a 77% one-day move on May 10, 2026, a $100M market-cap recross, and roughly 14,000 new holders in the same week. CoinGecko preserves the token’s earlier 2025 ATH, so the article labels this a recross rather than a first-ever breakout.',
    success: {
      claim: 'Success here is survival: an April 2025 token returned above $100M in a later cycle while much of its launch cohort disappeared.',
      markers: [
        'Phemex documented the May 10, 2026 move above $100M.',
        'The same report recorded roughly 14,000 new holders during the move week.',
        'CoinGecko tracks the market across many venues and preserves the earlier 2025 ATH.',
        'The route explicitly distinguishes a 2026 recross from the token’s first-ever threshold event.',
      ],
    },
    factors: [
      { label: 'Meme survival became the narrative', detail: 'An older token returning with an active market offered a different story from the constant flow of new launches.' },
      { label: 'Listings widened access', detail: 'Centralized and on-chain venues let buyers participate without relying on one DEX pool.' },
      { label: 'Holder growth supported the move', detail: 'Phemex reported about 14,000 new holders during the week of the recross.' },
      { label: 'No fundamental cash flow', detail: 'The token has no protocol revenue; continued value depends on culture, liquidity, and market attention.' },
    ],
    triggers: [
      { d: '2025-04-20', t: 'The principal PumpSwap pair begins trading on Solana.' },
      { d: '2025-08-22', t: 'CoinGecko records the token’s all-time-high price in the earlier cycle.' },
      { d: '2026-05-10', t: 'Phemex documents a 77% daily move, roughly 14,000 new weekly holders, and a recross above $100M.' },
      { d: '2026-06-01', t: 'Phemex publishes its retrospective of the 2026 revival.' },
    ],
    article: [
      'TROLL launched on Solana in April 2025 and had already traded above the threshold in its first cycle. It belongs in the 2026 register because a separate public source documented the token crossing $100M again on May 10, 2026.',
      'The revival combined broader exchange access, renewed rotation into established Solana memes, and visible holder growth. Phemex reported a 77% one-day move and roughly 14,000 new holders in the same week.',
      'That makes TROLL a survivor case, not a clean launch case. CoinGecko’s history keeps the 2025 ATH visible, and the article does not rename the 2026 recross as a first-ever breakout.',
    ],
    sources: [
      ['CoinGecko market record', 'https://www.coingecko.com/en/coins/troll-2'],
      ['Phemex · May 2026 recross', 'https://phemex.com/blogs/what-is-troll-solana-memecoin'],
      ['Site', 'https://trololol.io/'],
      ['X', 'https://x.com/trololol_io'],
      ['Contract explorer', 'https://solscan.io/token/5UUH9RTDiSpq6HKS6bp4NdU9PNJpXRXuiw6ShBTBhgH2'],
    ],
  },
  {
    id: 'official-trump', name: 'Official Trump', symbol: 'TRUMP', chain: 'Solana', cohort: '2025 launch',
    launchAt: '2025-01-17', crossedAt: '2025-01-17', peak: '$14.5B', logo: '/assets/img/coins/trump.png',
    creator: 'CIC Digital LLC / Fight Fight Fight LLC (Trump-affiliated entities)',
    contract: '6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN',
    explorer: 'https://solscan.io/token/6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN',
    narrative: 'A sitting president-elect launched his own ticker',
    thesis: 'TRUMP priced political identity itself: the announcement account was the distribution, and the market treated the token as a collectible tied to the incoming administration.',
    reason: 'The Block documented a market cap near $9B within about three hours of the January 17 announcement; CoinGecko research records a $14.5B peak market cap. Fully diluted figures quoted elsewhere are a different basis and are not used here.',
    success: { claim: 'Success here is raw distribution: no memecoin before it had a head of state as its launch channel.', markers: ['Crossed $100M on launch day, January 17, 2025.', 'Reached roughly $9B market cap within hours (The Block).', 'CoinGecko research records a $14.5B peak market cap.', 'The counterweight: 80% of supply was allocated to affiliated entities, so float and valuation were never the same thing.'] },
    factors: [
      { label: 'The announcement was the marketing', detail: 'Posts on Truth Social and X put the contract in front of a mass audience instantly.' },
      { label: 'Inauguration timing', detail: 'Launching three days before the inauguration concentrated global media attention on one ticker.' },
      { label: 'Small float, huge headline', detail: 'Only 200M of 1B tokens circulated at launch, so price discovery happened on a thin float.' },
      { label: 'Attribution is explicit', detail: 'Affiliated entities CIC Digital and Fight Fight Fight LLC are named, unlike anonymous launches.' },
    ],
    triggers: [
      { d: '2025-01-17', t: 'TRUMP launches on Solana, announced on Truth Social and X; crosses $100M the same day.' },
      { d: '2025-01-18', t: 'The Block reports a market cap near $9B within hours of launch.' },
      { d: '2025-01-19', t: 'CoinGecko records the all-time-high price; peak market cap about $14.5B.' },
    ],
    article: [
      'Official Trump launched on Solana on January 17, 2025, announced by Donald Trump himself days before his inauguration. It crossed $100M the same day and reached a market cap near $9B within hours.',
      'CoinGecko research puts the peak market cap at $14.5B, with a far higher fully diluted valuation because only 200M of the 1B supply circulated at launch. This record uses the circulating figure and flags the basis.',
      'The token is the clearest case of identity as distribution: the issuer, the audience, and the narrative were the same person. It is also a case study in float — headline valuation and exit capacity were very different numbers.',
    ],
    sources: [
      ['CoinGecko market record', 'https://www.coingecko.com/en/coins/official-trump'],
      ['The Block · $9B within hours', 'https://www.theblock.co/news/ecosystems/2025-01-18-trump-posts-send-official-trump-memecoin-to-9-billion-market-cap-335528'],
      ['CoinGecko research · $14.5B peak', 'https://www.coingecko.com/research/publications/bobbys-crypto-aggregate-2025-01'],
      ['Contract explorer', 'https://solscan.io/token/6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN'],
    ],
  },
  {
    id: 'melania-meme', name: 'Melania Meme', symbol: 'MELANIA', chain: 'Solana', cohort: '2025 launch',
    launchAt: '2025-01-19', crossedAt: '2025-01-19', peak: '$2.2B', logo: 'https://coin-images.coingecko.com/coins/images/53775/large/melania-meme.png',
    creator: 'Melania Trump / MKT World LLC',
    contract: 'FUAfBo2jgks6gB4Z4LfZkqSZgzNucisEHqnNebaRxM1P',
    explorer: 'https://solscan.io/token/FUAfBo2jgks6gB4Z4LfZkqSZgzNucisEHqnNebaRxM1P',
    narrative: 'The second presidential-family ticker in 48 hours',
    thesis: 'MELANIA showed the TRUMP playbook could be repeated by association alone — and that the second launch cannibalised the first.',
    reason: 'Cointelegraph documented the token reaching multi-billion fully diluted value within two hours of the January 19 announcement. This record uses the reported ~$2.2B circulating peak and flags that launch-day reports mixed the two bases.',
    success: { claim: 'Success here is borrowed distribution: a surname and a post were enough for a nine-figure market in hours.', markers: ['Crossed $100M on launch day, January 19, 2025.', 'Reported circulating peak around $2.2B.', 'Its launch knocked roughly 40% off TRUMP the same weekend.', 'The counterweight: peak figures in launch coverage mixed circulating cap and FDV.'] },
    factors: [
      { label: 'Association as narrative', detail: 'The token traded on proximity to the TRUMP launch two days earlier.' },
      { label: 'Inauguration-week attention', detail: 'Global media was already watching presidential memecoins when MELANIA appeared.' },
      { label: 'Basis confusion', detail: 'Reports quoted $6B+ fully diluted value beside ~$2.2B circulating cap; the record separates them.' },
      { label: 'Cannibalisation', detail: 'Liquidity rotated from TRUMP into MELANIA within the same weekend.' },
    ],
    triggers: [
      { d: '2025-01-19', t: 'MELANIA launches on Solana, announced by Melania Trump; crosses $100M within hours.' },
      { d: '2025-01-19', t: 'Cointelegraph documents multi-billion fully diluted value under two hours after launch.' },
      { d: '2025-01-20', t: 'Inauguration day; price remains near its all-time high before retracing.' },
    ],
    article: [
      'Melania Meme launched on Solana on January 19, 2025, two days after Official Trump and one day before the inauguration. It crossed $100M within hours.',
      'Launch coverage quoted figures from about $2.2B circulating market cap to over $6B fully diluted value. This record uses the circulating peak and names the basis instead of blending them.',
      'MELANIA is the repeatability test of the presidential ticker: the second launch worked, but it pulled liquidity directly out of the first.',
    ],
    sources: [
      ['CoinGecko market record', 'https://www.coingecko.com/en/coins/melania-meme'],
      ['Cointelegraph · launch-day surge', 'https://cointelegraph.com/news/melania-trump-memecoin-launches-notches-4-b-market-cap'],
      ['CoinPaprika · ATH record', 'https://Coinpaprika.com/coin/melania-melania-meme'],
      ['Contract explorer', 'https://solscan.io/token/FUAfBo2jgks6gB4Z4LfZkqSZgzNucisEHqnNebaRxM1P'],
    ],
  },
  {
    id: 'vine', name: 'Vine Coin', symbol: 'VINE', chain: 'Solana', cohort: '2025 launch',
    launchAt: '2025-01-23', crossedAt: '2025-01-23', peak: '$470M', logo: 'https://coin-images.coingecko.com/coins/images/53859/large/vine.jpg',
    creator: 'Rus Yusupov, Vine co-founder',
    contract: '6AJcP7wuLwmRYLBNbi825wgguaPsWzPBEHcHndpRpump',
    explorer: 'https://solscan.io/token/6AJcP7wuLwmRYLBNbi825wgguaPsWzPBEHcHndpRpump',
    narrative: 'Nostalgia for a dead platform, issued by its co-founder',
    thesis: 'VINE priced a revival that had not happened: a beloved brand, its co-founder, and speculation that Elon Musk might bring Vine back.',
    reason: 'HTX’s 2025 memecoin ranking records a January 23 creation and a peak market cap in the hundreds of millions; the $470M figure here is the CoinGecko ATH price against the 1B supply, and some trackers recorded higher intraday prints.',
    success: { claim: 'Success here is brand resurrection as a ticker: a shut-down app out-traded most live products for a weekend.', markers: ['Crossed $100M on launch day, January 23, 2025.', 'All-time-high price January 26, 2025 (CoinGecko).', 'Issued and publicly verified by Vine co-founder Rus Yusupov.', 'The counterweight: the revival being priced was speculation, not a product.'] },
    factors: [
      { label: 'A brand people already loved', detail: 'Vine’s six-second format left a large nostalgic audience with no token to buy until this launch.' },
      { label: 'Founder verification', detail: 'Yusupov publicly confirmed the token, separating it from impersonator launches.' },
      { label: 'Revival speculation', detail: 'Musk comments about bringing Vine back turned nostalgia into a trade.' },
      { label: 'Pump.fun speed', detail: 'The launchpad took it from creation to $100M inside a day.' },
    ],
    triggers: [
      { d: '2025-01-23', t: 'VINE launches on Pump.fun; Rus Yusupov verifies it publicly and it crosses $100M the same day.' },
      { d: '2025-01-26', t: 'CoinGecko records the all-time-high price.' },
    ],
    article: [
      'Vine Coin launched on Pump.fun on January 23, 2025, issued by Vine co-founder Rus Yusupov amid speculation that Elon Musk might revive the video app. It crossed $100M the same day.',
      'The peak in this record, about $470M, is the CoinGecko all-time-high price against the 1B supply; some trackers recorded higher intraday prints, so the basis is stated rather than blended.',
      'VINE is a nostalgia trade with a verified issuer: the asset being priced was a memory and a possible revival, not a running product.',
    ],
    sources: [
      ['CoinGecko market record', 'https://www.coingecko.com/en/coins/vine'],
      ['HTX · 2025 memecoin rankings', 'https://www.htx.com/news/2025-meme-coin-rankings-from-banger-to-trash-QRwkzHq2/'],
      ['CoinMarketCap · market record', 'https://coinmarketcap.com/currencies/vine-coin/'],
      ['Contract explorer', 'https://solscan.io/token/6AJcP7wuLwmRYLBNbi825wgguaPsWzPBEHcHndpRpump'],
    ],
  },
  {
    id: 'libra', name: 'Libra', symbol: 'LIBRA', chain: 'Solana', cohort: '2025 launch',
    launchAt: '2025-02-14', crossedAt: '2025-02-14', peak: '$4.56B', logo: 'https://coin-images.coingecko.com/coins/images/54433/large/libra-logo.png',
    creator: 'Kelsier Ventures (Hayden Davis); promoted by Javier Milei',
    contract: 'Bo9jh3wsmcC2AjakLWzNmKJ3SgtZmXEcSaW7L2FAvUsU',
    explorer: 'https://solscan.io/token/Bo9jh3wsmcC2AjakLWzNmKJ3SgtZmXEcSaW7L2FAvUsU',
    narrative: 'A presidential post, a $4.5B peak, and a collapse in hours',
    thesis: 'LIBRA is the cautionary record in this register: endorsement-scale distribution meeting insider-controlled supply.',
    reason: 'CoinDesk documented a market cap as high as $4.5B on February 14 followed by a fall of more than 80% within hours as insiders cashed out; TRM Labs tracked the launch wallets and contract.',
    success: { claim: 'This is not a winner case; it is included because the threshold event is documented and its failure mode matters.', markers: ['Crossed $100M and peaked near $4.56B on launch day, February 14, 2025.', 'Lost most of its value within hours (CoinDesk, TRM Labs).', 'Promoted in a since-deleted post by Argentine president Javier Milei.', 'Insider-linked wallets extracted over $100M according to on-chain analysts.'] },
    factors: [
      { label: 'Endorsement distribution', detail: 'A presidential post with the contract address created instant global demand.' },
      { label: 'Concentrated supply', detail: 'Analysts found most supply unlocked and insider-controlled from the start.' },
      { label: 'Speed of extraction', detail: 'Liquidity was removed within hours of the peak, before most buyers could exit.' },
      { label: 'Attribution after the fact', detail: 'Kelsier Ventures and Hayden Davis were identified through reporting and on-chain tracking.' },
    ],
    triggers: [
      { d: '2025-02-14', t: 'LIBRA launches on Solana; Javier Milei promotes it in a post that is later deleted. Peak near $4.56B the same day.' },
      { d: '2025-02-14', t: 'Insider-linked wallets cash out; the token loses most of its value within hours.' },
      { d: '2025-02-17', t: 'TRM Labs publishes its tracking of the launch and consolidation wallets.' },
    ],
    article: [
      'Libra launched on Solana on February 14, 2025 and was promoted by Argentine president Javier Milei in a post he later deleted. It peaked near $4.56B the same day.',
      'Within hours, insider-linked wallets extracted over $100M and the token lost most of its value. CoinDesk and TRM Labs documented the launch, the contract, and the cash-out trail.',
      'LIBRA stays in this register as the documented downside of endorsement distribution: the same mechanism that creates a $100M market in minutes can remove it just as fast.',
    ],
    sources: [
      ['CoinGecko market record', 'https://www.coingecko.com/en/coins/libra-5'],
      ['CoinDesk · LIBRA fiasco', 'https://www.coindesk.com/business/2025/02/18/will-argentina-president-milei-s-crypto-fisco-be-a-deathblow-for-memecoin-craze?rand=6792'],
      ['TRM Labs · launch tracking', 'https://www.trmlabs.com/resources/blog/the-libra-affair-tracking-the-memecoin-that-launched-a-scandal-in-argentina'],
      ['Contract explorer', 'https://solscan.io/token/Bo9jh3wsmcC2AjakLWzNmKJ3SgtZmXEcSaW7L2FAvUsU'],
    ],
  },
  {
    id: 'mubarak', name: 'Mubarak', symbol: 'MUBARAK', chain: 'BNB Chain', cohort: '2025 launch',
    launchAt: '2025-03-14', crossedAt: '2025-03-15', peak: '$211M', logo: 'https://coin-images.coingecko.com/coins/images/54857/large/DKjv3dc6_400x400.jpg',
    creator: 'Anonymous Four.meme deployer; community-led token',
    contract: '0x5c85d6c6825ab4032337f11ee92a72df936b46f6',
    explorer: 'https://bscscan.com/token/0x5c85d6c6825ab4032337f11ee92a72df936b46f6',
    narrative: 'One BNB from CZ repriced a launchpad token',
    thesis: 'MUBARAK shows how a tiny, public purchase by a famous founder can act as a coordination signal for an entire chain’s memecoin rotation.',
    reason: 'Coinspeaker documented the surge after CZ bought about $600 of MUBARAK; GlobeNewswire records market cap jumping to about $140M after the March 15 purchase, with the ATH near $211M on March 17.',
    success: { claim: 'Success here is signal leverage: a $600 purchase moved a market past $100M.', markers: ['Launched on Four.meme in March 2025.', 'Crossed $100M after CZ’s public 1 BNB purchase on March 15, 2025.', 'All-time-high price March 17, 2025, near $211M market cap.', 'The counterweight: the signal was attention, not endorsement of the token.'] },
    factors: [
      { label: 'A public founder purchase', detail: 'CZ buying 1 BNB worth was small in size and enormous as a signal.' },
      { label: 'BNB Chain rotation', detail: 'The token rode an aggressive push for memecoin activity on BNB Chain.' },
      { label: 'Launchpad distribution', detail: 'Four.meme gave the token instant tradability and visibility.' },
      { label: 'Listing follow-through', detail: 'Binance Alpha and later spot listing widened access after the breakout.' },
    ],
    triggers: [
      { d: '2025-03-14', t: 'MUBARAK launches on Four.meme (BNB Chain).' },
      { d: '2025-03-15', t: 'CZ publicly buys 1 BNB worth; reported market cap jumps to about $140M, crossing $100M.' },
      { d: '2025-03-17', t: 'CoinGecko records the all-time-high price, near $211M market cap.' },
    ],
    article: [
      'Mubarak launched on Four.meme on BNB Chain in March 2025, themed around Abu Dhabi’s investment in Binance. It crossed $100M after Binance founder CZ publicly bought 1 BNB worth on March 15.',
      'Reported market cap jumped to about $140M after that purchase and peaked near $211M at the March 17 all-time-high price.',
      'The record is a signal-leverage case: the purchase was tiny, but in a market hunting for coordination cues it repriced the token and the chain’s whole memecoin rotation.',
    ],
    sources: [
      ['CoinGecko market record', 'https://www.coingecko.com/en/coins/mubarak'],
      ['Coinspeaker · CZ purchase surge', 'https://www.coinspeaker.com/auto-binance-based-mubarak-meme-coin-soars-325-after-changpeng-zhao-purchase/'],
      ['GlobeNewswire · $140M after CZ buy', 'https://rss.globenewswire.com/news-release/2025/03/20/3046142/0/en/mubarak-and-mubarakah-now-available-for-trading-on-bydfi.html'],
      ['Contract explorer', 'https://bscscan.com/token/0x5c85d6c6825ab4032337f11ee92a72df936b46f6'],
    ],
  },
  {
    id: 'useless-coin', name: 'Useless Coin', symbol: 'USELESS', chain: 'Solana', cohort: '2025 launch',
    launchAt: '2025-05-10', crossedAt: '2025-06-15', peak: '$435M', logo: 'https://coin-images.coingecko.com/coins/images/55684/large/coingeckoupdate.png',
    creator: 'Anonymous LetsBONK.fun deployer; community-led token',
    contract: 'Dz9mQ9NzkBcCsuGPFJ3r1bS4wgqKMHBPiVuniW8Mbonk',
    explorer: 'https://solscan.io/token/Dz9mQ9NzkBcCsuGPFJ3r1bS4wgqKMHBPiVuniW8Mbonk',
    narrative: 'No utility, stated plainly, as the whole pitch',
    thesis: 'USELESS turned the absence of a roadmap into the narrative itself, and the market rewarded the honesty of the joke.',
    reason: 'BeInCrypto documented the first move above $100M ($101.9M) on June 15, 2025 after a quadruple-digit rally from early June; CoinDesk profiled the cult following days later. Peak is the CoinGecko ATH price against the ~1B supply.',
    success: { claim: 'Success here is narrative purity: the token promised nothing and the market priced exactly that.', markers: ['Launched May 10, 2025 via LetsBONK.fun.', 'Documented $100M crossing on June 15, 2025 (BeInCrypto).', 'All-time-high price October 14, 2025, near $435M market cap.', 'The counterweight: a joke narrative has no floor when attention rotates.'] },
    factors: [
      { label: 'The joke was the product', detail: 'No utility, no roadmap, no whitepaper — stated upfront, so there was nothing to disappoint.' },
      { label: 'BONK ecosystem distribution', detail: 'LetsBONK.fun launch plus BONK-community attention gave it a ready audience.' },
      { label: 'A visible champion', detail: 'Large holders publicly backing the token coordinated the June rally.' },
      { label: 'Survived its first drawdown', detail: 'The June crossing held through later volatility to a higher October peak.' },
    ],
    triggers: [
      { d: '2025-05-10', t: 'USELESS launches via LetsBONK.fun on Solana.' },
      { d: '2025-06-15', t: 'BeInCrypto documents the first move above $100M market cap ($101.9M).' },
      { d: '2025-10-14', t: 'CoinGecko records the all-time-high price, near $435M market cap.' },
    ],
    article: [
      'Useless Coin launched via LetsBONK.fun on May 10, 2025 with no utility, roadmap, or whitepaper — the absence was the pitch. BeInCrypto documented its first move above $100M on June 15, 2025.',
      'CoinDesk profiled the following as a meme cult built on irony, with about 12,000 holders at the crossing. The token later peaked near $435M at its October 2025 all-time-high price.',
      'USELESS is the narrative-purity case in this register: when every token claims utility, the one that claims none becomes the memorable ticker.',
    ],
    sources: [
      ['CoinGecko market record', 'https://www.coingecko.com/en/coins/useless-3'],
      ['BeInCrypto · $100M crossing', 'https://beincrypto.com/useless-coin-memecoin-solana-letsbonk/'],
      ['CoinDesk · meme cult profile', 'https://www.coindesk.com/markets/2025/06/18/token-that-s-literally-useless-is-crypto-s-latest-meme-cult'],
      ['Contract explorer', 'https://solscan.io/token/Dz9mQ9NzkBcCsuGPFJ3r1bS4wgqKMHBPiVuniW8Mbonk'],
    ],
  },

  {
    id: 'test', name: 'Test', symbol: 'TST', chain: 'BNB Chain', cohort: '2025 launch',
    launchAt: '2025-02-05', crossedAt: '2025-02-09', peak: '$490M', logo: 'https://coin-images.coingecko.com/coins/images/54274/large/Test.png',
    creator: 'BNB Chain team tutorial example; not an official token',
    contract: '0x86bb94ddd16efc8bc58e6b056e8df71d9e666429',
    explorer: 'https://bscscan.com/token/0x86bb94ddd16efc8bc58e6b056e8df71d9e666429',
    narrative: 'A tutorial placeholder the market refused to treat as a test',
    thesis: 'TST priced proximity to Binance itself: a token created to demonstrate Four.meme became valuable because an official tutorial touched it.',
    reason: 'The Block documented the surge past $52M within minutes of CZ addressing it on February 6; the Binance spot listing on February 9 pushed market cap toward $490M at the all-time-high price.',
    success: { claim: 'Success here is accidental distribution: a demo asset acquired a real market through one leaked frame and one disclaimer post.', markers: ['Created for a BNB Chain Four.meme tutorial video, February 2025.', 'The Block documented $52M+ market cap on February 6, 2025.', 'Binance listed TST on February 9, 2025; peak near $490M.', 'The counterweight: CZ stated repeatedly it was never meant to trade.'] },
    factors: [{'label': 'An official tutorial leaked it', 'detail': 'A single frame revealed the token name, and traders treated official proximity as a signal.'}, {'label': 'The disclaimer amplified it', 'detail': 'CZ explaining the token publicly put it in front of a far larger audience.'}, {'label': 'Listing follow-through', 'detail': 'Binance spot listing three days later converted attention into deep liquidity.'}, {'label': 'No issuer to sell the story', 'detail': 'With the creator key reportedly deleted, the narrative belonged entirely to the market.'}],
    triggers: [{'d': '2025-02-05', 't': 'BNB Chain publishes the Four.meme tutorial using TST as the example token.'}, {'d': '2025-02-06', 't': 'CZ clarifies TST is only a test token; The Block records a $52M+ market cap.'}, {'d': '2025-02-09', 't': 'Binance lists TST; market cap peaks near $490M at the all-time-high price.'}],
    article: ['Test (TST) was created as the example token in a BNB Chain tutorial video showing how to launch on Four.meme. A visible frame revealed the token, and traders began buying it in February 2025.', 'CZ publicly clarified that TST was not official and never meant to trade, which amplified attention instead of ending it. Binance listed the token on February 9, 2025, and market cap peaked near $490M.', 'TST is the accidental-launch case in this register: distribution came from an educational video and a disclaimer, not from a team or a roadmap.'],
    sources: [['CoinGecko market record', 'https://www.coingecko.com/en/coins/test-3'], ['The Block · tutorial token surge', 'https://www.theblock.co/news/business/2025-02-06-bnb-chain-test-memecoin-tst-surged-cz-339228'], ['Coinspeaker · CZ explanation', 'https://www.coinspeaker.com/binance-founder-cz-explains-how-a-test-token-from-bnb-chain-tutorial-rose-to-41m-valuation/'], ['Contract explorer', 'https://bscscan.com/token/0x86bb94ddd16efc8bc58e6b056e8df71d9e666429']],
  },
  {
    id: 'czs-dog', name: "CZ's Dog", symbol: 'BROCCOLI', chain: 'BNB Chain', cohort: '2025 launch',
    launchAt: '2025-02-13', crossedAt: '2025-02-14', peak: '$254M', logo: 'https://coin-images.coingecko.com/coins/images/54400/large/broccoli.jpg',
    creator: 'Anonymous community deployer; not created by CZ',
    contract: '0x6d5ad1592ed9d6d1df9b93c793ab759573ed6714',
    explorer: 'https://bscscan.com/token/0x6d5ad1592ed9d6d1df9b93c793ab759573ed6714',
    narrative: "A founder's dog name became a ticker within hours",
    thesis: 'BROCCOLI priced a single personal detail: CZ revealing his dog was named Broccoli was enough for the market to mint the asset itself.',
    reason: 'BestChange documented about $151M market cap and $1B volume on the first day, rising to a $254M record as exchanges listed it; CoinGecko records the all-time-high price on February 14, 2025.',
    success: { claim: 'Success here is speed of cultural capture: the community issued the token before any official version could exist.', markers: ['Launched February 13, 2025, the day CZ revealed the name.', 'Reported $151M market cap on day one.', 'Record near $254M; all-time-high price February 14, 2025.', 'The counterweight: dozens of copycat Broccoli tokens split attention and liquidity.'] },
    factors: [{'label': 'A name drop as launch event', 'detail': 'CZ posting the dog’s name and photo created instant, searchable demand.'}, {'label': 'Four.meme speed', 'detail': 'The launchpad let the community token exist within hours of the post.'}, {'label': 'Exchange listings followed', 'detail': 'Bitget and Gate listings arrived the next day, widening access.'}, {'label': 'Copycat fragmentation', 'detail': 'Many rival Broccoli contracts competed, making contract verification essential.'}],
    triggers: [{'d': '2025-02-13', 't': 'CZ reveals his dog is named Broccoli; community tokens launch on Four.meme the same day.'}, {'d': '2025-02-14', 't': 'CoinGecko records the all-time-high price; reported market cap reaches a $254M record.'}],
    article: ['CZ’s Dog (BROCCOLI) launched on BNB Chain on February 13, 2025, hours after Binance founder CZ revealed his Belgian Malinois was named Broccoli. CZ did not create or endorse the token.', 'Reported market cap reached about $151M on the first day and a $254M record as centralized exchanges listed it, with the all-time-high price on February 14.', 'The record shows how fast a personal detail becomes a market on a launchpad chain — and why the exact contract matters when copycats multiply.'],
    sources: [['CoinGecko market record', 'https://www.coingecko.com/en/coins/czs-dog'], ['BestChange · $254M record', 'https://www.bestchange.com/blog/broccoli-mem-token'], ['Gate · BROCCOLI research', 'https://www.gate.com/crypto-wiki/article/is-cz-s-dog-broccoli-a-good-investment-a-comprehensive-analysis-of-meme-coin-viability-and-risk-assessment-in-the-cryptocurrency-market-20251221'], ['Contract explorer', 'https://bscscan.com/token/0x6d5ad1592ed9d6d1df9b93c793ab759573ed6714']],
  },
  {
    id: 'binance-life', name: 'Binance Life', symbol: '币安人生', chain: 'BNB Chain', cohort: '2025 launch',
    launchAt: '2025-10-04', crossedAt: '2025-10-07', peak: '$524M', logo: 'https://coin-images.coingecko.com/coins/images/69848/large/%E5%B8%81%E5%AE%89%E4%BA%BA%E7%94%9F.png',
    creator: 'Anonymous Four.meme deployer; community-led token',
    contract: '0x924fa68a0fc644485b8df8abfa0a41c2e7744444',
    explorer: 'https://bscscan.com/token/0x924fa68a0fc644485b8df8abfa0a41c2e7744444',
    narrative: 'A Mandarin ticker for life inside the Binance ecosystem',
    thesis: 'Binance Life priced belonging: a Chinese-language meme about living the Binance life, amplified by replies from both co-founders.',
    reason: 'DL News records a $50M market value by October 6 and an all-time high near $524M two days later; BeInCrypto documented the move above $500M and the Binance Alpha listing in the same window.',
    success: { claim: 'Success here is language-market fit: the first Mandarin-named memecoin to reach this scale on BNB Chain.', markers: ['Launched October 4, 2025 via Four.meme.', 'DL News: $50M by October 6, near $524M at the October 8 high.', 'Boosted by public replies from Yi He and CZ.', 'The counterweight: it shed about 65% within a day of the peak.'] },
    factors: [{'label': 'A phrase the community already used', 'detail': '“Binance Life” was an existing in-joke, so the ticker needed no explanation.'}, {'label': 'Co-founder replies as signal', 'detail': 'Yi He’s blessing and CZ’s reply were read as tacit approval.'}, {'label': 'Alpha listing follow-through', 'detail': 'Binance Alpha listing widened access during the steepest part of the move.'}, {'label': 'BNB Chain meme season', 'detail': 'The token rode a broad October rotation into BNB Chain memecoins.'}],
    triggers: [{'d': '2025-10-04', 't': 'Binance Life launches via Four.meme; Yi He replies “May you enjoy Binance Life.”'}, {'d': '2025-10-06', 't': 'DL News records a $50M market value; CZ replies to the meme publicly.'}, {'d': '2025-10-08', 't': 'Market value peaks near $524M after the Binance Alpha listing window.'}],
    article: ['Binance Life (币安人生) launched via Four.meme on October 4, 2025, named for the in-joke about living life inside the Binance ecosystem. Public replies from Yi He and CZ amplified it within days.', 'DL News records a $50M market value by October 6 and an all-time high near $524M two days later, after a Binance Alpha listing. The $100M crossing is dated to that October 7 listing window.', 'It is the language-market case in this register: a Mandarin ticker, an existing community phrase, and founder attention combined into a half-billion-dollar market in four days.'],
    sources: [['CoinGecko market record', 'https://www.coingecko.com/en/coins/bianrensheng'], ['DL News · $524M peak', 'https://www.dlnews.com/articles/defi/binance-life-memecoin-mints-millionaires-after-boost-from-cz-and-yi-he/'], ['BeInCrypto · $500M surge', 'https://beincrypto.com/binance-life-meme-coin-surges-bnb-meme-season/'], ['Contract explorer', 'https://bscscan.com/token/0x924fa68a0fc644485b8df8abfa0a41c2e7744444']],
  },
];

/* Historical 2020-2024 records: compact sourced rows expanded into the same
   dossier template. Notes state bounded crossing dates honestly; no exact
   first-$100M date is invented where public series are unavailable. */
const historical = [
  { id:"shiba-inu", name:"Shiba Inu", symbol:"SHIB", chain:"Ethereum", cohort:"2020 launch", launchAt:"2020-08-01", crossedAt:"2021-05-10", crossedExact:false, peak:"$41.00B", logo:"https://coin-images.coingecko.com/coins/images/11939/large/shiba.png", creator:"Ryoshi (pseudonymous)", contract:"0x95aD61b0a150d79219dCF64E1E6Cc01f0B64C4cE", explorer:"https://etherscan.io/token/0x95aD61b0a150d79219dCF64E1E6Cc01f0B64C4cE", note:"Launched August 2020; already reported near $14B by May 10, 2021, so the exact first $100M date is unavailable. Peak market cap reports range $41-51B by basis; $41B is used and not blended. Peak FDV is derived on the post-burn total supply.", sources:[["Bitcoin.com · launch/ATH/burn", "https://www.bitcoin.com/price/shiba-inu/"], ["Memecoin Wiki · peak/Ryoshi", "https://memecoin.wiki/wiki/shiba_inu"]] },
  { id:"hoge-finance", name:"Hoge Finance", symbol:"HOGE", chain:"Ethereum", cohort:"2021 launch", launchAt:"2021-02-07", crossedAt:"2021-03-15", crossedExact:false, peak:"$366M", logo:"https://coin-images.coingecko.com/coins/images/14360/large/hoge.jpg", creator:"Anonymous fair launch", contract:"0xfad45e47083e4607302aa43c65fb3106f1cd7607", explorer:"https://etherscan.io/token/0xfad45e47083e4607302aa43c65fb3106f1cd7607", note:"Fair-launched February 7, 2021 with half the 1T max supply burned. By the March 15 ATH the derived circulating value was above $100M; exact first crossing unavailable. Peak MCap is ATH x current circulating supply, derived.", sources:[["The Block · launch/supply/ATH", "https://www.theblock.co/price/hoge-finance"], ["CoinDesk · contract/launch", "https://www.coindesk.com/price/hoge"]] },
  { id:"akita-inu", name:"Akita Inu", symbol:"AKITA", chain:"Ethereum", cohort:"2021 launch", launchAt:"2021-02-01", crossedAt:"2021-05-10", crossedExact:false, peak:"$2.68B", logo:"https://coin-images.coingecko.com/coins/images/14115/large/akita.png", creator:"Anonymous", contract:"0x3301ee63fb29f863f2333bd4466acb46cd8323e6", explorer:"https://etherscan.io/token/0x3301ee63fb29f863f2333bd4466acb46cd8323e6", note:"Launched February 1, 2021; above $100M by its May 10, 2021 ATH, exact first crossing unavailable. A second tracker prints a slightly higher ATH on May 11; the CoinGecko print is used and the conflict is flagged.", sources:[["Phemex · launch/supply/contract", "https://phemex.com/academy/what-is-akita-inu-akita-token"], ["CoinMarketCap · launch/supply", "https://coinmarketcap.com/currencies/akita-dao/"]] },
  { id:"kishu-inu", name:"Kishu Inu", symbol:"KISHU", chain:"Ethereum", cohort:"2021 launch", launchAt:"2021-04-17", crossedAt:"2021-05-14", crossedExact:false, peak:"$1.69B", logo:"https://coin-images.coingecko.com/coins/images/14890/large/uVLzCoP.png", creator:"Anonymous group", contract:"0xA2b4C0Af19cC16a6CfAcCe81F192B024d625817D", explorer:"https://etherscan.io/token/0xA2b4C0Af19cC16a6CfAcCe81F192B024d625817D", note:"Launched April 17, 2021 and above $100M by its May 14 ATH; exact first crossing unavailable. The project whitepaper claimed above $2B, which conflicts with the derived figure and is not used.", sources:[["Motley Fool · launch/claim", "https://www.fool.com/terms/k/kishu-inu/"], ["Whitepaper · launch/max supply", "https://resources.cryptocompare.com/asset-management/271/1666019232651.pdf"]] },
  { id:"samoyedcoin", name:"Samoyedcoin", symbol:"SAMO", chain:"Solana", cohort:"2021 launch", launchAt:"2021-04-01", crossedAt:"2021-10-28", crossedExact:false, peak:"$1.36B", logo:"https://coin-images.coingecko.com/coins/images/15051/large/IXeEj5e.png", creator:"Unnamed Solana-ecosystem founders", contract:"7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU", explorer:"https://solscan.io/token/7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU", note:"Launched April 2021 (exact day unavailable) and above $100M by its October 28, 2021 ATH. Supply was later burned from 14B toward 4.746B max, so Peak FDV on current total supply is a derived basis, not the 2021 circulating peak.", sources:[["Samoyedcoin · launch/burns", "https://www.samoyedcoin.com/"], ["CoinCodex · ATH/supply", "https://coincodex.com/crypto/samoyedcoin/"]] },
  { id:"dogelon-mars", name:"Dogelon Mars", symbol:"ELON", chain:"Ethereum", cohort:"2021 launch", launchAt:"2021-04-23", crossedAt:"2021-10-30", crossedExact:false, peak:"$2.59B", logo:"https://coin-images.coingecko.com/coins/images/14962/large/6GxcPRo3_400x400.jpg", creator:"Anonymous team", contract:"0x761D38e5ddf6ccf6Cf7c55759d5210750B5D60F3", explorer:"https://etherscan.io/token/0x761D38e5ddf6ccf6Cf7c55759d5210750B5D60F3", note:"Launched April 23, 2021; reported above $800M at peak and above $100M by its October 30 ATH, exact first crossing unavailable.", sources:[["Bitcoin.com · launch/ATH/contract", "https://www.bitcoin.com/price/dogelon-mars/"], ["Phemex · supply/ATH", "https://phemex.com/academy/what-is-dogelon-mars-elon-token-guide"]] },
  { id:"catecoin", name:"CateCoin", symbol:"CATE", chain:"BNB Chain", cohort:"2021 launch", launchAt:"2021-05-09", crossedAt:"2021-11-09", crossedExact:false, peak:"$388M", logo:"https://coin-images.coingecko.com/coins/images/15364/large/logo.png", creator:"Anonymous (Cate pseudonym reported)", contract:"0xe4fae3faa8300810c835970b9187c268f55d998f", explorer:"https://bscscan.com/token/0xe4fae3faa8300810c835970b9187c268f55d998f", note:"First tracked May 2021 on BNB Chain; reported ATH market cap $388.3M on November 9, 2021, exact first $100M date unavailable.", sources:[["DefiLlama · ATH/supply/contract", "https://defillama.com/token/CATE"], ["JRPG · ATH market cap", "https://jrpg.com/tokens/catecoin/"]] },
  { id:"saitama-inu", name:"Saitama Inu", symbol:"SAITAMA", chain:"Ethereum", cohort:"2021 launch", launchAt:"2021-05-30", crossedAt:"2021-11-13", crossedExact:false, peak:"$7.50B", logo:"https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0x8B3192f5eEBD8579568A2Ed41E6FEB402f93f73F/logo.png", creator:"Creator unavailable; Russell Armand reported as CEO", contract:"0x8b3192f5eebd8579568a2ed41e6feb402f93f73f", explorer:"https://etherscan.io/token/0x8b3192f5eebd8579568a2ed41e6feb402f93f73f", note:"V1 launched May 30, 2021 and reached an estimated $7.5B in November 2021; exact first $100M date unavailable. No live CoinGecko market id exists for V1, so ATH/supply are the researched record and current data falls back to DEX Screener exact contract.", sources:[["CoinMarketCap · November peak", "https://coinmarketcap.com/currencies/saitama-inu/"], ["CoinDesk · contract/launch", "https://www.coindesk.com/price/saitamav1"]] },
  { id:"baby-doge-coin", name:"Baby Doge Coin", symbol:"BABYDOGE", chain:"BNB Chain", cohort:"2021 launch", launchAt:"2021-06-01", crossedAt:"2021-07-04", crossedExact:false, peak:"$1.20B", logo:"https://coin-images.coingecko.com/coins/images/16125/large/babydoge.jpg", creator:"Anonymous developers", contract:"0xc748673057861a797275CD8A068AbB95A902e8de", explorer:"https://bscscan.com/token/0xc748673057861a797275CD8A068AbB95A902e8de", note:"Launched June 1, 2021; about $200M market cap was reported within three weeks, exact first $100M date unavailable. Peak MCap is ATH x current circulating supply, derived.", sources:[["Nasdaq · $200M in three weeks", "https://www.nasdaq.com/articles/should-you-or-anyone-buy-baby-doge-coin-2021-07-04"], ["Bybit · launch/period high", "https://www.bybits.org/en/price/baby-doge-coin/"]] },
  { id:"floki", name:"Floki", symbol:"FLOKI", chain:"Ethereum", cohort:"2021 launch", launchAt:"2021-07-06", crossedAt:"2021-11-04", crossedExact:false, peak:"$3.33B", logo:"https://coin-images.coingecko.com/coins/images/16746/large/PNG_image.png", creator:"Anonymous/pseudonymous devs; community takeover", contract:"0xcf0c122c6b73ff809c693db761e7baebe62b6a2e", explorer:"https://etherscan.io/token/0xcf0c122c6b73ff809c693db761e7baebe62b6a2e", note:"Launched June 2021 and relaunched July 6-8, 2021 after a community takeover; above $100M by the November 2021 period peak, exact first crossing unavailable. Economic supply is 10T across Ethereum and BNB Chain and is not double-counted.", sources:[["Memecoin Wiki · relaunch/supply", "https://memecoin.wiki/wiki/floki"], ["Cointelegraph · official contracts", "https://cointelegraph.com/news/floki-inu-warns-of-unauthorized-tokens-on-solana-base"]] },
  { id:"evergrow-coin", name:"EverGrow Coin", symbol:"EGC", chain:"BNB Chain", cohort:"2021 launch", launchAt:"2021-09-25", crossedAt:"2021-11-01", crossedExact:false, peak:"$400M", logo:"https://mma.prnewswire.com/media/1717493/Evergrow_Coin_Logo.jpg", creator:"Praveen Rai and Ajeet Singh, co-founders", contract:"0xc001bbe2b87079294c63ece98bdd0a88d761434e", explorer:"https://bscscan.com/token/0xc001bbe2b87079294c63ece98bdd0a88d761434e", note:"Launched September 25, 2021; above $400M was reported within about a month, exact first $100M date unavailable. Half the 1 quadrillion max supply was burned at genesis, so Peak FDV on max supply is derived and flagged.", sources:[["Capital.com · launch/founders/ATH", "https://capital.com/en-int/analysis/evegrow-coin-price-prediction"], ["PR Newswire · contract/early cap (project-issued)", "https://www.prnewswire.com/news-releases/new-cryptocurrency-evergrow-coin-passes-10-million-marketcap-from-150k-in-just-3-days-301386748.html"]] },
  { id:"bonk", name:"Bonk", symbol:"BONK", chain:"Solana", cohort:"2022 launch", launchAt:"2022-12-25", crossedAt:"2023-01-05", crossedExact:false, peak:"$5.13B", logo:"https://coin-images.coingecko.com/coins/images/28600/large/bonk.jpg", creator:"Anonymous team, reported as 22 Solana builders", contract:"DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263", explorer:"https://solscan.io/token/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263", note:"Launched December 25, 2022; reported near $204M by January 5, 2023, exact first $100M date unavailable.", sources:[["Bitcoin News · January 2023 cap", "https://api.news.bitcoin.com/bonk-meme-coin-sees-wild-price-fluctuations-and-massive-holder-concentration/"], ["Blockchain.com · ATH/contract/creator", "https://www.blockchain.com/explorer/assets/bonk"]] },
  { id:"pepe", name:"Pepe", symbol:"PEPE", chain:"Ethereum", cohort:"2023 launch", launchAt:"2023-04-14", crossedAt:"2023-04-20", crossedExact:false, peak:"$11.79B", logo:"https://coin-images.coingecko.com/coins/images/29850/large/pepe-token.jpeg", creator:"Anonymous team; Matt Furie not involved", contract:"0x6982508145454Ce325dDbE47a25d4ec3d2311933", explorer:"https://etherscan.io/token/0x6982508145454Ce325dDbE47a25d4ec3d2311933", note:"Launched April 14, 2023; bounded first $100M crossing April 19-20 and firmly above $1B by May 5, 2023.", sources:[["BingX · April crossing claim", "https://bingx.io/en/price/pepe"], ["The Block · above $1B by May 5", "https://www.theblock.co/news/ecosystems/2023-05-05-pepe-memecoin-tops-1-billion-market-cap-even-as-binance-flags-lack-of-utility-229676"]] },
  { id:"arbdoge-ai", name:"ArbDoge AI", symbol:"AIDOGE", chain:"Arbitrum", cohort:"2023 launch", launchAt:"2023-04-15", crossedAt:"2023-04-30", crossedExact:false, peak:"$209M", logo:"https://coin-images.coingecko.com/coins/images/29852/large/photo_2023-04-18_14-25-28.jpg", creator:"Anonymous AI/community experiment", contract:"0x09e18590e8f76b6cf471b3cd75fe1a1a9d2b2c2b", explorer:"https://arbiscan.io/token/0x09e18590e8f76b6cf471b3cd75fe1a1a9d2b2c2b", note:"Launched April 15, 2023 on Arbitrum; above $100M by its April 30 ATH, exact first crossing unavailable. Categorized as a meme by trackers but framed as an AI/community experiment.", sources:[["BingX · launch/supply/ATH", "https://bingx.com/en/price/arbdoge-ai"], ["DefiLlama · ATH/supply/contract", "https://investors.defillama.com/token/AIDOGE"]] },
  { id:"turbo", name:"Turbo", symbol:"TURBO", chain:"Ethereum", cohort:"2023 launch", launchAt:"2023-04-01", crossedAt:"2023-05-06", crossedExact:false, peak:"$720M", logo:"https://coin-images.coingecko.com/coins/images/30117/large/TurboMark-QL_200.png", creator:"Rhett Mankind, GPT-4-assisted", contract:"0xa35923162c49cf95e6bf26623385eb431ad920d3", explorer:"https://etherscan.io/token/0xa35923162c49cf95e6bf26623385eb431ad920d3", note:"Created April 2023 with GPT-4 assistance and redeployed in early May; bounded $100M crossing May 5-6, 2023 from price x 69B supply and a contemporary CoinGecko valuation report.", sources:[["Cointelegraph · $100M valuation", "https://cointelegraph.com/magazine/make-500-from-chatgpt-stock-tips-bard-leans-left-100m-ai-memecoin-ai-eye"], ["CryptoPapi · May 2023 prices", "https://cryptopapi.dev/en/coins/turbo/history/2023"]] },
  { id:"bob-token", name:"BOB Token", symbol:"BOB", chain:"Ethereum", cohort:"2023 launch", launchAt:"2023-04-19", crossedAt:"2023-05-06", crossedExact:false, peak:"$151M", logo:"https://coin-images.coingecko.com/coins/images/29929/large/bob.png", creator:"Anonymous; no founding team identified", contract:"0x7d8146cf21e8d7cbe46054e01588207b51198729", explorer:"https://etherscan.io/token/0x7d8146cf21e8d7cbe46054e01588207b51198729", note:"Stealth-deployed April 19, 2023; above $100M by its May 6 ATH, exact first crossing unavailable.", sources:[["Stoic · launch/creator/supply", "https://stoic.ai/coin-price-chart/bob-token"], ["The Block · ATH/supply", "https://www.theblock.co/price/bob-token"]] },
  { id:"milady-meme-coin", name:"Milady Meme Coin", symbol:"LADYS", chain:"Ethereum", cohort:"2023 launch", launchAt:"2023-05-07", crossedAt:"2023-05-11", crossedExact:false, peak:"$380M", logo:"https://coin-images.coingecko.com/coins/images/30194/large/LADYS_Clean.png", creator:"Anonymous/self-organized; no Milady Maker association", contract:"0x12970e6868f88f6557b76120662c1b3e50a646bf", explorer:"https://etherscan.io/token/0x12970e6868f88f6557b76120662c1b3e50a646bf", note:"Contract deployed May 7, 2023; above $140M diluted market cap was reported May 11, so the bounded crossing is May 10-11.", sources:[["Cointelegraph · May 11 cap", "https://cointelegraph.com/news/milady-memecoin-surges-5-250-after-musk-tweet-exchange-listings"], ["TokenRadar · deploy/supply/ATH", "https://tokenradar.ai/tokens/milady-meme-coin"]] },
  { id:"harrypotterobamasonic10inu", name:"HarryPotterObamaSonic10Inu", symbol:"BITCOIN", chain:"Ethereum", cohort:"2023 launch", launchAt:"2023-05-10", crossedAt:"2023-08-14", crossedExact:false, peak:"$373M", logo:"https://coin-images.coingecko.com/coins/images/30323/large/hpos10i_logo_casino_night-dexview.png", creator:"Anonymous deployer", contract:"0x72e4f9F808C49A2a61dE9C5896298920Dc4EEEa9", explorer:"https://etherscan.io/token/0x72e4f9F808C49A2a61dE9C5896298920Dc4EEEa9", note:"Launched May 10, 2023; near $150M was reported August 14, 2023, exact first $100M date unavailable.", sources:[["The Block · August 2023 cap", "https://www.theblock.co/news/markets/2023-08-14-harrypotterobamasonic10inu-leads-latest-memecoin-rally-surging-30-244646"], ["Memecoin Guide · contract/supply/ATH", "https://memecoinguide.com/coin/harrypotterobamasonicinu"]] },
  { id:"grok-2", name:"Grok", symbol:"GROK", chain:"Ethereum", cohort:"2023 launch", launchAt:"2023-11-04", crossedAt:"2023-11-13", crossedExact:false, peak:"$188M", logo:"https://coin-images.coingecko.com/coins/images/32788/large/Design_ohne_Titel-4_Kopie_11.png", creator:"Anonymous; no Musk/xAI affiliation", contract:"0x8390a1da07e376ef7add4be859ba74fb83aa02d5", explorer:"https://etherscan.io/token/0x8390a1da07e376ef7add4be859ba74fb83aa02d5", note:"Launched November 4-5, 2023; bounded $100M crossing November 5-13 with $160M to nearly $200M reported by November 13-14.", sources:[["Cointelegraph · rally/creator claims", "https://cointelegraph.com/news/elon-musk-ai-memecoin-grok-falls-creator-scam-claim"], ["Gate · ATH/supply/contract", "https://www.gate.com/price/grok-grok?fiat=pkr"]] },
  { id:"dogwifcoin", name:"dogwifhat", symbol:"WIF", chain:"Solana", cohort:"2023 launch", launchAt:"2023-11-20", crossedAt:"2023-12-20", crossedExact:false, peak:"$4.82B", logo:"https://coin-images.coingecko.com/coins/images/33566/large/dogwifhat.jpg", creator:"Anonymous deployer/team", contract:"EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm", explorer:"https://solscan.io/token/EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm", note:"Launched November 20, 2023; above $100M was reported by December 20, 2023, exact first crossing unavailable. ATH followed in March 2024.", sources:[["NewsBTC · December 2023 cap", "https://www.newsbtc.com/news/company/dogwifhat-is-latest-solana-meme-coin-to-surge-is-it-the-next-bonk-as-sponge-v2-also-gains-momentum/"], ["Memecoin Wiki · launch/ATH", "https://memecoin.wiki/wiki/dogwifhat"]] },
  { id:"coq-inu", name:"Coq Inu", symbol:"COQ", chain:"Avalanche", cohort:"2023 launch", launchAt:"2023-12-07", crossedAt:"2023-12-21", crossedExact:false, peak:"$448M", logo:"https://coin-images.coingecko.com/coins/images/33511/large/Coin_CoqInu_1200px.png", creator:"Anonymous founders; fair launch", contract:"0x420FcA0121DC28039145009570975747295f2329", explorer:"https://snowtrace.io/token/0x420FcA0121DC28039145009570975747295f2329", note:"Launched December 7, 2023 on Avalanche; above $276M within under two weeks was reported, bounded crossing December 7-21.", sources:[["Atomic Wallet · launch/cap", "https://atomicwallet.io/academy/articles/what-is-coq"], ["DigitalCoinPrice · ATH/supply", "https://digitalcoinprice.com/coins/coq-inu"]] },
  { id:"analos", name:"analoS", symbol:"ANALOS", chain:"Solana", cohort:"2023 launch", launchAt:"2023-12-20", crossedAt:"2023-12-25", crossedExact:false, peak:"$214M", logo:"https://coin-images.coingecko.com/coins/images/33855/large/image_4_%286%29.png", creator:"Anonymous team", contract:"7iT1GRYYhEop2nV1dyCwK2MGyLmPHq47WhPGSwiqcUg5", explorer:"https://solscan.io/token/7iT1GRYYhEop2nV1dyCwK2MGyLmPHq47WhPGSwiqcUg5", note:"Launched December 20, 2023 per contemporary reporting (some trackers conflict); above $150M by December 25, bounded crossing December 20-25.", sources:[["BlockBeats · launch/cap", "https://en.theblockbeats.news/news/49145"], ["CoinCodex · ATH/supply", "https://coincodex.com/crypto/analos/"]] },
  { id:"silly-dragon", name:"Silly Dragon", symbol:"SILLY", chain:"Solana", cohort:"2023 launch", launchAt:"2023-11-01", crossedAt:"2023-12-27", crossedExact:false, peak:"$159M", logo:"https://coin-images.coingecko.com/coins/images/33698/large/image.png", creator:"Anonymous community; Anatoly Yakovenko supplied the meme only", contract:"7EYnhQoR9YM3N7UoaKRoA44Uy8JeaZV3qyouov87awMs", explorer:"https://solscan.io/token/7EYnhQoR9YM3N7UoaKRoA44Uy8JeaZV3qyouov87awMs", note:"Launched November 2023 (exact day unavailable); above $100M by its December 27 ATH, exact first crossing unavailable.", sources:[["Memecoin Wiki · launch/creator", "https://memecoin.wiki/wiki/silly_dragon"], ["CoinCodex · ATH/supply", "https://coincodex.com/crypto/silly-dragon/"]] },
  { id:"popcat", name:"Popcat", symbol:"POPCAT", chain:"Solana", cohort:"2023 launch", launchAt:"2023-12-12", crossedAt:"2024-03-15", crossedExact:false, peak:"$2.01B", logo:"https://coin-images.coingecko.com/coins/images/33760/large/image.jpg", creator:"Anonymous, later community takeover", contract:"7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr", explorer:"https://solscan.io/token/7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr", note:"Launched December 12, 2023 at roughly $50M; bounded first $100M crossing January 5 to March 15, 2024, exact date unavailable from public series.", sources:[["Phantom · launch/ATH/supply", "https://phantom.com/tokens/solana/7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr"], ["Gate · launch/CTO", "https://www.gate.com/learn/articles/a-detailed-explanation-of-cto-community-take-over-origins-development-and-impact-on-tokens/5048"]] },
  { id:"toshi", name:"Toshi", symbol:"TOSHI", chain:"Base", cohort:"2023 launch", launchAt:"2023-10-09", crossedAt:"2024-03-25", crossedExact:false, peak:"$951M", logo:"https://coin-images.coingecko.com/coins/images/31126/large/Toshi_Logo_-_Circular.png", creator:"Anonymous team", contract:"0xAC1Bd2486aAf3B5C0fc3Fd868558b082a531B2B4", explorer:"https://basescan.org/token/0xAC1Bd2486aAf3B5C0fc3Fd868558b082a531B2B4", note:"Current Base contract dates to October 9, 2023 after a mid-2023 start; $227M was reported by March 25, 2024, bounded crossing January to March 25.", sources:[["Memecoin Guide · launch/ATH/contract", "https://memecoinguide.com/coin/toshi"], ["NFTnow · March 2024 cap", "https://nftnow.com/guides/base-memecoins-guide/"]] },
  { id:"degen-base", name:"Degen", symbol:"DEGEN", chain:"Base", cohort:"2024 launch", launchAt:"2024-01-08", crossedAt:"2024-03-31", crossedExact:false, peak:"$780M", logo:"https://coin-images.coingecko.com/coins/images/34515/large/degen.png", creator:"Jacek Trociński", contract:"0x4ed4e862860bed51a9570b96d89af5e1b0efefed", explorer:"https://basescan.org/token/0x4ed4e862860bed51a9570b96d89af5e1b0efefed", note:"Launched January 8, 2024; above $160M in March and bounded crossing January to March 31. Reported peak market cap was roughly $735-780M on the then-circulating supply; Peak FDV on current total supply is higher and derived.", sources:[["Phantom · launch/peak/contract", "https://phantom.com/tokens/base/0x4ed4e862860bed51a9570b96d89af5e1b0efefed"], ["Cointelegraph · creator/launch", "https://CoinTelegraph.com/news/degen-token-surges-17-farcaster-raise-150-million"]] },
  { id:"based-brett", name:"Brett", symbol:"BRETT", chain:"Base", cohort:"2024 launch", launchAt:"2024-02-27", crossedAt:"2024-03-31", crossedExact:false, peak:"$2.32B", logo:"https://coin-images.coingecko.com/coins/images/35529/large/1000050750.png", creator:"Anonymous community", contract:"0x532f27101965dd16442e59d40670faf5ebb142e4", explorer:"https://basescan.org/token/0x532f27101965dd16442e59d40670faf5ebb142e4", note:"Tracked from February 27, 2024; bounded first $100M crossing February 29 to March 31, exact date unavailable.", sources:[["Memecoin Guide · contract/ATH/peak", "https://memecoinguide.com/coin/brett"], ["CoinPaprika · start/ATH", "https://coinpaprika.com/coin/brett-brett-base"]] },
  { id:"mog-coin", name:"Mog Coin", symbol:"MOG", chain:"Ethereum", cohort:"2023 launch", launchAt:"2023-07-20", crossedAt:"2024-03-15", crossedExact:false, peak:"$1.57B", logo:"https://coin-images.coingecko.com/coins/images/31059/large/MOG_LOGO_200x200.png", creator:"Anonymous/pseudonymous", contract:"0xaaee1a9723aadb7afa2810263653a34ba2c21c7a", explorer:"https://etherscan.io/token/0xaaee1a9723aadb7afa2810263653a34ba2c21c7a", note:"Deployed July 20, 2023; roughly $50M in February 2024 and above $475M by mid-March, bounded crossing February to mid-March.", sources:[["Bitcoin.com · deployment/contract/ATH", "https://www.bitcoin.com/price/mog-coin/"], ["Memecoin Wiki · February/March caps", "https://memecoin.wiki/wiki/mog_coin"]] },
  { id:"book-of-meme", name:"BOOK OF MEME", symbol:"BOME", chain:"Solana", cohort:"2024 launch", launchAt:"2024-03-14", crossedAt:"2024-03-16", crossedExact:false, peak:"$1.48B", logo:"https://coin-images.coingecko.com/coins/images/36071/large/bome.png", creator:"Darkfarms", contract:"ukHH6c7mMyiWCf1b9pnWe25TSpkDDt3H5pQZgZ74J82", explorer:"https://solscan.io/token/ukHH6c7mMyiWCf1b9pnWe25TSpkDDt3H5pQZgZ74J82", note:"Launched March 14, 2024; bounded crossing March 14-16 with roughly $748M to $1B reported within about two days. Peak MCap is the reported circulating peak; Peak FDV is ATH x total supply.", sources:[["AInvest · launch/peak", "https://www.ainvest.com/news/bome-9-today-98-peak-reading-34m-memecoin-cap-2612/"], ["CoinXView · contract/supply", "https://coinxview.com/coin/BOME"]] },
  { id:"cat-in-a-dogs-world", name:"cat in a dogs world", symbol:"MEW", chain:"Solana", cohort:"2024 launch", launchAt:"2024-03-26", crossedAt:"2024-03-28", crossedExact:false, peak:"$1.15B", logo:"https://coin-images.coingecko.com/coins/images/36440/large/MEW.png", creator:"No named team", contract:"MEW1gQWJ3nEXg2qgERiKu7FAFj79PHvQVREQUzScPP5", explorer:"https://solscan.io/token/MEW1gQWJ3nEXg2qgERiKu7FAFj79PHvQVREQUzScPP5", note:"Launched March 26, 2024; $200M within 48 hours was reported, bounded crossing March 26-28.", sources:[["CoinMarketCap · launch/supply", "https://coinmarketcap.com/currencies/mew/"], ["ADVFN · $200M in 48 hours", "https://www.advfn.com/stock-market/COIN/SHIBUSD/crypto-news/93609770/cat-themed-memecoins-growing-popularity-traders-e"]] },
  { id:"gigachad-2", name:"Gigachad", symbol:"GIGA", chain:"Solana", cohort:"2024 launch", launchAt:"2024-01-04", crossedAt:"2024-08-14", crossedExact:false, peak:"$914M", logo:"https://coin-images.coingecko.com/coins/images/34755/large/IMG_0015.png", creator:"Anonymous, community-run; Ernest Khalimov is the meme subject", contract:"63LfDmNb3MQ8mw9MtZ2To9bEA2M71kZUUGq5tiJxcqj9", explorer:"https://solscan.io/token/63LfDmNb3MQ8mw9MtZ2To9bEA2M71kZUUGq5tiJxcqj9", note:"First trade reported January 4, 2024; $213M was reported August 14, 2024, exact first $100M date unavailable.", sources:[["Phantom · supply/ATH/August cap", "https://phantom.com/tokens/solana/63LfDmNb3MQ8mw9MtZ2To9bEA2M71kZUUGq5tiJxcqj9"], ["Decrypt · August 2024 cap", "https://decrypt.co/244620/solana-meme-coin-gigachad-endorsement-meme-model"]] },
  { id:"first-neiro-on-ethereum", name:"First Neiro On Ethereum", symbol:"NEIRO", chain:"Ethereum", cohort:"2024 launch", launchAt:"2024-07-27", crossedAt:"2024-09-16", crossedExact:false, peak:"$1.27B", logo:"https://coin-images.coingecko.com/coins/images/39488/large/neiro.jpg", creator:"Anonymous, community takeover", contract:"0x812ba41e071c7b7fa4ebcfb62df5f45f6fa853ee", explorer:"https://etherscan.io/token/0x812ba41e071c7b7fa4ebcfb62df5f45f6fa853ee", note:"Launched July 27, 2024; the September 16 Binance listing surge took it from roughly $16-20M to above $120M. A rival NEIRO contract also crossed in August 2024 and is not double-counted.", sources:[["Memecoin Guide · contract/launch/ATH", "https://memecoinguide.com/coin/neiro"], ["Bybit · rival tokens/supply", "https://www.bybit.com/en/learn/memes/what-is-neiro-crypto"]] },
  { id:"moo-deng", name:"Moo Deng", symbol:"MOODENG", chain:"Solana", cohort:"2024 launch", launchAt:"2024-09-10", crossedAt:"2024-09-26", crossedExact:false, peak:"$673M", logo:"https://coin-images.coingecko.com/coins/images/50264/large/MOODENG.jpg", creator:"Anonymous Pump.fun deployer", contract:"ED5nyyWEzpPPiWimP8vYm7sD7TD3LAt3Q3gRTWHzPJBY", explorer:"https://solscan.io/token/ED5nyyWEzpPPiWimP8vYm7sD7TD3LAt3Q3gRTWHzPJBY", note:"Created September 10, 2024; roughly $100M by September 26 and $305M on September 28, bounded crossing September 24-26.", sources:[["KuCoin · creation/contract/supply", "https://www.kucoin.com/price/MOODENG"], ["Bitcoin News · $305M cap", "https://news.bitcoin.com/meme-coins-shine-shib-climbs-35-moodeng-rises-to-305m-market-cap/"]] },
  { id:"spx6900", name:"SPX6900", symbol:"SPX", chain:"Ethereum", cohort:"2023 launch", launchAt:"2023-08-01", crossedAt:"2024-10-13", crossedExact:false, peak:"$2.11B", logo:"https://coin-images.coingecko.com/coins/images/31401/large/centeredcoin_%281%29.png", creator:"Anonymous founding dev, renounced", contract:"0xe0f63a424a4439cbe457d80e4f4b51ad25b2c56c", explorer:"https://etherscan.io/token/0xe0f63a424a4439cbe457d80e4f4b51ad25b2c56c", note:"Launched August 2023; roughly $7M on September 9, 2024 and roughly $850M by October 13, bounded crossing in that window.", sources:[["Bitget · September-October move", "https://www.bitget.com/academy/what-is-spx6900-spx-meme-coin-challenging-traditional-finance-price-outlook"], ["Memecoin Guide · launch/supply/ATH", "https://memecoinguide.com/coin/spx6900"]] },
  { id:"goatseus-maximus", name:"Goatseus Maximus", symbol:"GOAT", chain:"Solana", cohort:"2024 launch", launchAt:"2024-10-10", crossedAt:"2024-10-15", crossedExact:false, peak:"$1.35B", logo:"https://coin-images.coingecko.com/coins/images/50717/large/GOAT_LOGO_NEW.jpg", creator:"Anonymous; promoted by Truth Terminal, not created by it", contract:"CzLSujWBLFsSjncfkh59rUFqvafWcY5tzedWJSuypump", explorer:"https://solscan.io/token/CzLSujWBLFsSjncfkh59rUFqvafWcY5tzedWJSuypump", note:"Launched October 10, 2024; bounded crossing October 10-15 with $100M to $320M reported on the evening of October 15.", sources:[["Phantom · launch/ATH/supply", "https://phantom.com/tokens/solana/CzLSujWBLFsSjncfkh59rUFqvafWcY5tzedWJSuypump"], ["CCN · anonymous creator/cap", "https://www.ccn.com/news/crypto/ai-bot-inspires-promotes-goat-memecoin/"]] },
  { id:"fartcoin", name:"Fartcoin", symbol:"FARTCOIN", chain:"Solana", cohort:"2024 launch", launchAt:"2024-10-18", crossedAt:"2024-11-22", crossedExact:false, peak:"$2.48B", logo:"https://coin-images.coingecko.com/coins/images/50891/large/fart.jpg", creator:"Anonymous Pump.fun deployer; idea from the Truth Terminal experiment", contract:"9BB6NFEcjBCtnNLFko2FqVQBq8HHM13kCyYcdQbgpump", explorer:"https://solscan.io/token/9BB6NFEcjBCtnNLFko2FqVQBq8HHM13kCyYcdQbgpump", note:"Launched October 18, 2024; the October wave peaked near $76M and $423M was reported by November 22, bounded crossing November 3-22.", sources:[["Bitcoin.com · mint/supply/ATH", "https://www.bitcoin.com/price/fartcoin/"], ["Cointelegraph · November/December caps", "https://cointelegraph.com/markets/fartcoin-crypto-memecoin-1-billion-market-cap-altcoin-bloodbath"]] },
  { id:"peanut-the-squirrel", name:"Peanut the Squirrel", symbol:"PNUT", chain:"Solana", cohort:"2024 launch", launchAt:"2024-10-31", crossedAt:"2024-11-13", crossedExact:false, peak:"$2.44B", logo:"https://coin-images.coingecko.com/coins/images/51301/large/Peanut_the_Squirrel.png", creator:"Anonymous; creator-wallet reports conflict", contract:"2qEHjDLDLbuBgRYvsxhc5D6uDWAivNFZGan56P1tpump", explorer:"https://solscan.io/token/2qEHjDLDLbuBgRYvsxhc5D6uDWAivNFZGan56P1tpump", note:"Launched October 31, 2024 on-chain (some trackers say November 2); bounded crossing October 31 to November 13 with roughly $446M reported within days.", sources:[["The Block · ATH/supply", "https://www.theblock.co/price/peanut-the-squirrel"], ["KuCoin · launch/cap/supply", "https://www.kucoin.com/price/PNUT"]] },
  { id:"pudgy-penguins", name:"Pudgy Penguins", symbol:"PENGU", chain:"Solana", cohort:"2024 launch", launchAt:"2024-12-17", crossedAt:"2024-12-17", crossedExact:true, peak:"$4.00B", logo:"https://coin-images.coingecko.com/coins/images/52622/large/PUDGY_PENGUINS_PENGU_PFP.png", creator:"Igloo Inc (Pudgy Penguins)", contract:"2zMMhcVQEXDtdE6vsFS7S7D5oUodfJHE8vd1gnBouauv", explorer:"https://solscan.io/token/2zMMhcVQEXDtdE6vsFS7S7D5oUodfJHE8vd1gnBouauv", note:"Launched December 17, 2024 via airdrop and debuted at a reported $2.3B market cap the same day; ATH was also launch day. Peak MCap is ATH x current circulating supply, derived; unclaimed airdrop tokens were later burned.", sources:[["CoinDesk via Blockchair · $2.3B debut", "https://blockchair.com/news/pudgy-penguins-pengu-token-debuts-at-312-m-market-cap--1ac29e5b381b5f7f"], ["Phantom · launch/ATH/supply", "https://phantom.com/tokens/solana/2zMMhcVQEXDtdE6vsFS7S7D5oUodfJHE8vd1gnBouauv"]] },
];
for (const h of historical) {
  events.push({
    ...h,
    narrative: 'Historical $100M breakout (' + h.chain + ')',
    thesis: h.note,
    reason: h.note,
    success: { claim: h.note, markers: [
      'Documented above $100M market cap in the 2020-2026 window on ' + h.chain + '.',
      h.crossedExact ? 'Crossing dated ' + h.crossedAt + '.' : 'Exact first crossing unavailable; record is dated by the first sourced evidence above $100M (' + h.crossedAt + ').',
      'Peak FDV on the index card is derived as ATH price x total supply and flagged as derived.',
      'Contract and creator attribution are stated with their limits; anonymous means anonymous.',
    ] },
    factors: [
      { label: 'What the record proves', detail: h.note },
      { label: 'What it does not prove', detail: 'A quoted historical market cap is not exit liquidity, and a derived Peak FDV is not a reported market cap.' },
    ],
    triggers: [
      { d: h.launchAt, t: h.name + ' launches on ' + h.chain + '.' },
      { d: h.crossedAt, t: h.crossedExact ? 'Documented $100M market-cap crossing.' : 'First sourced evidence above $100M by this date; exact first crossing unavailable.' },
    ],
    article: [h.note, 'This dossier is part of the 2020-2026 verified breakout register. Dates that public sources only bound are shown as bounded, and derived figures are labelled derived rather than presented as reported market caps.'],
    sources: [...h.sources, ['Contract explorer', h.explorer]],
  });
}

function date(value) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}T00:00:00Z`));
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/* Trigger dates keep the granularity of their source: a month stays a month. */
function triggerDate(value) {
  const [year, month, day] = String(value).split('-');
  if (!month) return year;
  const name = MONTHS[Number(month) - 1] || month;
  return day ? `${name} ${Number(day)}, ${year}` : `${name} ${year}`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function template(item) {
  const staticSources = item.sources.map(([label, url]) =>
    `<a class="source-button" href="${url}" target="_blank" rel="noreferrer">${escapeHtml(label)}</a>`).join('');
  /* The first paragraph becomes the standfirst under the headline, so the
     body starts at the second one instead of repeating it. */
  const article = item.article.slice(1).map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('');
  const markers = item.success.markers.map((marker) => `<li>${escapeHtml(marker)}</li>`).join('');
  const factors = item.factors.map((factor) =>
    `<li class="doc-factor"><strong>${escapeHtml(factor.label)}</strong><span>${escapeHtml(factor.detail)}</span></li>`).join('');
  const triggers = item.triggers.map((trigger) =>
    `<li class="doc-trigger"><time datetime="${trigger.d}">${triggerDate(trigger.d)}</time><p>${escapeHtml(trigger.t)}</p></li>`).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<script>try{var cbPt=+sessionStorage.getItem('cb-pt');sessionStorage.removeItem('cb-pt');if(cbPt&&Date.now()-cbPt<10000&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.classList.add('pt-enter')}}catch(e){}</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${item.name} (${item.symbol}) — Memecoin Research</title>
<meta name="description" content="${item.name} research dossier: launch, $100M crossing, thesis, dated triggers, contract attribution, live market facts, and exact-pair DEX data.">
<link rel="stylesheet" href="/assets/css/style.css">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600;700&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet">
<link rel="icon" type="image/svg+xml" href="/assets/img/brand/crypto-bros-hex.svg">
<link rel="alternate icon" type="image/png" href="/assets/img/brand/crypto-bros-favicon.png">
</head>
<body data-event="${item.id}">
<a class="skip" href="#article">Skip to research</a>
<header class="site-head">
  <div class="wrap head-inner">
    <a class="brand brand-link" href="/"><img class="brand-mark" src="/assets/img/brand/crypto-bros-hex.svg" alt="" width="44" height="44" decoding="async"><div><h1>Crypto Bros</h1><p class="brand-sub">Sourced market intelligence</p></div></a>
    <nav class="primary-nav"></nav>
    <div class="head-actions"></div>
  </div>
</header>

<main class="wrap case-doc" id="article">
  <div class="detail-nav"><a class="back-btn" href="/2026-memecoins/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg><span>Back</span></a><nav class="breadcrumb" aria-label="Breadcrumb"><a href="/2026-memecoins/">Breakouts</a><span>/</span><span>${item.symbol}</span></nav></div>

  <header class="doc-masthead">
    <img class="doc-logo" id="eventLogo" src="${item.logo}" alt="${item.name} logo" width="104" height="104" decoding="async">
    <h2 class="doc-title">${item.name} <span class="doc-sym">${item.symbol}</span></h2>
    <p class="doc-standfirst">${escapeHtml(item.article[0])}</p>
    <div class="doc-meta-grid">
    <div class="doc-meta">
      <div><span>Launch</span><strong class="num">${date(item.launchAt)}</strong></div>
      <div class="is-emphasis"><span>$100M crossing</span><strong class="num">${date(item.crossedAt)}</strong></div>
      <div><span>Documented peak</span><strong class="num">${item.peak}</strong></div>
    </div>
    <div class="doc-meta doc-meta-ath" id="athSnapshot" aria-live="polite"><div><span>Peak FDV</span><strong>Checking…</strong></div><div><span>Price ATH</span><strong>Checking…</strong></div><div><span>Launch → ATH</span><strong>Checking…</strong></div></div>
    <div class="doc-meta" id="liveSnapshot" aria-live="polite"><div><span>Current market cap</span><strong>Checking…</strong></div><div><span>Price · 24h</span><strong>Checking…</strong></div></div>
    </div>
  </header>

  <section class="token-lore-section" id="tokenLore" aria-label="Token lore"></section>

  <section class="panel doc-section">
    <h2>What this token actually priced</h2>
    <div class="doc-callouts">
      <div class="doc-callout"><p>${escapeHtml(item.thesis)}</p></div>
      <div class="doc-callout"><h3>Narrative</h3><p>${escapeHtml(item.narrative)}</p></div>
    </div>
  </section>

  <section class="panel doc-section">
    <h2>The move, and what was behind it</h2>
    <div class="doc-prose">${article}</div>
    <div class="doc-callout"><h3>Why it crossed $100M</h3><p>${escapeHtml(item.reason)}</p></div>
  </section>

  <section class="panel doc-section">
    <h2>The case for calling this one a winner</h2>
    <p class="doc-lead">${escapeHtml(item.success.claim)}</p>
    <ul class="doc-markers">${markers}</ul>
  </section>

  <section class="panel doc-section">
    <h2>What carried the market cap</h2>
    <ul class="doc-factors">${factors}</ul>
  </section>

  <section class="panel dex-panel" aria-label="On-chain DEX chart">
    <div id="eventDexChart"><div class="chart-loading-shell cb-chart-frame"><span class="cb-matrix-loader" role="status" aria-label="Checking the exact DEX pair"><span class="cb-logo-matrix cb-logo-matrix--chart" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></span></span></div></div>
  </section>

  <section class="panel doc-section">
    <h2>What triggered each move</h2>
    <ol class="doc-triggers">${triggers}</ol>
    <p class="doc-note">Triggers are publicly dated events correlated with the market-cap move — not proof of a single cause.</p>
  </section>

  <section class="panel doc-section">
    <h2>Creator and contract</h2>
    <div class="identity-grid">
      <div class="identity-item"><span>Creator / issuer</span><strong>${escapeHtml(item.creator)}</strong></div>
      <div class="identity-item"><span>Contract</span><a href="${item.explorer}" target="_blank" rel="noreferrer">${item.contract}</a></div>
    </div>
  </section>

  <section class="panel source-panel">
    <div><h2>Sources</h2></div>
    <div class="breakout-sources" id="eventSources">${staticSources}</div>
  </section>

</main>
<footer class="site-foot wrap"><div class="foot-bar"><a class="foot-brand" href="/"><img class="foot-mark" src="/assets/img/brand/crypto-bros-hex.svg" alt="" width="28" height="28" decoding="async"><span>Crypto Bros</span></a><p class="foot-clock num" data-foot-clock>—</p></div></footer>
<script type="module" src="/assets/js/theme.js"></script>
<script type="module" src="/assets/js/memecoin-2026-detail.js"></script>
</body>
</html>
`;
}

for (const event of events) {
  const directory = path.join(root, '2026-memecoins', event.id);
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, 'index.html'), template(event));
  console.log(`2026-memecoins/${event.id}/index.html`);
}
