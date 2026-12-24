import { CASES } from './cases-config.js';
import { brandedSourceLink, sourceBrand } from './source-brands.js';
import { el } from './utils.js';
import { t } from './i18n.js';

const TOKEN_POLISH_STYLES = '/assets/css/token-polish.css';
const mountedLore = new WeakMap();

if (typeof window !== 'undefined') {
  window.addEventListener('localechange', () => {
    document.querySelectorAll('.token-lore-section').forEach((holder) => {
      const token = mountedLore.get(holder);
      if (token) renderTokenLore(holder, token);
    });
  });
}

function ensureTokenPolishStyles() {
  if (document.querySelector(`link[href="${TOKEN_POLISH_STYLES}"]`)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = TOKEN_POLISH_STYLES;
  document.head.append(link);
}

function sourceLabel(url) {
  let host = '';
  try { host = new URL(url).hostname; } catch { return 'Source'; }
  if (host === 'x.com') return 'X';
  if (host.includes('coingecko.com')) return 'CoinGecko';
  if (host.includes('dexscreener.com')) return 'DEX Screener';
  if (host.includes('scan') || host.includes('blockchair') || host.includes('blockscout')) return 'Explorer';
  return host.replace(/^www\./, '');
}

function matchingCase(token) {
  const ids = new Set([
    token?.id,
    token?.coingeckoId,
  ].filter(Boolean).map((value) => String(value)));
  return CASES.find((item) => ids.has(String(item.id)) || ids.has(String(item.slug))) || null;
}

function creatorInfo(token) {
  const caseDef = matchingCase(token);
  const raw = String(token?.creator || caseDef?.creator || '').trim();
  const profiles = [
    ...(Array.isArray(token?.creatorProfiles) ? token.creatorProfiles : []),
    ...(Array.isArray(caseDef?.creatorProfiles) ? caseDef.creatorProfiles : []),
  ]
    .filter((profile) => profile?.url)
    .filter((profile, index, rows) => rows.findIndex((row) => row.url === profile.url) === index);
  const anonymous = !raw || /anonymous|not publicly verified|unknown deployer|unknown creator/i.test(raw);

  return {
    label: anonymous ? 'Anon' : raw,
    note: anonymous && raw ? raw : '',
    profiles,
    caseDef,
  };
}

/* Address-page URL for a creator/deployer wallet, keyed by the
   dossier's own chain so the link lands on the same explorer family
   the dossier already uses for its contract. */
const CREATOR_ADDRESS_URL = {
  Ethereum: (address) => `https://etherscan.io/address/${address}`,
  Solana: (address) => `https://solscan.io/account/${address}`,
  'BNB Chain': (address) => `https://bscscan.com/address/${address}`,
  Base: (address) => `https://basescan.org/address/${address}`,
  Polygon: (address) => `https://polygonscan.com/address/${address}`,
  Cronos: (address) => `https://cronoscan.com/address/${address}`,
};

function creatorAddressUrl(caseDef, address) {
  const network = caseDef?.contracts?.[0]?.network || '';
  if (CREATOR_ADDRESS_URL[network]) return CREATOR_ADDRESS_URL[network](address);
  const explorer = caseDef?.contracts?.[0]?.explorer || '';
  try {
    const url = new URL(explorer);
    if (url.hostname === 'solscan.io') return `https://solscan.io/account/${address}`;
    if (/(etherscan\.io|bscscan\.com|basescan\.org|polygonscan\.com|cronoscan\.com)$/.test(url.hostname)) {
      return `${url.origin}/address/${address}`;
    }
  } catch { /* fall through to the research source */ }
  return null;
}

async function writeClipboard(value) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  textarea.style.pointerEvents = 'none';
  document.body.append(textarea);
  textarea.select();
  const copied = document.execCommand('copy');
  textarea.remove();
  if (!copied) throw new Error('Clipboard API unavailable');
}

function creatorAddressRow(creator) {
  const record = creator.caseDef?.creatorAddress;
  const address = String(record?.address || '').trim();
  if (!address) return null;

  const url = creatorAddressUrl(creator.caseDef, address) || record.source || null;
  const short = address.length > 14 ? `${address.slice(0, 6)}…${address.slice(-4)}` : address;
  const link = url
    ? el('a', { class: 'creator-address-link', href: url, target: '_blank', rel: 'noreferrer', title: address },
      el('code', {}, short))
    : el('span', { class: 'creator-address-link', title: address }, el('code', {}, short));

  const button = el('button', {
    class: 'contract-copy-button',
    type: 'button',
    title: 'Copy creator address',
    'aria-label': 'Copy creator address',
  }, el('img', {
    src: '/assets/img/sources/copy.svg',
    alt: '',
    width: '20',
    height: '20',
    'aria-hidden': 'true',
  }));
  button.addEventListener('click', async () => {
    try {
      await writeClipboard(address);
      button.classList.add('is-copied');
      button.title = 'Copied';
      button.setAttribute('aria-label', 'Creator address copied');
      button.replaceChildren(el('span', { class: 'copy-check', 'aria-hidden': 'true' }, '✓'));
      window.setTimeout(() => {
        button.classList.remove('is-copied');
        button.title = 'Copy creator address';
        button.setAttribute('aria-label', 'Copy creator address');
        button.replaceChildren(el('img', {
          src: '/assets/img/sources/copy.svg',
          alt: '',
          width: '20',
          height: '20',
          'aria-hidden': 'true',
        }));
      }, 1400);
    } catch (error) {
      console.warn('Copy creator address:', error.message);
    }
  });

  return el('div', { class: 'creator-address' },
    el('span', { class: 'creator-address-label' }, t('lore.creatorAddress')),
    el('div', { class: 'creator-address-row' }, link, button),
  );
}

function creatorBlock(token) {
  const creator = creatorInfo(token);
  const anonymous = creator.label === 'Anon';
  const socials = creator.profiles.map((profile) => brandedSourceLink({
    label: profile.label || sourceLabel(profile.url),
    url: profile.url,
    className: 'creator-social-chip',
  }));

  /* Anonymous creator: one small icon + "Anon" inline, no boxed chip
     and no duplicate label row. */
  const identity = anonymous
    ? el('span', { class: 'creator-anon-inline', title: t('lore.noCreatorProfile') },
      el('img', {
        src: '/assets/img/sources/anon.svg',
        alt: '',
        width: '16',
        height: '16',
        'aria-hidden': 'true',
      }),
      el('strong', {}, 'Anon'),
    )
    : el('strong', {}, creator.label);

  return el('div', { class: 'token-lore-creator' },
    el('div', { class: 'token-lore-creator-copy' },
      el('span', {}, t('lore.creator')),
      identity,
      creator.note ? el('small', {}, creator.note) : null,
      creatorAddressRow(creator),
    ),
    socials.length
      ? el('div', { class: 'token-lore-creator-socials', 'aria-label': t('lore.creatorSocial') }, ...socials)
      : null,
  );
}

function loreSourceLink(url, token) {
  const brand = sourceBrand(url);
  const fallbackLogo = brand.logo
    ? ''
    : url === token?.officialSite && token?.logo
      ? token.logo
      : '/assets/img/sources/link.svg';
  const label = sourceLabel(url);
  const link = brandedSourceLink({
    label,
    url,
    logo: fallbackLogo,
    className: 'lore-source-chip is-icon-only',
  });
  link.title = label;
  return link;
}

export function renderTokenLore(holder, token) {
  if (!holder) return;
  mountedLore.set(holder, token);
  ensureTokenPolishStyles();
  const symbol = String(token?.symbol || token?.sym || 'TOKEN').toUpperCase();
  const lore = token?.lore || t('lore.unverified');
  const sourceUrls = [...new Set([
    token?.officialX,
    token?.officialSite,
    token?.explorer,
    token?.launchpadVerifiedSource,
    ...(token?.loreSources || []),
  ].filter(Boolean))].slice(0, 5);

  const card = el('article', { class: `token-lore-card${token?.lore ? ' is-verified' : ' is-pending'}` },
    el('header', { class: 'token-lore-head' },
      el('span', { class: 'token-lore-prompt', 'aria-hidden': 'true' }, '›_'),
      el('div', {},
        el('h2', {}, token?.lore ? t('lore.origin') : t('lore.pending')),
      ),
      el('span', { class: 'token-lore-state' }, token?.lore ? t('lore.verified') : t('lore.unverifiedStatus')),
    ),
    el('p', { class: 'token-lore-copy' }, lore),
    creatorBlock(token),
    el('footer', { class: 'token-lore-foot' },
      el('div', { class: 'token-lore-sources', 'aria-label': t('lore.sources') },
        ...sourceUrls.map((url) => loreSourceLink(url, token)),
      ),
      el('small', {}, t('lore.contractReminder')),
    ),
  );
  holder.replaceChildren(card);
}
