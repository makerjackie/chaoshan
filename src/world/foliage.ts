import type { ColorLike } from './kit';
import { mix, shade } from './kit';
import { Kit } from './context';
import { C, FLOWERS } from './palette';

/** Trees, bushes, flowers, grass and rocks. Trunks and stones are rigid
 * (solid collector); leaves go to the sway collector with height-weighted
 * wind. Every function draws at the origin of the given kit. */

type Rand = () => number;
const range = (r: Rand, a: number, b: number) => a + (b - a) * r();

export interface TreeOptions {
  scale?: number;
  leaf?: ColorLike;
  leafAlt?: ColorLike;
  trunk?: ColorLike;
  lean?: number;
  collide?: boolean;
}

/** A broadleaf yard tree (槐 / 榆): a short trunk that forks into two or three
 * limbs you can see under the crown, and a crown built from several clumps (dark
 * underneath, sunlit on top) so it reads as a tree rather than a ball. */
export function roundTree(k: Kit, r: Rand, o: TreeOptions = {}): number {
  const s = (o.scale ?? 1) * range(r, 0.8, 1.05);
  const leaf = o.leaf ?? C.leafMid, alt = o.leafAlt ?? C.leafLight;
  const under = shade(leaf, -0.14), top = mix(alt, '#e8f0a0', 0.12);
  const bark = o.trunk ?? C.trunk;
  const lean = o.lean ?? range(r, -0.08, 0.08);
  const forkY = 0.85 * s;
  k.s.taper(0, -0.05, 0, lean * 0.6, forkY, 0, 0.14 * s, 0.11 * s, bark, { seg: 6 });
  // root flare
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 + r();
    k.s.rod(0, 0.12 * s, 0, Math.cos(a) * 0.2 * s, -0.02, Math.sin(a) * 0.2 * s, 0.05 * s, shade(bark, -0.08), { seg: 4 });
  }
  const limbs = 2 + Math.floor(r() * 2);
  const ends: [number, number, number][] = [];
  for (let i = 0; i < limbs; i++) {
    const a = i / limbs * Math.PI * 2 + r() * 1.2;
    const end: [number, number, number] = [lean * 0.6 + Math.cos(a) * 0.42 * s, forkY + range(r, 0.55, 0.8) * s, Math.sin(a) * 0.42 * s];
    k.s.taper(lean * 0.6, forkY - 0.05, 0, end[0], end[1], end[2], 0.085 * s, 0.045 * s, bark, { seg: 5 });
    ends.push(end);
  }
  const cy = forkY + 0.95 * s;
  const sway = { sway: 0.8, swayHeight: cy + 0.8 * s };
  // core mass, then clumps around and above it
  k.f.ball(0.62 * s, lean * 0.6, cy - 0.05 * s, 0, under, { ...sway, detail: 1, scale: [1.15, 0.72, 1.15], rot: [0, r() * 3, 0] });
  const n = 6;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + r() * 0.6;
    const d = range(r, 0.45, 0.62) * s;
    const y = cy + range(r, -0.12, 0.22) * s;
    k.f.ball(range(r, 0.3, 0.4) * s, lean * 0.6 + Math.cos(a) * d, y, Math.sin(a) * d, i % 2 ? leaf : mix(leaf, alt, 0.5), { ...sway, detail: 0, scale: [1.1, 0.8, 1.1], rot: [r(), r() * 3, 0] });
  }
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 + r();
    k.f.ball(range(r, 0.3, 0.38) * s, lean * 0.6 + Math.cos(a) * 0.25 * s, cy + range(r, 0.32, 0.45) * s, Math.sin(a) * 0.25 * s, i ? alt : top, { ...sway, detail: 0, scale: [1.1, 0.78, 1.1], rot: [r(), r() * 3, 0] });
  }
  void ends;
  if (o.collide !== false) k.c.cyl(0.16 * s, 1.3 * s, 0, 0, 0, undefined, { seg: 6 });
  return cy + 0.75 * s;
}

/** 法桐: the plane trees of every 1990s street, with mottled grey-green bark and a
 * wide, high crown. */
export function planeTree(k: Kit, r: Rand, o: TreeOptions = {}): number {
  const s = (o.scale ?? 1) * range(r, 0.9, 1.1);
  const bark = '#a9a68e', patch = ['#d8d3b8', '#8f9a7a', '#c4bfa0'];
  const h = 1.35 * s;
  k.s.taper(0, -0.05, 0, 0, h, 0, 0.15 * s, 0.11 * s, bark, { seg: 7 });
  for (let i = 0; i < 9; i++) {
    const a = r() * Math.PI * 2, y = range(r, 0.15, h - 0.1);
    const rr = 0.15 * s - 0.04 * s * (y / h) + 0.004;
    k.s.box(range(r, 0.06, 0.11) * s, range(r, 0.07, 0.14) * s, 0.012, Math.sin(a) * rr, y, Math.cos(a) * rr, patch[i % 3], { rot: [0, a, 0], jitter: 0.03 });
  }
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 + r();
    k.s.taper(0, h - 0.1, 0, Math.cos(a) * 0.55 * s, h + 0.6 * s, Math.sin(a) * 0.55 * s, 0.08 * s, 0.04 * s, bark, { seg: 5 });
  }
  const cy = h + 0.85 * s;
  const leaf = o.leaf ?? '#6aa85a', alt = o.leafAlt ?? '#86bf68';
  const sway = { sway: 0.7, swayHeight: cy + 0.8 * s };
  k.f.ball(0.8 * s, 0, cy - 0.1 * s, 0, shade(leaf, -0.12), { ...sway, detail: 1, scale: [1.2, 0.6, 1.2], rot: [0, r() * 3, 0] });
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2 + r() * 0.5, d = range(r, 0.55, 0.78) * s;
    k.f.ball(range(r, 0.32, 0.42) * s, Math.cos(a) * d, cy + range(r, -0.05, 0.25) * s, Math.sin(a) * d, i % 2 ? leaf : alt, { ...sway, detail: 0, scale: [1.15, 0.72, 1.15], rot: [r(), r() * 3, 0] });
  }
  k.f.ball(0.42 * s, 0, cy + 0.38 * s, 0, alt, { ...sway, detail: 0, scale: [1.2, 0.7, 1.2] });
  if (o.collide !== false) k.c.cyl(0.16 * s, 1.5 * s, 0, 0, 0, undefined, { seg: 6 });
  return cy + 0.7 * s;
}

export function pineTree(k: Kit, r: Rand, o: TreeOptions = {}): number {
  const s = (o.scale ?? 1) * range(r, 0.85, 1.25);
  k.s.cyl(0.16 * s, 0.55 * s, 0, -0.05, 0, o.trunk ?? C.woodDark, { seg: 5, rTop: 0.1 * s, jitter: 0.03 });
  const leaf = o.leaf ?? C.pine, alt = o.leafAlt ?? C.pineLight;
  const tiers = 3;
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    const rad = (0.78 - t * 0.38) * s, h = (0.9 - t * 0.14) * s;
    k.f.cone(rad, h, 0, (0.45 + t * 0.78) * s, 0, i % 2 ? alt : leaf, { seg: 7, sway: 1, swayHeight: 3 * s });
  }
  k.f.cone(0.2 * s, 0.4 * s, 0, 2.55 * s, 0, alt, { seg: 5, sway: 1, swayHeight: 3 * s });
  if (o.collide !== false) k.c.cyl(0.16 * s, 1.2 * s, 0, 0, 0, undefined, { seg: 5 });
  return 2.9 * s;
}

/** 白杨: straight pale trunk with dark "eyes" where branches fell, and a tall,
 * narrow crown of stacked clumps. Lines every road out of the compound. */
export function poplar(k: Kit, r: Rand, o: TreeOptions = {}): number {
  const s = (o.scale ?? 1) * range(r, 0.9, 1.15);
  const h = 2.5 * s;
  const lean = range(r, -0.03, 0.03);
  k.s.taper(0, -0.05, 0, lean * h, h, 0, 0.085 * s, 0.03 * s, '#cdc9b4', { seg: 6 });
  k.s.cyl(0.085 * s + 0.004, 0.2, 0, -0.04, 0, '#8f8a78', { seg: 6, rTop: 0.08 * s, jitter: 0 });
  // the eye-shaped scars on the bark
  for (let i = 0; i < 2; i++) {
    const y = range(r, 0.35, 1.2) * s, a = r() * Math.PI * 2;
    const rr = (0.085 - 0.055 * (y / h)) * s + 0.003;
    k.s.box(0.05 * s, 0.026 * s, 0.01, Math.sin(a) * rr + lean * y, y, Math.cos(a) * rr, '#4a4640', { rot: [0, a, 0], jitter: 0 });
  }
  // a few upswept branches visible below the crown
  for (let i = 0; i < 3; i++) {
    const y = range(r, 0.75, 1.05) * s, a = r() * Math.PI * 2;
    k.s.rod(lean * y, y, 0, lean * y + Math.cos(a) * 0.22 * s, y + 0.4 * s, Math.sin(a) * 0.22 * s, 0.016 * s, '#c9c3b0', { seg: 3 });
  }
  const leaf = o.leaf ?? C.leafDark, alt = o.leafAlt ?? C.leafMid;
  const sway = { sway: 1, swayHeight: 3.3 * s };
  const clumps: [number, number, number][] = [[1.2, 0.36, 0], [1.6, 0.4, 1], [2.0, 0.36, 2], [2.4, 0.29, 3], [2.75, 0.19, 4]];
  for (const [y, rr, i] of clumps) {
    const a = r() * Math.PI * 2, off = (i % 2 ? 0.08 : -0.06) * s;
    const color = i === 0 ? shade(leaf, -0.1) : i % 2 ? alt : leaf;
    k.f.ball(rr * s, lean * y * s + Math.cos(a) * off, y * s, Math.sin(a) * off, color, { ...sway, detail: i === 1 ? 1 : 0, scale: [1, 1.35, 1], rot: [r(), r() * 3, 0] });
  }
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 + r(), y = range(r, 1.25, 2.3) * s;
    k.f.ball(range(r, 0.15, 0.2) * s, lean * y + Math.cos(a) * 0.32 * s, y, Math.sin(a) * 0.3 * s, mix(leaf, alt, 0.5), { ...sway, detail: 0, scale: [1, 1.3, 1] });
  }
  if (o.collide !== false) k.c.cyl(0.11 * s, 1.0 * s, 0, 0, 0, undefined, { seg: 6 });
  return 2.95 * s;
}

/** A small fruit tree (枣树 / 苹果) with fruit dots on the crown, for orchards and yards. */
export function fruitTree(k: Kit, r: Rand, fruit: ColorLike = '#c9433a', scale = 1): number {
  const s = scale * range(r, 0.85, 1.05);
  const bark = '#6e5040';
  k.s.taper(0, -0.05, 0, 0.05 * s, 0.6 * s, 0, 0.09 * s, 0.07 * s, bark, { seg: 5 });
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 + r();
    k.s.taper(0.05 * s, 0.55 * s, 0, Math.cos(a) * 0.35 * s, 1.0 * s, Math.sin(a) * 0.35 * s, 0.05 * s, 0.025 * s, bark, { seg: 4 });
  }
  const cy = 1.15 * s;
  const sway = { sway: 0.6, swayHeight: cy + 0.5 * s };
  k.f.ball(0.48 * s, 0, cy, 0, '#4f8f4a', { ...sway, detail: 1, scale: [1.2, 0.75, 1.2], rot: [0, r() * 3, 0] });
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2 + r();
    k.f.ball(0.26 * s, Math.cos(a) * 0.38 * s, cy + range(r, -0.05, 0.15) * s, Math.sin(a) * 0.38 * s, i % 2 ? '#5f9f52' : '#6fae5c', { ...sway, detail: 0, scale: [1.1, 0.8, 1.1] });
  }
  for (let i = 0; i < 12; i++) {
    const a = r() * Math.PI * 2, e = range(r, -0.5, 0.9);
    const x = Math.cos(a) * Math.cos(e) * 0.56 * s, y = cy + Math.sin(e) * 0.38 * s, z = Math.sin(a) * Math.cos(e) * 0.56 * s;
    k.f.ball(0.045 * s, x, y, z, fruit, { ...sway, detail: 0 });
  }
  k.c.cyl(0.1 * s, 1.0 * s, 0, 0, 0, undefined, { seg: 5 });
  return cy + 0.45 * s;
}

/** The big pink blossom tree of the old street. */
export function blossomTree(k: Kit, r: Rand, scale = 1.4): void {
  const s = scale;
  k.s.cyl(0.3 * s, 0.35 * s, 0, -0.1, 0, C.trunk, { seg: 7, rTop: 0.2 * s, jitter: 0.03 });
  k.s.cyl(0.19 * s, 1.1 * s, 0, 0.2 * s, 0, C.trunk, { seg: 7, rTop: 0.11 * s, rot: [0.1, 0, -0.18], jitter: 0.03 });
  k.s.rod(0.05, 1.0 * s, 0, 0.7 * s, 1.55 * s, 0.1 * s, 0.07 * s, C.trunk, { seg: 5 });
  k.s.rod(-0.02, 1.1 * s, 0, -0.62 * s, 1.6 * s, -0.2 * s, 0.06 * s, C.trunk, { seg: 5 });
  const cy = 1.75 * s;
  const sway = { sway: 1, swayHeight: cy + 1.1 * s };
  const pinks = [C.blossom, shade(C.blossom, 0.12), mix(C.blossom, C.wallPink, 0.5), shade(C.blossom, -0.08)];
  k.f.ball(0.95 * s, 0, cy, 0, pinks[0], { ...sway, detail: 1, scale: [1.1, 0.9, 1.1] });
  const n = 6;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + 0.4;
    k.f.ball(range(r, 0.42, 0.55) * s, Math.cos(a) * 0.82 * s, cy + range(r, -0.2, 0.35) * s, Math.sin(a) * 0.82 * s, pinks[i % pinks.length], { ...sway, detail: 1 });
  }
  k.f.ball(0.52 * s, 0.1 * s, cy + 0.85 * s, 0, pinks[1], { ...sway, detail: 1 });
  // petals on the ground
  for (let i = 0; i < 26; i++) {
    const a = r() * Math.PI * 2, d = range(r, 0.3, 1.9) * s;
    k.s.box(0.07, 0.012, 0.05, Math.cos(a) * d, 0.02, Math.sin(a) * d, pinks[i % 3], { rot: [0, r() * 3, 0], jitter: 0.03 });
  }
  k.c.cyl(0.26 * s, 1.5, 0, 0, 0, undefined, { seg: 7 });
}

export function palm(k: Kit, r: Rand, scale = 1): void {
  const s = scale * range(r, 0.9, 1.15);
  const dirA = r() * Math.PI * 2;
  const bend = 0.09;
  let x = 0, y = 0, z = 0;
  const segs = 5;
  for (let i = 0; i < segs; i++) {
    const nx = x + Math.cos(dirA) * bend * s, nz = z + Math.sin(dirA) * bend * s, ny = y + 0.36 * s;
    k.s.rod(x, y, z, nx, ny, nz, (0.085 - i * 0.008) * s, i % 2 ? C.trunkLight : C.trunk, { seg: 6 });
    x = nx; y = ny; z = nz;
  }
  const kk = k.at(x, y, z);
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2 + r() * 0.3;
    const dx = Math.sin(a), dz = Math.cos(a);
    const f = range(r, 0.85, 1.1) * s;
    const mid = [dx * 0.45 * f, 0.18 * f, dz * 0.45 * f], end = [dx * 0.95 * f, -0.12 * f, dz * 0.95 * f];
    kk.f.rod(0, 0.02, 0, mid[0], mid[1], mid[2], 0.025 * s, C.leafDark, { seg: 3, sway: 1, swayHeight: 1 });
    kk.f.rod(mid[0], mid[1], mid[2], end[0], end[1], end[2], 0.02 * s, C.leafDark, { seg: 3, sway: 1, swayHeight: 1 });
    kk.f.box(0.2 * s, 0.015, 0.52 * f, mid[0] * 1.05, mid[1] - 0.02, mid[2] * 1.05, C.leafMid, { rot: [0.15, a, 0], sway: 1, swayHeight: 1 });
    kk.f.box(0.18 * s, 0.015, 0.5 * f, (mid[0] + end[0]) * 0.52, (mid[1] + end[1]) * 0.5 - 0.02, (mid[2] + end[2]) * 0.52, C.leafLight, { rot: [0.55, a, 0], sway: 1, swayHeight: 1 });
  }
  kk.s.ball(0.08 * s, 0.02, 0, 0.02, C.woodDark, { detail: 0 });
  kk.s.ball(0.06 * s, 0.08, -0.06, 0.0, C.woodDark, { detail: 0 });
  k.c.cyl(0.1 * s, 1.5 * s, 0, 0, 0, undefined, { seg: 6 });
}

export function bush(k: Kit, r: Rand, o: { scale?: number; color?: ColorLike; berries?: ColorLike | null } = {}): void {
  const s = (o.scale ?? 1) * range(r, 0.8, 1.2);
  const base = o.color ?? C.leafMid;
  k.f.ball(0.3 * s, 0, 0.2 * s, 0, base, { sway: 1, swayHeight: 0.6 * s, detail: 1, scale: [1.2, 0.85, 1.1] });
  k.f.ball(0.22 * s, 0.26 * s, 0.14 * s, 0.08 * s, mix(base, C.leafLight, 0.5), { sway: 1, swayHeight: 0.6 * s, detail: 0 });
  if (o.berries) {
    for (let i = 0; i < 3; i++) {
      const a = r() * Math.PI * 2;
      k.f.octa(0.035, Math.cos(a) * 0.3 * s, 0.22 * s + r() * 0.2 * s, Math.sin(a) * 0.3 * s, o.berries, { sway: 1, swayHeight: 0.6 * s });
    }
  }
}

export function grassTuft(k: Kit, r: Rand, color: ColorLike = C.leafLight): void {
  const n = 3;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI + r() * 0.5;
    const h = range(r, 0.14, 0.26);
    k.g.blade(range(r, 0.05, 0.08), h, Math.cos(a) * 0.03, 0, Math.sin(a) * 0.03, i % 2 ? color : mix(color, C.leafDark, 0.3),
      { rot: [(r() - 0.5) * 0.3, a, (r() - 0.5) * 0.3], sway: 1, swayHeight: h, jitter: 0.06 });
  }
}

export function flowerPatch(k: Kit, r: Rand, count: number, spread: number, colors: ColorLike[] = FLOWERS): void {
  for (let i = 0; i < count; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * spread;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    const h = range(r, 0.13, 0.22);
    k.g.blade(0.035, h, x, 0, z, C.leafMid, { rot: [0, r() * 6, 0], sway: 1, swayHeight: h + 0.05, jitter: 0.05 });
    k.g.blade(0.07, 0.07, x, 0.02, z, C.leafLight, { rot: [0, r() * 6, 0.6], sway: 1, swayHeight: h, jitter: 0.04 });
    k.g.octa(range(r, 0.035, 0.05), x, h + 0.02, z, colors[Math.floor(r() * colors.length) % colors.length], { sway: 1, swayHeight: h + 0.05, jitter: 0.04 });
  }
}

export function reeds(k: Kit, r: Rand, count = 6): void {
  for (let i = 0; i < count; i++) {
    const a = r() * Math.PI * 2, d = r() * 0.25;
    const h = range(r, 0.45, 0.8);
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    k.g.blade(0.05, h, x, 0, z, C.moss, { rot: [(r() - 0.5) * 0.3, r() * 3, (r() - 0.5) * 0.3], sway: 1, swayHeight: h, jitter: 0.05 });
    if (i % 3 === 0) k.g.cyl(0.022, 0.13, x, h - 0.02, z, C.woodDark, { seg: 4, sway: 1, swayHeight: h + 0.1 });
  }
}

export function rock(k: Kit, r: Rand, size = 0.4, color: ColorLike = C.rock, collide = size > 0.38): void {
  const c = mix(color, shade(color, -0.12), r());
  k.s.ball(size, 0, size * 0.55, 0, c, { detail: 0, scale: [range(r, 0.9, 1.3), range(r, 0.6, 0.85), range(r, 0.9, 1.25)], rot: [r() * 3, r() * 6, r() * 3] });
  if (size > 0.3) k.s.ball(size * 0.55, size * 0.7, size * 0.3, size * 0.4, shade(c, 0.06), { detail: 0, scale: [1, 0.8, 1], rot: [r() * 3, r() * 6, 0] });
  if (size > 0.45) k.s.ball(size * 0.7, 0, size * 0.78, 0, mix(c, C.moss, 0.35), { detail: 0, scale: [0.8, 0.35, 0.8] });
  if (collide) k.c.cyl(size * 0.9, size * 1.0, 0, -0.05, 0, undefined, { seg: 7 });
}

export function rockCluster(k: Kit, r: Rand, count: number, spread: number, size = 0.35, color: ColorLike = C.rock): void {
  for (let i = 0; i < count; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * spread;
    const kk = k.down(Math.cos(a) * d, Math.sin(a) * d);
    rock(kk, r, size * range(r, 0.55, 1.1), color, false);
  }
}

export function stump(k: Kit, r: Rand): void {
  k.s.cyl(0.17, 0.22, 0, 0, 0, C.trunk, { seg: 7, rTop: 0.15, jitter: 0.03 });
  k.s.cyl(0.14, 0.02, 0, 0.21, 0, C.woodLight, { seg: 7, jitter: 0 });
  if (r() > 0.4) k.s.ball(0.06, 0.12, 0.23, 0.04, C.tulip, { detail: 0 });
}

export function mushroom(k: Kit, r: Rand, color: ColorLike = C.tulip): void {
  const h = range(r, 0.06, 0.1);
  k.s.cyl(0.015, h, 0, 0, 0, C.white, { seg: 4, jitter: 0, caps: 'none' });
  k.s.cone(0.05, 0.05, 0, h, 0, color, { seg: 5, jitter: 0.03 });
}

/** Decorative wild-flower meadow patch for the south: several colors mixed. */
export function meadowPatch(k: Kit, r: Rand, spread = 0.7): void {
  flowerPatch(k, r, 6, spread, [C.white, C.yellow, C.tulip, C.violet]);
  for (let i = 0; i < 3; i++) {
    const a = r() * Math.PI * 2, d = r() * spread;
    grassTuft(k.down(Math.cos(a) * d, Math.sin(a) * d), r);
  }
}
