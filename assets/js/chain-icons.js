/* ============================================================
   chain-icons.js — the shared chain icon renderer.

   chain-brands.js owns the registry (canonical name -> official mark:
   local brand assets first, then the official DeFiLlama chain icons).
   This module is the one renderer every surface uses when a chain name
   appears as data — a table cell, a card meta line, an article kicker —
   so a chain looks the same everywhere it is named.

   Failure mode is shared, not reinvented: an <img class="chain-ico">
   whose source fails is swapped for the letter-monogram SVG by the
   logo-fallback listener in ui-upgrades.js (installed on every page via
   theme.js). A chain the registry has never seen renders the monogram
   directly rather than a guessed URL.
   ============================================================ */

import { canonicalChain } from './chain-brands.js';
import { el } from './utils.js';

/** Official icon URL for any spelling of a chain name, or null. */
export function chainIconUrl(raw) {
  return canonicalChain(raw).logo;
}

function monogram(name) {
  const words = String(name || '?').replace(/[^A-Za-z0-9 ]/g, '').split(/\s+/).filter(Boolean);
  const initials = words.length > 1
    ? words.slice(0, 2).map((word) => word[0]).join('')
    : (words[0] || '?').slice(0, 1);
  return el('span', { class: 'chain-ico-fallback', 'aria-hidden': 'true' }, initials.toUpperCase());
}

/**
 * The icon alone, sized for inline use next to a label (18–20px).
 * Returns an <img class="chain-ico"> when the registry knows the chain,
 * otherwise a monogram span of the same footprint.
 */
export function chainIcon(raw, { size = 18 } = {}) {
  const chain = canonicalChain(raw);
  if (!chain.name) return monogram('?');
  if (!chain.logo) return monogram(chain.name);
  return el('img', {
    class: 'chain-ico',
    src: chain.logo,
    alt: chain.name,
    width: String(size),
    height: String(size),
    loading: 'lazy',
    decoding: 'async',
  });
}

/** Icon + canonical name as one inline unit. */
export function chainChip(raw, { size = 18 } = {}) {
  const chain = canonicalChain(raw);
  const node = el('span', { class: 'chain-chip' }, chainIcon(raw, { size }));
  node.append(el('span', { class: 'chain-chip-name' }, chain.name || 'Unavailable'));
  return node;
}

/** Several chains as a wrapping row of chips, de-duplicated by canonical name. */
export function chainChips(list = [], options) {
  const node = el('span', { class: 'chain-chip-set' });
  const seen = new Set();
  for (const raw of list) {
    const chain = canonicalChain(raw);
    if (!chain.name || seen.has(chain.name)) continue;
    seen.add(chain.name);
    node.append(chainChip(chain.name, options));
  }
  if (!seen.size) node.textContent = 'Unavailable';
  return node;
}
