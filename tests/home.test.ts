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

test('granny’s doorway leads into the full-size house and back out', async () => {
  const world = await createWorld();
  const home = homeInterior();
  assert.ok(home, 'the home is registered');
  const spawn = world.anchors.spawn;
  assert.equal(home.atDoor(spawn.position), false, 'the spawn is in the yard');
  assert.equal(home.inside(spawn.position), false);
  // walk from the yard into the door of the house on the planet
  const physics = new CourierPhysics(new CollisionWorld(world.colliderMeshes), PLAYER_HEIGHT);
  physics.reset(spawn.position.clone().addScaledVector(spawn.normal, 0.025));
  let reached = false;
  const door = home.exit.position.clone().addScaledVector(home.exit.forward, -2.4);
  for (let i = 0; i < 8 * 60 && !reached; i++) {
    physics.update(1 / 60, { direction: sphereTangent(physics.up, door.clone().sub(physics.position)), amount: 1, sprint: false, jump: false });
    reached = home.atDoor(physics.position);
  }
  assert.ok(reached, `stepped into the doorway (stopped ${physics.position.distanceTo(door).toFixed(2)} from the target)`);
  // the full-size house: you stand on its floor, and the hall is a walk away
  assert.ok(home.inside(home.entry.position) && home.inside(home.hall));
  physics.reset(home.entry.position);
  for (let i = 0; i < 30; i++) physics.update(1 / 60, { direction: home.entry.forward, amount: 0, sprint: false, jump: false });
  assert.ok(physics.grounded, 'standing inside the door');
  assert.equal(home.atExit(physics.position), false, 'not walked out yet');
  walk(physics, home.hall, 8);
  assert.ok(physics.position.distanceTo(home.hall) < 0.6, `reached the hall (${physics.position.distanceTo(home.hall).toFixed(2)} short)`);
  // and back to the door
  let out = false;
  const exitDoor = home.point(0, 0.3, 0.5);
  for (let i = 0; i < 10 * 60 && !out; i++) {
    physics.update(1 / 60, { direction: sphereTangent(physics.up, exitDoor.clone().sub(physics.position)), amount: 1, sprint: false, jump: false });
    out = home.atExit(physics.position);
  }
  assert.ok(out, 'walked back into the front door');
  // the doorstep you come out on is ground in the yard
  physics.reset(home.exit.position);
  for (let i = 0; i < 60; i++) physics.update(1 / 60, { direction: home.exit.forward, amount: 0, sprint: false, jump: false });
  assert.ok(physics.grounded && !home.atDoor(physics.position), 'out on the doorstep, clear of the door');
});

test('every room of the full-size house is reachable on foot', async () => {
  const world = await createWorld();
  const home = homeInterior()!;
  const physics = new CourierPhysics(new CollisionWorld(world.colliderMeshes), PLAYER_HEIGHT);
  const rooms: [string, [number, number][]][] = [
    ['kitchen', [[0, -1.87], [-1.3, -1.87], [-2.6, -1.87], [-3.0, -2.6]]],
    ['study', [[0, -1.87], [1.3, -1.87], [2.6, -1.87], [3.3, -1.6]]],
    ['granny’s bedroom', [[0, -3.6], [0, -5.63], [-1.4, -5.63], [-2.7, -5.63], [-3.4, -7.4]]],
    ['parents’ bedroom', [[0, -3.6], [0, -5.63], [1.4, -5.63], [2.7, -5.63], [3.4, -7.4]]],
    ['the altar', [[0, -3.6], [0, -6.5], [-0.9, -8.0], [-0.9, -9.6]]],
  ];
  for (const [name, path] of rooms) {
    physics.reset(home.entry.position);
    for (const [x, z] of path) walk(physics, home.point(x, 0.4, z), 5);
    const [x, z] = path[path.length - 1];
    const goal = home.point(x, 0.4, z);
    const short = physics.position.clone().sub(goal).projectOnPlane(physics.up).length();
    assert.ok(short < 0.3, `${name}: stopped ${short.toFixed(2)} short`);
    assert.ok(physics.grounded, `${name}: on the floor`);
  }
});
