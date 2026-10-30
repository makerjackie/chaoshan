// Prints where each 物件 marker really lies (after moving to standable ground): npx tsx tests/tools/pickups.ts
import { Vector3 } from 'three';
import { PLANET_RADIUS, dir } from '../../src/chapter/data.ts';
import { CollisionWorld } from '../../src/physics.ts';
import { createWorld } from '../../src/world/index.ts';
import { placePickups } from '../../src/collect.ts';

const world = await createWorld();
const probe = { collision: new CollisionWorld(world.colliderMeshes), sampleRadius: (n: Vector3) => world.sampleRadius(n), isWater: (p: Vector3) => world.isWater(p) };
for (const spot of placePickups(probe, world.radius)) {
  const lat = Math.asin(spot.normal.y) * 180 / Math.PI, lon = Math.atan2(spot.normal.x, spot.normal.z) * 180 / Math.PI;
  const moved = spot.normal.angleTo(dir(spot.thing.lat, spot.thing.lon)) * PLANET_RADIUS;
  console.log(spot.thing.id.padEnd(14), spot.thing.district.padEnd(9), `want ${spot.thing.lat},${spot.thing.lon}`.padEnd(18), `at ${lat.toFixed(1)},${lon.toFixed(1)}`.padEnd(18), `moved ${moved.toFixed(2)}`);
}
