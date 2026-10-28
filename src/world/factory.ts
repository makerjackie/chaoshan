import { CAST } from './groundPaint';
import { Vector3 } from 'three';
import type { Ctx, Kit } from './context';
import { frameRoot, Part } from './context';
import { mix, shade, type ColorLike } from './kit';
import { C } from './palette';
import { GLOW } from './materials';
import { sign } from './signs';
import { bicycle, utilityPole } from './props90';
import { subDir } from './layout';
import { poplar } from './foliage';
import { addHalo } from './halos';
import type { Frame } from './frame';

/** 机械厂 on the north cap: the gate and guardhouse, two sawtooth workshops, the water
 * tower, a gantry crane over the steel yard, the bicycle shed and the loudspeaker.
 * Frame: origin at the gate, lat 60, lon −26; +Z points out of the gate toward the block. */

const ZONE = 'factory';
const ROOF = '#7d8188', ROOF_DARK = '#666a72';
const STEEL = '#5d6f86', STEEL_RUST = '#8a5f48';

/** A big steel-frame window grid on a wall (front toward +Z), glowing at night. */
function workshopWindow(k: Kit, x: number, y: number, w: number, h: number, glow = GLOW.factory): void {
  k.d.box(w - 0.04, h - 0.04, 0.02, x, y, 0.012, C.glassGreen, { glow, jitter: 0 });
  k.s.frame(w, h, 0.06, 0.04, x, y, -0.02, C.ironGreen);
  const cols = Math.max(2, Math.round(w / 0.28)), rows = Math.max(2, Math.round(h / 0.26));
  for (let i = 1; i < cols; i++) k.s.box(0.018, h - 0.06, 0.02, x - w / 2 + w * i / cols, y, 0.03, C.ironGreen, { jitter: 0 });
  for (let j = 1; j < rows; j++) k.s.box(w - 0.06, 0.018, 0.02, x, y - h / 2 + h * j / rows, 0.03, C.ironGreen, { jitter: 0 });
  // one pane swung open
  k.s.box(w / cols - 0.03, h / rows - 0.03, 0.015, x - w / 2 + w / cols * 1.5, y + h / 2 - h / rows * 0.5, 0.09, shade(C.glassGreen, -0.1), { rot: [0.5, 0, 0], jitter: 0 });
  k.s.box(w + 0.1, 0.05, 0.1, x, y - h / 2 - 0.03, 0.05, C.concrete, { jitter: 0 });
}

/** 锯齿形厂房: brick walls, a row of sawtooth north-lights along X. Front (+Z)
 * faces the yard; the big sliding door is on the +X gable end. */
function sawtoothWorkshop(k: Kit, w: number, d: number, teeth: number, label: string, flip = false): void {
  const wallH = 2.0, toothH = 0.75, bay = d / teeth;
  k.s.block(-w / 2 - 0.05, -0.7, -d / 2 - 0.05, w / 2 + 0.05, 0.12, d / 2 + 0.05, C.concrete, { jitter: 0.02 });
  k.s.box(w, wallH, d, 0, 0.12 + wallH / 2, 0, C.redBrick, { jitter: 0.015 });
  // concrete ring beam and a darker brick plinth course
  k.s.box(w + 0.06, 0.12, d + 0.06, 0, 0.12 + wallH - 0.04, 0, C.concrete, { jitter: 0 });
  k.s.box(w + 0.02, 0.32, d + 0.02, 0, 0.28, 0, C.redBrickDark, { jitter: 0.02 });
  for (const t of [0.75, 1.35]) for (const s of [-1, 1]) k.d.box(w + 0.012, 0.022, 0.01, 0, 0.12 + t, s * (d / 2 + 0.003), C.redBrickDark, { jitter: 0.04 });
  const top = 0.12 + wallH + 0.02;
  for (let i = 0; i < teeth; i++) {
    const z0 = -d / 2 + i * bay;
    // the sloped roof rises toward the glazing side and drops vertically there
    const f = flip ? -1 : 1;
    k.s.wedge(w + 0.16, toothH, bay, 0, top, z0 + bay / 2, i % 2 ? ROOF : shade(ROOF, 0.04), { rot: flip ? [0, Math.PI, 0] : undefined, jitter: 0.01 });
    const low = flip ? z0 + bay : z0, high = flip ? z0 : z0 + bay;
    // corrugation ribs running down the slope
    for (let r = 0; r < Math.round(w / 0.34); r++) {
      const x = -w / 2 + 0.1 + r * 0.34;
      k.s.rod(x, top + 0.01, low - f * 0.02, x, top + toothH * 0.93 + 0.01, high - f * bay * 0.07, 0.012, ROOF_DARK, { seg: 3, jitter: 0 });
    }
    // north-light glazing on the vertical face (a strip of panes with mullions)
    const gz = high + f * 0.012, gh = toothH * 0.68, gy = top + toothH * 0.42;
    k.d.box(w - 0.1, gh, 0.02, 0, gy, gz, C.glassGreen, { glow: GLOW.factory, jitter: 0 });
    for (let m = 0; m <= Math.round(w / 0.32); m++) k.s.box(0.025, gh + 0.04, 0.03, -w / 2 + 0.05 + m * (w - 0.1) / Math.round(w / 0.32), gy, gz + f * 0.012, C.ironGreen, { jitter: 0 });
    k.s.box(w + 0.16, 0.05, 0.06, 0, top + toothH - 0.02, gz + f * 0.01, ROOF_DARK, { jitter: 0 });
  }
  k.c.block(-w / 2 - 0.05, -0.7, -d / 2 - 0.05, w / 2 + 0.05, top + toothH, d / 2 + 0.05);

  // front: a band of tall steel windows, a downpipe at each end
  const front = k.at(0, 0, d / 2);
  const n = Math.max(2, Math.floor(w / 1.25));
  for (let i = 0; i < n; i++) workshopWindow(front, -w / 2 + (i + 0.5) * w / n, 1.25, 0.95, 1.05);
  for (const s of [-1, 1]) front.s.cyl(0.045, top + 0.1, s * (w / 2 - 0.12), 0, 0.06, C.ironLight, { seg: 6 });
  // back: smaller windows
  const back = k.at(0, 0, -d / 2, Math.PI);
  for (let i = 0; i < n; i++) workshopWindow(back, -w / 2 + (i + 0.5) * w / n, 1.45, 0.8, 0.6);

  // +X gable: the big sliding door with diagonal braces, its rail, the workshop number
  const end = k.at(w / 2, 0, 0, Math.PI / 2);
  const doorW = Math.min(1.7, d * 0.55), doorH = 1.55;
  end.d.box(doorW, doorH, 0.02, 0, 0.12 + doorH / 2, 0.01, '#2b2a33', { glow: GLOW.factory, jitter: 0 });
  // the leaf, slid half open to the side
  const leafX = -doorW * 0.55;
  end.s.box(doorW * 0.6, doorH, 0.06, leafX, 0.12 + doorH / 2, 0.06, C.doorGreen, { jitter: 0 });
  end.s.frame(doorW * 0.6, doorH, 0.03, 0.05, leafX, 0.12 + doorH / 2, 0.09, shade(C.doorGreen, -0.18));
  end.s.box(0.04, Math.hypot(doorW * 0.5, doorH - 0.1), 0.02, leafX, 0.12 + doorH / 2, 0.105, shade(C.doorGreen, -0.18), { rot: [0, 0, Math.atan2(doorW * 0.5, doorH - 0.1)], jitter: 0 });
  end.s.box(doorW * 1.8, 0.06, 0.08, -doorW * 0.25, 0.12 + doorH + 0.05, 0.06, C.iron, { jitter: 0 });
  end.s.frame(doorW + 0.16, doorH + 0.08, 0.05, 0.07, 0, 0.12 + (doorH + 0.08) / 2, -0.01, C.concreteDark);
  sign(end, label, 0.7, 0.24, 0, 0.12 + doorH + 0.32, 0.03, { bg: C.limewash, fg: '#3a3a44', font: 'hei', weight: 800, worn: true });
  end.s.box(0.76, 0.3, 0.02, 0, 0.12 + doorH + 0.32, 0.015, C.concreteDark, { jitter: 0 });
  // a small window high in the gable
  workshopWindow(end, doorW * 0.5 + 0.35, 1.5, 0.5, 0.5);
  return;
}

/** 倒锥壳水塔: concrete shaft with an inverted-cone tank, railings and a ladder. */
function waterTower(k: Kit, h = 5.6): void {
  const shaft = '#c6c0b2', tank = '#d6d0c2';
  k.s.cyl(0.85, 0.35, 0, -0.1, 0, C.concreteDark, { seg: 12, rTop: 0.8 });
  k.s.cyl(0.58, h, 0, 0.2, 0, shaft, { seg: 12, rTop: 0.48, jitter: 0.01 });
  for (let i = 1; i < 5; i++) k.s.cyl(0.6 - i * 0.02, 0.06, 0, 0.2 + h * i / 5, 0, shade(shaft, -0.08), { seg: 12, jitter: 0 });
  // door and slit windows up the shaft
  k.d.box(0.38, 0.75, 0.04, 0, 0.6, 0.57, '#3a3a44', { jitter: 0 });
  k.s.frame(0.46, 0.82, 0.05, 0.05, 0, 0.6, 0.55, C.concreteDark);
  for (let i = 0; i < 4; i++) k.d.box(0.08, 0.32, 0.03, 0, 1.7 + i * 0.95, 0.56 - i * 0.02, '#3a4256', { glow: GLOW.factory, jitter: 0 });
  // the tank: inverted cone, a drum, a shallow roof cone with a little hat
  const base = 0.2 + h;
  k.s.cyl(0.48, 0.9, 0, base - 0.05, 0, tank, { seg: 16, rTop: 1.35, jitter: 0.01 });
  k.s.cyl(1.35, 1.1, 0, base + 0.85, 0, tank, { seg: 16, jitter: 0.01 });
  k.s.cyl(1.38, 0.1, 0, base + 0.85, 0, shade(tank, -0.1), { seg: 16, jitter: 0 });
  k.s.cyl(1.38, 0.08, 0, base + 1.9, 0, shade(tank, -0.1), { seg: 16, jitter: 0 });
  k.s.cone(1.42, 0.5, 0, base + 1.97, 0, ROOF_DARK, { seg: 16 });
  k.s.cyl(0.18, 0.18, 0, base + 2.42, 0, ROOF_DARK, { seg: 8, rTop: 0.12 });
  k.s.cone(0.24, 0.16, 0, base + 2.58, 0, ROOF_DARK, { seg: 8 });
  // the painted ring band and a few stains
  k.d.cyl(1.36, 0.14, 0, base + 1.55, 0, '#b8654a', { seg: 16, jitter: 0 });
  for (let i = 0; i < 5; i++) { const a = i * 1.3; k.d.box(0.12, 0.5, 0.01, Math.sin(a) * 1.36, base + 1.15, Math.cos(a) * 1.36, shade(tank, -0.18), { rot: [0, a, 0], jitter: 0.05 }); }
  // walkway railing around the tank bottom
  const rr = 1.55, ry = base + 0.85;
  for (let i = 0; i < 20; i++) {
    const a0 = i / 20 * Math.PI * 2, a1 = (i + 1) / 20 * Math.PI * 2;
    k.s.rod(Math.cos(a0) * rr, ry + 0.4, Math.sin(a0) * rr, Math.cos(a1) * rr, ry + 0.4, Math.sin(a1) * rr, 0.015, C.ironGreen, { seg: 3, jitter: 0 });
    k.s.rod(Math.cos(a0) * rr, ry, Math.sin(a0) * rr, Math.cos(a0) * rr, ry + 0.4, Math.sin(a0) * rr, 0.012, C.ironGreen, { seg: 3, jitter: 0 });
  }
  k.s.cyl(rr, 0.05, 0, ry - 0.03, 0, C.concreteDark, { seg: 20, jitter: 0 });
  // ladder up the back of the shaft, through the walkway to the roof
  for (const s of [-1, 1]) k.s.rod(s * 0.13, 0.9, -0.62, s * 0.13, base - 0.1, -0.52, 0.016, C.rust, { seg: 3, jitter: 0 });
  for (let i = 0; i < 18; i++) { const y = 1.0 + i * (h - 1.1) / 18; const z = -0.62 + (y - 0.9) / (base - 1.0) * 0.1; k.s.rod(-0.13, y, z, 0.13, y, z, 0.01, C.rust, { seg: 3, jitter: 0 }); }
  for (let i = 0; i < 6; i++) { const y = ry + 0.1 + i * 0.2; k.s.box(0.3, 0.025, 0.025, 0, y, -1.38, C.rust, { jitter: 0 }); }
  k.c.cyl(0.62, h + 0.4, 0, -0.1, 0, undefined, { seg: 10 });
}

/** Steel pipes stacked in a pyramid along local X. */
function pipeStack(k: Kit, len: number, rows: number, r = 0.12, color: ColorLike = STEEL): void {
  for (let j = 0; j < rows; j++) for (let i = 0; i < rows - j; i++) {
    const x = (i - (rows - j - 1) / 2) * r * 2.05;
    k.s.barrelZ(r, len, x, r + j * r * 1.75, 0, (i + j) % 3 ? color : mix(color, STEEL_RUST, 0.45), { seg: 8, jitter: 0.04 });
    k.d.cyl(r * 0.7, 0.012, x, r + j * r * 1.75, len / 2 + 0.001, '#2f2f36', { rot: [Math.PI / 2, 0, 0], seg: 8, jitter: 0 });
  }
  for (const z of [-len * 0.35, len * 0.35]) k.s.box(rows * r * 2.2, 0.08, 0.12, 0, 0.04, z, C.woodDark, { jitter: 0.03 });
  k.c.box(rows * r * 2.1, rows * r * 1.75 + r, len, 0, (rows * r * 1.75 + r) / 2, 0);
}

/** I-beams in a criss-cross pile. */
function beamPile(k: Kit, len: number): void {
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    const across = j % 2 === 1;
    const off = (i - 1) * 0.32, y = 0.08 + j * 0.2;
    const kk = across ? k.at(0, 0, 0, Math.PI / 2) : k;
    kk.s.box(0.18, 0.025, len, off, y + 0.075, 0, STEEL, { jitter: 0.03 });
    kk.s.box(0.18, 0.025, len, off, y - 0.075, 0, STEEL, { jitter: 0.03 });
    kk.s.box(0.025, 0.15, len, off, y, 0, shade(STEEL, -0.12), { jitter: 0.03 });
  }
  k.c.box(len, 0.65, len, 0, 0.32, 0);
}

function guardhouse(k: Kit): void {
  const w = 1.5, d = 1.3, h = 1.6;
  k.s.block(-w / 2 - 0.04, -0.6, -d / 2 - 0.04, w / 2 + 0.04, 0.1, d / 2 + 0.04, C.concrete, { jitter: 0.02 });
  k.s.box(w, h, d, 0, 0.1 + h / 2, 0, C.limewash, { jitter: 0.015 });
  k.s.box(w + 0.02, 0.5, d + 0.02, 0, 0.35, 0, C.wainscot, { jitter: 0 });
  k.s.box(w + 0.3, 0.1, d + 0.3, 0, 0.1 + h + 0.05, 0, C.concreteDark, { jitter: 0 });
  k.s.box(w + 0.32, 0.06, 0.08, 0, 0.1 + h + 0.13, d / 2 + 0.15, C.concrete, { jitter: 0 });
  k.c.block(-w / 2 - 0.04, -0.6, -d / 2 - 0.04, w / 2 + 0.04, h + 0.3, d / 2 + 0.04);
  // big window toward the gate road (+Z) with a sliding pane and a ledge for signing in
  const f = k.at(0, 0, d / 2);
  f.d.box(1.0, 0.62, 0.02, 0, 1.15, 0.012, C.glassBlue, { glow: GLOW.windows, jitter: 0 });
  f.s.frame(1.08, 0.7, 0.06, 0.045, 0, 1.15, -0.02, C.enamelWhite);
  f.s.box(0.03, 0.62, 0.03, 0, 1.15, 0.05, C.enamelWhite, { jitter: 0 });
  f.s.box(1.2, 0.05, 0.22, 0, 0.8, 0.1, C.concrete, { jitter: 0 });
  // a thermos and the sign-in book on the ledge
  f.s.cyl(0.05, 0.26, 0.4, 0.82, 0.12, C.thermosRed, { seg: 8 });
  f.s.cyl(0.03, 0.04, 0.4, 1.08, 0.12, C.woodLight, { seg: 6 });
  f.s.box(0.26, 0.03, 0.18, -0.25, 0.84, 0.12, '#3e6a9f', { rot: [0, 0.2, 0], jitter: 0 });
  f.s.box(0.22, 0.012, 0.16, -0.25, 0.86, 0.12, '#f2ecd8', { rot: [0, 0.2, 0], jitter: 0 });
  sign(f, '传达室', 0.5, 0.17, 0, 1.6, 0.03, { bg: C.limewash, fg: '#3a3a44', font: 'hei', weight: 700 });
  // door on the +X side (toward the drive)
  const s = k.at(w / 2, 0, 0, Math.PI / 2);
  s.d.box(0.62, 1.25, 0.02, 0.15, 0.1 + 0.625, 0.012, '#4f6e8a', { jitter: 0 });
  s.s.frame(0.7, 1.32, 0.05, 0.045, 0.15, 0.1 + 0.66, -0.01, C.doorGreen);
  s.s.cyl(0.02, 0.03, -0.06, 0.75, 0.04, C.brass, { rot: [Math.PI / 2, 0, 0], seg: 6, jitter: 0 });
  // the shift bell on the wall under the eave
  s.s.box(0.18, 0.18, 0.06, -0.45, 1.5, 0.03, C.iron, { jitter: 0 });
  s.s.ball(0.11, -0.45, 1.5, 0.12, C.red, { detail: 1, scale: [1, 1, 0.55], jitter: 0 });
  s.s.cable(-0.45, 1.6, 0.02, -0.75, 1.8, 0.02, 0.05, 0.006, C.coal, 4);
  // a stovepipe through the back wall
  k.s.rod(-0.35, 1.3, -d / 2 - 0.02, -0.35, 1.3, -d / 2 - 0.25, 0.04, C.ironLight, { seg: 6 });
  k.s.rod(-0.35, 1.3, -d / 2 - 0.25, -0.35, h + 0.6, -d / 2 - 0.25, 0.04, C.ironLight, { seg: 6 });
  k.s.cone(0.08, 0.06, -0.35, h + 0.6, -d / 2 - 0.25, C.iron, { seg: 6 });
}

/** Brick gate pier with a concrete cap and a lamp. */
function pier(k: Kit, lamp: boolean): void {
  k.s.box(0.42, 1.85, 0.42, 0, 0.92, 0, C.redBrick, { jitter: 0.02 });
  k.s.box(0.52, 0.12, 0.52, 0, 1.9, 0, C.concrete, { jitter: 0 });
  k.s.box(0.3, 0.12, 0.3, 0, 2.02, 0, C.concrete, { jitter: 0 });
  for (const y of [0.4, 0.8, 1.2, 1.6]) k.d.box(0.425, 0.02, 0.425, 0, y, 0, C.redBrickDark, { jitter: 0.04 });
  if (lamp) {
    k.s.cyl(0.03, 0.25, 0, 2.08, 0, C.iron, { seg: 5 });
    k.s.cyl(0.13, 0.08, 0, 2.38, 0, C.iron, { seg: 8, rTop: 0.04 });
    k.d.ball(0.07, 0, 2.33, 0, C.glassWarm, { glow: GLOW.lamps, detail: 0, jitter: 0 });
  }
  k.c.box(0.44, 2.0, 0.44, 0, 1.0, 0);
}

/** One straight run of compound wall between two local points (x, z), on the ground in segments. */
function wallRun(ctx: Ctx, frame: Frame, ax: number, az: number, bx: number, bz: number): void {
  const { b } = ctx;
  const len = Math.hypot(bx - ax, bz - az);
  const n = Math.max(1, Math.round(len / 1.1));
  const yaw = Math.atan2(bx - ax, bz - az);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, seg = len / n;
    const k = b.on(frame, ax + (bx - ax) * t, az + (bz - az) * t, yaw, 0, ZONE);
    k.s.box(0.24, 1.35, seg + 0.02, 0, 0.55, 0, C.redBrick, { jitter: 0.02 });
    k.s.box(0.3, 0.08, seg + 0.04, 0, 1.26, 0, C.concrete, { jitter: 0 });
    // whitewashed lower band
    k.s.box(0.25, 0.35, seg + 0.025, 0, 0.12, 0, C.limewash, { jitter: 0.02 });
    if (i % 2 === 0) for (const s of [-1, 1]) k.s.box(0.32, 1.38, 0.24, 0, 0.56, s * seg / 2, C.redBrickDark, { jitter: 0.02 });
    k.c.box(0.3, 1.4, seg + 0.02, 0, 0.5, 0);
  }
}

export function buildFactory(ctx: Ctx): void {
  const { b, ground, mats } = ctx;
  const frame = b.place(60.6, -26.5, 150);
  const at = (x: number, z: number, yaw = 0) => b.on(frame, x, z, yaw, 0, ZONE);
  const r = b.random;

  // ---- ground: cinder yard, a concrete drive from the gate, worn dirt at the bike shed
  const cinder = ['#a6a095', '#9d978c', '#aaa49a', '#948f86', mix('#a6a095', C.dirt, 0.3)];
  ground.paved(frame, -3.7, 8.3, -12.0, -0.15, cinder, { cell: 0.55, lift: 0.026, seed: 7, joints: false });
  ground.paved(frame, 2.8, 7.2, -11.7, -8.0, ['#86827b', '#7d7972', '#8e8a82'], { cell: 0.5, lift: 0.034, seed: 9 });
  ground.paved(frame, -1.5, 1.5, 0.15, 1.9, [mix(C.dirt, '#b9b2a4', 0.4), mix(C.dirt, '#b9b2a4', 0.25)], { cell: 0.5, lift: 0.014, seed: 3 });
  const drive: [number, number][] = [[0, 1.4], [0, -1], [0.3, -3.4], [1.1, -5.3]];
  ground.ribbon(drive.map(([x, z]) => subDir(frame, x, z)), 1.6, (i, j) => (i + j) % 3 ? C.concrete : shade(C.concrete, -0.05), { lift: 0.042, strips: 4, style: CAST });
  ground.clear(subDir(frame, 2.2, -5.6), 7.0);
  // keep grass off the whole cinder yard (it is wider than the clearing circle)
  for (let x = -3.4; x <= 8.0; x += 2.2) for (let z = -11.6; z <= -0.4; z += 2.2) ground.clear(subDir(frame, x, z), 1.3);
  ground.clear(subDir(frame, 0, 1.6), 2.4);

  // ---- the gate: two brick piers, a sliding iron gate half open on its track, the name board
  for (const s of [-1, 1]) pier(at(s * 1.45, 0), true);
  for (const s of [-1, 1]) addHalo(at(s * 1.45, 0).p(0, 2.33, 0), 0.8, GLOW.lamps);
  sign(at(-1.45, 0), '机械三厂', 0.26, 1.15, 0, 1.05, 0.215, { bg: '#f4f0e4', fg: '#26262e', font: 'song', vertical: true, weight: 800, border: '#26262e' });
  // the yard slopes: the track and the gate follow it
  const gate = at(2.45, 0.05).level(1.0, 0);
  gate.s.box(2.0, 0.05, 0.08, 0, 0.012, 0.0, C.iron, { jitter: 0 });
  for (let i = 0; i <= 12; i++) {
    const x = -0.95 + i * 0.158;
    gate.s.box(0.025, 1.45, 0.025, x, 0.8, 0.0, C.ironGreen, { jitter: 0 });
    gate.s.cone(0.03, 0.08, x, 1.52, 0, C.ironGreen, { seg: 4 });
  }
  for (const y of [0.15, 0.9, 1.45]) gate.s.box(1.95, 0.05, 0.04, 0, y, 0, C.ironGreen, { jitter: 0 });
  gate.s.box(1.95, 0.04, 0.03, 0, 0.55, 0, C.ironGreen, { rot: [0, 0, 0.35], jitter: 0 });
  for (const x of [-0.8, 0.8]) gate.s.cyl(0.07, 0.05, x, 0.07, 0, C.coal, { rot: [Math.PI / 2, 0, 0], seg: 8, jitter: 0 });
  gate.c.box(2.0, 1.5, 0.12, 0, 0.75, 0);
  // the compound wall either side, returning back along the sides
  wallRun(ctx, frame, -1.7, 0, -3.7, 0);
  wallRun(ctx, frame, 1.7, 0, 8.0, 0);
  wallRun(ctx, frame, -3.7, -0.2, -3.7, -9.0);
  wallRun(ctx, frame, 8.0, -0.2, 8.2, -6.4);

  // ---- guardhouse just inside, the gatekeeper on his chair by the passage
  const gh = at(-2.75, -1.05);
  guardhouse(gh);
  const chair = at(-1.0, -0.75, -0.25);
  chair.s.box(0.36, 0.04, 0.34, 0, 0.3, 0, C.woodLight, { jitter: 0 });
  chair.s.box(0.36, 0.42, 0.04, 0, 0.53, -0.16, C.woodLight, { rot: [-0.1, 0, 0], jitter: 0 });
  for (const [x, z] of [[-0.15, -0.14], [0.15, -0.14], [-0.15, 0.14], [0.15, 0.14]]) chair.s.box(0.035, 0.3, 0.035, x, 0.15, z, C.woodDark, { jitter: 0 });
  chair.c.box(0.4, 0.5, 0.4, 0, 0.25, 0);
  b.npcs.guard = chair.anchor(0, 0, 0.02, 0, 1);
  // his tea table: a newspaper, an enamel mug, a little radio
  const tea = at(-1.55, -1.25, 0.2);
  tea.s.box(0.42, 0.04, 0.34, 0, 0.46, 0, C.woodLight, { jitter: 0 });
  for (const [x, z] of [[-0.17, -0.13], [0.17, -0.13], [-0.17, 0.13], [0.17, 0.13]]) tea.s.box(0.03, 0.46, 0.03, x, 0.23, z, C.woodDark, { jitter: 0 });
  tea.s.box(0.3, 0.01, 0.22, -0.04, 0.485, 0.02, '#ece6d4', { rot: [0, 0.3, 0], jitter: 0 });
  for (let i = 0; i < 4; i++) tea.s.box(0.2, 0.004, 0.012, -0.04, 0.492, -0.06 + i * 0.04, '#9a9488', { rot: [0, 0.3, 0], jitter: 0 });
  tea.s.cyl(0.04, 0.08, 0.13, 0.48, -0.08, C.enamelWhite, { seg: 8 });
  tea.d.cyl(0.041, 0.015, 0.13, 0.54, -0.08, C.plasticBlue, { seg: 8, jitter: 0 });
  tea.c.box(0.44, 0.5, 0.36, 0, 0.25, 0);

  // ---- the loudspeaker on its pole by the drive
  const speaker = at(-1.45, -3.1, -0.4);
  const top = utilityPole(speaker, 3.6, false);
  for (const s of [-1, 1]) {
    speaker.s.box(0.06, 0.06, 0.3, s * 0.06, top - 0.4, 0.1, C.iron, { rot: [0, s * 0.6, 0], jitter: 0 });
    speaker.s.cyl(0.05, 0.42, s * 0.14, top - 0.4, 0.2, '#9aa2a8', { rot: [Math.PI / 2 - 0.25, s * 0.7, 0], rTop: 0.2, seg: 10 });
    speaker.d.cyl(0.19, 0.01, s * 0.14 + Math.sin(s * 0.7) * 0.41, top - 0.4 - 0.1, 0.2 + Math.cos(s * 0.7) * 0.4, '#3a3a44', { rot: [Math.PI / 2 - 0.25, s * 0.7, 0], seg: 10, jitter: 0 });
  }
  speaker.s.cable(0, top - 0.35, 0, 0.3, 0.05, 0.25, 0.1, 0.008, C.coal, 5);
  // the loudspeaker plays a brass-band tune in bursts through the afternoon
  b.emitter('tune', speaker.p(0, top - 0.4, 0), { tune: 'march', reach: 14, cycle: [50, 65], to: 0.85 });

  // ---- 一车间: the long sawtooth workshop right of the drive, its big door toward the drive
  const shopA = at(4.6, -5.2, Math.PI);
  sawtoothWorkshop(shopA, 5.0, 3.4, 3, '一车间', true);
  // ---- 二车间: a shorter one on the left, end door toward the gate
  const shopB = at(-1.6, -7.0, -Math.PI / 2);
  sawtoothWorkshop(shopB, 3.6, 3.0, 3, '二车间', true);
  // work lights through the windows at dusk, a lamp over each big door
  addHalo(shopA.p(2.5, 1.95, 0), 0.9, GLOW.lamps);
  addHalo(shopB.p(1.8, 1.95, 0), 0.9, GLOW.lamps);
  for (const [k, x] of [[shopA, 2.5], [shopB, 1.8]] as const) {
    k.s.rod(x, 1.95, 0, x + 0.3, 1.95, 0, 0.02, C.iron, { seg: 4 });
    k.s.cyl(0.11, 0.06, x + 0.32, 1.88, 0, C.ironGreen, { seg: 8, rTop: 0.03 });
    k.d.ball(0.05, x + 0.32, 1.86, 0, C.glassWarm, { glow: GLOW.lamps, detail: 0, jitter: 0 });
  }
  // narrow-gauge rails out of 一车间's door with a little flat cart
  const rails = at(1.25, -5.2, Math.PI / 2).level(0, 0.9);
  for (const s of [-1, 1]) rails.s.box(0.035, 0.035, 1.8, s * 0.22, 0.03, 0.0, C.ironLight, { jitter: 0 });
  for (let i = 0; i < 6; i++) rails.s.box(0.6, 0.03, 0.09, 0, 0.012, -0.8 + i * 0.32, C.woodDark, { jitter: 0.03 });
  const cart = at(0.85, -5.25, Math.PI / 2);
  cart.s.box(0.62, 0.06, 0.8, 0, 0.2, 0, C.ironBlue, { jitter: 0 });
  for (const s of [-1, 1]) for (const z of [-0.26, 0.26]) cart.s.cyl(0.08, 0.04, s * 0.22, 0.09, z, C.coalBlack, { rot: [0, 0, Math.PI / 2], seg: 8, jitter: 0 });
  cart.s.box(0.4, 0.2, 0.4, -0.05, 0.33, 0.1, '#a9763f', { jitter: 0.03 });
  cart.s.cyl(0.14, 0.24, 0.12, 0.23, -0.2, STEEL, { seg: 10 });
  cart.c.box(0.65, 0.5, 0.85, 0, 0.25, 0);

  // ---- bicycle shed along the front wall, inside the gate
  const shed = at(4.4, -1.0);
  const len = 3.6, depth = 1.2, h = 1.75;
  for (let i = 0; i <= 3; i++) {
    const x = -len / 2 + len * i / 3;
    for (const z of [-depth / 2, depth / 2]) {
      shed.s.box(0.07, z < 0 ? h : h - 0.18, 0.07, x, (z < 0 ? h : h - 0.18) / 2, z, C.ironGreen, { jitter: 0 });
      shed.c.box(0.09, h, 0.09, x, h / 2, z);
    }
  }
  const slope = Math.atan2(0.18, depth);
  shed.s.box(len + 0.3, 0.05, depth + 0.35, 0, h - 0.06, 0, '#8fa3a8', { rot: [slope, 0, 0], jitter: 0 });
  for (let i = 0; i < 12; i++) shed.s.box(0.05, 0.03, depth + 0.37, -len / 2 - 0.1 + i * (len + 0.2) / 11, h - 0.03, 0, shade('#8fa3a8', -0.12), { rot: [slope, 0, 0], jitter: 0 });
  shed.c.box(len + 0.3, 0.1, depth + 0.35, 0, h - 0.06, 0);
  const bikeColors = [C.coal, C.coalBlack, '#7a2f2f', C.ironGreen, C.coal, C.ironBlue];
  bikeColors.forEach((color, i) => bicycle(shed.down(-len / 2 + 0.35 + i * 0.58, 0.05, -Math.PI / 2 + (i % 2 ? 0.07 : -0.05)), color, { basket: i === 1 || i === 4, collide: false }));
  shed.c.box(len - 0.2, 0.9, depth - 0.3, 0, 0.45, 0);
  sign(shed, '车棚', 0.44, 0.18, 0, h - 0.32, depth / 2 + 0.06, { bg: C.limewash, fg: '#3a4256', font: 'hei', weight: 700 });

  // ---- the water tower behind the workshops: the landmark you can see from the yard
  const tower = at(1.2, -10.4);
  waterTower(tower, 5.8);

  // ---- steel yard with the gantry crane on the right
  const yardFrame = b.frameOn(frame, 5.0, -9.85, 0.1);
  const steel = b.kit(yardFrame, ZONE).level(0, 2.0);
  const span = 4.0, railLen = 3.4, gh2 = 3.1;
  for (const s of [-1, 1]) {
    // rails and the A-frame legs
    // the rail in short lengths, each on the ground under it
    for (let i = 0; i < 4; i++) {
      const z = -(railLen + 0.6) / 2 + (i + 0.5) * (railLen + 0.6) / 4;
      steel.s.box(0.08, 0.06, (railLen + 0.6) / 4 + 0.01, s * span / 2, steel.groundY(s * span / 2, z) + 0.03, z, C.ironLight, { jitter: 0 });
    }
    for (const z of [-0.55, 0.55]) steel.s.rod(s * span / 2, 0.08, z, s * span / 2, gh2, 0, 0.07, C.trainYellow, { seg: 6 });
    steel.s.box(0.18, 0.18, 1.3, s * span / 2, 0.12, 0, C.trainYellow, { jitter: 0 });
    for (const z of [-0.45, 0.45]) steel.s.cyl(0.1, 0.06, s * span / 2, 0.08, z, C.coal, { rot: [0, 0, Math.PI / 2], seg: 8, jitter: 0 });
    steel.c.box(0.25, gh2, 1.2, s * span / 2, gh2 / 2, 0);
  }
  steel.s.box(span + 0.6, 0.32, 0.36, 0, gh2 + 0.12, 0, C.trainYellow, { jitter: 0 });
  for (let i = 0; i < 9; i++) steel.s.box(0.04, 0.26, 0.37, -span / 2 + i * span / 8, gh2 + 0.12, 0, shade(C.trainYellow, -0.2), { jitter: 0 });
  steel.s.box(span + 0.6, 0.03, 0.4, 0, gh2 - 0.04, 0, C.coal, { jitter: 0 });
  // a hazard stripe and the operator's little cab hanging under one end
  for (let i = 0; i < 6; i++) steel.s.box(0.12, 0.33, 0.37, -span / 2 - 0.2 + i * 0.12, gh2 + 0.12, 0.002, i % 2 ? C.coal : C.trainYellow, { jitter: 0 });
  steel.s.box(0.5, 0.55, 0.5, span / 2 - 0.4, gh2 - 0.4, 0.4, C.trainYellow, { jitter: 0 });
  steel.d.box(0.38, 0.25, 0.02, span / 2 - 0.4, gh2 - 0.3, 0.66, C.glassBlue, { glow: GLOW.factory, jitter: 0 });
  // what it lifts: pipe stacks, an I-beam pile, steel plates, a rusty coil
  pipeStack(steel.at(-1.0, 0, 0.3), 2.2, 3, 0.12);
  pipeStack(steel.at(0.6, 0, -0.6, 0.1), 1.8, 2, 0.16, mix(STEEL, STEEL_RUST, 0.5));
  beamPile(steel.at(1.0, 0, 1.0, 0.4), 1.4);
  for (let i = 0; i < 5; i++) steel.s.box(1.2, 0.04, 0.8, -1.2, 0.04 + i * 0.045, -1.2, i % 2 ? STEEL : shade(STEEL, 0.08), { rot: [0, i * 0.04, 0], jitter: 0.02 });
  steel.c.box(1.2, 0.25, 0.8, -1.2, 0.12, -1.2);
  steel.s.cyl(0.42, 0.45, 1.6, 0, -1.0, STEEL_RUST, { seg: 12, rTop: 0.42 });
  steel.s.cyl(0.18, 0.46, 1.6, 0, -1.0, '#3a3530', { seg: 10 });
  steel.c.cyl(0.44, 0.5, 1.6, 0, -1.0, undefined, { seg: 8 });
  // the trolley and hook glide back and forth along the girder
  const trolley = new Part(ctx, frameRoot(ctx, yardFrame), yardFrame, new Vector3(0, gh2 - 0.1, 0), 61);
  trolley.kit.s.box(0.5, 0.26, 0.5, 0, 0, 0, '#d9a03a', { jitter: 0 });
  for (const s of [-1, 1]) trolley.kit.s.rod(s * 0.06, -0.12, 0, s * 0.06, -1.6, 0, 0.01, C.coal, { seg: 3, jitter: 0 });
  trolley.kit.s.box(0.24, 0.12, 0.16, 0, -1.66, 0, C.trainYellow, { jitter: 0 });
  trolley.kit.s.rod(0, -1.72, 0, 0, -1.86, 0, 0.022, C.ironLight, { seg: 5 });
  trolley.kit.s.rod(0, -1.86, 0, 0.08, -1.95, 0, 0.022, C.ironLight, { seg: 5 });
  trolley.kit.s.rod(0.08, -1.95, 0, 0.1, -1.86, 0, 0.022, C.ironLight, { seg: 5 });
  trolley.mount();
  b.onUpdate(time => { trolley.group.position.x = Math.sin(time * 0.12) * (span / 2 - 0.6); });

  // ---- a round flower bed at the end of the drive, whitewashed poplars along it
  const bed = at(1.0, -7.1);
  bed.s.cyl(0.85, 0.32, 0, 0, 0, C.limewash, { seg: 16 });
  bed.s.cyl(0.88, 0.05, 0, 0.32, 0, C.concrete, { seg: 16, jitter: 0 });
  bed.s.cyl(0.8, 0.02, 0, 0.33, 0, '#6e5a48', { seg: 16, jitter: 0 });
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2 + r() * 0.2, d = 0.25 + (i % 3) * 0.2;
    bed.f.ball(0.12, Math.cos(a) * d, 0.42, Math.sin(a) * d, i % 4 ? C.leafMid : C.leafLight, { sway: 0.3, swayHeight: 0.6, detail: 0 });
    if (i % 2 === 0) bed.f.octa(0.05, Math.cos(a) * d, 0.55, Math.sin(a) * d, ['#f05a5a', '#ffd24a', '#f2a0c0'][i % 3], { sway: 0.3, swayHeight: 0.6 });
  }
  bed.s.cyl(0.07, 0.7, 0, 0.33, 0, '#6f9f4a', { seg: 5 });
  bed.f.ball(0.28, 0, 1.1, 0, '#4f8f4a', { sway: 0.4, swayHeight: 1.3, detail: 0, scale: [1, 1.3, 1] });
  bed.c.cyl(0.88, 0.4, 0, 0, 0, undefined, { seg: 12 });
  for (const [x, z] of [[1.4, -1.9], [-1.15, -2.0], [1.9, -3.9], [-0.8, -4.6]] as const) {
    const t = at(x, z, r() * 3);
    poplar(t, r, { scale: 1.05, leaf: C.poplarLeaf });
    t.s.cyl(0.13, 0.6, 0, 0, 0, C.limewash, { seg: 6, rTop: 0.1 });
    t.s.cyl(0.32, 0.06, 0, 0, 0, C.concrete, { seg: 8, jitter: 0 });
  }

  // ---- odds and ends: oil drums, a scrap heap, a wheelbarrow, a blackboard with chalk sums
  const drums = at(-0.6, -9.6, 0.3);
  for (const [x, z, c] of [[0, 0, '#3e6a8f'], [0.5, 0.1, '#7a2f2f'], [0.25, 0.48, '#3e6a8f']] as const) {
    drums.s.cyl(0.24, 0.62, x, 0, z, c, { seg: 12 });
    for (const y of [0.18, 0.44]) drums.s.cyl(0.245, 0.03, x, y, z, shade(c, -0.2), { seg: 12, jitter: 0 });
  }
  drums.s.cyl(0.24, 0.62, -0.55, 0.24, 0.1, '#5a5a62', { rot: [Math.PI / 2, 0.4, 0], seg: 12 });
  drums.c.box(1.4, 0.65, 1.0, 0, 0.32, 0.2);
  const scrap = at(7.5, -7.6);
  for (let i = 0; i < 14; i++) {
    const a = r() * Math.PI * 2, d = r() * 0.55;
    scrap.s.box(0.1 + r() * 0.5, 0.03, 0.08 + r() * 0.25, Math.cos(a) * d, 0.05 + r() * 0.3, Math.sin(a) * d, i % 3 ? STEEL_RUST : STEEL, { rot: [r() * 0.8, r() * 3, r() * 0.8], jitter: 0.05 });
  }
  scrap.s.ball(0.5, 0, 0.1, 0, '#6a5446', { detail: 0, scale: [1.2, 0.45, 1], jitter: 0.03 });
  scrap.c.cyl(0.65, 0.5, 0, 0, 0, undefined, { seg: 7 });
  const barrow = at(-2.2, -4.3, 1.1);
  barrow.s.box(0.5, 0.2, 0.7, 0, 0.36, 0, C.ironGreen, { rot: [-0.1, 0, 0], jitter: 0 });
  barrow.s.cyl(0.13, 0.05, 0, 0.13, 0.42, C.coalBlack, { rot: [0, 0, Math.PI / 2], seg: 10, jitter: 0 });
  for (const s of [-1, 1]) { barrow.s.rod(s * 0.18, 0.3, -0.3, s * 0.24, 0.42, -0.75, 0.018, C.woodDark, { seg: 4 }); barrow.s.rod(s * 0.18, 0.28, -0.3, s * 0.18, 0.0, -0.28, 0.016, C.ironGreen, { seg: 3 }); }
  barrow.s.ball(0.2, 0, 0.42, 0.02, '#4a4a52', { detail: 0, scale: [1, 0.4, 1.3] });
  barrow.c.box(0.55, 0.5, 0.9, 0, 0.25, -0.1);
  const board = at(2.9, -2.65, -0.25);
  for (const s of [-1, 1]) board.s.box(0.06, 1.3, 0.06, s * 0.6, 0.65, 0, C.woodDark, { jitter: 0 });
  board.s.box(1.15, 0.75, 0.05, 0, 0.95, 0, '#2f4a3e', { jitter: 0 });
  board.s.frame(1.22, 0.82, 0.06, 0.04, 0, 0.95, -0.02, C.woodLight);
  sign(board, '本周产量', 0.6, 0.12, -0.18, 1.2, 0.03, { bg: '#2f4a3e', fg: '#e8e4d8', font: 'kai', weight: 600 });
  for (let i = 0; i < 4; i++) board.s.box(0.5 + (i % 2) * 0.3, 0.018, 0.005, -0.1 + (i % 2) * 0.12, 1.05 - i * 0.11, 0.03, '#d8d4c8', { jitter: 0 });
  board.c.box(1.25, 1.3, 0.12, 0, 0.65, 0);

  // ---- lights: workshops glow at dusk; the shift bell rings once as the day turns
  let previous = -1;
  const bellAt = gh.p(0.75, 1.5, 0.45);
  b.onTime(day => {
    mats.setGlow(GLOW.factory, [1.15, 0.92, 0.55], Math.min(1, Math.max(0, (day - 0.5) / 0.3)) * 0.9);
    if (previous >= 0 && previous < 0.62 && day >= 0.62) b.signal('bell', bellAt);
    previous = day;
  });
}
