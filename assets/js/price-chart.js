/* Shared Price chart — same architecture/method as the Tokenomics
   detail Price card: hand-rolled SVG area chart sized in real
   container pixels, trend colour (green up / red down), dashed
   gridlines, price axis left, dates below, terminal ringed dot +
   clamped token chip, scrub tooltip, wheel/pinch zoom, drag pan
   while zoomed, double-tap reset, keyboard scrub/zoom.
   Data is passed in (snapshot-first on altcoin cases); this module
   never fetches. */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const fmtPrice = n => !Number.isFinite(n) ? '—'
  : '$' + n.toLocaleString('en-US', { minimumFractionDigits: Math.abs(n) >= 1 ? 2 : 4,
      maximumFractionDigits: Math.abs(n) >= 1 ? 2 : Math.abs(n) >= 0.01 ? 4 : 6 });
/* Compact market cap for the tooltip: $1.3B / $192.59B / $42.2M
   (en-US decimals, trailing zeros trimmed). */
export const fmtMcap = n => {
  if (!Number.isFinite(n) || n <= 0) return null;
  const trim = s => s.replace(/\.?0+$/, '');
  if (n >= 1e12) return '$' + trim((n / 1e12).toFixed(2)) + 'T';
  if (n >= 1e9) return '$' + trim((n / 1e9).toFixed(2)) + 'B';
  if (n >= 1e6) return '$' + trim((n / 1e6).toFixed(1)) + 'M';
  if (n >= 1e3) return '$' + trim((n / 1e3).toFixed(1)) + 'K';
  return '$' + Math.round(n).toLocaleString('en-US');
};

export function ensurePriceChartCss() {
  if (document.getElementById('priceChartCss')) return;
  const st = document.createElement('style');
  st.id = 'priceChartCss';
  st.textContent = `
.range-select select{min-height:34px;padding:5px 28px 5px 10px;border-radius:999px;border:1px solid var(--border);background:var(--surface);color:var(--ink);font-weight:700;cursor:pointer}
.chart-head{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:nowrap;margin:0 0 4px}.chart-head h2,.chart-head h3{margin:0}.chart-head .range-select{margin-left:auto;flex:none}
.readout{margin:2px 0 6px;min-height:22px;display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;font-family:'JetBrains Mono',ui-monospace,monospace;font-variant-numeric:tabular-nums;font-weight:700;overflow-wrap:anywhere}
.readout .ro-item{display:inline-flex;align-items:center;gap:5px}
.readout .ro-ic{width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;opacity:.75}
.readout .ro-sep{opacity:.45;font-weight:400}
.pct-up{color:#16a34a}.pct-down{color:#dc2626}
.price-tip .pct-up,.price-tip .pct-down{font-weight:700}
.price-wrap{position:relative;margin-inline:0;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;scrollbar-width:thin}
.price-wrap.loading .price-svg{opacity:.35}
.price-yaxis{position:absolute;left:0;top:0;z-index:3;pointer-events:none;font-family:'JetBrains Mono',ui-monospace,monospace;font-variant-numeric:tabular-nums;font-size:12px;color:var(--muted);background:linear-gradient(90deg,var(--surface) 84%,transparent)}
.price-yaxis span{position:absolute;right:8px;transform:translateY(-50%);white-space:nowrap;text-align:right}
.price-axis-tag{position:absolute;left:0;top:0;z-index:4;pointer-events:none;font-family:'JetBrains Mono',ui-monospace,monospace;font-variant-numeric:tabular-nums}
.price-axis-tag span{position:absolute;right:5px;transform:translateY(-50%);white-space:nowrap;background:var(--tag-bg,#26a17b);color:#fff;font-size:11.5px;font-weight:800;line-height:1;padding:5px 7px;border-radius:6px;box-shadow:0 4px 14px rgb(0 0 0/.35);opacity:0;transition:opacity .12s ease}
.price-axis-tag span::after{content:'';position:absolute;left:100%;top:50%;transform:translateY(-50%);border:5px solid transparent;border-right:0;border-left-color:var(--tag-bg,#26a17b)}
.price-axis-tag.on span{opacity:1}
.price-svg{width:100%;height:auto;display:block;touch-action:pan-x pan-y;cursor:grab;outline:none}
.price-svg:focus-visible{outline:2px solid #3B82F6;outline-offset:2px;border-radius:8px}
.price-tip{max-width:min(340px,calc(100vw - 56px));position:absolute;z-index:5;pointer-events:none;transform:translate(-50%,calc(-100% - 14px));background:var(--overlay-tooltip,#11141B);color:var(--ink);border:1px solid var(--border);border-radius:10px;padding:7px 10px;font-family:'JetBrains Mono',ui-monospace,monospace;font-variant-numeric:tabular-nums;font-size:12.5px;line-height:1.45;white-space:nowrap;opacity:0;transition:opacity .12s ease;box-shadow:0 8px 24px rgb(0 0 0/.45)}
.price-tip.on{opacity:1}
.price-tip b{display:block;font-size:13.5px}
.price-tip .tip-sep{opacity:.45;font-weight:400}
.price-tip .tip-mcap{font-weight:700}
.price-tip span{color:var(--muted)}
.price-now-chip{max-width:min(320px,calc(100vw - 56px));position:absolute;z-index:4;pointer-events:none;display:inline-flex;align-items:center;gap:6px;transform:translate(-50%,calc(-100% - 14px));background:var(--overlay-tooltip,#11141B);color:var(--ink);border:1px solid var(--border);border-radius:999px;padding:4px 10px 4px 5px;font-family:'JetBrains Mono',ui-monospace,monospace;font-variant-numeric:tabular-nums;font-size:12.5px;font-weight:700;white-space:nowrap;box-shadow:0 8px 24px rgb(0 0 0/.45)}
.price-now-chip img{width:18px;height:18px;border-radius:50%;flex:none}
.price-peak-pulse{fill:none;stroke:#8b5cf6;stroke-width:2.5;pointer-events:none;opacity:0}
.price-launch-note{display:inline-flex;margin:6px 0 0;padding:4px 10px;border:1px solid var(--border);border-radius:999px;color:var(--muted);font-size:12px}
.price-milestone{transition:opacity .12s ease}.price-milestone.scrubbing{opacity:0;pointer-events:none}
.chart-empty{display:grid;place-items:center;min-height:180px;text-align:center;color:var(--muted)}`;
  document.head.appendChild(st);
}

/* points: [[epochMs, value], ...] ascending. label: '30D' | 'MAX' …
   ath: { value, timeMs } and peak: { label, timeMs } optional
   milestone markers when in range (Peak = peak market-cap date,
   dot sits on the curve at that date).
   mcap: { currentUsd, currentPriceUsd, peakUsd, peakTimeMs } optional
   sourced market-cap anchors for the tooltip's MCap figure. */
export function drawPriceChart({ box, readout, sourceEl, points, label, symbol, image, sourceName, sourceUrl, ath, peak, launch, mcap }) {
  ensurePriceChartCss();
  if (!box) return false;
  let pts = (points || []).filter(p => Number.isFinite(p?.[0]) && Number.isFinite(p?.[1]));
  /* Exact ATH vertex: snapshot series often start AFTER the ATH
     (e.g. ICP series begins 2022-03-17, ATH $700.65 on
     2021-05-10) or only have a weekly point near it, so snapping
     landed on a wrong date/price/readout. Insert the sourced
     ATH date+price as a real vertex (MAX, or when inside the
     shown range) so marker, flyover and readout are exact. */
  if (ath && Number.isFinite(ath.timeMs) && Number.isFinite(ath.value) && pts.length >= 2
      && (label === 'MAX' || (ath.timeMs >= pts[0][0] && ath.timeMs <= pts[pts.length - 1][0]))) {
    const same = pts.findIndex(p => p[0] === ath.timeMs);
    if (same >= 0) pts = pts.map((p, i) => i === same ? [p[0], ath.value] : p);
    else pts = [...pts, [ath.timeMs, ath.value]].sort((a, b) => a[0] - b[0]);
  }
  if (sourceEl) { const su = sourceUrl || 'https://www.coingecko.com'; let fav = ''; try { fav = new URL(su).origin + '/favicon.ico'; } catch {}
    sourceEl.innerHTML = `<a href="${esc(su)}" target="_blank" rel="noopener" title="Source: ${esc(sourceName || 'CoinGecko')}" aria-label="Source: ${esc(sourceName || 'CoinGecko')}" style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px"><img src="${esc(fav)}" alt="${esc(sourceName || 'CoinGecko')}" width="22" height="22" style="width:22px;height:22px;border-radius:6px;object-fit:contain" onerror="this.remove()"><span>Source: ${esc(sourceName || 'CoinGecko')}</span></a>`; }
  if (pts.length < 2) {
    box.innerHTML = '<div class="chart-empty">No price history for this range.</div>';
    if (readout) readout.textContent = '—';
    return false;
  }
  const clientW = box.clientWidth || 720;
  const W = clientW < 520 ? 640 : Math.max(280, clientW); /* wide on phone: dates never overlap, drag/scroll sideways */
  const H = clientW < 520 ? 348 : 428, L = 76, R = 20, T = 56, B = 34; /* wide right gutter: terminal dot + price chip never touch the column border */
  const plotW = W - L - R, plotH = H - T - B;
  const x0 = pts[0][0], x1 = pts[pts.length - 1][0], fullSpan = Math.max(1, x1 - x0);
  const viewKey = `${label}|${pts.length}|${x0}|${x1}`;
  let vx0 = x0, vx1 = x1, y0 = 0, y1 = 1, idx = pts.length - 1, padLeft = 0;
  let fly = null; /* active flyover camera: x window + y domain tween together */
  if (box._priceView?.key === viewKey) { vx0 = box._priceView.vx0; vx1 = box._priceView.vx1; }
  /* Phone redraws (URL-bar resize) must not reset a landed
     flyover readout back to the last point. */
  if (box._priceIdx?.key === viewKey && box._priceIdx.idx < pts.length) idx = box._priceIdx.idx;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const clampView = () => {
    if (!Number.isFinite(vx0) || !Number.isFinite(vx1) || vx1 <= vx0) { vx0 = x0; vx1 = x1; }
    const span = clamp(vx1 - vx0, fullSpan / 60, fullSpan);
    vx0 = clamp(vx0, x0 - padLeft, x1 - span);
    vx1 = vx0 + span;
    box._priceView = { key: viewKey, vx0, vx1 };
  };
  clampView();
  const X = v => L + (v - vx0) / (vx1 - vx0) * plotW;
  const Y = v => T + (y1 - v) / (y1 - y0) * plotH;
  const up = pts[pts.length - 1][1] >= pts[0][1], color = up ? '#26a17b' : '#f6465d';
  const longRange = label === 'MAX' || label === '5Y' || label === '1Y';
  const fmtDate = (ts, full) => {
    const d = new Date(ts);
    if (label === '1D') return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + (full ? ' · ' + d.toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
    if (full || longRange) return d.toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' });
    return d.toLocaleDateString('en', { day: 'numeric', month: 'short' });
  };
  /* Adaptive axes: date labels follow the VISIBLE span (years on
     MAX, months mid-zoom, days close-up) and price labels gain
     decimals when the visible range is narrow, so both axes
     visibly rescale while the flyover camera moves. */
  const fmtAxisDate = ts => {
    const span = vx1 - vx0, d = new Date(ts), DAY = 86400000;
    if (span > 730 * DAY) return d.toLocaleDateString('en', { month: 'short', year: 'numeric' });
    if (span > 120 * DAY) return d.toLocaleDateString('en', { month: 'short', year: '2-digit' });
    if (span > 2 * DAY) return d.toLocaleDateString('en', { day: 'numeric', month: 'short' });
    return d.toLocaleDateString('en', { day: 'numeric', month: 'short' }) + ' ' +
      d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  };
  const fmtAxisPrice = (v, range) => {
    if (!Number.isFinite(v)) return '—';
    const step = Math.abs(range) / 4;
    /* Compact axis labels: never wider than the left gutter
       (BTC $97,000 not $97,000.00; micro prices $1.2e-5). */
    if (Math.abs(v) > 0 && Math.abs(v) < 0.001) return '$' + v.toExponential(1).replace('e-', 'e-');
    const dec = step >= 100 ? 0 : step >= 10 ? 1 : step >= 1 ? 2 : step >= 0.01 ? 4 : 6;
    return '$' + v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  };
  box.innerHTML = `<div class="price-wrap">
    <svg class="price-svg" style="width:${W}px;min-width:${W}px" viewBox="0 0 ${W} ${H}" role="img" tabindex="0"
      aria-label="${esc(symbol || '')} price chart, ${esc(label)}. Scroll or pinch to zoom, drag to pan, tap to inspect.">
      <g class="price-grid"></g>
      <g class="price-xlabels"></g>
      <clipPath id="price-clip-${viewKey.replace(/[^a-z0-9]/gi, '')}"><rect x="${L}" y="${T}" width="${plotW}" height="${plotH}"></rect></clipPath>
      <g clip-path="url(#price-clip-${viewKey.replace(/[^a-z0-9]/gi, '')})">
        <path class="price-area" fill="${color}" opacity="0.09"></path>
        <path class="price-line" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"></path>
        <g class="price-milestone"></g>
      </g>
      <line class="cross-v" y1="${T}" y2="${H - B}" style="stroke:var(--ink)" stroke-width="1" opacity="0.5"></line>
      <line class="cross-h" x1="${L}" x2="${W - R}" style="stroke:var(--ink)" stroke-width="1" opacity="0.3"></line>
      <circle class="price-now-halo" r="11" fill="none" stroke="${color}" stroke-width="1.5" opacity="0.55"></circle>
      <circle class="price-peak-pulse" r="8"></circle>
      <circle class="price-dot" r="5.5" fill="${color}" stroke="#0b0e13" stroke-width="2.5"></circle>
    </svg>
    <div class="price-yaxis" aria-hidden="true" style="width:${L}px;height:${H}px"></div>
    <div class="price-axis-tag" aria-hidden="true" style="width:${L}px;height:${H}px"><span></span></div>
    <div class="price-now-chip" aria-hidden="true">${image ? `<img src="${esc(image)}" alt="">` : ''}${fmtPrice(pts[pts.length - 1][1])}</div>
    <div class="price-tip" aria-hidden="true"></div>
  </div>${launch && Number.isFinite(launch.timeMs) && launch.timeMs < x0 ? `<span class="price-launch-note">Launched ${new Date(launch.timeMs).toLocaleDateString('en-US',{month:'short',year:'numeric',timeZone:'UTC'})} · chart starts ${new Date(x0).toLocaleDateString('en-US',{month:'short',year:'numeric',timeZone:'UTC'})}</span>` : ''}`;
  const svg = box.querySelector('svg'), tip = box.querySelector('.price-tip');
  const wrapEl = box.querySelector('.price-wrap');
  if (wrapEl && W > clientW) requestAnimationFrame(() => {
    /* Zoomed/flyover view: keep the landed vertex centred on
       phone instead of snapping back to the right edge. */
    wrapEl.scrollLeft = (vx1 - vx0) < fullSpan * 0.999
      ? Math.max(0, X(pts[idx][0]) - wrapEl.clientWidth / 2)
      : wrapEl.scrollWidth;
  });
  if (document.fonts?.ready) document.fonts.ready.then(() => { placeChip(); if (tipPt != null && tip.classList.contains('on')) placePinned(tip, tipPt); }).catch(() => {});
  const gridEl = box.querySelector('.price-grid'), xEl = box.querySelector('.price-xlabels');
  const yAxisEl = box.querySelector('.price-yaxis');
  const axisTag = box.querySelector('.price-axis-tag'), axisTagText = axisTag?.querySelector('span');
  const pinAxis = () => { if (wrapEl) { const t = `translateX(${wrapEl.scrollLeft}px)`; if (yAxisEl) yAxisEl.style.transform = t; if (axisTag) axisTag.style.transform = t; } };
  let scrollEndT = null;
  if (wrapEl) wrapEl.addEventListener('scroll', () => {
    pinAxis();
    /* Chip/tooltip are clamped to the visible viewport, so after
       any horizontal scroll (initial auto-scroll, flyover, manual
       drag) re-clamp them once scrolling settles. */
    placeChip(); if (tipPt != null && tip.classList.contains('on')) placePinned(tip, tipPt);
    clearTimeout(scrollEndT);
    scrollEndT = setTimeout(() => { const tipOn = tip.classList.contains('on'); update(); if (tipOn) show(idx, true); }, 140);
  }, { passive: true });
  /* Chip + tooltip are pinned to the VISIBLE column (like the
     y-axis), never to scroll-content coordinates measured once at
     draw time: horizontal scroll, flyover auto-scroll and font
     swap after measuring used to push the price chip past the
     card's outer border. Left is a visible-viewport coordinate,
     translateX(scrollLeft) carries it with the pinned axis, and
     the clamp keeps an 8px inset from both column edges. */
  let chipPt = null, tipPt = null;
  const placePinned = (el, contentX) => {
    if (!el) return;
    const viewL = wrapEl ? wrapEl.scrollLeft : 0;
    const viewW = wrapEl ? wrapEl.clientWidth : (svg.getBoundingClientRect().width || W);
    const half = (el.offsetWidth || 96) / 2;
    const lo = Math.min(L + half + 6, Math.max(half + 8, viewW / 2));
    const hi = Math.max(lo, viewW - half - 8);
    el.style.left = clamp(contentX - viewL, lo, hi) + 'px';
    el.style.transform = `translateX(${viewL}px) translate(-50%,calc(-100% - 14px))`;
  };
  const placeChip = () => { if (chipPt) placePinned(nowChipEl(), chipPt); };
  const nowChipEl = () => box.querySelector('.price-now-chip');
  const areaEl = box.querySelector('.price-area'), lineEl = box.querySelector('.price-line');
  const mileEl = box.querySelector('.price-milestone');
  const dot = box.querySelector('.price-dot'), cv = box.querySelector('.cross-v'), ch = box.querySelector('.cross-h');
  const nowChip = box.querySelector('.price-now-chip'), nowHalo = box.querySelector('.price-now-halo');
  const valueAt = ts => {
    if (ts <= x0) return pts[0][1];
    if (ts >= x1) return pts[pts.length - 1][1];
    let lo = 0, hi = pts.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (pts[mid][0] <= ts) lo = mid; else hi = mid; }
    const [ax, ay] = pts[lo], [bx, by] = pts[hi];
    return bx === ax ? ay : ay + (by - ay) * (ts - ax) / (bx - ax);
  };
  /* Tooltip MCap: price × circulating supply at that date. Supply
     is anchored to the sourced figures the page already shows —
     peak market cap at the Peak vertex and current market cap at
     the latest price — and log-interpolated between them, so the
     tooltip agrees with the Peak pill and the current stat at both
     ends instead of applying today's supply to early prices.
     One anchor only = that supply throughout; none = no MCap. */
  const supplyAnchors = (() => {
    const out = [], DAY = 86400000;
    if (mcap && Number.isFinite(mcap.peakUsd) && mcap.peakUsd > 0 && Number.isFinite(mcap.peakTimeMs)) {
      let best = null;
      for (const p of pts) if (p[0] >= mcap.peakTimeMs - 15 * DAY && p[0] <= mcap.peakTimeMs + 62 * DAY && (!best || p[1] > best[1])) best = p;
      const px = best ? best[1] : valueAt(mcap.peakTimeMs);
      if (px > 0) out.push([best ? best[0] : mcap.peakTimeMs, mcap.peakUsd / px]);
    }
    if (mcap && Number.isFinite(mcap.currentUsd) && mcap.currentUsd > 0) {
      const px = Number.isFinite(mcap.currentPriceUsd) && mcap.currentPriceUsd > 0
        ? mcap.currentPriceUsd : pts[pts.length - 1][1];
      if (px > 0) out.push([pts[pts.length - 1][0], mcap.currentUsd / px]);
    }
    return out.sort((a, b) => a[0] - b[0]);
  })();
  const mcapAt = (ts, price) => {
    if (!supplyAnchors.length || !(price > 0)) return null;
    let supply;
    if (ts <= supplyAnchors[0][0]) supply = supplyAnchors[0][1];
    else if (ts >= supplyAnchors[supplyAnchors.length - 1][0]) supply = supplyAnchors[supplyAnchors.length - 1][1];
    else {
      const i = supplyAnchors.findIndex(a => a[0] >= ts);
      const [ax, ay] = supplyAnchors[i - 1], [bx, by] = supplyAnchors[i];
      supply = bx === ax ? by
        : Math.exp(Math.log(ay) + (Math.log(by) - Math.log(ay)) * (ts - ax) / (bx - ax));
    }
    return fmtMcap(price * supply);
  };
  const visibleBounds = () => {
    let first = pts.findIndex(p => p[0] >= vx0);
    if (first < 0) first = pts.length - 1;
    let last = first;
    while (last + 1 < pts.length && pts[last + 1][0] <= vx1) last++;
    return [first, Math.max(first, last)];
  };
  const show = (i, withTip) => {
    const [first, last] = visibleBounds();
    idx = clamp(Math.round(i), first, last);
    box._priceIdx = { key: viewKey, idx };
    const p = pts[idx];
    const chg = (p[1] / pts[0][1] - 1) * 100;
    if (readout) {
      const upChg = chg >= 0;
      const ic = d => `<svg class="ro-ic" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
      readout.innerHTML =
        `<span class="ro-item">${image ? `<img src="${esc(image)}" alt="" width="18" height="18" style="width:18px;height:18px;border-radius:50%;object-fit:cover" onerror="this.remove()">` : ic('<path d="M12 2v20M17 6.5c-.8-1.2-2.6-2-5-2-3 0-5 1.6-5 3.8 0 5.4 10 3 10 7.4 0 2.2-2 3.8-5 3.8-2.4 0-4.2-.8-5-2"/>')}${fmtPrice(p[1])}</span>` +
        `<span class="ro-sep">·</span><span class="ro-item">${ic('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>')}${fmtDate(p[0], true)}</span>` +
        `<span class="ro-sep">·</span><span class="ro-item ${upChg ? 'pct-up' : 'pct-down'}">${ic(upChg ? '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>' : '<path d="m3 7 6 6 4-4 8 8"/><path d="M15 17h6v-6"/>')}${upChg ? '+' : ''}${chg.toFixed(2)}% (${label})</span>`;
    }
    dot.setAttribute('cx', clamp(X(p[0]),L,W-R).toFixed(1)); dot.setAttribute('cy', clamp(Y(p[1]),T,H-B).toFixed(1)); mileEl.classList.toggle('scrubbing', !!withTip);
    const cxp = clamp(X(p[0]), L, W - R), cyp = clamp(Y(p[1]), T, H - B);
    cv.setAttribute('x1', cxp.toFixed(1)); cv.setAttribute('x2', cxp.toFixed(1));
    ch.setAttribute('y1', cyp.toFixed(1)); ch.setAttribute('y2', cyp.toFixed(1));
    /* Live price label pinned on the left axis, exactly level
       with the clicked/scrubbed point (crosshair height), in the
       trend colour; hides when inspection ends. */
    if (axisTag && axisTagText) {
      if (withTip) {
        axisTagText.textContent = fmtAxisPrice(p[1], y1 - y0);
        axisTagText.style.top = cyp.toFixed(1) + 'px';
        axisTagText.style.setProperty('--tag-bg', pts[pts.length - 1][1] >= pts[0][1] ? '#26a17b' : '#f6465d');
        axisTag.classList.add('on'); pinAxis();
      } else axisTag.classList.remove('on');
    }
    if (withTip) {
      const r = svg.getBoundingClientRect();
      const mc = mcapAt(p[0], p[1]);
      tip.innerHTML = `<b>${fmtPrice(p[1])}${mc ? ` <span class="tip-sep">|</span> <span class="tip-mcap">MCap ${mc}</span>` : ''}</b><span>${fmtDate(p[0], true)} · </span><span class="${chg >= 0 ? 'pct-up' : 'pct-down'}">${chg >= 0 ? '+' : ''}${chg.toFixed(2)}%</span>`;
      tipPt = X(p[0]) / W * r.width;
      placePinned(tip, tipPt);
      tip.style.top = clamp(Y(p[1]) / H * r.height, (tip.offsetHeight || 54) + 18, r.height) + 'px';
      tip.classList.add('on');
    } else { tip.classList.remove('on'); tipPt = null; }
  };
  const update = () => {
    clampView();
    const seg = [[Math.max(vx0, x0), valueAt(Math.max(vx0, x0))], ...pts.filter(p => p[0] > vx0 && p[0] < vx1), [Math.min(vx1, x1), valueAt(Math.min(vx1, x1))]];
    const ys = seg.map(p => p[1]);
    const liveColor = pts[pts.length-1][1] >= pts[0][1] ? '#26a17b' : '#f6465d';
    lineEl.setAttribute('stroke', liveColor); areaEl.setAttribute('fill', liveColor); dot.setAttribute('fill', liveColor); nowHalo.setAttribute('stroke', liveColor);
    let ty0 = Math.min(...ys), ty1 = Math.max(...ys);
    const padY = Math.max((ty1 - ty0) * 0.14, Math.abs(ty1) * 0.002, 1e-9);
    ty0 -= padY; ty1 += padY;
    if (fly) {
      /* Camera move: price axis rescales smoothly (geometric
         interpolation, prices are positive) instead of jumping
         each time a point enters/leaves the window. */
      const e = fly.e, geo = (a, b) => (a > 0 && b > 0)
        ? Math.exp(Math.log(a) + (Math.log(b) - Math.log(a)) * e)
        : a + (b - a) * e;
      y0 = geo(fly.fromY0, fly.toY0); y1 = geo(fly.fromY1, fly.toY1);
      if (!(y1 > y0)) { y0 = ty0; y1 = ty1; }
    } else { y0 = ty0; y1 = ty1; }
    const d = seg.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join(' ');
    lineEl.setAttribute('d', d);
    areaEl.setAttribute('d', `${d} L${X(Math.min(vx1, x1)).toFixed(1)} ${H - B} L${X(Math.max(vx0, x0)).toFixed(1)} ${H - B} Z`);
    const ticks = [0, 0.25, 0.5, 0.75, 1].map(f => y0 + (y1 - y0) * f);
    gridEl.innerHTML = ticks.map(v =>
      `<line x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" style="stroke:var(--ink)" stroke-width="1" opacity="0.08"></line>`).join('');
    /* Price axis labels live in a pinned overlay, NOT inside the
       horizontally scrolling SVG: on phone the 640px chart is
       scrolled right (latest/flyover), which used to push the
       whole left axis gutter off-screen. The overlay is shifted
       by scrollLeft so labels stay visible at the left edge. */
    if (yAxisEl) { yAxisEl.innerHTML = ticks.map(v =>
      `<span style="top:${Y(v).toFixed(1)}px">${fmtAxisPrice(v, y1 - y0)}</span>`).join(''); pinAxis(); }
    const fractions = W < 440 ? [0, 0.5, 1] : [0, 0.33, 0.66, 1];
    xEl.innerHTML = fractions.map((f, i) => {
      const v = vx0 + (vx1 - vx0) * f;
      return `<text x="${clamp(X(v), L, W - R).toFixed(1)}" y="${H - 12}" style="fill:var(--muted)" font-family="'JetBrains Mono',monospace" font-size="12" text-anchor="${i === 0 ? 'start' : i === fractions.length - 1 ? 'end' : 'middle'}">${fmtAxisDate(v)}</text>`;
    }).join('');
    /* Milestone markers sit on EXACT chart vertices (real data
       points), never interpolated on a slope: Peak dates are often
       month-precision (parsed as the 1st), so the Peak dot snaps
       to the highest vertex in the peak window; ATH snaps to the
       nearest vertex to its date. Label reads "Peak MCap $…". */
    const DAY = 86400000;
    const vertexMax = (t, before, after) => {
      let best = null;
      for (const p of pts) if (p[0] >= t - before && p[0] <= t + after && (!best || p[1] > best[1])) best = p;
      return best;
    };
    const vertexNear = t => pts.reduce((b, p) => Math.abs(p[0] - t) < Math.abs(b[0] - t) ? p : b, pts[0]);
    const inView = p => p && p[0] >= vx0 && p[0] <= vx1;
    /* Peak window can be empty when the snapshot series starts
       years after the peak (POL/THETA/OM/FTT/HBAR/REP/WBT/CFX/XDC):
       fall back to the vertex nearest in time to the peak date so
       the Peak box + flyover exist on every case, never a dead
       button. The box label still carries the sourced peak year. */
    const peakV = peak?.label && Number.isFinite(peak.timeMs) ? vertexMax(peak.timeMs, 15 * DAY, 62 * DAY) : null;
    const athV = ath && Number.isFinite(ath.timeMs) && Number.isFinite(ath.value) ? vertexNear(ath.timeMs) : null;
    const timeIn = t => Number.isFinite(t) && t >= vx0 && t <= vx1;
    /* Strict real-date gating: never clamp Launch/Peak onto the
       first series point. Out-of-range Launch renders as the
       non-chart chip below instead. */
    const peakIn = inView(peakV) && timeIn(peak?.timeMs), athIn = inView(athV) && timeIn(ath?.timeMs);
    const launchV = launch && timeIn(launch.timeMs) ? pts.find(p => p[0] >= launch.timeMs) : null;
    const launchIn = inView(launchV);
    const monY = t => new Date(t).toLocaleDateString('en-US',{month:'short',year:'numeric',timeZone:'UTC'});
    const marks = [];
    const merged = athIn && peakIn && Math.abs(X(athV[0]) - X(peakV[0])) < plotW * 0.15;
    if (merged) marks.push({ key:'peak-ath', v:athV, color:'#8b5cf6', lines:[`Peak ATH · ${fmtPrice(ath.value)}`, `MCap ${String(peak.label).replace(/^Peak\s+/i,'')} · ${monY(peak.timeMs)}`] });
    else {
      if (athIn) marks.push({ key:'ath', v:athV, color:'#f59e0b', lines:[`ATH ${fmtPrice(ath.value)} · ${monY(ath.timeMs)}`] });
      if (peakIn) marks.push({ key:'peak', v:peakV, color:'#8b5cf6', lines:[`Peak MCap ${String(peak.label).replace(/^Peak\s+/i,'')} · ${monY(peak.timeMs)}`] });
    }
    if (launchIn) marks.push({ key:'launch', v:launchV, color:'#22c55e', lines:[`Launch · ${monY(launch.timeMs)}`] });
    const placed = [];
    marks.sort((a,b)=>Y(a.v[1])-Y(b.v[1]));
    /* Lines/dots first, opaque pills last (z-20 equivalent): the
       dashed line starts BELOW its pill, never slices text. */
    const geom = marks.map(m=>{
      const mx=clamp(X(m.v[0]),L,W-R), my=clamp(Y(m.v[1]),T,H-B);
      const bh=m.lines.length>1?38:20;
      const bw=Math.min(plotW-4, Math.max(...m.lines.map(t=>t.length))*7+20);
      const bx=clamp(mx-bw/2,L+2,Math.max(L+2,W-R-bw-2));
      let by=clamp(Math.min(my-bh-10, 8), 4, H-B-bh-2);
      for(let k=0;k<10 && placed.some(q=>bx<q.x+q.w+4&&bx+bw+4>q.x&&by<q.y+q.h+4&&by+bh+4>q.y);k++) by=clamp(by+24,4,H-B-bh-2);
      placed.push({x:bx,y:by,w:bw,h:bh});
      return {...m,mx,my,bx,by,bw,bh};
    });
    mileEl.innerHTML = geom.map(m=>`<line x1="${m.mx.toFixed(1)}" x2="${m.mx.toFixed(1)}" y1="${(m.by+m.bh).toFixed(1)}" y2="${H-B}" stroke="${m.color}" stroke-width="1.2" stroke-dasharray="4 4" opacity="0.85"></line><circle cx="${m.mx.toFixed(1)}" cy="${m.my.toFixed(1)}" r="4.5" fill="${m.color}" stroke="#0b0e13" stroke-width="2"></circle>`).join('')
      + geom.map(m=>`<g class="price-marker-box" data-marker="${m.key}"><rect x="${m.bx.toFixed(1)}" y="${m.by.toFixed(1)}" width="${m.bw.toFixed(1)}" height="${m.bh}" rx="8" style="fill:var(--surface)" stroke="${m.color}" stroke-width="1.2"></rect>${m.lines.map((t,i)=>`<text x="${(m.bx+m.bw/2).toFixed(1)}" y="${(m.by+(m.lines.length>1?13+i*16:m.bh/2+0.5)).toFixed(1)}" fill="${m.color}" font-family="'JetBrains Mono',monospace" font-size="11.5" font-weight="700" text-anchor="middle" dominant-baseline="middle">${esc(t)}</text>`).join('')}</g>`).join('');
    const lastP = pts[pts.length - 1], nowVisible = lastP[0] >= vx0 && lastP[0] <= vx1;
    nowHalo.style.display = nowVisible ? '' : 'none';
    nowChip.style.display = nowVisible ? '' : 'none';
    if (nowVisible) {
      const nx = X(lastP[0]), ny = Y(lastP[1]);
      nowHalo.setAttribute('cx', nx.toFixed(1)); nowHalo.setAttribute('cy', ny.toFixed(1));
      const r = svg.getBoundingClientRect();
      chipPt = r.width ? nx / W * r.width : nx;
      placePinned(nowChip, chipPt);
      nowChip.style.top = (r.height ? clamp(ny / H * r.height, (nowChip.offsetHeight || 28) + 18, r.height) : ny) + 'px';
    } else chipPt = null;
    show(idx, false);
  };
  const scrub = e => {
    if (!Number.isFinite(e.clientX)) return;
    const r = svg.getBoundingClientRect();
    if (!r.width) return;
    const ratio = clamp(((e.clientX - r.left) / r.width * W - L) / plotW, 0, 1);
    const at = vx0 + ratio * (vx1 - vx0);
    const [first, last] = visibleBounds();
    let best = first;
    for (let i = first + 1; i <= last; i++) if (Math.abs(pts[i][0] - at) < Math.abs(pts[best][0] - at)) best = i;
    show(best, true);
  };
  const zoomAt = (clientX, factor) => {
    if (!Number.isFinite(clientX) || !Number.isFinite(factor) || factor <= 0) return;
    const r = svg.getBoundingClientRect();
    if (!r.width) return;
    const ratio = clamp(((clientX - r.left) / r.width * W - L) / plotW, 0, 1);
    const at = vx0 + ratio * (vx1 - vx0);
    const span = clamp((vx1 - vx0) * clamp(factor, 0.2, 5), fullSpan / 60, fullSpan);
    vx0 = at - ratio * span; vx1 = vx0 + span; update();
  };
  const pointers = new Map(); let panStart = null, pinchStart = null;
  svg.addEventListener('wheel', e => { e.preventDefault(); fly = null; zoomAt(e.clientX, e.deltaY < 0 ? 0.82 : 1.22); }, { passive: false });
  svg.addEventListener('dblclick', () => { fly = null; padLeft = 0; vx0 = x0; vx1 = x1; idx = pts.length - 1; update(); });
  svg.addEventListener('pointerdown', e => {
    fly = null; /* user grabs the chart: camera yields instantly */
    if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { svg.setPointerCapture(e.pointerId); } catch {}
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchStart = { d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), mid: (a.x + b.x) / 2, vx0, vx1 };
      panStart = null; tip.classList.remove('on'); axisTag?.classList.remove('on');
    } else { panStart = { x: e.clientX, vx0, vx1, moved: false }; scrub(e); }
  });
  svg.addEventListener('pointermove', e => {
    if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) return;
    if (!pointers.has(e.pointerId)) { if (e.pointerType === 'mouse') scrub(e); return; }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2 && pinchStart) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y), r = svg.getBoundingClientRect();
      if (d > 0 && r.width) {
        const span = clamp((pinchStart.vx1 - pinchStart.vx0) * clamp(pinchStart.d / d, 0.2, 5), fullSpan / 60, fullSpan);
        const startRatio = clamp(((pinchStart.mid - r.left) / r.width * W - L) / plotW, 0, 1);
        const midRatio = clamp((((a.x + b.x) / 2 - r.left) / r.width * W - L) / plotW, 0, 1);
        const at = pinchStart.vx0 + startRatio * (pinchStart.vx1 - pinchStart.vx0);
        vx0 = at - midRatio * span; vx1 = vx0 + span; update();
      }
      return;
    }
    if (panStart && vx1 - vx0 < fullSpan * 0.999) {
      const dx = e.clientX - panStart.x;
      if (Math.abs(dx) > 4) panStart.moved = true;
      if (panStart.moved) {
        const r = svg.getBoundingClientRect();
        if (!r.width) return;
        const shift = -dx / r.width * W / plotW * (panStart.vx1 - panStart.vx0);
        vx0 = panStart.vx0 + shift; vx1 = panStart.vx1 + shift; update();
        return;
      }
    }
    scrub(e);
  });
  const endPointer = e => {
    pointers.delete(e.pointerId);
    pinchStart = null;
    if (pointers.size === 1) {
      const [p] = [...pointers.values()];
      panStart = { x: p.x, vx0, vx1, moved: false };
    } else if (!pointers.size) panStart = null;
  };
  svg.addEventListener('pointerup', endPointer);
  svg.addEventListener('pointercancel', endPointer);
  svg.addEventListener('pointerleave', () => { if (!pointers.size) show(idx, false); });
  svg.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(idx - 1, true); }
    if (e.key === 'ArrowRight') { e.preventDefault(); show(idx + 1, true); }
    if (e.key === '+' || e.key === '=') { e.preventDefault(); const r = svg.getBoundingClientRect(); zoomAt(r.left + r.width / 2, 0.7); }
    if (e.key === '-') { e.preventDefault(); const r = svg.getBoundingClientRect(); zoomAt(r.left + r.width / 2, 1.4); }
    if (e.key === '0') { e.preventDefault(); padLeft = 0; vx0 = x0; vx1 = x1; idx = pts.length - 1; update(); }
  });
  /* Flyover: animate the view window to the exact Peak vertex,
     land the scrub dot + tooltip on it, pulse a ring there. */
  const focusVertex = (best, bestI, pulseColor) => {
    const DAY = 86400000;
    if (!best) return false;
    const span = Math.max(fullSpan / 14, 120 * DAY);
    padLeft = span * 0.5; /* Peak near series start still lands centre-frame */
    const t0 = { vx0, vx1 };
    let t1x0 = best[0] - span * 0.42; t1x0 = clamp(t1x0, x0 - padLeft, Math.max(x0 - padLeft, x1 - span));
    const t1 = { vx0: t1x0, vx1: t1x0 + span };
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pulse = box.querySelector('.price-peak-pulse');
    const land = () => {
      idx = bestI; update(); show(bestI, true); setTimeout(() => { tip.classList.remove('on'); axisTag?.classList.remove('on'); }, 2800);
      if (pulse && !reduced) {
        pulse.setAttribute('stroke', pulseColor || '#8b5cf6');
        pulse.setAttribute('cx', clamp(X(best[0]), L, W - R).toFixed(1)); pulse.setAttribute('cy', clamp(Y(best[1]), T, H - B).toFixed(1));
        pulse.animate([{ r: 8, opacity: .95 }, { r: 34, opacity: 0 }], { duration: 950, easing: 'cubic-bezier(.2,.7,.3,1)', iterations: 2 });
      }
      const wrap = box.querySelector('.price-wrap');
      if (wrap && wrap.scrollWidth > wrap.clientWidth) {
        const r = svg.getBoundingClientRect();
        wrap.scrollTo({ left: Math.max(0, X(best[0]) / W * r.width - wrap.clientWidth / 2), behavior: reduced ? 'auto' : 'smooth' });
      }
    };
    if (reduced) { vx0 = t1.vx0; vx1 = t1.vx1; land(); return true; }
    /* Adaptive camera: x window, y domain, axis labels and the
       phone's horizontal scroll all move together in one
       ease-in-out flight, landing on the exact vertex. */
    const segTo = [[Math.max(t1.vx0, x0), valueAt(Math.max(t1.vx0, x0))],
      ...pts.filter(p => p[0] > t1.vx0 && p[0] < t1.vx1),
      [Math.min(t1.vx1, x1), valueAt(Math.min(t1.vx1, x1))]];
    let toY0 = Math.min(...segTo.map(p => p[1])), toY1 = Math.max(...segTo.map(p => p[1]));
    const padTo = Math.max((toY1 - toY0) * 0.14, Math.abs(toY1) * 0.002, 1e-9);
    toY0 -= padTo; toY1 += padTo;
    const cam = { e: 0, fromY0: y0, fromY1: y1, toY0, toY1 };
    fly = cam;
    const start = performance.now(), dur = 1150;
    const step = now => {
      if (fly !== cam) return; /* superseded or user grabbed chart */
      const k = Math.min(1, (now - start) / dur);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      cam.e = e;
      vx0 = t0.vx0 + (t1.vx0 - t0.vx0) * e; vx1 = t0.vx1 + (t1.vx1 - t0.vx1) * e;
      idx = bestI; update();
      const wrap = box.querySelector('.price-wrap');
      if (wrap && wrap.scrollWidth > wrap.clientWidth) {
        const r = svg.getBoundingClientRect();
        wrap.scrollLeft = Math.max(0, X(best[0]) / W * r.width - wrap.clientWidth / 2);
      }
      if (k < 1) requestAnimationFrame(step);
      else { fly = null; vx0 = t1.vx0; vx1 = t1.vx1; land(); }
    };
    requestAnimationFrame(step);
    return true;
  };
  box._focusPeak = () => {
    const DAY = 86400000;
    if (!peak?.label || !Number.isFinite(peak.timeMs)) return false;
    let best = null, bestI = -1;
    pts.forEach((p, i) => { if (p[0] >= peak.timeMs - 15 * DAY && p[0] <= peak.timeMs + 62 * DAY && (!best || p[1] > best[1])) { best = p; bestI = i; } });
    if (!best) /* series starts after the peak window: nearest vertex in time, same fallback as the marker */
      pts.forEach((p, i) => { if (!best || Math.abs(p[0] - peak.timeMs) < Math.abs(best[0] - peak.timeMs)) { best = p; bestI = i; } });
    return focusVertex(best, bestI, '#8b5cf6');
  };
  box._focusAth = () => {
    if (!ath || !Number.isFinite(ath.timeMs)) return false;
    let bestI = 0;
    pts.forEach((p, i) => { if (Math.abs(p[0] - ath.timeMs) < Math.abs(pts[bestI][0] - ath.timeMs)) bestI = i; });
    return focusVertex(pts[bestI], bestI, '#f59e0b');
  };
  box._focusNow = () => focusVertex(pts[pts.length - 1], pts.length - 1, '#38bdf8');
  box._focusLaunch = () => {
    if (!launch || !Number.isFinite(launch.timeMs)) return false;
    let bestI = pts.findIndex(p => p[0] >= launch.timeMs);
    if (bestI < 0) { if (launch.timeMs > x1) return false; bestI = 0; }
    return focusVertex(pts[bestI], bestI, '#22c55e');
  };
  update();
  box._ro?.disconnect();
  let lastW = clientW;
  box._ro = new ResizeObserver(() => {
    const w = box.clientWidth;
    if (w && Math.abs(w - lastW) > 24) { lastW = w; drawPriceChart({ box, readout, sourceEl, points, label, symbol, image, sourceName, sourceUrl, ath, peak, launch, mcap }); }
  });
  box._ro.observe(box);
  return true;
}
