/* Every jurisdiction in config.js JURISDICTIONS (+ Comoros, seen live
   in CoinGecko exchange data) maps to a local flag SVG, so ranking
   rows and globe pills never fall back to a plain dot. */
const FLAGS = {
  'Seychelles': 'sc',
  'Cayman Islands': 'ky',
  'British Virgin Islands': 'vg',
  'Marshall Islands': 'mh',
  'Samoa': 'ws',
  'Saint Vincent and the Grenadines': 'vc',
  'Vanuatu': 'vu',
  'Bahamas': 'bs',
  'Bermuda': 'bm',
  'Gibraltar': 'gi',
  'Isle of Man': 'im',
  'Malta': 'mt',
  'Curacao': 'cw',
  'Belize': 'bz',
  'Anguilla': 'ai',
  'Saint Kitts and Nevis': 'kn',
  'Turks and Caicos Islands': 'tc',
  'Mauritius': 'mu',
  'Jersey': 'je',
  'Guernsey': 'gg',
  'Cook Islands': 'ck',
  'Jamaica': 'jm',
  'Barbados': 'bb',
  'Panama': 'pa',
  'Costa Rica': 'cr',
  'El Salvador': 'sv',
  'Brazil': 'br',
  'Chile': 'cl',
  'Argentina': 'ar',
  'Mexico': 'mx',
  'Colombia': 'co',
  'Peru': 'pe',
  'Uruguay': 'uy',
  'Venezuela': 've',
  'United States': 'us',
  'Canada': 'ca',
  'Lithuania': 'lt',
  'Estonia': 'ee',
  'Latvia': 'lv',
  'United Kingdom': 'gb',
  'Luxembourg': 'lu',
  'Netherlands': 'nl',
  'Germany': 'de',
  'France': 'fr',
  'Spain': 'es',
  'Italy': 'it',
  'Austria': 'at',
  'Switzerland': 'ch',
  'Poland': 'pl',
  'Norway': 'no',
  'Sweden': 'se',
  'Denmark': 'dk',
  'Finland': 'fi',
  'Ireland': 'ie',
  'Portugal': 'pt',
  'Belgium': 'be',
  'Czech Republic': 'cz',
  'Slovakia': 'sk',
  'Slovenia': 'si',
  'Croatia': 'hr',
  'Serbia': 'rs',
  'Romania': 'ro',
  'Bulgaria': 'bg',
  'Hungary': 'hu',
  'Greece': 'gr',
  'Cyprus': 'cy',
  'Iceland': 'is',
  'Liechtenstein': 'li',
  'Monaco': 'mc',
  'Ukraine': 'ua',
  'Belarus': 'by',
  'Russia': 'ru',
  'Singapore': 'sg',
  'Hong Kong': 'hk',
  'China': 'cn',
  'Japan': 'jp',
  'South Korea': 'kr',
  'Taiwan': 'tw',
  'Australia': 'au',
  'New Zealand': 'nz',
  'Thailand': 'th',
  'Indonesia': 'id',
  'Malaysia': 'my',
  'Philippines': 'ph',
  'Vietnam': 'vn',
  'India': 'in',
  'Pakistan': 'pk',
  'Bangladesh': 'bd',
  'Sri Lanka': 'lk',
  'Cambodia': 'kh',
  'Kazakhstan': 'kz',
  'Mongolia': 'mn',
  'Uzbekistan': 'uz',
  'Nepal': 'np',
  'United Arab Emirates': 'ae',
  'Turkey': 'tr',
  'Israel': 'il',
  'Georgia': 'ge',
  'Armenia': 'am',
  'Azerbaijan': 'az',
  'Saudi Arabia': 'sa',
  'Qatar': 'qa',
  'Bahrain': 'bh',
  'Kuwait': 'kw',
  'Oman': 'om',
  'Jordan': 'jo',
  'Lebanon': 'lb',
  'South Africa': 'za',
  'Nigeria': 'ng',
  'Kenya': 'ke',
  'Ghana': 'gh',
  'Egypt': 'eg',
  'Morocco': 'ma',
  'Tunisia': 'tn',
  'Tanzania': 'tz',
  'Uganda': 'ug',
  'Comoros': 'km',
  'Türkiye': 'tr',
  'Curaçao': 'cw',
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
