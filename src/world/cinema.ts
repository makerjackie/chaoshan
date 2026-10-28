import { Vector3 } from 'three';
import type { Ctx, Kit } from './context';
import { frameRoot, Part } from './context';
import { mix, shade, type ColorLike } from './kit';
import { C } from './palette';
import { GLOW } from './materials';
import { sign } from './signs';
import { bicycle, mazha, utilityPole } from './props90';
import { poplar } from './foliage';
import { addHalo } from './halos';
import { wire } from './strings';
import { subDir } from './layout';

/** 露天电影: the open-air film field north of the school. A white screen on two poles,
 * the projector table, rows of stools and bricks put down to keep seats. The screen
 * lights up and flickers once it is dark.
 * Frame: origin in the middle of the seats, +Z toward the screen (west); the road
 * from the school arrives behind the projector. */

const ZONE = 'cinema';
const FIELD = '#d9c49a';
const BAMBOO = '#c9a75e', BAMBOO_DARK = '#a8873f';
const SCREEN_W = 3.6, SCREEN_H = 2.3, SCREEN_Y = 1.05, SCREEN_Z = 3.8, POLE_X = 2.05;

/** 小板凳: a low square wooden stool. */
function stool(k: Kit, color: ColorLike): void {
  k.s.box(0.3, 0.04, 0.24, 0, 0.24, 0, color, { jitter: 0.03 });
  for (const s of [-1, 1]) k.s.box(0.035, 0.24, 0.2, s * 0.11, 0.12, 0, shade(color, -0.12), { jitter: 0 });
  k.s.box(0.2, 0.03, 0.02, 0, 0.08, 0, shade(color, -0.12), { jitter: 0 });
}

/** Bricks laid flat: somebody's seat, kept since lunch time. */
function brickSeat(k: Kit): void {
  k.s.box(0.24, 0.06, 0.12, 0, 0.03, -0.065, C.redBrick, { jitter: 0.05 });
  k.s.box(0.24, 0.06, 0.12, 0.01, 0.09, -0.06, C.redBrickDark, { rot: [0, 0.08, 0], jitter: 0.05 });
  k.s.box(0.24, 0.06, 0.12, -0.01, 0.03, 0.065, C.redBrickDark, { rot: [0, -0.05, 0], jitter: 0.05 });
}

/** A long plank bench. */
function bench(k: Kit, len: number): void {
  k.s.box(len, 0.05, 0.22, 0, 0.32, 0, C.plank, { jitter: 0.02 });
  for (const s of [-1, 1]) for (const z of [-0.07, 0.07]) k.s.box(0.04, 0.32, 0.04, s * (len / 2 - 0.12), 0.16, z, C.woodDark, { rot: [z * 2, 0, 0], jitter: 0 });
  k.c.box(len, 0.36, 0.24, 0, 0.18, 0);
}

/** The 16 mm projector on its table, two reels up top, lens toward +Z. Returns the lens point. */
function projectorTable(k: Kit): Vector3 {
  k.s.box(0.95, 0.04, 0.62, 0, 0.74, 0, C.woodLight, { jitter: 0.02 });
  for (const s of [-1, 1]) for (const z of [-0.26, 0.26]) k.s.box(0.04, 0.74, 0.04, s * 0.42, 0.37, z, C.woodDark, { jitter: 0 });
  k.s.box(0.86, 0.03, 0.03, 0, 0.25, -0.26, C.woodDark, { jitter: 0 });
  k.c.box(0.95, 0.78, 0.62, 0, 0.39, 0);
  const p = k.at(0.05, 0.76, 0.02);
  p.s.box(0.28, 0.3, 0.42, 0, 0.15, 0, '#4d5b52', { jitter: 0 });
  p.s.box(0.3, 0.05, 0.44, 0, 0.32, 0, '#3e4a43', { jitter: 0 });
  p.s.box(0.1, 0.2, 0.3, -0.18, 0.12, 0, '#3e4a43', { jitter: 0 });
  p.s.cyl(0.06, 0.18, 0, 0.17, 0.2, '#2a2c3a', { rot: [Math.PI / 2, 0, 0], seg: 10 });
  p.s.cyl(0.07, 0.03, 0, 0.17, 0.37, C.ironLight, { rot: [Math.PI / 2, 0, 0], seg: 10, jitter: 0 });
  p.d.cyl(0.045, 0.01, 0, 0.17, 0.4, '#f6e8b0', { rot: [Math.PI / 2, 0, 0], seg: 10, glow: GLOW.cinema, jitter: 0 });
  for (const [z, tilt] of [[0.2, 0.35], [-0.2, -0.35]] as const) {
    p.s.rod(0, 0.32, z * 0.5, 0, 0.62, z, 0.018, '#3e4a43', { seg: 4 });
    const reel = p.at(0, 0.66, z, Math.PI / 2, 0, 0);
    reel.s.cyl(0.24, 0.02, 0, 0, -0.03, C.ironLight, { rot: [Math.PI / 2, 0, 0], seg: 16 });
    reel.s.cyl(0.24, 0.02, 0, 0, 0.05, C.ironLight, { rot: [Math.PI / 2, 0, 0], seg: 16 });
    reel.s.cyl(0.17, 0.06, 0, 0, -0.01, '#2a2624', { rot: [Math.PI / 2, 0, 0], seg: 14 });
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + tilt; reel.s.box(0.035, 0.2, 0.01, Math.sin(a) * 0.12, Math.cos(a) * 0.12, 0.062, shade(C.ironLight, -0.2), { rot: [0, 0, -a], jitter: 0 }); }
  }
  p.s.box(0.012, 0.42, 0.012, 0.03, 0.5, 0.12, '#2a2624', { rot: [0.35, 0, 0], jitter: 0 });
  p.s.box(0.012, 0.42, 0.012, 0.03, 0.5, -0.12, '#2a2624', { rot: [-0.35, 0, 0], jitter: 0 });
  for (let i = 0; i < 3; i++) k.s.cyl(0.17, 0.045, -0.3, 0.76 + i * 0.047, 0.12 - i * 0.01, i % 2 ? '#8a9098' : '#9aa0a6', { seg: 14 });
  k.s.box(0.24, 0.1, 0.14, 0.33, 0.81, -0.18, C.red, { jitter: 0 });
  k.s.box(0.12, 0.03, 0.02, 0.33, 0.88, -0.18, C.iron, { jitter: 0 });
  for (let i = 0; i < 4; i++) k.s.cyl(0.17, 0.045, -0.62, i * 0.047, -0.12, i % 2 ? '#8a9098' : '#9aa0a6', { seg: 14 });
  k.c.cyl(0.18, 0.2, -0.62, 0, -0.12, undefined, { seg: 8 });
  return k.p(0.05, 0.76 + 0.17, 0.02 + 0.4);
}

export function buildCinema(ctx: Ctx): void {
  const { b, ground, mats } = ctx;
  const frame = b.place(40, -114, 285);
  const at = (x: number, z: number, yaw = 0) => b.on(frame, x, z, yaw, 0, ZONE);
  const r = b.random;

  // ---- ground: a packed-earth field, worn paler where everyone sits
  ground.paved(frame, -3.3, 3.3, -3.6, 4.6, [FIELD, shade(FIELD, -0.04), mix(FIELD, C.grass, 0.18), shade(FIELD, 0.03)], { cell: 0.55, lift: 0.022, seed: 21, joints: false });
  ground.paved(frame, -2.4, 2.4, -2.0, 2.4, [mix(FIELD, '#efe2c2', 0.4), mix(FIELD, '#efe2c2', 0.3)], { cell: 0.6, lift: 0.03, seed: 22, joints: false });
  ground.clear(b.on(frame, 0, 0.6).p(0, 0, 0), 4.3);
  for (let x = -3.0; x <= 3.0; x += 2.0) for (let z = -3.4; z <= 4.4; z += 2.0) ground.clear(subDir(frame, x, z), 1.0);
  // a worn path from the end of the school road to the projector
  const path: [number, number][] = [[-1.5, -6.2], [-0.95, -4.9], [-0.4, -3.8], [0.2, -3.05]];
  ground.ribbon(path.map(([x, z]) => b.on(frame, x, z).p(0, 0, 0).normalize()), 0.7, (i, j) => ((i + j) % 2 ? C.path : shade(C.path, -0.05)), { lift: 0.036, strips: 2 });

  // ---- the screen: white cloth with a black border, lashed between two tall poles
  const scr = at(0, SCREEN_Z, Math.PI);
  for (const s of [-1, 1]) {
    scr.s.cyl(0.08, SCREEN_Y + SCREEN_H + 0.75, s * POLE_X, -0.2, 0, BAMBOO, { seg: 7, rTop: 0.06 });
    for (let i = 1; i < 6; i++) scr.s.cyl(0.085, 0.04, s * POLE_X, -0.2 + i * 0.68, 0, BAMBOO_DARK, { seg: 7, jitter: 0 });
    scr.c.cyl(0.12, 4.0, s * POLE_X, 0, 0, undefined, { seg: 6 });
    // guy ropes: back and out to pegs in the ground
    const topY = SCREEN_Y + SCREEN_H + 0.45;
    for (const [px, pz] of [[s * (POLE_X + 0.9), -1.3], [s * (POLE_X + 1.3), 0.4]] as const) {
      scr.s.cable(s * POLE_X, topY, 0, px, 0.08, pz, 0.08, 0.008, C.rope, 6);
      scr.s.box(0.05, 0.18, 0.05, px, 0.05, pz, C.woodDark, { rot: [0.3, 0, 0], jitter: 0 });
    }
    // lashings at the cloth corners
    for (const y of [SCREEN_Y, SCREEN_Y + SCREEN_H]) scr.s.rod(s * POLE_X, y, 0, s * (SCREEN_W / 2), y, 0, 0.012, C.rope, { seg: 3, jitter: 0 });
  }
  scr.s.cable(-POLE_X, SCREEN_Y + SCREEN_H + 0.2, 0, POLE_X, SCREEN_Y + SCREEN_H + 0.2, 0, 0.12, 0.012, C.rope, 8);
  // border and cloth (cloth on the detail layer so it can glow when the film runs)
  scr.s.frame(SCREEN_W, SCREEN_H, 0.03, 0.12, 0, SCREEN_Y + SCREEN_H / 2, -0.015, '#2a2c3a');
  scr.d.box(SCREEN_W - 0.22, SCREEN_H - 0.22, 0.02, 0, SCREEN_Y + SCREEN_H / 2, 0, '#f6f3ea', { glow: GLOW.cinema, jitter: 0 });
  scr.s.box(SCREEN_W - 0.2, SCREEN_H - 0.2, 0.015, 0, SCREEN_Y + SCREEN_H / 2, -0.03, '#e6e1d4', { jitter: 0 });
  for (let i = 0; i < 9; i++) scr.s.cyl(0.025, 0.02, -SCREEN_W / 2 + 0.2 + i * (SCREEN_W - 0.4) / 8, SCREEN_Y + SCREEN_H - 0.04, 0.02, C.brass, { rot: [Math.PI / 2, 0, 0], seg: 6, jitter: 0 });
  // the loudspeaker box on a crate under the screen
  const spk = at(-0.9, SCREEN_Z - 0.35, Math.PI);
  spk.s.box(0.5, 0.4, 0.4, 0, 0.2, 0, C.woodDark, { jitter: 0.02 });
  spk.s.box(0.55, 0.55, 0.32, 0, 0.67, 0, '#6b4a2e', { jitter: 0 });
  spk.s.cyl(0.18, 0.02, 0, 0.67, 0.165, '#3a3530', { rot: [Math.PI / 2, 0, 0], seg: 12, jitter: 0 });
  spk.s.cyl(0.07, 0.03, 0, 0.67, 0.175, '#5a4a40', { rot: [Math.PI / 2, 0, 0], seg: 10, jitter: 0 });
  spk.c.box(0.55, 0.95, 0.4, 0, 0.47, 0);
  // once the film runs, its score comes out of this box across the field
  b.emitter('tune', spk.p(0, 0.67, 0.2), { tune: 'film', reach: 15, from: 0.82 });
  // ladder leaning on the left pole
  const ladder = at(POLE_X + 0.05, SCREEN_Z - 0.45, Math.PI);
  for (const s of [-1, 1]) ladder.s.rod(s * 0.18, 0, -0.45, s * 0.16, 2.7, 0.0, 0.025, BAMBOO, { seg: 5 });
  for (let i = 1; i < 9; i++) { const t = i / 9; ladder.s.rod(-0.18 + 0.02 * t, 2.7 * t, -0.45 + 0.45 * t, 0.18 - 0.02 * t, 2.7 * t, -0.45 + 0.45 * t, 0.016, BAMBOO_DARK, { seg: 4, jitter: 0 }); }

  // the film itself: a far ridge, a round sun, a cottage and a rider (only once it is dark)
  const filmFrame = b.frameOn(frame, 0, SCREEN_Z - 0.03, Math.PI);
  const film = new Part(ctx, frameRoot(ctx, filmFrame), filmFrame, new Vector3(0, 0, 0), 71);
  const fk = film.kit;
  const fy = SCREEN_Y + 0.25;
  fk.d.ball(1.0, -0.8, fy + 0.1, 0.0, '#5f8a78', { glow: GLOW.cinema, detail: 1, scale: [1.0, 0.55, 0.02], jitter: 0 });
  fk.d.ball(1.1, 0.7, fy, 0.0, '#4f7a6a', { glow: GLOW.cinema, detail: 1, scale: [1.0, 0.45, 0.02], jitter: 0 });
  fk.d.cyl(0.32, 0.01, 0.55, fy + 1.3, 0.005, '#f0a040', { glow: GLOW.cinema, rot: [Math.PI / 2, 0, 0], seg: 16, jitter: 0 });
  fk.d.box(0.36, 0.26, 0.01, -0.95, fy + 0.4, 0.01, '#a8835a', { glow: GLOW.cinema, jitter: 0 });
  fk.d.box(0.12, 0.14, 0.01, -0.95, fy + 0.34, 0.015, '#3e3430', { glow: GLOW.cinema, jitter: 0 });
  fk.d.box(0.44, 0.06, 0.01, -0.95, fy + 0.56, 0.015, '#7a3a2a', { glow: GLOW.cinema, jitter: 0 });
  fk.d.box(0.28, 0.12, 0.01, 0.0, fy + 0.2, 0.015, '#2e2622', { glow: GLOW.cinema, jitter: 0 });
  fk.d.box(0.06, 0.2, 0.01, 0.0, fy + 0.36, 0.02, '#2e2622', { glow: GLOW.cinema, jitter: 0 });
  fk.d.ball(0.045, 0.0, fy + 0.5, 0.02, '#2e2622', { glow: GLOW.cinema, detail: 0, scale: [1, 1, 0.2], jitter: 0 });
  fk.d.box(0.08, 0.05, 0.01, 0.16, fy + 0.27, 0.02, '#2e2622', { glow: GLOW.cinema, jitter: 0 });
  film.mount();
  film.group.visible = false;

  // ---- the projector table at the back, the projectionist beside it
  const table = at(0, -2.7);
  const lens = projectorTable(table);
  b.npcs.projectionist = at(0.75, -2.55).anchor(0, 0, 0, -0.4, -1);
  // the work lamp on a bamboo pole by the table
  const lampK = at(-0.75, -2.95);
  lampK.s.cyl(0.035, 2.3, 0, 0, 0, BAMBOO, { seg: 5, rTop: 0.03 });
  lampK.s.rod(0, 2.25, 0, 0.3, 2.3, 0.15, 0.015, BAMBOO_DARK, { seg: 3 });
  lampK.s.cyl(0.1, 0.06, 0.3, 2.22, 0.15, C.ironGreen, { seg: 8, rTop: 0.03 });
  lampK.d.ball(0.05, 0.3, 2.2, 0.15, C.glassWarm, { glow: GLOW.lamps, detail: 0, jitter: 0 });
  lampK.c.cyl(0.06, 2.3, 0, 0, 0, undefined, { seg: 5 });
  addHalo(lampK.p(0.3, 2.2, 0.15), 0.8, GLOW.lamps);

  // ---- the generator and its cable to the table and round the field to the screen speaker
  const gen = at(1.55, -3.35, 0.4);
  gen.s.box(0.55, 0.36, 0.38, 0, 0.3, 0, C.red, { jitter: 0.02 });
  gen.s.box(0.6, 0.06, 0.42, 0, 0.5, 0, shade(C.red, -0.2), { jitter: 0 });
  gen.s.cyl(0.11, 0.16, -0.12, 0.3, 0.2, C.iron, { rot: [Math.PI / 2, 0, 0], seg: 10 });
  gen.s.cyl(0.05, 0.12, 0.18, 0.5, 0, C.iron, { seg: 6 });
  for (const s of [-1, 1]) gen.s.rod(s * 0.3, 0.12, -0.2, s * 0.3, 0.12, 0.2, 0.02, C.iron, { seg: 4 });
  gen.s.box(0.62, 0.04, 0.04, 0, 0.1, 0, C.iron, { jitter: 0 });
  gen.c.box(0.62, 0.55, 0.42, 0, 0.27, 0);
  const cablePts = [[1.5, -3.2], [1.0, -3.0], [0.4, -2.9]].map(([x, z]) => b.on(frame, x, z).p(0, 0.03, 0));
  for (let i = 0; i + 1 < cablePts.length; i++) wire(ctx, cablePts[i], cablePts[i + 1], 0.0, 0.012, C.coal, 2);
  const runPts = [[2.9, -2.4], [3.0, 0.0], [2.8, 2.4], [-0.6, SCREEN_Z - 0.6]].map(([x, z]) => b.on(frame, x, z).p(0, 0.03, 0));
  wire(ctx, cablePts[0], runPts[0], 0.0, 0.01, C.coal, 3);
  for (let i = 0; i + 1 < runPts.length; i++) wire(ctx, runPts[i], runPts[i + 1], 0.0, 0.01, C.coal, 4);

  // ---- the seats: rows of stools, folding mazha, bricks and a bench, kept since afternoon
  const palette: ColorLike[] = ['#3e5f8a', C.plasticRed, '#4f7a4a', '#c99a4a', '#8a6bc0', C.woodLight];
  const rows = [-1.6, -0.85, -0.1, 0.65, 1.4, 2.1];
  rows.forEach((z, row) => {
    const n = row < 2 ? 8 : 9;
    for (let i = 0; i < n; i++) {
      const x = -2.2 + (i + 0.5) * 4.4 / n + (r() - 0.5) * 0.12;
      if (Math.abs(x) < 0.32 && row < 3) continue; // the aisle to the projector stays free
      const roll = r();
      if (roll < 0.12) continue;
      if (row === 2 && i >= 5 && i <= 7) continue; // the bench goes here
      const k = at(x, z + (r() - 0.5) * 0.1, (r() - 0.5) * 0.4);
      if (roll < 0.42) stool(k, palette[Math.floor(r() * palette.length)]);
      else if (roll < 0.7) mazha(k, palette[Math.floor(r() * palette.length)]);
      else brickSeat(k);
      // a fan or a cushion left on some seats
      if (roll < 0.7 && r() < 0.18) k.s.box(0.2, 0.012, 0.2, 0, 0.27, 0, ['#e2c27a', '#f2a0a0', '#a9cde8'][Math.floor(r() * 3)], { rot: [0, r(), 0], jitter: 0 });
    }
  });
  bench(at(1.2, -0.1, 0.03).level(0.75, 0), 1.5);
  bench(at(-1.4, 2.1, -0.04).level(0.65, 0), 1.3);
  // chalk boxes and a chalked name keeping a front spot
  for (const [x, z] of [[-1.6, 2.75], [-0.3, 2.75], [0.9, 2.75]] as const) {
    const ck = at(x, z, (r() - 0.5) * 0.2);
    for (const [w, d, xx, zz] of [[0.6, 0.03, 0, -0.25], [0.6, 0.03, 0, 0.25], [0.03, 0.5, -0.3, 0], [0.03, 0.5, 0.3, 0]] as const) ck.s.box(w, 0.006, d, xx, 0.042, zz, C.chalk, { jitter: 0 });
  }
  const tag = at(-0.3, 2.75).at(0, 0.046, 0, 0, -Math.PI / 2);
  sign(tag, '占', 0.32, 0.32, 0, 0, 0, { bg: FIELD, fg: '#fbf6ea', font: 'kai', weight: 700 });
  // the chalk line nobody may cross toward the screen
  for (let i = 0; i < 7; i++) at(-2.4 + i * 0.8, 3.15).s.box(0.72, 0.006, 0.035, 0, 0.032, 0, C.chalk, { jitter: 0 });

  // ---- the painted board by the path: 今晚放映 (no title: nobody knows yet)
  const board = at(-1.75, -3.65, 0.25);
  for (const s of [-1, 1]) board.s.rod(s * 0.32, 0, 0.12, s * 0.28, 1.25, 0, 0.025, C.woodDark, { seg: 4 });
  board.s.rod(0, 0, -0.35, 0, 1.15, -0.02, 0.022, C.woodDark, { seg: 4 });
  board.s.box(0.8, 0.95, 0.04, 0, 0.82, 0.04, C.woodLight, { rot: [-0.1, 0, 0], jitter: 0 });
  sign(board.at(0, 0, 0, 0, -0.1), '今晚放映', 0.7, 0.82, 0, 0.82, 0.065, { bg: '#f6f0dc', fg: '#c0392b', font: 'kai', weight: 800, sub: '天黑开演', border: '#c0392b' });
  board.c.box(0.8, 1.2, 0.4, 0, 0.6, 0);
  // the projectionist's bike with the tin box on the rack
  const bike = at(1.75, -2.4, 1.2);
  bicycle(bike, '#2f3a4a', { collide: true });
  bike.s.box(0.36, 0.22, 0.3, -0.48, 0.9, 0, '#8a9098', { jitter: 0 });
  bike.s.box(0.38, 0.03, 0.32, -0.48, 1.02, 0, '#6f757d', { jitter: 0 });

  // ---- a pole with the wire, a few poplars round the field for the kids who climb up
  const pole = at(3.5, -3.5);
  const top = utilityPole(pole, 3.3, true);
  wire(ctx, pole.p(0.38, top, 0), runPts[0].clone().addScaledVector(runPts[0].clone().normalize(), 0.05), 0.4, 0.01, C.coal, 6);
  for (const [x, z] of [[-3.3, 3.2], [3.4, 3.4], [-3.6, -0.6], [3.6, 1.0], [-3.2, -2.6]] as const) {
    const t = at(x, z, r() * 3);
    poplar(t, r, { scale: 1.1 + r() * 0.2, leaf: r() > 0.5 ? C.poplarLeaf : C.leafMid });
  }

  // ---- night: the screen lights up and flickers, the film appears
  let level = 0, day = 0;
  b.onTime(value => { day = value; });
  b.onUpdate((time, dt) => {
    const want = day > 0.8 ? 1 : 0;
    level += Math.sign(want - level) * Math.min(Math.abs(want - level), dt * 0.6);
    const flicker = 0.88 + 0.08 * Math.sin(time * 23.0) * Math.sin(time * 7.3) + 0.04 * Math.sin(time * 61.0);
    const shift = 0.5 + 0.5 * Math.sin(time * 0.37);
    mats.setGlow(GLOW.cinema, [0.95 + 0.1 * shift, 0.92, 0.78 + 0.25 * (1 - shift)], level * 0.7 * flicker);
    const show = level > 0.35;
    if (film.group.visible !== show) { film.group.visible = show; }
  });
}
