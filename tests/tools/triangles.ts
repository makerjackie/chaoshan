// Per-zone static triangle report: npx tsx tests/tools/triangles.ts
import { createWorld } from '../../src/world/index.ts';
const world = await createWorld();
const stats = world.stats() as Record<string, number>;
console.log('static', stats.staticTriangles, 'terrain', stats.terrainTriangles, 'structures', stats.structureTriangles);
for (const [key, value] of Object.entries(stats).filter(([k]) => k.startsWith('tri:')).sort((a, b) => b[1] - a[1])) console.log(key.slice(4).padEnd(10), value);
