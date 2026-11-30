/* The lifetime-volume snapshot baked into the NFT research sets.

   The distinctions these guard: a totalVolumeEth figure is the OpenSea
   collection-stats value read on 2026-11-30 or it is null — never estimated,
   never a 24h volume promoted into a lifetime one; where OpenSea publishes
   no ETH figure (delisted collections, a HYPE-denominated collection) the
   snapshot stays null and the source string says why; preview imagery is
   official OpenSea CDN material with its source page recorded. */

import test from 'node:test';
import assert from 'node:assert/strict';

import { NFT_CASES, nftMetrics } from '../assets/js/nft-config.js';
import { NFT_2026 } from '../assets/js/nft-2026-config.js';

const SNAPSHOT_DATE = '2026-11-30';
const ALL = [...NFT_CASES, ...NFT_2026];

test('every entry carries the volume snapshot fields, dated 2026-11-30', () => {
  assert.equal(ALL.length, 18, 'expected 10 historical + 8 register entries');
  for (const item of ALL) {
    assert.ok('totalVolumeEth' in item, `${item.slug}: totalVolumeEth missing`);
    assert.equal(item.totalVolumeAsOf, SNAPSHOT_DATE, `${item.slug}: snapshot date drifted`);
    assert.equal(typeof item.totalVolumeSource, 'string', `${item.slug}: source missing`);
    assert.match(item.totalVolumeSource, /OpenSea collection stats/, `${item.slug}: source is not the OpenSea stats snapshot`);
  }
});

test('snapshot volumes are null or positive finite numbers — never estimated', () => {
  for (const item of ALL) {
    if (item.totalVolumeEth === null) continue;
    assert.ok(
      Number.isFinite(item.totalVolumeEth) && item.totalVolumeEth > 0,
      `${item.slug}: totalVolumeEth must be null or a positive number`,
    );
  }
});

test('the collections OpenSea cannot quote in ETH stay null, with the reason sourced', () => {
  const bySlug = Object.fromEntries(ALL.map((item) => [item.slug, item]));
  assert.equal(bySlug['robinhood-minis'].totalVolumeEth, null);
  assert.match(bySlug['robinhood-minis'].totalVolumeSource, /delisted/);
  assert.equal(bySlug['8skullz'].totalVolumeEth, null);
  assert.match(bySlug['8skullz'].totalVolumeSource, /delisted/);
  assert.equal(bySlug.mancers.totalVolumeEth, null);
  assert.match(bySlug.mancers.totalVolumeSource, /HYPE-denominated/);
});

test('the blue-chip snapshots are in the order the market records them', () => {
  const bySlug = Object.fromEntries(ALL.map((item) => [item.slug, item]));
  assert.ok(bySlug['bored-ape-yacht-club'].totalVolumeEth > 1_000_000, 'BAYC lifetime volume should exceed 1M ETH');
  assert.ok(bySlug.cryptopunks.totalVolumeEth > 1_000_000, 'CryptoPunks lifetime volume should exceed 1M ETH');
  assert.ok(
    bySlug.fidenza.totalVolumeEth < bySlug.doodles.totalVolumeEth,
    'Fidenza (999 pieces) should trail Doodles in lifetime volume',
  );
  for (const item of NFT_2026) {
    if (item.totalVolumeEth === null) continue;
    assert.ok(item.totalVolumeEth < 100_000, `${item.slug}: a 2026 collection cannot carry a blue-chip lifetime volume`);
  }
});

test('nftMetrics falls back to the snapshot, and a live value still wins', () => {
  const item = { peakFloor: { eth: 40 }, totalVolumeEth: 1234.5, totalVolumeSource: 'OpenSea collection stats · test' };
  const fromSnapshot = nftMetrics(item, null);
  assert.equal(fromSnapshot.lifetimeVolumeEth, 1234.5);
  assert.equal(fromSnapshot.volumeSource, 'OpenSea collection stats · test');
  const fromLive = nftMetrics(item, { lifetimeVolumeEth: 2000, volumeSource: 'OpenSea' });
  assert.equal(fromLive.lifetimeVolumeEth, 2000, 'live provider value must override the snapshot');
  assert.equal(fromLive.volumeSource, 'OpenSea');
});

test('every historical entry now satisfies the volume half of the rule from its snapshot', () => {
  for (const item of NFT_CASES) {
    const metrics = nftMetrics(item, null);
    assert.ok(
      metrics.lifetimeVolumeEth !== null && metrics.lifetimeVolumeEth >= 25,
      `${item.slug}: snapshot volume should clear the 25 ETH condition or be null`,
    );
    assert.equal(metrics.qualifiesHistoricalRule, 'qualified', `${item.slug}: peak + snapshot volume should qualify`);
  }
});

test('preview imagery is official OpenSea CDN material with a recorded source page', () => {
  for (const item of ALL) {
    assert.ok(Array.isArray(item.previews), `${item.slug}: previews must be an array`);
    for (const preview of item.previews) {
      assert.match(preview.src, /^https:\/\/(i|i2c)\.seadn\.io\//, `${item.slug}: preview is not an OpenSea CDN URL`);
      assert.match(preview.sourcePage, /^https:\/\/opensea\.io\/collection\//, `${item.slug}: preview source page is not the OpenSea collection`);
    }
  }
  const bySlug = Object.fromEntries(ALL.map((item) => [item.slug, item]));
  assert.equal(bySlug['robinhood-minis'].previews.length, 0, 'delisted collection must not gain a gallery');
  assert.equal(bySlug['8skullz'].previews.length, 0, 'delisted collection must not gain a gallery');
  assert.ok(bySlug.cryptopunks.previews.length >= 2, 'CryptoPunks should carry a gallery');
  assert.ok(bySlug.doodles.previews.length >= 2, 'Doodles should carry a gallery');
});
