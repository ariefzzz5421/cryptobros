const FLAGS = {
  'Seychelles': 'sc',
  'Cayman Islands': 'ky',
  'United States': 'us',
  'British Virgin Islands': 'vg',
  'Lithuania': 'lt',
  'South Korea': 'kr',
  'Luxembourg': 'lu',
  'Samoa': 'ws',
  'Indonesia': 'id',
  'Singapore': 'sg',
  'Australia': 'au',
  'Panama': 'pa',
  'Gibraltar': 'gi',
  'Japan': 'jp',
  'Hong Kong': 'hk',
  'Brazil': 'br',
  'Estonia': 'ee',
  'Switzerland': 'ch',
  'Turkey': 'tr',
  'Türkiye': 'tr',
  'Netherlands': 'nl',
  'United Kingdom': 'gb',
  'Malta': 'mt',
  'Germany': 'de',
  'France': 'fr',
  'Canada': 'ca',
};

export function countryFlag(country) {
  const code = FLAGS[country];
  return code ? `/assets/img/flags/${code}.svg` : '';
}

export function flagImage(country, className = 'country-flag') {
  const src = countryFlag(country);
  if (!src) return null;
  const img = document.createElement('img');
  img.className = className;
  img.src = src;
  img.alt = '';
  img.width = 22;
  img.height = 15;
  img.loading = 'lazy';
  img.decoding = 'async';
  return img;
}

/* UI locales -> the flag file that represents them, on the same local
   /assets/img/flags/{code}.svg scheme as the jurisdiction flags above.
   English takes GB, matching this table's 'United Kingdom': 'gb'. */
const LOCALE_FLAGS = {
  en: 'gb',
  id: 'id',
  'zh-CN': 'cn',
  ja: 'jp',
};

export function localeFlag(locale) {
  const code = LOCALE_FLAGS[locale];
  return code ? `/assets/img/flags/${code}.svg` : '';
}

export function localeFlagImage(locale, className = 'language-flag') {
  const src = localeFlag(locale);
  if (!src) return null;
  const img = document.createElement('img');
  img.className = className;
  img.src = src;
  img.alt = '';
  img.width = 20;
  img.height = 14;
  img.loading = 'lazy';
  img.decoding = 'async';
  return img;
}
