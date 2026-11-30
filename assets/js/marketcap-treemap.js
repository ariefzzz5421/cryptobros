/* ============================================================
   marketcap-treemap.js — heatmap kapitalisasi pasar koin besar
   Luas ubin  = kapitalisasi pasar (magnitude)
   Warna ubin = perubahan harga 24 jam (diverging biru=naik / merah=turun,
   skala yang sama dengan heatmap memecoin)
   Setiap ubin menyebut simbol, perubahan %, kapitalisasi, dan dominasi
   (pangsa terhadap total kapitalisasi pasar kripto), jadi identitas tidak
   pernah bergantung pada warna saja.

   Datanya berasal dari marketcap-snapshot.js: API pasar situs tidak
   menyediakan resource daftar koin berdasarkan kapitalisasi, jadi panel
   ini dirender dari snapshot bertanggal yang dilabeli sumbernya.
   ============================================================ */

import { squarify } from './analytics.js';
import {
  divColor, inkOn, fmtUsd, fmtPct, fmtPrice, el,
} from './utils.js';
import { positionTip } from './hours.js';
import { escapeHtml } from './worldmap.js';
import { getLocale } from './i18n.js';

const isId = () => getLocale() === 'id';
const CAP_24H = 20;

export function dominanceOf(coin, totalMcapUsd) {
  if (!Number.isFinite(coin?.mcap) || !(totalMcapUsd > 0)) return null;
  return (coin.mcap / totalMcapUsd) * 100;
}

const fmtDom = (dom) => (Number.isFinite(dom) ? `${dom.toFixed(2)}%` : '—');

export function renderMarketCapTreemap(container, coins, {
  tooltip, totalMcapUsd, limit = 16,
} = {}) {
  container.innerHTML = '';
  const w = Math.max(320, container.clientWidth || 800);
  const h = Math.max(320, container.clientHeight || 460);

  const items = (coins || [])
    .filter((c) => Number.isFinite(c.mcap) && c.mcap > 0)
    .slice()
    .sort((a, b) => b.mcap - a.mcap)
    .slice(0, limit)
    .map((c) => ({ value: c.mcap, coin: c }));

  if (!items.length) {
    container.append(el('p', { class: 'note' }, isId() ? 'Data kapitalisasi pasar tidak tersedia.' : 'Market-cap data is unavailable.'));
    return;
  }

  const tiles = squarify(items, 0, 0, w, h);

  for (const t of tiles) {
    const c = t.coin;
    const image = /^https?:\/\//i.test(c.image || '') ? c.image : '';
    const pct = c.ch24h;
    const bg = divColor(pct, CAP_24H);
    const fg = inkOn(bg);
    const dom = dominanceOf(c, totalMcapUsd);

    const node = el('div', {
      class: 'tile',
      style: {
        left: `${t.x}px`, top: `${t.y}px`,
        width: `${Math.max(0, t.w - 2)}px`, height: `${Math.max(0, t.h - 2)}px`,
        background: bg, color: fg,
      },
      tabindex: '0',
      role: 'listitem',
      'aria-label': isId()
        ? `${c.name}, kapitalisasi pasar ${fmtUsd(c.mcap)}, dominasi ${fmtDom(dom)}, perubahan 24 jam ${fmtPct(pct)}`
        : `${c.name}, market cap ${fmtUsd(c.mcap)}, dominance ${fmtDom(dom)}, 24 hour change ${fmtPct(pct)}`,
    });

    const big = t.w > 92 && t.h > 74;
    const mid = t.w > 56 && t.h > 38;

    if (big) {
      node.append(...[
        image ? el('img', {
          class: 'tile-logo',
          src: image,
          alt: '',
          width: '30',
          height: '30',
          loading: 'lazy',
          onerror: (event) => { event.currentTarget.hidden = true; },
        }) : null,
        el('span', { class: 'tile-sym' }, c.sym),
        el('span', { class: 'tile-pct' }, fmtPct(pct, 1)),
        el('span', { class: 'tile-vol' }, fmtUsd(c.mcap, 1)),
        el('span', { class: 'tile-dom num' }, isId() ? `${fmtDom(dom)} dominasi` : `${fmtDom(dom)} dominance`),
      ].filter(Boolean));
    } else if (mid) {
      /* Ruang menyempit: angka kapitalisasi yang pertama hilang, simbol,
         persen, dan dominasi tetap tinggal. */
      node.append(...[
        image && t.w > 72 && t.h > 46 ? el('img', {
          class: 'tile-logo sm',
          src: image,
          alt: '',
          width: '18',
          height: '18',
          loading: 'lazy',
          onerror: (event) => { event.currentTarget.hidden = true; },
        }) : null,
        el('span', { class: 'tile-sym sm' }, c.sym),
        el('span', { class: 'tile-pct sm' }, fmtPct(pct, 0)),
        el('span', { class: 'tile-dom sm num' }, fmtDom(dom)),
      ].filter(Boolean));
    } else if (t.w > 26 && t.h > 16) {
      node.append(el('span', { class: 'tile-sym xs' }, c.sym));
    }

    const show = (evt) => {
      if (!tooltip) return;
      tooltip.innerHTML = `
        <div class="tip-head">
          ${image
    ? `<img class="tip-logo" src="${escapeHtml(image)}" alt="" width="24" height="24">`
    : `<span class="tip-dot" style="background:${bg}"></span>`}
          <strong>${escapeHtml(c.name)}</strong>
          <span class="tip-rank">${escapeHtml(c.sym)}</span>
        </div>
        <dl class="tip-grid">
          <dt>${isId() ? 'Harga' : 'Price'}</dt><dd class="num">${fmtPrice(c.price)}</dd>
          <dt>${isId() ? 'Kapitalisasi pasar' : 'Market cap'}</dt><dd class="num">${fmtUsd(c.mcap)}</dd>
          <dt>${isId() ? 'Dominasi' : 'Dominance'}</dt><dd class="num">${fmtDom(dom)}</dd>
          <dt>${isId() ? 'Perubahan 24 jam' : '24h change'}</dt><dd class="num ${Number.isFinite(pct) ? (pct >= 0 ? 'up' : 'down') : ''}">${fmtPct(pct)}</dd>
        </dl>`;
      tooltip.hidden = false;
      positionTip(tooltip, container, evt);
    };

    node.addEventListener('mousemove', show);
    node.addEventListener('focus', show);
    node.addEventListener('mouseleave', () => { if (tooltip) tooltip.hidden = true; });
    node.addEventListener('blur', () => { if (tooltip) tooltip.hidden = true; });

    container.append(node);
  }
}
