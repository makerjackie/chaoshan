import { Vector3 } from 'three';
import type { Ctx, Kit } from './context';
import { frameRoot, Part } from './context';
import { shade, type ColorLike } from './kit';
import { GLOW } from './materials';
import { addHalo } from './halos';
import { CS } from './cskit';
import { C } from './palette';

/** Small props of the Chaoshan villages: the kungfu-tea set, bamboo chairs, the stone
 * well, radish trays, kumquat pots, kueh steamers and moulds, shoulder-pole buckets,
 * the earth-god shrine, the ancestral-hall drum, flagpole stones and parade lantern
 * strings. All authored on the ground at the kit origin, +Z the front. */

export const VP = {
  bamboo: '#c9b06a', bambooDark: '#a68e4e', clay: '#8f3b2a', clayDark: '#6e2c20',
  porcelain: '#f2efe6', tea: '#b9772e', radish: '#e6d3a8', radishDry: '#c9a66b',
  kumquat: '#f0a12a', leaf: '#4f7a45', leafLight: '#6f9a5a', water: '#5f8f86',
  peach: '#c94f5a', peachLight: '#e07a7f', steamer: '#d2b47a', wood: '#8a5a3a',
  chalk: '#f6f2e6', paper: '#d6382e',
} as const;

/** Low square tea table with the kungfu-tea set: red clay stove with a kettle, a lidded
 * bowl (盖瓯), three tiny cups on a tray. */
export function teaTable(k: Kit): void {
  const h = 0.36;
  k.s.box(0.62, 0.05, 0.5, 0, h, 0, VP.wood, { jitter: 0 });
  for (const [x, z] of [[-0.27, -0.21], [0.27, -0.21], [-0.27, 0.21], [0.27, 0.21]]) k.s.box(0.04, h, 0.04, x, h / 2, z, shade(VP.wood, -0.15), { jitter: 0 });
  // the tea tray (茶盘) with the bowl and three cups
  k.s.box(0.32, 0.03, 0.22, -0.06, h + 0.04, 0, '#5a3a2a', { jitter: 0 });
  k.s.cyl(0.045, 0.04, -0.12, h + 0.055, 0, VP.porcelain, { seg: 8, rTop: 0.06 });
  k.s.ball(0.04, -0.12, h + 0.1, 0, VP.porcelain, { detail: 0, scale: [1, 0.5, 1], jitter: 0 });
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2;
    k.s.cyl(0.02, 0.025, 0.04 + Math.cos(a) * 0.05, h + 0.055, Math.sin(a) * 0.05, VP.porcelain, { seg: 6, rTop: 0.026 });
    k.s.cyl(0.018, 0.004, 0.04 + Math.cos(a) * 0.05, h + 0.078, Math.sin(a) * 0.05, VP.tea, { seg: 6 });
  }
  k.c.box(0.62, h + 0.1, 0.5, 0, (h + 0.1) / 2, 0);
}

/** 红泥炉: a little red clay charcoal stove with a clay kettle (砂铫) on top. */
export function clayStove(k: Kit): void {
  k.s.cyl(0.08, 0.22, 0, 0, 0, VP.clay, { seg: 8, rTop: 0.07 });
  k.d.box(0.06, 0.04, 0.01, 0, 0.06, 0.075, '#ff7a3a', { glow: GLOW.stove, jitter: 0 });
  k.s.ball(0.075, 0, 0.29, 0, VP.clayDark, { detail: 0, scale: [1, 0.8, 1], jitter: 0 });
  k.s.rod(0.06, 0.3, 0, 0.12, 0.33, 0, 0.012, VP.clayDark, { seg: 3, jitter: 0, noFooting: true });
  k.s.rod(-0.04, 0.34, 0, 0.04, 0.34, 0, 0.008, VP.bambooDark, { seg: 3, jitter: 0, noFooting: true });
}

/** A bamboo chair (low, with a back). */
export function bambooChair(k: Kit, seat = 0.34): void {
  k.s.box(0.34, 0.04, 0.32, 0, seat, 0, VP.bamboo, { jitter: 0 });
  for (const [x, z] of [[-0.15, -0.13], [0.15, -0.13], [-0.15, 0.13], [0.15, 0.13]]) k.s.rod(x, 0, z, x, seat, z, 0.016, VP.bambooDark, { seg: 4, jitter: 0 });
  for (const x of [-0.15, 0.15]) k.s.rod(x, seat, -0.15, x, seat + 0.36, -0.18, 0.016, VP.bambooDark, { seg: 4, jitter: 0 });
  for (let i = 0; i < 3; i++) k.s.box(0.3, 0.03, 0.02, 0, seat + 0.12 + i * 0.1, -0.165 - i * 0.008, VP.bamboo, { jitter: 0 });
}

/** A granite well with a wooden bucket and windlass-free rope (old village wells are open). */
export function stoneWell(k: Kit): void {
  const r = 0.38;
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    k.s.box(0.3, 0.42, 0.12, Math.cos(a) * r, 0.21, Math.sin(a) * r, i % 2 ? CS.granite : CS.graniteDark, { rot: [0, -a + Math.PI / 2, 0], jitter: 0.01 });
  }
  k.s.cyl(r - 0.06, 0.02, 0, 0.3, 0, '#2f3d3e', { seg: 8 });
  k.s.cyl(0.11, 0.16, r + 0.18, 0, 0.12, VP.wood, { seg: 8, rTop: 0.12 });
  k.s.rod(r + 0.18, 0.16, 0.12, r + 0.02, 0.43, 0.02, 0.008, C.rope, { seg: 3, jitter: 0 });
  k.c.cyl(r + 0.08, 0.5, 0, 0, 0, undefined, { seg: 8 });
}

/** Round bamboo trays of radish (菜脯) drying on a trestle. */
export function radishTrays(k: Kit, r: () => number, count = 2): void {
  const h = 0.42;
  for (const x of [-0.5, 0.5]) {
    k.s.rod(x, 0, -0.28, x, h, 0.0, 0.02, VP.bambooDark, { seg: 4, jitter: 0 });
    k.s.rod(x, 0, 0.28, x, h, 0.0, 0.02, VP.bambooDark, { seg: 4, jitter: 0 });
  }
  k.s.rod(-0.6, h, 0, 0.6, h, 0, 0.018, VP.bamboo, { seg: 4, jitter: 0, noFooting: true });
  for (let t = 0; t < count; t++) {
    const x = (t - (count - 1) / 2) * 0.66, y = h + 0.03 + t * 0.012;
    // a wide shallow woven tray with a raised rim
    k.s.cyl(0.34, 0.025, x, y, 0, VP.bamboo, { seg: 12, noFooting: true });
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      k.s.box(0.18, 0.05, 0.025, x + Math.cos(a) * 0.33, y + 0.04, Math.sin(a) * 0.33, VP.bambooDark, { rot: [0, -a + Math.PI / 2, 0], jitter: 0, noFooting: true });
    }
    // strips of salted radish laid out to dry
    for (let i = 0; i < 14; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.25;
      k.s.box(0.15, 0.03, 0.045, x + Math.cos(a) * d, y + 0.035, Math.sin(a) * d, r() > 0.5 ? '#e2c68a' : '#b98a4e', { rot: [0, r() * 3, 0], jitter: 0, noFooting: true });
    }
  }
  k.c.box(1.3, 0.55, 0.7, 0, 0.27, 0);
}

/** A glazed pot with a little kumquat tree (年桔) loaded with orange fruit. */
export function kumquatPot(k: Kit, r: () => number, s = 1): void {
  k.s.cyl(0.16 * s, 0.24 * s, 0, 0, 0, '#2f6f9e', { seg: 8, rTop: 0.19 * s });
  k.s.cyl(0.19 * s, 0.03 * s, 0, 0.24 * s, 0, '#e0b24a', { seg: 8 });
  k.s.rod(0, 0.24 * s, 0, 0, 0.42 * s, 0, 0.02 * s, VP.wood, { seg: 4, jitter: 0, noFooting: true });
  k.f.ball(0.25 * s, 0, 0.58 * s, 0, VP.leaf, { detail: 1, sway: 0.2, swayHeight: 0.8 * s, scale: [1, 0.9, 1] });
  for (let i = 0; i < 7; i++) {
    const a = r() * Math.PI * 2, e = (r() - 0.3) * 1.2;
    k.d.ball(0.035 * s, Math.cos(a) * Math.cos(e) * 0.24 * s, 0.58 * s + Math.sin(e) * 0.2 * s, Math.sin(a) * Math.cos(e) * 0.24 * s, VP.kumquat, { detail: 0, jitter: 0 });
  }
  // a red paper strip tied round the pot for the new year
  k.s.box(0.06 * s, 0.18 * s, 0.01, 0, 0.12 * s, 0.17 * s, CS.couplet, { jitter: 0 });
  k.c.cyl(0.2 * s, 0.6 * s, 0, 0, 0, undefined, { seg: 6 });
}

/** A water jar (水缸) with a wooden lid. */
export function waterJar(k: Kit): void {
  k.s.cyl(0.22, 0.42, 0, 0, 0, '#5a4a3e', { seg: 9, rTop: 0.26 });
  k.s.cyl(0.27, 0.04, 0, 0.42, 0, VP.wood, { seg: 9 });
  k.c.cyl(0.26, 0.48, 0, 0, 0, undefined, { seg: 8 });
}

/** Spent firecracker paper strewn on the ground (red curls), a few unexploded strings. */
export function firecrackerPaper(k: Kit, r: () => number, spread = 0.8, count = 40): void {
  for (let i = 0; i < count; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * spread;
    k.s.box(0.05 + r() * 0.05, 0.008, 0.03 + r() * 0.02, Math.cos(a) * d, 0.012, Math.sin(a) * d, r() > 0.15 ? VP.paper : '#f2c94c', { rot: [0, r() * 3, 0], jitter: 0, noFooting: true });
  }
}

/** The yingge drum stand: a big red barrel drum, skin up and tilted toward the drummer. */
export function bigDrum(k: Kit): void {
  const h = 0.55;
  for (const [x, z] of [[-0.32, -0.32], [0.32, -0.32], [-0.32, 0.32], [0.32, 0.32]]) k.s.rod(x, 0, z, x * 0.7, h, z * 0.7, 0.03, CS.doorRed, { seg: 4, jitter: 0 });
  k.s.box(0.62, 0.05, 0.05, 0, h, -0.22, CS.gold, { jitter: 0 });
  k.s.box(0.62, 0.05, 0.05, 0, h, 0.22, CS.gold, { jitter: 0 });
  const g = k.at(0, h + 0.05, 0, 0, 0.18);
  g.s.cyl(0.42, 0.42, 0, 0, 0, CS.red, { seg: 14, rTop: 0.4, noFooting: true });
  g.s.cyl(0.4, 0.015, 0, 0.42, 0, '#e8d6a8', { seg: 14, noFooting: true });
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2;
    for (const y of [0.05, 0.37]) g.d.ball(0.018, Math.cos(a) * 0.42, y, Math.sin(a) * 0.42, CS.goldBright, { detail: 0, jitter: 0 });
  }
  // two drumsticks resting across the skin
  g.s.rod(-0.25, 0.45, -0.1, 0.25, 0.47, 0.05, 0.016, CS.lacquer, { seg: 4, jitter: 0, noFooting: true });
  g.s.rod(-0.2, 0.45, 0.12, 0.3, 0.46, 0.0, 0.016, CS.lacquer, { seg: 4, jitter: 0, noFooting: true });
}

/** A pair of granite flagpole stones (旗杆夹) holding a tall mast with a red pennant. */
export function flagpoleStones(k: Kit, mast = 3.4): void {
  for (const s of [-1, 1]) {
    k.s.box(0.1, 0.9, 0.36, s * 0.09, 0.45, 0, CS.granite, { jitter: 0 });
    k.s.box(0.12, 0.08, 0.38, s * 0.09, 0.92, 0, CS.graniteDark, { jitter: 0 });
  }
  k.s.box(0.4, 0.12, 0.5, 0, 0.06, 0, CS.graniteDark, { jitter: 0 });
  k.s.cyl(0.04, mast, 0, 0, 0, CS.doorRed, { seg: 6, rTop: 0.028 });
  k.s.box(0.18, 0.08, 0.18, 0, mast * 0.72, 0, CS.lacquer, { jitter: 0 });
  k.f.box(0.02, 0.38, 0.62, 0, mast - 0.25, 0.32, CS.red, { sway: 0.5, swayHeight: mast, jitter: 0 });
  k.c.box(0.4, 1.0, 0.5, 0, 0.5, 0);
}

/** A red parade lantern hanging at (x, y, z), dark until the parade starts (GLOW.parade). */
export function paradeLantern(k: Kit, x: number, y: number, z: number, r = 0.11): void {
  k.d.ball(r, x, y - r, z, CS.lantern, { glow: GLOW.parade, detail: 1, scale: [1, 0.85, 1], jitter: 0 });
  k.s.cyl(r * 0.4, 0.03, x, y - 0.02, z, CS.lanternGold, { seg: 6, jitter: 0, noFooting: true });
  k.s.cyl(r * 0.1, r * 0.8, x, y - r * 2.6, z, CS.lantern, { seg: 4, rTop: r * 0.04, jitter: 0, noFooting: true });
  addHalo(k.p(x, y - r, z), r * 3.6, GLOW.parade);
}

/** Two posts with a sagging string of parade lanterns and little triangle flags between them. */
export function lanternString(k: Kit, ax: number, az: number, bx: number, bz: number, h = 2.5, lanterns = 6, posts: [boolean, boolean] = [true, true]): void {
  for (const [x, z, on] of [[ax, az, posts[0]], [bx, bz, posts[1]]] as const) {
    if (!on) continue;
    // a rod: its foot follows the curved ground wherever the post stands in the frame
    k.s.rod(x, 0, z, x, h + 0.1, z, 0.035, CS.doorRed, { seg: 5, jitter: 0 });
    k.s.ball(0.06, x, h + 0.12, z, CS.goldBright, { detail: 0, jitter: 0 });
    k.c.box(0.12, h, 0.12, x, h / 2, z);
  }
  const sag = 0.35;
  k.s.cable(ax, h, az, bx, h, bz, sag, 0.008, CS.lacquer, 10);
  const colors = [CS.red, CS.yellow, CS.green, CS.blue, CS.pink];
  for (let i = 1; i <= lanterns; i++) {
    const t = i / (lanterns + 1);
    const x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = h - sag * 4 * t * (1 - t);
    paradeLantern(k, x, y - 0.02, z, 0.1);
    const t2 = t + 0.5 / (lanterns + 1);
    const fx = ax + (bx - ax) * t2, fz = az + (bz - az) * t2, fy = h - sag * 4 * t2 * (1 - t2);
    k.f.cone(0.07, 0.16, fx, fy - 0.17, fz, colors[i % colors.length], { seg: 3, rot: [Math.PI, 0, 0], sway: 0.6, swayHeight: 3, scale: [1, 1, 0.2] });
  }
}

/** A stack of bamboo steamers (蒸笼) on a charcoal stove block, steam on top. */
export function steamerStack(k: Kit, layers = 4): void {
  k.s.box(0.6, 0.42, 0.6, 0, 0.21, 0, '#9a8f80', { jitter: 0.01 });
  k.d.box(0.2, 0.12, 0.01, 0, 0.14, 0.305, '#ff7a3a', { glow: GLOW.stove, jitter: 0 });
  for (let i = 0; i < layers; i++) {
    k.s.cyl(0.26, 0.14, 0, 0.42 + i * 0.145, 0, i % 2 ? VP.steamer : shade(VP.steamer, -0.06), { seg: 10, noFooting: true });
    k.s.cyl(0.265, 0.02, 0, 0.42 + i * 0.145 + 0.12, 0, shade(VP.steamer, -0.18), { seg: 10, noFooting: true });
  }
  k.s.ball(0.24, 0, 0.42 + layers * 0.145, 0, VP.steamer, { detail: 0, scale: [1, 0.35, 1], jitter: 0 });
  for (let i = 0; i < 3; i++) k.f.ball(0.09 + i * 0.03, 0.04 * i, 0.55 + layers * 0.145 + i * 0.13, -0.03 * i, '#f4f1ea', { detail: 0, sway: 0.6, swayHeight: 1.5 });
  k.c.box(0.6, 0.5 + layers * 0.145, 0.6, 0, (0.5 + layers * 0.145) / 2, 0);
}

/** A kueh table: wooden moulds (粿印) and trays of red peach kueh and green rice-cudweed kueh. */
export function kuehTable(k: Kit, r: () => number): void {
  const h = 0.72;
  k.s.box(1.1, 0.05, 0.55, 0, h, 0, VP.wood, { jitter: 0 });
  for (const [x, z] of [[-0.5, -0.23], [0.5, -0.23], [-0.5, 0.23], [0.5, 0.23]]) k.s.box(0.05, h, 0.05, x, h / 2, z, shade(VP.wood, -0.15), { jitter: 0 });
  // two moulds: long boards with peach-shaped hollows
  for (const x of [-0.32, -0.02]) {
    k.s.box(0.26, 0.04, 0.12, x, h + 0.045, -0.12, '#a0703f', { jitter: 0 });
    k.s.box(0.06, 0.03, 0.05, x - 0.15, h + 0.045, -0.12, '#a0703f', { jitter: 0 });
    for (const dx of [-0.07, 0.05]) k.s.ball(0.035, x + dx, h + 0.06, -0.12, '#6a4428', { detail: 0, scale: [1, 0.3, 1.1], jitter: 0 });
  }
  // trays of kueh: red peaches and green ones on banana leaves
  for (const [x, color] of [[0.3, VP.peach], [-0.25, '#4a5a35']] as const) {
    k.s.box(0.4, 0.025, 0.3, x, h + 0.04, 0.1, VP.bamboo, { jitter: 0 });
    k.s.box(0.36, 0.006, 0.26, x, h + 0.056, 0.1, '#5f9a4a', { jitter: 0 });
    for (let i = 0; i < 6; i++) {
      const px = x - 0.12 + (i % 3) * 0.12, pz = 0.04 + Math.floor(i / 3) * 0.12;
      k.s.ball(0.045, px, h + 0.08, pz, color, { detail: 0, scale: [1, 0.55, 1.15], jitter: 0 });
      if (color === VP.peach) k.s.ball(0.012, px, h + 0.1, pz + 0.04, VP.peachLight, { detail: 0, jitter: 0 });
    }
  }
  k.c.box(1.1, h + 0.1, 0.55, 0, (h + 0.1) / 2, 0);
}

/** A shoulder pole (扁担) with two lidded wooden buckets set down on the ground. */
export function poleBuckets(k: Kit, color: ColorLike = '#a0703f'): void {
  for (const x of [-0.42, 0.42]) {
    k.s.cyl(0.17, 0.32, x, 0, 0, color, { seg: 9, rTop: 0.18 });
    k.s.cyl(0.18, 0.02, x, 0.32, 0, shade(color, -0.2), { seg: 9 });
    k.s.cyl(0.19, 0.03, x, 0.1, 0, CS.lacquer, { seg: 9 });
    k.s.rod(x - 0.14, 0.32, 0, x, 0.62, 0, 0.007, C.rope, { seg: 3, jitter: 0 });
    k.s.rod(x + 0.14, 0.32, 0, x, 0.62, 0, 0.007, C.rope, { seg: 3, jitter: 0 });
  }
  k.s.rod(-0.6, 0.6, 0.02, 0.6, 0.64, -0.02, 0.022, VP.bamboo, { seg: 4, jitter: 0, noFooting: true });
  k.c.box(1.2, 0.4, 0.4, 0, 0.2, 0);
}

/** 土地庙: a tiny earth-god shrine with its own swallowtail roof, red altar glow. */
export function shrine(k: Kit): void {
  k.s.box(1.1, 0.25, 0.9, 0, 0.125, -0.45, CS.granite, { jitter: 0 });
  k.s.box(1.0, 0.95, 0.8, 0, 0.72, -0.5, CS.plaster, { jitter: 0.01 });
  k.s.box(0.5, 0.6, 0.06, 0, 0.6, -0.08, CS.lacquer, { jitter: 0 });
  k.d.box(0.42, 0.5, 0.02, 0, 0.6, -0.05, '#c8402f', { glow: GLOW.temple, jitter: 0 });
  k.d.ball(0.06, 0, 0.55, -0.02, '#f2c94c', { glow: GLOW.temple, detail: 0, jitter: 0 });
  // roof: tiles and upswept ridge
  const slope = 0.42;
  for (const s of [-1, 1]) k.s.box(1.3, 0.05, 0.62, 0, 1.33, -0.5 + s * 0.25, CS.tile, { rot: [-s * slope, 0, 0], jitter: 0 });
  k.s.box(1.32, 0.09, 0.12, 0, 1.47, -0.5, CS.tileDark, { jitter: 0 });
  for (const s of [-1, 1]) k.s.box(0.24, 0.06, 0.08, s * 0.72, 1.55, -0.5, CS.tileDark, { rot: [0, 0, s * 0.6], jitter: 0 });
  k.d.ball(0.05, 0, 1.57, -0.5, CS.red, { detail: 0, jitter: 0 });
  k.d.box(0.3, 0.05, 0.01, 0, 1.25, -0.09, CS.yellow, { jitter: 0 });
  addHalo(k.p(0, 0.6, 0.05), 0.5, GLOW.temple);
  k.c.box(1.1, 1.5, 0.9, 0, 0.75, -0.45);
}

/** Censer fallback: a bronze tripod bowl on a low stone, incense sticks. */
export function censerFallback(k: Kit): void {
  k.s.box(0.36, 0.12, 0.36, 0, 0.06, 0, CS.granite, { jitter: 0 });
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2;
    k.s.rod(Math.cos(a) * 0.12, 0.12, Math.sin(a) * 0.12, Math.cos(a) * 0.1, 0.24, Math.sin(a) * 0.1, 0.02, '#7a5a2a', { seg: 3, jitter: 0, noFooting: true });
  }
  k.s.ball(0.16, 0, 0.32, 0, '#8a6a2e', { detail: 1, scale: [1, 0.7, 1], jitter: 0 });
  for (const s of [-1, 1]) k.s.box(0.03, 0.1, 0.06, s * 0.13, 0.46, 0, '#8a6a2e', { jitter: 0 });
  for (let i = 0; i < 3; i++) k.s.rod(-0.04 + i * 0.04, 0.4, 0, -0.04 + i * 0.05, 0.62, 0.01, 0.008, CS.red, { seg: 3, jitter: 0, noFooting: true });
}

/** Laundry on a bamboo pole across two X-shaped stands. */
export function bambooLaundry(k: Kit, span = 2.0, colors: ColorLike[] = ['#3c6fb4', '#e8dcc0', '#c94f5a', '#f2c94c']): void {
  const h = 1.55;
  for (const x of [-span / 2, span / 2]) {
    k.s.rod(x, 0, -0.25, x, h + 0.08, 0.04, 0.02, VP.bambooDark, { seg: 4, jitter: 0 });
    k.s.rod(x, 0, 0.25, x, h + 0.08, -0.04, 0.02, VP.bambooDark, { seg: 4, jitter: 0 });
  }
  k.s.rod(-span / 2 - 0.15, h, 0, span / 2 + 0.15, h, 0, 0.02, VP.bamboo, { seg: 4, jitter: 0, noFooting: true });
  const n = colors.length;
  for (let i = 0; i < n; i++) {
    const x = -span / 2 + (i + 0.5) * span / n;
    k.f.box(span / n - 0.08, 0.5 + (i % 2) * 0.15, 0.015, x, h - 0.28 - (i % 2) * 0.07, 0, colors[i], { sway: 0.5, swayHeight: 1.6, jitter: 0 });
  }
}

/** A chalk ring on the ground (for the stick drill) with four glowing hint marks, as a
 * Part so it can be hidden. Returns the part. */
export function chalkRing(ctx: Ctx, k: Kit, radius = 0.7): Part {
  const root = frameRoot(ctx, k.frame);
  const part = new Part(ctx, root, k.frame, new Vector3(), 77);
  const n = Math.max(18, Math.round(radius * 26));
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2;
    part.kit.s.box(radius * 2 * Math.PI / n + 0.03, 0.008, 0.045, Math.cos(a) * radius, 0.02, Math.sin(a) * radius, VP.chalk, { rot: [0, -a + Math.PI / 2, 0], jitter: 0, noFooting: true });
  }
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2 + 0.4;
    part.kit.d.box(0.12, 0.01, 0.12, Math.cos(a) * radius * 0.5, 0.025, Math.sin(a) * radius * 0.5, '#f0d48a', { glow: GLOW.hint, jitter: 0, noFooting: true });
  }
  part.mount();
  return part;
}
