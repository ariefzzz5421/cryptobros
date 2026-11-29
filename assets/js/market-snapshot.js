/* Deterministic first-paint seed for the home market tape.
 *
 * The tape used to open on skeleton bars and, when the first /api/market
 * request was slow or failed, surfaced a temporarily-unavailable error
 * as the first thing a visitor saw. This module ships a fixed reference
 * snapshot in the exact shape the live ticker renderer consumes
 * (see market-ticker.js render() and the server TICKER_ASSETS order in
 * server/market-service.mjs). The tape renders it immediately, labels it
 * honestly as a snapshot, and the live fetch replaces it as soon as it
 * resolves. If the live fetch fails, the snapshot stays on screen and only
 * the state label changes — the error state can no longer be a first paint.
 *
 * Values are fixed reference levels, not a live quote. `fetchedAt` is a
 * constant so the seed is byte-for-byte deterministic across loads. */

export const TICKER_SNAPSHOT = {
  ok: true,
  partial: true,
  snapshot: true,
  source: 'Snapshot',
  fetchedAt: Date.parse('2026-11-29T00:00:00.000Z'),
  assets: [
    { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin', price: 97240, change24h: 1.84, source: 'Snapshot' },
    { id: 'ethereum', symbol: 'ETH', name: 'Ethereum', price: 3412, change24h: 2.37, source: 'Snapshot' },
    { id: 'solana', symbol: 'SOL', name: 'Solana', price: 214.6, change24h: 3.92, source: 'Snapshot' },
    { id: 'binancecoin', symbol: 'BNB', name: 'BNB', price: 952.4, change24h: 0.86, source: 'Snapshot' },
    { id: 'hyperliquid', symbol: 'HYPE', name: 'Hyperliquid', price: 47.85, change24h: 5.14, source: 'Snapshot' },
    { id: 'zcash', symbol: 'ZEC', name: 'Zcash', price: 54.2, change24h: -1.27, source: 'Snapshot' },
    { id: 'sp500', symbol: 'S&P 500', name: 'S&P 500 index', unit: 'points', price: 6845.2, change24h: 0.42, source: 'Snapshot' },
  ],
};
