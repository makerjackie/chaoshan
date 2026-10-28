import { Vector3 } from 'three';
import { dir } from '../chapter/data';
import type { Ctx, Kit } from './context';
import { frameRoot, Part } from './context';
import { polyPrim, shade, type ColorLike } from './kit';
import { C } from './palette';
import { GLOW } from './materials';
import { sign } from './signs';
import { bicycle, briquettes, coalStove, hangingStrings, pigeonCoop, potPlant, tvAntenna } from './props90';
import { groundPoint } from './terrain';
import { makeFrame, type Frame } from './frame';
import { sphereTangent } from '../sphere';
import { Puffs } from './puffs';

/** 3号楼: the four-storey red-brick block where you live. Two stairwell units
 * built as separate halves so each follows the planet's curve. Front (+Z) faces
 * the courtyard to the south. Your home: west unit, 3F, left balcony. Xiaopang:
 * east unit, 2F, left balcony. Ayuan: east unit, 4F, right balcony (packed boxes). */

export const BLOCK_LAT = 24.5;
const HALF_W = 3.8, D = 2.6, P = 0.32, F = 1.5, FLOORS = 4;
const TOP = P + F * FLOORS;
const FZ = D / 2;
const APT_X = [-1.3, 1.3];

type Home = 'player' | 'xiaopang' | 'ayuan' | 'amin' | null;
interface Apartment { floor: number; x: number; home: Home; balcony: boolean; curtain: ColorLike | null; grille: boolean; tv?: boolean; props?: 'bike' | 'cage' | 'boxes' | 'pickles' | 'laundry' }

const WEST: Apartment[] = [
  { floor: 0, x: -1.3, home: null, balcony: false, curtain: C.curtainYellow, grille: true, tv: true },
  { floor: 0, x: 1.3, home: 'amin', balcony: false, curtain: '#e8a0b4', grille: true },
  { floor: 1, x: -1.3, home: null, balcony: true, curtain: '#9fc2a8', grille: true, props: 'pickles' },
  { floor: 1, x: 1.3, home: null, balcony: true, curtain: null, grille: false, props: 'laundry' },
  { floor: 2, x: -1.3, home: 'player', balcony: true, curtain: C.curtainYellow, grille: false, props: 'cage' },
  { floor: 2, x: 1.3, home: null, balcony: true, curtain: C.curtainRed, grille: true, tv: true },
  { floor: 3, x: -1.3, home: null, balcony: true, curtain: '#b9c8e6', grille: true, props: 'laundry' },
  { floor: 3, x: 1.3, home: null, balcony: true, curtain: C.curtainYellow, grille: false },
];
const EAST: Apartment[] = [
  { floor: 0, x: -1.3, home: null, balcony: false, curtain: '#9fc2a8', grille: true },
  { floor: 0, x: 1.3, home: null, balcony: false, curtain: C.curtainRed, grille: true, tv: true },
  { floor: 1, x: -1.3, home: 'xiaopang', balcony: true, curtain: null, grille: false, props: 'bike' },
  { floor: 1, x: 1.3, home: null, balcony: true, curtain: C.curtainYellow, grille: true, props: 'laundry' },
  { floor: 2, x: -1.3, home: null, balcony: true, curtain: '#e8a0b4', grille: true, tv: true },
  { floor: 2, x: 1.3, home: null, balcony: true, curtain: '#b9c8e6', grille: false, props: 'pickles' },
  { floor: 3, x: -1.3, home: null, balcony: true, curtain: C.curtainRed, grille: true, props: 'laundry' },
  { floor: 3, x: 1.3, home: 'ayuan', balcony: true, curtain: null, grille: false, props: 'boxes' },
];

const HOME_GLOW: Record<Exclude<Home, null>, number> = { player: GLOW.homePlayer, xiaopang: GLOW.homeXiaopang, ayuan: GLOW.homeAyuan, amin: GLOW.homeAmin };

/** Frame for a half: centered at lon offset, front toward the yard (south). */
function halfFrame(side: -1 | 1): Frame {
  const lonOffset = side * (HALF_W / 2) / (0.2443 * Math.cos(BLOCK_LAT * Math.PI / 180));
  const n = dir(BLOCK_LAT, lonOffset);
  return makeFrame(groundPoint(n), sphereTangent(n, dir(BLOCK_LAT - 10, lonOffset).sub(n)));
}

function glass(k: Kit, x: number, y: number, w: number, h: number, o: { glow?: number; curtain?: ColorLike | null; mullion?: 'cross' | 'split'; tint?: ColorLike } = {}): void {
  // pane just proud of the brick so it shows (and glows at night), curtains in front of it
  k.d.box(w - 0.06, h - 0.06, 0.02, x, y, 0.015, o.tint ?? C.glassBlue, { glow: o.glow ?? GLOW.windows, jitter: 0 });
  if (o.curtain) {
    k.d.box((w - 0.08) * 0.34, h - 0.12, 0.02, x - (w - 0.08) * 0.33, y + 0.01, 0.03, o.curtain, { glow: o.glow ?? GLOW.windows, jitter: 0 });
    k.d.box((w - 0.08) * 0.34, h - 0.12, 0.02, x + (w - 0.08) * 0.33, y + 0.01, 0.03, o.curtain, { glow: o.glow ?? GLOW.windows, jitter: 0 });
  }
  k.s.frame(w, h, 0.07, 0.045, x, y, -0.02, C.enamelWhite);
  k.s.box(0.03, h - 0.05, 0.03, x, y, 0.045, C.enamelWhite, { jitter: 0 });
  if (o.mullion !== 'split') k.s.box(w - 0.05, 0.03, 0.03, x, y + h * 0.22, 0.045, C.enamelWhite, { jitter: 0 });
  // concrete sill
  k.s.box(w + 0.14, 0.05, 0.12, x, y - h / 2 - 0.03, 0.06, C.concrete, { jitter: 0 });
}

/** Rusty security grille cage in front of a window. */
function grille(k: Kit, x: number, y: number, w: number, h: number, depth = 0.2): void {
  const z0 = 0.02, z1 = depth;
  for (let i = 0; i <= 6; i++) {
    const gx = x - w / 2 + w * i / 6;
    k.s.rod(gx, y - h / 2, z1, gx, y + h / 2, z1, 0.012, C.rust, { seg: 3, jitter: 0 });
  }
  for (const gy of [y - h / 2, y - h / 6, y + h / 6, y + h / 2]) k.s.rod(x - w / 2, gy, z1, x + w / 2, gy, z1, 0.012, C.rust, { seg: 3, jitter: 0 });
  for (const s of [-1, 1]) for (const gy of [y - h / 2, y + h / 2]) k.s.rod(x + s * w / 2, gy, z0, x + s * w / 2, gy, z1, 0.012, C.rust, { seg: 3, jitter: 0 });
  k.s.box(w + 0.04, 0.02, depth, x, y + h / 2 + 0.01, depth / 2, shade(C.rust, 0.1), { jitter: 0 });
}

function balconyProps(k: Kit, apt: Apartment, x: number, base: number, ctx: Ctx): void {
  const z = FZ + 0.3;
  switch (apt.props) {
    case 'pickles':
      for (let i = 0; i < 2; i++) { k.s.cyl(0.11, 0.22, x + 0.45 - i * 0.24, base, z - 0.1, '#8a5a3c', { seg: 8, rTop: 0.07 }); k.s.cyl(0.08, 0.03, x + 0.45 - i * 0.24, base + 0.22, z - 0.1, shade('#8a5a3c', -0.2), { seg: 8 }); }
      potPlant(k.at(x - 0.5, base + 0.58, z + 0.18), 'scallion');
      hangingStrings(k, x - 0.62, base + 1.3, FZ + 0.12, 'garlic');
      hangingStrings(k, x - 0.42, base + 1.3, FZ + 0.12, 'chili');
      break;
    case 'laundry':
      for (const s of [-1, 1]) k.s.rod(x + s * 0.55, base + 1.25, FZ + 0.05, x + s * 0.55, base + 1.25, FZ + 1.15, 0.016, '#d8b56a', { seg: 4 });
      [C.sheetBlue, C.enamelWhite, '#f2a0a0', C.curtainYellow].forEach((color, i) => {
        const zz = FZ + 0.35 + i * 0.22;
        k.f.box(1.0, 0.03, 0.012, x, base + 1.24, zz, C.coal, { jitter: 0 });
        k.f.box(0.26, 0.42 - (i % 2) * 0.12, 0.016, x - 0.25 + (i % 2) * 0.45, base + 1.0 + (i % 2) * 0.06, zz, color, { sway: 0.3, swayHeight: 2.0, jitter: 0.02 });
      });
      break;
    case 'cage':
      // a bird cage hanging from the balcony ceiling, and two pots on the parapet
      k.s.rod(x + 0.45, base + 1.48, z, x + 0.45, base + 1.2, z, 0.006, C.coal, { seg: 3 });
      k.s.cyl(0.11, 0.24, x + 0.45, base + 0.96, z, '#c9a46a', { seg: 8, rTop: 0.06 });
      k.s.cyl(0.115, 0.02, x + 0.45, base + 0.96, z, C.woodDark, { seg: 8 });
      potPlant(k.at(x - 0.45, base + 0.58, z + 0.2), 'pot');
      potPlant(k.at(x - 0.1, base + 0.58, z + 0.2), 'cactus');
      break;
    case 'bike':
      // a kid's bike and a washtub on the balcony
      k.s.cyl(0.24, 0.16, x + 0.4, base, z - 0.05, C.plasticRed, { seg: 10, rTop: 0.28 });
      potPlant(k.at(x - 0.5, base + 0.58, z + 0.2), 'pot');
      break;
    case 'boxes':
      // packed for the move: cardboard boxes tied with string
      for (const [bx, by, bw] of [[-0.35, 0, 0.5], [0.25, 0, 0.55], [-0.1, 0.4, 0.45]] as const) {
        k.s.box(bw, 0.4, 0.4, x + bx, base + by + 0.2, z - 0.05, '#c9a26e', { jitter: 0.04 });
        k.s.box(bw + 0.01, 0.02, 0.41, x + bx, base + by + 0.2, z - 0.05, C.plasticRed, { jitter: 0 });
      }
      break;
  }
  void ctx;
}

function buildHalf(ctx: Ctx, side: -1 | 1): void {
  const { b, ground } = ctx;
  const frame = halfFrame(side);
  const k = b.kit(frame, 'block');
  const apartments = side < 0 ? WEST : EAST;

  // ---- shell: concrete plinth, brick walls, concrete ring beams at each floor
  k.s.block(-HALF_W / 2 - 0.05, -0.7, -D / 2 - 0.05, HALF_W / 2 + 0.05, P, D / 2 + 0.05, C.concrete, { jitter: 0.02 });
  k.s.box(HALF_W, F * FLOORS, D, 0, P + F * FLOORS / 2, 0, C.redBrick, { jitter: 0.015 });
  for (let f = 1; f <= FLOORS; f++) k.s.box(HALF_W + 0.06, 0.1, D + 0.06, 0, P + F * f - 0.02, 0, C.concrete, { jitter: 0 });
  // brick courses: a few darker horizontal strips per floor read as brickwork from afar
  for (let f = 0; f < FLOORS; f++) for (const t of [0.28, 0.62]) {
    for (const s of [-1, 1]) k.d.box(HALF_W + 0.012, 0.025, 0.01, 0, P + F * f + F * t, s * (D / 2 + 0.003), C.redBrickDark, { jitter: 0.04 });
  }
  // roof slab and parapet
  k.s.box(HALF_W + 0.12, 0.14, D + 0.12, 0, TOP + 0.05, 0, C.concreteDark, { jitter: 0 });
  for (const s of [-1, 1]) k.s.box(HALF_W + 0.12, 0.4, 0.1, 0, TOP + 0.3, s * (D / 2 + 0.01), C.redBrickDark, { jitter: 0.02 });
  for (const s of [-1, 1]) if (s === side) k.s.box(0.1, 0.4, D + 0.12, s * (HALF_W / 2 + 0.01), TOP + 0.3, 0, C.redBrickDark, { jitter: 0.02 });
  k.c.block(-HALF_W / 2 - 0.05, -0.7, -D / 2 - 0.05, HALF_W / 2 + 0.05, TOP + 0.5, D / 2 + 0.05);

  const front = k.at(0, 0, FZ);
  const back = k.at(0, 0, -FZ, Math.PI);

  // ---- stairwell in the middle: doorway, canopy, unit number, half-landing windows
  const doorW = 0.86, doorH = 1.32;
  front.s.block(-doorW / 2 - 0.12, P, -0.02, doorW / 2 + 0.12, P + doorH + 0.12, 0.03, C.concreteDark, { jitter: 0 });
  front.d.box(doorW, doorH, 0.03, 0, P + doorH / 2, 0.035, '#262433', { jitter: 0 });
  // the green iron door, swung open against the wall
  front.s.box(0.05, doorH - 0.04, doorW * 0.95, doorW / 2 + 0.15, P + doorH / 2, doorW * 0.48, C.doorGreen, { jitter: 0 });
  front.s.box(0.06, 0.04, doorW * 0.6, doorW / 2 + 0.15, P + doorH * 0.55, doorW * 0.48, shade(C.doorGreen, -0.2), { jitter: 0 });
  front.c.box(0.08, doorH, doorW, doorW / 2 + 0.15, P + doorH / 2, doorW * 0.48);
  // steps
  front.s.box(doorW + 0.6, P * 0.5, 0.36, 0, P * 0.25, 0.18, C.concrete, { jitter: 0.02 });
  front.s.box(doorW + 0.6, P, 0.2, 0, P / 2, 0.1, shade(C.concrete, 0.05), { jitter: 0.02 });
  front.c.box(doorW + 0.6, P * 0.5, 0.36, 0, P * 0.25, 0.18);
  // canopy
  front.s.box(doorW + 0.5, 0.1, 0.55, 0, P + doorH + 0.22, 0.27, C.concrete, { jitter: 0 });
  front.c.box(doorW + 0.5, 0.1, 0.55, 0, P + doorH + 0.22, 0.27);
  sign(front, side < 0 ? '1单元' : '2单元', 0.5, 0.18, 0, P + doorH + 0.22, 0.55, { bg: '#1f5f8f', fg: '#ffffff', font: 'hei', weight: 600 });
  front.s.box(0.54, 0.22, 0.02, 0, P + doorH + 0.22, 0.54, C.enamelWhite, { jitter: 0 });
  for (let f = 1; f < FLOORS + 0.5; f++) {
    const y = P + F * f - F * 0.5 + 0.55;
    if (f >= FLOORS + 1) break;
    glass(front, 0, y, 0.55, 0.42, { mullion: 'split', glow: GLOW.windows });
  }
  // little mailboxes beside the door
  for (let i = 0; i < 4; i++) front.s.box(0.16, 0.14, 0.08, -doorW / 2 - 0.35, P + 0.75 + i * 0.16, 0.05, C.ironGreen, { jitter: 0.03 });
  // ads and the electric meter box
  front.s.box(0.24, 0.32, 0.01, doorW / 2 + 0.42, P + 0.9, 0.012, '#f2ecd8', { rot: [0, 0, 0.04], jitter: 0 });
  front.s.box(0.18, 0.12, 0.01, doorW / 2 + 0.38, P + 1.25, 0.012, '#f6d36a', { rot: [0, 0, -0.07], jitter: 0 });

  // ---- apartments on the front
  for (const apt of apartments) {
    const base = P + F * apt.floor;
    const x = apt.x;
    const glow = apt.home ? HOME_GLOW[apt.home] : apt.tv ? GLOW.tv : GLOW.windows;
    if (!apt.balcony) {
      glass(front, x, base + 0.85, 1.0, 0.82, { curtain: apt.curtain, glow });
      if (apt.grille) grille(front, x, base + 0.85, 1.1, 0.95, 0.2);
      // a corrugated iron rain awning over the ground-floor window
      for (let i = 0; i < 6; i++) front.s.box(0.2, 0.025, 0.42, x - 0.5 + i * 0.2, base + 1.42, 0.21, i % 2 ? C.ironGreen : shade(C.ironGreen, 0.12), { rot: [0.28, 0, 0], jitter: 0 });
      for (const s of [-1, 1]) front.s.rod(x + s * 0.55, base + 1.35, 0.02, x + s * 0.55, base + 1.43, 0.38, 0.012, C.rust, { seg: 3, jitter: 0 });
      continue;
    }
    // balcony slab, side walls, brick parapet with a white-painted top
    const bw = 1.7, bd = 0.62;
    front.s.box(bw, 0.12, bd, x, base - 0.04, bd / 2, C.concrete, { jitter: 0 });
    front.s.box(bw, 0.56, 0.1, x, base + 0.3, bd - 0.05, C.limewash, { jitter: 0.02 });
    front.s.box(bw + 0.04, 0.06, 0.16, x, base + 0.6, bd - 0.05, C.concrete, { jitter: 0 });
    for (const s of [-1, 1]) front.s.box(0.1, 0.56, bd, x + s * (bw / 2 - 0.05), base + 0.3, bd / 2, C.limewash, { jitter: 0.02 });
    front.c.box(bw, 0.7, bd, x, base + 0.3, bd / 2);
    // balcony door + window at the back wall
    glass(front, x - 0.42, base + 0.72, 0.62, 1.12, { curtain: apt.curtain, glow });
    glass(front, x + 0.38, base + 0.85, 0.72, 0.7, { curtain: apt.curtain, glow, mullion: 'split' });
    if (apt.grille) {
      // full-height cage over the open balcony
      for (let i = 0; i <= 8; i++) {
        const gx = x - bw / 2 + 0.05 + (bw - 0.1) * i / 8;
        front.s.rod(gx, base + 0.63, bd - 0.02, gx, base + F - 0.12, bd - 0.02, 0.011, C.rust, { seg: 3, jitter: 0 });
      }
      for (const gy of [base + 0.63, base + 1.0, base + F - 0.12]) front.s.rod(x - bw / 2 + 0.05, gy, bd - 0.02, x + bw / 2 - 0.05, gy, bd - 0.02, 0.011, C.rust, { seg: 3, jitter: 0 });
    }
    balconyProps(front, apt, x, base, ctx);
    if (apt.home === 'xiaopang') xiaopangCurtains(ctx, frame, x, base);
  }

  // ---- back: kitchen and bedroom windows, exhaust stains, drainpipe
  for (let f = 0; f < FLOORS; f++) {
    const base = P + F * f;
    for (const x of APT_X) {
      glass(back, x - 0.35, base + 0.85, 0.7, 0.7, { glow: GLOW.windows, curtain: f % 2 ? '#b9c8e6' : null });
      glass(back, x + 0.5, base + 0.95, 0.42, 0.5, { glow: GLOW.windows, mullion: 'split' });
      back.d.box(0.3, 0.4, 0.01, x + 0.5, base + 1.42, 0.005, shade(C.redBrickDark, -0.25), { jitter: 0.05 });
      if ((f + (x > 0 ? 1 : 0) + (side > 0 ? 1 : 0)) % 2 === 0) {
        // the coal stove's iron pipe out through the top pane, elbow up, a soot fan above
        back.s.rod(x + 0.5, base + 1.12, 0.0, x + 0.5, base + 1.12, 0.32, 0.045, '#4a4c56', { seg: 6 });
        back.s.rod(x + 0.5, base + 1.1, 0.32, x + 0.5, base + 1.5, 0.32, 0.045, '#4a4c56', { seg: 6 });
        back.s.cone(0.09, 0.07, x + 0.5, base + 1.5, 0.32, '#3a3a44', { seg: 6 });
        back.d.box(0.28, 0.35, 0.01, x + 0.5, base + 1.38, 0.008, '#3d3533', { jitter: 0.05 });
      }
    }
    glass(back, 0, base + F * 0.5 + 0.55, 0.5, 0.4, { mullion: 'split' });
  }
  back.s.cyl(0.05, TOP + 0.3, HALF_W / 2 - 0.12, 0, 0.06, C.ironLight, { seg: 6 });

  // ---- outer gable end: the big building number and a drainpipe
  const end = k.at(side * HALF_W / 2, 0, 0, side * Math.PI / 2);
  sign(end, '3号楼', 1.1, 0.5, 0, TOP - 0.7, 0.012, { bg: C.redBrick, fg: '#f6efe0', font: 'hei', weight: 900 });
  end.s.cyl(0.05, TOP + 0.3, -D / 2 + 0.15, 0, 0.06, C.ironLight, { seg: 6 });
  for (let f = 0; f < FLOORS; f++) glass(end, 0.5, P + F * f + 0.9, 0.42, 0.5, { mullion: 'split' });

  // ---- roof furniture
  const roof = k.at(0, TOP + 0.12, 0);
  // stair hatch hut
  roof.s.box(0.95, 0.85, 0.95, 0, 0.42, -0.3, C.limewash, { jitter: 0.02 });
  roof.s.box(1.05, 0.08, 1.05, 0, 0.88, -0.3, C.concreteDark, { jitter: 0 });
  roof.s.box(0.5, 0.65, 0.03, 0, 0.33, 0.18, C.doorGreen, { jitter: 0 });
  roof.c.box(0.95, 0.9, 0.95, 0, 0.45, -0.3);
  if (side < 0) {
    // water tank on legs
    for (const x of [-1.05, -0.35]) for (const z of [-0.6, 0.2]) roof.s.box(0.1, 0.55, 0.1, x - 0.6, 0.27, z, C.concreteDark, { jitter: 0 });
    roof.s.box(1.1, 0.8, 1.1, -1.3, 0.95, -0.2, C.concrete, { jitter: 0.02 });
    roof.s.box(1.16, 0.06, 1.16, -1.3, 1.37, -0.2, C.concreteDark, { jitter: 0 });
    roof.s.rod(-0.75, 0.9, -0.2, -0.75, -0.1, 0.3, 0.03, C.ironLight, { seg: 4 });
    sign(roof, '水箱', 0.4, 0.18, -1.3, 1.05, 0.355, { bg: C.concrete, fg: '#8a3b30', font: 'hei', worn: true });
    roof.c.box(1.1, 1.4, 1.1, -1.3, 0.7, -0.2);
    tvAntenna(roof.at(1.2, 0, 0.4), 1.2);
    tvAntenna(roof.at(0.9, 0, -0.9, 0.7), 0.9);
  } else {
    pigeonCoop(roof.at(1.0, 0, -0.4));
    tvAntenna(roof.at(-1.3, 0, 0.5, -0.4), 1.15);
    tvAntenna(roof.at(-0.9, 0, -0.9, 0.3), 1.0);
    tvAntenna(roof.at(0.6, 0, 0.7, 1.2), 0.8);
  }

  // ---- ground: concrete apron along the front, bike rack of coal and pots
  ground.paved(frame, -HALF_W / 2 - 0.2, HALF_W / 2 + 0.2, FZ, FZ + 0.9, [C.concrete, shade(C.concrete, -0.04), shade(C.concrete, 0.03)], { cell: 0.45, lift: 0.04, seed: side > 0 ? 3 : 4 });
  ground.clear(frame.origin, 3.0);
  if (side < 0) {
    briquettes(b.on(frame, -1.75, FZ + 0.12), 3, 5, 2);
    potPlant(b.on(frame, 1.5, FZ + 0.2), 'scallion');
    coalStove(b.on(frame, -1.25, FZ + 0.27));
    bicycle(b.on(frame, -1.45, FZ + 0.78, Math.PI + 0.08), C.coal, { basket: true });
  } else {
    coalStove(b.on(frame, 1.55, FZ + 0.62), false);
    bicycle(b.on(frame, -1.25, FZ + 0.5, 0.06), '#3c5a8a');
    briquettes(b.on(frame, 1.8, FZ + 0.12, Math.PI), 2, 4, 2);
    potPlant(b.on(frame, -1.5, FZ + 0.25), 'pot');
    potPlant(b.on(frame, -1.15, FZ + 0.25), 'cactus');
  }

  // ---- anchors
  const doorAnchor = front.anchor(0, P * 0.5, 0.75, 0, 1);
  if (side < 0) {
    b.spots.home_door = doorAnchor;
    b.spawn = b.on(frame, 0, FZ + 1.6).anchor(0, 0, 0, 0, 1);
    b.npcs.mom = front.anchor(-1.3 + 0.2, P + F * 2 + 0.1, 0.3, 0, 1);
  } else {
    b.spots.block_door = doorAnchor;
    b.npcs.xiaopang = front.anchor(-1.3 - 0.25, P + F + 0.1, 0.32, 0, 1);
    b.npcs.nana = front.anchor(-1.3 + 0.35, P + F + 0.1, 0.32, 0, 1);
    b.spots.under_xiaopang = b.on(frame, -1.3, FZ + 1.55).anchor(0, 0, 0, 0, -1);
    // Auntie Wang knitting on a low stool by stairwell 2, a basket of yarn beside her
    const stool = b.on(frame, 1.15, FZ + 0.95, 0.4);
    stool.s.box(0.3, 0.04, 0.26, 0, 0.26, 0, '#3e5f8a', { jitter: 0 });
    for (const [x, z] of [[-0.12, -0.1], [0.12, -0.1], [-0.12, 0.1], [0.12, 0.1]]) stool.s.box(0.03, 0.26, 0.03, x, 0.13, z, C.woodDark, { jitter: 0 });
    stool.s.cyl(0.14, 0.14, 0.35, 0, 0.1, '#c9a46a', { seg: 8, rTop: 0.16 });
    stool.s.ball(0.07, 0.35, 0.18, 0.1, '#d9473f', { detail: 0 });
    stool.s.ball(0.06, 0.38, 0.17, 0.0, '#6fa58a', { detail: 0 });
    b.npcs.knitter = stool.anchor(0, 0, 0, 0, 1);
  }
}

/** Xiaopang's drawn curtains (he's napping) that open when he wakes up. */
function xiaopangCurtains(ctx: Ctx, frame: Frame, x: number, base: number): void {
  const root = frameRoot(ctx, frame);
  const closed = new Part(ctx, root, frame, new Vector3(0, 0, FZ), 21);
  closed.kit.s.box(0.6, 1.06, 0.03, x - 0.42, base + 0.72, 0.045, '#d9675a', { jitter: 0 });
  closed.kit.s.box(0.7, 0.66, 0.03, x + 0.38, base + 0.85, 0.045, '#d9675a', { jitter: 0 });
  for (const xx of [x - 0.55, x - 0.3, x + 0.2, x + 0.5]) closed.kit.s.box(0.02, 0.6, 0.035, xx, base + 0.8, 0.0, shade('#d9675a', -0.2), { jitter: 0 });
  closed.mount();
  // floating "Z z z" while asleep
  const zs = new Part(ctx, root, frame, new Vector3(x - 0.2, base + 1.5, FZ + 0.4), 22);
  for (const [i, s] of [[0, 0.16], [1, 0.12], [2, 0.09]] as const) {
    const zk = zs.kit.at(i * 0.18, i * 0.24, 0);
    zk.s.box(s, 0.025, 0.02, 0, s / 2, 0, C.enamelWhite, { jitter: 0 });
    zk.s.box(s, 0.025, 0.02, 0, -s / 2, 0, C.enamelWhite, { jitter: 0 });
    zk.s.box(s * 1.3, 0.025, 0.02, 0, 0, 0, C.enamelWhite, { rot: [0, 0, Math.atan2(s, s)], jitter: 0 });
  }
  zs.mount();
  let awake = false;
  ctx.b.onEvent('xiaopang:awake', () => { awake = true; closed.group.visible = false; zs.group.visible = false; });
  ctx.b.onUpdate(time => {
    if (awake) return;
    zs.group.position.y = base + 1.5 + Math.sin(time * 1.4) * 0.06;
    zs.group.scale.setScalar(0.9 + 0.1 * Math.sin(time * 2.1));
  });
}

/** The two halves stand on their own tangent planes, so on this small planet
 * their inner end walls lean apart: a V-shaped gap up to 1.7 m wide at the roof.
 * Fill it with a brick wedge carrying the same floor bands, roof slab and parapet. */
function buildSeam(ctx: Ctx): void {
  const n = dir(BLOCK_LAT, 0);
  const frame = makeFrame(groundPoint(n), sphereTangent(n, dir(BLOCK_LAT - 10, 0).sub(n)));
  const k = ctx.b.kit(frame, 'block');
  // each half is tilted by its distance from the seam: wall x offset grows with height
  const tilt = Math.tan((HALF_W / 2) / 14);
  const lift = (HALF_W / 2) ** 2 / 28;
  const half = (y: number) => Math.max(0.04, (y - lift) * tilt) + 0.07;
  // the wedge stops inside the roof slab (top TOP + 0.12): a shared top face z-fights from above
  const y0 = -0.7, y1 = TOP + 0.04, zf = D / 2 + 0.01;
  const prim = polyPrim([
    [[-half(y0), y0, zf], [half(y0), y0, zf], [half(y1), y1, zf], [-half(y1), y1, zf]],
    [[half(y0), y0, -zf], [-half(y0), y0, -zf], [-half(y1), y1, -zf], [half(y1), y1, -zf]],
    [[-half(y1), y1, zf], [half(y1), y1, zf], [half(y1), y1, -zf], [-half(y1), y1, -zf]],
    [[half(y0), y0, zf], [half(y0), y0, -zf], [half(y1), y1, -zf], [half(y1), y1, zf]],
    [[-half(y0), y0, -zf], [-half(y0), y0, zf], [-half(y1), y1, zf], [-half(y1), y1, -zf]],
  ]);
  k.s.shape(prim, 1, 1, 1, 0, 0, 0, C.redBrick, { jitter: 0.015, noFooting: true });
  for (let f = 1; f <= FLOORS; f++) {
    const y = P + F * f - 0.02;
    k.s.box(half(y) * 2, 0.1, D + 0.06, 0, y, 0, C.concrete, { jitter: 0, noFooting: true });
  }
  k.s.box(half(TOP + 0.05) * 2 + 0.1, 0.14, D + 0.12, 0, TOP + 0.05, 0, C.concreteDark, { jitter: 0 });
  for (const s of [-1, 1]) k.s.box(half(TOP + 0.3) * 2 + 0.1, 0.4, 0.1, 0, TOP + 0.3, s * (D / 2 + 0.01), C.redBrickDark, { jitter: 0.02 });
  // a cast-iron downpipe running down the joint on both faces
  for (const s of [-1, 1]) k.s.box(0.07, TOP, 0.07, 0, TOP / 2, s * (D / 2 + 0.05), C.iron, { jitter: 0, noFooting: true });
}

export function buildBlock(ctx: Ctx): void {
  buildHalf(ctx, -1);
  buildHalf(ctx, 1);
  buildSeam(ctx);
  // kitchen smoke from a back window around dinner time is added by the yard's time hook
  const smokeAt = halfFrame(1);
  const puff = new Puffs(ctx, new Vector3().copy(smokeAt.origin).addScaledVector(smokeAt.up, P + F * 2 + 1.4).addScaledVector(smokeAt.forward, -FZ - 0.3), { count: 8, radius: 0.12, rise: 1.6, color: '#efeae0', seed: 5 });
  ctx.b.onTime(day => puff.set(day > 0.55));
  // sounds from the windows: a radio on a 1F sill, dinner on the stoves round the back,
  // and at dusk mothers calling their kids home from the balconies
  const at = (side: -1 | 1, x: number, height: number, out: number) => {
    const f = halfFrame(side);
    return f.origin.clone().addScaledVector(f.up, height).addScaledVector(f.forward, out).addScaledVector(new Vector3(1, 0, 0).transformDirection(f.matrix), x);
  };
  ctx.b.emitter('tune', at(1, 1.3, P + F + 0.9, FZ + 0.4), { tune: 'ballad', reach: 9, to: 0.97, level: 0.85 });
  ctx.b.emitter('kitchen', at(-1, -1.3, P + F * 1.5, -FZ - 0.4), { reach: 8, from: 0.5, to: 0.97 });
  ctx.b.emitter('kitchen', at(1, 1.3, P + F * 0.5 + 0.9, -FZ - 0.4), { reach: 8, from: 0.6, to: 0.97 });
  ctx.b.emitter('cry', at(-1, 1.3, P + F * 2 + 1.0, FZ + 0.6), { call: 'dinner', reach: 18, from: 0.62, to: 0.98, every: [34, 58] });
  ctx.b.emitter('cry', at(1, -1.3, P + F * 3 + 1.0, FZ + 0.6), { call: 'dinner', reach: 18, from: 0.7, to: 0.98, every: [40, 66] });
}
