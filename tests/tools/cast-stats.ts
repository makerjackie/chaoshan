// Prints height, mesh count and triangles per cast member: npx tsx tests/tools/cast-stats.ts
import '../people-data.ts';
import type { Mesh } from 'three';
import { createCharacter } from '../../src/character/index.ts';
import { SPECS } from '../../src/character/cast/index.ts';

const count = (c: ReturnType<typeof createCharacter>) => {
  let tris = 0, meshes = 0;
  c.group.traverse(o => { const m = o as Mesh; if (m.isMesh && m.name !== 'ContactShadow') { meshes++; tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; } });
  return { tris: Math.round(tris), meshes };
};
console.log('id         height meshes triangles (body without decorations)');
for (const id of [...Object.keys(SPECS), 'dog'] as Parameters<typeof createCharacter>[0][]) {
  const c = createCharacter(id);
  const all = count(c);
  const bare = id === 'dog' ? all : count(createCharacter(id, { decorate: undefined }));
  console.log(id.padEnd(10), c.height.toFixed(3), all.meshes, all.tris, `(${bare.tris})`);
}
