// Flat lat/lon map of the planet (paint, water, buildings, anchors):
//   npx tsx tests/tools/map.ts out.png [pxPerDeg=4] [lat0,lat1,lon0,lon1]
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { DoubleSide, Mesh, Ray, Vector3, type CubeTexture, type ShaderMaterial } from 'three';
import type { MeshBVH } from 'three-mesh-bvh';
import { DISTRICTS, dir, PLANET_RADIUS, SEA_RADIUS } from '../../src/chapter/data.ts';
import { createWorld } from '../../src/world/index.ts';
import { terrainHeight } from '../../src/world/terrain.ts';

const [out = 'map.png', pxArg = '4', box = '-90,90,-180,180'] = process.argv.slice(2);
const px = Number(pxArg);
const CLEAN = !!process.env.CLEAN;
const [lat0, lat1, lon0, lon1] = box.split(',').map(Number);
const W = Math.round((lon1 - lon0) * px), H = Math.round((lat1 - lat0) * px);
const world = await createWorld();
const terrain = world.group.children.find(c => c.name === 'Terrain') as Mesh;
const cube = (terrain.material as ShaderMaterial).uniforms.uGroundPaint.value as CubeTexture;
const faces = (cube.images as unknown as { image: { data: Uint8Array; width: number } }[]).map(f => f.image);
const structures = world.colliderMeshes.find(m => m.name === 'Structures') as Mesh;
const bvh = structures.geometry.boundsTree as MeshBVH;

function paintAt(n: Vector3): [number, number, number, number] {
  const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
  let face: number, sc: number, tc: number, m: number;
  if (ax >= ay && ax >= az) { m = ax; face = n.x > 0 ? 0 : 1; sc = n.x > 0 ? -n.z : n.z; tc = -n.y; }
  else if (ay >= az) { m = ay; face = n.y > 0 ? 2 : 3; sc = n.x; tc = n.y > 0 ? n.z : -n.z; }
  else { m = az; face = n.z > 0 ? 4 : 5; sc = n.z > 0 ? n.x : -n.x; tc = -n.y; }
  const img = faces[face], size = img.width;
  const u = Math.min(size - 1, Math.max(0, Math.floor((sc / m * 0.5 + 0.5) * size)));
  const v = Math.min(size - 1, Math.max(0, Math.floor((tc / m * 0.5 + 0.5) * size)));
  const i = (v * size + u) * 4;
  return [img.data[i], img.data[i + 1], img.data[i + 2], img.data[i + 3]];
}

const ray = new Ray();
const rows: string[] = [];
const rgb = Buffer.alloc(W * H * 3);
for (let y = 0; y < H; y++) {
  const lat = lat1 - (y + 0.5) / px;
  for (let x = 0; x < W; x++) {
    const lon = lon0 + (x + 0.5) / px;
    const n = dir(lat, lon);
    const h = terrainHeight(n);
    let c: number[] = h < SEA_RADIUS ? [110, 170, 200] : [150 + (h - PLANET_RADIUS) * 30, 190, 120];
    const [r, g, b, a] = paintAt(n);
    c = c.map((v, i) => v * (1 - a / 255) + [r, g, b][i] * a / 255);
    ray.set(n.clone().multiplyScalar(h + 8), n.clone().negate());
    const hit = bvh.raycastFirst(ray, DoubleSide);
    if (hit && hit.point.length() > h + 0.25) { const t = Math.min(1, (hit.point.length() - h) / 3); c = [120 - 80 * t, 60 - 30 * t, 50 - 20 * t]; }
    const o = (y * W + x) * 3;
    rgb[o] = Math.max(0, Math.min(255, c[0])); rgb[o + 1] = Math.max(0, Math.min(255, c[1])); rgb[o + 2] = Math.max(0, Math.min(255, c[2]));
  }
}
const ppm = `${out}.ppm`;
writeFileSync(ppm, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), rgb]));
// overlay: grid every 10°, district names, anchors
const svg: string[] = [`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}">`, `<image href="${ppm}.png" width="${W}" height="${H}"/>`];
const X = (lon: number) => (lon - lon0) * px, Y = (lat: number) => (lat1 - lat) * px;
if (!CLEAN) for (let lo = Math.ceil(lon0 / 10) * 10; lo <= lon1; lo += 10) svg.push(`<line x1="${X(lo)}" y1="0" x2="${X(lo)}" y2="${H}" stroke="#0003"/><text x="${X(lo) + 2}" y="12" font-size="10">${lo}</text>`);
if (!CLEAN) for (let la = Math.ceil(lat0 / 10) * 10; la <= lat1; la += 10) svg.push(`<line x1="0" y1="${Y(la)}" x2="${W}" y2="${Y(la)}" stroke="#0003"/><text x="2" y="${Y(la) - 2}" font-size="10">${la}</text>`);
const NAMES: Record<string, string> = { laocuo: '老厝', citang: '祠堂', qilou: '骑楼街', temple: '老爷宫', pagoda: '塔', hanjiang: '韩江', harbor: '渔港', teahill: '茶山', fanke: '番客楼', paifang: '牌坊街', village: '村巷', fields: '田洋' };
if (CLEAN) for (const [name, la, lo] of [['老街', 9, 104], ['渔村', -8, 183]] as const) svg.push(`<text x="${X(lo)}" y="${Y(la)}" font-size="18" font-weight="bold" fill="#fff" stroke="#2b2724" stroke-width="4" paint-order="stroke" text-anchor="middle" font-family="PingFang SC">${name}</text>`);
for (const d of DISTRICTS) if (CLEAN) svg.push(`<text x="${X(d.lon)}" y="${Y(d.lat)}" font-size="18" font-weight="bold" fill="#fff" stroke="#2b2724" stroke-width="4" paint-order="stroke" text-anchor="middle" font-family="PingFang SC">${NAMES[d.id] ?? d.id}</text>`); else svg.push(`<text x="${X(d.lon)}" y="${Y(d.lat)}" font-size="14" font-weight="bold" fill="#c00" text-anchor="middle">${d.id}</text>`);
const ll = (p: Vector3) => { const n = p.clone().normalize(); return [Math.asin(n.y) * 180 / Math.PI, Math.atan2(n.x, n.z) * 180 / Math.PI]; };
for (const [id, a] of CLEAN ? [] : [...Object.entries(world.anchors.spots), ...Object.entries(world.anchors.npcs)]) {
  const [la, lo] = ll(a.position);
  svg.push(`<circle cx="${X(lo)}" cy="${Y(la)}" r="3" fill="#00f"/><text x="${X(lo) + 4}" y="${Y(la) + 3}" font-size="9" fill="#00a">${id}</text>`);
}
svg.push('</svg>');
execFileSync('magick', [ppm, `${ppm}.png`]);
writeFileSync(`${out}.svg`, svg.join('\n'));
execFileSync('rsvg-convert', [`${out}.svg`, '-o', out]);
console.log(out, W, H);
