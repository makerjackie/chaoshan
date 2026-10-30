import { Vector3 } from 'three';
import type { Ctx, Kit } from './context';
import { frameRoot, Part } from './context';
import { mix, shade, type ColorLike } from './kit';
import { C } from './palette';
import { GLOW } from './materials';
import { sign } from './signs';
import { addHalo } from './halos';
import { subDir } from './layout';
import { Puffs } from './puffs';
import { placeModel } from './models';
import { CS, gableEnd, goldPanel, lantern, stoneLion, tiledRoof } from './cskit';

/** 老爷宫: the village god temple on its stone square west of granny's house. The temple
 * faces east toward the village with a swallowtail roof and mosaic dragons; a bronze
 * incense burner smokes in front; across the square a bamboo opera stage (戏台) is set
 * up for the parade night; on the north side the great banyan, the village's living
 * room, with two old men brewing tea on a stone table and a little red pompom caught
 * in its low branch. On 'parade:start' the gods' sedan, silk banners and five-point
 * flags appear on the square.
 * Frame: origin in the middle of the square (lat 8, lon −58), +Z east toward the
 * village road, +X north. */

const ZONE = 'temple';
const SLAB = '#cfc8b8', SLAB_ALT = '#c2bbab';
const BAMBOO = '#c9a75e', BAMBOO_DARK = '#a8873f';
const BRONZE = '#7a6235', BRONZE_DARK = '#5a4728';
const TEMPLE_RED = '#a8352a';
const BARK = '#7d6a55', BARK_DARK = '#655544';
const BANYAN = ['#3f6b3d', '#4f7a45', '#5f8c4e', '#6b9a57'];

// ---------------------------------------------------------------------------- temple

/** Pearl and two mosaic dragons on the main ridge (stand-in for the 'ridgedragon' model). */
function ridgeDragons(k: Kit, len: number): void {
  k.d.ball(0.12, 0, 0.32, 0, CS.red, { detail: 1, jitter: 0 });
  for (let q = 0; q < 5; q++) k.d.cone(0.03, 0.14, Math.cos(q * 1.26) * 0.06, 0.4, Math.sin(q * 1.26) * 0.06, CS.yellow, { seg: 4, jitter: 0, rot: [Math.sin(q * 1.26) * 0.5, 0, -Math.cos(q * 1.26) * 0.5] });
  for (const s of [-1, 1]) {
    const head = 0.3, tail = len / 2 - 0.2;
    const at = (t: number) => [s * (head + (tail - head) * t), 0.24 + 0.14 * Math.sin(t * Math.PI * 3.2 + 0.4)] as const;
    const segs = 14;
    for (let i = 0; i < segs; i++) {
      const [x0, y0] = at(i / segs), [x1, y1] = at((i + 1) / segs);
      const r = 0.075 * (1 - 0.55 * i / segs);
      k.d.rod(x0, y0, 0, x1, y1, 0, r, i % 2 ? CS.green : shade(CS.green, 0.14), { seg: 6, jitter: 0 });
      k.d.rod(x0, y0 - r * 0.6, 0.012, x1, y1 - r * 0.6, 0.012, r * 0.45, CS.yellow, { seg: 4, jitter: 0 });
      if (i % 2 === 0) k.d.cone(0.03, 0.1, x0, y0 + r, 0, i % 4 ? CS.blue : CS.red, { seg: 3, jitter: 0 });
    }
    // head, mane, horns, whiskers, and two clawed legs
    k.d.box(0.2, 0.15, 0.15, s * (head - 0.08), 0.3, 0, CS.green, { jitter: 0 });
    k.d.box(0.12, 0.06, 0.14, s * (head - 0.2), 0.26, 0, CS.red, { jitter: 0 });
    for (const z of [-0.06, 0.06]) {
      k.d.ball(0.035, s * (head - 0.12), 0.37, z, CS.white, { detail: 0, jitter: 0 });
      k.d.rod(s * (head - 0.02), 0.36, z, s * (head + 0.1), 0.56, z * 1.5, 0.016, CS.yellow, { seg: 3, jitter: 0 });
      k.d.rod(s * (head - 0.24), 0.26, z, s * (head - 0.42), 0.2, z * 3, 0.008, CS.white, { seg: 3, jitter: 0 });
    }
    for (let m = 0; m < 4; m++) k.d.cone(0.045, 0.16, s * (head + 0.02 + m * 0.05), 0.4, 0, m % 2 ? CS.blue : CS.yellow, { seg: 3, jitter: 0, rot: [0, 0, -s * 0.6] });
    for (const t of [0.25, 0.6]) {
      const [x, y] = at(t);
      k.d.rod(x, y, 0.05, x - s * 0.06, y - 0.2, 0.08, 0.02, CS.green, { seg: 3, jitter: 0 });
      k.d.ball(0.03, x - s * 0.06, y - 0.21, 0.08, CS.yellow, { detail: 0, jitter: 0 });
    }
  }
}

/** Painted mural panel (blue sky, green hills, a red figure) set into a wall. */
function mural(k: Kit, w: number, h: number, x: number, y: number, z: number): void {
  k.s.box(w, h, 0.03, x, y, z, '#9fc3cf', { jitter: 0 });
  k.s.box(w * 0.98, h * 0.35, 0.034, x, y - h * 0.3, z + 0.002, '#7fae7f', { jitter: 0 });
  k.s.box(w * 0.18, h * 0.42, 0.036, x - w * 0.18, y - h * 0.05, z + 0.004, CS.red, { jitter: 0 });
  k.s.ball(w * 0.06, x - w * 0.18, y + h * 0.22, z + 0.006, '#e6b07a', { detail: 0, scale: [1, 1, 0.3], jitter: 0 });
  k.s.box(w * 0.14, h * 0.36, 0.036, x + w * 0.2, y - h * 0.08, z + 0.004, CS.blue, { jitter: 0 });
  k.s.ball(w * 0.05, x + w * 0.2, y + h * 0.16, z + 0.006, '#e6b07a', { detail: 0, scale: [1, 1, 0.3], jitter: 0 });
  k.s.frame(w + 0.06, h + 0.06, 0.04, 0.04, x, y, z, CS.gold);
}

/** The temple: front face at local z = 0, hall reaching back to z = −3.4, facing +Z. */
function templeHall(ctx: Ctx, k: Kit): void {
  const W = 4.4, D = 3.4, P = 0.38, H = 2.25, porch = 0.85;
  // stone platform and three steps
  k.s.block(-W / 2 - 0.15, -0.6, -D - 0.1, W / 2 + 0.15, P, 0.35, CS.granite, { jitter: 0.01 });
  for (let i = 0; i < 3; i++) {
    const h = P * (3 - i) / 3;
    k.s.block(-1.0, -0.4, 0.35 + i * 0.2, 1.0, h, 0.55 + i * 0.2, i % 2 ? CS.graniteDark : CS.granite, { jitter: 0 });
  }
  k.c.block(-W / 2 - 0.15, -0.6, -D - 0.1, W / 2 + 0.15, P, 0.35);
  for (let i = 0; i < 3; i++) k.c.block(-1.0, -0.4, 0.35 + i * 0.2, 1.0, P * (3 - i) / 3, 0.55 + i * 0.2);
  const g = k.at(0, P, 0);
  // hall walls behind the open porch
  g.s.box(W, H, D - porch, 0, H / 2, -porch - (D - porch) / 2, CS.plaster, { jitter: 0.01 });
  g.s.box(W + 0.01, 0.5, D - porch + 0.01, 0, 0.25, -porch - (D - porch) / 2, CS.granite, { jitter: 0 });
  // porch side walls (the gable ends come down to the front)
  for (const s of [-1, 1]) {
    g.s.box(0.2, H, porch, s * (W / 2 - 0.1), H / 2, -porch / 2, CS.plaster, { jitter: 0 });
    g.s.box(0.21, 0.5, porch + 0.01, s * (W / 2 - 0.1), 0.25, -porch / 2, CS.granite, { jitter: 0 });
    mural(g.at(s * (W / 2 - 0.21), 0, -porch / 2, -s * Math.PI / 2), porch * 0.7, 0.8, 0, 1.35, 0);
  }
  // front wall: an open central doorway (the altar glows inside), two side doors kept shut
  const fz = -porch;
  for (const [x0, x1] of [[-W / 2, -0.62], [0.62, W / 2]]) g.s.box(x1 - x0, H, 0.16, (x0 + x1) / 2, H / 2, fz, TEMPLE_RED, { jitter: 0 });
  g.s.box(1.24, H - 1.7, 0.16, 0, 1.7 + (H - 1.7) / 2, fz, TEMPLE_RED, { jitter: 0 });
  g.s.frame(1.38, 1.82, 0.12, 0.1, 0, 0.91, fz + 0.06, CS.granite);
  // the dark interior, an altar table with red cloth, candles and incense, a closed curtain behind
  g.s.box(1.24, 1.7, 0.05, 0, 0.85, fz - 0.9, '#2a1d18', { jitter: 0 });
  for (const s of [-1, 1]) g.s.box(0.05, 1.7, 0.9, s * 0.62, 0.85, fz - 0.45, '#3a2a22', { jitter: 0 });
  g.s.box(1.24, 0.05, 0.9, 0, 1.72, fz - 0.45, '#2a1d18', { jitter: 0 });
  g.s.box(1.0, 1.2, 0.03, 0, 1.0, fz - 0.86, '#9a2a22', { jitter: 0 });
  for (let i = 0; i < 6; i++) g.s.box(0.012, 1.15, 0.035, -0.42 + i * 0.17, 1.0, fz - 0.85, '#7d2019', { jitter: 0 });
  g.s.box(0.9, 0.5, 0.36, 0, 0.25, fz - 0.55, CS.lacquer, { jitter: 0 });
  g.s.box(0.92, 0.3, 0.37, 0, 0.32, fz - 0.55, CS.red, { jitter: 0 });
  goldPanel(g, 0.8, 0.14, 0, 0.42, fz - 0.36);
  for (const s of [-1, 1]) {
    g.s.cyl(0.03, 0.18, s * 0.3, 0.5, fz - 0.55, CS.red, { seg: 6, jitter: 0, noFooting: true });
    g.d.cone(0.025, 0.06, s * 0.3, 0.69, fz - 0.55, '#ffd27a', { seg: 5, glow: GLOW.temple, jitter: 0 });
  }
  g.s.cyl(0.07, 0.07, 0, 0.5, fz - 0.55, BRONZE, { seg: 8, jitter: 0, noFooting: true });
  for (let i = 0; i < 3; i++) g.s.rod(-0.03 + i * 0.03, 0.56, fz - 0.55, -0.04 + i * 0.04, 0.78, fz - 0.55, 0.006, CS.red, { seg: 3, jitter: 0, noFooting: true });
  g.d.ball(0.16, 0, 1.45, fz - 0.4, CS.lantern, { glow: GLOW.temple, detail: 1, scale: [1, 0.85, 1], jitter: 0 });
  addHalo(g.p(0, 0.8, fz - 0.3), 0.8, GLOW.temple);
  // side doors: painted leaves with gold studs
  for (const s of [-1, 1]) {
    const x = s * 1.45;
    g.s.box(0.8, 1.45, 0.04, x, 0.73, fz + 0.09, CS.doorRed, { jitter: 0 });
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) g.d.ball(0.022, x - 0.2 + c * 0.2, 0.3 + r * 0.3, fz + 0.12, CS.goldBright, { detail: 0, jitter: 0 });
    g.s.frame(0.92, 1.55, 0.06, 0.06, x, 0.78, fz + 0.09, CS.granite);
  }
  // carved gold friezes and the name board under the eaves
  goldPanel(g, 3.9, 0.3, 0, H - 0.12, fz + 0.1);
  g.s.box(1.3, 0.42, 0.06, 0, H - 0.58, fz + 0.12, CS.lacquer, { jitter: 0 });
  g.s.frame(1.38, 0.5, 0.06, 0.05, 0, H - 0.58, fz + 0.13, CS.gold);
  sign(g, '老爷宫', 1.16, 0.34, 0, H - 0.58, fz + 0.16, { bg: CS.lacquer, fg: CS.goldBright, font: 'kai', weight: 900 });
  // porch: four red columns on granite bases, couplets on the middle two
  const colZ = -0.12;
  for (const x of [-1.75, -0.65, 0.65, 1.75]) {
    g.s.cyl(0.13, 0.14, x, 0, colZ, CS.granite, { seg: 8, jitter: 0 });
    g.s.cyl(0.1, H - 0.13, x, 0.12, colZ, TEMPLE_RED, { seg: 8, jitter: 0 });
    g.s.box(0.3, 0.12, 0.3, x, H - 0.06, colZ, CS.gold, { jitter: 0 });
    g.c.cyl(0.13, H, x, 0, colZ, undefined, { seg: 6 });
  }
  for (const [x, text] of [[-0.65, '风调雨顺'], [0.65, '国泰民安']] as const) {
    g.s.box(0.16, 1.15, 0.02, x, 1.2, colZ + 0.11, CS.couplet, { jitter: 0 });
    sign(g, text, 0.14, 1.08, x, 1.2, colZ + 0.125, { bg: CS.couplet, fg: CS.coupletInk, font: 'kai', vertical: true, weight: 800 });
  }
  // beam across the porch with hanging lanterns
  g.s.box(W - 0.2, 0.16, 0.18, 0, H + 0.02, colZ, CS.lacquer, { jitter: 0 });
  for (const x of [-1.2, 1.2]) lantern(g, x, H - 0.06, colZ + 0.02, 0.17, 0.12);
  // the swallowtail roof (the ridge dragons are a separate model) and the gable ends
  tiledRoof(g, W, D, H + 0.08, 1.05, 0, -D / 2, { swallow: true, mosaic: 1, overhang: 0.3 });
  for (const s of [-1, 1]) gableEnd(g.at(s * (W / 2 + 0.03), 0, -D / 2, s * Math.PI / 2), 'fire', D + 0.4, H + 0.08, 1.05, 0.1, 0, 0, CS.plaster);
  // mosaic flower bands along the eave fronts of the gable walls
  placeModel(ctx, 'ridgedragon', g, { y: H + 0.08 + 1.05 + 0.16, z: -D / 2, height: 0.75, fallback: d => ridgeDragons(d, W + 0.4) });
  // the hall collider
  k.c.block(-W / 2, P, -D, W / 2, P + H + 1.2, -porch - 0.05);
  for (const s of [-1, 1]) k.c.block(s > 0 ? W / 2 - 0.2 : -W / 2, P, -porch, s > 0 ? W / 2 : -W / 2 + 0.2, P + H, 0);
}

/** A bronze three-legged incense burner with ears and thick red sticks (stand-in for 'censer'). */
function censer(k: Kit): void {
  k.s.box(0.8, 0.2, 0.8, 0, 0.1, 0, CS.granite, { jitter: 0 });
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 + 0.5;
    k.s.taper(Math.cos(a) * 0.22, 0.2, Math.sin(a) * 0.22, Math.cos(a) * 0.26, 0.42, Math.sin(a) * 0.26, 0.05, 0.07, BRONZE_DARK, { seg: 5, noFooting: true });
  }
  k.s.cyl(0.36, 0.38, 0, 0.38, 0, BRONZE, { seg: 12, rTop: 0.4, jitter: 0, noFooting: true });
  k.s.cyl(0.42, 0.06, 0, 0.74, 0, BRONZE_DARK, { seg: 12, jitter: 0, noFooting: true });
  k.s.cyl(0.38, 0.04, 0, 0.78, 0, '#7a6e60', { seg: 12, jitter: 0, noFooting: true });
  for (const s of [-1, 1]) k.s.box(0.08, 0.22, 0.1, s * 0.36, 0.9, 0, BRONZE, { jitter: 0 });
  k.s.box(0.5, 0.06, 0.012, 0, 0.55, 0.39, CS.gold, { jitter: 0 });
  for (let i = 0; i < 7; i++) {
    const a = i * 2.3, r = 0.08 + (i % 3) * 0.07;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    k.s.rod(x, 0.78, z, x * 1.3, 1.2 + (i % 2) * 0.12, z * 1.3, 0.018, CS.red, { seg: 3, jitter: 0, noFooting: true });
    k.d.ball(0.022, x * 1.3, 1.21 + (i % 2) * 0.12, z * 1.3, '#ff9a4a', { glow: GLOW.temple, detail: 0, jitter: 0 });
  }
}

// --------------------------------------------------------------------- opera stage

/** 戏台: a bamboo-and-plank opera stage, front at local z = 0 facing +Z, 3.8 wide, 2.2 deep. */
function operaStage(k: Kit): void {
  const W = 3.8, D = 2.2, P = 0.85, TOP = 3.25;
  // plank floor on bamboo legs, a red skirt with a yellow hem
  k.s.box(W, 0.1, D, 0, P - 0.05, -D / 2, C.plank, { jitter: 0.01 });
  for (let i = 0; i < 9; i++) k.s.box(0.02, 0.012, D, -W / 2 + (i + 0.5) * W / 9, P + 0.005, -D / 2, shade(C.plank, -0.12), { jitter: 0 });
  k.s.box(W, P - 0.1, 0.03, 0, (P - 0.1) / 2, 0.0, '#b8342a', { jitter: 0 });
  k.s.box(W, 0.12, 0.035, 0, P - 0.16, 0.005, CS.yellow, { jitter: 0 });
  for (let i = 0; i < 12; i++) k.s.box(0.02, P - 0.25, 0.034, -W / 2 + (i + 0.5) * W / 12, (P - 0.25) / 2, 0.004, '#9e2a22', { jitter: 0 });
  for (const s of [-1, 1]) k.s.box(0.03, P - 0.1, D, s * W / 2, (P - 0.1) / 2, -D / 2, '#9e2a22', { jitter: 0 });
  k.c.block(-W / 2, -0.3, -D, W / 2, P, 0);
  // bamboo frame: corner and middle poles, cross bars
  const poles: [number, number][] = [[-W / 2, 0], [W / 2, 0], [-W / 2, -D], [W / 2, -D], [-W / 6, 0], [W / 6, 0]];
  for (const [x, z] of poles) {
    k.s.cyl(0.05, TOP, x, 0, z, BAMBOO, { seg: 6, jitter: 0 });
    for (let j = 1; j < 5; j++) k.s.cyl(0.056, 0.03, x, j * TOP / 5, z, BAMBOO_DARK, { seg: 6, jitter: 0, noFooting: true });
    k.c.cyl(0.06, TOP, x, 0, z, undefined, { seg: 5 });
  }
  k.s.rod(-W / 2, TOP - 0.1, 0, W / 2, TOP - 0.1, 0, 0.04, BAMBOO, { seg: 5, jitter: 0 });
  for (const x of [-W / 2, W / 2]) k.s.rod(x, TOP - 0.1, 0, x, TOP - 0.1, -D, 0.04, BAMBOO, { seg: 5, jitter: 0 });
  // canvas roof: a shallow gable of striped tarp
  const half = D / 2 + 0.2, rise = 0.55, slope = Math.atan2(rise, half);
  for (const s of [-1, 1]) {
    k.s.box(W + 0.3, 0.05, Math.hypot(half, rise), 0, TOP + rise / 2, -D / 2 + s * half / 2, s > 0 ? '#2f6f9e' : shade('#2f6f9e', -0.06), { rot: [s * slope, 0, 0], jitter: 0 });
    for (let i = 0; i < 6; i++) k.s.box(0.18, 0.055, Math.hypot(half, rise), -W / 2 + 0.2 + i * 0.68, TOP + rise / 2 + 0.012, -D / 2 + s * half / 2, CS.white, { rot: [s * slope, 0, 0], jitter: 0 });
  }
  // backdrop: painted sea and clouds, two curtained doors (出将 / 入相)
  const bz = -D + 0.08;
  k.s.box(W - 0.1, TOP - P, 0.06, 0, P + (TOP - P) / 2, bz, '#3f6f9e', { jitter: 0 });
  k.s.box(W - 0.12, 0.7, 0.065, 0, P + 0.5, bz + 0.002, '#4f8fb0', { jitter: 0 });
  for (let i = 0; i < 5; i++) k.s.ball(0.28, -1.4 + i * 0.7, P + 1.75 + (i % 2) * 0.15, bz + 0.04, CS.white, { detail: 0, scale: [1.4, 0.5, 0.1], jitter: 0 });
  k.s.ball(0.32, 0.95, P + 1.95, bz + 0.05, '#e8a33c', { detail: 1, scale: [1, 1, 0.1], jitter: 0 });
  goldPanel(k, 1.0, 0.36, 0, P + 1.05, bz + 0.05);
  for (const [s, text, color] of [[-1, '出将', CS.red], [1, '入相', CS.green]] as const) {
    const x = s * 1.25;
    k.s.box(0.6, 1.3, 0.04, x, P + 0.65, bz + 0.05, color, { jitter: 0 });
    for (let i = 0; i < 4; i++) k.s.box(0.015, 1.25, 0.05, x - 0.22 + i * 0.15, P + 0.65, bz + 0.06, shade(color, -0.15), { jitter: 0 });
    k.s.box(0.62, 0.22, 0.05, x, P + 1.42, bz + 0.06, CS.lacquer, { jitter: 0 });
    sign(k, text, 0.56, 0.18, x, P + 1.42, bz + 0.09, { bg: CS.lacquer, fg: CS.goldBright, font: 'kai', weight: 800 });
  }
  // the troupe's big front board and a scalloped valance with pompoms
  k.s.box(W + 0.2, 0.62, 0.08, 0, TOP + 0.1, 0.06, '#b8342a', { jitter: 0 });
  k.s.frame(W + 0.28, 0.7, 0.07, 0.06, 0, TOP + 0.1, 0.07, CS.goldBright);
  sign(k, '正顺潮剧团', 2.6, 0.48, 0, TOP + 0.1, 0.115, { bg: '#b8342a', fg: CS.goldBright, font: 'kai', weight: 900 });
  for (let i = 0; i < 14; i++) {
    const x = -W / 2 + (i + 0.5) * W / 14;
    k.s.ball(0.12, x, TOP - 0.36, 0.06, i % 2 ? CS.yellow : CS.red, { detail: 0, scale: [1, 0.55, 0.3], jitter: 0 });
    k.s.ball(0.04, x, TOP - 0.5, 0.07, i % 3 ? CS.green : CS.blue, { detail: 0, jitter: 0 });
  }
  // side wings: gathered curtains
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.s.box(0.08, TOP - P - 0.4, 0.06, s * (W / 2 - 0.12 - i * 0.07), P + (TOP - P - 0.4) / 2 + 0.2, -0.05 - i * 0.02, i % 2 ? '#c8402f' : '#d9a03a', { jitter: 0 });
  // one table, two chairs (一桌二椅), red-clothed
  k.s.box(0.7, 0.5, 0.4, 0, P + 0.25, -1.2, CS.red, { jitter: 0 });
  k.s.box(0.72, 0.05, 0.42, 0, P + 0.52, -1.2, CS.lacquer, { jitter: 0 });
  for (const s of [-1, 1]) {
    k.s.box(0.32, 0.38, 0.3, s * 0.65, P + 0.19, -1.3, CS.red, { jitter: 0 });
    k.s.box(0.32, 0.45, 0.05, s * 0.65, P + 0.6, -1.44, CS.lacquer, { jitter: 0 });
  }
  // footlights along the front edge and two loudspeakers on stands
  for (let i = 0; i < 7; i++) {
    const x = -W / 2 + 0.35 + i * (W - 0.7) / 6;
    k.s.box(0.16, 0.08, 0.1, x, P + 0.04, -0.08, C.iron, { jitter: 0 });
    k.d.box(0.12, 0.05, 0.02, x, P + 0.06, -0.13, '#fff2c0', { glow: GLOW.stage, jitter: 0 });
  }
  addHalo(k.p(0, P + 0.4, -0.3), 1.6, GLOW.stage);
  for (const s of [-1, 1]) {
    k.s.rod(s * (W / 2 + 0.35), 0, 0.2, s * (W / 2 + 0.35), 1.6, 0.2, 0.025, C.iron, { seg: 4 });
    k.s.box(0.3, 0.42, 0.26, s * (W / 2 + 0.35), 1.8, 0.2, '#2a2c3a', { jitter: 0 });
    k.s.cyl(0.09, 0.02, s * (W / 2 + 0.35), 1.82, 0.33, '#55596a', { rot: [Math.PI / 2, 0, 0], seg: 8, jitter: 0, noFooting: true });
  }
  // wooden steps up the right side
  for (let i = 0; i < 4; i++) {
    const h = P * (i + 1) / 4;
    k.s.box(0.55, 0.06, 0.24, W / 2 + 0.33, h - 0.03, -0.4 - (3 - i) * 0.22, C.woodLight, { jitter: 0.02 });
  }
  for (const z of [-0.4, -1.1]) k.s.rod(W / 2 + 0.6, 0, z, W / 2 + 0.6, P + 0.05, z, 0.03, BAMBOO_DARK, { seg: 4 });
}

// ------------------------------------------------------------------------- banyan

/** 大榕树: a huge banyan with buttress roots, wide limbs, hanging aerial roots and a
 * spreading crown; a red cloth round the trunk and a little shrine at its foot.
 * Returns the tip of the low branch reaching toward `reach` (local x, z). */
function banyan(k: Kit, r: () => number, reach: [number, number, number]): void {
  // trunk: a cluster of fused stems
  const stems: [number, number, number][] = [[0, 0, 0.36], [0.22, 0.1, 0.26], [-0.18, 0.16, 0.24], [0.05, -0.24, 0.25]];
  for (const [x, z, rr] of stems) k.s.taper(x, -0.1, z, x * 0.5, 2.0, z * 0.5, rr, rr * 0.7, BARK, { seg: 7 });
  // buttress roots flowing out over the ground
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2 + r() * 0.4;
    const len = 0.7 + r() * 0.5;
    k.s.taper(Math.cos(a) * 0.2, 0.5, Math.sin(a) * 0.2, Math.cos(a) * len, -0.05, Math.sin(a) * len, 0.16, 0.05, BARK_DARK, { seg: 5 });
  }
  // the red cloth tied round the trunk
  k.s.cyl(0.47, 0.2, 0, 1.0, 0, '#c8302a', { seg: 10, jitter: 0, noFooting: true });
  k.s.box(0.08, 0.5, 0.02, 0.45, 0.8, 0.12, '#c8302a', { rot: [0, 0.3, 0.1], jitter: 0 });
  // limbs: wide and nearly horizontal, aerial roots dropping from them
  const limbs = 7;
  const tips: [number, number, number][] = [];
  for (let i = 0; i < limbs; i++) {
    const a = i / limbs * Math.PI * 2 + 0.3 + r() * 0.3;
    const len = 1.9 + r() * 0.7;
    const end: [number, number, number] = [Math.cos(a) * len, 2.35 + r() * 0.5, Math.sin(a) * len];
    const mid: [number, number, number] = [Math.cos(a) * len * 0.5, 2.1 + r() * 0.2, Math.sin(a) * len * 0.5];
    k.s.taper(0, 1.7, 0, mid[0], mid[1], mid[2], 0.2, 0.14, BARK, { seg: 6 });
    k.s.taper(mid[0], mid[1], mid[2], end[0], end[1], end[2], 0.14, 0.06, BARK, { seg: 5 });
    tips.push(end);
    // aerial roots: thin strands, a few rooted into new pillar trunks
    for (let j = 0; j < 4; j++) {
      const t = 0.35 + j * 0.17;
      const x = mid[0] + (end[0] - mid[0]) * t * 1.2, z = mid[2] + (end[2] - mid[2]) * t * 1.2;
      const y = mid[1] + (end[1] - mid[1]) * t;
      const rooted = (i + j) % 5 === 0;
      const yb = rooted ? k.groundY(x, z) - 0.05 : y - 0.8 - r() * 0.8;
      k.s.rod(x, y, z, x + (r() - 0.5) * 0.06, yb, z + (r() - 0.5) * 0.06, rooted ? 0.06 : 0.014, rooted ? BARK : BARK_DARK, { seg: 4, jitter: 0, noFooting: !rooted });
    }
  }
  // the low branch toward the pompom
  k.s.taper(0, 1.55, 0, reach[0] * 0.55, reach[1] + 0.05, reach[2] * 0.55, 0.16, 0.1, BARK, { seg: 6 });
  k.s.taper(reach[0] * 0.55, reach[1] + 0.05, reach[2] * 0.55, reach[0], reach[1] + 0.02, reach[2], 0.1, 0.04, BARK, { seg: 5 });
  for (let j = 0; j < 3; j++) k.f.ball(0.32, reach[0] * (0.6 + j * 0.18), reach[1] + 0.32, reach[2] * (0.6 + j * 0.18), BANYAN[j % 4], { sway: 0.4, swayHeight: 3.5, detail: 0, scale: [1.2, 0.7, 1.2] });
  // crown: flattened clumps, dark below, sunlit on top
  const sway = { sway: 0.35, swayHeight: 4.2 };
  k.f.ball(1.9, 0, 3.0, 0, BANYAN[0], { ...sway, detail: 1, scale: [1.3, 0.48, 1.3] });
  for (const [x, y, z] of tips) {
    k.f.ball(0.9 + r() * 0.3, x * 0.95, y + 0.4, z * 0.95, BANYAN[1], { ...sway, detail: 1, scale: [1.2, 0.62, 1.2], rot: [0, r() * 3, 0] });
    k.f.ball(0.6, x * 0.7, y + 0.85, z * 0.7, BANYAN[2], { ...sway, detail: 0, scale: [1.2, 0.7, 1.2], rot: [0, r() * 3, 0] });
  }
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + 0.5;
    k.f.ball(0.75, Math.cos(a) * 1.0, 3.55 + r() * 0.25, Math.sin(a) * 1.0, i % 2 ? BANYAN[3] : BANYAN[2], { ...sway, detail: 0, scale: [1.25, 0.6, 1.25], rot: [0, r() * 3, 0] });
  }
  k.f.ball(0.8, 0, 3.9, 0, mix(BANYAN[3], '#e8f0a0', 0.15), { ...sway, detail: 0, scale: [1.3, 0.55, 1.3] });
  k.c.cyl(0.55, 2.2, 0, 0, 0, undefined, { seg: 8 });
  // the tree god's little shrine (伯公) at the foot, a red paper on it and an incense cup
  const sh = k.at(0.2, 0, 0.72, 0.3);
  sh.s.box(0.36, 0.34, 0.24, 0, 0.17, 0, CS.granite, { jitter: 0 });
  sh.s.box(0.42, 0.06, 0.3, 0, 0.37, 0, CS.tileDark, { jitter: 0 });
  sh.s.box(0.16, 0.18, 0.01, 0, 0.18, 0.125, CS.red, { jitter: 0 });
  sh.s.cyl(0.05, 0.05, 0, 0, 0.2, BRONZE, { seg: 6, jitter: 0 });
  sh.s.rod(0, 0.05, 0.2, 0.01, 0.22, 0.2, 0.006, CS.red, { seg: 3, jitter: 0 });
}

/** Round stone tea table with a tray: a clay teapot, three tiny cups, a red clay stove. */
function teaTable(k: Kit): void {
  k.s.cyl(0.12, 0.42, 0, 0, 0, CS.graniteDark, { seg: 8, jitter: 0 });
  k.s.cyl(0.36, 0.08, 0, 0.42, 0, CS.granite, { seg: 10, jitter: 0 });
  k.s.box(0.32, 0.04, 0.22, 0, 0.52, 0, CS.lacquer, { jitter: 0 });
  k.s.ball(0.05, -0.06, 0.58, 0, '#8f3b2a', { detail: 0, scale: [1, 0.8, 1], jitter: 0 });
  k.s.rod(-0.01, 0.58, 0, 0.03, 0.62, 0, 0.01, '#8f3b2a', { seg: 3, jitter: 0 });
  for (let i = 0; i < 3; i++) k.s.cyl(0.02, 0.025, 0.05 + i * 0.045, 0.54, 0.05, CS.white, { seg: 6, jitter: 0, noFooting: true });
  k.s.cyl(0.08, 0.16, 0.27, 0, 0.18, '#8f3b2a', { seg: 8, jitter: 0 });
  k.d.box(0.05, 0.03, 0.01, 0.27, 0.06, 0.26, '#ff8a3a', { glow: GLOW.stove, jitter: 0 });
  k.s.cyl(0.06, 0.08, 0.27, 0.16, 0.18, '#3a3330', { seg: 8, jitter: 0, noFooting: true });
  k.c.cyl(0.36, 0.5, 0, 0, 0, undefined, { seg: 8 });
}

function stoneStool(k: Kit): void {
  k.s.cyl(0.16, 0.32, 0, 0, 0, CS.granite, { seg: 8, rTop: 0.14, jitter: 0 });
  k.c.cyl(0.16, 0.32, 0, 0, 0, undefined, { seg: 6 });
}

function chalkRing(k: Kit, r: number): void {
  const n = 18;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2;
    k.s.box(2 * Math.PI * r / n + 0.01, 0.006, 0.035, Math.cos(a) * r, 0.025, Math.sin(a) * r, C.chalk, { rot: [0, Math.PI / 2 - a, 0], jitter: 0 });
  }
  // two little footprints inside
  for (const s of [-1, 1]) k.s.box(0.07, 0.006, 0.14, s * 0.1, 0.027, 0, C.chalk, { jitter: 0 });
}

// ------------------------------------------------------------------- parade props

/** The gods' sedan chair, curtains closed (stand-in for 'sedan'): 1 unit tall. */
function sedanChair(k: Kit): void {
  const W = 0.62, D = 0.6;
  k.s.box(W, 0.1, D, 0, 0.12, 0, CS.lacquer, { jitter: 0 });
  for (const s of [-1, 1]) for (const z of [-1, 1]) k.s.box(0.06, 0.62, 0.06, s * (W / 2 - 0.03), 0.47, z * (D / 2 - 0.03), CS.red, { jitter: 0 });
  // embroidered curtains all round, the front one drawn closed
  k.s.box(W - 0.08, 0.5, D - 0.08, 0, 0.44, 0, '#b8342a', { jitter: 0 });
  for (let i = 0; i < 5; i++) k.s.box(0.015, 0.48, 0.012, -0.2 + i * 0.1, 0.44, D / 2 - 0.035, CS.goldBright, { jitter: 0 });
  k.s.box(W - 0.06, 0.1, 0.012, 0, 0.64, D / 2 - 0.03, CS.yellow, { jitter: 0 });
  goldPanel(k, W - 0.1, 0.1, 0, 0.18, D / 2);
  // tiered roof with a gourd on top and little balls at the corners
  k.s.box(W + 0.16, 0.06, D + 0.16, 0, 0.8, 0, CS.goldBright, { jitter: 0 });
  k.s.cone(0.5, 0.18, 0, 0.83, 0, CS.red, { seg: 4, rot: [0, Math.PI / 4, 0] });
  k.s.box(W - 0.06, 0.05, D - 0.06, 0, 0.97, 0, CS.gold, { jitter: 0 });
  k.s.cone(0.34, 0.14, 0, 1.0, 0, CS.red, { seg: 4, rot: [0, Math.PI / 4, 0] });
  k.s.ball(0.05, 0, 1.17, 0, CS.goldBright, { detail: 0, jitter: 0 });
  k.s.ball(0.035, 0, 1.24, 0, CS.goldBright, { detail: 0, jitter: 0 });
  for (const s of [-1, 1]) for (const z of [-1, 1]) {
    k.s.ball(0.035, s * (W / 2 + 0.08), 0.76, z * (D / 2 + 0.08), z > 0 ? CS.pink : CS.green, { detail: 0, jitter: 0 });
    k.s.box(0.012, 0.12, 0.012, s * (W / 2 + 0.08), 0.68, z * (D / 2 + 0.08), CS.red, { jitter: 0 });
  }
  // the four carrying poles, long and red
  for (const s of [-1, 1]) for (const o of [0.04, 0.12]) k.s.box(0.035, 0.035, 2.2, s * (W / 2 + o), 0.2, 0, CS.red, { jitter: 0, noFooting: true });
}

/** 标旗: a tall bamboo pole with a long rectangular silk banner, a scalloped top. */
function silkBanner(k: Kit, color: ColorLike, trim: ColorLike, h = 2.6): void {
  k.s.rod(0, 0, 0, 0, h + 0.2, 0, 0.025, BAMBOO, { seg: 4 });
  k.s.box(0.7, 0.03, 0.03, 0.32, h, 0, BAMBOO_DARK, { jitter: 0, noFooting: true });
  k.s.box(0.6, 1.5, 0.015, 0.32, h - 0.78, 0, color, { jitter: 0, noFooting: true });
  k.s.box(0.62, 0.08, 0.02, 0.32, h - 0.06, 0, trim, { jitter: 0, noFooting: true });
  k.s.box(0.4, 1.0, 0.02, 0.32, h - 0.82, 0, mix(color, '#ffffff', 0.25), { jitter: 0, noFooting: true });
  for (let i = 0; i < 4; i++) k.s.box(0.06, 0.18, 0.016, 0.06 + i * 0.17, h - 1.6, 0, trim, { rot: [0, 0, (i - 1.5) * 0.08], jitter: 0, noFooting: true });
  k.s.ball(0.06, 0, h + 0.22, 0, CS.goldBright, { detail: 0, jitter: 0 });
}

/** 五锋旗: a triangular flag with a sawtooth edge. */
function pointFlag(k: Kit, color: ColorLike, h = 2.3): void {
  k.s.rod(0, 0, 0, 0, h + 0.15, 0, 0.022, BAMBOO_DARK, { seg: 4 });
  const n = 6;
  for (let i = 0; i < n; i++) {
    const t = i / n, len = 0.75 * (1 - t);
    k.s.box(len, 0.11, 0.015, len / 2, h - 0.06 - i * 0.11, 0, i % 2 ? color : shade(color, -0.08), { jitter: 0, noFooting: true });
    k.s.box(0.07, 0.07, 0.016, len + 0.02, h - 0.06 - i * 0.11, 0, CS.white, { rot: [0, 0, 0.78], jitter: 0, noFooting: true });
  }
  k.s.cone(0.04, 0.12, 0, h + 0.15, 0, CS.goldBright, { seg: 4 });
}

/** Festival lantern on the parade channel (dark until the parade starts). */
function paradeLantern(k: Kit, x: number, y: number, z: number, r = 0.13): void {
  k.d.ball(r, x, y, z, CS.lantern, { glow: GLOW.parade, detail: 1, scale: [1, 0.86, 1], jitter: 0 });
  k.s.cyl(r * 0.45, 0.03, x, y + r * 0.82, z, CS.lanternGold, { seg: 6, jitter: 0, noFooting: true });
  k.s.cyl(r * 0.45, 0.03, x, y - r * 0.9, z, CS.lanternGold, { seg: 6, jitter: 0, noFooting: true });
  k.s.box(0.02, r * 0.8, 0.02, x, y - r * 1.4, z, CS.lantern, { jitter: 0, noFooting: true });
}

/** A string of parade lanterns between two world points. */
function lanternString(ctx: Ctx, a: Vector3, b: Vector3, count: number): void {
  const k = ctx.b.worldKit(ZONE);
  const sag = 0.35;
  k.s.cable(a.x, a.y, a.z, b.x, b.y, b.z, 0, 0.008, '#3a2a22', 10);
  void sag;
  const along = b.clone().sub(a);
  for (let i = 1; i <= count; i++) {
    const p = a.clone().lerp(b, i / (count + 1));
    // each lantern hangs in its own upright frame below the cable
    const lk = ctx.b.kitAtPoint(p, along);
    paradeLantern(lk, 0, -0.2, 0, 0.11);
    lk.s.rod(0, 0, 0, 0, -0.09, 0, 0.006, '#3a2a22', { seg: 3, jitter: 0, noFooting: true });
    addHalo(lk.p(0, -0.2, 0), 0.5, GLOW.parade);
  }
}

// --------------------------------------------------------------------------- build

export function buildTemple(ctx: Ctx): void {
  const { b, ground } = ctx;
  const r = b.random;
  const frame = b.place(8, -58, 90);
  const F = b.kit(frame, ZONE);
  // the stone square, granite slabs in front of the temple, packed earth around it
  ground.disc(subDir(frame, 0, -0.2), 5.6, 4.9, mix(C.dirt ?? '#d6c49c', '#cfc2a6', 0.6), { frame, lift: 0.012, segments: 28 });
  ground.paved(frame, -2.6, 2.6, -1.9, 2.2, [SLAB, SLAB_ALT, shade(SLAB, -0.04)], { cell: 0.5, lift: 0.025 });
  ground.clear(subDir(frame, 0, -3.8), 3.6);
  ground.clear(subDir(frame, -5.3, 0.6), 2.6);
  ground.clear(subDir(frame, 3.6, 0.6), 2.6);
  ground.clear(subDir(frame, 0, 0.2), 2.8);

  // ---- the temple, west side of the square, facing the village
  templeHall(ctx, b.on(frame, 0, -2.1, 0, 0, ZONE));
  for (const s of [-1, 1]) placeModel(ctx, 'stonelion', b.on(frame, s * 1.55, -1.1, 0, 0, ZONE), { height: 1.0, collider: [0.5, 1.0, 0.62], fallback: k => stoneLion(k, s) });
  const burner = b.on(frame, 0, -0.75, 0, 0, ZONE);
  placeModel(ctx, 'censer', burner, { height: 1.15, collider: [0.85, 1.0, 0.85], fallback: k => censer(k) });
  const smoke = new Puffs(ctx, burner.p(0, 1.25, 0), { count: 6, radius: 0.07, rise: 1.3, drift: 0.3, speed: 0.2, color: '#d9d6cf', seed: 3 });
  smoke.set(true, true);
  b.spots.st_temple = b.on(frame, -0.3, 0.6, 0, 0, ZONE).anchor(0, 0, 0, 0, 1);

  // ---- the opera stage on the south side, facing north over the square
  const stage = b.on(frame, -4.3, 0.6, Math.PI / 2, 0, ZONE);
  operaStage(stage);
  b.npcs.actor = b.on(frame, -2.75, 2.75, 0, 0, ZONE).anchor(0, 0, 0, 0.3, -1);

  // ---- the banyan on the north side, its low branch reaching over a chalk circle
  const trunk = b.on(frame, 3.7, 0.9, 0, 0, ZONE);
  const tipLocal: [number, number, number] = [-1.45, 1.78, 1.1]; // from the trunk: toward the square
  banyan(trunk, r, tipLocal);
  const tip = trunk.p(...tipLocal);
  const root = frameRoot(ctx, trunk.frame);
  const pompom = new Part(ctx, root, trunk.frame, new Vector3(), 77);
  const pk = pompom.kit.at(tipLocal[0], tipLocal[1] - 0.1, tipLocal[2]);
  pk.s.rod(0, 0.12, 0, 0, 0, 0, 0.006, CS.red, { seg: 3, jitter: 0, noFooting: true });
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, e = (i % 3 - 1) * 0.6;
    pk.s.ball(0.05, Math.cos(a) * 0.06 * Math.cos(e), -0.07 + Math.sin(e) * 0.06, Math.sin(a) * 0.06 * Math.cos(e), i % 2 ? '#e0302a' : '#c8241e', { detail: 0, jitter: 0 });
  }
  pk.s.ball(0.075, 0, -0.07, 0, '#d42a24', { detail: 1, jitter: 0 });
  pk.d.ball(0.11, 0, -0.07, 0, '#ffb0a0', { glow: GLOW.hint, detail: 0, scale: [1, 1, 1], jitter: 0 });
  pk.s.box(0.02, 0.16, 0.012, 0.03, -0.2, 0.0, CS.yellow, { jitter: 0, noFooting: true });
  pompom.mount();
  b.onEvent('pompom:down', () => { pompom.group.visible = false; });
  b.spots.pompom = { position: tip.clone().addScaledVector(tip.clone().normalize(), -0.17), normal: tip.clone().normalize(), forward: trunk.frame.forward.clone() };
  // the chalk circle: the stack forms 0.35 ahead of the spot, right under the pompom
  const under = trunk.p(tipLocal[0], 0, tipLocal[2]);
  const toward = new Vector3(tipLocal[0], 0, tipLocal[2]).normalize();
  const circle = b.on(frame, 3.7 + tipLocal[0] - toward.x * 0.35, 0.9 + tipLocal[2] - toward.z * 0.35, 0, 0, ZONE);
  chalkRing(circle.at(toward.x * 0.35, circle.groundY(toward.x * 0.35, toward.z * 0.35), toward.z * 0.35), 0.5);
  const stackAnchor = circle.anchor(0, 0, 0, toward.x, toward.z);
  b.spots.stack = stackAnchor;
  void under;
  b.npcs.arui = b.on(frame, 1.85, 2.75, 0, 0, ZONE).anchor(0, 0, 0, 0.6, -0.8);
  // tea under the banyan: a stone table, two stools, the old men facing each other
  const tea = b.on(frame, 4.95, -0.75, 0, 0, ZONE);
  teaTable(tea);
  stoneStool(b.on(frame, 4.95, -1.35, 0, 0, ZONE));
  stoneStool(b.on(frame, 4.95, -0.15, 0, 0, ZONE));
  b.npcs.uncleA = b.on(frame, 4.95, -1.42, 0, 0, ZONE).anchor(0, 0, 0, 0, 1);
  b.npcs.uncleB = b.on(frame, 4.95, -0.08, 0, 0, ZONE).anchor(0, 0, 0, 0, -1);
  // a long granite bench round part of the trunk for anyone else
  for (let i = 0; i < 3; i++) {
    const a = -0.6 + i * 0.55;
    const bk = b.on(frame, 3.7 + Math.cos(a + Math.PI) * 1.05, 0.9 + Math.sin(a + Math.PI) * 1.05, Math.PI / 2 - a, 0, ZONE);
    bk.s.box(0.6, 0.06, 0.26, 0, 0.3, 0, CS.granite, { jitter: 0 });
    for (const s of [-1, 1]) bk.s.box(0.08, 0.3, 0.2, s * 0.22, 0.15, 0, CS.graniteDark, { jitter: 0 });
    bk.c.box(0.6, 0.34, 0.26, 0, 0.17, 0);
  }

  // ---- festival lantern strings across the square (dark until the parade starts)
  const roofCorner = (s: number) => F.p(s * 2.3, F.groundY(s * 2.3, -2.0) + 2.6, -2.0);
  const stageTop = (s: number) => stage.p(s * 1.9, 3.0, 0.05);
  lanternString(ctx, roofCorner(-1), stageTop(1), 5);
  lanternString(ctx, roofCorner(1), trunk.p(-0.9, 2.4, -0.4), 4);
  lanternString(ctx, stageTop(-1), trunk.p(-0.7, 2.3, 0.9), 6);

  // ---- parade setup: the gods' sedan on two benches, silk banners and five-point flags
  const dressing = new Part(ctx, frameRoot(ctx, frame), frame, new Vector3(), 78);
  const dk = dressing.kit;
  for (const z of [-0.45, 0.45]) {
    const y = F.groundY(-1.95, z + 0.2);
    dk.s.box(0.9, 0.05, 0.22, -1.95, y + 0.38, z + 0.2, C.plank, { jitter: 0 });
    for (const s of [-1, 1]) dk.s.box(0.05, 0.38, 0.18, -1.95 + s * 0.38, y + 0.19, z + 0.2, C.woodDark, { jitter: 0 });
  }
  const bannerColors: [ColorLike, ColorLike][] = [[CS.red, CS.yellow], [CS.green, CS.goldBright], ['#e86f8f', CS.white], [CS.blue, CS.yellow], [CS.yellow, CS.red], ['#8a5bc0', CS.goldBright]];
  for (let i = 0; i < 6; i++) {
    const x = -2.6 + i * 0.95 + (i >= 3 ? 0.55 : 0);
    if (Math.abs(x + 0.25) < 0.5) continue;
    const z = 3.4;
    silkBanner(dk.at(x, F.groundY(x, z), z, -Math.PI / 2), bannerColors[i][0], bannerColors[i][1], 2.5 + (i % 2) * 0.2);
  }
  const flagColors = [CS.red, CS.yellow, CS.green, CS.blue, CS.white];
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const x = s * (2.75 + i * 0.25), z = -1.6 + i * 0.75;
    pointFlag(dk.at(x, F.groundY(x, z), z, s * 0.4), flagColors[(i + (s > 0 ? 2 : 0)) % flagColors.length], 2.2 + i * 0.12);
  }
  dressing.mount();
  const sedanKit = b.on(frame, -1.95, 0.2, Math.PI / 2, 0, ZONE);
  const sedan = placeModel(ctx, 'sedan', sedanKit, { y: 0.4, height: 1.6, fallback: k => sedanChair(k.at(0, 0, 0)) });
  const showParade = (on: boolean) => { dressing.group.visible = on; sedan.visible = on; };
  showParade(false);
  b.onEvent('parade:start', () => showParade(true));
}
