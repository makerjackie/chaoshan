import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { DISTRICTS, FOODS, PLANET_RADIUS, dir } from '../src/chapter/data.ts';
import {
  BADGES, BADGE_IDS, FOOD_MEMORY, THINGS, THING_IDS, earnedBadges, foodDistrict, placeStats, type BadgeFacts,
} from '../src/chapter/collection.ts';
import { CollisionWorld } from '../src/physics.ts';
import { createWorld } from '../src/world/index.ts';
import { placePickups } from '../src/collect.ts';
import { BADGE_EMBLEM } from '../src/ui/badges.ts';
import { placeIcon } from '../src/ui/place-icons.ts';

const facts = (over: Partial<BadgeFacts> = {}): BadgeFacts => ({
  flags: () => false, recruited: 0, things: 0, visited: 0, districts: DISTRICTS.length, badges: [], nightSteps: 0, postscript: false, clip: false, ...over,
});

test('every thing and food has bilingual copy, a district and a card', () => {
  assert.equal(new Set(THINGS.map(t => t.id)).size, THING_IDS.length);
  assert.ok(THINGS.length >= 14);
  for (const thing of THINGS) {
    assert.ok(DISTRICTS.some(d => d.id === thing.district), thing.id);
    for (const text of [thing.name, thing.hint, thing.memory]) assert.ok(text.zh && text.en, thing.id);
    assert.ok(thing.memory.zh.split('\n').length <= 3 && thing.memory.en.split('\n').length <= 3);
  }
  for (const food of FOODS) { assert.ok(FOOD_MEMORY[food].zh && FOOD_MEMORY[food].en, food); assert.ok(DISTRICTS.some(d => d.id === foodDistrict(food)), food); }
  for (const badge of BADGES) assert.ok(badge.name.zh && badge.name.en && badge.how.zh && badge.how.en, badge.id);
  assert.equal(BADGES.length, BADGE_IDS.length);
});

test('badge rules', () => {
  assert.deepEqual(earnedBadges(facts()), []);
  const allFlags = (flag: string) => FOODS.some(f => `ate.${f}` === flag) || ['tea.brewed', 'met.uncleA', 'met.uncleB', 'farewell'].includes(flag);
  const all = earnedBadges(facts({ flags: allFlags, recruited: 6, things: THINGS.length, visited: DISTRICTS.length, nightSteps: 99, postscript: true, clip: true }));
  assert.deepEqual([...all].sort(), [...BADGE_IDS].sort());
  const noTea = earnedBadges(facts({ flags: flag => allFlags(flag) && flag !== 'tea.brewed' }));
  assert.ok(!noTea.includes('gongfucha') && noTea.includes('shishen'));
  assert.ok(!earnedBadges(facts({ recruited: 5 })).includes('jiaoji'));
  assert.ok(!earnedBadges(facts({ visited: DISTRICTS.length - 1 })).includes('xingbian'));
});

test('place stats count foods and things per district', () => {
  const stats = placeStats(DISTRICTS.map(d => d.id), id => id === 'muji', id => id === 'tea');
  assert.deepEqual(stats.village.things, [1, 2]);
  assert.equal(stats.teahill.foods[0], 1);
  assert.equal(Object.values(stats).reduce((sum, s) => sum + s.things[1], 0), THINGS.length);
  assert.equal(Object.values(stats).reduce((sum, s) => sum + s.foods[1], 0), FOODS.length);
});

test('emblems and place icons render for every id', () => {
  for (const id of BADGE_IDS) { assert.match(BADGE_EMBLEM(id, true), /<svg/); assert.match(BADGE_EMBLEM(id, false), /<svg/); }
  for (const d of DISTRICTS) assert.match(placeIcon(d.id), /<svg/);
  assert.match(placeIcon('caishichang'), /<svg/);
});

test('every thing has a standable spot in its own district', async () => {
  const world = await createWorld();
  const probe = { collision: new CollisionWorld(world.colliderMeshes), sampleRadius: (n: Vector3) => world.sampleRadius(n), isWater: (p: Vector3) => world.isWater(p) };
  const spots = placePickups(probe, world.radius);
  assert.equal(spots.length, THINGS.length, `missing: ${THINGS.filter(t => !spots.some(s => s.thing.id === t.id)).map(t => t.id)}`);
  for (const spot of spots) {
    const moved = spot.normal.angleTo(dir(spot.thing.lat, spot.thing.lon)) * PLANET_RADIUS;
    assert.ok(moved < 3, `${spot.thing.id} moved ${moved.toFixed(1)}`);
    const district = DISTRICTS.find(d => d.id === spot.thing.district)!;
    const angle = Math.acos(Math.min(1, spot.normal.dot(dir(district.lat, district.lon)))) * 180 / Math.PI;
    assert.ok(angle <= district.extent + 3, `${spot.thing.id} is ${angle.toFixed(0)} deg from ${district.id}`);
  }
  for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) assert.ok(spots[i].position.distanceTo(spots[j].position) > 2, `${spots[i].thing.id}/${spots[j].thing.id}`);
});
