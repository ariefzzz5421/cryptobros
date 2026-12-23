/* ============================================================
   btc-live-ticker.js — live BTC price strip below the Global card, above Top 10.

   Primary feed: Binance public WebSocket mini-ticker
   (btcusdt@miniTicker, ~1 update/sec). DOM writes are throttled
   to one flush per 750ms and flash green/red on direction.
   Fallback: if the socket errors, closes, or stays silent, the
   existing REST BTC price (backend snapshot via fetchBtcPrice)
   polls every 15s while the socket reconnects with backoff.
   The socket pauses while the tab is hidden.
   ============================================================ */

import { fmtPct } from './utils.js';
import { fetchBtcPrice } from './datasource.js';

const WS_URL = 'wss://stream.binance.com:9443/ws/btcusdt@miniTicker';
const FLUSH_MS = 750;
const FLASH_MS = 650;
const COUNT_MS = 650;
const SILENCE_MS = 10_000;
const FALLBACK_POLL_MS = 15_000;

export function initBtcLiveTicker() {
  const root = document.getElementById('heroBtcLive');
  const priceNode = document.getElementById('heroBtcLivePrice');
  const changeNode = document.getElementById('heroBtcLiveChange');
  if (!root || !priceNode || !changeNode) return;

  let socket = null;
  let latest = null; // { price, change24h }
  let renderedPrice = null;
  let displayedPrice = null;
  let countFrame = null;
  let flushTimer = null;
  let flashTimer = null;
  let silenceTimer = null;
  let fallbackTimer = null;
  let reconnectTimer = null;
  let reconnectDelay = 2_000;
  let stopped = false;

  const setState = (state) => { root.dataset.state = state; };

  function render() {
    flushTimer = null;
    if (!latest || !Number.isFinite(latest.price)) return;
    const { price, change24h } = latest;
    const formatPrice = (value) => '$' + value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    cancelAnimationFrame(countFrame);
    if (displayedPrice == null || reduceMotion || displayedPrice === price) {
      displayedPrice = price;
      priceNode.textContent = formatPrice(price);
    } else {
      /* Count smoothly between the previous and latest real tick; never beyond it. */
      const from = displayedPrice;
      const started = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - started) / COUNT_MS);
        const eased = 1 - Math.pow(1 - t, 3);
        displayedPrice = from + (price - from) * eased;
        priceNode.textContent = formatPrice(displayedPrice);
        if (t < 1) countFrame = requestAnimationFrame(step);
        else { displayedPrice = price; priceNode.textContent = formatPrice(price); }
      };
      countFrame = requestAnimationFrame(step);
    }
    if (Number.isFinite(change24h)) {
      changeNode.textContent = fmtPct(change24h, 2);
      changeNode.classList.toggle('up', change24h >= 0);
      changeNode.classList.toggle('down', change24h < 0);
    }
    if (renderedPrice != null && price !== renderedPrice) {
      root.classList.remove('is-up', 'is-down');
      /* Restart the flash even when ticks land back to back. */
      void root.offsetWidth;
      root.classList.add(price > renderedPrice ? 'is-up' : 'is-down');
      clearTimeout(flashTimer);
      flashTimer = setTimeout(() => root.classList.remove('is-up', 'is-down'), FLASH_MS);
    }
    renderedPrice = price;
  }

  /* Throttle: ticks only update `latest`; the DOM flushes on a timer. */
  function queue(price, change24h) {
    latest = { price, change24h: Number.isFinite(change24h) ? change24h : latest?.change24h };
    if (!flushTimer) flushTimer = setTimeout(render, FLUSH_MS);
  }

  async function fallbackPoll() {
    try {
      const price = await fetchBtcPrice({ force: true });
      if (Number.isFinite(price) && root.dataset.state !== 'live') queue(price, NaN);
    } catch { /* keep the last rendered price */ }
  }

  function startFallback() {
    setState('fallback');
    if (!fallbackTimer) {
      fallbackPoll();
      fallbackTimer = setInterval(fallbackPoll, FALLBACK_POLL_MS);
    }
  }

  function stopFallback() {
    clearInterval(fallbackTimer);
    fallbackTimer = null;
  }

  function armSilenceWatch() {
    clearTimeout(silenceTimer);
    silenceTimer = setTimeout(() => {
      /* Connected but silent: treat as dead and fall back. */
      try { socket?.close(); } catch { /* already closed */ }
    }, SILENCE_MS);
  }

  function connect() {
    if (stopped || document.hidden || socket) return;
    let ws;
    try {
      ws = new WebSocket(WS_URL);
    } catch {
      startFallback();
      scheduleReconnect();
      return;
    }
    socket = ws;
    ws.addEventListener('open', armSilenceWatch);
    ws.addEventListener('message', (event) => {
      let data;
      try { data = JSON.parse(event.data); } catch { return; }
      const price = Number(data?.c);
      const open = Number(data?.o);
      if (!Number.isFinite(price) || price <= 0) return;
      reconnectDelay = 2_000;
      stopFallback();
      setState('live');
      armSilenceWatch();
      queue(price, Number.isFinite(open) && open > 0 ? ((price - open) / open) * 100 : NaN);
    });
    const onDead = () => {
      if (socket === ws) socket = null;
      clearTimeout(silenceTimer);
      if (stopped || document.hidden) return;
      startFallback();
      scheduleReconnect();
    };
    ws.addEventListener('error', onDead);
    ws.addEventListener('close', onDead);
  }

  function scheduleReconnect() {
    if (reconnectTimer || stopped) return;
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      connect();
    }, reconnectDelay);
    reconnectDelay = Math.min(reconnectDelay * 2, 30_000);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
      stopFallback();
      try { socket?.close(); } catch { /* already closed */ }
      socket = null;
    } else {
      connect();
    }
  });
  window.addEventListener('pagehide', () => {
    stopped = true;
    try { socket?.close(); } catch { /* already closed */ }
  }, { once: true });

  /* Paint a real price immediately from REST, then go live. */
  startFallback();
  connect();
}
