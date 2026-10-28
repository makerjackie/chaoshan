import type { Kit } from './context';
import { shade, type ColorLike } from './kit';
import { C } from './palette';
import { GLOW } from './materials';
import { sign } from './signs';

const ADS: [string, string][] = [['开锁', '修'], ['通下水', '急'], ['家电维修', '修'], ['补课', '招'], ['收旧书', '收'], ['配钥匙', '快']];

/** Everyday things of a 1990s factory compound. Every builder works in a local
 * frame: origin on the ground, +Y up, +Z front. `k.s` draws, `k.c` collides. */

/** A ring of short rods in the local XY plane (wheel rims, hoops). */
function ring(k: Kit, x: number, y: number, z: number, r: number, thick: number, color: ColorLike, segments = 12): void {
  let px = x + r, py = y;
  for (let i = 1; i <= segments; i++) {
    const a = i / segments * Math.PI * 2;
    const nx = x + Math.cos(a) * r, ny = y + Math.sin(a) * r;
    k.s.rod(px, py, z, nx, ny, z, thick, color, { seg: 4, jitter: 0 });
    px = nx; py = ny;
  }
}

/** 二八大杠: a big black roadster on its stand, frame along local X. */
export function bicycle(k: Kit, color: ColorLike = C.coal, o: { basket?: boolean; seatColor?: ColorLike; collide?: boolean } = {}): void {
  const R = 0.3, wy = R + 0.01, fx = 0.52, rx = -0.5;
  for (const wx of [fx, rx]) {
    ring(k, wx, wy, 0, R, 0.022, C.coalBlack, 14);
    ring(k, wx, wy, 0, R - 0.035, 0.01, C.ironLight, 12);
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * Math.PI;
      k.s.rod(wx - Math.cos(a) * R * 0.9, wy - Math.sin(a) * R * 0.9, 0, wx + Math.cos(a) * R * 0.9, wy + Math.sin(a) * R * 0.9, 0, 0.004, C.ironLight, { seg: 3, jitter: 0 });
    }
    k.s.cyl(0.035, 0.08, wx, wy - 0.04, 0, C.ironLight, { rot: [Math.PI / 2, 0, 0], seg: 6, jitter: 0 });
  }
  // the big diamond frame with the top tube (the "大杠")
  const bb = [-0.04, 0.3], seat = [-0.18, 0.78], head = [0.42, 0.8], headLow = [0.45, 0.62];
  k.s.rod(bb[0], bb[1], 0, seat[0], seat[1], 0, 0.022, color, { seg: 5 });
  k.s.rod(seat[0], seat[1] - 0.04, 0, head[0], head[1] - 0.02, 0, 0.022, color, { seg: 5 });
  k.s.rod(bb[0], bb[1], 0, headLow[0], headLow[1], 0, 0.022, color, { seg: 5 });
  k.s.rod(head[0], head[1], 0, headLow[0], headLow[1] - 0.06, 0, 0.024, color, { seg: 5 });
  for (const s of [-1, 1]) {
    k.s.rod(bb[0], bb[1], s * 0.03, rx, wy, s * 0.04, 0.012, color, { seg: 4 });
    k.s.rod(seat[0], seat[1] - 0.05, s * 0.03, rx, wy, s * 0.04, 0.012, color, { seg: 4 });
    k.s.rod(headLow[0], headLow[1] - 0.06, s * 0.03, fx, wy, s * 0.04, 0.014, color, { seg: 4 });
  }
  // mudguards, chain guard, saddle, handlebar, bell, rear rack
  k.s.box(0.36, 0.03, 0.08, rx, wy + R + 0.04, 0, color, { rot: [0, 0, 0.1], jitter: 0 });
  k.s.box(0.32, 0.03, 0.08, fx, wy + R + 0.04, 0, color, { rot: [0, 0, -0.15], jitter: 0 });
  k.s.box(0.46, 0.12, 0.02, -0.26, 0.3, 0.06, color, { jitter: 0 });
  k.s.box(0.2, 0.05, 0.1, seat[0] - 0.02, seat[1] + 0.05, 0, o.seatColor ?? '#5a3b2a', { jitter: 0 });
  k.s.rod(head[0] - 0.02, head[1] + 0.12, -0.24, head[0] - 0.02, head[1] + 0.12, 0.24, 0.013, C.ironLight, { seg: 4 });
  k.s.rod(head[0], head[1], 0, head[0] - 0.02, head[1] + 0.12, 0, 0.016, C.ironLight, { seg: 4 });
  for (const s of [-1, 1]) k.s.box(0.035, 0.035, 0.08, head[0] - 0.08, head[1] + 0.12, s * 0.24, C.coalBlack, { jitter: 0 });
  k.s.cyl(0.03, 0.02, head[0] - 0.02, head[1] + 0.135, 0.16, C.ironLight, { seg: 6, jitter: 0 });
  k.s.box(0.34, 0.02, 0.16, rx + 0.02, wy + R + 0.12, 0, C.ironLight, { jitter: 0 });
  if (o.basket) {
    k.s.box(0.22, 0.18, 0.26, fx + 0.06, head[1] + 0.02, 0, C.ironLight, { jitter: 0 });
    k.s.box(0.18, 0.02, 0.22, fx + 0.06, head[1] + 0.1, 0, shade(C.ironLight, -0.2), { jitter: 0 });
  }
  // kick stand
  k.s.rod(rx + 0.04, wy - 0.05, 0.03, rx + 0.12, 0.01, 0.14, 0.012, C.ironLight, { seg: 3 });
  if (o.collide !== false) k.c.box(1.5, 0.95, 0.4, 0, 0.48, 0);
}

/** The concrete ping-pong table, with a row of bricks for a net. */
export function pingPongTable(k: Kit): void {
  const w = 2.0, d = 1.1, h = 0.62;
  k.s.box(w, 0.1, d, 0, h, 0, C.concrete, { jitter: 0.02 });
  k.s.box(w + 0.02, 0.02, 0.04, 0, h + 0.055, 0, C.chalk, { jitter: 0 });
  k.s.box(0.03, 0.02, d - 0.04, 0, h + 0.056, 0, C.chalk, { jitter: 0 });
  for (const s of [-1, 1]) {
    k.s.box(0.18, h - 0.05, d * 0.7, s * 0.6, (h - 0.05) / 2, 0, C.concreteDark, { jitter: 0.02 });
    k.c.box(0.2, h, d * 0.7, s * 0.6, h / 2, 0);
  }
  // brick net
  for (let i = 0; i < 4; i++) k.s.box(0.08, 0.13, 0.24, 0, h + 0.115, -0.39 + i * 0.26, i % 2 ? C.redBrick : C.redBrickDark, { rot: [0, 0.06 * (i - 1.5), 0], jitter: 0.04 });
  k.c.box(w, 0.12, d, 0, h, 0);
}

/** Stone chess table with drum stools and a game in progress. */
export function chessTable(k: Kit): void {
  k.s.cyl(0.42, 0.06, 0, 0.54, 0, C.terrazzo, { seg: 12 });
  k.s.cyl(0.14, 0.54, 0, 0, 0, C.concreteDark, { seg: 8, rTop: 0.11 });
  k.c.cyl(0.45, 0.6, 0, 0, 0, undefined, { seg: 8 });
  // board lines and pieces (red / dark)
  for (let i = 0; i < 5; i++) k.s.box(0.48, 0.006, 0.008, 0, 0.603, -0.2 + i * 0.1, C.coal, { jitter: 0 });
  for (let i = 0; i < 5; i++) k.s.box(0.008, 0.006, 0.42, -0.24 + i * 0.12, 0.603, 0, C.coal, { jitter: 0 });
  const pieces: [number, number, boolean][] = [[-0.2, -0.17, true], [0, -0.17, true], [0.12, -0.05, true], [-0.12, 0.08, false], [0.06, 0.15, false], [0.2, 0.17, false], [-0.04, 0.02, true]];
  for (const [x, z, red] of pieces) {
    k.s.cyl(0.032, 0.022, x, 0.6, z, C.enamelWhite, { seg: 8, jitter: 0 });
    k.d.cyl(0.02, 0.004, x, 0.622, z, red ? C.red : C.coal, { seg: 6, jitter: 0 });
  }
  for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
    const x = Math.cos(a) * 0.72, z = Math.sin(a) * 0.72;
    k.s.cyl(0.15, 0.32, x, 0, z, C.concrete, { seg: 8, rTop: 0.13 });
    k.c.cyl(0.16, 0.34, x, 0, z, undefined, { seg: 6 });
  }
}

/** 竹躺椅: bamboo recliner, head end toward +Z. */
export function recliner(k: Kit): void {
  const bamboo = '#d8b56a', dark = '#b8924a';
  for (let i = 0; i < 7; i++) k.s.box(0.06, 0.03, 0.9, -0.21 + i * 0.07, 0.36, -0.15, i % 2 ? bamboo : dark, { jitter: 0.02 });
  for (let i = 0; i < 7; i++) k.s.box(0.06, 0.03, 0.62, -0.21 + i * 0.07, 0.62, 0.48, i % 2 ? bamboo : dark, { rot: [-0.85, 0, 0], jitter: 0.02 });
  for (const s of [-1, 1]) {
    k.s.rod(s * 0.26, 0, -0.55, s * 0.26, 0.38, -0.55, 0.025, dark, { seg: 5 });
    k.s.rod(s * 0.26, 0, 0.2, s * 0.26, 0.38, 0.2, 0.025, dark, { seg: 5 });
    k.s.rod(s * 0.26, 0.38, -0.6, s * 0.26, 0.38, 0.25, 0.022, bamboo, { seg: 5 });
    k.s.rod(s * 0.26, 0.38, 0.2, s * 0.26, 0.85, 0.65, 0.022, bamboo, { seg: 5 });
    k.s.rod(s * 0.27, 0.5, -0.4, s * 0.27, 0.5, 0.25, 0.02, bamboo, { seg: 5 });
  }
  k.c.box(0.6, 0.5, 1.3, 0, 0.25, 0);
}

/** A 马扎 folding stool. */
export function mazha(k: Kit, color: ColorLike = '#3e5f8a'): void {
  for (const s of [-1, 1]) {
    k.s.rod(-0.12, 0, s * 0.1, 0.12, 0.24, -s * 0.1, 0.012, C.woodDark, { seg: 4 });
    k.s.rod(0.12, 0, s * 0.1, -0.12, 0.24, -s * 0.1, 0.012, C.woodDark, { seg: 4 });
  }
  k.s.box(0.26, 0.015, 0.22, 0, 0.245, 0, color, { jitter: 0 });
}

/** Stack of honeycomb coal briquettes against a wall. */
export function briquettes(k: Kit, cols = 3, rows = 4, depth = 2): void {
  for (let z = 0; z < depth; z++) for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = (i - (cols - 1) / 2) * 0.15, y = j * 0.1, zz = z * 0.15;
    k.s.cyl(0.07, 0.095, x, y, zz, j % 2 ? C.briquette : shade(C.briquette, -0.08), { seg: 8, jitter: 0.03 });
    if (j === rows - 1) for (let h = 0; h < 3; h++) k.s.box(0.012, 0.004, 0.012, x - 0.025 + h * 0.025, y + 0.097, zz, C.coalBlack, { jitter: 0 });
  }
  k.c.box(cols * 0.15 + 0.04, rows * 0.1, depth * 0.15 + 0.04, 0, rows * 0.05, (depth - 1) * 0.075);
}

/** Clothesline between two T-posts with big bed sheets. Returns the post tops. */
export function clothesline(k: Kit, span: number, sheets: { at: number; w: number; color: ColorLike; drop?: number; stripe?: ColorLike }[], h = 1.85): void {
  for (const s of [-1, 1]) {
    k.s.cyl(0.045, h, s * span / 2, 0, 0, C.ironGreen, { seg: 6 });
    k.s.rod(s * span / 2, h - 0.04, -0.28, s * span / 2, h - 0.04, 0.28, 0.025, C.ironGreen, { seg: 5 });
    k.c.cyl(0.07, h, s * span / 2, 0, 0, undefined, { seg: 6 });
  }
  for (const z of [-0.22, 0.22]) k.s.cable(-span / 2, h - 0.06, z, span / 2, h - 0.06, z, 0.08, 0.008, C.coal, 8);
  for (const sheet of sheets) {
    const x = -span / 2 + sheet.at * span;
    const drop = sheet.drop ?? 1.15;
    const sag = 0.08 * 4 * sheet.at * (1 - sheet.at);
    // folded over the line: front fall + back fall, slightly billowed
    k.f.box(sheet.w, drop, 0.02, x, h - 0.08 - sag - drop / 2, 0.24, sheet.color, { sway: 0.3, swayHeight: h * 1.6, jitter: 0.02 });
    k.f.box(sheet.w, drop * 0.8, 0.02, x, h - 0.08 - sag - drop * 0.4, -0.2, shade(sheet.color, -0.06), { sway: 0.25, swayHeight: h * 1.6, jitter: 0.02 });
    if (sheet.stripe) for (const yy of [0.25, 0.6]) k.f.box(sheet.w + 0.002, 0.06, 0.024, x, h - 0.08 - sag - drop * yy, 0.24, sheet.stripe, { sway: 0.3, swayHeight: h * 1.6, jitter: 0 });
    for (const s of [-1, 1]) k.s.box(0.03, 0.06, 0.05, x + s * sheet.w * 0.35, h - 0.06 - sag, 0.22, C.plasticRed, { jitter: 0 });
  }
}

/** Enamel washbasin of scallions / a clay pot of something green. */
export function potPlant(k: Kit, kind: 'scallion' | 'pot' | 'cactus' | 'basin' = 'pot'): void {
  if (kind === 'scallion' || kind === 'basin') {
    k.s.cyl(0.2, 0.1, 0, 0, 0, C.enamelWhite, { seg: 10, rTop: 0.24 });
    k.d.cyl(0.241, 0.02, 0, 0.09, 0, C.plasticBlue, { seg: 10, jitter: 0 });
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, r = 0.05 + (i % 3) * 0.05;
      k.f.blade(0.04, 0.28 + (i % 2) * 0.08, Math.cos(a) * r, 0.08, Math.sin(a) * r, C.leafLight, { rot: [0, a, 0], sway: 0.4, swayHeight: 0.3 });
    }
    return;
  }
  k.s.cyl(0.11, 0.18, 0, 0, 0, C.redBrickLight, { seg: 8, rTop: 0.14 });
  if (kind === 'cactus') {
    k.s.cyl(0.06, 0.26, 0, 0.17, 0, C.pine, { seg: 6, rTop: 0.05 });
    k.s.cyl(0.03, 0.1, 0.06, 0.28, 0, C.pine, { seg: 5, rot: [0, 0, -1.0] });
    return;
  }
  k.f.ball(0.16, 0, 0.3, 0, C.leafMid, { sway: 0.3, swayHeight: 0.45, scale: [1, 0.8, 1] });
  k.f.octa(0.05, 0.06, 0.4, 0.08, C.tulip, { sway: 0.3, swayHeight: 0.45 });
}

/** Concrete utility pole with a crossbar, insulators and paper ads. Returns the wire anchor height. */
export function utilityPole(k: Kit, h = 3.6, ads = true): number {
  k.s.cyl(0.075, h, 0, 0, 0, C.concrete, { seg: 6, rTop: 0.055 });
  k.c.cyl(0.1, h, 0, 0, 0, undefined, { seg: 6 });
  k.s.box(0.9, 0.06, 0.06, 0, h - 0.25, 0, C.concreteDark, { jitter: 0 });
  for (const x of [-0.38, -0.12, 0.12, 0.38]) k.s.cyl(0.025, 0.07, x, h - 0.22, 0, C.enamelWhite, { seg: 5, jitter: 0 });
  if (ads) {
    // the little hand-written ads every pole collected (numbers are made up)
    const pick = ADS[Math.floor(Math.abs(Math.sin(h * 91.7 + k.frame.origin.x * 13.1)) * ADS.length) % ADS.length];
    sign(k, pick[0], 0.17, 0.24, 0.0, 1.2, 0.078, { bg: '#f2ecd8', fg: '#2f3a5a', font: 'hei', vertical: true, weight: 700 });
    sign(k, pick[1], 0.15, 0.13, 0.02, 0.95, 0.078, { bg: '#f6d36a', fg: '#8a2f28', font: 'hei', weight: 800 }, 0);
  }
  return h - 0.2;
}

/** 公用水龙头: a yard sink with a long concrete trough and two taps. */
export function yardSink(k: Kit): void {
  k.s.box(1.2, 0.55, 0.45, 0, 0.275, 0, C.terrazzo, { jitter: 0.02 });
  k.s.box(1.1, 0.04, 0.35, 0, 0.56, 0, shade(C.terrazzo, -0.25), { jitter: 0 });
  k.s.box(1.2, 0.6, 0.08, 0, 0.85, -0.2, C.terrazzo, { jitter: 0 });
  for (const x of [-0.3, 0.3]) {
    k.s.rod(x, 0.95, -0.16, x, 0.95, -0.02, 0.018, C.ironLight, { seg: 5 });
    k.s.rod(x, 0.95, -0.02, x, 0.84, -0.02, 0.016, C.ironLight, { seg: 5 });
    k.s.box(0.07, 0.02, 0.02, x, 1.0, -0.12, C.red, { jitter: 0 });
  }
  k.s.cyl(0.11, 0.18, 0.62, 0, 0.1, C.plasticRed, { seg: 8, rTop: 0.13 });
  k.c.box(1.2, 1.15, 0.5, 0, 0.58, 0);
}

/** Basketball hoop on a steel post (backboard toward +Z). */
export function basketballHoop(k: Kit): void {
  k.s.cyl(0.07, 2.6, 0, 0, -0.5, C.ironBlue, { seg: 6 });
  k.c.cyl(0.1, 2.6, 0, 0, -0.5, undefined, { seg: 6 });
  k.s.rod(0, 2.45, -0.5, 0, 2.55, -0.05, 0.05, C.ironBlue, { seg: 5 });
  k.s.box(1.0, 0.65, 0.05, 0, 2.6, 0, C.enamelWhite, { jitter: 0 });
  k.s.frame(0.36, 0.28, 0.02, 0.025, 0, 2.48, 0.026, C.red);
  k.s.box(0.04, 0.03, 0.18, 0, 2.38, 0.11, C.red, { jitter: 0 });
  ring(k.at(0, 2.38, 0.26, 0, Math.PI / 2), 0, 0, 0, 0.14, 0.012, C.awningRed, 10);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    k.s.rod(Math.cos(a) * 0.14, 2.38, 0.26 + Math.sin(a) * 0.14, Math.cos(a) * 0.09, 2.15, 0.26 + Math.sin(a) * 0.09, 0.004, C.enamelWhite, { seg: 3, jitter: 0 });
  }
}

/** 单杠: two posts and a bar. */
export function pullUpBar(k: Kit, w = 1.4, h = 1.5): void {
  for (const s of [-1, 1]) { k.s.cyl(0.04, h, s * w / 2, 0, 0, C.ironGreen, { seg: 6 }); k.c.cyl(0.06, h, s * w / 2, 0, 0, undefined, { seg: 6 }); }
  k.s.rod(-w / 2, h - 0.04, 0, w / 2, h - 0.04, 0, 0.022, C.ironLight, { seg: 6 });
}

/** Fishbone TV antenna on a mast. */
export function tvAntenna(k: Kit, h = 1.1): void {
  k.s.rod(0, 0, 0, 0, h, 0, 0.018, C.ironLight, { seg: 4 });
  k.s.rod(0, h - 0.05, -0.35, 0, h - 0.05, 0.35, 0.012, C.ironLight, { seg: 4 });
  for (let i = 0; i < 6; i++) {
    const z = -0.3 + i * 0.12, w = 0.36 - i * 0.04;
    k.s.rod(-w / 2, h - 0.05, z, w / 2, h - 0.05, z, 0.006, C.ironLight, { seg: 3, jitter: 0 });
  }
  k.s.cable(0, h - 0.1, 0, 0.3, 0.05, 0.2, 0.08, 0.005, C.coal, 4);
}

/** Pigeon coop of wire and boards on the roof. */
export function pigeonCoop(k: Kit): void {
  k.s.box(1.0, 0.05, 0.7, 0, 0.5, 0, C.woodLight, { jitter: 0.02 });
  for (const x of [-0.47, 0.47]) for (const z of [-0.32, 0.32]) k.s.box(0.05, 0.5, 0.05, x, 0.25, z, C.woodDark, { jitter: 0 });
  k.s.box(1.0, 0.55, 0.7, 0, 0.8, 0, '#d9cfb8', { jitter: 0.02 });
  for (let i = 0; i < 6; i++) k.s.box(0.012, 0.5, 0.012, -0.4 + i * 0.16, 0.8, 0.36, C.coal, { jitter: 0 });
  k.s.gable(1.1, 0.25, 0.8, 0, 1.075, 0, C.ironGreen, { rot: [0, Math.PI / 2, 0] });
  k.s.box(0.16, 0.12, 0.03, 0.3, 0.68, 0.36, C.coal, { jitter: 0 });
  k.c.box(1.0, 1.3, 0.7, 0, 0.65, 0);
}

/** Big open concrete drain pipe lying along local X: you can walk through it. */
export function concretePipe(k: Kit, r = 0.85, len = 2.4, thick = 0.12, color: ColorLike = C.concrete): void {
  const seg = 14;
  for (let i = 0; i < seg; i++) {
    const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
    const am = (a0 + a1) / 2;
    const cx = 0, cy = r + 0.02;
    const w = 2 * Math.sin(Math.PI / seg) * (r + thick / 2) + 0.01;
    const y = cy + Math.sin(am) * (r + thick / 2), z = Math.cos(am) * (r + thick / 2);
    k.s.box(len, thick, w, cx, y, z, shade(color, (i % 3) * 0.02 - 0.02), { rot: [Math.PI / 2 - am, 0, 0], jitter: 0.02 });
    // collision: the lower half is the walkable floor, the upper half the ceiling
    k.c.box(len, thick, w, cx, y, z, undefined, { rot: [Math.PI / 2 - am, 0, 0] });
  }
  for (const s of [-1, 1]) {
    // collar rings at the ends
    for (let i = 0; i < seg; i++) {
      const am = (i + 0.5) / seg * Math.PI * 2;
      const w = 2 * Math.sin(Math.PI / seg) * (r + thick) + 0.01;
      k.s.box(0.08, 0.05, w, s * (len / 2 - 0.04), r + 0.02 + Math.sin(am) * (r + thick + 0.02), Math.cos(am) * (r + thick + 0.02), shade(color, -0.08), { rot: [Math.PI / 2 - am, 0, 0], jitter: 0 });
    }
  }
}

/** A broken-down flatbed tricycle. */
export function tricycle(k: Kit): void {
  ring(k, 0.75, 0.24, 0, 0.23, 0.02, C.coalBlack, 12);
  for (const z of [-0.45, 0.45]) ring(k, -0.35, 0.24, z, 0.23, 0.02, C.coalBlack, 12);
  k.s.box(0.95, 0.06, 1.0, -0.35, 0.5, 0, C.woodLight, { jitter: 0.03 });
  for (const z of [-0.5, 0.5]) k.s.box(0.95, 0.18, 0.04, -0.35, 0.6, z, C.ironBlue, { jitter: 0 });
  k.s.box(0.04, 0.18, 1.0, -0.82, 0.6, 0, C.ironBlue, { jitter: 0 });
  k.s.rod(0.1, 0.5, 0, 0.75, 0.24, 0, 0.025, C.ironBlue, { seg: 5 });
  k.s.rod(0.4, 0.4, 0, 0.45, 0.92, 0, 0.022, C.ironBlue, { seg: 5 });
  k.s.box(0.18, 0.05, 0.1, 0.45, 0.95, 0, '#5a3b2a', { jitter: 0 });
  k.s.rod(0.72, 0.4, 0, 0.66, 0.95, 0, 0.02, C.ironBlue, { seg: 5 });
  k.s.rod(0.66, 0.95, -0.22, 0.66, 0.95, 0.22, 0.014, C.ironLight, { seg: 4 });
  k.c.box(1.6, 0.8, 1.1, 0, 0.4, 0);
}

/** White chest freezer with a sliding glass lid (the shop's). */
export function chestFreezer(k: Kit): void {
  k.s.box(1.1, 0.72, 0.62, 0, 0.36, 0, C.enamelWhite, { jitter: 0.01 });
  k.s.box(1.12, 0.06, 0.64, 0, 0.75, 0, '#dfe7ea', { jitter: 0 });
  k.d.box(0.5, 0.02, 0.54, -0.26, 0.785, 0, '#bfe6ef', { glow: GLOW.shopLights, jitter: 0 });
  k.d.box(0.5, 0.02, 0.54, 0.26, 0.79, 0, '#a9dceb', { glow: GLOW.shopLights, jitter: 0 });
  k.d.box(0.7, 0.14, 0.012, 0, 0.5, 0.315, C.plasticBlue, { jitter: 0 });
  k.d.box(0.5, 0.05, 0.014, 0, 0.5, 0.318, C.enamelWhite, { jitter: 0 });
  k.c.box(1.1, 0.8, 0.62, 0, 0.4, 0);
}

/** Dial telephone under a little orange hood, mounted on a wall at local z=0. */
export function publicPhone(k: Kit, y = 1.15): void {
  k.s.box(0.36, 0.06, 0.32, 0, y + 0.3, 0.16, C.orange, { jitter: 0 });
  k.s.box(0.36, 0.5, 0.03, 0, y + 0.06, 0.015, C.orange, { jitter: 0 });
  k.s.box(0.2, 0.26, 0.1, 0, y, 0.08, '#e6e2d4', { jitter: 0 });
  k.d.cyl(0.055, 0.02, 0, y + 0.01, 0.135, C.coal, { rot: [Math.PI / 2, 0, 0], seg: 10, jitter: 0 });
  k.s.box(0.22, 0.05, 0.06, 0, y + 0.15, 0.13, C.red, { jitter: 0 });
  k.s.cable(0.1, y + 0.12, 0.13, 0.1, y - 0.08, 0.13, 0.05, 0.006, C.coal, 4);
}

/** A thermos and an enamel mug on a small table/sill (decor). */
export function thermos(k: Kit, x = 0, y = 0, z = 0): void {
  k.s.cyl(0.055, 0.3, x, y, z, C.thermosRed, { seg: 8 });
  k.s.cyl(0.035, 0.05, x, y + 0.3, z, C.woodLight, { seg: 6 });
  k.s.cyl(0.04, 0.08, x + 0.12, y, z, C.enamelWhite, { seg: 8 });
}

/** 煤球炉: a bucket stove lined with clay, an aluminium kettle on top, embers glowing in the vent. */
export function coalStove(k: Kit, kettle = true): void {
  k.s.cyl(0.17, 0.42, 0, 0, 0, '#5a5f6a', { seg: 10 });
  k.s.cyl(0.175, 0.04, 0, 0.42, 0, '#c9b9a0', { seg: 10 });
  k.s.cyl(0.08, 0.02, 0, 0.455, 0, '#3a3a44', { seg: 8 });
  k.d.box(0.12, 0.08, 0.02, 0, 0.1, 0.165, '#ff8a3a', { glow: GLOW.stove, jitter: 0 });
  k.s.frame(0.16, 0.12, 0.03, 0.025, 0, 0.1, 0.16, '#3a3a44');
  for (const s of [-1, 1]) k.s.rod(s * 0.17, 0.32, 0, s * 0.22, 0.32, 0, 0.012, '#3a3a44', { seg: 3 });
  if (kettle) {
    k.s.cyl(0.13, 0.16, 0, 0.47, 0, '#c4c8cc', { seg: 10, rTop: 0.09 });
    k.s.cyl(0.03, 0.03, 0, 0.63, 0, '#3a3a44', { seg: 6 });
    k.s.rod(0.11, 0.55, 0, 0.21, 0.66, 0, 0.018, '#c4c8cc', { seg: 4 });
    k.s.rod(-0.1, 0.62, 0, 0.1, 0.62, 0, 0.01, '#3a3a44', { seg: 3 });
    k.s.rod(-0.1, 0.62, 0, -0.08, 0.7, 0, 0.01, '#3a3a44', { seg: 3 });
    k.s.rod(0.1, 0.62, 0, 0.08, 0.7, 0, 0.01, '#3a3a44', { seg: 3 });
    k.s.rod(-0.08, 0.7, 0, 0.08, 0.7, 0, 0.01, '#3a3a44', { seg: 3 });
  }
  k.c.cyl(0.18, 0.5, 0, 0, 0, undefined, { seg: 8 });
}

/** A braid of garlic or a string of dried corn hanging from a nail. */
export function hangingStrings(k: Kit, x: number, y: number, z: number, kind: 'garlic' | 'corn' | 'chili'): void {
  k.s.rod(x, y, z, x, y - 0.06, z, 0.005, C.rope, { seg: 3 });
  const n = kind === 'corn' ? 4 : 7;
  for (let i = 0; i < n; i++) {
    const yy = y - 0.08 - i * (kind === 'corn' ? 0.13 : 0.06);
    if (kind === 'garlic') k.s.ball(0.035, x + (i % 2 ? 0.02 : -0.02), yy, z, '#efe6d2', { detail: 0, scale: [1, 0.9, 1] });
    else if (kind === 'chili') k.s.cone(0.02, 0.09, x + (i % 2 ? 0.025 : -0.025), yy - 0.06, z, '#c9332a', { seg: 4, rot: [Math.PI, 0, (i % 2 ? 0.3 : -0.3)] });
    else k.s.ball(0.045, x, yy, z, '#e8b030', { detail: 0, scale: [1, 2.0, 1] });
  }
}

/** Wheel ring helper exported for districts (hoops, tires). */
export { ring };
