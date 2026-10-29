// Bake the painted ground (roads, yards, paving, ponds) once at build time:
//   npx tsx scripts/bake-ground.ts
// The world is deterministic, so the cube map the game would bake on every load (about a
// second on a laptop, several on a phone) is written to public/ground/face-0..5.webp plus
// ground.json; production loads those and skips the bake. Run by `npm run build`.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import type { CubeTexture, Mesh, ShaderMaterial } from 'three';
import { createWorld } from '../src/world/index.ts';
import { PAINT_SIZE } from '../src/world/groundPaint.ts';

const out = 'public/ground';
const world = await createWorld();
const terrain = world.group.children.find(c => c.name === 'Terrain') as Mesh;
const cube = (terrain.material as ShaderMaterial).uniforms.uGroundPaint.value as CubeTexture;
const faces = (cube.images as unknown as { image: { data: Uint8Array; width: number; height: number } }[]).map(f => f.image);
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const hash = createHash('sha1');
faces.forEach((face, i) => {
  const raw = `${out}/face-${i}.raw`;
  writeFileSync(raw, face.data);
  hash.update(face.data);
  // lossy colour, lossless alpha (the alpha is how much paint covers the grass)
  execFileSync('magick', ['-size', `${face.width}x${face.height}`, '-depth', '8', `rgba:${raw}`, '-define', 'webp:alpha-quality=100', '-quality', '86', `${out}/face-${i}.webp`]);
  rmSync(raw);
});
writeFileSync(`${out}/ground.json`, JSON.stringify({ size: PAINT_SIZE, hash: hash.digest('hex').slice(0, 12) }) + '\n');
console.log(`baked ground paint → ${out} (${PAINT_SIZE}² × 6)`);
process.exit(0);
