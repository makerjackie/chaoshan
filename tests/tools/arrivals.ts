// Print the overview arrival point of every district (lat,lon), its distance to the feature
// and the free space around it, plus a few roof probes:  npx tsx tests/tools/arrivals.ts
import { Vector3 } from 'three';
import { DISTRICTS, dir } from '../../src/chapter/data.ts';
import { CollisionWorld } from '../../src/physics.ts';
import { createWorld } from '../../src/world/index.ts';
import { placeArrival, focusAnchor, standAt, clearance } from '../../src/overview/places.ts';

const world = await createWorld();
const probe = { collision: new CollisionWorld(world.colliderMeshes), sampleRadius: (n: Vector3) => world.sampleRadius(n), isWater: (p: Vector3) => world.isWater(p) };
const latLon = (v: Vector3) => { const n = v.clone().normalize(); return [Math.asin(n.y) * 180 / Math.PI, Math.atan2(n.x, n.z) * 180 / Math.PI].map(x => x.toFixed(1)).join(','); };
for (const d of DISTRICTS) {
  const a = placeArrival(probe, world.anchors, d.id, world.radius);
  const f = focusAnchor(world.anchors, d.id);
  if (!a) { console.log(d.id, 'NO ARRIVAL'); continue; }
  console.log(d.id.padEnd(8), 'arrive', latLon(a.position), 'focus', latLon(f.position), 'dist', a.position.distanceTo(f.position).toFixed(2), 'clear', clearance(probe, a.position));
}
for (const [lat, lon] of process.argv.slice(2).map(text => text.split(',').map(Number))) {
  const n = dir(lat, lon);
  const support = probe.collision.supportAt(n.clone().multiplyScalar(world.sampleRadius(n) + 9), n, 14);
  const stand = standAt(probe, n);
  console.log('probe', lat, lon, 'ground', world.sampleRadius(n).toFixed(2), 'first hit', support?.point.length().toFixed(2), 'stand', stand ? stand.length().toFixed(2) : null);
}
