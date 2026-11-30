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

export const fmtDom = (dom) => (Number.isFinite(dom) ? `${dom.toFixed(2)}%` : '—');

/* Ranked Top 10 list rendered from the same dated snapshot as the
   treemap below it: rank, coin, market cap, and share of the total
   market with a thin share bar. Icons follow the treemap's pattern —
   the CoinGecko CDN artwork from the snapshot itself, with a letter
   monogram behind it that takes over if the artwork fails. */
export function renderMarketCapTop10(container, snapshot, { limit = 10 } = {}) {
  if (!container) return;
  const total = snapshot?.totalMcapUsd;
  const coins = (snapshot?.coins || [])
    .filter((c) => Number.isFinite(c.mcap) && c.mcap > 0)
    .slice()
    .sort((a, b) => b.mcap - a.mcap)
    .slice(0, limit);

  const rows = coins.map((coin, index) => {
    const dom = dominanceOf(coin, total);
    const image = /^https?:\/\//i.test(coin.image || '') ? coin.image : '';
    const fallback = el('span', { class: 'cap-top10-fallback', 'aria-hidden': 'true' },
      (coin.sym || '?').slice(0, 1).toUpperCase());
    fallback.hidden = Boolean(image);
    const logo = image
      ? el('img', {
        class: 'cap-top10-logo',
        src: image,
        alt: '',
        width: '26',
        height: '26',
        loading: 'lazy',
        decoding: 'async',
        onerror: (event) => {
          event.currentTarget.hidden = true;
          fallback.hidden = false;
        },
      })
      : null;

    return el('li', { class: 'cap-top10-row' },
      el('span', { class: 'cap-top10-rank num' }, String(index + 1)),
      el('span', { class: 'cap-top10-coin' },
        ...[logo, fallback].filter(Boolean),
        el('span', { class: 'cap-top10-name' },
          el('strong', {}, coin.name),
          el('small', {}, coin.sym),
        ),
      ),
      el('span', { class: 'cap-top10-share' },
        el('span', { class: 'cap-top10-bar', 'aria-hidden': 'true' },
          el('span', { style: { width: `${Number.isFinite(dom) ? dom : 0}%` } }),
        ),
        el('span', { class: 'num' }, fmtDom(dom)),
      ),
      el('strong', { class: 'cap-top10-mcap num' }, fmtUsd(coin.mcap)),
    );
  });

  container.replaceChildren(...rows);
}

export function renderMarketCapTreemap(container, coins, {
  tooltip, readout, totalMcapUsd, limit = 16,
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

  /* v8 §7.2: click/tap pins a tile's stats into the section readout —
     hover alone leaves touch users with nothing. Clicking the pinned
     tile again (or Enter/Space on it) restores the total line. */
  let selectedSym = null;
  const paintReadout = () => {
    if (!readout) return;
    const coin = selectedSym ? items.find((item) => item.coin.sym === selectedSym)?.coin : null;
    if (!coin) {
      readout.textContent = `${isId() ? 'Total kapitalisasi pasar' : 'Total market cap'} ${fmtUsd(totalMcapUsd)}`;
      return;
    }
    readout.textContent = `${coin.name} · ${fmtUsd(coin.mcap)} · ${fmtDom(dominanceOf(coin, totalMcapUsd))} ${isId() ? 'dominasi' : 'dominance'} · ${fmtPct(coin.ch24h)} 24h`;
  };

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
      'data-sym': c.sym,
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
    node.addEventListener('click', () => {
      selectedSym = selectedSym === c.sym ? null : c.sym;
      container.querySelectorAll('.tile').forEach((entry) => {
        entry.classList.toggle('is-selected', entry.dataset.sym === selectedSym);
      });
      paintReadout();
    });
    node.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      node.click();
    });

    container.append(node);
  }
  paintReadout();
}
