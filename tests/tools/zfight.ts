// Z-fighting audit: npx tsx tests/tools/zfight.ts [--all]
// Finds pairs of visible triangles that lie in the same plane (same facing, within a few
// millimetres) and overlap, with different colours: on screen they flicker as the camera moves.
// Grouped by the pair of source lines that drew them, worst (largest overlap) first.
// --all also reports same-colour pairs.
import type { BufferGeometry, Mesh } from 'three';
import { FIT } from '../../src/world/kit.ts';
import { createWorld, terrainHeight } from '../../src/world/index.ts';
import { Vector3 } from 'three';

FIT.trace = true;
const world = await createWorld();
const all = process.argv.includes('--all');

interface Tri { mesh: string; a: number[]; b: number[]; c: number[]; n: number[]; d: number; color: number[]; where: string }
const tris: Tri[] = [];
const sub = (p: number[], q: number[]) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
const cross = (p: number[], q: number[]) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
const dot = (p: number[], q: number[]) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];

world.group.traverse(o => {
  const m = o as Mesh;
  if (!m.isMesh || !/^(Solid|Detail|Foliage):/.test(m.name)) return;
  const g = m.geometry as BufferGeometry;
  const pos = g.getAttribute('position'), col = g.getAttribute('color');
  const sources = (g.userData.sources ?? []) as [number, string][];
  let si = 0;
  for (let t = 0; t < pos.count / 3; t++) {
    while (si + 1 < sources.length && sources[si + 1][0] <= t) si++;
    const v = (k: number) => [pos.getX(t * 3 + k), pos.getY(t * 3 + k), pos.getZ(t * 3 + k)];
    const a = v(0), b = v(1), c = v(2);
    const n = cross(sub(b, a), sub(c, a));
    const area = Math.hypot(n[0], n[1], n[2]);
    if (area < 1e-6) continue;
    const nn = [n[0] / area, n[1] / area, n[2] / area];
    // faces looking down (box bottoms) or buried under the ground are never seen
    const centre = new Vector3((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3);
    const r = centre.length(), up = centre.clone().divideScalar(r);
    if (up.x * nn[0] + up.y * nn[1] + up.z * nn[2] < -0.9) continue;
    if (r < terrainHeight(up) - 0.01) continue;
    tris.push({ mesh: m.name, a, b, c, n: nn, d: dot(nn, a), color: [col.getX(t * 3), col.getY(t * 3), col.getZ(t * 3)], where: sources[si]?.[1] ?? '?' });
  }
});
console.log(`${tris.length} triangles`);

// bucket by quantised normal and plane offset; compare with the neighbouring offset bucket too
const NQ = 40, DQ = 0.008;
// farther apart than this the 24-bit depth buffer (near 0.1) keeps them apart at play distances
const GAP = 0.002;
const buckets = new Map<string, number[]>();
const key = (t: Tri, dd: number) => `${Math.round(t.n[0] * NQ)},${Math.round(t.n[1] * NQ)},${Math.round(t.n[2] * NQ)},${Math.round(t.d / DQ) + dd}`;
tris.forEach((t, i) => { const k = key(t, 0); (buckets.get(k) ?? buckets.set(k, []).get(k)!).push(i); });

/** Overlap depth of two coplanar triangles along the separating axes (negative: apart). */
function overlap(p: Tri, q: Tri): number {
  const u = Math.abs(p.n[0]) < 0.9 ? cross(p.n, [1, 0, 0]) : cross(p.n, [0, 1, 0]);
  const ul = Math.hypot(u[0], u[1], u[2]); const U = u.map(x => x / ul); const V = cross(p.n, U);
  const P = [p.a, p.b, p.c].map(x => [dot(x, U), dot(x, V)]), Q = [q.a, q.b, q.c].map(x => [dot(x, U), dot(x, V)]);
  let depth = Infinity;
  for (const T of [P, Q]) for (let i = 0; i < 3; i++) {
    const e = [T[(i + 1) % 3][0] - T[i][0], T[(i + 1) % 3][1] - T[i][1]];
    const ax = [-e[1], e[0]]; const l = Math.hypot(ax[0], ax[1]); if (l < 1e-9) continue;
    const pr = (S: number[][]) => S.map(s => (s[0] * ax[0] + s[1] * ax[1]) / l);
    const a = pr(P), b = pr(Q);
    depth = Math.min(depth, Math.min(Math.max(...a), Math.max(...b)) - Math.max(Math.min(...a), Math.min(...b)));
  }
  return depth;
}

const groups = new Map<string, { count: number; worst: number; at: number[]; gap: number; n: number[] }>();
for (const [k, list] of buckets) {
  const parts = k.split(','); const base = parts.slice(0, 3).join(',');
  const near = [...list, ...(buckets.get(`${base},${Number(parts[3]) + 1}`) ?? [])];
  if (near.length > 400) continue;
  for (let x = 0; x < list.length; x++) for (let y = x + 1; y < near.length; y++) {
    const p = tris[list[x]], q = tris[near[y]];
    if (p === q || dot(p.n, q.n) < 0.9995) continue;
    // real separation where they are (bent walls are planes through the planet centre, so the
    // plane offsets alone say nothing): each centroid's distance from the other's plane
    const cq = [(q.a[0] + q.b[0] + q.c[0]) / 3, (q.a[1] + q.b[1] + q.c[1]) / 3, (q.a[2] + q.b[2] + q.c[2]) / 3];
    const cp = [(p.a[0] + p.b[0] + p.c[0]) / 3, (p.a[1] + p.b[1] + p.c[1]) / 3, (p.a[2] + p.b[2] + p.c[2]) / 3];
    const sep = Math.max(Math.abs(dot(p.n, cq) - p.d), Math.abs(dot(q.n, cp) - q.d));
    if (sep > GAP) continue;
    const dc = Math.abs(p.color[0] - q.color[0]) + Math.abs(p.color[1] - q.color[1]) + Math.abs(p.color[2] - q.color[2]);
    if (!all && dc < 0.06) continue;
    const o = overlap(p, q);
    if (o < 0.02) continue;
    const g = [p.where, q.where].sort().join(' × ');
    const row = groups.get(g) ?? { count: 0, worst: 0, at: p.a, gap: 0, n: p.n };
    row.count++; if (o > row.worst) { row.worst = o; row.at = p.a; row.gap = sep; row.n = p.n; }
    groups.set(g, row);
  }
}
const latlon = (p: number[]) => { const r = Math.hypot(p[0], p[1], p[2]); return `${(Math.asin(p[1] / r) * 180 / Math.PI).toFixed(1)},${(Math.atan2(p[0], p[2]) * 180 / Math.PI).toFixed(1)}`; };
const rows = [...groups.entries()].sort((a, b) => b[1].count * b[1].worst - a[1].count * a[1].worst);
console.log(`${rows.length} source pairs with coplanar overlapping faces`);
for (const [g, r] of rows.slice(0, 40)) console.log(String(r.count).padStart(5), r.worst.toFixed(2).padStart(6), (r.gap * 1000).toFixed(1).padStart(5) + 'mm', 'up·n ' + (dot(r.n, r.at) / Math.hypot(...r.at)).toFixed(2).padStart(5), latlon(r.at).padStart(12), ' ', g);
process.exit(0);
