import { Vector3 } from 'three';
import type { Ctx, Kit } from './context';
import { frameRoot, Part } from './context';
import { mix, shade, type ColorLike } from './kit';
import { C } from './palette';
import { GLOW } from './materials';
import { sign } from './signs';
import { bicycle, briquettes, mazha, potPlant, thermos, tvAntenna } from './props90';
import { gableRoof } from './buildings';
import { roundTree } from './foliage';
import { pagodaTree } from './yard';
import { subDir } from './layout';
import { addHalo } from './halos';
import { Puffs } from './puffs';
import type { Frame } from './frame';

/** 平房区: two rows of grey-tiled single-storey houses along a dirt lane on the far side of
 * the planet. Coal stoves, a grape trellis, a hand pump, a chicken coop, bikes, a marble
 * ring and a chalk hopscotch.
 * Frame: origin in the lane at lat −0.5, lon −172, +Z north (toward the railway), +X west.
 * The lane runs along X; the north row faces south, the south row faces north and has an
 * alley through it down to the school–den road. */

const ROOF = '#5f6369';
const GREY_BRICK = '#9a948c';
const DOOR_RED = '#8a3a2e';

interface Bungalow {
  w: number;
  /** Brick color family. */
  wall: 'red' | 'grey';
  /** Door center x (local, front +Z). */
  door: number;
  /** Window centers x. */
  windows: number[];
  doorColor?: ColorLike;
  /** One leaf open behind a cloth curtain. */
  curtain?: ColorLike;
  /** Indoor stove pipe out through the top pane of the first window. */
  windowPipe?: boolean;
  chimney?: boolean;
  antenna?: boolean;
  glow?: number;
}

/** Lattice window: wooden frame, 3×2 panes (glowing at night), a sill. Front +Z at z=0. */
function latticeWindow(k: Kit, x: number, y: number, w: number, h: number, frame: ColorLike, glow: number): void {
  k.d.box(w - 0.05, h - 0.05, 0.02, x, y, 0.01, '#4a5a68', { glow, jitter: 0 });
  k.s.frame(w, h, 0.07, 0.05, x, y, -0.02, frame);
  for (const t of [-1 / 6, 1 / 6]) k.s.box(0.025, h - 0.06, 0.03, x + t * w * 2 * 0.5 * 1.5, y, 0.035, frame, { jitter: 0 });
  k.s.box(w - 0.06, 0.025, 0.03, x, y + h * 0.08, 0.035, frame, { jitter: 0 });
  // half-drawn floral curtain inside
  k.d.box(w * 0.32, h * 0.7, 0.012, x - w * 0.28, y + 0.02, 0.022, '#e9c9a8', { glow, jitter: 0 });
  k.s.box(w + 0.12, 0.05, 0.1, x, y - h / 2 - 0.03, 0.05, C.concrete, { jitter: 0 });
}

/** A single-storey brick house with a tiled gable roof, front +Z, footprint w × 1.9. */
function bungalow(k: Kit, o: Bungalow): void {
  const w = o.w, d = 1.9, h = 1.5, P = 0.12;
  const wall = o.wall === 'red' ? C.redBrick : GREY_BRICK;
  const course = o.wall === 'red' ? C.redBrickDark : '#86817a';
  k.s.block(-w / 2 - 0.05, -0.5, -d / 2 - 0.05, w / 2 + 0.05, P, d / 2 + 0.05, '#8d8a84', { jitter: 0.03 });
  k.s.box(w, h, d, 0, P + h / 2, 0, wall, { jitter: 0.015 });
  // brick courses and a limewashed skirt
  for (const t of [0.22, 0.45, 0.68, 0.9]) k.d.box(w + 0.012, 0.02, d + 0.012, 0, P + h * t, 0, course, { jitter: 0.05 });
  k.s.box(w + 0.014, 0.3, d + 0.014, 0, P + 0.15, 0, mix(C.limewash, '#b9b2a4', 0.4), { jitter: 0.02 });
  const top = P + h;
  gableRoof(k.at(0, 0, 0, Math.PI / 2), d, w, top, 0.62, ROOF, wall, 0.24, true);
  // upturned ridge ends
  for (const s of [-1, 1]) k.s.box(0.14, 0.14, 0.16, s * (w / 2 + 0.2), top + 0.66, 0, shade(ROOF, -0.2), { rot: [0, 0, s * 0.35], jitter: 0 });
  k.c.block(-w / 2 - 0.05, -0.5, -d / 2 - 0.05, w / 2 + 0.05, top + 0.7, d / 2 + 0.05);

  const f = k.at(0, 0, d / 2);
  const glow = o.glow ?? GLOW.windows;
  const frameColor = o.wall === 'red' ? '#4f7f6a' : '#6a4a32';
  // door: two plank leaves, iron rings, the step and a lintel
  const dx = o.door, dw = 0.74, dh = 1.28;
  f.s.box(dw + 0.16, dh + 0.12, 0.05, dx, P + (dh + 0.12) / 2, 0.005, '#5a4a3e', { jitter: 0 });
  const doorColor = o.doorColor ?? DOOR_RED;
  if (o.curtain) {
    f.d.box(dw, dh, 0.02, dx, P + dh / 2, 0.02, '#2a2630', { jitter: 0 });
    f.s.box(dw - 0.06, dh - 0.12, 0.012, dx, P + dh / 2 + 0.04, 0.045, o.curtain, { jitter: 0 });
    f.s.box(dw - 0.06, 0.08, 0.014, dx, P + dh * 0.68, 0.047, shade(o.curtain, -0.2), { jitter: 0 });
    f.s.rod(dx - dw / 2, P + dh - 0.02, 0.05, dx + dw / 2, P + dh - 0.02, 0.05, 0.012, C.ironLight, { seg: 4 });
    // the open leaf folded back against the wall
    f.s.box(dw / 2 - 0.02, dh - 0.02, 0.04, dx + dw / 2 + 0.2, P + dh / 2, 0.03, doorColor, { jitter: 0.02 });
  } else {
    for (const s of [-1, 1]) {
      f.s.box(dw / 2 - 0.015, dh, 0.04, dx + s * dw / 4, P + dh / 2, 0.03, doorColor, { jitter: 0.02 });
      for (const y of [0.3, 0.75, 1.1]) f.s.box(dw / 2 - 0.05, 0.02, 0.012, dx + s * dw / 4, P + y, 0.052, shade(doorColor, -0.15), { jitter: 0 });
      f.s.ball(0.025, dx + s * 0.06, P + 0.7, 0.06, C.ironLight, { detail: 0 });
      // faded 福 squares on each leaf (no text beyond the single character)
      f.s.box(0.17, 0.17, 0.01, dx + s * dw / 4, P + 0.95, 0.053, '#c9655a', { rot: [0, 0, Math.PI / 4], jitter: 0 });
      sign(f, '福', 0.12, 0.12, dx + s * dw / 4, P + 0.95, 0.059, { bg: '#c9655a', fg: '#2a2620', font: 'kai', weight: 900, worn: true });
    }
  }
  // faded spring couplets either side of the door (blank: the summer sun took the ink)
  for (const s of [-1, 1]) f.s.box(0.09, 0.95, 0.008, dx + s * (dw / 2 + 0.12), P + 0.72, 0.03, '#d07a6a', { jitter: 0.03 });
  f.s.box(0.55, 0.1, 0.008, dx, P + dh + 0.12, 0.03, '#d07a6a', { jitter: 0.03 });
  f.s.box(dw + 0.3, 0.1, 0.35, dx, 0.06, 0.17, '#a8a397', { jitter: 0.02 });
  f.c.box(dw + 0.3, 0.12, 0.35, dx, 0.06, 0.17);
  o.windows.forEach(x => latticeWindow(f, x, P + 0.92, 0.72, 0.62, frameColor, glow));
  // stove pipe out of the top pane, an elbow and a little rain hat
  if (o.windowPipe && o.windows.length) {
    const x = o.windows[0] + 0.18, y = P + 1.15;
    f.s.cyl(0.045, 0.32, x, y, 0.0, C.ironLight, { rot: [Math.PI / 2, 0, 0], seg: 6 });
    f.s.cyl(0.045, 0.55, x, y, 0.32, C.ironLight, { seg: 6 });
    f.s.cone(0.09, 0.07, x, y + 0.57, 0.32, C.coal, { seg: 6 });
    f.s.box(0.12, 0.012, 0.012, x, y + 0.53, 0.32, C.coal, { jitter: 0 });
    f.d.box(0.12, 0.18, 0.012, x, y + 0.25, 0.004, shade(wall, -0.3), { jitter: 0.05 });
  }
  const back = k.at(0, 0, -d / 2, Math.PI);
  back.d.box(0.5, 0.4, 0.02, w * 0.2, P + 1.05, 0.01, '#4a5a68', { glow, jitter: 0 });
  back.s.frame(0.56, 0.46, 0.05, 0.04, w * 0.2, P + 1.05, -0.01, frameColor);
  if (o.chimney) {
    k.s.box(0.26, 0.75, 0.26, w * 0.3, top + 0.3, -0.35, wall, { jitter: 0.03 });
    k.s.box(0.32, 0.06, 0.32, w * 0.3, top + 0.69, -0.35, shade(wall, -0.2), { jitter: 0 });
  }
  if (o.antenna) tvAntenna(k.at(-w * 0.3, top + 0.5, -0.2, 0.5), 0.9);
}

/** The outdoor coal stove (炉子) with a kettle and a short pipe, fire showing at the door. */
function stove(k: Kit, kettle: ColorLike = C.enamelWhite): void {
  k.s.cyl(0.15, 0.48, 0, 0, 0, '#6f6a62', { seg: 10, rTop: 0.14 });
  k.s.cyl(0.155, 0.05, 0, 0.48, 0, '#4a4640', { seg: 10 });
  k.d.box(0.09, 0.08, 0.02, 0, 0.12, 0.145, '#f08a3c', { glow: GLOW.stove, jitter: 0 });
  k.s.cyl(0.11, 0.17, 0, 0.53, 0, kettle, { seg: 10, rTop: 0.07 });
  k.s.cyl(0.04, 0.03, 0, 0.7, 0, kettle, { seg: 6 });
  k.s.rod(0.08, 0.6, 0, 0.17, 0.7, 0, 0.015, kettle, { seg: 4 });
  k.s.rod(-0.07, 0.71, 0, 0.07, 0.71, 0, 0.008, C.coal, { seg: 3 });
  k.s.cyl(0.035, 0.55, -0.1, 0.4, -0.08, C.ironLight, { seg: 6 });
  k.c.cyl(0.17, 0.7, 0, 0, 0, undefined, { seg: 8 });
}

/** 压水井: the cast-iron hand pump on a concrete apron, a bucket under the spout. Faces +Z. */
function handPump(k: Kit): void {
  k.s.cyl(0.42, 0.06, 0, 0, 0, C.concrete, { seg: 12 });
  k.d.cyl(0.38, 0.012, 0, 0.06, 0, '#9ab8bf', { seg: 12, jitter: 0 });
  k.s.cyl(0.09, 0.08, 0, 0.06, 0, '#3a4a50', { seg: 8 });
  k.s.cyl(0.07, 0.75, 0, 0.1, 0, '#3f5a64', { seg: 8, rTop: 0.06 });
  k.s.cyl(0.085, 0.08, 0, 0.82, 0, '#33484f', { seg: 8 });
  k.s.cyl(0.035, 0.2, 0, 0.62, 0.05, '#3f5a64', { rot: [Math.PI / 2 + 0.3, 0, 0], seg: 6 });
  k.s.rod(0, 0.9, -0.03, 0.04, 1.05, -0.45, 0.025, '#3f5a64', { seg: 5 });
  k.s.rod(0.04, 1.05, -0.45, 0.04, 1.02, -0.62, 0.03, '#2f3a40', { seg: 5 });
  k.s.rod(0, 0.82, 0, 0, 0.92, -0.03, 0.02, '#3f5a64', { seg: 4 });
  // the tin bucket under the spout
  k.s.cyl(0.12, 0.22, 0, 0.06, 0.3, '#a9b0b8', { seg: 10, rTop: 0.14 });
  k.d.cyl(0.13, 0.01, 0, 0.27, 0.3, '#8fc3d6', { seg: 10, jitter: 0 });
  k.s.rod(-0.13, 0.28, 0.3, 0, 0.4, 0.3, 0.006, C.ironLight, { seg: 3 });
  k.s.rod(0.13, 0.28, 0.3, 0, 0.4, 0.3, 0.006, C.ironLight, { seg: 3 });
  k.c.cyl(0.14, 1.0, 0, 0, 0, undefined, { seg: 6 });
}

/** Washboard and an enamel basin of suds on a low stand, a pail of rinse water. */
function washing(k: Kit): void {
  k.s.cyl(0.3, 0.14, 0, 0.0, 0, C.enamelWhite, { seg: 12, rTop: 0.36 });
  k.d.cyl(0.33, 0.012, 0, 0.13, 0, '#e8f2f4', { seg: 12, jitter: 0 });
  for (let i = 0; i < 7; i++) { const a = i * 2.1, rr = 0.08 + (i % 3) * 0.07; k.s.ball(0.045, Math.cos(a) * rr, 0.15, Math.sin(a) * rr, '#f8fbfb', { detail: 0, scale: [1, 0.6, 1] }); }
  k.s.cyl(0.365, 0.02, 0, 0.13, 0, C.plasticRed, { seg: 12, jitter: 0 });
  // the washboard leaning in the basin toward the washer (−Z)
  k.s.box(0.3, 0.5, 0.025, 0, 0.3, -0.12, '#c99a5e', { rot: [-0.45, 0, 0], jitter: 0 });
  for (let i = 0; i < 8; i++) k.s.box(0.26, 0.012, 0.012, 0, 0.12 + i * 0.045, -0.11 + i * 0.016, '#a87a46', { rot: [-0.45, 0, 0], jitter: 0 });
  k.s.box(0.18, 0.1, 0.03, 0.05, 0.16, 0.02, '#4c8fd1', { rot: [0, 0.4, 0.2], jitter: 0.03 });
  k.s.cyl(0.13, 0.24, 0.5, 0, 0.15, '#a9b0b8', { seg: 10, rTop: 0.15 });
  k.d.cyl(0.14, 0.01, 0.5, 0.235, 0.15, '#8fc3d6', { seg: 10, jitter: 0 });
  k.c.cyl(0.36, 0.3, 0, 0, 0, undefined, { seg: 8 });
}

/** 葡萄架: posts, a lattice top, leaves and hanging bunches. Covers x ±w/2, z 0..depth. */
function grapeTrellis(k: Kit, w: number, depth: number, r: () => number): void {
  const h = 1.85;
  for (const x of [-w / 2, w / 2]) {
    k.s.rod(x, 0, depth, x, h, depth, 0.035, C.woodDark, { seg: 5 });
    k.c.cyl(0.06, h, x, 0, depth, undefined, { seg: 5 });
    k.s.rod(x, h, 0, x, h, depth, 0.025, C.woodDark, { seg: 4 });
  }
  for (let i = 0; i <= 4; i++) k.s.rod(-w / 2, h, depth * i / 4, w / 2, h, depth * i / 4, 0.018, '#8a6a4a', { seg: 4 });
  for (let i = 0; i <= 5; i++) k.s.rod(-w / 2 + w * i / 5, h, 0, -w / 2 + w * i / 5, h, depth, 0.014, '#8a6a4a', { seg: 3 });
  // the vine: a gnarled trunk up one post, then leaves spread over the top
  k.s.taper(w / 2 - 0.12, 0, depth - 0.1, w / 2 - 0.05, h, depth - 0.05, 0.05, 0.03, '#6a4a32', { seg: 5 });
  const leaf = ['#5f9f4f', '#79b860', '#4f8a44'];
  for (let i = 0; i < 26; i++) {
    const x = -w / 2 + r() * w, z = r() * depth;
    k.f.box(0.32 + r() * 0.2, 0.05, 0.26 + r() * 0.2, x, h + 0.04 + r() * 0.06, z, leaf[i % 3], { rot: [(r() - 0.5) * 0.4, r() * 3, (r() - 0.5) * 0.4], sway: 0.25, swayHeight: h + 0.2 });
  }
  for (let i = 0; i < 9; i++) {
    const x = -w / 2 + 0.2 + r() * (w - 0.4), z = 0.15 + r() * (depth - 0.3);
    const bunch = k.at(x, h - 0.02, z);
    const color = i % 3 ? '#6a4a8a' : '#9ab860';
    for (let j = 0; j < 6; j++) bunch.f.ball(0.035, (j % 2) * 0.04 - 0.02, -0.05 - Math.floor(j / 2) * 0.05, (j % 3) * 0.02 - 0.02, color, { detail: 0, sway: 0.2, swayHeight: h });
  }
}

/** Chicken: white body, red comb, a little tail; head down when pecking. */
function chicken(k: Kit, color: ColorLike = '#f6f2e6', peck = false): void {
  k.s.ball(0.1, 0, 0.14, 0, color, { detail: 1, scale: [0.8, 0.85, 1.15] });
  k.s.ball(0.06, 0, peck ? 0.1 : 0.26, peck ? 0.14 : 0.1, color, { detail: 0 });
  k.s.box(0.015, 0.05, 0.05, 0, peck ? 0.14 : 0.31, peck ? 0.15 : 0.1, '#d9473f', { jitter: 0 });
  k.s.cone(0.02, 0.04, 0, peck ? 0.08 : 0.25, peck ? 0.2 : 0.16, '#e8b84a', { rot: [Math.PI / 2, 0, 0], seg: 4 });
  k.s.box(0.08, 0.12, 0.04, 0, 0.22, -0.12, shade(color, -0.1), { rot: [-0.5, 0, 0], jitter: 0 });
  for (const s of [-0.04, 0.04]) k.s.rod(s, 0, 0, s, 0.07, 0, 0.008, '#e8b84a', { seg: 3 });
}

/** Chicken coop of laths and wire with a sloping tar-paper roof. Front +Z. */
function coop(k: Kit): void {
  const w = 1.1, d = 0.7, h = 0.75;
  k.s.box(w, 0.08, d, 0, 0.12, 0, C.woodLight, { jitter: 0.02 });
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) k.s.box(0.05, h, 0.05, x, h / 2, z, C.woodDark, { jitter: 0 });
  k.s.box(w, h - 0.1, 0.03, 0, h / 2 + 0.05, -d / 2, '#b8956a', { jitter: 0.02 });
  for (const s of [-1, 1]) k.s.box(0.03, h - 0.1, d, s * w / 2, h / 2 + 0.05, 0, '#b8956a', { jitter: 0.02 });
  for (let i = 0; i < 9; i++) k.s.box(0.01, h - 0.16, 0.01, -w / 2 + 0.1 + i * 0.112, h / 2 + 0.06, d / 2, C.coal, { jitter: 0 });
  k.s.box(w + 0.16, 0.04, d + 0.2, 0, h + 0.05, 0, '#3a3a40', { rot: [0.18, 0, 0], jitter: 0 });
  k.s.box(0.24, 0.24, 0.02, 0.32, 0.36, d / 2 + 0.01, '#8a6a4a', { jitter: 0 });
  chicken(k.at(-0.15, 0.16, 0.05, 0.4), '#e8c890');
  k.c.box(w, h + 0.1, d, 0, (h + 0.1) / 2, 0);
}

/** 煤棚: a lean-to of poles and corrugated sheet sheltering stacked briquettes. Front +Z. */
function coalShed(k: Kit): void {
  const w = 1.6, d = 1.0, h = 1.35;
  for (const x of [-w / 2, w / 2]) {
    k.s.rod(x, 0, d / 2, x, h - 0.15, d / 2, 0.03, C.woodDark, { seg: 4 });
    k.s.rod(x, 0, -d / 2, x, h + 0.05, -d / 2, 0.03, C.woodDark, { seg: 4 });
  }
  const slope = Math.atan2(0.2, d);
  k.s.box(w + 0.25, 0.04, d + 0.3, 0, h - 0.05, 0, '#8fa3a8', { rot: [slope, 0, 0], jitter: 0 });
  for (let i = 0; i < 7; i++) k.s.box(0.04, 0.03, d + 0.32, -w / 2 - 0.05 + i * (w + 0.1) / 6, h - 0.02, 0, shade('#8fa3a8', -0.12), { rot: [slope, 0, 0], jitter: 0 });
  briquettes(k.at(-0.35, 0, -0.25), 4, 6, 2);
  briquettes(k.at(0.4, 0, -0.25), 3, 4, 2);
  // a scuttle, the tongs and a broken briquette or two
  k.s.cyl(0.12, 0.16, 0.45, 0, 0.32, '#5a5650', { seg: 8, rTop: 0.15 });
  k.s.rod(0.6, 0, 0.3, 0.68, 0.6, 0.25, 0.01, C.ironLight, { seg: 3 });
  k.s.rod(0.62, 0, 0.32, 0.7, 0.6, 0.27, 0.01, C.ironLight, { seg: 3 });
  for (let i = 0; i < 4; i++) k.s.box(0.07, 0.04, 0.05, -0.1 + i * 0.12, 0.02, 0.4, C.briquette, { rot: [0, i, 0], jitter: 0.05 });
  k.c.box(w, h, d, 0, h / 2, 0);
}

/** Chalk on the packed earth: the marble ring and a hopscotch court. */
function chalkRing(k: Kit, r: number): void {
  const n = 18;
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) / n * Math.PI * 2;
    k.s.box(2 * Math.PI * r / n + 0.01, 0.006, 0.03, Math.cos(a) * r, 0.012, Math.sin(a) * r, C.chalk, { rot: [0, Math.PI / 2 - a, 0], jitter: 0 });
  }
  const colors = ['#5fb0d9', '#e86f8f', '#f2c14a', '#6fb65a', '#f6f2e6'];
  for (let i = 0; i < 7; i++) { const a = i * 2.3, rr = (i % 3) * 0.1; k.s.ball(0.025, Math.cos(a) * rr, 0.025, Math.sin(a) * rr, colors[i % colors.length], { detail: 0, jitter: 0 }); }
}

function hopscotch(k: Kit): void {
  const cell = 0.36;
  const boxes: [number, number][] = [[0, 0], [0, 1], [-0.5, 2], [0.5, 2], [0, 3], [-0.5, 4], [0.5, 4], [0, 5]];
  const line = (x0: number, z0: number, x1: number, z1: number) => {
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
    k.s.box(0.025, 0.006, len, (x0 + x1) / 2, 0.012, (z0 + z1) / 2, C.chalk, { rot: [0, Math.atan2(dx, dz), 0], jitter: 0 });
  };
  for (const [bx, bz] of boxes) {
    const x = bx * cell, z = bz * cell;
    line(x - cell / 2, z, x + cell / 2, z); line(x - cell / 2, z + cell, x + cell / 2, z + cell);
    line(x - cell / 2, z, x - cell / 2, z + cell); line(x + cell / 2, z, x + cell / 2, z + cell);
  }
  // the half-moon at the top and a sandbag on square 3
  for (let i = 0; i < 6; i++) { const a = i / 5 * Math.PI; line(Math.cos(a) * cell * 0.6, 6 * cell + Math.sin(a) * cell * 0.5, Math.cos(a + Math.PI / 5) * cell * 0.6, 6 * cell + Math.sin(a + Math.PI / 5) * cell * 0.5); }
  k.s.box(0.09, 0.04, 0.09, -0.5 * cell, 0.02, 2.5 * cell, '#e0524a', { rot: [0, 0.4, 0], jitter: 0.05 });
}

/** Laundry on a wire between two poles along local X. */
function laundry(k: Kit, span: number): void {
  for (const x of [-span / 2, span / 2]) { k.s.rod(x, 0, 0, x, 1.75, 0, 0.025, C.woodDark, { seg: 4 }); k.c.cyl(0.05, 1.75, x, 0, 0, undefined, { seg: 4 }); }
  k.s.cable(-span / 2, 1.7, 0, span / 2, 1.7, 0, 0.1, 0.006, C.coal, 8);
  const items: [number, number, number, ColorLike][] = [[0.15, 0.32, 0.42, '#a9cde8'], [0.32, 0.26, 0.5, '#f3efe4'], [0.5, 0.36, 0.3, '#e0524a'], [0.68, 0.28, 0.46, '#f2c14a'], [0.85, 0.22, 0.32, '#6f8ba3']];
  for (const [t, w, drop, color] of items) {
    const x = -span / 2 + t * span, sag = 0.1 * 4 * t * (1 - t);
    k.f.box(w, drop, 0.015, x, 1.7 - sag - drop / 2, 0, color, { sway: 0.4, swayHeight: 2.2, jitter: 0.03 });
    k.s.box(0.02, 0.04, 0.03, x - w * 0.35, 1.7 - sag, 0, C.plasticRed, { jitter: 0 });
    k.s.box(0.02, 0.04, 0.03, x + w * 0.35, 1.7 - sag, 0, C.plasticBlue, { jitter: 0 });
  }
}

/** Low square table with a teapot and cups (for the old men under the trellis). */
function teaTable(k: Kit): void {
  k.s.box(0.5, 0.04, 0.5, 0, 0.42, 0, C.woodLight, { jitter: 0 });
  for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) k.s.box(0.04, 0.42, 0.04, x, 0.21, z, C.woodDark, { jitter: 0 });
  k.s.ball(0.07, 0, 0.5, 0, '#f3efe4', { detail: 1, scale: [1, 0.85, 1] });
  k.s.rod(0.06, 0.5, 0, 0.12, 0.56, 0, 0.012, '#f3efe4', { seg: 4 });
  for (const [x, z] of [[0.15, 0.12], [-0.14, 0.15], [0.1, -0.15]]) k.s.cyl(0.025, 0.04, x, 0.44, z, C.enamelWhite, { seg: 6 });
  thermos(k, -0.14, 0.44, -0.12);
  k.c.box(0.5, 0.46, 0.5, 0, 0.23, 0);
}

/** A little wooden stool of seat height `h`. */
function stool(k: Kit, h: number, color: ColorLike = C.woodLight): void {
  k.s.box(0.26, 0.03, 0.22, 0, h - 0.015, 0, color, { jitter: 0.02 });
  for (const x of [-0.1, 0.1]) k.s.box(0.03, h - 0.03, 0.2, x, (h - 0.03) / 2, 0, C.woodDark, { jitter: 0 });
}

export function buildHutong(ctx: Ctx): void {
  const { b, ground, mats } = ctx;
  const r = b.random;
  const frame: Frame = b.place(-0.5, -172, 0);
  const on = (x: number, z: number, yaw = 0) => b.on(frame, x, z, yaw, 0, 'hutong');
  const facing = (fromX: number, fromZ: number, toX: number, toZ: number) => Math.atan2(toX - fromX, toZ - fromZ);

  // ---- ground: packed earth everywhere, the rutted lane, brick strips at the doors, the alley
  ground.disc(subDir(frame, 0, 0.5), 7.2, 4.6, '#cdb48e', { frame, lift: 0.008, segments: 28 });
  const dirt = ['#d2bd94', '#c9b38a', '#d8c49e', '#c4ad84'];
  ground.paved(frame, -6.2, 6.2, -0.45, 1.45, dirt, { cell: 0.42, lift: 0.014, seed: 9, joints: false });
  for (const z of [-0.36, 1.36]) ground.paved(frame, -4.4, 4.4, z - 0.1, z + 0.1, [C.redBrickLight, shade(C.redBrickLight, -0.08)], { cell: 0.2, lift: 0.018, seed: 4 });
  ground.paved(frame, -1.15, 0.9, -3.2, -0.45, dirt, { cell: 0.4, lift: 0.013, seed: 11, joints: false });
  ground.clear(subDir(frame, 0, 0.5), 6.6);
  ground.clear(subDir(frame, -0.3, -2.6), 1.5);

  // ---- north row (faces south, −Z): three houses
  const north: [number, Bungalow][] = [
    [3.0, { w: 2.8, wall: 'grey', door: 0.55, windows: [-0.6], windowPipe: true, antenna: true }],
    [0.0, { w: 2.8, wall: 'red', door: -0.6, windows: [0.55], curtain: '#e8e2d0', chimney: true }],
    [-3.0, { w: 2.8, wall: 'grey', door: 0.6, windows: [-0.55], doorColor: '#3f5a6a', windowPipe: true }],
  ];
  for (const [x, spec] of north) bungalow(on(x, 2.4, Math.PI), spec);
  // ---- south row (faces north, +Z): two houses with the alley between them
  const south: [number, Bungalow][] = [
    [2.55, { w: 2.9, wall: 'red', door: 0.75, windows: [-0.6], chimney: true, antenna: true }],
    [-2.65, { w: 2.7, wall: 'grey', door: 0.45, windows: [-0.6], curtain: '#9fc2a8', windowPipe: true }],
  ];
  for (const [x, spec] of south) bungalow(on(x, -1.4, 0), spec);
  // a low brick wall closing each side of the alley mouth, a bike leaning on it
  for (const x of [-1.22, 0.98]) {
    const wk = on(x, -2.1, Math.PI / 2);
    wk.s.box(1.3, 0.9, 0.18, 0, 0.45, 0, GREY_BRICK, { jitter: 0.02 });
    wk.s.box(1.34, 0.06, 0.22, 0, 0.93, 0, '#86817a', { jitter: 0 });
    wk.c.box(1.3, 0.95, 0.2, 0, 0.47, 0);
  }

  // ---- in front of the north row (z ≈ 1.0–1.4, doors face −Z)
  // the grape trellis before the west house, an old man airing his bird beneath it
  const trellis = on(3.0, 1.45, Math.PI);
  grapeTrellis(trellis, 2.2, 0.55, r);
  teaTable(on(3.55, 1.2));
  stool(on(3.05, 1.3), 0.26, '#c99a5e');
  b.npcs.birdman = on(2.15, 1.15, facing(2.15, 1.15, 0.6, 0.4)).anchor(0, 0, 0, 0, 1);
  // his pocket radio on the tea table plays opera; kids skip rope down the lane
  b.emitter('tune', trellis.p(-0.55, 0.6, 0.25), { tune: 'opera', reach: 9, to: 0.92 });
  b.emitter('skipping', on(-2.2, 0.1).p(0, 0.3, 0), { reach: 8, to: 0.68 });
  // a coal stove at the middle door, kettle on
  stove(on(-1.25, 1.05), C.enamelWhite);
  bicycle(on(-0.55, 1.2, 0.04), C.coal, { collide: true });
  potPlant(on(1.95, 1.2), 'scallion');
  potPlant(on(1.25, 1.25), 'pot');
  laundry(on(-3.4, 1.05), 1.8);
  briquettes(on(-1.75, 1.3, Math.PI), 2, 4, 2);

  // ---- in front of the south row (z ≈ −0.4–0.0, doors face +Z)
  // the hand pump by the alley mouth, the auntie at her washboard beside it
  handPump(on(1.05, -0.12, Math.PI));
  washing(on(1.75, -0.15, facing(1.75, -0.15, 2.35, -0.12) + Math.PI));
  stool(on(2.35, -0.12), 0.18, '#3e5f8a');
  b.npcs.washer = on(2.35, -0.12, facing(2.35, -0.12, 1.75, -0.15)).anchor(0, 0, 0, 0, 1);
  stove(on(-1.65, -0.15, Math.PI), '#4c8fd1');
  bicycle(on(-3.35, -0.2, Math.PI + 0.06), C.ironBlue, { collide: true });
  potPlant(on(-3.95, -0.25), 'cactus');
  mazha(on(-0.9, -0.05, 0.6), C.plasticRed);

  // ---- the lane: a chalk hopscotch down the middle; at the open east end the marble
  // ring, the two kids squatting over it
  hopscotch(on(-2.75, 0.45, Math.PI / 2));
  const ring = on(-5.0, 0.9);
  chalkRing(ring, 0.36);
  b.npcs.marbleA = on(-5.5, 0.85, facing(-5.5, 0.85, -5.0, 0.9)).anchor(0, 0, 0, 0, 1);
  b.npcs.marbleB = on(-4.5, 0.95, facing(-4.5, 0.95, -5.0, 0.9)).anchor(0, 0, 0, 0, 1);

  // ---- the ends of the lane: coal shed and coop at the east, trees all round
  coalShed(on(-5.3, 2.55, Math.PI));
  coop(on(5.2, 2.5, Math.PI));
  const hens: [number, number, number, boolean][] = [[4.55, 1.55, 0.6, true], [5.15, 1.2, -1.2, false], [4.2, 0.9, 2.2, true]];
  hens.forEach(([x, z, yaw, peck], i) => chicken(on(x, z, yaw), i === 1 ? '#c9874a' : '#f6f2e6', peck));
  // a pecking hen that actually pecks (an animated part)
  const henFrame = b.frameOn(frame, 4.75, 0.55, 1.4);
  const hen = new Part(ctx, frameRoot(ctx, henFrame), henFrame, new Vector3(), 71);
  chicken(hen.kit, '#f6f2e6', true);
  hen.mount();
  b.onUpdate(time => { const p = Math.max(0, Math.sin(time * 3.1)) ** 6; hen.group.rotation.x = p * 0.35; });
  pagodaTree(on(5.6, -1.2), r, 0.8);
  roundTree(on(-5.6, -1.5), r, { scale: 0.9, leaf: C.pagodaLeaf, leafAlt: C.pagodaLeafLight });
  roundTree(on(0.1, 4.2), r, { scale: 0.75, leaf: '#6fae58', leafAlt: '#8cc46a' });
  roundTree(on(-1.8, -3.0), r, { scale: 0.7, leaf: C.pagodaLeaf, leafAlt: C.pagodaLeafLight });

  // ---- stoves glow at dusk; smoke from the chimneys once supper is on
  let day = 0;
  b.onTime(value => { day = value; });
  // (GLOW.stove itself is driven once for the whole planet in fields.ts)
  for (const [x, z] of [[-1.25, 1.05], [-1.65, -0.15]] as const) addHalo(on(x, z).p(0, 0.25, 0), 0.4, GLOW.stove);
  const smokes = [on(-1.25, 1.05).p(0, 0.95, -0.08), on(0.0, 2.4, Math.PI).p(0.84, 2.42, -0.35)].map((p, i) => new Puffs(ctx, p, { count: 6, radius: 0.1, rise: 1.2, drift: 0.3, speed: 0.25, color: '#ece8de', seed: 40 + i }));
  b.onTime(value => smokes.forEach((s, i) => s.set(value > 0.45 + i * 0.1)));
}
