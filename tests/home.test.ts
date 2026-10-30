import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { CollisionWorld, CourierPhysics } from '../src/physics.ts';
import { sphereTangent } from '../src/sphere.ts';
import { createWorld } from '../src/world/index.ts';
import { homeInterior } from '../src/world/laocuo-inside.ts';

const PLAYER_HEIGHT = 1.155;

/** Walk the capsule toward `target` (world point) for at most `seconds`; returns the physics. */
function walk(physics: CourierPhysics, target: Vector3, seconds: number): void {
  for (let i = 0; i < seconds * 60; i++) {
    const to = target.clone().sub(physics.position);
    if (to.clone().projectOnPlane(physics.up).length() < 0.15) break;
    physics.update(1 / 60, { direction: sphereTangent(physics.up, to), amount: 1, sprint: false, jump: false });
  }
}

test('granny’s house can be walked into: from the spawn through the door and the sky-well to the altar', async () => {
  const world = await createWorld();
  const home = homeInterior();
  assert.ok(home, 'the home interior is registered');
  const spawn = world.anchors.spawn;
  assert.equal(home.contains(spawn.position), false, 'the spawn is in the yard');
  assert.equal(home.contains(home.hall), true, 'the hall is indoors');
  const physics = new CourierPhysics(new CollisionWorld(world.colliderMeshes), PLAYER_HEIGHT);
  physics.reset(spawn.position.clone().addScaledVector(spawn.normal, 0.025));
  // straight in: the door, the sky-well, up the step into the hall, stopped by the eight-immortals table
  walk(physics, home.hall, 8);
  assert.ok(home.contains(physics.position), 'the capsule got inside');
  assert.ok(physics.position.distanceTo(home.hall) < 0.6, `reached the hall (${physics.position.distanceTo(home.hall).toFixed(2)} short)`);
  assert.ok(physics.grounded, 'standing on the hall floor');
  // and back out into the yard
  walk(physics, spawn.position, 8);
  assert.equal(home.contains(physics.position), false, 'walked back out');
  assert.ok(physics.position.distanceTo(spawn.position) < 0.6, 'back at the spawn');
});

test('every room of the house is reachable on foot', async () => {
  const world = await createWorld();
  const home = homeInterior()!;
  const physics = new CourierPhysics(new CollisionWorld(world.colliderMeshes), PLAYER_HEIGHT);
  const rooms: [string, [number, number][]][] = [
    ['kitchen', [[0, -0.95], [-1.35, -0.95], [-1.62, -1.3]]],
    ['study', [[0, -0.95], [1.35, -0.95], [1.6, -1.5]]],
    ['granny’s bedroom', [[0, -1.6], [0, -2.9], [-1.35, -2.9], [-1.6, -3.6]]],
    ['parents’ bedroom', [[0, -1.6], [0, -2.9], [1.35, -2.9], [1.55, -3.5]]],
  ];
  for (const [name, path] of rooms) {
    const start = home.point(0, 0.5, -1.4);
    physics.reset(start);
    for (const [x, z] of path) walk(physics, home.point(x, 0.3, z), 4);
    const [x, z] = path[path.length - 1];
    const goal = home.point(x, 0.3, z);
    const short = physics.position.clone().sub(goal).projectOnPlane(physics.up).length();
    assert.ok(short < 0.3, `${name}: stopped ${short.toFixed(2)} short`);
    assert.ok(physics.grounded, `${name}: on the floor`);
  }
});

test('the indoor camera may cross the house’s own walls but nothing beyond them', async () => {
  await createWorld();
  const home = homeInterior()!;
  const up = home.hall.clone().normalize();
  assert.equal(home.passable(home.hall.clone().addScaledVector(up, 2.5)), true, 'above the hall');
  assert.equal(home.passable(home.hall.clone().addScaledVector(up, 12)), false, 'high over the roof');
  const away = sphereTangent(up, new Vector3(1, 0, 0));
  assert.equal(home.passable(home.hall.clone().addScaledVector(away, 6)), false, 'the neighbours');
  home.setCutaway(1);
  home.setCutaway(0);
});
