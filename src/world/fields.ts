import type { Ctx, Kit } from './context';
import { mix, shade, type ColorLike } from './kit';
import { C } from './palette';
import { GLOW } from './materials';
import { subDir } from './layout';
import { scatterDisc } from './scatter';
import { grassTuft, poplar, bush, flowerPatch } from './foliage';
import { addHalo } from './halos';
import { Puffs } from './puffs';

/** The southern fields past the river: the watermelon patch with its stilt hut,
 * a corn field, a scarecrow and haystacks, and the brick kiln with drying stacks
 * and a hand tractor. Three hand-authored frames at the ends of the field roads. */

type Rand = () => number;
const range = (r: Rand, a: number, b: number) => a + (b - a) * r();

const BAMBOO = '#c9a46a', BAMBOO_DARK = '#a8843f';
const STRAW = '#dcbc76', STRAW_DARK = '#c09a55';
const SOIL = '#9a7350', SOIL_DARK = '#7e5c40';
const MELON = '#4f8f3e', MELON_STRIPE = '#2c5a2a';
const RED_BRICK = '#b8573e', GREEN_BRICK = '#a99278';

// ------------------------------------------------------------------ shared props

/** A watermelon lying in the vines: round-ish with dark lengthwise stripes. */
function watermelon(k: Kit, s: number, yaw: number): void {
  const kk = k.at(0, 0, 0, yaw);
  const r = 0.2 * s;
  kk.s.ball(r, 0, r * 0.72, 0, MELON, { detail: 1, scale: [0.82, 0.78, 1.12], jitter: 0.04 });
  for (const a of [0, 1.05, 2.1]) kk.s.ball(r * 1.012, 0, r * 0.72, 0, MELON_STRIPE, { detail: 1, scale: [0.13, 0.79, 1.13], rot: [0, 0, a], jitter: 0.02 });
  kk.s.cyl(0.012, 0.05, 0, r * 0.72, r * 1.1, '#6f8a3a', { rot: [1.2, 0, 0], seg: 4, jitter: 0 });
}

/** A low trailing vine with broad leaves and curly tendrils. */
function vine(k: Kit, r: Rand, len: number, yaw: number): void {
  const kk = k.at(0, 0, 0, yaw);
  kk.g.rod(0, 0.03, 0, 0, 0.03, len, 0.012, '#6f9a3e', { seg: 3, sway: 0.1, swayHeight: 0.3 });
  const n = Math.round(len / 0.16);
  for (let i = 0; i < n; i++) {
    const z = (i + 0.5) / n * len, side = i % 2 ? 1 : -1;
    const leaf = i % 3 === 0 ? '#5f9a46' : i % 3 === 1 ? '#6faa52' : '#4e8a3e';
    kk.g.octa(range(r, 0.09, 0.13), side * 0.07, 0.06 + r() * 0.04, z, leaf, { scale: [1, 0.22, 0.9], rot: [0, r() * 3, side * 0.2], sway: 0.3, swayHeight: 0.25 });
  }
}

/** Hand pump on a little concrete pad (压水井), with a bucket under the spout. */
function handPump(k: Kit): void {
  k.s.box(0.6, 0.08, 0.6, 0, 0.04, 0, C.concrete, { jitter: 0.02 });
  k.s.cyl(0.07, 0.75, 0, 0.08, 0, '#3e5a4a', { seg: 8 });
  k.s.cyl(0.09, 0.12, 0, 0.8, 0, '#35503f', { seg: 8 });
  k.s.rod(0, 0.6, 0.05, 0, 0.58, 0.25, 0.03, '#35503f', { seg: 5 });
  k.s.rod(0, 0.88, -0.02, 0.0, 1.05, -0.45, 0.022, '#35503f', { seg: 4 });
  k.s.rod(0, 1.05, -0.45, 0.0, 0.95, -0.62, 0.018, C.coal, { seg: 4 });
  k.s.cyl(0.1, 0.18, 0, 0.08, 0.32, C.enamelWhite, { seg: 9, rTop: 0.12 });
  k.d.cyl(0.11, 0.01, 0, 0.25, 0.32, '#8fc3d6', { seg: 9, jitter: 0 });
  k.c.box(0.3, 1.0, 0.3, 0, 0.5, 0);
}

/** Bamboo-and-branch fence segment from (x0,z0) to (x1,z1), posts every ~0.5. Each post
 * stands on the real ground and the rails run post to post, so the fence follows the curve. */
function fence(k: Kit, x0: number, z0: number, x1: number, z1: number, collide = true): void {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(1, Math.round(len / 0.5));
  const posts: [number, number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
    const g = k.groundY(x, z);
    posts.push([x, g, z]);
    k.s.rod(x, g - 0.04, z, x + (i % 2 ? 0.02 : -0.02), g + 0.55 + (i % 3) * 0.04, z, 0.018, i % 2 ? BAMBOO : BAMBOO_DARK, { seg: 4 });
  }
  for (const y of [0.2, 0.42]) {
    for (let i = 0; i < n; i++) {
      const [ax, ag, az] = posts[i], [bx, bg, bz] = posts[i + 1];
      k.s.rod(ax, ag + y, az, bx, bg + y + 0.02 / n, bz, 0.012, BAMBOO_DARK, { seg: 3, jitter: 0 });
    }
  }
  if (collide) {
    for (let i = 0; i < n; i++) {
      const [ax, ag, az] = posts[i], [bx, bg, bz] = posts[i + 1];
      const kk = k.at((ax + bx) / 2, (ag + bg) / 2, (az + bz) / 2, Math.atan2(bx - ax, bz - az));
      kk.c.box(0.1, 0.6, Math.hypot(bx - ax, bz - az) + 0.02, 0, 0.3, 0);
    }
  }
}

/** A loaf-shaped haystack (草垛) with a pole through the top and loose wisps. */
function haystack(k: Kit, r: Rand, s = 1): void {
  k.s.ball(1.0 * s, 0, 0.3 * s, 0, STRAW, { detail: 2, scale: [1, 0.95, 1], jitter: 0.03 });
  k.s.ball(0.8 * s, 0, 0.92 * s, 0, STRAW_DARK, { detail: 1, scale: [1, 0.45, 1] });
  for (const [y, rr] of [[0.25, 1.0], [0.75, 0.86]] as const) k.s.cyl(rr * s, 0.05, 0, y * s, 0, shade(STRAW, -0.14), { seg: 14, jitter: 0 });
  k.s.rod(0, 1.0 * s, 0, 0.04, 1.55 * s, 0, 0.025, C.woodDark, { seg: 4 });
  for (let i = 0; i < 9; i++) {
    const a = r() * Math.PI * 2;
    k.g.blade(0.06, 0.24, Math.cos(a) * 0.9 * s, 0.02, Math.sin(a) * 0.9 * s, i % 2 ? STRAW : STRAW_DARK, { rot: [0.6, a, 0], sway: 0.6, swayHeight: 0.3 });
  }
  k.c.cyl(0.85 * s, 1.6 * s, 0, 0, 0, undefined, { seg: 10 });
}

/** One corn plant: stalk, long arching ribbon leaves, an ear or two and the tassel. */
function cornPlant(k: Kit, r: Rand, h: number): void {
  const lean = range(r, -0.05, 0.05);
  const sw = { sway: 0.7, swayHeight: h };
  k.f.rod(0, 0, 0, lean, h, lean * 0.5, 0.022, '#8aab50', { seg: 4, ...sw });
  for (let i = 0; i < 6; i++) {
    const y = h * (0.14 + i * 0.13), a = i * 2.4 + r() * 0.6;
    const green = i % 3 === 0 ? '#5f9a46' : i % 3 === 1 ? '#74ab52' : '#86b85c';
    const len = 0.5 - i * 0.04;
    const kk = k.at(lean * y / h, y, 0, a);
    // rising half, then the drooping tip
    kk.f.box(0.075, 0.008, len, 0, len * 0.28, len * 0.42, green, { rot: [-0.62, 0, 0], ...sw, jitter: 0.04 });
    kk.f.box(0.06, 0.008, len * 0.7, 0, len * 0.5, len * 1.02, i === 5 ? mix(green, '#c9c27a', 0.35) : green, { rot: [0.35, 0, 0], ...sw, jitter: 0.04 });
  }
  const ear = h * 0.48;
  k.f.cyl(0.045, 0.2, lean * 0.5 + 0.035, ear, 0, '#9fbf6a', { rot: [0, 0, -0.45], seg: 5, rTop: 0.028, ...sw });
  k.f.cone(0.03, 0.08, lean * 0.5 + 0.12, ear + 0.17, 0, '#b8763a', { rot: [0, 0, -0.45], seg: 4, ...sw });
  for (let i = 0; i < 3; i++) k.f.blade(0.035, 0.24, lean, h - 0.02, 0, '#e2c27a', { rot: [0.35, i * 2.1, 0], ...sw });
}

/** 稻草人: a cross of poles in an old shirt and a straw hat, arms out. */
function scarecrow(k: Kit): void {
  k.s.rod(0, -0.05, 0, 0, 1.75, 0, 0.035, C.woodDark, { seg: 5 });
  k.s.rod(-0.62, 1.32, 0, 0.62, 1.36, 0, 0.026, C.woodDark, { seg: 4 });
  // the shirt: body and sleeves, frayed straw cuffs
  k.f.box(0.42, 0.5, 0.2, 0, 1.12, 0, '#7f8fa8', { sway: 0.15, swayHeight: 1.7, jitter: 0.03 });
  k.f.box(0.44, 0.08, 0.22, 0, 0.85, 0, '#6a7890', { sway: 0.2, swayHeight: 1.7, jitter: 0 });
  for (const s of [-1, 1]) {
    k.f.box(0.42, 0.14, 0.15, s * 0.36, 1.33, 0, '#7f8fa8', { sway: 0.15, swayHeight: 1.7 });
    for (let i = 0; i < 3; i++) k.f.blade(0.05, 0.16, s * 0.6, 1.3, (i - 1) * 0.04, STRAW, { rot: [0, 0, s * (1.7 + i * 0.15)], sway: 0.6, swayHeight: 1.5 });
  }
  k.f.box(0.12, 0.1, 0.06, 0.1, 1.2, 0.11, '#b85a48', { sway: 0.15, swayHeight: 1.7, jitter: 0 });
  for (let i = 0; i < 4; i++) k.f.blade(0.05, 0.2, -0.15 + i * 0.1, 0.64, 0.02, STRAW, { rot: [0, 0, Math.PI + (i - 1.5) * 0.15], sway: 0.6, swayHeight: 1.0 });
  // burlap head with a painted face, straw hat
  k.s.ball(0.17, 0, 1.6, 0, '#d8c39a', { detail: 1, scale: [1, 1.05, 0.95] });
  for (const s of [-1, 1]) k.s.box(0.035, 0.035, 0.01, s * 0.06, 1.63, 0.16, C.coal, { jitter: 0 });
  k.s.box(0.09, 0.015, 0.01, 0, 1.55, 0.16, '#b85a48', { rot: [0, 0, 0.1], jitter: 0 });
  k.s.cyl(0.32, 0.02, 0, 1.72, 0, STRAW, { seg: 14, rot: [0.12, 0, 0.05] });
  k.s.cyl(0.15, 0.12, 0, 1.73, 0.015, STRAW_DARK, { seg: 12, rTop: 0.12, rot: [0.12, 0, 0.05] });
  k.c.cyl(0.08, 1.7, 0, 0, 0, undefined, { seg: 5 });
}

/** A bamboo cot (竹床) with a straw mat and a folded quilt. */
function bambooCot(k: Kit): void {
  for (const x of [-0.25, 0.25]) for (const z of [-0.85, 0.85]) k.s.rod(x, 0, z, x, 0.28, z, 0.025, BAMBOO_DARK, { seg: 4 });
  for (let i = 0; i < 8; i++) k.s.box(0.07, 0.025, 1.85, -0.25 + i * 0.071, 0.3, 0, i % 2 ? BAMBOO : BAMBOO_DARK, { jitter: 0.02 });
  k.s.box(0.5, 0.012, 1.4, 0, 0.318, 0.15, '#e8d6a0', { jitter: 0 });
  k.s.box(0.4, 0.1, 0.32, 0, 0.37, -0.65, '#c94b45', { jitter: 0.02 });
  k.s.box(0.4, 0.02, 0.33, 0, 0.42, -0.65, '#e8a06a', { jitter: 0 });
  k.c.box(0.6, 0.34, 1.9, 0, 0.17, 0);
}

/** Stack of fired red bricks: an open lattice cube of courses. */
function brickStack(k: Kit, r: Rand, w: number, d: number, layers: number, color: ColorLike = RED_BRICK): void {
  const bw = 0.24, bh = 0.07, bd = 0.12;
  for (let l = 0; l < layers; l++) {
    const along = l % 2 === 0;
    const n = Math.floor((along ? d : w) / (bd + 0.015));
    for (let i = 0; i < n; i++) {
      const t = -((along ? d : w) / 2) + (i + 0.5) * (bd + 0.015);
      const c = r() > 0.85 ? shade(color, -0.15) : r() > 0.7 ? shade(color, 0.08) : color;
      if (along) k.s.box(w, bh, bd, 0, bh / 2 + l * bh, t, c, { jitter: 0.04 });
      else k.s.box(bd, bh, d, t, bh / 2 + l * bh, 0, c, { jitter: 0.04 });
    }
  }
  k.c.box(w, layers * bh, d, 0, layers * bh / 2, 0);
}

/** 手扶拖拉机 with its little trailer of bricks. +Z is forward. */
function handTractor(k: Kit, r: Rand): void {
  const red = '#c4473a', dark = '#2f2f36';
  // engine block, radiator tank on top with the filler cap, the big flywheel
  k.s.box(0.42, 0.34, 0.62, 0, 0.62, 0.35, red, { jitter: 0.02 });
  k.s.box(0.36, 0.22, 0.3, 0, 0.9, 0.5, '#3f6b5a', { jitter: 0.02 });
  k.s.cyl(0.05, 0.05, 0, 1.01, 0.56, C.ironLight, { seg: 6, jitter: 0 });
  k.s.cyl(0.26, 0.06, 0.25, 0.65, 0.18, C.coal, { rot: [0, 0, Math.PI / 2], seg: 14, jitter: 0 });
  k.s.cyl(0.08, 0.07, 0.27, 0.65, 0.18, C.ironLight, { rot: [0, 0, Math.PI / 2], seg: 8, jitter: 0 });
  k.s.rod(-0.12, 0.8, 0.15, -0.12, 1.25, 0.15, 0.025, C.coal, { seg: 5 });
  k.s.cyl(0.04, 0.05, -0.12, 1.25, 0.15, C.coal, { seg: 6, jitter: 0 });
  k.s.box(0.3, 0.12, 0.2, 0, 0.42, 0.66, dark, { jitter: 0 });
  // two big lugged wheels
  for (const s of [-1, 1]) {
    k.s.cyl(0.3, 0.12, s * 0.32, 0.3, 0.32, dark, { rot: [0, 0, Math.PI / 2], seg: 12, jitter: 0 });
    k.s.cyl(0.15, 0.13, s * 0.325, 0.3, 0.32, '#b8b0a0', { rot: [0, 0, Math.PI / 2], seg: 8, jitter: 0 });
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2;
      k.s.box(0.12, 0.05, 0.05, s * 0.32, 0.3 + Math.sin(a) * 0.3, 0.32 + Math.cos(a) * 0.3, dark, { rot: [a, 0, 0], jitter: 0 });
    }
  }
  // long handlebars back to the trailer coupling, a seat on the trailer front
  for (const s of [-1, 1]) k.s.rod(s * 0.12, 0.75, 0.1, s * 0.32, 1.0, -0.75, 0.022, C.coal, { seg: 4 });
  for (const s of [-1, 1]) k.s.cyl(0.03, 0.12, s * 0.32, 1.0, -0.75, C.coal, { rot: [0, 0, Math.PI / 2], seg: 6, jitter: 0 });
  k.s.rod(0, 0.42, 0.1, 0, 0.42, -0.6, 0.03, C.coal, { seg: 4 });
  // the trailer box
  const t = k.at(0, 0, -1.25);
  t.s.box(1.0, 0.06, 1.1, 0, 0.5, 0, '#4f7a5a', { jitter: 0.02 });
  for (const s of [-1, 1]) t.s.box(0.04, 0.3, 1.1, s * 0.5, 0.68, 0, '#4f7a5a', { jitter: 0 });
  for (const z of [-0.55, 0.55]) t.s.box(1.04, 0.3, 0.04, 0, 0.68, z, '#3f6a4a', { jitter: 0 });
  for (const s of [-1, 1]) {
    t.s.cyl(0.24, 0.1, s * 0.55, 0.24, -0.1, dark, { rot: [0, 0, Math.PI / 2], seg: 10, jitter: 0 });
    t.s.cyl(0.1, 0.11, s * 0.555, 0.24, -0.1, '#b8b0a0', { rot: [0, 0, Math.PI / 2], seg: 8, jitter: 0 });
  }
  t.s.box(0.4, 0.06, 0.22, 0, 0.88, 0.45, '#5a3b2a', { jitter: 0 });
  brickStack(t.at(0, 0.53, -0.15), r, 0.86, 0.66, 4);
  k.c.box(0.8, 1.0, 1.1, 0, 0.5, 0.25);
  t.c.box(1.1, 0.9, 1.2, 0, 0.45, 0);
}

// ------------------------------------------------------------------ the melon patch

function buildMelons(ctx: Ctx): void {
  const { b, ground } = ctx;
  const r = b.random;
  // +Z south, +X east; the road junction sits just north-west of the origin
  const frame = b.place(-62, 22, 180);
  const at = (x: number, z: number, yaw = 0) => b.on(frame, x, z, yaw, 0, 'melon');

  // tilled patch: rows of darker ridges on brown soil
  ground.disc(subDir(frame, 0.5, 2.9), 3.1, 2.1, SOIL, { frame, lift: 0.014, segments: 22 });
  for (let i = 0; i < 6; i++) {
    const x = -1.9 + i * 0.85;
    const line = [subDir(frame, x, 1.2), subDir(frame, x + 0.05, 2.9), subDir(frame, x, 4.6)];
    ground.ribbon(line, 0.32, i % 2 ? SOIL_DARK : shade(SOIL_DARK, 0.06), { lift: 0.024, strips: 1, register: false });
  }
  ground.clear(subDir(frame, 0.4, 2.9), 2.6);

  // vines and melons along the ridges
  for (let i = 0; i < 6; i++) {
    const x = -1.9 + i * 0.85;
    for (let j = 0; j < 4; j++) {
      const z = 1.45 + j * 0.82 + (i % 2) * 0.3;
      vine(at(x + range(r, -0.1, 0.1), z), r, range(r, 0.5, 0.75), range(r, -0.6, 0.6));
      if (r() > 0.28) watermelon(at(x + range(r, -0.18, 0.18), z + range(r, 0.15, 0.5)), range(r, 0.85, 1.25), r() * 3);
    }
  }
  // a few ripe ones already cut-off and piled at the end of the rows, one split open
  const pile = at(1.9, 0.9, 0.3);
  for (const [x, z, s] of [[0, 0, 1.2], [0.36, 0.05, 1.1], [0.18, 0.3, 1.15], [-0.2, 0.28, 1.05]] as const) watermelon(pile.at(x, 0, z), s, r() * 3);
  watermelon(pile.at(0.15, 0.24, 0.12), 1.0, 0.6);
  const cut = at(1.2, 0.75, 0.8);
  for (const s of [-1, 1]) {
    cut.s.ball(0.22, s * 0.04, 0.13, 0, MELON, { detail: 1, scale: [0.4, 0.62, 1.1], rot: [0, 0, s * 0.9] });
    cut.s.cyl(0.2, 0.012, s * 0.1, 0.13, 0, '#e4483f', { rot: [0, 0, s * (Math.PI / 2 - 0.9)], seg: 12, jitter: 0 });
    for (let i = 0; i < 5; i++) cut.s.box(0.015, 0.006, 0.022, s * 0.11, 0.06 + (i % 3) * 0.06, -0.1 + i * 0.05, C.coal, { rot: [0, 0, s * 0.68], jitter: 0 });
  }

  // fence round three sides, open toward the road
  const f = at(0.4, 2.9);
  fence(f, -2.6, -1.9, -2.6, 2.0);
  fence(f, -2.6, 2.0, 2.8, 2.0);
  fence(f, 2.8, 2.0, 2.8, -1.4);

  // ---- 瓜棚: a thatched hut on bamboo stilts, the keeper's cot underneath
  const hut = at(-2.95, 0.85, 0.35);
  const H = 1.25, W = 1.3, D = 1.6;
  for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2]) {
    hut.s.rod(x, -0.05, z, x, H + 1.05, z, 0.045, (x + z) > 0 ? BAMBOO : BAMBOO_DARK, { seg: 5 });
    hut.c.cyl(0.07, H + 1.0, x, 0, z, undefined, { seg: 5 });
  }
  for (const [x0, z0, x1, z1] of [[-W / 2, -D / 2, W / 2, D / 2], [W / 2, -D / 2, -W / 2, D / 2]] as const) hut.s.rod(x0, 0.15, z0, x1, H - 0.1, z1, 0.02, BAMBOO_DARK, { seg: 3 });
  // floor of the loft: bamboo poles across, a straw mat, a quilt roll
  for (let i = 0; i < 9; i++) hut.s.box(W + 0.16, 0.05, 0.16, 0, H, -D / 2 + 0.09 + i * (D - 0.18) / 8, i % 2 ? BAMBOO : BAMBOO_DARK, { jitter: 0.03 });
  hut.s.box(W - 0.15, 0.02, D - 0.3, 0, H + 0.035, 0, '#e8d6a0', { jitter: 0 });
  hut.s.barrelX(0.09, 0.55, -0.1, H + 0.13, -0.45, '#4c7fb0', { seg: 8 });
  hut.c.box(W + 0.2, 0.12, D + 0.1, 0, H, 0);
  // half walls of woven reed on the loft, open at the front (south, toward the melons)
  for (const s of [-1, 1]) {
    hut.s.box(0.04, 0.42, D, s * W / 2, H + 0.25, 0, STRAW_DARK, { jitter: 0.03 });
    for (let i = 0; i < 6; i++) hut.s.box(0.045, 0.02, D, s * W / 2, H + 0.08 + i * 0.07, 0, i % 2 ? STRAW : STRAW_DARK, { jitter: 0 });
  }
  hut.s.box(W, 0.42, 0.04, 0, H + 0.25, -D / 2, STRAW_DARK, { jitter: 0.03 });
  // thick thatch roof: two layered gables with a ragged eave fringe
  hut.s.gable(W + 0.7, 0.85, D + 0.55, 0, H + 0.95, 0, STRAW, { jitter: 0.02 });
  hut.s.gable(W + 0.5, 0.78, D + 0.62, 0, H + 1.02, 0, shade(STRAW, -0.08), { jitter: 0.02 });
  hut.s.box(0.08, 0.06, D + 0.7, 0, H + 1.82, 0, STRAW_DARK, { jitter: 0 });
  // straw courses tied across both slopes
  const slope = Math.atan2(0.78, (W + 0.5) / 2);
  for (const sd of [-1, 1]) for (const t of [0.22, 0.5, 0.78]) {
    const x = sd * (W + 0.5) / 2 * (1 - t), y = H + 1.02 + 0.78 * t + 0.035;
    hut.s.box(0.06, 0.03, D + 0.66, x, y, 0, t === 0.5 ? STRAW_DARK : shade(STRAW, -0.14), { rot: [0, 0, -sd * slope], jitter: 0.02 });
  }
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
    hut.g.blade(0.14, 0.18, s * (W / 2 + 0.33), H + 0.97, -D / 2 - 0.2 + i * (D + 0.4) / 8, i % 2 ? STRAW : STRAW_DARK, { rot: [0, Math.PI / 2, s * 2.8], sway: 0.3, swayHeight: 2.5 });
  }
  hut.c.box(W + 0.6, 0.8, D + 0.5, 0, H + 1.3, 0);
  // ladder up the side, hanging lantern, a pitchfork leaning on a leg
  for (const s of [-1, 1]) hut.s.rod(-W / 2 - 0.3 + s * 0.13, 0, D / 2 - 0.2, -W / 2 - 0.05 + s * 0.13, H + 0.1, D / 2 - 0.3, 0.02, BAMBOO_DARK, { seg: 4 });
  for (let i = 1; i < 5; i++) { const t = i / 5; hut.s.rod(-W / 2 - 0.43 + t * 0.25, t * H, D / 2 - 0.2 - t * 0.1, -W / 2 - 0.17 + t * 0.25, t * H, D / 2 - 0.2 - t * 0.1, 0.014, BAMBOO, { seg: 3 }); }
  hut.s.rod(0.35, H - 0.02, D / 2, 0.35, H - 0.2, D / 2, 0.006, C.coal, { seg: 3 });
  hut.s.cyl(0.06, 0.04, 0.35, H - 0.32, D / 2, C.coal, { seg: 8, jitter: 0 });
  hut.d.cyl(0.05, 0.11, 0.35, H - 0.31, D / 2, C.glassWarm, { seg: 8, glow: GLOW.lamps, jitter: 0 });
  hut.s.cyl(0.035, 0.03, 0.35, H - 0.2, D / 2, C.coal, { seg: 8, jitter: 0 });
  addHalo(hut.p(0.35, H - 0.26, D / 2), 0.6, GLOW.lamps);
  hut.s.rod(W / 2 + 0.08, 0, D / 2 + 0.12, W / 2 + 0.04, 1.35, D / 2 - 0.02, 0.016, C.woodLight, { seg: 4 });
  for (const s of [-1, 0, 1]) hut.s.rod(W / 2 + 0.04 + s * 0.04, 1.35, D / 2 - 0.02, W / 2 + 0.04 + s * 0.06, 1.55, D / 2 - 0.04, 0.01, C.ironLight, { seg: 3 });
  // underneath: the cot, a thermos, a tin basin, an enamel mug on an upturned crate
  const cot = hut.at(0.0, 0, -0.05, Math.PI / 2).level(0.3, 0.9);
  bambooCot(cot);
  const crate = hut.at(-0.45, 0, 0.75);
  crate.s.box(0.3, 0.26, 0.24, 0, 0.13, 0, C.woodLight, { jitter: 0.04 });
  crate.s.cyl(0.05, 0.28, -0.06, 0.26, 0, C.thermosRed, { seg: 8 });
  crate.s.cyl(0.04, 0.08, 0.08, 0.26, 0.02, C.enamelWhite, { seg: 8 });
  crate.c.box(0.3, 0.3, 0.24, 0, 0.15, 0);
  // the keeper sits on the cot's edge facing the patch (local +Z of the hut is south)
  b.npcs.farmer = hut.anchor(0.2, 0, 0.42, 0, 1);

  // hand pump with a bucket by the road, a cart of melons for town
  handPump(at(-0.9, -0.2, 0.4));
  const cart = at(2.6, -0.45, -1.4);
  for (const s of [-1, 1]) cart.s.cyl(0.25, 0.06, s * 0.42, 0.25, 0, C.coal, { rot: [0, 0, Math.PI / 2], seg: 12, jitter: 0 });
  for (const s of [-1, 1]) cart.s.cyl(0.09, 0.07, s * 0.42, 0.25, 0, C.woodLight, { rot: [0, 0, Math.PI / 2], seg: 8, jitter: 0 });
  cart.s.box(0.8, 0.05, 1.1, 0, 0.42, 0, C.woodLight, { jitter: 0.03 });
  for (const s of [-1, 1]) cart.s.box(0.04, 0.16, 1.1, s * 0.4, 0.52, 0, C.woodDark, { jitter: 0 });
  for (const s of [-1, 1]) cart.s.rod(s * 0.3, 0.42, 0.5, s * 0.28, 0.12, 1.45, 0.025, C.woodDark, { seg: 4 });
  for (let i = 0; i < 7; i++) watermelon(cart.at(-0.22 + (i % 3) * 0.22, 0.44 + Math.floor(i / 3) * 0.16, -0.3 + (i % 2) * 0.3 + Math.floor(i / 3) * 0.1), 1.0, i);
  cart.c.box(0.9, 0.7, 1.2, 0, 0.35, 0);
  ground.clear(subDir(frame, -2.6, 0.9), 1.6);

  // weeds and wild flowers outside the fence, a pair of shade poplars
  scatterDisc(ctx, subDir(frame, 0.4, 2.0), 4.6, 60, { margin: 0.05, minHeight: 13.9, attempts: 4 }, kk => grassTuft(kk, r, r() > 0.6 ? C.moss : C.leafLight));
  scatterDisc(ctx, subDir(frame, 0.4, 2.0), 5.0, 6, { margin: 0.3, minHeight: 13.9 }, kk => flowerPatch(kk, r, 5, 0.35, ['#f6e27a', '#f3efe0', '#f2a0a0']));
  for (const [x, z] of [[-4.4, 2.6], [-4.0, 4.0], [4.2, 3.6]] as const) poplar(at(x, z, r() * 6), r, { scale: 1.25, leaf: C.poplarLeaf });
  ground.clear(subDir(frame, 0.4, 2.4), 4.4);
}

// ------------------------------------------------------------------ the corn field

function buildCorn(ctx: Ctx): void {
  const { b, ground } = ctx;
  const r = b.random;
  // +Z east toward the road end, +X north
  const frame = b.place(-66, -45, 90);
  const at = (x: number, z: number, yaw = 0) => b.on(frame, x, z, yaw, 0, 'corn');
  ground.disc(subDir(frame, -0.2, -1.6), 2.9, 2.5, mix(SOIL, '#a88a5a', 0.4), { frame, lift: 0.014, segments: 20 });
  // rows along x, a footpath gap through the middle
  for (let row = 0; row < 8; row++) {
    const z = -3.6 + row * 0.5;
    for (let i = 0; i < 11; i++) {
      const x = -2.6 + i * 0.48 + range(r, -0.08, 0.08);
      if (Math.abs(x + 0.1) < 0.35) continue;
      const edge = Math.min(Math.abs(x + 2.6), Math.abs(x - 2.4), Math.abs(z + 3.6), Math.abs(z)) < 0.3;
      if (edge && r() > 0.7) continue;
      cornPlant(at(x, z + range(r, -0.06, 0.06), r() * 6), r, range(r, 1.35, 1.75));
    }
  }
  ground.ribbon([subDir(frame, -0.1, 0.8), subDir(frame, -0.1, -1.8), subDir(frame, -0.15, -4.2)], 0.45, mix(C.dirt, SOIL, 0.4), { lift: 0.026, strips: 1, register: false });
  ground.clear(subDir(frame, -0.1, -1.8), 3.2);
  // the scarecrow stands in the path gap, half-way in
  scarecrow(at(-0.1, -2.3, 0.2));
  // haystacks and a pitchfork by the road end, an old bicycle against one stack
  haystack(at(2.0, 1.2), r, 1.0);
  haystack(at(3.1, 0.3), r, 0.8);
  const fork = at(1.45, 0.75, 0.4);
  fork.s.rod(0, 0, 0, 0.1, 1.5, 0.15, 0.018, C.woodLight, { seg: 4 });
  for (const s of [-1, 0, 1]) fork.s.rod(0.1 + s * 0.04, 1.5, 0.15, 0.11 + s * 0.06, 1.75, 0.18, 0.01, C.ironLight, { seg: 3 });
  // a heap of picked ears on a mat
  const pile = at(-2.0, 1.2, 0.5);
  pile.s.box(1.0, 0.012, 0.7, 0, 0.01, 0, '#e8d6a0', { jitter: 0 });
  for (let i = 0; i < 16; i++) pile.s.cyl(0.04, 0.18, range(r, -0.35, 0.35), 0.04 + (i % 3) * 0.04, range(r, -0.22, 0.22), i % 4 ? '#e8c547' : '#9fbf6a', { rot: [Math.PI / 2, r() * 3, 0], seg: 5, rTop: 0.03 });
  ground.clear(subDir(frame, -2.0, 1.2), 0.8);
  scatterDisc(ctx, subDir(frame, 0, -1.5), 4.6, 50, { margin: 0.05, minHeight: 13.9, attempts: 4 }, kk => grassTuft(kk, r, r() > 0.5 ? C.moss : C.leafLight));
  scatterDisc(ctx, subDir(frame, 0, -1.5), 5.0, 5, { margin: 0.3, minHeight: 13.9 }, kk => bush(kk, r));
  ground.clear(subDir(frame, 0.2, -1.0), 4.0);
}

// ------------------------------------------------------------------ the brick kiln

function buildKiln(ctx: Ctx): void {
  const { b, ground } = ctx;
  const r = b.random;
  // +Z west toward the road end, +X south
  const frame = b.place(-62, 135, 270);
  const at = (x: number, z: number, yaw = 0) => b.on(frame, x, z, yaw, 0, 'kiln');
  ground.disc(subDir(frame, 0.2, -0.8), 4.6, 4.0, '#b48a68', { frame, lift: 0.014, segments: 24 });
  ground.disc(subDir(frame, -2.6, -2.8), 1.4, 1.0, '#8a6248', { lift: 0.022, segments: 14 });
  ground.disc(subDir(frame, -2.7, -2.9), 0.75, 0.5, '#8fb0b8', { lift: 0.03, segments: 12 });
  ground.disc(subDir(frame, 0.6, -1.4), 2.2, 2.2, '#8f6a52', { lift: 0.02, segments: 16 });
  ground.clear(subDir(frame, 0.2, -0.8), 4.4);

  // ---- the kiln: a squat round brick mound, banded, with arched fire mouths
  const kiln = at(0.6, -1.4);
  kiln.s.cyl(1.9, 0.5, 0, -0.1, 0, '#a6573f', { seg: 18, rTop: 1.85, jitter: 0.02 });
  kiln.s.cyl(1.85, 0.8, 0, 0.4, 0, RED_BRICK, { seg: 18, rTop: 1.55, jitter: 0.02 });
  kiln.s.cyl(1.55, 0.35, 0, 1.2, 0, '#a85840', { seg: 18, rTop: 1.2, jitter: 0.02 });
  kiln.s.cyl(1.2, 0.08, 0, 1.55, 0, '#8f6a52', { seg: 18, rTop: 1.12, jitter: 0 });
  for (const [y, rr] of [[0.4, 1.87], [0.82, 1.71], [1.2, 1.56]] as const) kiln.s.cyl(rr + 0.02, 0.05, 0, y - 0.02, 0, '#8e4632', { seg: 18, jitter: 0 });
  // earth packed on the top, a few loose bricks
  kiln.s.ball(1.1, 0, 1.45, 0, '#9a7558', { detail: 1, scale: [1, 0.22, 1] });
  for (let i = 0; i < 6; i++) { const a = r() * 6; kiln.s.box(0.24, 0.07, 0.12, Math.cos(a) * 0.8, 1.66, Math.sin(a) * 0.8, RED_BRICK, { rot: [0, a, 0] }); }
  for (const a of [0.45, Math.PI - 0.35, Math.PI + 1.2]) {
    const m = kiln.at(Math.sin(a) * 1.82, 0, Math.cos(a) * 1.82, a);
    m.s.box(0.7, 0.62, 0.3, 0, 0.31, 0, '#8e4632', { jitter: 0.02 });
    m.s.cyl(0.35, 0.3, 0, 0.62, -0.15, '#8e4632', { rot: [Math.PI / 2, 0, 0], seg: 10, jitter: 0 });
    m.d.box(0.4, 0.42, 0.04, 0, 0.25, 0.14, '#2a1d1a', { glow: GLOW.stove, jitter: 0 });
    m.d.cyl(0.2, 0.04, 0, 0.46, 0.12, '#2a1d1a', { rot: [Math.PI / 2, 0, 0], seg: 10, glow: GLOW.stove, jitter: 0 });
    m.d.box(0.36, 0.06, 0.05, 0, 0.06, 0.16, '#e86a2a', { glow: GLOW.stove, jitter: 0 });
  }
  kiln.c.cyl(1.9, 1.6, 0, 0, 0, undefined, { seg: 14, rTop: 1.2 });
  // a plank ramp up the side for loading
  kiln.s.box(0.5, 0.05, 2.0, 1.6, 0.8, 1.2, C.woodLight, { rot: [-0.55, -0.6, 0], jitter: 0.03 });

  // ---- the square chimney, banded, with iron rungs
  const ch = at(2.2, -3.2);
  ch.s.box(1.0, 0.5, 1.0, 0, 0.25, 0, '#8e4632', { jitter: 0.02 });
  ch.s.cyl(0.62, 5.6, 0, 0.5, 0, RED_BRICK, { seg: 4, rTop: 0.4, rot: [0, Math.PI / 4, 0], jitter: 0.02 });
  ch.s.cyl(0.43, 0.25, 0, 6.05, 0, '#8e4632', { seg: 4, rTop: 0.45, rot: [0, Math.PI / 4, 0] });
  for (const y of [2.0, 4.0]) ch.s.cyl(0.62 - (y / 5.6) * 0.22 + 0.025, 0.12, 0, y, 0, '#9a4a34', { seg: 4, rot: [0, Math.PI / 4, 0], jitter: 0 });
  for (let i = 0; i < 14; i++) { const y = 0.8 + i * 0.35, w = (0.44 - (y / 5.6) * 0.15); ch.s.rod(-0.07, y, w, 0.07, y, w, 0.01, C.rust, { seg: 3, jitter: 0 }); }
  ch.s.box(0.5, 0.25, 0.4, -0.6, 0.12, 0, '#8e4632', { jitter: 0.02 });
  ch.c.box(0.9, 6.2, 0.9, 0, 3.1, 0);
  const smoke = new Puffs(ctx, ch.p(0, 6.35, 0), { count: 9, radius: 0.26, rise: 2.8, drift: 0.7, speed: 0.14, color: '#cfcac2', seed: 21 });
  smoke.set(true, true);

  // ---- rows of drying mud bricks (坯), stacked in open lattices under straw mats
  for (let row = 0; row < 4; row++) {
    const k = at(-2.7 + row * 0.75, 1.4, 0);
    const len = 3.0, layers = 6;
    for (let l = 0; l < layers; l++) {
      const n = 11;
      for (let i = 0; i < n; i++) {
        const z = -len / 2 + (i + 0.5) * len / n + (l % 2) * 0.06;
        k.s.box(0.12, 0.06, 0.22, (l % 2 ? 0.06 : -0.06), 0.03 + l * 0.065, z, r() > 0.8 ? shade(GREEN_BRICK, -0.1) : GREEN_BRICK, { rot: [0, l % 2 ? 0.25 : -0.25, 0], jitter: 0.04 });
      }
    }
    k.s.gable(0.5, 0.14, len + 0.2, 0, layers * 0.065 + 0.02, 0, STRAW, { jitter: 0.03 });
    for (let i = 0; i < 7; i++) k.g.blade(0.12, 0.12, (i % 2 ? 0.25 : -0.25), layers * 0.065 + 0.02, -len / 2 + i * len / 6, STRAW_DARK, { rot: [0, Math.PI / 2, (i % 2 ? 1 : -1) * 2.7], sway: 0.3, swayHeight: 0.8 });
    k.c.box(0.36, layers * 0.065 + 0.15, len, 0, (layers * 0.065 + 0.15) / 2, 0);
  }

  // ---- fired red brick stacks by the road, one half loaded onto the tractor
  brickStack(at(2.9, 1.2, 0.1), r, 0.9, 0.9, 9);
  brickStack(at(3.0, 2.3, -0.05), r, 0.9, 0.9, 7);
  brickStack(at(1.85, 2.5, 0.2), r, 0.9, 0.9, 5);
  for (let i = 0; i < 9; i++) { const a = r() * 6, d = range(r, 0.6, 1.5); at(2.4 + Math.cos(a) * d, 1.8 + Math.sin(a) * d, a).s.box(0.24, 0.07, 0.12, 0, 0.035, 0, i % 3 ? RED_BRICK : shade(RED_BRICK, -0.2), { rot: [0, 0, i % 4 ? 0 : 0.3], jitter: 0.04 }); }
  handTractor(at(0.4, 3.6, 0.2), r);

  // ---- clay pit with the brick-moulding table, a wheelbarrow and a shovel
  const table = at(-1.6, -2.0, 0.6);
  table.s.box(1.0, 0.06, 0.55, 0, 0.62, 0, C.woodLight, { jitter: 0.03 });
  for (const x of [-0.42, 0.42]) for (const z of [-0.22, 0.22]) table.s.box(0.06, 0.62, 0.06, x, 0.31, z, C.woodDark, { jitter: 0 });
  table.s.box(0.32, 0.06, 0.2, -0.2, 0.68, 0, C.woodDark, { jitter: 0 });
  table.s.box(0.26, 0.05, 0.14, -0.2, 0.68, 0, '#8a6248', { jitter: 0 });
  table.s.ball(0.18, 0.25, 0.7, 0, '#8a6248', { detail: 0, scale: [1.2, 0.5, 1] });
  table.c.box(1.0, 0.7, 0.55, 0, 0.35, 0);
  for (let i = 0; i < 12; i++) at(-1.0 + (i % 6) * 0.26, -1.25 + Math.floor(i / 6) * 0.3).s.box(0.12, 0.06, 0.22, 0, 0.03, 0, GREEN_BRICK, { jitter: 0.04 });
  const barrow = at(-3.2, -1.2, 1.1);
  barrow.s.cyl(0.18, 0.05, 0, 0.18, 0.55, C.coal, { rot: [0, 0, Math.PI / 2], seg: 10, jitter: 0 });
  barrow.s.box(0.55, 0.22, 0.6, 0, 0.42, 0.05, '#5d7a8a', { rot: [0.12, 0, 0], jitter: 0.02 });
  for (const s of [-1, 1]) barrow.s.rod(s * 0.18, 0.32, 0.5, s * 0.3, 0.55, -0.8, 0.02, C.woodDark, { seg: 4 });
  for (const s of [-1, 1]) barrow.s.rod(s * 0.18, 0.32, -0.15, s * 0.2, 0, -0.25, 0.015, C.woodDark, { seg: 3 });
  barrow.s.ball(0.2, 0, 0.55, 0.05, '#8a6248', { detail: 0, scale: [1.1, 0.4, 1.2] });
  barrow.c.box(0.6, 0.6, 1.4, 0, 0.3, -0.1);
  const shovel = at(-2.0, -3.6, 0.3);
  shovel.s.rod(0, 0.05, 0, 0.3, 1.0, 0.1, 0.016, C.woodLight, { seg: 4 });
  shovel.s.box(0.18, 0.24, 0.02, -0.02, 0.1, 0, C.ironLight, { rot: [0, 0, 0.3], jitter: 0 });
  ground.clear(subDir(frame, -2.6, -2.8), 1.5);

  // straw mats rolled by the stacks, weeds and a willow by the clay pit
  for (let i = 0; i < 3; i++) at(-3.4, 0.6 + i * 0.4, 0).s.barrelX(0.13, 0.8, 0, 0.13, 0, i % 2 ? STRAW : STRAW_DARK, { seg: 8 });
  scatterDisc(ctx, subDir(frame, 0, -0.8), 5.4, 50, { margin: 0.05, minHeight: 13.9, attempts: 4 }, kk => grassTuft(kk, r, r() > 0.5 ? C.moss : C.leafLight));
  for (const [x, z] of [[-4.6, -2.6], [4.4, -1.5], [-4.2, 3.0]] as const) poplar(at(x, z, r() * 6), r, { scale: 1.2, leaf: C.poplarLeaf });

  // the fire mouths glow day and night, brighter after dusk, with a little flicker
  let dayLevel = 0;
  b.onTime(day => { dayLevel = Math.min(1, Math.max(0, (day - 0.5) / 0.4)); });
  b.onUpdate(time => {
    const flicker = 0.85 + 0.15 * Math.sin(time * 9.3) * Math.sin(time * 3.1 + 0.7);
    // the one driver of GLOW.stove: kiln mouths, coal stoves and the popcorn fire everywhere
    ctx.mats.setGlow(GLOW.stove, [1.4, 0.55, 0.2], (0.35 + dayLevel * 0.9) * flicker);
  });
  ground.clear(subDir(frame, 0.2, -0.4), 5.0);
}

export function buildFields(ctx: Ctx): void {
  buildMelons(ctx);
  buildCorn(ctx);
  buildKiln(ctx);
}
