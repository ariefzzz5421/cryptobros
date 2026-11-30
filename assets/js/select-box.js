/* select-box.js — the v8 §7.1 compact dropdown box.
 *
 * Every timeframe / period / date control on the site is the same
 * control: a hairline box on the panel surface with a Calendar or
 * Clock glyph (24×24 stroked paths, the routes.js icon style) and a
 * borderless native <select> inside. Modules build their own select —
 * options, value, change handler — and wrap it here so the chrome is
 * identical everywhere: payments month, airdrop year, heatmap period,
 * price-chart ranges, the halving period. */

import { el } from './utils.js';

const ICON_PATHS = {
  /* lucide clock */
  clock: '<circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3 2"></path>',
  /* lucide calendar */
  calendar: '<rect x="3" y="4" width="18" height="17" rx="2"></rect><path d="M16 2v4M8 2v4M3 10h18"></path>',
};

export function selectBox(select, icon = 'clock') {
  const box = el('span', { class: 'select-box' });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = ICON_PATHS[icon] || ICON_PATHS.clock;
  box.append(svg, select);
  return box;
}
