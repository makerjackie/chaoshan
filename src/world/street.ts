import { Vector3 } from 'three';
import { dir } from '../chapter/data';
import type { Ctx, Kit } from './context';
import { frameRoot, Part } from './context';
import { mix, shade, type ColorLike } from './kit';
import { C } from './palette';
import { GLOW } from './materials';
import { sign } from './signs';
import { bicycle, mazha, ring, thermos } from './props90';
import { awningOn } from './buildings';
import { roundTree } from './foliage';
import { pagodaTree } from './yard';
import { makeFrame, type Frame } from './frame';
import { groundAt, sampleLine, smoothLine, subDir } from './layout';
import { ROADS } from './wild';
import { Puffs } from './puffs';
import { addHalo } from './halos';

/** 街口: the little street on the road from the shop to the boiler house. Barber with a
 * spinning pole lamp, the popcorn man, a watermelon stall, a comic-book stall, a green
 * post box, a newspaper kiosk and the arcade with its glowing cabinets.
 * Frame: origin on the shop→boiler road near lat 27, lon 79; +Z runs along the road
 * toward the boiler house, +X is the right-hand side walking that way. */

/** The road's own smoothed centerline, so the street lines up with the ribbon. */
function streetFrame(): Frame {
  const road = ROADS.find(r => r.name === 'shop-boiler')!;
  const line = sampleLine(smoothLine(road.points.map(([a, o]) => dir(a, o)), 8), 0.32);
  const target = dir(29.5, 82.5);
  let best = 1;
  for (let i = 1; i + 1 < line.length; i++) if (line[i].dot(target) > line[best].dot(target)) best = i;
  const p = line[best];
  const tangent = line[best + 1].clone().sub(line[best - 1]);
  return makeFrame(groundAt(p), tangent);
}

/** A flat-roofed single-storey shop: plinth, plastered walls, parapet. Front is +Z. */
function shopShell(k: Kit, w: number, d: number, h: number, wall: ColorLike, skirt: ColorLike): void {
  const P = 0.15;
  k.s.block(-w / 2 - 0.04, -0.5, -d / 2 - 0.04, w / 2 + 0.04, P, d / 2 + 0.04, C.concrete, { jitter: 0.02 });
  k.s.box(w, h, d, 0, P + h / 2, 0, wall, { jitter: 0.015 });
  k.s.box(w + 0.012, 0.55, d + 0.012, 0, P + 0.275, 0, skirt, { jitter: 0 });
  k.s.box(w + 0.2, 0.1, d + 0.2, 0, P + h + 0.05, 0, C.concreteDark, { jitter: 0 });
  k.s.box(w + 0.2, 0.2, 0.08, 0, P + h + 0.2, d / 2 + 0.06, shade(C.concreteDark, 0.04), { jitter: 0 });
  // rain stains under the roof lip and a drainpipe on one corner
  k.d.box(w * 0.7, 0.18, 0.01, -w * 0.08, P + h - 0.12, d / 2 + 0.004, shade(wall, -0.1), { jitter: 0.04 });
  k.s.cyl(0.035, P + h + 0.1, w / 2 - 0.1, 0, d / 2 + 0.05, C.ironLight, { seg: 6 });
  k.c.block(-w / 2 - 0.04, -0.5, -d / 2 - 0.04, w / 2 + 0.04, P + h + 0.3, d / 2 + 0.04);
}

/** Wooden window with a cross mullion; the pane glows at night. */
function shopWindow(k: Kit, x: number, y: number, w: number, h: number, frame: ColorLike, glow: number = GLOW.windows, tint: ColorLike = '#3a4a5c'): void {
  k.d.box(w - 0.05, h - 0.05, 0.02, x, y, 0.012, tint, { glow, jitter: 0 });
  k.s.frame(w, h, 0.06, 0.045, x, y, -0.02, frame);
  k.s.box(0.03, h - 0.04, 0.03, x, y, 0.03, frame, { jitter: 0 });
  k.s.box(w - 0.04, 0.03, 0.03, x, y + h * 0.18, 0.03, frame, { jitter: 0 });
  k.s.box(w + 0.1, 0.05, 0.1, x, y - h / 2 - 0.03, 0.05, C.concrete, { jitter: 0 });
}

/** Leaning shade tree with a whitewashed trunk (every street tree was limed). */
function streetTree(k: Kit, r: () => number, scale = 0.85): void {
  roundTree(k, r, { scale, leaf: C.pagodaLeaf, leafAlt: C.pagodaLeafLight });
  k.s.cyl(0.15 * scale + 0.01, 0.5, 0, 0, 0, C.limewash, { seg: 6, rTop: 0.12 * scale });
}

// ------------------------------------------------------------------ barber

/** 理发店: white-tiled front, a big window with a mirror shelf, a doorway with a cloth
 * curtain, red-white awning, the chair outside under the tree. Front +Z. */
function barberShop(k: Kit): void {
  const w = 2.8, d = 2.0, h = 1.95, P = 0.15;
  shopShell(k, w, d, h, '#eef0ea', '#9cc3c8');
  const f = k.at(0, 0, d / 2);
  // white glazed tiles across the front, grout lines
  f.s.box(w + 0.01, 1.2, 0.015, 0, P + 0.6, 0.006, '#f4f6f2', { jitter: 0 });
  for (let i = 1; i < 10; i++) f.d.box(0.008, 1.2, 0.02, -w / 2 + i * w / 10, P + 0.6, 0.008, '#d2d8d6', { jitter: 0 });
  for (let j = 1; j < 4; j++) f.d.box(w, 0.008, 0.02, 0, P + j * 0.3, 0.008, '#d2d8d6', { jitter: 0 });
  // the big window: a long mirror and a shelf of bottles seen inside
  f.d.box(1.35, 0.95, 0.02, -0.55, P + 1.15, 0.018, '#465a6e', { glow: GLOW.windows, jitter: 0 });
  f.d.box(1.1, 0.42, 0.012, -0.55, P + 1.3, 0.03, '#b9d6e2', { glow: GLOW.windows, jitter: 0 });
  for (let i = 0; i < 7; i++) f.d.cyl(0.025, 0.09, -1.0 + i * 0.14, P + 0.98, 0.035, ['#e8c547', '#8fd0a8', '#e0524a', '#f3efe4'][i % 4], { seg: 5, jitter: 0.03 });
  f.s.frame(1.45, 1.05, 0.06, 0.05, -0.55, P + 1.15, -0.02, C.ironBlue);
  f.s.box(0.03, 0.95, 0.03, -0.55, P + 1.15, 0.03, C.ironBlue, { jitter: 0 });
  // 理发 painted on the glass in red
  sign(f, '理发', 0.55, 0.26, -0.55, P + 0.86, 0.036, { bg: '#465a6e', fg: '#e0524a', font: 'hei', weight: 900 });
  // doorway with a white cloth curtain, a blue band across it
  f.d.box(0.72, 1.4, 0.02, 0.85, P + 0.7, 0.012, '#262433', { jitter: 0 });
  f.s.box(0.66, 1.18, 0.02, 0.85, P + 0.79, 0.04, '#f3f1ea', { jitter: 0 });
  f.s.box(0.66, 0.1, 0.022, 0.85, P + 0.6, 0.041, '#3e6a9f', { jitter: 0 });
  f.s.box(0.02, 1.16, 0.024, 0.85, P + 0.8, 0.043, '#dcd8cc', { jitter: 0 });
  f.s.frame(0.8, 1.5, 0.06, 0.05, 0.85, P + 0.75, -0.02, C.ironBlue);
  f.s.box(0.95, 0.1, 0.5, 0.85, 0.05, 0.25, C.concrete, { jitter: 0.02 });
  f.c.box(0.95, 0.1, 0.5, 0.85, 0.05, 0.25);
  // signboard: white with red letters, on the roof edge
  const SY = P + h + 0.38;
  for (const x of [-1.0, 1.0]) f.s.box(0.05, 0.36, 0.05, x, P + h + 0.05, -0.06, C.ironLight, { jitter: 0 });
  f.s.box(2.4, 0.42, 0.06, 0, SY, -0.02, '#f6f3ea', { jitter: 0 });
  f.s.frame(2.48, 0.5, 0.05, 0.04, 0, SY, -0.045, '#b63a30');
  sign(f, '理发', 0.9, 0.36, -0.3, SY, 0.015, { bg: '#f6f3ea', fg: '#b63a30', font: 'kai', weight: 900 });
  sign(f, '男女', 0.5, 0.3, 0.75, SY, 0.015, { bg: '#f6f3ea', fg: '#2f4f8a', font: 'hei', weight: 700 });
  awningOn(f, -0.55, P + 1.85, 1.6, [C.awningRed, C.awningWhite], 0.55, 0.25);
}

/** The spinning pole lamp: a glass cylinder with red, white and blue spirals. */
function barberPole(ctx: Ctx, frame: Frame, x: number, z: number, yaw: number): void {
  const { b } = ctx;
  const k = b.on(frame, x, z, yaw);
  // wall bracket and the caps
  k.s.box(0.05, 0.05, 0.22, 0, 1.55, -0.11, C.ironLight, { jitter: 0 });
  k.s.cyl(0.095, 0.06, 0, 1.0, 0, C.ironLight, { seg: 10 });
  k.s.cyl(0.095, 0.05, 0, 1.56, 0, C.ironLight, { seg: 10 });
  k.s.ball(0.07, 0, 1.62, 0, C.ironLight, { detail: 0, scale: [1, 0.6, 1] });
  k.s.cyl(0.03, 1.0, 0, 0, 0, C.ironLight, { seg: 5 });
  const poleFrame = b.frameOn(frame, x, z, yaw);
  const part = new Part(ctx, frameRoot(ctx, poleFrame), poleFrame, new Vector3(0, 1.06, 0), 61);
  part.kit.d.cyl(0.072, 0.5, 0, 0, 0, '#f4f2ec', { glow: GLOW.arcade, seg: 10, jitter: 0 });
  const colors = ['#e0524a', '#f8f6f0', '#3e6a9f'];
  for (let s = 0; s < 3; s++) for (let j = 0; j < 10; j++) {
    const a = s * Math.PI * 2 / 3 + j * 0.42, r = 0.076;
    part.kit.d.box(0.05, 0.055, 0.01, Math.cos(a) * r, 0.03 + j * 0.048, Math.sin(a) * r, colors[s], { rot: [0, Math.PI / 2 - a, 0], glow: GLOW.arcade, jitter: 0 });
  }
  part.mount();
  addHalo(k.p(0, 1.3, 0), 0.5, GLOW.arcade);
  b.onUpdate(time => { part.group.rotation.y = -time * 2.2; });
}

/** Heavy old barber chair: cast-iron pedestal, red leatherette seat, footrest. Faces +Z. */
function barberChair(k: Kit): void {
  k.s.cyl(0.24, 0.05, 0, 0, 0, C.coalBlack, { seg: 10 });
  k.s.cyl(0.07, 0.2, 0, 0.05, 0, C.ironLight, { seg: 8 });
  k.s.box(0.5, 0.08, 0.48, 0, 0.27, 0, '#b8403a', { jitter: 0 });
  k.s.box(0.5, 0.04, 0.5, 0, 0.23, 0, C.ironLight, { jitter: 0 });
  k.s.box(0.48, 0.62, 0.09, 0, 0.6, -0.24, '#b8403a', { rot: [-0.12, 0, 0], jitter: 0 });
  k.s.box(0.22, 0.12, 0.07, 0, 0.98, -0.28, '#b8403a', { rot: [-0.12, 0, 0], jitter: 0 });
  for (const s of [-1, 1]) {
    k.s.box(0.07, 0.05, 0.46, s * 0.28, 0.48, 0.0, C.enamelWhite, { jitter: 0 });
    k.s.rod(s * 0.28, 0.25, 0.18, s * 0.28, 0.46, 0.18, 0.018, C.ironLight, { seg: 4 });
  }
  k.s.box(0.36, 0.03, 0.16, 0, 0.1, 0.38, C.ironLight, { rot: [0.3, 0, 0], jitter: 0 });
  k.s.rod(0, 0.2, 0.2, 0, 0.11, 0.33, 0.015, C.ironLight, { seg: 4 });
  k.c.box(0.62, 1.0, 0.62, 0, 0.5, -0.05);
}

/** 脸盆架: a wooden washstand with an enamel basin and a towel on the rail. */
function basinStand(k: Kit): void {
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2;
    k.s.rod(Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17, Math.cos(a) * 0.15, 0.62, Math.sin(a) * 0.15, 0.018, C.woodDark, { seg: 4 });
  }
  k.s.rod(0, 0.62, -0.15, 0, 1.05, -0.17, 0.016, C.woodDark, { seg: 4 });
  k.s.rod(-0.14, 0.98, -0.17, 0.14, 0.98, -0.17, 0.012, C.woodDark, { seg: 4 });
  k.s.box(0.16, 0.3, 0.012, 0.0, 0.83, -0.155, '#f3f1ea', { jitter: 0 });
  k.s.box(0.16, 0.04, 0.014, 0.0, 0.76, -0.152, '#e0524a', { jitter: 0 });
  k.s.cyl(0.15, 0.08, 0, 0.6, 0, C.enamelWhite, { seg: 10, rTop: 0.2 });
  k.d.cyl(0.2, 0.012, 0, 0.675, 0, C.plasticBlue, { seg: 10, jitter: 0 });
  k.d.cyl(0.17, 0.01, 0, 0.66, 0, '#cfe6ee', { seg: 10, jitter: 0 });
  k.c.cyl(0.2, 1.0, 0, 0, 0, undefined, { seg: 6 });
}

/** Mirror on a stand facing the chair, so the customer can watch his own haircut. */
function standMirror(k: Kit): void {
  k.s.rod(0, 0, 0, 0, 1.0, 0, 0.022, C.woodDark, { seg: 5 });
  k.s.box(0.3, 0.03, 0.3, 0, 0.015, 0, C.woodDark, { jitter: 0 });
  k.s.box(0.4, 0.5, 0.04, 0, 1.15, 0, C.woodDark, { jitter: 0 });
  k.d.box(0.33, 0.43, 0.012, 0, 1.15, -0.026, '#cfe6ee', { jitter: 0 });
  k.c.cyl(0.12, 1.4, 0, 0, 0, undefined, { seg: 5 });
}

// ------------------------------------------------------------------ arcade

/** One upright arcade cabinet, screen toward +Z. */
function cabinet(k: Kit, body: ColorLike, screen: ColorLike): void {
  k.s.box(0.44, 1.05, 0.5, 0, 0.525, 0, body, { jitter: 0.02 });
  k.s.box(0.44, 0.22, 0.32, 0, 1.12, -0.09, shade(body, -0.15), { jitter: 0 });
  k.d.box(0.4, 0.14, 0.012, 0, 1.12, 0.075, '#f2d04a', { glow: GLOW.arcade, jitter: 0 });
  k.d.box(0.34, 0.28, 0.02, 0, 0.86, 0.22, screen, { rot: [-0.25, 0, 0], glow: GLOW.arcade, jitter: 0 });
  k.s.box(0.44, 0.08, 0.2, 0, 0.62, 0.32, shade(body, 0.1), { jitter: 0 });
  k.s.cyl(0.012, 0.07, -0.1, 0.66, 0.34, C.coal, { seg: 4 });
  k.s.ball(0.025, -0.1, 0.73, 0.34, C.red, { detail: 0 });
  for (let i = 0; i < 3; i++) k.d.cyl(0.018, 0.012, 0.04 + i * 0.06, 0.66, 0.36, ['#e0524a', '#f2d04a', '#4c8fd1'][i], { seg: 6, glow: GLOW.arcade, jitter: 0 });
}

/** 游戏厅: a plastered hall with a strip curtain over the door and a window onto the
 * cabinets inside. Built as walls around a dark room so the screens show through. */
function arcade(k: Kit): void {
  const w = 3.2, d = 2.3, h = 2.05, P = 0.15, T = 0.12;
  const wall = '#e9dfc6', skirt = '#6f8a74';
  k.s.block(-w / 2 - 0.04, -0.5, -d / 2 - 0.04, w / 2 + 0.04, P, d / 2 + 0.04, C.concrete, { jitter: 0.02 });
  k.s.box(w - 0.1, 0.02, d - 0.1, 0, P + 0.01, 0, '#4a4650', { jitter: 0 });
  // back and side walls
  k.s.box(w, h, T, 0, P + h / 2, -d / 2 + T / 2, wall, { jitter: 0.015 });
  for (const s of [-1, 1]) k.s.box(T, h, d, s * (w / 2 - T / 2), P + h / 2, 0, wall, { jitter: 0.015 });
  // front wall around a doorway (x 0.55..1.35) and a window (x −1.15..−0.15)
  const fz = d / 2 - T / 2;
  const front = (x0: number, x1: number, y0: number, y1: number) => k.s.block(x0, P + y0, fz - T / 2, x1, P + y1, fz + T / 2, wall, { jitter: 0.015 });
  front(-w / 2, -1.15, 0, h); front(-0.15, 0.55, 0, h); front(1.35, w / 2, 0, h);
  front(-1.15, -0.15, 0, 0.7); front(-1.15, -0.15, 1.5, h); front(0.55, 1.35, 1.45, h);
  for (const s of [-1, 1]) k.s.box(T + 0.012, 0.5, d + 0.012, s * (w / 2 - T / 2), P + 0.25, 0, skirt, { jitter: 0 });
  k.s.box(w + 0.012, 0.5, T + 0.012, 0, P + 0.25, -d / 2 + T / 2, skirt, { jitter: 0 });
  for (const [x0, x1] of [[-w / 2, -1.15], [-1.15, -0.15], [-0.15, 0.55], [1.35, w / 2]] as const) k.s.block(x0, P, fz - T / 2 - 0.006, x1, P + 0.5, fz + T / 2 + 0.006, skirt, { jitter: 0 });
  // roof and parapet
  k.s.box(w + 0.2, 0.12, d + 0.2, 0, P + h + 0.06, 0, C.concreteDark, { jitter: 0 });
  k.s.box(w + 0.2, 0.18, 0.08, 0, P + h + 0.21, d / 2 + 0.06, shade(C.concreteDark, 0.04), { jitter: 0 });
  // inside: a dim ceiling lamp and the cabinets in two rows
  k.d.box(w - 0.3, 0.02, d - 0.3, 0, P + h - 0.02, 0, '#2f2c38', { jitter: 0 });
  const bodies = ['#2f3f7a', '#7a2f3a', '#2f6a5a', '#3a3a48', '#6a4a8a'];
  const screens = ['#7fd0f0', '#f08ac0', '#a0f0a0', '#f0d070', '#90b0ff'];
  for (let i = 0; i < 4; i++) cabinet(k.at(-1.15 + i * 0.62, P, -0.62), bodies[i], screens[i]);
  cabinet(k.at(0.95, P, 0.05, Math.PI / 2), bodies[4], screens[4]);
  // two kids glued to a screen: just their backs and stools
  for (const x of [-0.53, 0.09]) {
    k.s.cyl(0.12, 0.38, x, P, -0.05, '#c9a46a', { seg: 8 });
    k.s.box(0.24, 0.32, 0.16, x, P + 0.58, -0.05, x < 0 ? '#e0524a' : '#f4f2ea', { jitter: 0.02 });
    k.s.ball(0.13, x, P + 0.88, -0.05, '#2b2420', { detail: 1 });
  }
  // the window: dark glass with the screens glowing behind it
  k.d.box(1.0, 0.8, 0.012, -0.65, P + 1.1, fz + T / 2 + 0.004, '#1e2030', { jitter: 0 });
  const fk = k.at(0, 0, fz + T / 2);
  fk.s.frame(1.06, 0.86, 0.06, 0.05, -0.65, P + 1.1, -0.03, '#4f6e8a');
  fk.s.box(0.03, 0.8, 0.03, -0.65, P + 1.1, 0.02, '#4f6e8a', { jitter: 0 });
  // plastic strip curtain in the doorway, a gap where someone just went in
  for (let i = 0; i < 9; i++) {
    if (i === 4 || i === 5) continue;
    fk.s.box(0.07, 1.35, 0.012, 0.6 + i * 0.087, P + 0.78, 0.01, i % 2 ? '#c9e3e6' : '#a9cfd6', { rot: [0, (i - 4) * 0.08, 0], jitter: 0 });
  }
  fk.s.box(0.88, 0.05, 0.05, 0.95, P + 1.45, 0.02, C.ironLight, { jitter: 0 });
  fk.s.box(0.95, 0.1, 0.5, 0.95, 0.05, 0.25, C.concrete, { jitter: 0.02 });
  fk.c.box(0.95, 0.1, 0.5, 0.95, 0.05, 0.25);
  // signboard: yellow light box with red characters
  const SY = P + h + 0.4;
  fk.s.box(2.6, 0.5, 0.12, 0, SY, -0.02, '#f2d04a', { jitter: 0 });
  fk.d.box(2.5, 0.42, 0.02, 0, SY, 0.045, '#f6dc68', { glow: GLOW.arcade, jitter: 0 });
  for (const x of [-1.0, 1.0]) fk.s.box(0.05, 0.36, 0.05, x, P + h + 0.08, -0.08, C.ironLight, { jitter: 0 });
  sign(fk, '游戏厅', 1.6, 0.38, 0, SY, 0.06, { bg: '#f6dc68', fg: '#c0392b', font: 'hei', weight: 900 });
  addHalo(fk.p(0, SY, 0.2), 1.0, GLOW.arcade);
  addHalo(fk.p(0.95, P + 0.9, 0.2), 0.7, GLOW.arcade);
  // a chalked notice by the door (prices as tokens, the way it was)
  sign(fk, '一毛一个币', 0.42, 0.16, 0.28, P + 1.25, 0.004, { bg: '#2a3a32', fg: '#f6f2e6', font: 'hei', weight: 600 });
  // walls collide; the doorway is blocked a step inside so the camera never squeezes in
  k.c.block(-w / 2 - 0.04, -0.5, -d / 2 - 0.04, w / 2 + 0.04, P + h + 0.3, fz - T / 2 - 0.15);
  k.c.block(-w / 2, P, fz - T, w / 2, P + h, fz + T / 2);
}

// ------------------------------------------------------------------ stalls

/** A striped watermelon (dark meridian bands over green) of radius r. */
function melon(k: Kit, x: number, y: number, z: number, r: number, yaw: number): void {
  const m = k.at(x, y, z, yaw);
  m.s.ball(r, 0, 0, 0, '#5f9a3f', { detail: 1, scale: [1, 0.86, 1.18], jitter: 0.05 });
  for (let i = 0; i < 4; i++) m.s.ball(r * 1.012, 0, 0, 0, '#2f5a2a', { detail: 0, scale: [0.2, 0.87, 1.19], rot: [0, 0, i * Math.PI / 4], jitter: 0.03 });
}

/** 西瓜摊: melons heaped on straw, one cut open, a hand scale, a big umbrella, a cot. */
function melonStall(k: Kit, r: () => number): void {
  // straw under the heap
  k.s.cyl(0.75, 0.04, 0, 0, 0.1, '#e2c27a', { seg: 10 });
  const heap: [number, number, number][] = [];
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; heap.push([Math.cos(a) * 0.48, 0.17, 0.1 + Math.sin(a) * 0.42]); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4; heap.push([Math.cos(a) * 0.22, 0.42, 0.1 + Math.sin(a) * 0.2]); }
  heap.push([0, 0.66, 0.1]);
  heap.forEach(([x, y, z], i) => melon(k, x, y, z, 0.18 + (i % 3) * 0.015, r() * 3));
  k.c.cyl(0.72, 0.8, 0, 0, 0.1, undefined, { seg: 8 });
  // a low table with the cut melon and slices
  const t = k.at(0.25, 0, -0.85);
  t.s.box(0.7, 0.04, 0.45, 0, 0.45, 0, C.woodLight, { jitter: 0 });
  for (const [x, z] of [[-0.3, -0.18], [0.3, -0.18], [-0.3, 0.18], [0.3, 0.18]]) t.s.box(0.03, 0.45, 0.03, x, 0.225, z, C.woodDark, { jitter: 0 });
  t.s.ball(0.18, -0.12, 0.47, 0, '#5f9a3f', { detail: 1, scale: [1, 0.9, 1.15] });
  t.s.cyl(0.17, 0.012, -0.12, 0.6, 0, '#e8403a', { seg: 10, rot: [0, 0, 0], jitter: 0 });
  t.s.cyl(0.18, 0.006, -0.12, 0.598, 0, '#f3efd0', { seg: 10, jitter: 0 });
  for (let i = 0; i < 6; i++) { const a = i * 1.1; t.s.box(0.012, 0.004, 0.02, -0.12 + Math.cos(a) * 0.08, 0.614, Math.sin(a) * 0.08, C.coalBlack, { jitter: 0 }); }
  for (let i = 0; i < 3; i++) {
    const sx = 0.12 + i * 0.09;
    t.s.wedge(0.06, 0.12, 0.16, sx, 0.47, 0.05, '#e8403a', { rot: [0, 0.3, 0], jitter: 0.03 });
    t.s.box(0.065, 0.02, 0.16, sx, 0.475, 0.05, '#4f8a3a', { rot: [0, 0.3, 0], jitter: 0 });
  }
  t.c.box(0.7, 0.5, 0.45, 0, 0.25, 0);
  // a hand scale (杆秤) hanging from the umbrella pole
  const p = k.at(0.85, 0, -0.35);
  p.s.cyl(0.03, 2.2, 0, 0, 0, C.woodDark, { seg: 5 });
  p.c.cyl(0.05, 2.0, 0, 0, 0, undefined, { seg: 5 });
  p.s.cone(1.15, 0.45, 0, 2.05, 0, '#3e7ab4', { seg: 10 });
  p.s.cone(0.32, 0.11, 0, 2.43, 0, '#f4f2ea', { seg: 10 });
  for (let i = 0; i < 20; i++) {
    const a = i / 20 * Math.PI * 2;
    p.s.box(0.36, 0.1, 0.02, Math.cos(a) * 1.12, 2.01, Math.sin(a) * 1.12, i % 2 ? '#f4f2ea' : '#3e7ab4', { rot: [0, Math.PI / 2 - a, 0], jitter: 0 });
  }
  p.s.rod(0.03, 1.35, 0, 0.42, 1.32, 0, 0.012, '#b8924a', { seg: 4 });
  p.s.rod(0.4, 1.32, 0, 0.4, 1.12, 0, 0.004, C.coal, { seg: 3 });
  p.s.cyl(0.08, 0.02, 0.4, 1.1, 0, C.ironLight, { seg: 8 });
  p.s.cyl(0.03, 0.05, 0.12, 1.24, 0, C.coalBlack, { seg: 6 });
  // the cot where he naps through the hot hours
  const cot = k.at(-0.95, 0, -0.95, 1.2);
  cot.s.box(0.6, 0.04, 1.4, 0, 0.36, 0, '#d8b56a', { jitter: 0 });
  for (let i = 0; i < 6; i++) cot.s.box(0.62, 0.012, 0.02, 0, 0.385, -0.6 + i * 0.24, '#b8924a', { jitter: 0 });
  for (const s of [-1, 1]) {
    cot.s.rod(-0.28, 0, s * 0.6, 0.28, 0.36, s * 0.6, 0.016, '#b8924a', { seg: 4 });
    cot.s.rod(0.28, 0, s * 0.6, -0.28, 0.36, s * 0.6, 0.016, '#b8924a', { seg: 4 });
  }
  cot.s.box(0.32, 0.08, 0.3, 0, 0.42, -0.5, '#f3efe4', { jitter: 0.02 });
  cot.c.box(0.62, 0.42, 1.42, 0, 0.21, 0);
  // the price on a piece of cardboard propped in the heap
  const cb = k.at(-0.55, 0, -0.35, 0.6);
  cb.s.box(0.4, 0.28, 0.02, 0, 0.32, 0, '#c9a26e', { rot: [-0.25, 0, 0], jitter: 0.03 });
  sign(cb, '沙瓤', 0.32, 0.18, 0, 0.34, 0.03, { bg: '#c9a26e', fg: '#b63a30', font: 'kai', weight: 900 });
}

/** 小人书摊: a leaning board of picture books, a bench of books, little stools. */
function bookStall(k: Kit, r: () => number): void {
  // display board leaning on two posts, rows of covers on string
  for (const x of [-0.75, 0.75]) k.s.rod(x, 0, -0.3, x, 1.35, -0.42, 0.025, C.woodDark, { seg: 4 });
  k.s.box(1.6, 1.05, 0.04, 0, 0.78, -0.37, C.woodLight, { rot: [-0.1, 0, 0], jitter: 0.02 });
  const covers = ['#e0524a', '#4c8fd1', '#f2c14a', '#6fb65a', '#e98b9c', '#8a6bc0', '#f08a3c', '#3f8a63'];
  for (let row = 0; row < 3; row++) for (let i = 0; i < 7; i++) {
    const x = -0.63 + i * 0.21, y = 0.46 + row * 0.3;
    const cov = covers[(row * 7 + i * 3) % covers.length];
    k.s.box(0.15, 0.2, 0.012, x, y + 0.08, -0.33 + (y - 0.78) * 0.1, '#f6f2e6', { rot: [-0.1, 0, 0], jitter: 0.03 });
    k.s.box(0.13, 0.11, 0.014, x, y + 0.1, -0.325 + (y - 0.78) * 0.1, cov, { rot: [-0.1, 0, 0], jitter: 0.05 });
    k.s.box(0.13, 0.025, 0.014, x, y + 0.01, -0.325 + (y - 0.78) * 0.1, '#2a2c3a', { rot: [-0.1, 0, 0], jitter: 0 });
  }
  sign(k.at(0, 0, -0.32), '小人书', 0.6, 0.2, 0, 1.38, -0.02, { bg: '#f6f2e6', fg: '#b63a30', font: 'kai', weight: 900, sub: '二分一本' });
  k.s.box(0.64, 0.26, 0.02, 0, 1.38, -0.37, C.woodDark, { jitter: 0 });
  k.c.box(1.7, 1.3, 0.3, 0, 0.65, -0.4);
  // long low bench with stacks of books
  const bench = k.at(0, 0, 0.15);
  bench.s.box(1.4, 0.04, 0.3, 0, 0.3, 0, C.woodLight, { jitter: 0 });
  for (const x of [-0.6, 0.6]) bench.s.box(0.04, 0.3, 0.26, x, 0.15, 0, C.woodDark, { jitter: 0 });
  for (let i = 0; i < 5; i++) {
    const n = 2 + Math.floor(r() * 3);
    for (let j = 0; j < n; j++) bench.s.box(0.16, 0.025, 0.12, -0.5 + i * 0.25 + (r() - 0.5) * 0.03, 0.335 + j * 0.026, (r() - 0.5) * 0.06, covers[(i + j) % covers.length], { rot: [0, (r() - 0.5) * 0.3, 0], jitter: 0.05 });
  }
  bench.c.box(1.4, 0.34, 0.3, 0, 0.17, 0);
  // small stools in a row for the readers, one with an open book left on it
  const stools: [number, number][] = [[-0.6, 0.75], [-0.1, 0.85], [0.45, 0.72], [0.9, 0.4]];
  stools.forEach(([x, z], i) => {
    const s = k.at(x, 0, z, (r() - 0.5) * 0.6);
    s.s.box(0.28, 0.035, 0.18, 0, 0.22, 0, ['#c99a5e', '#b8403a', '#4c7aa8', '#c99a5e'][i], { jitter: 0.02 });
    for (const sx of [-0.11, 0.11]) s.s.box(0.03, 0.22, 0.16, sx, 0.11, 0, C.woodDark, { jitter: 0 });
  });
  k.at(-0.1, 0.24, 0.85).s.box(0.2, 0.012, 0.13, 0, 0.0, 0, '#f6f2e6', { jitter: 0 }).box(0.008, 0.016, 0.13, 0, 0.004, 0, '#2a2c3a', { jitter: 0 });
}

/** 邮筒: the green round post box with a slot and a white plate. */
function postBox(k: Kit): void {
  k.s.cyl(0.17, 0.08, 0, 0, 0, C.concreteDark, { seg: 10 });
  k.s.cyl(0.21, 0.95, 0, 0.08, 0, '#2f7a4a', { seg: 14 });
  k.s.ball(0.21, 0, 1.03, 0, '#2f7a4a', { detail: 1, scale: [1, 0.55, 1] });
  k.s.cyl(0.225, 0.04, 0, 1.0, 0, shade('#2f7a4a', -0.15), { seg: 14 });
  k.s.box(0.18, 0.025, 0.04, 0, 0.82, 0.2, C.coalBlack, { jitter: 0 });
  k.s.box(0.14, 0.1, 0.02, 0, 0.55, 0.205, C.enamelWhite, { jitter: 0 });
  sign(k, '信', 0.1, 0.09, 0, 0.55, 0.218, { bg: C.enamelWhite, fg: '#2f7a4a', font: 'hei', weight: 900 });
  k.c.cyl(0.24, 1.2, 0, 0, 0, undefined, { seg: 8 });
}

/** 报刊亭: a little green booth, flap open, magazines pegged across the front. */
function kiosk(k: Kit): void {
  const w = 1.15, d = 0.85, h = 1.65;
  k.s.box(w, h, d, 0, h / 2, 0, '#3f7a5a', { jitter: 0.02 });
  k.s.box(w + 0.16, 0.08, d + 0.2, 0, h + 0.04, 0, shade('#3f7a5a', -0.2), { jitter: 0 });
  k.s.box(w + 0.18, 0.06, 0.55, 0, h - 0.02, d / 2 + 0.26, '#3f7a5a', { rot: [-0.25, 0, 0], jitter: 0 });
  k.d.box(w - 0.15, 0.6, 0.02, 0, 1.1, d / 2 + 0.006, '#2a2c3a', { glow: GLOW.windows, jitter: 0 });
  k.s.box(w, 0.04, 0.3, 0, 0.8, d / 2 + 0.15, C.woodLight, { jitter: 0 });
  // papers on the counter, magazines on strings across the opening
  for (let i = 0; i < 4; i++) k.s.box(0.22, 0.02, 0.17, -0.38 + i * 0.25, 0.83, d / 2 + 0.15, i % 2 ? '#ece6d8' : '#e6dcc4', { rot: [0, (i - 1.5) * 0.06, 0], jitter: 0.02 });
  for (let i = 0; i < 5; i++) {
    k.s.box(0.16, 0.22, 0.01, -0.42 + i * 0.21, 1.22, d / 2 + 0.03, ['#e0524a', '#f2c14a', '#4c8fd1', '#e98b9c', '#6fb65a'][i], { jitter: 0.04 });
    k.s.box(0.12, 0.06, 0.012, -0.42 + i * 0.21, 1.26, d / 2 + 0.032, '#f6f2e6', { jitter: 0 });
  }
  k.s.rod(-w / 2, 1.36, d / 2 + 0.03, w / 2, 1.36, d / 2 + 0.03, 0.005, C.coal, { seg: 3 });
  sign(k, '书报', 0.5, 0.2, 0, h - 0.15, d / 2 + 0.52, { bg: '#f6f2e6', fg: '#2f553a', font: 'hei', weight: 800 });
  k.c.box(w, h, d, 0, h / 2, 0);
}

// ------------------------------------------------------------------ popcorn

/** 崩爆米花: the black pear-shaped pressure cooker on its cradle over a little stove,
 * the crank on the man's side. Cooker lies along X, mouth toward +X. */
function popcornRig(k: Kit): void {
  // the little coal stove with a fire showing
  k.s.cyl(0.17, 0.32, 0, 0, 0, '#5a5650', { seg: 10, rTop: 0.15 });
  k.d.box(0.12, 0.08, 0.02, 0, 0.12, 0.165, '#f08a3c', { glow: GLOW.stove, jitter: 0 });
  k.d.cyl(0.13, 0.02, 0, 0.32, 0, '#f2994a', { seg: 10, glow: GLOW.stove, jitter: 0 });
  // cradle
  for (const x of [-0.32, 0.32]) {
    k.s.rod(x, 0, -0.12, x, 0.45, 0, 0.015, C.coalBlack, { seg: 4 });
    k.s.rod(x, 0, 0.12, x, 0.45, 0, 0.015, C.coalBlack, { seg: 4 });
  }
  // the cooker: fat body, conical nose, pressure gauge, lid clamp
  const ck = k.at(0, 0.46, 0);
  ck.s.ball(0.2, 0, 0, 0, '#2a2a30', { detail: 1, scale: [1.35, 1, 1] });
  ck.s.cone(0.16, 0.3, 0.22, 0, 0, '#2a2a30', { rot: [0, 0, -Math.PI / 2], seg: 10 });
  ck.s.cyl(0.07, 0.06, 0.5, 0, 0, '#3a3a40', { rot: [0, 0, -Math.PI / 2], seg: 8 });
  ck.s.cyl(0.035, 0.06, -0.05, 0.19, 0, C.ironLight, { seg: 6 });
  ck.s.cyl(0.05, 0.02, -0.05, 0.25, 0, C.enamelWhite, { seg: 8 });
  ck.s.rod(-0.27, 0, 0, -0.42, 0, 0, 0.02, C.ironLight, { seg: 4 });
  ck.s.rod(-0.42, 0, 0, -0.42, 0.0, -0.18, 0.016, C.ironLight, { seg: 4 });
  ck.s.rod(-0.42, 0, -0.18, -0.52, 0, -0.18, 0.02, '#b8924a', { seg: 4 });
  k.c.box(1.0, 0.7, 0.45, 0, 0.35, 0);
  // a basin of popped rice and a row of kids' mugs waiting their turn
  k.s.cyl(0.2, 0.1, 0.45, 0, 0.45, C.enamelWhite, { seg: 10, rTop: 0.25 });
  for (let i = 0; i < 10; i++) { const a = i * 2.4, rr = (i % 3) * 0.06; k.s.ball(0.05, 0.45 + Math.cos(a) * rr, 0.12, 0.45 + Math.sin(a) * rr, '#fbf6e6', { detail: 0 }); }
  for (let i = 0; i < 4; i++) k.s.cyl(0.05, 0.1, -0.35 + i * 0.15, 0, 0.45, [C.enamelWhite, C.plasticRed, '#e8c547', C.plasticBlue][i], { seg: 7 });
}

/** The long sack the cooker bangs into, lying along local +X from its tyre-rubber mouth
 * at the origin (its own ground-snapped kit: the street climbs toward the boiler house). */
function popcornSack(k: Kit): void {
  ring(k.at(0, 0.2, 0, Math.PI / 2), 0, 0, 0, 0.18, 0.03, C.coalBlack, 10);
  k.s.barrelX(0.17, 1.1, 0.6, 0.17, 0, '#c9b48a', { seg: 8 });
  k.s.ball(0.17, 1.15, 0.17, 0, '#c9b48a', { detail: 0, scale: [0.8, 1, 1] });
  for (let i = 0; i < 4; i++) k.s.box(0.02, 0.3, 0.3, 0.3 + i * 0.25, 0.17, 0, shade('#c9b48a', -0.1), { jitter: 0 });
  k.c.box(1.3, 0.35, 0.36, 0.6, 0.17, 0);
  // spilled popcorn on the ground by the sack
  for (let i = 0; i < 14; i++) { const a = i * 1.7; k.s.octa(0.03, 0.3 + Math.cos(a) * 0.4, 0.02, -0.4 + Math.sin(a) * 0.12, '#fbf6e6'); }
}

// ------------------------------------------------------------------ row behind the stalls

/** 照相馆 and a grain shop under one tiled roof (front +Z). */
function photoRow(k: Kit): void {
  const w = 3.6, d = 1.9, h = 1.85, P = 0.14;
  k.s.block(-w / 2 - 0.04, -0.5, -d / 2 - 0.04, w / 2 + 0.04, P, d / 2 + 0.04, C.concrete, { jitter: 0.02 });
  k.s.box(w, h, d, 0, P + h / 2, 0, C.redBrick, { jitter: 0.015 });
  for (const t of [0.3, 0.62, 0.9]) k.d.box(w + 0.012, 0.024, d + 0.012, 0, P + h * t, 0, C.redBrickDark, { jitter: 0.04 });
  // tiled gable roof, ridge along X
  const roof = k.at(0, P + h, 0, Math.PI / 2);
  roof.s.gable(d - 0.02, 0.62, w - 0.04, 0, 0, 0, C.redBrick, { jitter: 0 });
  const slope = 0.62 / (d / 2), theta = Math.atan(slope), run = (d / 2 + 0.25) / Math.cos(theta) + 0.02;
  for (const side of [-1, 1]) {
    roof.s.box(run, 0.07, w + 0.3, side * (d / 2 + 0.25) / 2, 0.62 - (0.62 + 0.25 * slope) / 2, 0, '#6d7177', { rot: [0, 0, -side * theta], jitter: 0.02 });
    for (let i = 1; i < 5; i++) { const t = i / 5; roof.s.box(0.05, 0.04, w + 0.28, side * (d / 2) * (1 - t), slope * (d / 2) * t + 0.05, 0, '#5c6066', { rot: [0, 0, -side * theta], jitter: 0 }); }
  }
  roof.s.box(0.12, 0.09, w + 0.32, 0, 0.66, 0, '#55595e', { jitter: 0 });
  k.c.block(-w / 2 - 0.04, -0.5, -d / 2 - 0.04, w / 2 + 0.04, P + h + 0.7, d / 2 + 0.04);
  const f = k.at(0, 0, d / 2);
  // photo studio (left): display window of portraits, a door
  f.d.box(1.1, 0.85, 0.02, -1.1, P + 1.05, 0.012, '#3a4a5c', { glow: GLOW.windows, jitter: 0 });
  const frames = ['#f2ece0', '#e6dcc4', '#f6f2e6'];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    const x = -1.45 + i * 0.35, y = P + 0.86 + j * 0.38;
    f.s.box(0.26, 0.3, 0.012, x, y, 0.03, frames[(i + j) % 3], { jitter: 0 });
    f.s.box(0.18, 0.2, 0.014, x, y + 0.01, 0.034, ['#8fa6b8', '#c9a0a0', '#a6b88f'][(i * 2 + j) % 3], { jitter: 0.04 });
    f.s.ball(0.045, x, y + 0.04, 0.04, '#e8c6a6', { detail: 0, scale: [1, 1.2, 0.4] });
  }
  f.s.frame(1.2, 0.95, 0.06, 0.05, -1.1, P + 1.05, -0.02, '#7a5236');
  f.d.box(0.62, 1.35, 0.02, -0.15, P + 0.68, 0.012, '#4f3a2e', { jitter: 0 });
  f.s.frame(0.72, 1.45, 0.06, 0.05, -0.15, P + 0.72, -0.02, '#7a5236');
  f.s.box(0.58, 0.42, 0.012, -0.15, P + 1.1, 0.028, C.glassBlue, { glow: GLOW.windows, jitter: 0 });
  sign(f, '照相', 0.95, 0.32, -0.75, P + h - 0.08, 0.04, { bg: '#2f4f8a', fg: '#f6f2e6', font: 'kai', weight: 900 });
  f.s.box(1.05, 0.4, 0.04, -0.75, P + h - 0.08, 0.015, '#2f4f8a', { jitter: 0 });
  // grain shop (right): wooden shutter boards stacked by the open front, sacks inside the counter
  f.d.box(1.3, 1.3, 0.02, 0.95, P + 0.75, 0.012, '#3a3530', { glow: GLOW.windows, jitter: 0 });
  f.s.box(1.3, 0.06, 0.4, 0.95, P + 0.72, 0.2, C.woodLight, { jitter: 0 });
  for (let i = 0; i < 4; i++) {
    f.s.cyl(0.13, 0.45, 0.5 + i * 0.3, P + 0.75, -0.1, ['#e2d2a8', '#d8c48e', '#efe2c0', '#d8c48e'][i], { seg: 8, rTop: 0.1 });
    f.s.box(0.18, 0.02, 0.06, 0.5 + i * 0.3, P + 1.2, 0.02, '#f6f2e6', { jitter: 0 });
  }
  for (let i = 0; i < 5; i++) f.s.box(0.24, 1.3, 0.03, 1.68 - (i % 2) * 0.02, P + 0.67, 0.1 + i * 0.035, shade(C.woodLight, -0.05 * (i % 3)), { rot: [0, 0, 0.06], jitter: 0.02 });
  sign(f, '粮油', 0.8, 0.32, 0.95, P + h - 0.08, 0.04, { bg: '#f6f2e6', fg: '#8a2f28', font: 'kai', weight: 900 });
  f.s.box(0.9, 0.4, 0.04, 0.95, P + h - 0.08, 0.015, '#f6f2e6', { jitter: 0 });
  f.s.box(w + 0.1, 0.1, 0.5, 0, 0.05, 0.25, C.concrete, { jitter: 0.02 });
  f.c.box(w + 0.1, 0.1, 0.5, 0, 0.05, 0.25);
}

/** Street lamp: a concrete post with a curved arm and an enamel shade. */
function streetLamp(k: Kit, arm = 0.55): void {
  k.s.cyl(0.06, 2.6, 0, 0, 0, C.concrete, { seg: 6, rTop: 0.045 });
  k.c.cyl(0.08, 2.6, 0, 0, 0, undefined, { seg: 6 });
  k.s.rod(0, 2.5, 0, 0, 2.62, arm * 0.6, 0.02, C.ironLight, { seg: 4 });
  k.s.rod(0, 2.62, arm * 0.6, 0, 2.55, arm, 0.02, C.ironLight, { seg: 4 });
  k.s.cone(0.16, 0.1, 0, 2.42, arm, '#3f6b5a', { seg: 8 });
  k.d.ball(0.06, 0, 2.4, arm, C.glassWarm, { glow: GLOW.lamps, detail: 0, jitter: 0 });
  addHalo(k.p(0, 2.35, arm), 0.8, GLOW.lamps);
}

// ------------------------------------------------------------------ build

export function buildStreet(ctx: Ctx): void {
  const { b, ground, mats } = ctx;
  const r = b.random;
  const frame = streetFrame();
  const on = (x: number, z: number, yaw = 0) => b.on(frame, x, z, yaw, 0, 'street');
  const facingRoad = (x: number) => (x < 0 ? Math.PI / 2 : -Math.PI / 2);

  // ---- ground: brick pavements both sides, packed earth forecourts. The street is
  // short (z −3.9…4.3): the shop sits just past its south end, the boiler house past its north end.
  const brick = [C.redBrickLight, shade(C.redBrickLight, -0.06), mix(C.redBrickLight, C.concrete, 0.4)];
  ground.paved(frame, -1.6, -0.42, -3.9, 4.3, brick, { cell: 0.3, lift: 0.014, stagger: true, seed: 5 });
  ground.paved(frame, 0.42, 1.6, -3.9, 4.3, brick, { cell: 0.3, lift: 0.014, stagger: true, seed: 6 });
  for (const z of [-2.2, 1.6]) ground.disc(subDir(frame, -2.7, z), 1.6, 1.5, '#d6c49c', { frame, lift: 0.01, segments: 16 });
  for (const z of [-2.4, 0.6, 3.0]) ground.disc(subDir(frame, 2.7, z), 1.6, 1.3, '#d6c49c', { frame, lift: 0.01, segments: 16 });
  for (let z = -3.5; z <= 4; z += 2.5) ground.clear(subDir(frame, 0, z), 3.8);

  // ---- south-east side: newspaper kiosk, barber, arcade
  kiosk(on(-2.25, -3.35, facingRoad(-1)));
  // barber shop: front at x −2.7; door toward −Z, window toward +Z (local x = −frame z)
  const shopX = -3.7, shopZ = -1.2;
  barberShop(on(shopX, shopZ, facingRoad(-1)));
  barberPole(ctx, frame, -2.62, shopZ - 1.3, facingRoad(-1));
  // the barber's cassette deck plays dance-pop out of the door; a bike mender calls at the far end
  b.emitter('tune', on(-2.75, shopZ - 0.5).p(0, 1.1, 0), { tune: 'disco', reach: 9, to: 0.95 });
  b.emitter('cry', on(1.1, 3.6).p(0, 1.4, 0), { call: 'bike', reach: 14, every: [40, 75], to: 0.8 });
  // the chair outside before the window, facing the road, mirror on a stand before it
  const chairZ = shopZ + 0.55;
  const chair = on(-1.8, chairZ, facingRoad(-1));
  barberChair(chair);
  b.npcs.customer = chair.anchor(0, 0, 0.02, 0, 1);
  b.npcs.barber = on(-2.36, chairZ, facingRoad(-1)).anchor(0, 0, 0, 0, 1);
  standMirror(on(-1.05, chairZ, facingRoad(-1) + Math.PI));
  basinStand(on(-2.35, chairZ - 0.8));
  const side = on(-2.35, chairZ + 0.6);
  side.s.box(0.36, 0.04, 0.3, 0, 0.55, 0, C.woodLight, { jitter: 0 });
  for (const [x, z] of [[-0.15, -0.12], [0.15, -0.12], [-0.15, 0.12], [0.15, 0.12]]) side.s.box(0.03, 0.55, 0.03, x, 0.275, z, C.woodDark, { jitter: 0 });
  thermos(side, -0.08, 0.57, 0.0);
  side.s.box(0.1, 0.02, 0.06, 0.1, 0.58, 0.05, '#c9ced6', { jitter: 0 });
  side.c.box(0.36, 0.6, 0.3, 0, 0.3, 0);
  streetTree(on(-1.75, 0.45), r, 0.85);
  const arcadeZ = 2.0;
  arcade(on(shopX - 0.05, arcadeZ, facingRoad(-1)));
  // kids' bikes thrown down under the arcade window
  bicycle(on(-2.05, arcadeZ + 0.45, 0.15), C.ironBlue, { collide: true });
  bicycle(on(-2.0, arcadeZ + 1.15, -0.12), '#7a2f2f', { collide: true });

  // ---- north-west side: post box, melon stall, comic books under the big tree, popcorn
  postBox(on(1.35, -3.4, facingRoad(1)));
  melonStall(on(2.35, -2.6, facingRoad(1)), r);
  b.npcs.melonSeller = on(2.0, -1.65, facingRoad(1)).anchor(0, 0, 0, 0, 1);
  pagodaTree(on(3.4, -0.55), r, 0.75);
  bookStall(on(2.35, 0.25, facingRoad(1)), r);
  // the popcorn man on his low stool, the cooker lying along the road between him and
  // the street, its sack pointing north (local +X = frame +Z here)
  const pop = on(2.1, 2.35, -Math.PI / 2);
  popcornRig(pop);
  const sack = on(2.1, 2.35 + 0.82, -Math.PI / 2);
  popcornSack(sack);
  const stool = on(2.75, 1.95, facingRoad(1));
  stool.s.box(0.26, 0.03, 0.2, 0, 0.12, 0, C.woodLight, { jitter: 0 });
  for (const x of [-0.1, 0.1]) stool.s.box(0.03, 0.12, 0.18, x, 0.06, 0, C.woodDark, { jitter: 0 });
  b.npcs.popcorn = stool.anchor(0, 0, 0, 0, 1);
  // a sack of rice waiting by his stool
  pop.s.cyl(0.16, 0.35, -0.75, 0, -0.55, '#d8c9a2', { seg: 8, rTop: 0.12 });
  pop.c.cyl(0.18, 0.4, -0.75, 0, -0.55, undefined, { seg: 6 });
  mazha(on(1.25, 3.7, 0.4), C.plasticRed);
  photoRow(on(4.2, 2.35, facingRoad(1)));

  // ---- lamps along the street
  streetLamp(on(-1.45, -2.2, facingRoad(-1)));
  streetLamp(on(1.45, 1.25, facingRoad(1)));
  streetLamp(on(-1.45, 3.7, facingRoad(-1)));

  // ---- lights and the sounds of the street
  let day = 0;
  b.onTime(value => { day = value; });
  const smoke = new Puffs(ctx, sack.p(0.15, 0.35, 0), { count: 12, radius: 0.24, rise: 1.6, drift: 0.6, speed: 0.55, color: '#f6f2e6', seed: 23 });
  const boomAt = pop.p(0, 0.5, 0);
  const arcadeAt = on(-2.5, arcadeZ - 0.95).p(0, 0.8, 0);
  let nextBoom = 14, bangAt = 0, clearAt = 0, nextBeep = 3;
  b.onUpdate((time) => {
    const flicker = 0.82 + 0.18 * Math.sin(time * 17.3) * Math.sin(time * 5.1 + 0.7);
    mats.setGlow(GLOW.arcade, [0.75, 0.9, 1.3], (0.55 + day * 0.8) * flicker);
    // GLOW.stove (the popcorn fire) is driven once for the whole planet in fields.ts
    if (time >= nextBoom) { b.signal('boom', boomAt); bangAt = time + 0.42; nextBoom = time + 40 + ((time * 7.3) % 10); }
    if (bangAt && time >= bangAt) { smoke.set(true, true); bangAt = 0; clearAt = time + 1.1; }
    if (clearAt && time >= clearAt) { smoke.set(false); clearAt = 0; }
    if (time >= nextBeep) { b.signal('arcade', arcadeAt); nextBeep = time + 6; }
  });
}
