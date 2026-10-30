import { ATLAS } from './atlas-rects';
import { CARD, CROSS } from './cards';
import { Vector3 } from 'three';
import { dir, SEA_RADIUS } from '../chapter/data';
import type { Ctx, Kit } from './context';
import { shade } from './kit';
import { GLOW } from './materials';
import { bananaPlant, longan, roundTree } from './foliage';
import { subDir, walk } from './layout';
import { northAt } from './frame';
import { terrainHeight } from './terrain';
import { placeModel } from './models';
import { CS } from './cskit';

/** 田洋, the farmland of the south: flooded rice paddies with their earth bunds, rows of
 * sugarcane, an olive grove, a field hut, and the banana grove by the river mouth where
 * Ahai's runaway lion-head goose "Big Head" is hiding. */

type Rand = () => number;

/** Procedural lion-head goose at full size (0.55 tall): feet at y = 0, beak toward +Z. */
export function lionGoose(k: Kit): void {
  const brown = '#8d7a68', white = '#efe9dc', black = '#2b2724', orange = '#e8892c';
  k.s.ball(0.2, 0, 0.24, -0.02, brown, { detail: 1, scale: [0.85, 0.75, 1.25] });
  k.s.ball(0.15, 0, 0.21, 0.08, white, { detail: 1, scale: [0.95, 0.85, 1.0] });
  // folded wings with darker feather tips
  for (const sx of [-1, 1]) k.s.ball(0.12, sx * 0.13, 0.27, -0.06, shade(brown, -0.12), { detail: 0, scale: [0.4, 0.7, 1.4] });
  k.s.cone(0.07, 0.12, 0, 0.3, -0.25, shade(brown, -0.15), { seg: 5, rot: [-1.9, 0, 0] });
  // neck and head
  k.s.taper(0, 0.3, 0.14, 0, 0.47, 0.2, 0.07, 0.05, white, { seg: 6 });
  k.s.ball(0.065, 0, 0.5, 0.21, brown, { detail: 1 });
  // the lion's knob on the head and the black jowls
  k.s.ball(0.05, 0, 0.56, 0.24, black, { detail: 0, scale: [1, 0.9, 1.1] });
  for (const sx of [-1, 1]) k.s.ball(0.04, sx * 0.05, 0.47, 0.24, black, { detail: 0 });
  k.s.cone(0.03, 0.09, 0, 0.5, 0.3, orange, { seg: 5, rot: [Math.PI / 2, 0, 0] });
  for (const sx of [-1, 1]) k.s.ball(0.012, sx * 0.05, 0.52, 0.25, '#111', { detail: 0 });
  // legs and webbed feet
  for (const sx of [-1, 1]) {
    k.s.rod(sx * 0.06, 0.12, 0.0, sx * 0.07, 0.0, 0.03, 0.018, orange, { seg: 3, noFooting: true });
    k.s.box(0.08, 0.012, 0.09, sx * 0.07, 0.006, 0.07, orange, { jitter: 0, noFooting: true });
  }
}

/** A flooded rice paddy plot: earth bunds around, water-green paint inside, rows of seedlings. */
function paddyPlot(ctx: Ctx, center: Vector3, heading: number, w: number, d: number, r: Rand): void {
  const { b, ground } = ctx;
  const frame = b.placeAt(center, heading);
  const k = b.kit(frame);
  ground.paved(frame, -w / 2, w / 2, -d / 2, d / 2, ['#8db59a', '#86ad95', '#93b9a0'], { cell: 0.7, lift: 0.012, joints: false });
  const bund = '#9c7d55';
  for (const sz of [-1, 1]) for (let i = 0; i < 3; i++) {
    const x = -w / 2 + (i + 0.5) * w / 3;
    k.s.box(w / 3 + 0.02, 0.08, 0.12, x, k.groundY(x, sz * d / 2) + 0.02, sz * d / 2, i % 2 ? bund : shade(bund, -0.05), { jitter: 0.02 });
  }
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) {
    const z = -d / 2 + (i + 0.5) * d / 3;
    k.s.box(0.12, 0.08, d / 3 + 0.02, sx * w / 2, k.groundY(sx * w / 2, z) + 0.02, z, i % 2 ? bund : shade(bund, -0.05), { jitter: 0.02 });
  }
  const rows = Math.floor(w / 0.2);
  for (let i = 0; i < rows; i++) for (let j = 0; j < Math.floor(d / 0.22); j++) {
    const x = -w / 2 + 0.14 + i * 0.2, z = -d / 2 + 0.14 + j * 0.22;
    if (r() < 0.12) continue;
    const g = k.groundY(x, z);
    for (let t = 0; t < 2; t++) k.g.blade(0.035, 0.15 + r() * 0.05, x + (t - 0.5) * 0.03, g, z, t ? '#6faa4a' : '#86bd56', { rot: [(r() - 0.5) * 0.3, t * 1.4 + r(), 0], sway: 1, swayHeight: 0.3, jitter: 0.04 });
  }
  ground.clear(center, Math.max(w, d) / 2 + 0.1);
}

/** A field of paddies laid out as a grid, skipping plots that would fall in water or on roads. */
function paddies(ctx: Ctx, lat: number, lon: number, cols: number, rowsN: number, heading: number): void {
  const r = ctx.b.random;
  const c = dir(lat, lon);
  const north = northAt(c).applyAxisAngle(c, heading);
  const east = new Vector3().crossVectors(north, c).normalize();
  const w = 1.25, d = 1.0;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rowsN; j++) {
    const n = walk(walk(c, east, (i - (cols - 1) / 2) * (w + 0.18)), north, (j - (rowsN - 1) / 2) * (d + 0.18));
    if (terrainHeight(n) < SEA_RADIUS + 0.3 || !ctx.ground.isClear(n, 0.7)) continue;
    paddyPlot(ctx, n, heading, w, d, r);
  }
}

/** Rows of sugarcane: tall jointed purple-green canes with leaf blades at the top. */
function sugarcane(ctx: Ctx, lat: number, lon: number, rows: number, len: number, heading: number): void {
  const { b, ground } = ctx;
  const r = b.random;
  const frame = b.placeAt(dir(lat, lon), heading);
  const k = b.kit(frame);
  for (let i = 0; i < rows; i++) {
    const x = (i - (rows - 1) / 2) * 0.5;
    for (let j = 0; j < Math.floor(len / 0.32); j++) {
      const z = -len / 2 + j * 0.32 + (r() - 0.5) * 0.08;
      const g = k.groundY(x, z);
      const h = 0.95 + r() * 0.35, lean = (r() - 0.5) * 0.12;
      const cane = r() < 0.5 ? '#7a4a5a' : '#6a7a3a';
      k.s.rod(x, g - 0.02, z, x + lean, g + h, z, 0.03, cane, { seg: 4 });
      // the fountain of long leaves at the top (a painted card), and dry leaves lower down
      k.f.shape(CROSS(2), 0.85, 0.8, 0.85, x + lean, g + h - 0.38, z, r() < 0.5 ? '#ffffff' : '#e6f0d2', { rot: [0, r() * Math.PI, 0], sway: 1, swayHeight: h + 0.4, tex: ATLAS['cane-top'], jitter: 0.05 });
      if (r() < 0.45) k.f.shape(CARD(), 0.6, 0.5, 1, x + lean * 0.5, g + h * 0.35, z, '#d9c68e', { rot: [0.5, r() * Math.PI * 2, 0], sway: 0.4, swayHeight: h + 0.4, tex: ATLAS['cane-top'], jitter: 0.06 });
    }
  }
  k.c.box(rows * 0.5, 1.4, len, 0, 0.7, 0);
  ground.clear(dir(lat, lon), Math.max(rows * 0.25, len / 2) + 0.3);
}

/** 橄榄树: grey-green narrow leaves in clumps over a twisted trunk, green olives hanging. */
function oliveTree(k: Kit, r: Rand, scale = 1): void {
  const s = scale * (0.9 + r() * 0.25);
  roundTree(k, r, { scale: s, leaf: '#6e8c5e', leafAlt: '#88a474', trunk: '#7a6a58' });
  for (let i = 0; i < 12; i++) {
    const a = r() * Math.PI * 2, e = r() * 0.8 - 0.3;
    k.f.ball(0.04 * s, Math.cos(a) * Math.cos(e) * 0.7 * s, 1.75 * s + Math.sin(e) * 0.35 * s, Math.sin(a) * Math.cos(e) * 0.7 * s, i % 4 ? '#a9c25a' : '#5a4a6a', { sway: 0.6, swayHeight: 2.4 * s, detail: 0, scale: [0.8, 1.15, 0.8] });
  }
}

/** 田寮: a field hut on a raised earth floor, thatched roof, bench, hoe and bamboo hat. */
export function fieldHut(k: Kit): void {
  k.s.box(1.4, 0.18, 1.1, 0, 0.09, 0, '#a08060', { jitter: 0.02 });
  for (const x of [-0.6, 0.6]) for (const z of [-0.45, 0.45]) k.s.rod(x, 0.15, z, x, 1.2, z, 0.04, '#8a6a42', { seg: 4 });
  // a low woven back screen only, so the hut stays open to the fields
  k.s.box(1.2, 0.45, 0.04, 0, 0.42, -0.45, '#c9b07a', { jitter: 0.02 });
  for (let i = 0; i < 8; i++) k.s.box(0.02, 0.45, 0.05, -0.55 + i * 0.157, 0.42, -0.44, '#a8905a', { jitter: 0 });
  k.s.gable(1.7, 0.55, 1.45, 0, 1.18, 0, '#c9a65a', { rot: [0, Math.PI / 2, 0] });
  k.s.box(1.75, 0.06, 0.12, 0, 1.75, 0, '#9c7d45', { jitter: 0 });
  k.s.box(0.9, 0.06, 0.25, 0, 0.42, 0.25, '#8a6a42', { jitter: 0 });
  for (const x of [-0.38, 0.38]) k.s.box(0.05, 0.27, 0.2, x, 0.3, 0.25, '#7a5a3a', { jitter: 0 });
  k.s.cone(0.22, 0.12, 0.25, 0.48, 0.25, '#d9c27a', { seg: 10 });
  k.s.rod(0.62, 0.15, 0.5, 0.75, 1.15, 0.2, 0.015, '#9c7d55', { seg: 3 });
  k.s.box(0.16, 0.02, 0.1, 0.62, 0.2, 0.54, '#5a5a5a', { rot: [0.4, 0, 0], jitter: 0 });
  for (const x of [-0.6, 0.6]) for (const z of [-0.45, 0.45]) k.c.box(0.1, 1.2, 0.1, x, 0.6, z);
  k.c.box(1.4, 0.2, 1.1, 0, 0.1, 0);
}

/** A scarecrow in a bamboo hat and a faded blue jacket. */
export function scarecrow(k: Kit): void {
  k.s.rod(0, 0, 0, 0, 1.35, 0, 0.025, '#8a6a42', { seg: 4 });
  k.s.rod(-0.42, 1.0, 0, 0.42, 1.0, 0, 0.02, '#8a6a42', { seg: 4 });
  k.s.box(0.36, 0.42, 0.16, 0, 0.92, 0, '#5d7d9a', { jitter: 0.04 });
  for (const sx of [-1, 1]) k.s.box(0.3, 0.1, 0.12, sx * 0.3, 1.0, 0, '#5d7d9a', { jitter: 0.04 });
  k.s.ball(0.11, 0, 1.3, 0, '#d9c28a', { detail: 0 });
  k.s.cone(0.27, 0.12, 0, 1.36, 0, '#d9c27a', { seg: 10 });
  for (const sx of [-1, 1]) k.s.box(0.06, 0.25, 0.01, sx * 0.4, 0.9, 0.05, CS.red, { jitter: 0 });
}

export function buildFields(ctx: Ctx): void {
  const { b, ground } = ctx;
  const r = b.random;

  // ---- the banana grove by the river mouth, and the runaway goose inside it
  const grove = dir(-32.5, 124.5);
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2 + r() * 0.4, d = 0.7 + r() * 1.1;
    const n = walk(grove, northAt(grove).applyAxisAngle(grove, a), d);
    if (terrainHeight(n) < SEA_RADIUS + 0.25) continue;
    bananaPlant(b.kit(b.placeAt(n, r() * 6)), r, 0.95 + r() * 0.3, i % 3 === 0);
  }
  const gooseDir = dir(-33.2, 125.3);
  const gooseFrame = b.placeAt(gooseDir, 2.2);
  const gk = b.kit(gooseFrame);
  const goose = placeModel(ctx, 'goose', gk, { height: 0.55, fallback: k => lionGoose(k) });
  // a soft story highlight under the goose and a few feathers on the ground
  gk.d.ball(0.05, 0, 0.75, 0, '#f0d48a', { glow: GLOW.hint, detail: 0, jitter: 0, noFooting: true });
  for (let i = 0; i < 4; i++) gk.g.box(0.07, 0.01, 0.025, Math.cos(i * 1.7) * 0.4, 0.01, Math.sin(i * 1.7) * 0.4, '#efe9dc', { rot: [0, i, 0], jitter: 0.05 });
  b.spots.goose = gk.anchor(0, 0, 0, 0, 1);
  b.onEvent('goose:found', () => { goose.visible = false; });
  b.emitter('goose', gooseDir.clone().multiplyScalar(terrainHeight(gooseDir) + 0.4), { reach: 11, to: 0.95 });
  ground.clear(gooseDir, 0.6);
  ground.clear(grove, 2.2);

  // ---- rice paddies around the south pole
  paddies(ctx, -72, 30, 4, 3, 0);
  paddies(ctx, -70, -18, 3, 3, 0);
  paddies(ctx, -78, 110, 3, 2, 0);

  // ---- sugarcane and the olive grove along the eastern field road
  sugarcane(ctx, -58.5, 72, 4, 2.2, 0.6);
  sugarcane(ctx, -63.5, 86, 3, 1.8, 0.2);
  for (let i = 0; i < 7; i++) {
    const n = walk(dir(-54, 100), northAt(dir(-54, 100)).applyAxisAngle(dir(-54, 100), i * 0.9), 0.9 + (i % 3) * 0.75);
    if (terrainHeight(n) < SEA_RADIUS + 0.4 || !ground.isClear(n, 0.5)) continue;
    oliveTree(b.kit(b.placeAt(n, r() * 6)), r, 0.95);
    ground.clear(n, 0.6);
  }

  // ---- the field hut with a scarecrow and longans for shade
  const hut = b.place(-66.5, 34, 30);
  fieldHut(b.kit(hut));
  ground.clear(dir(-66.5, 34), 1.2);
  scarecrow(b.kit(b.place(-73.5, 18, 80)));
  scarecrow(b.kit(b.place(-69.5, -6, 200)));
  for (const [lat, lon] of [[-64.5, 40], [-60, -30], [-75, 70]]) {
    const n = dir(lat, lon);
    if (!ground.isClear(n, 0.8)) continue;
    longan(b.kit(b.placeAt(n, r() * 6)), r, 1.1);
    ground.clear(n, 0.9);
  }
}

const PLOT_LOOKS: { colors: string[]; blades: string[] | null; density: number }[] = [
  // flooded, freshly harrowed: sky in the water
  { colors: ['#a9c9c4', '#a2c3c0', '#b1cfca'], blades: null, density: 0 },
  // young rice in rows
  { colors: ['#8db59a', '#86ad95', '#93b9a0'], blades: ['#6faa4a', '#86bd56'], density: 1 },
  // winter mustard greens in ridged beds
  { colors: ['#7d6347', '#735a40', '#86694c'], blades: ['#4f8f3f', '#5ea048'], density: 0.8 },
  // stubble after the harvest
  { colors: ['#c4b07a', '#bba673', '#ccb985'], blades: ['#d9c27a', '#c8ad62'], density: 0.35 },
];

/** 田洋: a patchwork of plots ("种田如绣花", farming like embroidery) — a grid of paddies,
 * vegetable beds and stubble divided by low earth bunds that are shared between plots.
 * Plots in water, on roads or near buildings are skipped. Cheap: about 60 triangles a plot. */
export function tianyang(ctx: Ctx, lat: number, lon: number, cols: number, rows: number, heading: number, seed: number): void {
  const { b, ground } = ctx;
  const r = mulberry(seed);
  const frame = b.placeAt(dir(lat, lon), heading);
  const W = 1.5, D = 1.2, B = 0.12;
  const bund = '#9c7d55';
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = (i - (cols - 1) / 2) * (W + B), z = (j - (rows - 1) / 2) * (D + B);
    const n = subDir(frame, x, z);
    if (terrainHeight(n) < SEA_RADIUS + 0.3 || !ground.isClear(n, 0.9)) continue;
    const look = PLOT_LOOKS[Math.floor(r() * PLOT_LOOKS.length)];
    const k = b.on(frame, x, z);
    ground.paved(frame, x - W / 2, x + W / 2, z - D / 2, z + D / 2, look.colors, { cell: 0.75, seed: seed + i * 31 + j, style: { rough: 0.05, halo: 0, mottle: 0.25 } });
    // bunds on the south and west edges (the neighbours supply the others), closing the field's outer edges
    k.s.box(W + B, 0.07, B, 0, k.groundY(0, -D / 2 - B / 2) + 0.02, -D / 2 - B / 2, bund, { jitter: 0.015 });
    k.s.box(B, 0.07, D, -W / 2 - B / 2, k.groundY(-W / 2 - B / 2, 0) + 0.02, 0, shade(bund, -0.05), { jitter: 0.015 });
    if (j === rows - 1) k.s.box(W + B, 0.07, B, 0, k.groundY(0, D / 2 + B / 2) + 0.02, D / 2 + B / 2, bund, { jitter: 0.015 });
    if (i === cols - 1) k.s.box(B, 0.07, D, W / 2 + B / 2, k.groundY(W / 2 + B / 2, 0) + 0.02, 0, shade(bund, -0.05), { jitter: 0.015 });
    if (look.blades) {
      for (let a = 0; a < 5; a++) for (let c = 0; c < 4; c++) {
        if (r() > look.density) continue;
        const px = -W / 2 + 0.18 + a * (W - 0.36) / 4, pz = -D / 2 + 0.16 + c * (D - 0.32) / 3;
        const g = k.groundY(px, pz);
        for (let t = 0; t < 2; t++) k.g.blade(0.05, 0.13 + r() * 0.06, px + (t - 0.5) * 0.04, g, pz, look.blades[t], { rot: [(r() - 0.5) * 0.4, t * 1.4 + r(), 0], sway: 1, swayHeight: 0.3, jitter: 0.04 });
      }
    }
    ground.clear(n, Math.min(W, D) / 2);
  }
}

function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
