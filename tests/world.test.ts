import assert from 'node:assert/strict';
import test from 'node:test';
import { Mesh, Vector3 } from 'three';
import {
  PLANET_RADIUS,
  FRIENDS, NPC_PLACEMENTS, SPOT_HINTS, type NpcId, type SpotId,
} from '../src/chapter/data.ts';
import type { World, WorldEvent } from '../src/contracts.ts';
import { CollisionWorld, CourierPhysics } from '../src/physics.ts';
import { createWorld } from '../src/world/index.ts';

const PLAYER_HEIGHT = 1.155;
const PLAYER_RADIUS = PLAYER_HEIGHT * 0.2;
const EVENTS: WorldEvent[] = [
  'pole:taken', 'pole:returned', 'ahao:awake', 'goose:found', 'pompom:down',
  'drill:up', 'drill:1', 'drill:2', 'drill:3', 'drill:down', 'parade:start',
  'station:st_temple', 'station:st_paifang', 'station:st_qilou', 'station:st_bridge', 'station:st_citang',
];

let shared: Promise<World> | undefined;
const build = (): Promise<World> => shared ??= createWorld();
const finite = (v: Vector3) => Number.isFinite(v.x + v.y + v.z);

test('every canonical spot and NPC has a finite surface anchor', async () => {
  const world = await build();
  for (const id of Object.keys(SPOT_HINTS) as SpotId[]) {
    assert.ok(world.anchors.spots[id], `spot ${id}`);
  }
  for (const placement of NPC_PLACEMENTS) {
    assert.ok(world.anchors.npcs[placement.id as NpcId], `npc ${placement.id}`);
  }
  const anchors = [world.anchors.spawn, ...Object.values(world.anchors.spots), ...Object.values(world.anchors.npcs)];
  for (const anchor of anchors) {
    assert.ok(finite(anchor.position) && finite(anchor.normal) && finite(anchor.forward));
    assert.ok(Math.abs(anchor.normal.length() - 1) < 1e-6, 'anchor normal is unit');
    assert.ok(Math.abs(anchor.forward.length() - 1) < 1e-6, 'anchor forward is unit');
    assert.ok(Math.abs(anchor.forward.dot(anchor.normal)) < 1e-3, 'anchor forward is tangent');
    assert.ok(anchor.position.length() > PLANET_RADIUS - 2 && anchor.position.length() < PLANET_RADIUS + 6, `anchor radius ${anchor.position.length()}`);
  }
});

test('the spawn stands on walkable, dry ground', async () => {
  const world = await build();
  const spawn = world.anchors.spawn;
  const ground = world.sampleRadius(spawn.normal);
  assert.ok(spawn.position.length() >= ground - 0.06, `spawn ${spawn.position.length()} below ground ${ground}`);
  assert.equal(world.isWater(spawn.position.clone().addScaledVector(spawn.normal, 0.05)), false);
  const collision = new CollisionWorld(world.colliderMeshes);
  const physics = new CourierPhysics(collision, PLAYER_HEIGHT);
  physics.reset(spawn.position.clone().addScaledVector(spawn.normal, 0.025));
  assert.equal(physics.grounded, true, 'spawn is not on a walkable floor');
  assert.ok(collision.penetration(physics.position, physics.up, PLAYER_HEIGHT, PLAYER_RADIUS) < 0.03);
});

test('colliders and stats describe the whole world', async () => {
  const world = await build();
  assert.ok(world.groundMeshes.length > 0, 'no ground collider');
  assert.ok(world.colliderMeshes.length >= 2, 'terrain plus structures expected');
  assert.ok(world.colliderMeshes.every(mesh => (mesh as Mesh).isMesh));
  const stats = world.stats();
  assert.equal(stats.colliders, world.colliderMeshes.length);
  assert.ok(stats.staticTriangles > 0);
  // the planet is now fully built out (twelve places); only about a third of it is ever in view
  // radius 22: half again the land of radius 18; horizon culling keeps each frame's share about the same
  assert.ok(stats.staticTriangles < 460000, `staticTriangles ${stats.staticTriangles}`);
  assert.ok(stats.terrainTriangles > 0);
  assert.ok(stats.structureTriangles > 0);
});

test('world events, time of day and home lights do not throw', async () => {
  const world = await build();
  for (const event of EVENTS) {
    assert.doesNotThrow(() => world.event(event, true), event);
    assert.doesNotThrow(() => world.event(event, false), event);
  }
  for (const day of [0, 0.2, 0.5, 0.8, 1]) assert.doesNotThrow(() => world.setTime(day), `setTime(${day})`);
  for (const id of [...FRIENDS, 'player'] as const) {
    assert.doesNotThrow(() => world.setHomeLight(id, true), `${id} on`);
    assert.doesNotThrow(() => world.setHomeLight(id, false), `${id} off`);
  }
  for (let frame = 0; frame < 30; frame++) assert.doesNotThrow(() => world.update(frame / 60, 1 / 60));
});

test('static scenery is merged under the draw and triangle budgets', async () => {
  const world = await build();
  let meshes = 0, triangles = 0;
  world.group.traverse(object => {
    const mesh = object as Mesh;
    if (!mesh.isMesh) return;
    meshes++;
    const geometry = mesh.geometry;
    const instances = (mesh as unknown as { count?: number }).count;
    triangles += (geometry.index ? geometry.index.count : geometry.getAttribute('position').count) / 3 * (instances ?? 1);
  });
  assert.ok(meshes <= 190, `${meshes} world meshes`);
  // zone meshes beyond the horizon are hidden each frame (world/index.ts), so only nearby zones draw
  // twelve districts plus the procedural stand-ins for the Hunyuan props (hidden once the GLBs load)
  assert.ok(triangles < 530000, `${Math.round(triangles)} world triangles`);
  assert.ok(world.stats().staticTriangles < 460000);
});
