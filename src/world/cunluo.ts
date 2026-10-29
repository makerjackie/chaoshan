import { Vector3 } from 'three';
import type { Ctx, Kit } from './context';
import { CS, couplets, doorLeaves, gableEnd, sidianjin, tiledRoof, xiashanhu, type Element } from './cskit';
import { mulberry32, shade, type ColorLike } from './kit';
import { GLOW } from './materials';
import { subDir } from './layout';
import { bicycle, potPlant } from './props90';
import { bambooChair, bambooLaundry, firecrackerPaper, kumquatPot, radishTrays, teaTable, waterJar } from './village-props';
import { banyan, bananaPlant, longan, tudiShrine } from './foliage';
import { tianyang } from './fields';

/** Village fabric (村落): whole blocks of houses in the Chaoshan comb layout (梳式布局).
 * Houses stand shoulder to shoulder in rows, all facing the same way; each row has a strip
 * of red-brick forecourt (埕) in front of the doors, then a granite-slab lane (巷) runs
 * along the row; narrow fire lanes (火巷) separate the houses within a row. The row plan is
 * a string per row, one token per plot:
 *   x 下山虎 (courtyard house with two front gables), s 四点金, j 竹竿厝 (narrow house, gable to
 *   the lane), l a newer two-storey house in white tiles, g a kitchen garden, t a fruit tree,
 *   k a fishermen's granite house (石厝), n net racks and drying fish.
 * Every plot that would sit on a road, a story spot or an existing building is skipped. */

export type Plot = 'x' | 's' | 'j' | 'l' | 'g' | 't' | 'k' | 'n';

const SIZE: Record<Plot, [number, number]> = {
  x: [3.8, 3.4], s: [4.6, 4.2], j: [2.1, 3.0], l: [2.5, 2.7], g: [2.0, 2.2], t: [1.4, 1.4], k: [2.6, 2.6], n: [2.0, 1.6],
};
const ELEMENTS: Element[] = ['metal', 'wood', 'water', 'fire', 'earth'];
const WALLS: ColorLike[] = [CS.plaster, '#e6dcc6', '#ece6d8', '#ddd2bb', CS.shell, '#e9e2d0', '#bdb9ae', '#c7c1b3'];
const TILE_FACADES: ColorLike[] = ['#f1efe8', '#e9e4d8', '#e7d9cf', '#d9e2e3', '#efe7cf'];
export const PAVING = {
  earth: ['#cbbfa6', '#c6b99f', '#d0c4ab'] as ColorLike[],
  granite: ['#bdb8ab', '#b3aea0', '#c6c1b4', '#aaa597'] as ColorLike[],
  brick: ['#b0604a', '#a85a44', '#b86a52', '#9f5541'] as ColorLike[],
};

export interface VillageSpec {
  zone: string;
  lat: number; lon: number;
  /** Bearing (degrees) the house fronts face. */
  facing: number;
  rows: string[];
  seed: number;
  /** Depth of the brick forecourt and width of the lane in front of each row. */
  yard?: number; lane?: number;
  /** Fire-lane gap between neighbouring plots. */
  gap?: number;
  /** A banyan and an earth-god shrine at the village mouth (default true). */
  banyan?: boolean;
}

/** 竹竿厝: a narrow single-storey house whose gable end (厝角头) faces the lane, the ridge
 * running back from it. One door with couplets and a stone-grilled window. */
export function jianHouse(k: Kit, o: { w: number; d: number; wall: ColorLike; gable: Element; couplet: number; door: ColorLike }): void {
  const { w, d } = o;
  const P = 0.14, H = 1.75, rise = 0.62;
  k.s.block(-w / 2 - 0.06, -0.6, -d - 0.06, w / 2 + 0.06, P, 0.06, CS.granite, { jitter: 0.01 });
  const g = k.at(0, P, 0);
  g.s.box(w, H, d, 0, H / 2, -d / 2, o.wall, { jitter: 0.01 });
  g.s.box(w + 0.01, 0.36, d + 0.01, 0, 0.18, -d / 2, CS.granite, { jitter: 0 });
  tiledRoof(g, w - 0.1, d, H, rise, 0, -d / 2, { ridge: 'z', mosaic: 0, overhang: 0.12, ribStep: 0.34 });
  gableEnd(g, o.gable, w + 0.14, H, rise, 0.1, 0, 0.03, o.wall, true);
  gableEnd(g.at(0, 0, -d, Math.PI), o.gable, w + 0.14, H, rise, 0.1, 0, 0.03, o.wall, true);
  // door to one side, a grilled window on the other
  const side = w > 2.6 ? 0 : -0.35, DW = 0.7, DH = 1.35;
  g.s.frame(DW + 0.18, DH + 0.1, 0.08, 0.09, side, (DH + 0.1) / 2, 0.06, CS.granite);
  doorLeaves(g, side, 0.02, DW, DH, o.door, false);
  couplets(g, side, 0.07, DW + 0.18, DH + 0.06, o.couplet);
  if (side !== 0) {
    g.d.box(0.36, 0.36, 0.02, 0.62, 1.15, 0.06, CS.window, { glow: GLOW.windows, jitter: 0 });
    g.s.frame(0.44, 0.44, 0.04, 0.05, 0.62, 1.15, 0.06, CS.granite);
  }
  k.s.block(side - DW / 2 - 0.12, -0.4, 0.02, side + DW / 2 + 0.12, 0.08, 0.2, CS.granite, { jitter: 0 });
  k.c.block(-w / 2 - 0.06, -0.6, -d - 0.06, w / 2 + 0.06, P + H + rise, 0.06);
}

/** A newer two-storey village house: white tile facade, blue glass windows with aluminium
 * frames, a balcony over the door, a flat roof with a parapet, a stair hut and a water tank,
 * a red iron gate with couplets. Most Chaoshan villages are a mix of these and the old houses. */
export function louHouse(k: Kit, o: { w: number; d: number; facade: ColorLike; floors: number; couplet: number; seed: number }): void {
  const { w, d, floors } = o;
  const FH = 1.25, P = 0.12;
  const H = floors * FH;
  k.s.block(-w / 2, -0.6, -d, w / 2, P, 0, CS.graniteDark, { jitter: 0 });
  const g = k.at(0, P, 0);
  g.s.box(w, H, d, 0, H / 2, -d / 2, o.facade, { jitter: 0 });
  // tile courses: thin darker bands at each floor line
  for (let f = 1; f < floors; f++) g.s.box(w + 0.03, 0.06, d + 0.03, 0, f * FH, -d / 2, shade(o.facade, -0.12), { jitter: 0 });
  // parapet with a red-brick cap line, stair hut, water tank
  g.s.box(w + 0.04, 0.3, d + 0.04, 0, H + 0.15, -d / 2, shade(o.facade, -0.04), { jitter: 0 });
  g.s.box(w + 0.06, 0.04, d + 0.06, 0, H + 0.31, -d / 2, '#9b4a3a', { jitter: 0 });
  g.s.box(1.0, 0.9, 1.1, w / 2 - 0.65, H + 0.45, -d + 0.7, shade(o.facade, -0.06), { jitter: 0 });
  g.s.cyl(0.26, 0.5, -w / 2 + 0.5, H + 0.3, -d + 0.6, '#cfd3d6', { seg: 8, jitter: 0 });
  // ground floor: red iron double gate with couplets
  const DW = 0.95, DH = 1.05;
  g.s.box(DW, DH, 0.04, 0, DH / 2, 0.02, '#b2362b', { jitter: 0 });
  g.d.box(0.03, DH * 0.9, 0.01, 0, DH / 2, 0.045, '#e0b24a', { jitter: 0 });
  couplets(g, 0, 0.05, DW, DH, o.couplet);
  // windows: blue glass in aluminium frames, one per side downstairs, a row upstairs
  const glass = '#5d86a6';
  for (const s of [-1, 1]) {
    if (w > 2.4) {
      g.d.box(0.5, 0.55, 0.02, s * (w / 2 - 0.5), 0.75, 0.01, glass, { glow: GLOW.windows, jitter: 0 });
      g.s.frame(0.56, 0.61, 0.03, 0.03, s * (w / 2 - 0.5), 0.75, 0.01, '#d6dadc');
    }
  }
  for (let f = 1; f < floors; f++) {
    const y = f * FH + 0.62;
    g.d.box(w * 0.62, 0.6, 0.02, 0, y, 0.01, glass, { glow: GLOW.windows, jitter: 0 });
    g.s.frame(w * 0.62 + 0.06, 0.66, 0.03, 0.03, 0, y, 0.01, '#d6dadc');
    // balcony slab with a railing (the first floor only)
    if (f === 1) {
      g.s.box(w * 0.8, 0.08, 0.5, 0, f * FH + 0.04, 0.25, shade(o.facade, -0.08), { jitter: 0 });
      g.s.box(w * 0.8, 0.36, 0.03, 0, f * FH + 0.26, 0.49, shade(o.facade, -0.15), { jitter: 0 });
    }
  }
  // an air-conditioner box and a red lucky banner by the door
  g.s.box(0.36, 0.22, 0.16, w / 2 - 0.35, FH + 0.25, 0.1, '#e8e8e4', { jitter: 0 });
  k.c.block(-w / 2, -0.6, -d, w / 2, P + H + 0.9, 0);
}

/** 石厝: a fishermen's house of granite blocks (the coast near Shantou and Nan'ao): coursed
 * stone walls, a low grey roof with stones laid on the tiles against typhoons, a small window. */
export function stoneHouse(k: Kit, o: { w: number; d: number; seed: number; couplet: number }): void {
  const { w, d } = o;
  const H = 1.55, rise = 0.5;
  const stone = ['#a9a69c', '#9f9b90', '#b3afa3'][o.seed % 3];
  k.s.block(-w / 2 - 0.04, -0.6, -d - 0.04, w / 2 + 0.04, 0.1, 0.04, CS.graniteDark, { jitter: 0.01 });
  const g = k.at(0, 0.1, 0);
  g.s.box(w, H, d, 0, H / 2, -d / 2, stone, { jitter: 0.012 });
  // block courses: thin darker lines around the walls
  for (let i = 1; i < 4; i++) g.s.box(w + 0.012, 0.025, d + 0.012, 0, i * H / 4, -d / 2, shade(stone, -0.18), { jitter: 0 });
  tiledRoof(g, w, d, H, rise, 0, -d / 2, { mosaic: 0, ribStep: 0.4, overhang: 0.14 });
  // stones holding the tiles down
  const r = mulberry32(o.seed);
  for (let i = 0; i < 6; i++) {
    const x = (r() - 0.5) * (w - 0.4), side = r() > 0.5 ? 1 : -1, t = 0.25 + r() * 0.5;
    g.s.ball(0.07 + r() * 0.04, x, H + rise * (1 - t) + 0.08, -d / 2 + side * t * (d / 2 + 0.14), '#8d897f', { detail: 0, jitter: 0.03 });
  }
  const DW = 0.6, DH = 1.2;
  g.s.frame(DW + 0.14, DH + 0.08, 0.08, 0.08, -0.3, (DH + 0.08) / 2, 0.03, CS.granite);
  g.s.box(DW, DH, 0.04, -0.3, DH / 2, 0.02, '#5a4433', { jitter: 0 });
  couplets(g, -0.3, 0.05, DW + 0.14, DH + 0.04, o.couplet);
  g.d.box(0.32, 0.3, 0.02, w / 2 - 0.5, 1.0, 0.01, CS.window, { glow: GLOW.windows, jitter: 0 });
  g.s.frame(0.4, 0.38, 0.04, 0.05, w / 2 - 0.5, 1.0, 0.01, CS.granite);
  k.c.block(-w / 2 - 0.04, -0.6, -d - 0.04, w / 2 + 0.04, H + rise + 0.2, 0.04);
}

/** Bamboo racks hung with fishing nets, and a tray rack of fish drying in the sun. */
export function netRacks(k: Kit, r: () => number): void {
  const pole = '#a88a5c', netc = ['#3f6f6a', '#6a8a5a', '#8a5a4a'][Math.floor(r() * 3)];
  for (const x of [-0.8, 0, 0.8]) k.s.rod(x, 0, -0.6, x, 1.3, -0.6, 0.025, pole, { seg: 4 });
  k.s.rod(-0.85, 1.25, -0.6, 0.85, 1.25, -0.6, 0.02, pole, { seg: 4 });
  // the net: a sagging dark panel with a float line
  k.s.box(1.6, 0.9, 0.015, 0, 0.78, -0.6, netc, { jitter: 0.04 });
  for (let i = 0; i < 6; i++) k.d.ball(0.035, -0.7 + i * 0.28, 1.2, -0.58, i % 2 ? '#e8b24a' : '#d24a3a', { detail: 0, jitter: 0 });
  // drying fish on a bamboo tray on trestles
  k.s.box(1.4, 0.03, 0.7, 0, 0.55, 0.3, '#c7a76a', { jitter: 0 });
  for (const x of [-0.6, 0.6]) for (const z of [0.0, 0.6]) k.s.rod(x, 0, z, x, 0.54, z, 0.02, pole, { seg: 3 });
  for (let i = 0; i < 10; i++) k.s.box(0.18, 0.02, 0.06, -0.55 + (i % 5) * 0.27, 0.58, 0.12 + Math.floor(i / 5) * 0.32, '#cdbfa8', { rot: [0, (r() - 0.5) * 0.6, 0], jitter: 0.01 });
  k.c.box(1.7, 1.3, 0.2, 0, 0.65, -0.6);
}

/** Small things by a door: a water jar, a pot, a bicycle, a little door-god niche. */
function doorstep(k: Kit, w: number, r: () => number): void {
  const x = (r() > 0.5 ? 1 : -1) * (w / 2 - 0.45);
  const roll = r();
  if (roll < 0.3) waterJar(k.down(x, 0.45));
  else if (roll < 0.55) kumquatPot(k.down(x, 0.45), r, 0.8);
  else if (roll < 0.7) potPlant(k.down(x, 0.4), r() > 0.5 ? 'scallion' : 'pot');
  else if (roll < 0.8) bicycle(k.down(x, 0.55, Math.PI / 2 + (r() - 0.5) * 0.3), r() > 0.5 ? '#2f5d8a' : '#3a3a40', { collide: false });
}

interface Placed { plot: Plot; kit: Kit; w: number; d: number; x: number; z: number }

/** Lay out one village block. Returns the house kits (fronts) for later decoration. */
export function combVillage(ctx: Ctx, spec: VillageSpec): Placed[] {
  const { b, ground } = ctx;
  const r = mulberry32(spec.seed);
  const yard = spec.yard ?? 1.0, laneW = spec.lane ?? 0.95, gap = spec.gap ?? 0.6;
  const frame = b.place(spec.lat, spec.lon, spec.facing);
  const plans = spec.rows.map(row => row.replace(/\s+/g, '').split('') as Plot[]);
  // existing structures: centroids of collider triangles near the block
  const blockDir = frame.up;
  const others: Vector3[] = [];
  const P = b.structures.positions;
  for (let i = 0; i < P.length; i += 9) {
    const c = new Vector3((P[i] + P[i + 3] + P[i + 6]) / 3, (P[i + 1] + P[i + 4] + P[i + 7]) / 3, (P[i + 2] + P[i + 5] + P[i + 8]) / 3);
    if (c.clone().normalize().dot(blockDir) > 0.85) others.push(c.normalize());
  }
  const right = new Vector3(1, 0, 0).transformDirection(frame.matrix);
  const fwd = frame.forward;
  const local = (n: Vector3): [number, number] => {
    const p = n.clone().multiplyScalar(frame.origin.length()).sub(frame.origin);
    return [p.dot(right), p.dot(fwd)];
  };
  const otherLocal = others.map(local);
  const anchors = [...Object.values(b.spots), ...Object.values(b.npcs), ...(b.spawn ? [b.spawn] : [])].map(a => a!.normal);
  const blocked = (x0: number, x1: number, z0: number, z1: number): boolean => {
    for (const [x, z] of otherLocal) if (x > x0 - 0.3 && x < x1 + 0.3 && z > z0 - 0.3 && z < z1 + 0.3) return true;
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [(x0 + x1) / 2, (z0 + z1) / 2], [(x0 + x1) / 2, z1], [(x0 + x1) / 2, z0]]) {
      if (ground.pathDistance(subDir(frame, x, z)) < 0.35) return true;
    }
    // story spots, residents and the spawn keep a little room
    const c = subDir(frame, (x0 + x1) / 2, (z0 + z1) / 2);
    for (const a of anchors) {
      const [ax, az] = local(a);
      if (ax > x0 - 1.0 && ax < x1 + 1.0 && az > z0 - 1.0 && az < z1 + 1.0 && a.dot(c) > 0.9) return true;
    }
    return false;
  };

  const placed: Placed[] = [];
  let z = 0;
  let extent = 0;
  plans.forEach((plots, ri) => {
    const width = plots.reduce((s, p) => s + SIZE[p][0], 0) + gap * (plots.length - 1);
    const depth = Math.max(...plots.map(p => SIZE[p][1]));
    let x = -width / 2;
    const row: Placed[] = [];
    for (const plot of plots) {
      const [w, d] = SIZE[plot];
      const cx = x + w / 2;
      x += w + gap;
      if (blocked(cx - w / 2, cx + w / 2, z - d, z + yard + laneW * 0.5)) continue;
      row.push({ plot, kit: b.on(frame, cx, z, 0, 0, spec.zone), w, d, x: cx, z });
    }
    if (row.length) {
      const x0 = Math.min(...row.map(p => p.x - p.w / 2)) - 0.5, x1 = Math.max(...row.map(p => p.x + p.w / 2)) + 0.5;
      extent = Math.max(extent, Math.abs(x0), Math.abs(x1));
      // beaten earth under the row, then its lane (granite slabs) and the brick forecourts
      ground.paved(frame, x0 - 0.3, x1 + 0.3, z - depth - 0.4, z + yard + laneW + 0.2, PAVING.earth, { cell: 0.9, seed: spec.seed + ri, style: { rough: 0.5, halo: 0.3, mottle: 0.5 } });
      ground.paved(frame, x0, x1, z + yard, z + yard + laneW, PAVING.granite, { cell: 0.42, stagger: true, seed: spec.seed + ri, style: { rough: 0.12, halo: 0.08, mottle: 0.3 } });
    }
    for (const p of row) {
      const { plot, kit, w, d, x: cx } = p;
      const wall = WALLS[Math.floor(r() * WALLS.length)];
      const gable = ELEMENTS[Math.floor(r() * ELEMENTS.length)];
      const couplet = Math.floor(r() * 4);
      if (plot === 'x' || plot === 's' || plot === 'j' || plot === 'l') {
        ground.paved(frame, cx - w / 2 + 0.05, cx + w / 2 - 0.05, z, z + yard, PAVING.brick, { cell: 0.26, seed: spec.seed * 31 + placed.length, style: { rough: 0.08, halo: 0.04, mottle: 0.25 } });
      }
      switch (plot) {
        case 'x': xiashanhu(kit, { w, d, wall, gable, couplet, lite: true, lanterns: r() > 0.75 }); break;
        case 's': sidianjin(kit, { w, d, wall, gable, couplet, lite: true, lanterns: false }); break;
        case 'j': jianHouse(kit, { w, d, wall, gable, couplet, door: r() > 0.5 ? CS.doorRed : CS.door }); break;
        case 'l': louHouse(kit, { w, d, facade: TILE_FACADES[Math.floor(r() * TILE_FACADES.length)], floors: r() > 0.7 ? 3 : 2, couplet, seed: spec.seed + placed.length }); break;
        case 'g': {
          // a kitchen garden: ridged beds and a few banana plants
          ground.paved(frame, cx - w / 2, cx + w / 2, z - d, z, ['#7a5a3c', '#6d5035', '#5f8a3f', '#6a9a48'], { cell: 0.4, seed: spec.seed + placed.length, style: { rough: 0.4, halo: 0.2, mottle: 0.4 } });
          for (let i = 0; i < 3; i++) bananaPlant(b.kit(b.frameOn(frame, cx - w / 2 + 0.4 + i * 0.6, z - d + 0.4), spec.zone), r, 0.75 + r() * 0.2, r() > 0.6);
          break;
        }
        case 't': longan(b.on(frame, cx, z - d / 2, r() * 6, 0, spec.zone), r, 0.85 + r() * 0.2); break;
        case 'k': stoneHouse(kit, { w, d, seed: spec.seed + placed.length, couplet }); break;
        case 'n': netRacks(b.on(frame, cx, z - d / 2, 0, 0, spec.zone), r); break;
      }
      if (plot !== 'g' && plot !== 't' && plot !== 'n') doorstep(kit, w, r);
      placed.push(p);
    }
    z -= depth + laneW + yard;
  });
  // lane life: a tea table with bamboo chairs in a forecourt, firecracker paper by a door
  for (const p of placed) {
    if (p.plot === 'g' || p.plot === 't' || p.plot === 'n') continue;
    const roll = r();
    if (roll < 0.14) {
      const t = b.on(frame, p.x + (r() - 0.5) * 0.6, p.z + 0.55, r() * 6, 0, spec.zone);
      teaTable(t);
      bambooChair(t.at(0.45, 0, 0, -Math.PI / 2));
      bambooChair(t.at(-0.45, 0, 0, Math.PI / 2));
    } else if (roll < 0.3) firecrackerPaper(b.on(frame, p.x, p.z + 0.6, 0, 0, spec.zone), r, 0.6, 18);
  }
  // the village mouth: a banyan with a little earth-god shrine under it, at the front corner
  if (placed.length && spec.banyan !== false) {
    const front = plans[0];
    const width = front.reduce((s, p) => s + SIZE[p][0], 0) + gap * (front.length - 1);
    const bx = (r() > 0.5 ? 1 : -1) * (width / 2 + 1.4), bz = yard + laneW + 0.6;
    const n = subDir(frame, bx, bz);
    if (ground.pathDistance(n) > 1.2 && !blocked(bx - 1, bx + 1, bz - 1, bz + 1)) {
      banyan(b.on(frame, bx, bz, r() * 6, 0, spec.zone), r, { scale: 1.1, roots: 10 });
      tudiShrine(b.on(frame, bx + 0.9, bz + 0.2, Math.PI, 0, spec.zone));
      ground.paved(frame, bx - 1.2, bx + 1.2, bz - 0.9, bz + 1.0, PAVING.earth, { cell: 0.9, seed: spec.seed + 5, style: { rough: 0.6, halo: 0.3, mottle: 0.5 } });
    }
  }
  // keep the wild scatter out of the block
  if (placed.length) ground.clear(subDir(frame, 0, (z + yard) / 2), Math.max(extent, -z / 2) + 0.5);
  // laundry poles in some lanes
  for (const p of placed) if (p.plot === 'x' && r() > 0.6) bambooLaundry(b.on(frame, p.x + p.w / 2 + 0.3, p.z + 0.5, Math.PI / 2, 0, spec.zone), 1.6);
  for (const p of placed) if (p.plot === 'j' && r() > 0.65) radishTrays(b.on(frame, p.x, p.z + 0.55, 0, 0, spec.zone), r, 2);
  return placed;
}

/** The village blocks around the home village and the harbor (built after the roads, so
 * plots on a road are skipped, and before the wild scatter, which keeps out of them). */
export function buildCunluo(ctx: Ctx): void {
  // the home village around the ancestral hall: rows facing south
  combVillage(ctx, { zone: 'cun-w', lat: 27, lon: -32, facing: 180, seed: 42, rows: ['j x j', 'x l x'] });
  combVillage(ctx, { zone: 'cun-e', lat: 17, lon: 30, facing: 180, seed: 41, rows: ['x j', 'j x l', 'x t x'] });
  // south of the main road: rows facing it, their backs to the fields and the river
  combVillage(ctx, { zone: 'cun-sw', lat: -8, lon: -30, facing: 0, seed: 43, rows: ['x j x l', 'j x g x'] });
  combVillage(ctx, { zone: 'cun-se', lat: -8, lon: 32, facing: 0, seed: 44, rows: ['l x j x', 'x t x j'] });
  // more hamlets in the wide country between the places
  combVillage(ctx, { zone: 'cun-n', lat: 56, lon: 52, facing: 180, seed: 45, rows: ['x j x', 'j t j'] });
  combVillage(ctx, { zone: 'cun-nw', lat: 30, lon: -82, facing: 160, seed: 46, rows: ['j x l', 'x j x', 'g x'] });
  combVillage(ctx, { zone: 'cun-far', lat: 22, lon: -160, facing: 180, seed: 47, rows: ['x j x', 'l x j', 'x g'] });
  combVillage(ctx, { zone: 'cun-q', lat: -10, lon: 92, facing: 0, seed: 48, rows: ['x j l x', 't x j'] });
  combVillage(ctx, { zone: 'cun-ne', lat: 22, lon: 122, facing: 200, seed: 49, rows: ['j x j', 'x l x'] });
  // the fishermen's hamlet above the harbor bay: granite houses, nets and drying fish
  combVillage(ctx, { zone: 'yucun', lat: -27, lon: 183, facing: 185, seed: 50, rows: ['k n k k', 'k k n k', 'n k k'], yard: 0.7, lane: 0.8, gap: 0.5 });

  // 田洋: the patchwork of fields south of the river and in the open country
  let seed = 500;
  for (const lat of [-50, -57, -64, -71]) {
    for (let lon = -150; lon < 180; lon += lat < -60 ? 22 : 16) tianyang(ctx, lat, lon + (lat % 2) * 4, 4, 3, (lon % 3) * 0.12, seed++);
  }
  for (const [lat, lon] of [[-20, 128], [-22, 142], [-18, -66], [-22, -84], [-16, -100], [-20, 62], [12, -100], [-8, -140], [58, 90], [60, 20]]) {
    tianyang(ctx, lat, lon, 4, 3, 0.2, seed++);
  }
}
