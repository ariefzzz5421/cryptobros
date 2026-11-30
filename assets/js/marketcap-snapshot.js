/* Deterministic snapshot of the largest cryptocurrencies by market cap.
 *
 * The market API (server/market-service.mjs) exposes no resource that lists
 * the top coins by market capitalisation — `overview` carries only the meme
 * basket plus global totals, and `ticker` carries prices for seven assets
 * without market caps. The homepage big-cap treemap therefore ships this
 * dated snapshot in the same spirit as market-snapshot.js: rendered on first
 * paint, labelled with its source and date wherever it appears, and never
 * presented as a live quote.
 *
 * Source: CoinGecko /coins/markets (order=market_cap_desc) and /global,
 * captured 2026-11-30. Dominance is each coin's market cap divided by the
 * captured total market cap (totalMcapUsd), computed at render time. */

export const MARKETCAP_SNAPSHOT = {
  snapshot: true,
  source: 'CoinGecko',
  asOf: '2026-11-30',
  fetchedAt: Date.parse('2026-11-30T01:45:00.000Z'),
  totalMcapUsd: 2056585659571.2312,
  coins: [
    { id: "bitcoin", sym: "BTC", name: "Bitcoin", image: "https://coin-images.coingecko.com/coins/images/1/large/bitcoin.png?1696501400", price: 59993, mcap: 1206964515825, ch24h: 1.4064 },
    { id: "ethereum", sym: "ETH", name: "Ethereum", image: "https://coin-images.coingecko.com/coins/images/279/large/ethereum.png?1696501628", price: 1655.4, mcap: 202408398055, ch24h: 0.9535 },
    { id: "tether", sym: "USDT", name: "Tether", image: "https://coin-images.coingecko.com/coins/images/325/large/Tether.png?1696501661", price: 0.999277, mcap: 173571771264, ch24h: -0.0032 },
    { id: "binancecoin", sym: "BNB", name: "BNB", image: "https://coin-images.coingecko.com/coins/images/825/large/bnb-icon2_2x.png?1696501970", price: 554.46, mcap: 72930966737, ch24h: 0.6435 },
    { id: "usd-coin", sym: "USDC", name: "USDC", image: "https://coin-images.coingecko.com/coins/images/6319/large/USDC.png?1769615602", price: 0.999601, mcap: 69407596969, ch24h: -0.0228 },
    { id: "ripple", sym: "XRP", name: "XRP", image: "https://coin-images.coingecko.com/coins/images/44/large/xrp-symbol-white-128.png?1696501442", price: 0.93586, mcap: 59453040669, ch24h: -0.0682 },
    { id: "solana", sym: "SOL", name: "Solana", image: "https://coin-images.coingecko.com/coins/images/4128/large/solana.png?1718769756", price: 71.37, mcap: 42286032001, ch24h: 1.4936 },
    { id: "figure-heloc", sym: "FIGR_HELOC", name: "Figure Heloc", image: "https://coin-images.coingecko.com/coins/images/68480/large/figure.png?1755863954", price: 1.056, mcap: 28986379242, ch24h: -0.6415 },
    { id: "tron", sym: "TRX", name: "TRON", image: "https://coin-images.coingecko.com/coins/images/1094/large/photo_2026-04-13_09-59-16.png?1776048311", price: 0.29766, mcap: 28300705311, ch24h: -0.4466 },
    { id: "hyperliquid", sym: "HYPE", name: "Hyperliquid", image: "https://coin-images.coingecko.com/coins/images/50882/large/hyperliquid.jpg?1729431300", price: 64.72, mcap: 15377750784, ch24h: 3.8661 },
    { id: "zcash", sym: "ZEC", name: "Zcash", image: "https://coin-images.coingecko.com/coins/images/486/large/Brandmark-Yellow_%281%29.png?1785810558", price: 766.1, mcap: 13080935595, ch24h: 6.5074 },
    { id: "dogecoin", sym: "DOGE", name: "Dogecoin", image: "https://coin-images.coingecko.com/coins/images/5/large/dogecoin.png?1696501409", price: 0.057314, mcap: 8996271688, ch24h: 1.6253 },
    { id: "leo-token", sym: "LEO", name: "LEO Token", image: "https://coin-images.coingecko.com/coins/images/8418/large/leo-token.png?1696508607", price: 9.17, mcap: 8439345047, ch24h: 0.4135 },
    { id: "monero", sym: "XMR", name: "Monero", image: "https://coin-images.coingecko.com/coins/images/69/large/monero_logo.png?1696501460", price: 409.49, mcap: 7715746898, ch24h: -4.1069 },
    { id: "whitebit", sym: "WBT", name: "WhiteBIT Coin", image: "https://coin-images.coingecko.com/coins/images/27045/large/wbt_token.png?1696526096", price: 60.41, mcap: 7164964904, ch24h: 1.4637 },
    { id: "chainlink", sym: "LINK", name: "Chainlink", image: "https://coin-images.coingecko.com/coins/images/877/large/Chainlink_Logo_500.png?1760023405", price: 9.12, mcap: 6999626944, ch24h: 1.1512 },
  ],
};
