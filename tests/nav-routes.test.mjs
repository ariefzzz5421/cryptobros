import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ROUTE_COLUMNS, ROUTES } from '../assets/js/routes.js';

test('tokenomics is in the Markets drawer column with a New badge', () => {
  const markets = ROUTE_COLUMNS.find((column) => column.id === 'market');
  const tokenomics = markets.routes.find((route) => route.href === '/tokenomics/');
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

test('app shell refreshes routes after a bfcache restore', () => {
  const shell = fs.readFileSync(new URL('../assets/js/app-shell.js', import.meta.url), 'utf8');
  assert.match(shell, /addEventListener\('pageshow'/);
  assert.match(shell, /routes\.js\?v=/);
  assert.match(shell, /'\/tokenomics\/': 'route\.tokenomics'/);
});
