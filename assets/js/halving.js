/* btc-halving page: header clocks (same WIB/UTC presentation as the home
   header) and the next-halving countdown.
 *
 * The countdown is an ESTIMATE by construction: the halving triggers at a
 * block height, not a date. A fixed reference height at a fixed date is
 * advanced at the protocol's ten-minute block target. No node or API is
 * queried, so the figure is deterministic for a given moment and is
 * labelled "estimate" everywhere it appears. */

const ESTIMATE = {
  asOfMs: Date.parse('2026-11-29T00:00:00.000Z'),
  heightAtAsOf: 977_000,
  eraStartBlock: 840_000,
  targetBlock: 1_050_000,
  blockMs: 10 * 60 * 1000,
};

const pad2 = (value) => String(value).padStart(2, '0');

function tickClock() {
  const now = new Date();
  const wib = new Date(now.getTime() + 7 * 3600 * 1000);
  const wibEl = document.getElementById('clockWib');
  const utcEl = document.getElementById('clockUtc');
  if (wibEl) wibEl.textContent = `${pad2(wib.getUTCHours())}:${pad2(wib.getUTCMinutes())}:${pad2(wib.getUTCSeconds())} WIB`;
  if (utcEl) utcEl.textContent = `${pad2(now.getUTCHours())}:${pad2(now.getUTCMinutes())} UTC`;
}

function estimateState(nowMs) {
  const elapsedBlocks = Math.max(0, Math.floor((nowMs - ESTIMATE.asOfMs) / ESTIMATE.blockMs));
  const height = ESTIMATE.heightAtAsOf + elapsedBlocks;
  const remaining = Math.max(0, ESTIMATE.targetBlock - height);
  return { height, remaining, etaMs: nowMs + remaining * ESTIMATE.blockMs };
}

function renderCountdown() {
  const nowMs = Date.now();
  const { height, remaining, etaMs } = estimateState(nowMs);

  const blocksEl = document.getElementById('kpiBlocksRemaining');
  if (blocksEl) blocksEl.textContent = remaining.toLocaleString('en-US');
  const blocksSub = document.getElementById('kpiBlocksSub');
  if (blocksSub) blocksSub.textContent = `from estimated height ${height.toLocaleString('en-US')}`;

  const eta = new Date(etaMs);
  const etaEl = document.getElementById('kpiEta');
  if (etaEl) {
    etaEl.textContent = new Intl.DateTimeFormat('en-GB', {
      month: 'short', year: 'numeric', timeZone: 'UTC',
    }).format(eta);
  }

  const totalSeconds = Math.max(0, Math.floor((etaMs - nowMs) / 1000));
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const countEl = document.getElementById('halvingCountdown');
  if (countEl) {
    countEl.textContent = `${days}d ${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
  }

  const eraSpan = ESTIMATE.targetBlock - ESTIMATE.eraStartBlock;
  const eraDone = Math.min(eraSpan, Math.max(0, height - ESTIMATE.eraStartBlock));
  const pct = (eraDone / eraSpan) * 100;
  const fill = document.getElementById('eraProgressFill');
  if (fill) fill.style.width = `${pct.toFixed(2)}%`;
  const note = document.getElementById('eraProgressNote');
  if (note) {
    note.textContent = `Current era: block 840,000 → 1,050,000 · reward 3.125 BTC · ${pct.toFixed(1)}% of the era mined (estimate)`;
  }
}

tickClock();
renderCountdown();
setInterval(() => {
  tickClock();
  renderCountdown();
}, 1000);
