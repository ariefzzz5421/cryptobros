/* ============================================================
   treemap.js — heatmap volume memecoin
   Luas ubin  = pangsa volume 24 jam (magnitude)
   Warna ubin = perubahan harga (diverging biru=naik / merah=turun)
   Setiap ubin membawa label persen langsung, jadi identitas tidak
   pernah bergantung pada warna saja.
   ============================================================ */

import { squarify } from './analytics.js';
import {
  PALETTE, divColor, inkOn, fmtUsd, fmtPct, fmtPrice, el,
} from './utils.js';
import { positionTip } from './hours.js';
import { escapeHtml } from './worldmap.js';
import { t } from './i18n.js';

export const CHANGE_FIELDS = {
  '1h': { key: 'ch1h', label: '1 hour', labelKey: 'home.field1h', cap: 8 },
  '24h': { key: 'ch24h', label: '24 hours', labelKey: 'home.field24h', cap: 20 },
  '7d': { key: 'ch7d', label: '7 days', labelKey: 'home.field7d', cap: 40 },
};

const periodLabel = (field) => t(field.labelKey, field.label);

export function renderTreemap(container, coins, {
  tooltip, changeField = '24h', limit = 40, onSelect, metric = 'vol',
  colorLens = 'price', btcChange = null, colorFn = null, valueFn = null,
  pctLabelOf = null, valueLabelOf = null,
} = {}) {
  container.innerHTML = '';
  const field = CHANGE_FIELDS[changeField] || CHANGE_FIELDS['24h'];

  const w = Math.max(320, container.clientWidth || 800);
  const h = Math.max(320, container.clientHeight || 460);

  const metricKey = metric === 'mcap' ? 'mcap' : 'vol';
  const valueFor = (c) => valueFn ? valueFn(c)
    : metric === 'turnover' ? (c.mcap > 0 ? c.vol / c.mcap : 0) : c[metricKey];
  const items = coins
    .filter((c) => valueFor(c) > 0)
    .sort((a, b) => valueFor(b) - valueFor(a))
    .slice(0, limit)
    .map((c) => ({ value: valueFor(c), coin: c }));

  if (!items.length) {
    container.append(el('p', { class: 'note' }, t('home.memeVolumeUnavailable')));
    return;
  }

  const totalMetric = items.reduce((s, i) => s + i.value, 0);
  const tiles = squarify(items, 0, 0, w, h);

  tiles.forEach((tile, tileIndex) => {
    const c = tile.coin;
    const image = /^https?:\/\//i.test(c.image || '') ? c.image : '';
    const pct = colorFn ? colorFn(c)
      : colorLens === 'ath' ? c.athPct
      : colorLens === 'btc' ? (Number.isFinite(c[field.key]) && Number.isFinite(btcChange) ? c[field.key] - btcChange : null)
      : c[field.key];
    const cap = colorLens === 'ath' && !colorFn ? 100 : field.cap;
    const bg = colorFn?.bg ? colorFn.bg(c) : divColor(pct, cap);
    const fg = inkOn(bg.startsWith('#') ? bg : '#334155');
    const share = tile.value / totalMetric;

    const node = el('div', {
      class: 'tile',
      style: {
        left: `${tile.x}px`, top: `${tile.y}px`,
        width: `${Math.max(0, tile.w - 2)}px`, height: `${Math.max(0, tile.h - 2)}px`,
        background: bg, color: fg,
      },
      tabindex: '0',
      role: 'listitem',
      'aria-label': t('home.tileAria')
        .replace('{name}', c.name)
        .replace('{vol}', fmtUsd(c.vol))
        .replace('{field}', periodLabel(field))
        .replace('{pct}', fmtPct(pct)),
    });

    const big = tile.w > 78 && tile.h > 52;
    const mid = tile.w > 52 && tile.h > 34;

    if (big) {
      node.append(el('span', { class: 'tile-rank' }, `#${tileIndex + 1}`));
      node.append(...[
        image ? el('img', {
          class: 'tile-logo',
          src: image,
          alt: '',
          width: '30',
          height: '30',
          loading: 'lazy',
          referrerpolicy: 'no-referrer', onerror: (event) => { const m=document.createElement('span'); m.className=event.currentTarget.className; m.style.cssText='display:grid;place-items:center;border-radius:50%;background:rgba(255,255,255,.18);font-weight:800'; m.textContent=(c.sym||'?').slice(0,1); event.currentTarget.replaceWith(m); },
        }) : null,
        el('span', { class: 'tile-sym' }, c.sym),
        el('span', { class: 'tile-pct' }, fmtPct(pct, 1)),
        el('span', { class: 'tile-vol' }, pctLabelOf ? pctLabelOf(c) : metric === 'turnover' ? `Vol/MCap ${(valueFor(c) * 100).toFixed(2)}%` : `${fmtPrice(c.price)} · ${fmtUsd(c[metricKey])}`),
      ].filter(Boolean));
    } else if (mid) {
      node.append(...[
        image && tile.w > 66 && tile.h > 42 ? el('img', {
          class: 'tile-logo sm',
          src: image,
          alt: '',
          width: '18',
          height: '18',
          loading: 'lazy',
          referrerpolicy: 'no-referrer', onerror: (event) => { const m=document.createElement('span'); m.className=event.currentTarget.className; m.style.cssText='display:grid;place-items:center;border-radius:50%;background:rgba(255,255,255,.18);font-weight:800'; m.textContent=(c.sym||'?').slice(0,1); event.currentTarget.replaceWith(m); },
        }) : null,
        el('span', { class: 'tile-sym sm' }, c.sym),
        el('span', { class: 'tile-pct sm' }, fmtPct(pct, 0)),
      ].filter(Boolean));
    } else if (tile.w > 26 && tile.h > 16) {
      node.append(el('span', { class: 'tile-sym xs' }, c.sym));
    }

    const show = (evt) => {
      if (!tooltip) return;
      tooltip.innerHTML = `
        <div class="tip-head">
          ${image
    ? `<img class="tip-logo" src="${escapeHtml(image)}" alt="" width="24" height="24" referrerpolicy="no-referrer" onerror="this.outerHTML='<span class=&quot;tip-dot&quot; style=&quot;background:${bg}&quot;></span>'">`
    : `<span class="tip-dot" style="background:${bg}"></span>`}
          <strong>${escapeHtml(c.name)}</strong>
          <span class="tip-rank">${escapeHtml(c.sym)}</span>
        </div>
        <dl class="tip-grid">
          <dt>${t('home.price')}</dt><dd class="num">${fmtPrice(c.price)}</dd>
          <dt>${t('common.volume24h')}</dt><dd class="num">${fmtUsd(c.vol)}</dd>
          <dt>${t('home.basketShare')}</dt><dd class="num">${(share * 100).toFixed(2)}%</dd>
          <dt>${t('common.marketCap')}</dt><dd class="num">${fmtUsd(c.mcap)}</dd>
          <dt>${t('home.volCap')}</dt><dd class="num">${c.mcap ? (c.vol / c.mcap).toFixed(3) : '—'}</dd>
          <dt>${t('home.change1h')}</dt><dd class="num ${sign(c.ch1h)}">${fmtPct(c.ch1h)}</dd>
          <dt>${t('home.change24h')}</dt><dd class="num ${sign(c.ch24h)}">${fmtPct(c.ch24h)}</dd>
          <dt>${t('home.change7d')}</dt><dd class="num ${sign(c.ch7d)}">${fmtPct(c.ch7d)}</dd>
        </dl>`;
      tooltip.hidden = false;
      positionTip(tooltip, container, evt);
    };

    node.addEventListener('mousemove', show);
    node.addEventListener('focus', show);
    node.addEventListener('mouseleave', () => { if (tooltip) tooltip.hidden = true; });
    node.addEventListener('blur', () => { if (tooltip) tooltip.hidden = true; });
    if (onSelect) {
      node.setAttribute('role', 'link');
      node.addEventListener('click', () => onSelect(c));
      node.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        onSelect(c);
      });
    }

    container.append(node);
  });
}

const sign = (v) => (!Number.isFinite(v) ? '' : v >= 0 ? 'up' : 'down');

/* ---------------- Legenda diverging ---------------- */

export function renderDivLegend(container, changeField = '24h', colorLens = 'price') {
  const field = CHANGE_FIELDS[changeField] || CHANGE_FIELDS['24h'];
  container.innerHTML = '';
  const bar = el('div', { class: 'legend-bar' });
  for (const c of [...PALETTE.divDown].reverse()) bar.append(el('span', { style: { background: c } }));
  bar.append(el('span', { style: { background: PALETTE.divMid } }));
  for (const c of PALETTE.divUp) bar.append(el('span', { style: { background: c } }));

  const cap = colorLens === 'ath' ? 100 : field.cap;
  const title = colorLens === 'ath' ? '% from ATH'
    : colorLens === 'btc' ? `vs BTC · ${periodLabel(field)}`
    : colorLens === 'survival' ? 'Survival / drawdown vs peak'
    : t('home.changeLegend').replace('{field}', periodLabel(field));
  container.append(
    el('span', { class: 'legend-title' }, title),
    el('span', { class: 'legend-end' }, colorLens === 'survival' ? 'Collapsed −95%+' : `≤ −${cap}%`),
    bar,
    el('span', { class: 'legend-end' }, colorLens === 'survival' ? 'Still live / near peak' : `≥ +${cap}%`),
    el('span', { class: 'legend-note' }, t('home.legendUpDown')),
  );
}

/* ---------------- Tampilan tabel (kanal pemulihan a11y) ---------------- */

export function renderCoinTable(container, coins, limit = 40, { onSelect, hrefFor } = {}) {
  container.innerHTML = '';
  const rows = coins.slice(0, limit);
  const total = rows.reduce((s, c) => s + c.vol, 0);

  const table = el('table', { class: 'data-table' });
  table.append(el('caption', {}, t('home.topMemecoins').replace('{count}', String(rows.length))));
  const thead = el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, '#'),
    el('th', { scope: 'col' }, t('home.coin')),
    el('th', { scope: 'col', class: 'r' }, t('home.price')),
    el('th', { scope: 'col', class: 'r' }, t('common.volume24h')),
    el('th', { scope: 'col', class: 'r' }, t('table.share')),
    el('th', { scope: 'col', class: 'r' }, t('common.marketCap')),
    el('th', { scope: 'col', class: 'r' }, '1h'),
    el('th', { scope: 'col', class: 'r' }, '24h'),
    el('th', { scope: 'col', class: 'r' }, '7d'),
  ));
  const tbody = el('tbody');
  rows.forEach((c, i) => {
    const image = /^https?:\/\//i.test(c.image || '') ? c.image : '';
    const href = hrefFor ? hrefFor(c) : '';
    const row = el('tr', {
      class: onSelect ? 'clickable' : '',
      tabindex: onSelect ? '0' : null,
      onclick: onSelect ? () => onSelect(c) : null,
      onkeydown: onSelect ? (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        onSelect(c);
      } : null,
    },
      el('td', { class: 'muted' }, String(i + 1)),
      el('td', {}, el(href ? 'a' : 'span', href ? {
        class: 'coin-cell compact-coin-cell table-token-link', href,
      } : { class: 'coin-cell compact-coin-cell' },
        image ? el('img', {
          class: 'row-logo',
          src: image,
          alt: '',
          width: '24',
          height: '24',
          loading: 'lazy',
          referrerpolicy: 'no-referrer', onerror: (event) => { const m=document.createElement('span'); m.className=event.currentTarget.className; m.style.cssText='display:grid;place-items:center;border-radius:50%;background:rgba(255,255,255,.18);font-weight:800'; m.textContent=(c.sym||'?').slice(0,1); event.currentTarget.replaceWith(m); },
        }) : null,
        el('span', {},
          el('strong', {}, c.sym),
          el('small', {}, c.name),
        ),
      )),
      el('td', { class: 'r num' }, fmtPrice(c.price)),
      el('td', { class: 'r num' }, fmtUsd(c.vol)),
      el('td', { class: 'r num' }, `${((c.vol / total) * 100).toFixed(2)}%`),
      el('td', { class: 'r num' }, fmtUsd(c.mcap)),
      el('td', { class: `r num ${sign(c.ch1h)}` }, fmtPct(c.ch1h, 1)),
      el('td', { class: `r num ${sign(c.ch24h)}` }, fmtPct(c.ch24h, 1)),
      el('td', { class: `r num ${sign(c.ch7d)}` }, fmtPct(c.ch7d, 1)),
    );
    tbody.append(row);
  });
  table.append(thead, tbody);
  container.append(table);
}
