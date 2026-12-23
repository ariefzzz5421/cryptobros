const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
const client = path.join(dist, 'client');
const server = path.join(dist, 'server');

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(client, { recursive: true });
fs.mkdirSync(server, { recursive: true });

fs.copyFileSync(path.join(root, 'index.html'), path.join(client, 'index.html'));
for (const directory of ['assets', 'globe', 'heatmap', 'sentiment', 'projects', 'launchpads', 'cases', '2026-memecoins', 'nft', 'nft-2026', 'airdrops', 'neobank', 'btc-halving', 'moment', 'developers', 'tokenomics', 'upcoming-project']) {
  fs.cpSync(path.join(root, directory), path.join(client, directory), { recursive: true });
}
/* Round #54: the /nft-2026/ INDEX page is retired — its listing lives at
   /nft/2026/ now. The detail children under nft-2026/ stay (their paths
   are link-stable); only the index is dropped from the build output.
   The source file stays in the tree until it is deleted on GitHub, so
   the removal happens here, after the directory copy. */
fs.rmSync(path.join(client, 'nft-2026', 'index.html'), { force: true });

/* Every routed page needs the Logo Matrix stylesheet and the pre-paint
   arrival gate before first paint. Only the homepage carried the stylesheet
   in source, so the other 127 pages could flash an unstyled loader (or the
   destination page) while brand-motion.css was injected late by JS. The
   inline gate also supplies pt-enter on newer pages that missed the older
   per-page script. It is idempotent and has its own 1.8s failsafe. */
const THEME_HEAD = `<script>try{var cbTheme=localStorage.getItem('heatmap-volume-theme');if(cbTheme!=='light'&&cbTheme!=='dark')cbTheme=window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';document.documentElement.dataset.theme=cbTheme;document.documentElement.style.colorScheme=cbTheme}catch(e){}</script>`;
const ROUTE_MOTION_HEAD = `<link rel="stylesheet" href="/assets/css/brand-motion.css?v=20261223q"><script>try{var cbRoute=+sessionStorage.getItem('cb-route-loading');var cbPt=+sessionStorage.getItem('cb-pt');var cbReduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;if(cbPt){sessionStorage.removeItem('cb-pt');if(Date.now()-cbPt<10000&&!cbReduced){document.documentElement.classList.add('pt-enter')}}if(cbRoute&&(cbRoute===1||Date.now()-cbRoute<10000)&&!cbReduced){document.documentElement.classList.add('cb-route-pending');setTimeout(function(){document.documentElement.classList.remove('cb-route-pending')},1800)}}catch(e){}</script>`;

function injectRouteMotion(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      injectRouteMotion(file);
    } else if (entry.name.endsWith('.html')) {
      let html = fs.readFileSync(file, 'utf8');
      let changed = false;
      if (!html.includes('heatmap-volume-theme')) {
        html = html.replace('</head>', `${THEME_HEAD}</head>`);
        changed = true;
      }
      if (!html.includes('cb-route-pending')) {
        const head = html.includes('/assets/css/brand-motion.css?v=20261223q')
          ? ROUTE_MOTION_HEAD.replace('<link rel="stylesheet" href="/assets/css/brand-motion.css?v=20261223q">', '')
          : ROUTE_MOTION_HEAD;
        html = html.replace('</head>', `${head}</head>`);
        changed = true;
      }
      if (changed) fs.writeFileSync(file, html);
    }
  }
}

injectRouteMotion(client);
/* Cache-bust loader-critical assets in built HTML so phones cannot keep
   the old header/hairline/footer loader bundle. */
(function versionLoaderAssets(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) versionLoaderAssets(file);
    else if (entry.name.endsWith('.html')) {
      const html = fs.readFileSync(file, 'utf8')
        .replaceAll('/assets/css/style.css"', '/assets/css/style.css?v=20261223q"')
        .replaceAll('/assets/js/theme.js"', '/assets/js/theme.js?v=20261223q"');
      fs.writeFileSync(file, html);
    }
  }
})(client);


/* Footer provenance/source lines stay in source/backend data, but the
   frontend footer is intentionally one precise line: brand + WIB clock.
   Strip every direct footer note (source/research/backend copy) from the
   built HTML, leaving only the standard foot-bar. */
(function normalizeFooters(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) normalizeFooters(file);
    else if (entry.name.endsWith('.html')) {
      const html = fs.readFileSync(file, 'utf8').replace(
        /<footer class="site-foot([^"]*)">[\s\S]*?<div class="foot-bar">[\s\S]*?<\/div><\/footer>/g,
        (footer, classes) => {
          const bar = footer.match(/<div class="foot-bar">[\s\S]*?<\/div>(?=<\/footer>)/)?.[0];
          return bar ? `<footer class="site-foot${classes}">${bar}</footer>` : footer;
        },
      );
      fs.writeFileSync(file, html);
    }
  }
})(client);

fs.copyFileSync(
  path.join(root, 'server', 'market-service.mjs'),
  path.join(server, 'market-service.mjs'),
);
for (const file of ['token-utils.mjs', 'launchpad-config.mjs', 'public-api.mjs', 'tokenomics-research.mjs']) {
  fs.copyFileSync(path.join(root, 'server', file), path.join(server, file));
}
/* market-service imports the keyed OpenSea provider, so the worker needs the
   whole providers directory or the bundle fails to resolve at runtime. */
fs.cpSync(path.join(root, 'server', 'providers'), path.join(server, 'providers'), { recursive: true });

fs.writeFileSync(
  path.join(server, 'index.js'),
  `import { getMarketPayload } from './market-service.mjs';
import { getPublicApiPayload, CORS_HEADERS } from './public-api.mjs';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/market' || url.pathname === '/api/market/') {
      try {
        const payload = await getMarketPayload(url);
        const status = payload.status || (payload.ok === false ? 502 : 200);
        return Response.json(payload, {
          status,
          headers: {
            'Cache-Control': 'public, max-age=0, s-maxage=10, stale-while-revalidate=120',
          },
        });
      } catch (error) {
        return Response.json(
          { ok: false, error: error.message || 'Market data unavailable' },
          { status: 502 },
        );
      }
    }
    if (url.pathname === '/api/v1' || url.pathname.startsWith('/api/v1/')) {
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS_HEADERS });
      const { status, cacheControl, payload } = await getPublicApiPayload(url, { origin: url.origin });
      return Response.json(payload, { status, headers: { ...CORS_HEADERS, 'Cache-Control': cacheControl } });
    }
    if (!url.pathname.includes('.') && !url.pathname.endsWith('/')) {
      return Response.redirect(url.origin + url.pathname + '/' + url.search, 308);
    }
    if (url.pathname.endsWith('/')) {
      url.pathname += 'index.html';
      return env.ASSETS.fetch(new Request(url, request));
    }
    return env.ASSETS.fetch(request);
  },
};
`,
);

const hostingFile = path.join(root, '.openai', 'hosting.json');
if (fs.existsSync(hostingFile)) {
  const distOpenAI = path.join(dist, '.openai');
  fs.mkdirSync(distOpenAI, { recursive: true });
  fs.copyFileSync(hostingFile, path.join(distOpenAI, 'hosting.json'));
}

console.log('Built client and shared market-data worker.');
