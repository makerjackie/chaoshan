import assert from 'node:assert/strict';
import test from 'node:test';
import { FIT } from '../src/world/kit.ts';
import { createWorld } from '../src/world/index.ts';

// The planet curves away from every flat district frame (d²/2R, 0.3 at 3 units) and the
// terrain rolls. Posts get automatic footings, long runs are built post to post and
// free-standing props are set down with kit.down(); tests/tools/fit.ts prints the full report.
test('no post floats above the curved ground', async () => {
  FIT.enabled = true;
  FIT.records.length = 0;
  try {
    await createWorld();
  } finally {
    FIT.enabled = false;
  }
  const posts = FIT.records.filter(r => r.kind === 'post');
  assert.ok(posts.length > 200, `audited posts: ${posts.length}`);
  // the melon field fence alone has ~30 posts
  assert.ok(posts.filter(r => r.where.startsWith('fields.ts')).length >= 25, 'field fence posts audited');
  const floating = posts.filter(r => r.gap > 0.04).map(r => `${r.where} ${r.gap.toFixed(2)}`);
  assert.deepEqual(floating, []);
});
