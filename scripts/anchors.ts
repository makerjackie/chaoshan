// Prints every story anchor with its lat/lon and the distance between pairs given on the command line.
//   npx tsx scripts/anchors.ts pole:under_ahao goose:ahai
import { createWorld } from '../src/world/index.ts';
import { latLon } from '../src/world/frame.ts';

const world = await createWorld();
const find = (id: string) => world.anchors.spots[id as never] ?? world.anchors.npcs[id as never];
const pairs = process.argv.slice(2);
if (!pairs.length) {
  for (const [kind, table] of [['spot', world.anchors.spots], ['npc', world.anchors.npcs]] as const) {
    for (const [id, anchor] of Object.entries(table)) {
      const { lat, lon } = latLon(anchor.position);
      console.log(`${kind} ${id.padEnd(12)} lat ${lat.toFixed(1).padStart(6)} lon ${lon.toFixed(1).padStart(7)} r ${anchor.position.length().toFixed(2)}`);
    }
  }
}
for (const pair of pairs) {
  const [a, b] = pair.split(':');
  console.log(`${a} ↔ ${b}: ${find(a).position.distanceTo(find(b).position).toFixed(2)}`);
}
