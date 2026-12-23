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
    <div class="doc-meta">
      <div><span>Launch</span><strong class="num">${date(item.launchAt)}</strong></div>
      <div class="is-emphasis"><span>$100M crossing</span><strong class="num">${date(item.crossedAt)}</strong></div>
      <div><span>Documented peak</span><strong class="num">${item.peak}</strong></div>
    </div>
    <div class="doc-meta doc-meta-ath" id="athSnapshot" aria-live="polite"><div><span>Price ATH</span><strong>Checking…</strong></div><div><span>Launch → ATH</span><strong>Checking…</strong></div></div>
    <div class="doc-meta" id="liveSnapshot" aria-live="polite"><div><span>Current snapshot</span><strong>Checking…</strong></div></div>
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
    <div id="eventDexChart"><div class="chart-loading-shell"><span class="spinner"></span><p>Checking the exact DEX pair…</p></div></div>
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
