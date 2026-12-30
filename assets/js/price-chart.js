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
  : '$' + n.toLocaleString('en', { minimumFractionDigits: Math.abs(n) >= 1 ? 0 : 4,
      maximumFractionDigits: Math.abs(n) >= 1000 ? 0 : Math.abs(n) >= 1 ? 2 : Math.abs(n) >= 0.01 ? 4 : 6 });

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
.price-svg{width:100%;height:auto;display:block;touch-action:pan-x pan-y;cursor:grab;outline:none}
.price-svg:focus-visible{outline:2px solid #3B82F6;outline-offset:2px;border-radius:8px}
.price-tip{position:absolute;z-index:5;pointer-events:none;transform:translate(-50%,calc(-100% - 14px));background:var(--overlay-tooltip,#11141B);color:var(--ink);border:1px solid var(--border);border-radius:10px;padding:7px 10px;font-family:'JetBrains Mono',ui-monospace,monospace;font-variant-numeric:tabular-nums;font-size:12.5px;line-height:1.45;white-space:nowrap;opacity:0;transition:opacity .12s ease;box-shadow:0 8px 24px rgb(0 0 0/.45)}
.price-tip.on{opacity:1}
.price-tip b{display:block;font-size:13.5px}
.price-tip span{color:var(--muted)}
.price-now-chip{position:absolute;z-index:4;pointer-events:none;display:inline-flex;align-items:center;gap:6px;transform:translate(-50%,calc(-100% - 14px));background:var(--overlay-tooltip,#11141B);color:var(--ink);border:1px solid var(--border);border-radius:999px;padding:4px 10px 4px 5px;font-family:'JetBrains Mono',ui-monospace,monospace;font-variant-numeric:tabular-nums;font-size:12.5px;font-weight:700;white-space:nowrap;box-shadow:0 8px 24px rgb(0 0 0/.45)}
.price-now-chip img{width:18px;height:18px;border-radius:50%;flex:none}
.price-peak-pulse{fill:none;stroke:#8b5cf6;stroke-width:2.5;pointer-events:none;opacity:0}
.chart-empty{display:grid;place-items:center;min-height:180px;text-align:center;color:var(--muted)}`;
  document.head.appendChild(st);
}

/* points: [[epochMs, value], ...] ascending. label: '30D' | 'MAX' …
   ath: { value, timeMs } and peak: { label, timeMs } optional
   milestone markers when in range (Peak = peak market-cap date,
   dot sits on the curve at that date). */
export function drawPriceChart({ box, readout, sourceEl, points, label, symbol, image, sourceName, sourceUrl, ath, peak, launch }) {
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
    sourceEl.innerHTML = `<a href="${esc(su)}" target="_blank" rel="noopener" title="Source: ${esc(sourceName || 'CoinGecko')}" aria-label="Source: ${esc(sourceName || 'CoinGecko')}" style="display:inline-flex;align-items:center"><img src="${esc(fav)}" alt="${esc(sourceName || 'CoinGecko')}" width="22" height="22" style="width:22px;height:22px;border-radius:6px;object-fit:contain" onerror="this.parentElement.textContent='${esc(sourceName || 'CoinGecko')}'"></a>`; }
  if (pts.length < 2) {
    box.innerHTML = '<div class="chart-empty">No price history for this range.</div>';
    if (readout) readout.textContent = '—';
    return false;
  }
  const clientW = box.clientWidth || 720;
  const W = clientW < 520 ? 640 : Math.max(280, clientW); /* wide on phone: dates never overlap, drag/scroll sideways */
  const H = clientW < 520 ? 300 : 380, L = 68, R = 64, T = 16, B = 34; /* wide right gutter: terminal dot + price chip never touch the column border */
  const plotW = W - L - R, plotH = H - T - B;
  const x0 = pts[0][0], x1 = pts[pts.length - 1][0], fullSpan = Math.max(1, x1 - x0);
  const viewKey = `${label}|${pts.length}|${x0}|${x1}`;
  let vx0 = x0, vx1 = x1, y0 = 0, y1 = 1, idx = pts.length - 1, padLeft = 0;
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
    <div class="price-now-chip" aria-hidden="true">${image ? `<img src="${esc(image)}" alt="">` : ''}${fmtPrice(pts[pts.length - 1][1])}</div>
    <div class="price-tip" aria-hidden="true"></div>
  </div>`;
  const svg = box.querySelector('svg'), tip = box.querySelector('.price-tip');
  const wrapEl = box.querySelector('.price-wrap');
  if (wrapEl && W > clientW) requestAnimationFrame(() => {
    /* Zoomed/flyover view: keep the landed vertex centred on
       phone instead of snapping back to the right edge. */
    wrapEl.scrollLeft = (vx1 - vx0) < fullSpan * 0.999
      ? Math.max(0, X(pts[idx][0]) - wrapEl.clientWidth / 2)
      : wrapEl.scrollWidth;
  });
  const gridEl = box.querySelector('.price-grid'), xEl = box.querySelector('.price-xlabels');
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
    dot.setAttribute('cx', X(p[0]).toFixed(1)); dot.setAttribute('cy', Y(p[1]).toFixed(1));
    cv.setAttribute('x1', X(p[0]).toFixed(1)); cv.setAttribute('x2', X(p[0]).toFixed(1));
    ch.setAttribute('y1', Y(p[1]).toFixed(1)); ch.setAttribute('y2', Y(p[1]).toFixed(1));
    if (withTip) {
      const r = svg.getBoundingClientRect();
      tip.innerHTML = `<b>${fmtPrice(p[1])}</b><span>${fmtDate(p[0], true)} · </span><span class="${chg >= 0 ? 'pct-up' : 'pct-down'}">${chg >= 0 ? '+' : ''}${chg.toFixed(2)}%</span>`;
      const half = (tip.offsetWidth || 144) / 2;
      tip.style.left = clamp(X(p[0]) / W * r.width, L / W * r.width + half + 24, Math.max(L / W * r.width + half + 24, (W - R) / W * r.width - half - 24)) + 'px';
      tip.style.top = clamp(Y(p[1]) / H * r.height, (tip.offsetHeight || 54) + 18, r.height) + 'px';
      tip.classList.add('on');
    } else tip.classList.remove('on');
  };
  const update = () => {
    clampView();
    const seg = [[Math.max(vx0, x0), valueAt(Math.max(vx0, x0))], ...pts.filter(p => p[0] > vx0 && p[0] < vx1), [Math.min(vx1, x1), valueAt(Math.min(vx1, x1))]];
    const ys = seg.map(p => p[1]);
    y0 = Math.min(...ys); y1 = Math.max(...ys);
    const padY = Math.max((y1 - y0) * 0.14, Math.abs(y1) * 0.002, 1e-9);
    y0 -= padY; y1 += padY;
    const d = seg.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join(' ');
    lineEl.setAttribute('d', d);
    areaEl.setAttribute('d', `${d} L${X(Math.min(vx1, x1)).toFixed(1)} ${H - B} L${X(Math.max(vx0, x0)).toFixed(1)} ${H - B} Z`);
    gridEl.innerHTML = [0, 0.25, 0.5, 0.75, 1].map(f => y0 + (y1 - y0) * f).map(v =>
      `<line x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" style="stroke:var(--ink)" stroke-width="1" opacity="0.08"></line><text x="${L - 8}" y="${Y(v).toFixed(1)}" style="fill:var(--muted)" font-family="'JetBrains Mono',monospace" font-size="12" text-anchor="end" dominant-baseline="middle">${fmtPrice(v)}</text>`).join('');
    const fractions = W < 440 ? [0, 0.5, 1] : [0, 0.33, 0.66, 1];
    xEl.innerHTML = fractions.map((f, i) => {
      const v = vx0 + (vx1 - vx0) * f;
      return `<text x="${clamp(X(v), L, W - R).toFixed(1)}" y="${H - 12}" style="fill:var(--muted)" font-family="'JetBrains Mono',monospace" font-size="12" text-anchor="${i === 0 ? 'start' : i === fractions.length - 1 ? 'end' : 'middle'}">${fmtDate(v)}</text>`;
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
    const peakV = peak?.label && Number.isFinite(peak.timeMs)
      ? (vertexMax(peak.timeMs, 15 * DAY, 62 * DAY) || vertexNear(peak.timeMs)) : null;
    const athV = ath && Number.isFinite(ath.timeMs) && Number.isFinite(ath.value) ? vertexNear(ath.timeMs) : null;
    /* ATH vertex is exact (inserted), so its own date gates it.
       Launch/Peak often predate the snapshot series (Launch box
       showed on only 15/137 cases in MAX): their dot sits on the
       first/nearest real vertex, so in MAX (default + flyover)
       the box shows whenever that vertex is in view, labelled
       with the sourced milestone year. In shorter ranges the
       milestone's own date must be in view, so a 2013 launch
       never renders on a 30D window. */
    const timeIn = t => Number.isFinite(t) && t >= vx0 && t <= vx1;
    const mileIn = t => timeIn(t) || label === 'MAX';
    const peakIn = inView(peakV) && mileIn(peak?.timeMs), athIn = inView(athV) && timeIn(ath?.timeMs);
    const launchV = launch && Number.isFinite(launch.timeMs) ? (pts.find(p => p[0] >= launch.timeMs) || (launch.timeMs > x1 ? null : pts[0])) : null;
    const launchIn = inView(launchV) && mileIn(launch?.timeMs);
    const launchText = launchIn ? `Launch · ${new Date(launch.timeMs).getUTCFullYear()}` : '';
    const peakText = peakIn ? String(peak.label).replace(/^Peak\s+/i, 'Peak MCap ') + ' · ' + new Date(peak.timeMs).getUTCFullYear() : '';
    const athText = athIn ? `ATH ${fmtPrice(ath.value)} · ${new Date(ath.timeMs).getUTCFullYear()}` : '';
    /* Each milestone gets its OWN boxed label anchored directly
       above its exact vertex (Launch box above the Launch dot,
       ATH box above the ATH dot, Peak box above the Peak dot),
       centred on the marker line and clamped inside the plot.
       Boxes never overlap: when two markers sit close (e.g.
       Launch flyover zoom with ATH at the top), the later box
       staggers down/up in 24px steps to the first free slot,
       still tied to its own dashed line. */
    const marks = [];
    if (athIn) marks.push({ key: 'ath', v: athV, color: '#f59e0b', text: athText });
    if (peakIn) marks.push({ key: 'peak', v: peakV, color: '#8b5cf6', text: peakText });
    if (launchIn) marks.push({ key: 'launch', v: launchV, color: '#22c55e', text: launchText });
    const BOX_H = 20, placed = [];
    /* Highest dot first so ATH/Peak keep the top slot; Launch
       (usually lower) then sits above its own dot below them. */
    marks.sort((a, b) => Y(a.v[1]) - Y(b.v[1]));
    mileEl.innerHTML = marks.map(m => {
      const mx = X(m.v[0]), my = Y(m.v[1]); /* exact vertex */
      const bw = Math.min(W - L - R - 4, m.text.length * 7 + 18);
      const bx = clamp(mx - bw / 2, L + 2, Math.max(L + 2, W - R - bw - 2));
      const topMax = H - B - BOX_H - 2;
      const cands = [my - BOX_H - 10, T + 2, my + 12];
      for (let s = 1; s <= 8; s++) { cands.push(my - BOX_H - 10 + s * 24, my - BOX_H - 10 - s * 24, T + 2 + s * 24); }
      let by = clamp(cands[0], T + 2, topMax), bestScore = Infinity;
      for (const c of cands) {
        const y = clamp(c, T + 2, topMax);
        const clash = placed.reduce((n, p) =>
          n + (bx < p.x + p.w + 4 && bx + bw + 4 > p.x && y < p.y + BOX_H + 4 && y + BOX_H + 4 > p.y ? 1 : 0), 0);
        const score = clash * 1000 + Math.abs(y - (my - BOX_H - 10));
        if (score < bestScore) { bestScore = score; by = y; }
        if (!clash && Math.abs(y - (my - BOX_H - 10)) < 1) break;
      }
      placed.push({ x: bx, y: by, w: bw });
      return `<line x1="${mx.toFixed(1)}" x2="${mx.toFixed(1)}" y1="${T}" y2="${H - B}" stroke="${m.color}" stroke-width="1.2" stroke-dasharray="4 4" opacity="0.85"></line>
        <circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="4.5" fill="${m.color}" stroke="#0b0e13" stroke-width="2"></circle>
        <g class="price-marker-box" data-marker="${m.key}">
          <rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${bw.toFixed(1)}" height="${BOX_H}" rx="7" style="fill:var(--surface)" fill-opacity="0.94" stroke="${m.color}" stroke-width="1.2"></rect>
          <text x="${(bx + bw / 2).toFixed(1)}" y="${(by + BOX_H / 2 + 0.5).toFixed(1)}" fill="${m.color}" font-family="'JetBrains Mono',monospace" font-size="11.5" font-weight="700" text-anchor="middle" dominant-baseline="middle">${esc(m.text)}</text>
        </g>`;
    }).join('');
    const lastP = pts[pts.length - 1], nowVisible = lastP[0] >= vx0 && lastP[0] <= vx1;
    nowHalo.style.display = nowVisible ? '' : 'none';
    nowChip.style.display = nowVisible ? '' : 'none';
    if (nowVisible) {
      const nx = X(lastP[0]), ny = Y(lastP[1]);
      nowHalo.setAttribute('cx', nx.toFixed(1)); nowHalo.setAttribute('cy', ny.toFixed(1));
      const r = svg.getBoundingClientRect();
      const chipHalf = (nowChip.offsetWidth || 96) / 2;
      nowChip.style.left = clamp(r.width ? nx / W * r.width : nx, (r.width ? L / W * r.width : L) + chipHalf + 24, Math.max((r.width ? L / W * r.width : L) + chipHalf + 24, (r.width ? (W - R) / W * r.width : W - R) - chipHalf - 24)) + 'px';
      nowChip.style.top = (r.height ? clamp(ny / H * r.height, (nowChip.offsetHeight || 28) + 18, r.height) : ny) + 'px';
    }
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
  svg.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.deltaY < 0 ? 0.82 : 1.22); }, { passive: false });
  svg.addEventListener('dblclick', () => { padLeft = 0; vx0 = x0; vx1 = x1; idx = pts.length - 1; update(); });
  svg.addEventListener('pointerdown', e => {
    if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { svg.setPointerCapture(e.pointerId); } catch {}
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchStart = { d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), mid: (a.x + b.x) / 2, vx0, vx1 };
      panStart = null; tip.classList.remove('on');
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
      idx = bestI; update(); show(bestI, true); setTimeout(() => tip.classList.remove('on'), 2800);
      if (pulse && !reduced) {
        pulse.setAttribute('stroke', pulseColor || '#8b5cf6');
        pulse.setAttribute('cx', X(best[0]).toFixed(1)); pulse.setAttribute('cy', Y(best[1]).toFixed(1));
        pulse.animate([{ r: 8, opacity: .95 }, { r: 34, opacity: 0 }], { duration: 950, easing: 'cubic-bezier(.2,.7,.3,1)', iterations: 2 });
      }
      const wrap = box.querySelector('.price-wrap');
      if (wrap && wrap.scrollWidth > wrap.clientWidth) {
        const r = svg.getBoundingClientRect();
        wrap.scrollTo({ left: Math.max(0, X(best[0]) / W * r.width - wrap.clientWidth / 2), behavior: reduced ? 'auto' : 'smooth' });
      }
    };
    if (reduced) { vx0 = t1.vx0; vx1 = t1.vx1; land(); return true; }
    const start = performance.now(), dur = 950;
    const step = now => {
      const k = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - k, 3);
      vx0 = t0.vx0 + (t1.vx0 - t0.vx0) * e; vx1 = t0.vx1 + (t1.vx1 - t0.vx1) * e;
      idx = bestI; update();
      if (k < 1) requestAnimationFrame(step); else land();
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
    if (w && Math.abs(w - lastW) > 24) { lastW = w; drawPriceChart({ box, readout, sourceEl, points, label, symbol, image, sourceName, sourceUrl, ath, peak, launch }); }
  });
  box._ro.observe(box);
  return true;
}
