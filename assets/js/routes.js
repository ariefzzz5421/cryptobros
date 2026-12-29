/* Single source of truth for the site routes.
   The drawer (mobile) and sidebar (desktop) share this one config: four
   clean sections, one top-to-bottom route order for every viewport.

   Icons are 24x24 stroked paths drawn on currentColor. */

export const ROUTE_COLUMNS = [
  {
    id: 'market',
    label: 'Markets',
    labelId: 'Pasar',
    routes: [
      {
        href: '/',
        label: 'Dashboard',
        labelId: 'Dasbor',
        /* stacked bars — the shape of the heatmap and volume panels */
        icon: 'M4 19V11M9 19V5M14 19V14M19 19V8',
      },
      {
        href: '/globe/',
        label: 'Globe',
        labelId: 'Globe',
        /* lucide globe — sphere with its ellipse meridian */
        icon: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3 12h18M12 3c2.5 2.6 3.9 5.7 3.9 9s-1.4 6.4-3.9 9c-2.5-2.6-3.9-5.7-3.9-9S9.5 5.6 12 3Z',
      },
      {
        href: '/sentiment/',
        label: 'Sentiment',
        labelId: 'Sentimen',
        /* pulse line — protocol activity over time */
        icon: 'M3 12h4l3 7 4-14 3 7h4',
      },
      {
        href: '/btc-halving/',
        label: 'BTC Halving',
        labelId: 'Halving BTC',
        /* a block split in half — the subsidy schedule itself */
        icon: 'M5 5h14v14H5zM12 5v14',
      },
      {
        href: '/moment/',
        label: 'Moment',
        labelId: 'Moment',
        /* a clock face — the price history and the moments on it */
        icon: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 6v6l4 2',
      },
    ],
  },
  {
    id: 'memecoin',
    label: 'Cases',
    labelId: 'Cases',
    routes: [
      {
        href: '/heatmap/',
        label: 'Memecoin Heatmap',
        labelId: 'Heatmap memecoin',
        /* tile grid — the heatmap's own shape */
        icon: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
      },
      {
        href: '/cases/',
        label: 'Memecoin Cases',
        labelId: 'Memecoin Cases',
        /* article page with text lines */
        icon: 'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7',
      },
      {
        href: '/altcoin-cases/',
        label: 'Altcoin Cases',
        labelId: 'Altcoin Cases',
        badge: 'New',
        /* crown — altcoins that crossed $1B and peaked, distinct from the
           Memecoin Cases article page */
        icon: 'M2.5 5 5.5 16h13L21.5 5l-6 6.5L12 4.5l-3.5 7zM5.5 20h13',
      },
      {
        href: '/2026-memecoins/',
        label: 'Breakouts',
        labelId: 'Memecoin 2026',
        /* rising line breaking through a threshold */
        icon: 'M3 17l6-6 4 4 8-8M15 7h6v6',
      },
    ],
  },
  {
    id: 'launch',
    label: 'Launch',
    labelId: 'Peluncuran',
    routes: [
      {
        href: '/projects/',
        label: 'Projects',
        labelId: 'Proyek',
        /* stacked layers — protocols ranked as one board */
        icon: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5M3 18l9 5 9-5',
      },
      {
        href: '/upcoming-project/',
        label: 'Upcoming Project',
        labelId: 'Proyek Mendatang',
        /* rocket — upcoming project research */
        icon: 'M5 19c4.5-.5 10.5-4 13-13-9 2.5-12.5 8.5-13 13ZM5 19c-1.2.2-2 1-2.2 2.2C4 21 4.8 20.2 5 19ZM14.5 9.5a2 2 0 1 0 0-.01',
      },
      {
        href: '/launchpads/',
        label: 'Launchpads',
        labelId: 'Launchpad',
        icon: 'M5 15 9 6l4-3 6 6-3 4-3-3-3 8zM7 17l-2 3M14 16l3 3',
      },
      {
        href: '/airdrops/',
        label: 'Airdrops',
        labelId: 'Airdrop',
        /* a parachute — tokens dropped to a wide set of wallets */
        icon: 'M12 3a8 8 0 0 0-8 8h16a8 8 0 0 0-8-8zM4 11l5 4M20 11l-5 4M12 3v12M9 15h6l-1.5 6h-3z',
      },
      {
        href: '/profile/',
        label: 'Profile',
        labelId: 'Profil',
        badge: 'New',
        /* user circle — profile */
        icon: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM5.5 19a7 7 0 0 1 13 0',
      },
    ],
  },
  {
    id: 'tools',
    label: 'Tools & Asset',
    labelId: 'Tools & Aset',
    routes: [
      {
        href: '/tokenomics/',
        label: 'Tokenomics',
        labelId: 'Tokenomics',
        badge: 'New',
        /* pie chart — market-cap share of the top 100 tokens */
        icon: 'M12 3a9 9 0 1 0 9 9h-9zM14 2.5A9 9 0 0 1 21.5 10H14z',
      },
      {
        href: '/nft/',
        label: 'NFT',
        labelId: 'NFT',
        /* ETH-style diamond */
        icon: 'M12 2 5 12l7 4 7-4zM5 14l7 8 7-8-7 4z',
      },
      {
        href: '/neobank/',
        label: 'Payments',
        labelId: 'Pembayaran',
        /* a card over a phone — banking without a branch */
        icon: 'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 8h6M9 12h6M11 17h2',
      },
      {
        href: '/developers/',
        label: 'API',
        labelId: 'API',
        badge: 'New',
        /* code brackets — the public API route */
        icon: 'M8 6 3 12l5 6M16 6l5 6-5 6',
      },
    ],
  },
];
export const ROUTES = ROUTE_COLUMNS.flatMap((column) => column.routes);

/* The deepest matching route wins so article endpoints highlight their parent
   topic (for example /cases/doge/ highlights Memecoin cases). */
export function activeRoute(pathname = window.location.pathname) {
  const path = pathname.endsWith('/') ? pathname : `${pathname}/`;
  let best = null;
  for (const route of ROUTES) {
    if (route.href === '/' ? path === '/' : path.startsWith(route.href)) {
      if (!best || route.href.length > best.href.length) best = route;
    }
  }
  return best;
}
