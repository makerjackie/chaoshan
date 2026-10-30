import type { ColorLike } from './kit';
import { mix, shade } from './kit';
import { Kit } from './context';
import { C, FLOWERS } from './palette';
import { ATLAS, type AtlasRect } from './atlas-rects';
import { CROSS, LEAF, crownCards } from './cards';

/** Trees, bushes, flowers, grass and rocks. Trunks and stones are rigid
 * (solid collector); leaves go to the sway collector with height-weighted
 * wind. Every function draws at the origin of the given kit. */

type Rand = () => number;
const range = (r: Rand, a: number, b: number) => a + (b - a) * r();

/** A crown of painted leaf cards (see cards.ts) around a dark core that fills the gaps: the
 * clumps read as leaves at the edges and as one mass from afar. `tint` multiplies the painting. */
export function cardCrown(k: Kit, r: Rand, x: number, y: number, z: number, rx: number, ry: number, rz: number,
  o: { tex: AtlasRect; count: number; size: number; core: ColorLike; tint?: ColorLike; sway: { sway: number; swayHeight: number } }): void {
  k.f.ball(1, x, y, z, o.core, { ...o.sway, detail: 1, scale: [rx * 0.8, ry * 0.78, rz * 0.8], rot: [0, r() * 3, 0] });
  k.f.shape(crownCards(r, o.count, rx, ry, rz, o.size), 1, 1, 1, x, y, z, o.tint ?? '#ffffff', { ...o.sway, tex: o.tex, jitter: 0.05 });
}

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
  cardCrown(k, r, lean * 0.6, cy + 0.05 * s, 0, 0.78 * s, 0.6 * s, 0.78 * s, { tex: ATLAS['leaf-clump'], count: 16, size: 0.62 * s, core: under, tint: mix('#ffffff', mix(leaf, top, 0.5), 0.55), sway });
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
  cardCrown(k, r, 0, cy, 0, 0.6 * s, 0.42 * s, 0.6 * s, { tex: ATLAS['leaf-clump'], count: 12, size: 0.5 * s, core: '#3f7a3e', tint: '#e2f0d0', sway });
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

/* ------------------------------------------------ the Chaoshan south: banyan, longan, kapok, bamboo, banana */

/** 榕树: the village banyan. A fat buttressed trunk that splits into heavy limbs, a wide
 * low umbrella of dark clumps, and aerial roots hanging in curtains (a few reach the
 * ground and thicken into props). `scale` 1 is a roadside banyan; 2 is a village tree. */
export function banyan(k: Kit, r: Rand, o: TreeOptions & { roots?: number } = {}): number {
  const s = (o.scale ?? 1) * range(r, 0.9, 1.08);
  const bark = o.trunk ?? '#7d6a58', barkDark = shade(bark, -0.12);
  const leaf = o.leaf ?? '#4f7a45', alt = o.leafAlt ?? '#678f52';
  const forkY = 0.75 * s;
  k.s.taper(0, -0.08, 0, 0, forkY, 0, 0.3 * s, 0.22 * s, bark, { seg: 8 });
  // buttress roots spreading over the ground
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2 + r() * 0.5;
    k.s.rod(0, 0.28 * s, 0, Math.cos(a) * 0.5 * s, -0.03, Math.sin(a) * 0.5 * s, 0.08 * s, barkDark, { seg: 4 });
  }
  // heavy limbs reaching out almost level
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2 + r() * 0.7;
    const reach = range(r, 0.9, 1.25) * s;
    k.s.taper(0, forkY - 0.05, 0, Math.cos(a) * reach, forkY + range(r, 0.45, 0.7) * s, Math.sin(a) * reach, 0.14 * s, 0.06 * s, bark, { seg: 5 });
  }
  const cy = forkY + 0.95 * s;
  const sway = { sway: 0.5, swayHeight: cy + 0.8 * s };
  // the wide low umbrella: one big crown of glossy leaf clumps, and two lobes that bulge out of it
  const tint = mix('#ffffff', mix(leaf, alt, 0.5), 0.35);
  cardCrown(k, r, 0, cy, 0, 1.45 * s, 0.62 * s, 1.45 * s, { tex: ATLAS['banyan-clump'], count: 30, size: 0.95 * s, core: shade(leaf, -0.25), tint, sway });
  for (let i = 0; i < 2; i++) {
    const a = r() * Math.PI * 2, d = 0.75 * s;
    k.f.shape(crownCards(r, 9, 0.62 * s, 0.4 * s, 0.62 * s, 0.7 * s), 1, 1, 1, Math.cos(a) * d, cy + 0.32 * s, Math.sin(a) * d, tint, { ...sway, tex: ATLAS['banyan-clump'], jitter: 0.05 });
  }
  // aerial roots: thin strands under the crown, a few grown into ground props
  const roots = o.roots ?? Math.round(14 * s);
  for (let i = 0; i < roots; i++) {
    const a = r() * Math.PI * 2, d = range(r, 0.45, 1.25) * s;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    const top = cy - 0.3 * s;
    const prop = i % 6 === 0 && d > 0.7 * s;
    const low = prop ? -0.05 : top - range(r, 0.4, 0.9) * s;
    k.s.rod(x, top, z, x + range(r, -0.04, 0.04), low, z, prop ? 0.04 * s : 0.012 * s, prop ? bark : '#8f7b62', { seg: 3, jitter: 0, noFooting: !prop });
  }
  if (o.collide !== false) k.c.cyl(0.32 * s, 1.4 * s, 0, 0, 0, undefined, { seg: 7 });
  return cy + 0.6 * s;
}

/** 龙眼: a dense rounded dark crown on a short trunk, little clusters of brown fruit. */
export function longan(k: Kit, r: Rand, scale = 1): number {
  const s = scale * range(r, 0.85, 1.1);
  const bark = '#6f5a48';
  k.s.taper(0, -0.05, 0, 0.04 * s, 0.55 * s, 0, 0.11 * s, 0.08 * s, bark, { seg: 5 });
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 + r();
    k.s.taper(0.04 * s, 0.5 * s, 0, Math.cos(a) * 0.38 * s, 0.95 * s, Math.sin(a) * 0.38 * s, 0.06 * s, 0.03 * s, bark, { seg: 4 });
  }
  const cy = 1.2 * s;
  const sway = { sway: 0.5, swayHeight: cy + 0.6 * s };
  // dense dark leaves with the brown fruit bunches painted in
  cardCrown(k, r, 0, cy + 0.05 * s, 0, 0.78 * s, 0.62 * s, 0.78 * s, { tex: ATLAS['leaf-clump'], count: 18, size: 0.62 * s, core: '#3f6b3e', tint: '#b9d0a4', sway });
  k.c.cyl(0.11 * s, 1.0 * s, 0, 0, 0, undefined, { seg: 5 });
  return cy + 0.55 * s;
}

/** 木棉 (kapok, the "hero tree"): a tall straight grey trunk with level tiers of branches,
 * thin new leaves, and fat red flowers. */
export function kapok(k: Kit, r: Rand, scale = 1): number {
  const s = scale * range(r, 0.9, 1.1);
  const bark = '#9c958a';
  const h = 2.9 * s;
  k.s.taper(0, -0.05, 0, 0, h, 0, 0.15 * s, 0.05 * s, bark, { seg: 6 });
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2 + 0.3;
    k.s.rod(0, 0.35 * s, 0, Math.cos(a) * 0.28 * s, -0.03, Math.sin(a) * 0.28 * s, 0.05 * s, shade(bark, -0.1), { seg: 3 });
  }
  const flowers = ['#d93a2b', '#e8552f', '#c42f26'];
  const sway = { sway: 0.4, swayHeight: h + 0.4 * s };
  for (let t = 0; t < 3; t++) {
    const y = (1.4 + t * 0.55) * s, len = (0.75 - t * 0.17) * s;
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * Math.PI * 2 + t * 0.7 + r() * 0.3;
      const ex = Math.cos(a) * len, ez = Math.sin(a) * len, ey = y + 0.12 * s;
      k.s.rod(0, y, 0, ex, ey, ez, 0.03 * s, bark, { seg: 3 });
      // a painted spray of fat red flowers along the branch end
      k.f.shape(CROSS(2), 0.62 * s, 0.5 * s, 0.62 * s, ex * 0.75, ey - 0.12 * s, ez * 0.75, '#ffffff', { ...sway, tex: ATLAS['kapok-branch'], rot: [0, a, 0], jitter: 0.05 });
    }
  }
  k.f.ball(0.13 * s, 0, h + 0.05, 0, '#93bf6a', { ...sway, detail: 0, scale: [1, 0.6, 1] });
  for (let j = 0; j < 4; j++) k.f.ball(0.045 * s, Math.cos(j * 1.6) * 0.15 * s, h + 0.12, Math.sin(j * 1.6) * 0.15 * s, flowers[j % 3], { ...sway, detail: 0 });
  // fallen flowers on the ground
  for (let i = 0; i < 7; i++) {
    const a = r() * Math.PI * 2, d = range(r, 0.3, 1.0) * s;
    k.g.ball(0.05, Math.cos(a) * d, 0.03, Math.sin(a) * d, flowers[i % 3], { detail: 0, scale: [1, 0.5, 1] });
  }
  k.c.cyl(0.15 * s, 1.4 * s, 0, 0, 0, undefined, { seg: 6 });
  return h + 0.3 * s;
}

/** A clump of bamboo: tall jointed culms bending outward with leaf sprays at the top. */
export function bambooClump(k: Kit, r: Rand, scale = 1, count = 7): number {
  const s = scale;
  let top = 0;
  for (let i = 0; i < count; i++) {
    const a = r() * Math.PI * 2, d = range(r, 0, 0.22) * s;
    const bx = Math.cos(a) * d, bz = Math.sin(a) * d;
    const h = range(r, 2.0, 2.9) * s;
    const lean = range(r, 0.15, 0.4) * s;
    const tx = bx + Math.cos(a) * lean, tz = bz + Math.sin(a) * lean;
    const green = i % 3 === 0 ? '#9cbf5a' : i % 3 === 1 ? '#7fae4f' : '#b2c96a';
    const bend = (t: number) => t * t;
    for (let j = 0; j < 3; j++) {
      const t0 = j / 3, t1 = (j + 1) / 3;
      k.f.rod(bx + (tx - bx) * bend(t0), h * t0, bz + (tz - bz) * bend(t0), bx + (tx - bx) * bend(t1), h * t1, bz + (tz - bz) * bend(t1), 0.025 * s, j % 2 ? shade(green, -0.08) : green, { seg: 3, sway: 0.6, swayHeight: h, jitter: 0 });
    }
    // drooping sprays of narrow leaves hung from the upper culm
    for (let j = 0; j < 2; j++) {
      const ly = h * (0.62 + j * 0.2);
      const t = ly / h;
      k.f.shape(CROSS(2), 0.75 * s, 0.7 * s, 0.75 * s, bx + (tx - bx) * t * t + Math.cos(a + j) * 0.1, ly - 0.42 * s, bz + (tz - bz) * t * t + Math.sin(a + j) * 0.1, j % 2 ? '#d8ecc0' : '#ffffff', { sway: 1.1, swayHeight: h, tex: ATLAS['bamboo-spray'], rot: [0, a + j * 0.8, 0], jitter: 0.05 });
    }
    top = Math.max(top, h);
  }
  k.c.cyl(0.25 * s, 1.2, 0, 0, 0, undefined, { seg: 6 });
  return top;
}

/** 芭蕉 / banana plant: a soft green pseudostem, big paddle leaves arching out, and
 * sometimes a hanging bunch with its purple bell. */
export function bananaPlant(k: Kit, r: Rand, scale = 1, fruit = r() > 0.6): number {
  const s = scale * range(r, 0.85, 1.15);
  const h = 1.35 * s;
  k.s.taper(0, -0.05, 0, 0, h, 0, 0.09 * s, 0.07 * s, '#8ea65a', { seg: 6 });
  k.s.cyl(0.095 * s, 0.4 * s, 0, -0.04, 0, '#7a7a4a', { seg: 6, rTop: 0.085 * s, jitter: 0.02 });
  const sway = { sway: 1.1, swayHeight: h + 0.8 * s };
  // big painted paddle leaves on curved strips: young ones stand up, old ones arch over and
  // droop, one or two hang dry and brown against the stem
  const leaves = 8;
  for (let i = 0; i < leaves; i++) {
    const a = i / leaves * Math.PI * 2 + r() * 0.5;
    const young = i % 4 === 0, dry = i === 5 && r() < 0.7;
    const rise = young ? range(r, 1.05, 1.3) : range(r, 0.5, 0.85);
    const tip = young ? rise - 0.35 : dry ? -1.3 : range(r, -0.9, -0.35);
    const len = (young ? 0.85 : range(r, 1.0, 1.3)) * s;
    const color = dry ? '#c9b07a' : young ? '#f2fbe0' : i % 2 ? '#e3efcf' : '#ffffff';
    k.f.shape(LEAF(Math.round(rise * 10) / 10, Math.round(tip * 10) / 10), 0.4 * s, len, len, 0, h - 0.06 - (dry ? 0.25 * s : 0), 0, color, { ...sway, tex: ATLAS['banana-leaf'], rot: [0, a, 0], jitter: 0.04 });
  }
  if (fruit) {
    const bx = 0.22 * s, by = h - 0.05;
    k.s.rod(0.05 * s, h, 0, bx, by - 0.3 * s, 0.05 * s, 0.015 * s, '#7a8a3a', { seg: 3, noFooting: true });
    for (let j = 0; j < 4; j++) for (let q = 0; q < 4; q++) {
      const qa = q / 4 * Math.PI * 2;
      k.s.box(0.035 * s, 0.13 * s, 0.035 * s, bx + Math.cos(qa) * 0.06 * s, by - 0.1 * s - j * 0.07 * s, 0.05 * s + Math.sin(qa) * 0.06 * s, j < 2 ? '#9cc24a' : '#c9cf55', { rot: [Math.sin(qa) * 0.5, 0, -Math.cos(qa) * 0.5], jitter: 0.03 });
    }
    k.s.cone(0.05 * s, 0.14 * s, bx, by - 0.5 * s, 0.05 * s, '#7a3e5a', { seg: 5, rot: [Math.PI, 0, 0] });
  }
  k.c.cyl(0.1 * s, 1.0 * s, 0, 0, 0, undefined, { seg: 5 });
  return h + 0.6 * s;
}

/** 三角梅 (bougainvillea) climbing a house corner: woody stems up the wall and a spill of
 * magenta bracts over the doorway, the colour of every Chaoshan lane in winter. Draw it on
 * a kit standing at the wall foot, the wall behind (−Z). */
export function bougainvillea(k: Kit, r: Rand, scale = 1): void {
  const s = scale * range(r, 0.85, 1.1);
  for (let i = 0; i < 3; i++) k.s.rod(0, -0.02, 0, (i - 1) * 0.12 * s, range(r, 0.9, 1.3) * s, -0.06, 0.018, '#6a5040', { seg: 3, jitter: 0.05 });
  const sway = { sway: 0.5, swayHeight: 1.8 * s };
  k.f.shape(crownCards(r, 9, 0.5 * s, 0.45 * s, 0.28 * s, 0.5 * s, { below: -0.8 }), 1, 1, 1, 0, 1.25 * s, 0.08, '#ffffff', { ...sway, tex: ATLAS.sanjiaomei, jitter: 0.06 });
  k.f.shape(crownCards(r, 5, 0.3 * s, 0.3 * s, 0.2 * s, 0.4 * s), 1, 1, 1, 0.35 * s, 0.75 * s, 0.1, '#ffffff', { ...sway, tex: ATLAS.sanjiaomei, jitter: 0.06 });
}

/** A roadside earth-god shrine (土地伯公): a little granite box with a red-tiled roof, a red
 * cloth, an incense pot and two tiny candles. */
export function tudiShrine(k: Kit): void {
  k.s.box(0.62, 0.12, 0.5, 0, 0.06, 0, '#b9b4a6', { jitter: 0.01 });
  k.s.box(0.5, 0.5, 0.38, 0, 0.37, -0.03, '#c9c3b5', { jitter: 0.01 });
  k.s.box(0.3, 0.32, 0.02, 0, 0.36, 0.165, '#3a2a22', { jitter: 0 });
  k.s.box(0.32, 0.08, 0.02, 0, 0.56, 0.17, '#c8402f', { jitter: 0 });
  k.s.gable(0.68, 0.2, 0.52, 0, 0.62, -0.03, '#a9553f', { rot: [0, Math.PI / 2, 0] });
  k.s.box(0.72, 0.04, 0.06, 0, 0.83, -0.03, '#565b59', { jitter: 0 });
  for (const sx of [-1, 1]) k.s.box(0.08, 0.05, 0.08, sx * 0.36, 0.86, -0.03, '#565b59', { rot: [0, 0, sx * 0.5], jitter: 0 });
  k.s.cyl(0.07, 0.07, 0, 0.12, 0.2, '#8f3b2a', { seg: 8 });
  for (const x of [-0.03, 0, 0.03]) k.s.rod(x, 0.18, 0.2, x, 0.32, 0.2, 0.005, '#c9433a', { seg: 3, jitter: 0, noFooting: true });
  for (const sx of [-0.17, 0.17]) k.s.cyl(0.018, 0.08, sx, 0.12, 0.18, '#d6382e', { seg: 5 });
  k.c.box(0.62, 0.9, 0.5, 0, 0.45, 0);
}
