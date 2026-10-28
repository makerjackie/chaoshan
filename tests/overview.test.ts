import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { DISTRICTS, dir } from '../src/chapter/data.ts';
import type { World } from '../src/contracts.ts';
import { CollisionWorld, CourierPhysics } from '../src/physics.ts';
import { createWorld } from '../src/world/index.ts';
import { labelFade, nearestStand, overviewRefusal, placeArrival, standAt, type OverviewGate, type StandProbe } from '../src/overview/places.ts';

const PLAYER_HEIGHT = 1.155;
const PLAYER_RADIUS = PLAYER_HEIGHT * 0.2;

let shared: Promise<{ world: World; probe: StandProbe }> | undefined;
const build = () => shared ??= createWorld().then(world => ({
  world, probe: { collision: new CollisionWorld(world.colliderMeshes), sampleRadius: (n: Vector3) => world.sampleRadius(n), isWater: (p: Vector3) => world.isWater(p) },
}));

/** The real capsule must settle on a floor without being pushed out of anything. */
function settles(probe: StandProbe, at: Vector3): boolean {
  const physics = new CourierPhysics(probe.collision, PLAYER_HEIGHT);
  physics.reset(at);
  return physics.grounded && probe.collision.penetration(physics.position, physics.up, PLAYER_HEIGHT, PLAYER_RADIUS) < 0.03;
}

test('every district has a safe arrival in front of its feature', async () => {
  const { world, probe } = await build();
  for (const district of DISTRICTS) {
    const arrival = placeArrival(probe, world.anchors, district.id, world.radius);
    assert.ok(arrival, `${district.id}: no arrival found`);
    const normal = arrival.position.clone().normalize();
    assert.ok(Math.abs(arrival.forward.dot(normal)) < 1e-3, `${district.id}: forward not tangent`);
    assert.ok(arrival.position.length() < world.sampleRadius(normal) + 0.45, `${district.id}: arrival is on top of something`);
    assert.equal(world.isWater(arrival.position.clone().addScaledVector(normal, 0.05)), false, `${district.id}: arrival in the river`);
    assert.ok(settles(probe, arrival.position), `${district.id}: capsule does not settle at the arrival`);
  }
});

test('tapping open ground finds a standing point; tapping a roof or the river is refused or moved off', async () => {
  const { world, probe } = await build();
  // the middle of granny's front yard is open ground
  const yard = nearestStand(probe, dir(3, 0), world.radius);
  assert.ok(yard && settles(probe, yard));
  // the river channel itself is water: no point in the water is ever returned
  const river = DISTRICTS.find(d => d.id === 'hanjiang')!;
  const wet = standAt(probe, dir(river.lat, river.lon));
  if (wet) assert.equal(world.isWater(wet.clone().addScaledVector(wet.clone().normalize(), 0.05)), false);
  // the main hall of granny's house is a roof: standAt refuses it
  const door = world.anchors.spots.home_door.normal;
  const roof = door.clone().addScaledVector(new Vector3(0, 1, 0).addScaledVector(door, -door.y).normalize(), 0.2).normalize();
  const onRoof = standAt(probe, roof);
  if (onRoof) assert.ok(onRoof.length() < world.sampleRadius(roof) + 0.45);
});

test('labels fade out toward the far side of the planet', () => {
  const camera = new Vector3(0, 0, 40);
  assert.equal(labelFade(new Vector3(0, 0, 1), camera), 1);
  assert.equal(labelFade(new Vector3(0, 0, -1), camera), 0);
  assert.equal(labelFade(new Vector3(1, 0, 0), camera), 0);
  const rim = labelFade(new Vector3(0.95, 0, 0.3).normalize(), camera);
  assert.ok(rim > 0 && rim < 1);
});

test('the overview opens only during free play', () => {
  const free: OverviewGate = { phase: 'playing', storyPhase: 'gather', blocked: false, cinematic: false, busy: false, ending: false };
  assert.equal(overviewRefusal(free), null);
  assert.equal(overviewRefusal({ ...free, storyPhase: 'seek' }), null);
  assert.equal(overviewRefusal({ ...free, phase: 'title' }), 'notYet');
  assert.equal(overviewRefusal({ ...free, phase: 'arrival' }), 'notYet');
  assert.equal(overviewRefusal({ ...free, storyPhase: 'intro' }), 'notYet');
  assert.equal(overviewRefusal({ ...free, blocked: true }), 'busy');
  assert.equal(overviewRefusal({ ...free, cinematic: true }), 'busy');
  assert.equal(overviewRefusal({ ...free, busy: true }), 'busy');
  assert.equal(overviewRefusal({ ...free, ending: true }), 'ending');
});
