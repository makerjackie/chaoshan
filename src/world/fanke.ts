import type { Ctx, Kit } from './context';
import { shade, type ColorLike } from './kit';
import { GLOW } from './materials';
import { CS, gableEnd, goldPanel, lantern, tiledRoof } from './cskit';
import { palm } from './foliage';
import { sign } from './signs';
import { sampleLine, smoothLine, subDir } from './layout';
import { dir } from '../chapter/data';
import { dirtColor } from './ground';
import { placeModel } from './models';

/** 番客楼, the overseas-returned family's mansion (中西合璧): a two-storey house built
 * with money sent home from Nanyang. Western colonnade, arched windows and a
 * balustraded balcony under a Chaoshan grey-tile roof with a mosaic ridge and round
 * metal-element gable ends; a walled front garden with a frangipani and a palm, a
 * granite gate with a name plaque and red lanterns. The old man who sailed to Siam
 * at thirteen sits on the steps.
 * Frame: origin at the middle of the garden gate, +Z out toward the road (bearing 120). */

const W = 5.0, D = 3.0;
const H1 = 1.75, H2 = 1.55;
const WALL = '#efe4cc', TRIM = '#fbf6ea', ACCENT = '#c98f6a', SHUTTER = '#4f7f6a';

/** A frangipani (鸡蛋花): a pale grey branching trunk with leaf rosettes and cream-yellow flowers. */
function frangipani(k: Kit, r: () => number): void {
  k.s.taper(0, 0, 0, 0.05, 0.9, 0, 0.11, 0.08, '#b7aea0', { seg: 6 });
  const tips: [number, number, number][] = [];
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + r() * 0.4;
    const tx = Math.cos(a) * 0.55, tz = Math.sin(a) * 0.55, ty = 1.35 + r() * 0.3;
    k.s.taper(0.05, 0.85, 0, tx, ty, tz, 0.06, 0.035, '#b7aea0', { seg: 5 });
    tips.push([tx, ty, tz]);
  }
  for (const [x, y, z] of tips) {
    k.f.ball(0.28, x, y + 0.12, z, '#4f8a4a', { detail: 1, scale: [1, 0.45, 1], sway: 0.25, swayHeight: 1.6 });
    for (let j = 0; j < 4; j++) {
      const a = j * 1.57 + r();
      k.d.ball(0.05, x + Math.cos(a) * 0.13, y + 0.24, z + Math.sin(a) * 0.13, j % 2 ? '#fbf3d8' : '#f6d46a', { detail: 0, scale: [1, 0.5, 1], jitter: 0 });
    }
  }
  k.c.box(0.25, 1.2, 0.25, 0, 0.6, 0);
}

/** Arched Western window with shutters and a keystone. */
function archWindow(k: Kit, x: number, y: number, z: number, w = 0.46, h = 0.8): void {
  k.d.box(w, h, 0.02, x, y + h / 2, z + 0.01, '#33404a', { glow: GLOW.windows, jitter: 0 });
  k.s.frame(w + 0.1, h + 0.08, 0.05, 0.05, x, y + h / 2, z, TRIM);
  k.s.ball(w / 2 + 0.05, x, y + h + 0.02, z - 0.02, TRIM, { detail: 1, scale: [1, 0.55, 0.15], jitter: 0 });
  k.d.ball(w / 2 - 0.02, x, y + h + 0.01, z + 0.0, '#5d7f8a', { glow: GLOW.windows, detail: 1, scale: [1, 0.5, 0.12], jitter: 0 });
  k.s.box(0.08, 0.12, 0.06, x, y + h + w / 2 * 0.55 + 0.03, z + 0.02, ACCENT, { jitter: 0 });
  for (const s of [-1, 1]) k.s.box(w / 2, h, 0.03, x + s * (w * 0.75 + 0.05), y + h / 2, z + 0.05, SHUTTER, { rot: [0, s * -0.35, 0], jitter: 0 });
}

/** A run of balusters between two posts. */
function balustrade(k: Kit, x0: number, x1: number, y: number, z: number, color: ColorLike = TRIM): void {
  const len = x1 - x0;
  k.s.box(len, 0.06, 0.14, (x0 + x1) / 2, y + 0.42, z, color, { jitter: 0 });
  k.s.box(len, 0.05, 0.12, (x0 + x1) / 2, y + 0.03, z, color, { jitter: 0 });
  const n = Math.max(2, Math.round(len / 0.14));
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * len / n;
    k.s.cyl(0.035, 0.36, x, y + 0.05, z, color, { seg: 5, rTop: 0.025, noFooting: true });
  }
}

function mansion(k: Kit): void {
  const back = -D;
  // granite plinth, ground floor walls set back behind the colonnade
  k.s.block(-W / 2 - 0.1, -0.5, back - 0.1, W / 2 + 0.1, 0.24, 0.1, CS.granite, { jitter: 0.01 });
  const g = k.at(0, 0.24, 0);
  const V = 0.75; // veranda depth
  g.s.box(W, H1 + H2, D - V, 0, (H1 + H2) / 2, back + (D - V) / 2, WALL, { jitter: 0.008 });
  g.s.box(W + 0.02, 0.36, D - V + 0.02, 0, 0.18, back + (D - V) / 2, shade(WALL, -0.12), { jitter: 0 });
  // ground floor: door in the middle with a carved gold panel, arched windows either side
  const fw = -V;
  g.s.frame(0.9, 1.4, 0.08, 0.1, 0, 0.7, fw + 0.02, CS.granite);
  g.s.box(0.72, 1.3, 0.05, 0, 0.65, fw + 0.01, CS.doorRed, { jitter: 0 });
  goldPanel(g, 1.0, 0.24, 0, 1.55, fw + 0.03);
  for (const x of [-1.6, -0.9, 0.9, 1.6]) archWindow(g, x, 0.45, fw, 0.4, 0.75);
  // colonnade: six columns with capitals, round arches between them
  const xs = [-2.4, -1.45, -0.48, 0.48, 1.45, 2.4];
  for (const x of xs) {
    g.s.box(0.26, 0.14, 0.26, x, 0.07, -0.12, CS.granite, { jitter: 0 });
    g.s.cyl(0.1, H1 - 0.3, x, 0.14, -0.12, TRIM, { seg: 8, noFooting: true });
    g.s.box(0.24, 0.14, 0.24, x, H1 - 0.1, -0.12, TRIM, { jitter: 0 });
    k.c.box(0.24, H1, 0.24, x, H1 / 2 + 0.24, -0.12);
  }
  for (let i = 0; i + 1 < xs.length; i++) {
    const mid = (xs[i] + xs[i + 1]) / 2, span = xs[i + 1] - xs[i] - 0.24;
    g.s.ball(span / 2, mid, H1 - 0.18, -0.12, WALL, { detail: 1, scale: [1, 0.55, 0.16], jitter: 0 });
  }
  // the veranda ceiling = the balcony floor, with the cornice band
  g.s.box(W + 0.1, 0.18, V + 0.15, 0, H1 + 0.05, -V / 2 + 0.03, WALL, { jitter: 0 });
  g.s.box(W + 0.16, 0.06, V + 0.2, 0, H1 + 0.16, -V / 2 + 0.03, TRIM, { jitter: 0 });
  // upper floor: balcony balustrade between the upper columns, French windows behind
  const y2 = H1 + 0.19;
  for (const x of xs) {
    g.s.box(0.18, H2 - 0.1, 0.18, x, y2 + (H2 - 0.1) / 2, -0.12, TRIM, { jitter: 0 });
  }
  for (let i = 0; i + 1 < xs.length; i++) {
    balustrade(g, xs[i] + 0.09, xs[i + 1] - 0.09, y2, -0.12);
    const mid = (xs[i] + xs[i + 1]) / 2;
    if (i !== 2) archWindow(g, mid, y2 + 0.05, fw, 0.42, 0.95);
  }
  // the centre bay: a pair of doors onto the balcony and a pediment with the family plaque
  g.s.box(0.62, 1.1, 0.04, 0, y2 + 0.55, fw + 0.01, SHUTTER, { jitter: 0 });
  g.s.frame(0.72, 1.18, 0.06, 0.05, 0, y2 + 0.59, fw + 0.01, TRIM);
  const topY = H1 + H2 + 0.05;
  g.s.box(W + 0.14, 0.12, V + 0.2, 0, topY, -V / 2 + 0.03, TRIM, { jitter: 0 });
  g.s.box(1.4, 0.55, 0.14, 0, topY + 0.33, -0.08, WALL, { jitter: 0 });
  g.s.ball(0.72, 0, topY + 0.58, -0.08, WALL, { detail: 1, scale: [1, 0.45, 0.12], jitter: 0 });
  g.s.box(1.0, 0.24, 0.04, 0, topY + 0.36, 0.0, '#7a2a20', { jitter: 0 });
  sign(g, '怀远楼', 0.9, 0.2, 0, topY + 0.36, 0.025, { bg: '#7a2a20', fg: CS.goldBright, font: 'kai', weight: 900 });
  // the Chaoshan roof over the house body (ridge along the front) with round gable ends
  tiledRoof(g, W, D - V, H1 + H2, 0.8, 0, back + (D - V) / 2, { mosaic: 2, overhang: 0.2 });
  for (const s of [-1, 1]) gableEnd(g.at(s * (W / 2 + 0.02), 0, back + (D - V) / 2, s * Math.PI / 2), 'metal', D - V + 0.3, H1 + H2, 0.8, 0.1, 0, 0, WALL);
  // a flat roof over the veranda with a low parapet and urns at the corners
  balustrade(g, -W / 2, -0.75, topY + 0.06, -V + 0.1);
  balustrade(g, 0.75, W / 2, topY + 0.06, -V + 0.1);
  for (const s of [-1, 1]) {
    g.s.cyl(0.08, 0.06, s * (W / 2 - 0.05), topY + 0.48, -0.1, TRIM, { seg: 6, noFooting: true });
    g.s.ball(0.11, s * (W / 2 - 0.05), topY + 0.66, -0.1, ACCENT, { detail: 0, scale: [1, 1.2, 1], jitter: 0 });
  }
  // front steps
  for (let i = 0; i < 3; i++) k.s.box(1.4 - i * 0.12, 0.08, 0.22, 0, 0.04 + i * 0.08, 0.32 - i * 0.18, CS.granite, { jitter: 0 });
  k.c.block(-W / 2 - 0.1, -0.5, back - 0.1, W / 2 + 0.1, H1 + H2 + 1.2, -V + 0.05);
  k.c.box(1.4, 0.24, 0.6, 0, 0.12, 0.2);
}

/** Garden wall along three sides with a granite gate in the front wall. */
function gardenWall(k: Kit, depth: number): void {
  const w = W + 1.2, t = 0.18, h = 1.0;
  const gateW = 1.1;
  const color = '#e6dcc5';
  // front wall, two halves around the gate
  for (const s of [-1, 1]) {
    const len = (w - gateW) / 2;
    const cx = s * (gateW / 2 + len / 2);
    k.s.box(len, h, t, cx, h / 2, 0, color, { jitter: 0.01 });
    k.s.box(len + 0.04, 0.08, t + 0.08, cx, h + 0.04, 0, CS.tileDark, { jitter: 0 });
    // ornamental green-glazed tile grilles in the wall
    for (let i = 0; i < 2; i++) {
      const gx = cx - len / 4 + i * len / 2;
      k.s.box(0.36, 0.36, t + 0.02, gx, 0.6, 0, '#5f9a7a', { jitter: 0 });
      k.s.frame(0.42, 0.42, t + 0.04, 0.04, gx, 0.6, -(t + 0.04) / 2, TRIM);
    }
    k.c.box(len, h, t, cx, h / 2, 0);
  }
  // side walls back to the house
  for (const s of [-1, 1]) {
    k.s.box(t, h, depth, s * w / 2, h / 2, -depth / 2, color, { jitter: 0.01 });
    k.s.box(t + 0.08, 0.08, depth + 0.04, s * w / 2, h + 0.04, -depth / 2, CS.tileDark, { jitter: 0 });
    k.c.box(t, h, depth, s * w / 2, h / 2, -depth / 2);
  }
  // the gate: granite posts, a little tiled roof, a plaque, red lanterns
  for (const s of [-1, 1]) {
    k.s.box(0.24, 1.75, 0.3, s * (gateW / 2 + 0.12), 0.875, 0, CS.granite, { jitter: 0 });
    k.c.box(0.24, 1.75, 0.3, s * (gateW / 2 + 0.12), 0.875, 0);
  }
  k.s.box(gateW + 0.5, 0.24, 0.32, 0, 1.86, 0, CS.granite, { jitter: 0 });
  tiledRoof(k, gateW + 0.7, 0.45, 1.98, 0.3, 0, 0, { mosaic: 1, overhang: 0.12 });
  k.s.box(0.8, 0.2, 0.03, 0, 1.86, 0.17, CS.lacquer, { jitter: 0 });
  sign(k, '荣禄第', 0.72, 0.17, 0, 1.86, 0.19, { bg: CS.lacquer, fg: CS.goldBright, font: 'kai', weight: 900 });
  for (const s of [-1, 1]) lantern(k, s * 0.42, 1.74, 0.3, 0.13);
}

export function buildFanke(ctx: Ctx): void {
  const { b, ground } = ctx;
  const frame = b.place(40, -112, 120);
  const garden = 2.1;
  ground.paved(frame, -0.45, 0.45, -garden - 0.05, 0.9, ['#c9c1b0', '#bfb7a6'], { cell: 0.36, lift: 0.025 });
  ground.disc(subDir(frame, 0, -1.0), 3.2, 1.3, '#9bbd78', { frame, lift: 0.015, segments: 20 });
  ground.clear(subDir(frame, 0, -2.2), 4.6);
  // a short lane from the gate down to the road from the temple
  ground.ribbon(sampleLine(smoothLine([subDir(frame, 0, 0.6), subDir(frame, 0, 2.2), dir(37, -104)], 6), 0.3), 0.75, dirtColor, { lift: 0.02, style: { group: 'roads', layer: 0 } });

  const gate = b.on(frame, 0, 0, 0, 0, 'fanke');
  gardenWall(gate, garden);
  const house = b.on(frame, 0, -garden, 0, 0, 'fanke');
  mansion(house);

  const r = b.random;
  frangipani(b.on(frame, -1.7, -0.9, 0.4, 0, 'fanke'), r);
  palm(b.on(frame, 1.9, -1.2, 0, 0, 'fanke'), r, 1.1);
  // flower pots along the path, a stone bench, a pair of stone lions at the house steps
  for (const z of [-0.5, -1.2]) for (const s of [-1, 1]) {
    const p = b.on(frame, s * 0.62, z, 0, 0, 'fanke');
    p.s.cyl(0.11, 0.16, 0, 0, 0, '#a9553f', { seg: 7, rTop: 0.13 });
    p.f.ball(0.12, 0, 0.24, 0, '#4f7a45', { detail: 0, sway: 0.2, swayHeight: 0.5 });
    p.d.ball(0.04, 0.05, 0.33, 0.03, s < 0 ? '#e86f8f' : '#f6d46a', { detail: 0, jitter: 0 });
  }
  const bench = b.on(frame, 1.6, -0.4, -Math.PI / 2, 0, 'fanke');
  bench.s.box(0.9, 0.08, 0.32, 0, 0.36, 0, CS.granite, { jitter: 0 });
  for (const x of [-0.35, 0.35]) bench.s.box(0.12, 0.36, 0.28, x, 0.18, 0, CS.graniteDark, { jitter: 0 });
  bench.c.box(0.9, 0.42, 0.32, 0, 0.21, 0);
  for (const s of [-1, 1]) {
    const lk = b.on(frame, s * 0.95, -garden + 0.55, 0, 0, 'fanke');
    placeModel(ctx, 'stonelion', lk, { height: 0.75, yaw: s * 0.15, collider: [0.45, 0.8, 0.5], fallback: kk => lionSmall(kk, s) });
  }
  b.npcs.fanke = house.anchor(0.0, 0.16, 0.38, 0, 1);
  // the old radio on the veranda plays Chaozhou zheng (a 'clip' emitter, see world/sounds.ts)
}

/** A small granite lion on a plinth (fallback until the Hunyuan model loads). */
function lionSmall(k: Kit, s: number): void {
  k.s.box(0.4, 0.28, 0.48, 0, 0.14, 0, CS.graniteDark, { jitter: 0 });
  const g = k.at(0, 0.28, 0);
  g.s.ball(0.15, 0, 0.16, -0.04, CS.granite, { detail: 1, scale: [1, 1.1, 1.3] });
  g.s.ball(0.15, 0, 0.38, 0.05, CS.granite, { detail: 1 });
  for (let i = 0; i < 5; i++) g.s.ball(0.05, Math.cos(i * 1.3) * 0.12, 0.43 + Math.sin(i * 2) * 0.06, 0.02, CS.graniteDark, { detail: 0 });
  g.s.ball(0.06, s * 0.1, 0.07, 0.16, CS.granite, { detail: 0 });
}
