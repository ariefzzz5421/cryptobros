import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ROUTE_COLUMNS, ROUTES } from '../assets/js/routes.js';

test('nav grouping: four clean sections, all 16 routes in exact order', () => {
  assert.deepEqual(
    ROUTE_COLUMNS.map((column) => [column.label, column.routes.map((route) => route.label)]),
    [
      ['Markets', ['Dashboard', 'Globe', 'Sentiment', 'BTC Halving', 'Moment']],
      ['Memecoin', ['Memecoin Heatmap', 'Memecoin Cases', 'Breakouts']],
      ['Launch', ['Projects', 'Upcoming Project', 'Launchpads', 'Airdrops']],
      ['Tools & Asset', ['Tokenomics', 'NFT', 'Payments', 'API']],
    ],
  );
  assert.equal(ROUTES.length, 16);
  const badge = (href) => ROUTES.find((route) => route.href === href)?.badge;
  assert.equal(badge('/upcoming-project/'), 'Soon');
  assert.equal(badge('/tokenomics/'), 'New');
  assert.equal(badge('/developers/'), 'New');
  const css = fs.readFileSync(new URL('../assets/css/style.css', import.meta.url), 'utf8');
  assert.match(css, /\.nav-column-title \{[^}]*font-size: 10\.5px;[^}]*letter-spacing: 0\.08em;/s);
  assert.match(css, /\.primary-nav a \{ min-height: 40px;/);
});

test('tokenomics is in the Tools & Asset drawer section with a New badge', () => {
  const tools = ROUTE_COLUMNS.find((column) => column.id === 'tools');
  const tokenomics = tools.routes.find((route) => route.href === '/tokenomics/');
  assert.ok(tokenomics, 'Tokenomics must stay reachable from the drawer');
  assert.equal(tokenomics.label, 'Tokenomics');
  assert.equal(tokenomics.badge, 'New');
});

test('every drawer route href is unique', () => {
  const hrefs = ROUTES.map((route) => route.href);
  assert.equal(new Set(hrefs).size, hrefs.length);
});

test('homepage links to tokenomics without opening the drawer', () => {
  const index = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(index, /<a class="command-link" href="\/tokenomics\/">Tokenomics<\/a>/);
});

test('tokenomics page: no top-100-ex copy, icon-only empty search, interactive chart, mobile table', () => {
  const page = fs.readFileSync(new URL('../tokenomics/index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(page, /top 100 ex|ex-stablecoin/i);
  assert.doesNotMatch(page, /placeholder=/);
  assert.match(page, /class="search-icon"/);
  assert.match(page, /id="pie-legend"/);
  assert.match(page, /id="pie-readout"/);
  assert.match(page, /@media \(max-width: 640px\)/);
  assert.match(page, /td\.c-mcap::before/);
});

test('tokenomics list shows ticker only; full name stays in detail', () => {
  const page = fs.readFileSync(new URL('../tokenomics/index.html', import.meta.url), 'utf8');
  assert.match(page, /class="token-cell">\$\{t\.rank\}\. <img[^>]*><a href="\/tokenomics\/\$\{t\.id\}\/" title="\$\{t\.name\}"[^>]*>\$\{t\.symbol\}<\/a><\/td>/);
  const detail = fs.readFileSync(new URL('../tokenomics/detail/index.html', import.meta.url), 'utf8');
  assert.match(detail, /\$\{esc\(t\.name\)\} <span class="muted">\$\{esc\(t\.symbol\)\}/);
});

test('curated tokenomics research is sourced and allocation sums are sane', async () => {
  const { TOKENOMICS_RESEARCH } = await import('../server/tokenomics-research.mjs');
  const ids = Object.keys(TOKENOMICS_RESEARCH);
  assert.ok(ids.length >= 60, `expected broad coverage, got ${ids.length}`);
  for (const [id, entry] of Object.entries(TOKENOMICS_RESEARCH)) {
    assert.ok(entry.model && entry.emission && entry.utility, id);
    assert.ok(entry.sources.length >= 1 && entry.sources.every(s => s.url.startsWith('https://')), id);
    if (entry.allocation) {
      const sum = entry.allocation.reduce((a, x) => a + x.pct, 0);
      assert.ok(sum > 90 && sum <= 100.5, `${id} allocation sums to ${sum}`);
    }
  }
});

test('per-token endpoint merges live data, profile and research', async () => {
  const { getPublicApiPayload } = await import('../server/public-api.mjs');
  const markets = [
    { id: 'bitcoin', symbol: 'btc', name: 'Bitcoin', image: '', current_price: 1, market_cap: 100, total_volume: 10, price_change_percentage_24h: 1, circulating_supply: 19, total_supply: 19, max_supply: 21, fully_diluted_valuation: 110, ath: 2, ath_change_percentage: -50, last_updated: '2026-12-13' },
    { id: 'obscure-coin', symbol: 'obs', name: 'Obscure Coin', image: '', current_price: 1, market_cap: 50, total_volume: 5, price_change_percentage_24h: 1, circulating_supply: 1, total_supply: 1, max_supply: null, fully_diluted_valuation: null, ath: 2, ath_change_percentage: -50, last_updated: '2026-12-13' },
  ];
  const fetchJson = async (u) => {
    if (u.includes('category=stablecoins')) return [];
    if (u.includes('/coins/markets')) return markets;
    if (u.includes('/market_chart')) return { prices: [[1700000000000, 100], [1700086400000, 110]] };
    if (u.includes('/coins/bitcoin')) return { description: { en: '<p>Digital gold.</p>' }, genesis_date: '2009-01-03', categories: ['Layer 1'], links: { homepage: ['https://bitcoin.org'] }, market_data: { ath_date: { usd: '2025-10-06' }, atl: { usd: 1 }, atl_date: { usd: '2013-01-01' } } };
    throw new Error('unexpected ' + u);
  };
  const deps = { origin: 'https://example.test', fetchJson };
  const list = await getPublicApiPayload('https://example.test/api/v1/tokenomics', deps);
  assert.equal(list.payload.data[0].endpoint, 'https://example.test/api/v1/tokenomics/bitcoin');
  assert.equal(list.payload.data[0].hasResearch, true);
  assert.equal(list.payload.data[1].hasResearch, false);
  const one = await getPublicApiPayload('https://example.test/api/v1/tokenomics/bitcoin', deps);
  assert.equal(one.status, 200);
  assert.equal(one.payload.data.name, 'Bitcoin');
  assert.match(one.payload.data.research.model, /proof-of-work/i);
  assert.equal(one.payload.data.profile.descriptionEn, 'Digital gold.');
  assert.equal(one.payload.data.priceHistory.days, 30);
  assert.equal(one.payload.data.priceHistory.changePct, 10);
  assert.equal(one.payload.data.priceHistory.points.length, 2);
  const bySymbol = await getPublicApiPayload('https://example.test/api/v1/tokenomics/obs', deps);
  assert.equal(bySymbol.payload.data.research, null);
  assert.equal(bySymbol.payload.data.profile, null);
});

test('app shell refreshes routes after a bfcache restore', () => {
  const shell = fs.readFileSync(new URL('../assets/js/app-shell.js', import.meta.url), 'utf8');
  assert.match(shell, /addEventListener\('pageshow'/);
  assert.match(shell, /routes\.js\?v=/);
  assert.match(shell, /'\/tokenomics\/': 'route\.tokenomics'/);
});

test('tokenomics detail lives on its own page per token; list clicks navigate there', () => {
  const page = fs.readFileSync(new URL('../tokenomics/index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(page, /id="detail"/, 'breakdown panel must not stay on the list page');
  assert.match(page, /location\.href = '\/tokenomics\/' \+ encodeURIComponent\(t\.id\) \+ '\/'/);
  assert.match(page, /href="\/tokenomics\/\$\{t\.id\}\/"/);
  const detail = fs.readFileSync(new URL('../tokenomics/detail/index.html', import.meta.url), 'utf8');
  assert.match(detail, /\/api\/v1\/tokenomics\/' \+ encodeURIComponent\(id\)/);
  assert.match(detail, /Tokenomics research/);
  const vercel = JSON.parse(fs.readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  assert.ok(vercel.rewrites.some((r) => r.source === '/tokenomics/:id/' && r.destination === '/tokenomics/detail/?id=:id'));
});

test('tokenomics chart legend shows the token logo', () => {
  const page = fs.readFileSync(new URL('../tokenomics/index.html', import.meta.url), 'utf8');
  assert.match(page, /legend-chip.*p\.t\.image/s);
});

test('token detail has simple price chart and interactive tokenomics pie', () => {
  const detail = fs.readFileSync(new URL('../tokenomics/detail/index.html', import.meta.url), 'utf8');
  assert.match(detail, /id="price-chart"/);
  assert.match(detail, /id="price-days"/); assert.doesNotMatch(detail, /chart-tools|zoom-|export-svg/);
  assert.match(detail, /id="api-preview"[^>]*aria-controls="preview"[^>]*>.*<svg[^>]*>.*<span>API<\/span>/s);
  assert.match(detail, /getElementById\('api-preview'\)\.onclick = \(\) => openPreview\('\/api\/v1\/tokenomics\/' \+ encodeURIComponent\(t\.id\)\)/);
  assert.match(detail, /drawPrice\(t, one\.data\.priceHistory\)/);
  assert.match(detail, /id="pie-chart"/);
  assert.match(detail, /id="pie-legend"/);
  assert.match(detail, /function pieSlices/);
  assert.match(detail, /Not yet issued \(to max supply\)/);
});

test('market share pie shows token logo inside each slice', () => {
  const page = fs.readFileSync(new URL('../tokenomics/index.html', import.meta.url), 'utf8');
  assert.match(page, /class="slice-logo" href="\$\{p\.t\.image\}"/);
  assert.match(page, /logo-clip-\$\{i\}/);
});

test('API has shared header and preview drawer', () => {
  const tools = ROUTE_COLUMNS.find((column) => column.id === 'tools');
  assert.ok(tools.routes.some((route) => route.href === '/developers/' && route.label === 'API'));
  const api = fs.readFileSync(new URL('../developers/index.html', import.meta.url), 'utf8');
  assert.match(api, /class="breadcrumb"/);
  assert.match(api, /data-open-preview/);
  assert.match(api, /id="q"/);
  assert.match(api, /data-copy/);
  for (const rel of ['../tokenomics/index.html', '../tokenomics/detail/index.html']) {
    const page = fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
    assert.doesNotMatch(page, /class="back-btn"/, rel);
    assert.match(page, /page-container/, rel);
  }
});

test('detail chart crosshair, tooltip, 1D/5Y/All ranges, no zoom/export row', () => {
  const detail = fs.readFileSync(new URL('../tokenomics/detail/index.html', import.meta.url), 'utf8');
  assert.match(detail, /id="cross-v"/); assert.match(detail, /id="cross-h"/);
  assert.match(detail, /id="price-tip"/); assert.match(detail, /historyCache/);
  for (const v of ['1', '7', '30', '90', '365', '1825', 'max']) assert.match(detail, new RegExp(`<option value="${v}"`));
  assert.doesNotMatch(detail, /id="zoom-in"|id="zoom-reset"|id="export-svg"/);
  assert.doesNotMatch(detail, /Drag to pan, hover\/tap to scrub/);
  assert.match(detail, /tabular-nums/);
});

test('tokenomics and API pages use the main shell, favicon and nav', () => {
  for (const rel of ['../tokenomics/index.html', '../tokenomics/detail/index.html', '../developers/index.html']) {
    const page = fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
    assert.match(page, /assets\/css\/style\.css/, rel);
    assert.match(page, /crypto-bros-hex\.svg/, rel);
    assert.match(page, /class="site-head"/, rel);
    assert.match(page, /class="primary-nav"/, rel);
    assert.match(page, /assets\/js\/theme\.js/, rel);
  }
});

test('drawer foot: no Settings disclosure, theme + language one compact row', () => {
  const shell = fs.readFileSync(new URL('../assets/js/app-shell.js', import.meta.url), 'utf8');
  const i18n = fs.readFileSync(new URL('../assets/js/i18n.js', import.meta.url), 'utf8');
  const theme = fs.readFileSync(new URL('../assets/js/theme.js', import.meta.url), 'utf8');
  const css = fs.readFileSync(new URL('../assets/css/style.css', import.meta.url), 'utf8');
  assert.doesNotMatch(shell, /nav-settings-toggle|navSettingsPanel|settings\.title/);
  assert.match(shell, /nav-theme-columns/);
  assert.match(shell, /\['light', 'dark'\]/);
  assert.match(shell, /dataset\.themeChoice = choice/);
  assert.match(theme, /data-theme-choice/);
  assert.match(theme, /aria-pressed/);
  assert.match(css, /\.nav-theme-columns\s*\{[^}]*grid-template-columns: minmax\(0, 1fr\) minmax\(0, 1fr\)/s);
  assert.match(css, /\.nav-preferences \{[^}]*display: flex;[^}]*gap: 8px;/s);
  assert.match(css, /env\(safe-area-inset-bottom\)/);
  assert.match(shell, /nav-theme-label/);
  assert.match(i18n, /language-current-button/);
  assert.match(i18n, /lang-picker-overlay/);
  assert.match(i18n, /openLangConfirm\(code, returnTo\)/);
});

test('token breakout: compact dossiers, milestone sort/filter, source hidden, English', () => {
  const page = fs.readFileSync(new URL('../2026-memecoins/index.html', import.meta.url), 'utf8');
  const js = fs.readFileSync(new URL('../assets/js/memecoins-2026.js', import.meta.url), 'utf8');
  const css = fs.readFileSync(new URL('../assets/css/style.css', import.meta.url), 'utf8');
  assert.match(page, /<main class="wrap breakout-page" data-no-i18n>/);
  assert.match(page, /Verified Records/);
  assert.doesNotMatch(page, /verified events · research cutoff/);
  assert.doesNotMatch(page, /breakoutResultCount/);
  assert.match(page, /id="breakoutSort"/);
  assert.match(page, /Newest to hit \$100M/);
  assert.match(page, /id="breakoutMilestoneFilter"/);
  assert.match(page, /id="breakoutChainFilter"/);
  /* Source/provenance lives in the backend payload only — no source line
     at the bottom of the frontend page. */
  assert.doesNotMatch(page, /breakout-source-note|researchState/);
  assert.doesNotMatch(js, /researchState/);
  assert.doesNotMatch(page, /verified-line/);
  assert.match(js, /Intl\.DateTimeFormat\('en-US'/);
  assert.doesNotMatch(js, /breakout-card-sources/);
  assert.doesNotMatch(js, /Open dossier/);
  /* Fact order: Launch → Hit $100M MCap → Launch→ATH → Price ATH → Peak MCap → Peak FDV. */
  const factOrder = ["'Launch'", "'Hit $100M MCap'", "'Launch → ATH'", "'Price ATH'", "'Peak MCap'", "'Peak FDV'"]
    .map((label) => js.indexOf(label, js.indexOf('breakout-preview-facts')));
  assert.ok(factOrder.every((pos, i) => pos > 0 && (i === 0 || pos > factOrder[i - 1])));
  /* Only the 2026-launch mark, right of the title; short 5-digit price. */
  assert.match(js, /breakout-title-row/);
  assert.match(js, /launchBadge\(event\)/);
  assert.match(page, /value="2025-launch">2025 launch/);
  assert.doesNotMatch(js, /launchCohort/);
  assert.match(js, /maximumSignificantDigits: 5/);
  assert.match(js, /since launch/);
  assert.doesNotMatch(js, /Exact first crossing unavailable/);
  assert.match(js, /saitama-inu.*trustwallet/);
  assert.match(js, /evergrow-coin.*prnewswire/);
  assert.doesNotMatch(js, /"(?:saitama-inu|evergrow-coin)": "\/assets\/img\/brand/);
  assert.match(js, /milestone-desc/);
  assert.match(css, /\.breakout-controls/);
  /* Phone facts breathe in a 3+2 grid instead of five pressed columns. */
  assert.match(css, /\.breakout-preview-facts \{ grid-template-columns: repeat\(3, minmax\(0, 1fr\)\); \}/);
  /* Verified 2025-launch records researched with dated threshold evidence. */
  const server = fs.readFileSync(new URL('../server/market-service.mjs', import.meta.url), 'utf8');
  for (const id of ['official-trump', 'melania-meme', 'vine', 'libra', 'mubarak', 'useless-coin', 'test', 'czs-dog', 'binance-life']) {
    assert.match(server, new RegExp(`id: '${id}'`));
    assert.ok(fs.existsSync(new URL(`../2026-memecoins/${id}/index.html`, import.meta.url)), `${id} dossier`);
  }
  assert.match(server, /windowStart: '2020-01-01'/);
  assert.match(server, /peakFdv/);
  assert.match(server, /dexFallbackCurrent/);
  assert.match(js, /crossedExact/);
  for (const id of ['shiba-inu', 'floki', 'bonk', 'pepe', 'dogwifcoin', 'popcat', 'book-of-meme', 'pudgy-penguins']) {
    assert.match(server, new RegExp(`id: ['"]${id}['"]`));
    assert.ok(fs.existsSync(new URL(`../2026-memecoins/${id}/index.html`, import.meta.url)), `${id} dossier`);
  }
  assert.match(page, /value="2020-launch">2020 launch/);
  assert.match(page, /Tokens that hit \$100M in 2020–2026/);
  /* Chain filter is a logo dropdown; long chain names drop " Chain". */
  assert.match(page, /chain-dropdown-btn/);
  assert.match(js, /chainBadge\(chain, \{ size: 16 \}\)/);
  const brands = fs.readFileSync(new URL('../assets/js/chain-brands.js', import.meta.url), 'utf8');
  assert.match(brands, /name\.length > 10 && name\.endsWith\(' Chain'\)/);
  assert.doesNotMatch(page, /Compact dossiers sorted by milestone/);
});
