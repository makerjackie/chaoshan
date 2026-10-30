import { Vector3 } from 'three';
import { dir, PLANET_RADIUS, SEA_RADIUS } from '../chapter/data';
import { terrainHeight } from './terrain';
import { ROADS } from './wild';
import type { Ctx, Kit } from './context';
import { CS, couplets, doorLeaves, gableEnd, paifang, sidianjin, tiledRoof, weather, weatherHouse, xiashanhu, type Element } from './cskit';
import { mulberry32, shade, type ColorLike } from './kit';
import { decal } from './cards';
import { GLOW } from './materials';
import { sampleLine, smoothLine, subDir } from './layout';
import { makeFrame, northAt } from './frame';
import { bicycle, potPlant } from './props90';
import { lanternString as flagString } from './strings';
import { glowLantern, lowShop } from './town-kit';
import { VP, bambooChair, bambooLaundry, firecrackerPaper, kumquatPot, radishTrays, teaTable, waterJar } from './village-props';
import { banyan, bananaPlant, bougainvillea, longan, tudiShrine } from './foliage';
import { brickStack, chickenCoop, firewoodBundle, foamBoxes, motorbike, plasticStools, sandPile, scooter, offeringTable, solarHeater } from './village-life';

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
/** Painted panels in eave friezes: landscapes and flowers in soft mineral colours. */
const FRIEZE: ColorLike[] = ['#6f9c8e', '#c97a5a', '#7d93b8', '#d9b45a', '#9cae6a'];
const BUNTING: ColorLike[] = ['#d6382e', '#f2c94c', '#3f8a66', '#3c6fb4', '#e07a3a', '#f4f0e6'];
const TILE_FACADES: ColorLike[] = ['#f1efe8', '#e9e4d8', '#e7d9cf', '#d9e2e3', '#efe7cf'];
export const PAVING = {
  earth: ['#cbbfa6', '#c6b99f', '#d0c4ab'] as ColorLike[],
  granite: ['#bdb8ab', '#b3aea0', '#c6c1b4', '#aaa597'] as ColorLike[],
  brick: ['#b0604a', '#a85a44', '#b86a52', '#9f5541'] as ColorLike[],
  /** The village floor: old cast concrete over beaten earth, patched and stained. */
  cement: ['#c3bcab', '#bab2a1', '#cac3b2', '#b5ad9b'] as ColorLike[],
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
  /** The name on the village gate archway (none without). */
  name?: string;
  /** A pond in front of the village (default true, where there is room). */
  pond?: boolean;
  /** Colors of the floor under the whole block (default old concrete). */
  floor?: ColorLike[];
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
  tiledRoof(g, w - 0.1, d, H, rise, 0, -d / 2, { ridge: 'z', mosaic: 0, overhang: 0.12, ribStep: 0.22 });
  gableEnd(g, o.gable, w + 0.14, H, rise, 0.1, 0, 0.03, o.wall, true);
  gableEnd(g.at(0, 0, -d, Math.PI), o.gable, w + 0.14, H, rise, 0.1, 0, 0.03, o.wall, true);
  // the painted frieze under the eaves (水车堵): a white band with coloured panels between dark borders
  g.d.box(w - 0.06, 0.2, 0.02, 0, H - 0.16, 0.07, '#f1ece0', { jitter: 0 });
  g.d.box(w - 0.06, 0.03, 0.025, 0, H - 0.27, 0.07, '#34383c', { jitter: 0 });
  for (let i = 0; i < 3; i++) g.d.box((w - 0.5) / 3 - 0.08, 0.12, 0.025, -(w - 0.5) / 3 + i * (w - 0.5) / 3, H - 0.16, 0.075, FRIEZE[(i + o.couplet) % FRIEZE.length], { jitter: 0 });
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
  weatherHouse(g, w, d, H, Math.round(w * 71 + d * 13), { skirt: 0.36 });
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
  // parapet: a low wall, then the green glazed balusters (绿琉璃瓶栏杆) every Chaoshan roof
  // terrace has along the front, under a red-brick cap line; stair hut, water tank
  g.s.box(w + 0.04, 0.12, d + 0.04, 0, H + 0.06, -d / 2, shade(o.facade, -0.04), { jitter: 0 });
  const posts = Math.max(4, Math.round(w / 0.16));
  for (let i = 0; i < posts; i++) g.s.cyl(0.035, 0.16, -w / 2 + (i + 0.5) * w / posts, H + 0.12, 0.0, '#3f8f6a', { seg: 4, rTop: 0.02, jitter: 0 });
  g.s.box(w + 0.04, 0.16, d - 0.1, 0, H + 0.2, -d / 2 - 0.05, shade(o.facade, -0.04), { jitter: 0 });
  g.s.box(w + 0.06, 0.04, d + 0.06, 0, H + 0.3, -d / 2, '#9b4a3a', { jitter: 0 });
  g.s.box(1.0, 0.9, 1.1, w / 2 - 0.65, H + 0.45, -d + 0.7, shade(o.facade, -0.06), { jitter: 0 });
  // a solar water heater on most roofs, else the old steel tank
  if (o.seed % 3) solarHeater(g.at(-w / 2 + 0.95, H + 0.12, -d / 2 - 0.1, Math.PI));
  else g.s.cyl(0.26, 0.5, -w / 2 + 0.5, H + 0.3, -d + 0.6, '#cfd3d6', { seg: 8, jitter: 0 });
  // ground floor: red iron double gate with couplets
  const DW = 0.95, DH = 1.05;
  g.s.box(DW, DH, 0.04, 0, DH / 2, 0.02, '#b2362b', { jitter: 0 });
  g.d.box(0.03, DH * 0.9, 0.01, 0, DH / 2, 0.045, '#e0b24a', { jitter: 0 });
  couplets(g, 0, 0.05, DW, DH, o.couplet);
  // the gate porch (门楼): a little roof of green glazed tiles on brackets, a red 福 diamond
  g.s.box(DW + 0.5, 0.05, 0.36, 0, DH + 0.22, 0.18, shade(o.facade, -0.1), { jitter: 0 });
  g.s.gable(DW + 0.6, 0.16, 0.42, 0, DH + 0.25, 0.18, '#3f8a66', { rot: [0, Math.PI / 2, 0], jitter: 0 });
  g.s.box(DW + 0.66, 0.035, 0.05, 0, DH + 0.42, 0.18, '#d8b04a', { jitter: 0 });
  g.d.box(0.17, 0.17, 0.01, 0, DH * 0.62, 0.05, '#d6382e', { rot: [0, 0, Math.PI / 4], jitter: 0 });
  // windows: blue glass in aluminium frames, one per side downstairs, a row upstairs
  const glass = '#5d86a6';
  for (const s of [-1, 1]) {
    if (w > 2.4) {
      g.d.box(0.5, 0.55, 0.02, s * (w / 2 - 0.5), 0.75, 0.01, glass, { glow: GLOW.windows, jitter: 0 });
      g.s.frame(0.56, 0.61, 0.03, 0.03, s * (w / 2 - 0.5), 0.75, 0.01, '#d6dadc');
      // stainless anti-theft bars (防盗网) standing proud of the window
      for (let i = 0; i < 4; i++) g.d.box(0.015, 0.6, 0.015, s * (w / 2 - 0.5) - 0.21 + i * 0.14, 0.75, 0.08, '#c9ced2', { jitter: 0 });
      g.d.box(0.58, 0.015, 0.1, s * (w / 2 - 0.5), 1.05, 0.05, '#c9ced2', { jitter: 0 });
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
  // aluminium sliding windows behind white security grilles in the side walls, one a floor
  for (const s of [-1, 1]) {
    const side = g.at(s * (w / 2 + 0.022), 0, -d / 2, s * Math.PI / 2);
    for (let f = 0; f < floors; f++) decal(side.s, 'alu-window', 0.48, 0.64, ((f + (s > 0 ? 1 : 0)) % 2 ? -1 : 1) * d * 0.18, f * FH + 0.66, 0);
  }
  // the plain concrete sides and back stain under the parapet
  weatherHouse(g, w, d, H, o.seed * 7 + 3, { skirt: 0.05 });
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
  tiledRoof(g, w, d, H, rise, 0, -d / 2, { mosaic: 0, ribStep: 0.24, overhang: 0.14 });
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
  // a sea-blue wooden shutter folded back beside the window
  g.s.box(0.18, 0.34, 0.025, w / 2 - 0.82, 1.0, 0.03, ['#4f7f9a', '#6a8f86', '#8a5a3a'][o.seed % 3], { jitter: 0 });
  // dressed granite blocks standing a hair proud of the front wall, courses staggered
  const courses = 4, bw = 0.42;
  for (let c = 0; c < courses; c++) {
    const y = (c + 0.5) * H / courses, off = c % 2 ? bw / 2 : 0;
    for (let x = -w / 2 + off + bw / 2; x < w / 2 - bw / 2; x += bw) {
      if (Math.abs(x + 0.3) < 0.45 && y < 1.3) continue;
      if (Math.abs(x - (w / 2 - 0.5)) < 0.3 && Math.abs(y - 1.0) < 0.3) continue;
      if (r() < 0.45) g.s.box(bw - 0.04, H / courses - 0.04, 0.02, x, y, 0.01, shade(stone, (r() - 0.5) * 0.12), { jitter: 0 });
    }
  }
  // salted fish hung on a bamboo pole under the eave, and glass floats in a net at the corner
  if (o.seed % 2 === 0) {
    g.s.rod(-w / 2 + 0.2, H - 0.12, 0.25, w / 2 - 0.2, H - 0.12, 0.25, 0.012, '#c9b06a', { seg: 3, jitter: 0 });
    for (let i = 0; i < 6; i++) {
      const fx = -w / 2 + 0.4 + i * (w - 0.8) / 5;
      g.s.rod(fx, H - 0.12, 0.25, fx, H - 0.2, 0.25, 0.004, '#8a7a5a', { seg: 3, jitter: 0 });
      g.s.ball(0.05, fx, H - 0.3, 0.25, i % 2 ? '#c9a46a' : '#b8925a', { detail: 0, scale: [0.45, 1.5, 0.18], jitter: 0 });
    }
  } else {
    for (let i = 0; i < 3; i++) g.s.ball(0.07, w / 2 - 0.15 - (i % 2) * 0.1, 0.35 + i * 0.12, 0.12, i === 1 ? '#6fa89a' : '#8fc1b0', { detail: 0, jitter: 0 });
    g.s.rod(w / 2 - 0.2, 0.25, 0.12, w / 2 - 0.2, 0.75, 0.12, 0.006, '#5a4a3a', { seg: 3, jitter: 0 });
  }
  for (const s of [-1, 1]) weather(g.at(s * (w / 2 + 0.01), 0, -d / 2, s * Math.PI / 2), d, H, o.seed + s, { streaks: false, patch: false, skirt: 0 });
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

/** A white duck sitting on the water. */
function duck(k: Kit): void {
  k.s.ball(0.09, 0, 0.05, 0, '#f2efe6', { detail: 0, scale: [0.8, 0.55, 1.2] });
  k.s.ball(0.05, 0, 0.13, 0.09, '#f2efe6', { detail: 0 });
  k.s.cone(0.025, 0.06, 0, 0.13, 0.15, '#e89a3a', { seg: 4, rot: [Math.PI / 2, 0, 0] });
}

/** Small things by a door: a water jar, a pot, a bicycle, a little door-god niche. */
function doorstep(k: Kit, w: number, r: () => number): void {
  const x = (r() > 0.5 ? 1 : -1) * (w / 2 - 0.45);
  const roll = r();
  if (roll < 0.16) waterJar(k.down(x, 0.45));
  else if (roll < 0.32) kumquatPot(k.down(x, 0.45), r, 0.8);
  else if (roll < 0.42) potPlant(k.down(x, 0.4), r() > 0.5 ? 'scallion' : 'pot');
  else if (roll < 0.5) bicycle(k.down(x, 0.55, Math.PI / 2 + (r() - 0.5) * 0.3), r() > 0.5 ? '#2f5d8a' : '#3a3a40', { collide: false });
  // the motorbike every household has, parked across the forecourt
  else if (roll < 0.64) motorbike(k.down(x, 0.6, Math.PI / 2 + (r() - 0.5) * 0.4), BIKES[Math.floor(r() * BIKES.length)]);
  else if (roll < 0.72) scooter(k.down(x, 0.55, Math.PI / 2 + (r() - 0.5) * 0.4), BIKES[Math.floor(r() * BIKES.length)]);
  else if (roll < 0.84) foamBoxes(k.down(x, 0.3), r, 2 + Math.floor(r() * 2));
  else if (roll < 0.92) plasticStools(k.down(x, 0.5), r);
  else firewoodBundle(k.down(x, 0.2), r);
  // bougainvillea at the other corner of about one door in four (its own random stream, so the
  // rest of the village keeps its layout)
  if (Math.floor(roll * 997) % 4 === 0) bougainvillea(k.down(-x, 0.12), mulberry32(Math.floor(roll * 1e6)), 0.9);
}
const BIKES: ColorLike[] = ['#b8322e', '#2f4f8a', '#1f1f24', '#8a2a4a', '#c9c3b6'];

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
  const floor = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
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
      floor.x0 = Math.min(floor.x0, x0); floor.x1 = Math.max(floor.x1, x1);
      floor.z0 = Math.min(floor.z0, z - depth); floor.z1 = Math.max(floor.z1, z + yard + laneW);
      // parade-day bunting (彩旗) strung along the lane between two bamboo poles
      if (x1 - x0 > 4 && r() < 0.75) {
        const lz = z + yard + laneW / 2;
        const ends = [x0 + 0.2, x1 - 0.2].map(x => {
          const pk = b.on(frame, x, lz + laneW / 2 + 0.05, 0, 0, spec.zone);
          pk.s.rod(0, 0, 0, 0, 2.3, 0, 0.025, VP.bambooDark, { seg: 4, jitter: 0 });
          return pk.p(0, 2.25, 0);
        });
        flagString(ctx, ends[0], ends[1], Math.floor((x1 - x0) / 0.4), { sag: 0.35, size: 0.09, flags: true, colors: BUNTING });
      }
      // the row's lane (granite slabs) and the brick forecourts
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
        case 'l':
          if (r() < 0.3) { brickStack(b.on(frame, cx + w / 2 + 0.35, z - 0.6, Math.PI / 2, 0, spec.zone), r); sandPile(b.on(frame, cx + w / 2 + 0.4, z - 1.7, r() * 6, 0, spec.zone), r); }
          louHouse(kit, { w, d, facade: TILE_FACADES[Math.floor(r() * TILE_FACADES.length)], floors: r() > 0.7 ? 3 : 2, couplet, seed: spec.seed + placed.length }); break;
        case 'g': {
          // a kitchen garden: ridged beds and a few banana plants
          ground.paved(frame, cx - w / 2, cx + w / 2, z - d, z, ['#7a5a3c', '#6d5035', '#5f8a3f', '#6a9a48'], { cell: 0.4, seed: spec.seed + placed.length, style: { rough: 0.4, halo: 0.2, mottle: 0.4 } });
          for (let i = 0; i < 3; i++) bananaPlant(b.kit(b.frameOn(frame, cx - w / 2 + 0.4 + i * 0.6, z - d + 0.4), spec.zone), r, 0.75 + r() * 0.2, r() > 0.6);
          if (r() < 0.6) chickenCoop(b.on(frame, cx + w / 2 - 0.45, z - 0.5, r() * 6, 0, spec.zone), r);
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
    // parade day: offering tables set out at the doors for the gods passing by
    else if (roll < 0.5 && p.w >= 2.1) offeringTable(b.on(frame, p.x + (p.w > 3 ? 0 : 0.2), p.z + 0.5, 0, 0, spec.zone), r);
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
  // the pond in front of the village (村前池塘): fengshui wants water before the houses, and
  // it is where the ducks are and the washing used to be done
  const gateZ = floor.z1;
  let pondX = 0, pondW = 0;
  if (placed.length && spec.pond !== false) {
    const pw = Math.min(6.5, Math.max(3, (floor.x1 - floor.x0) * 0.55)), pd = 1.9;
    const pz = floor.z1 + 0.5 + pd / 2 + 0.5, px = (r() - 0.5) * 2;
    const at = subDir(frame, px, pz);
    if (!blocked(px - pw / 2, px + pw / 2, pz - pd / 2, pz + pd / 2) && ground.pathDistance(at) > pd / 2 + 0.5 && ground.isClear(at, pd / 2)) {
      // the ellipse's x axis along the rows: yaw from east toward north
      const north = northAt(at), east = new Vector3().crossVectors(north, at).normalize();
      const yaw = Math.atan2(right.dot(north), right.dot(east));
      ground.disc(at, pw / 2 + 0.28, pd / 2 + 0.28, '#b9b3a6', { yaw, style: { rough: 0.15, halo: 0.2, mottle: 0.4, layer: -1 } });
      ground.disc(at, pw / 2, pd / 2, '#557463', { yaw, style: { rough: 0.1, halo: 0, mottle: 0.3 } });
      // the sky in the still middle of the water
      ground.disc(at, pw / 2 - 0.35, pd / 2 - 0.3, '#8fb0aa', { yaw, style: { rough: 0.3, halo: 0, mottle: 0.25, opacity: 0.7 } });
      for (let i = 0; i < 3 + Math.floor(r() * 3); i++) duck(b.on(frame, px + (r() - 0.5) * (pw - 1), pz + (r() - 0.5) * (pd - 0.7), r() * 6, -0.02, spec.zone));
      ground.clear(at, pw / 2);
      floor.z1 = pz + pd / 2 + 0.3;
      pondX = px; pondW = pw;
    }
  }
  // the village gate: a small granite archway carrying the village's name, beside the pond
  if (placed.length && spec.name) {
    const gz = gateZ + 0.35;
    for (const gx of [pondX + pondW / 2 + 1.4, pondX - pondW / 2 - 1.4, 0]) {
      const at = subDir(frame, gx, gz);
      if (blocked(gx - 1.3, gx + 1.3, gz - 0.5, gz + 0.5) || ground.pathDistance(at) < 0.6) continue;
      const gate = b.on(frame, gx, gz, 0, 0, spec.zone);
      paifang(gate, spec.name, { w: 2.1, h: 2.5, bays: 1 });
      // a pair of red lanterns under the beam, lit at night
      for (const s of [-1, 1]) glowLantern(gate, s * 0.55, 1.9, 0, 0.13, 0.12, GLOW.lamps, CS.lantern, 0);
      ground.clear(at, 1.3);
      break;
    }
  }
  // no lawn inside a village: one floor of old concrete and beaten earth under the whole block,
  // below the roads and every other paving
  if (placed.length) ground.paved(frame, floor.x0 - 0.7, floor.x1 + 0.7, floor.z0 - 0.6, floor.z1 + 0.5, spec.floor ?? PAVING.cement, { cell: 1.3, seed: spec.seed, style: { rough: 0.6, halo: 0.45, mottle: 0.7, layer: -1 } });
  // and no field patchwork showing between the houses around it
  if (placed.length) b.towns.push({ dir: subDir(frame, (floor.x0 + floor.x1) / 2, (floor.z0 + floor.z1) / 2), radius: Math.hypot(floor.x1 - floor.x0, floor.z1 - floor.z0) / 2 + 0.6 });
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
  combVillage(ctx, { zone: 'cun-w', name: '后埕村', lat: 27, lon: -32, facing: 180, seed: 42, rows: ['j x j', 'x l x'] });
  combVillage(ctx, { zone: 'cun-e', name: '东陇', lat: 17, lon: 30, facing: 180, seed: 41, rows: ['x j', 'j x l', 'x t x'] });
  // south of the main road: rows facing it, their backs to the fields and the river
  combVillage(ctx, { zone: 'cun-sw', name: '溪头乡', lat: -8, lon: -30, facing: 0, seed: 43, rows: ['x j x l', 'j x g x'] });
  combVillage(ctx, { zone: 'cun-se', name: '前溪', lat: -8, lon: 32, facing: 0, seed: 44, rows: ['l x j x', 'x t x j'] });
  // more hamlets in the wide country between the places
  combVillage(ctx, { zone: 'cun-n', name: '凤岭', lat: 56, lon: 52, facing: 180, seed: 45, rows: ['x j x', 'j t j'] });
  combVillage(ctx, { zone: 'cun-nw', name: '林厝寨', lat: 30, lon: -82, facing: 160, seed: 46, rows: ['j x l', 'x j x', 'g x'] });
  combVillage(ctx, { zone: 'cun-far', name: '仙门乡', lat: 22, lon: -160, facing: 180, seed: 47, rows: ['x j x', 'l x j', 'x g'] });
  combVillage(ctx, { zone: 'cun-q', name: '下洋', lat: -10, lon: 92, facing: 0, seed: 48, rows: ['x j l x', 't x j'] });
  // filling the open ground between the hall, the arcade street, the archways and the pagoda
  combVillage(ctx, { zone: 'cun-m', name: '新厝埕', lat: 24, lon: 42, facing: 180, seed: 51, rows: ['x j l x', 'j x x j', 'l j x'] });
  combVillage(ctx, { zone: 'cun-p', name: '塔脚', lat: 40, lon: 98, facing: 200, seed: 52, rows: ['j x j', 'x l x'] });
  combVillage(ctx, { zone: 'cun-t', name: '宫前', lat: 20, lon: -84, facing: 160, seed: 53, rows: ['x j x', 'j l j'] });
  combVillage(ctx, { zone: 'cun-ne', name: '龙池', lat: 22, lon: 122, facing: 200, seed: 49, rows: ['j x j', 'x l x'] });
  // the fishermen's hamlet above the harbor bay: granite houses, nets and drying fish
  combVillage(ctx, { zone: 'yucun', name: '海角村', lat: -27, lon: 183, facing: 185, seed: 50, rows: ['k n k k', 'k k n k', 'n k k'], yard: 0.7, lane: 0.8, gap: 0.5, floor: PAVING.earth, pond: false });

  // the roads between the places grow into village streets, so the town reads as one
  streetFrontage(ctx, 'laocuo-qilou', 601);
  streetFrontage(ctx, 'laocuo-temple', 602);
  streetFrontage(ctx, 'laocuo-citang', 603);
  streetFrontage(ctx, 'qilou-paifang', 604);
  streetFrontage(ctx, 'temple-fanke', 605, { to: 0.6 });
  streetFrontage(ctx, 'pagoda-harbor', 606, { from: 0.3, to: 0.7 });
  // 田洋 itself is painted by the terrain shader on the latitude/longitude grid (art/toon.ts farmland())
}

const SHOP_SIGNS = ['小卖部', '理发', '五金', '粿条', '修车', '茶米', '杂咸', '鱼丸', '药材', '照相', '裁缝', '粮油'];

/** 街村: a village street — houses and little shops lined up along both sides of a road,
 * facing it across a strip of concrete and red brick, the way Chaoshan villages grow along
 * the roads between them. Plots that would hit a building, a story spot, another road or a
 * village block are skipped. */
export function streetFrontage(ctx: Ctx, roadName: string, seed: number, o: { from?: number; to?: number } = {}): void {
  const { b, ground } = ctx;
  const road = ROADS.find(r => r.name === roadName);
  if (!road) return;
  const r = mulberry32(seed);
  const line = sampleLine(smoothLine(road.points.map(([a, lo]) => dir(a, lo)), 8), 0.32);
  // existing buildings (collider centroids) as directions
  const P = b.structures.positions;
  const others: Vector3[] = [];
  for (let i = 0; i < P.length; i += 9) others.push(new Vector3(P[i] + P[i + 3] + P[i + 6], P[i + 1] + P[i + 4] + P[i + 7], P[i + 2] + P[i + 5] + P[i + 8]).normalize());
  const anchors = [...Object.values(b.spots), ...Object.values(b.npcs), ...(b.spawn ? [b.spawn] : [])].map(a => a!.normal);
  const R = PLANET_RADIUS;
  const lengths = [0];
  for (let i = 1; i < line.length; i++) lengths.push(lengths[i - 1] + line[i - 1].angleTo(line[i]) * R);
  const total = lengths[lengths.length - 1];
  const at = (s: number): number => { let i = 0; while (i < lengths.length - 2 && lengths[i + 1] < s) i++; return i; };
  for (const side of [-1, 1]) {
    let s = (o.from ?? 0.08) * total + r() * 0.6;
    const end = (o.to ?? 0.92) * total;
    while (s < end) {
      const roll = r();
      const kind = roll < 0.4 ? 'l' : roll < 0.75 ? 'j' : 'shop';
      const w = kind === 'l' ? 2.5 : kind === 'j' ? 2.1 : 1.8, d = kind === 'l' ? 2.7 : kind === 'j' ? 3.0 : 1.8;
      const i = at(s + w / 2);
      const n = line[i], along = line[Math.min(line.length - 1, i + 1)].clone().sub(line[Math.max(0, i - 1)]).normalize();
      const frame = makeFrame(n.clone().multiplyScalar(R), along);
      const off = road.width / 2 + 0.75;
      const centre = subDir(frame, side * (off + d / 2), 0);
      const radius = Math.max(w, d) / 2;
      const hits = others.some(q => q.angleTo(centre) * R < radius + 0.25);
      const nearAnchor = anchors.some(a => a.angleTo(centre) * R < radius + 1.2);
      if (hits || nearAnchor || terrainHeight(centre) < SEA_RADIUS + 0.35 || ground.pathDistance(subDir(frame, side * (off + d), 0)) < 0.3) { s += 1.0; continue; }
      const k = b.on(frame, side * off, 0, side > 0 ? -Math.PI / 2 : Math.PI / 2);
      const wall = WALLS[Math.floor(r() * WALLS.length)];
      if (kind === 'l') louHouse(k, { w, d, facade: TILE_FACADES[Math.floor(r() * TILE_FACADES.length)], floors: r() > 0.6 ? 3 : 2, couplet: Math.floor(r() * 4), seed: seed + Math.round(s * 10) });
      else if (kind === 'j') jianHouse(k, { w, d, wall, gable: ELEMENTS[Math.floor(r() * ELEMENTS.length)], couplet: Math.floor(r() * 4), door: r() > 0.5 ? CS.doorRed : CS.door });
      else lowShop(k, { w, d, h: 1.6, wall, sign: SHOP_SIGNS[Math.floor(r() * SHOP_SIGNS.length)], wares: 'none' });
      // the strip in front: old concrete to the road, a brick forecourt by the door
      ground.paved(frame, side > 0 ? road.width / 2 : -(off + d + 0.3), side > 0 ? off + d + 0.3 : -road.width / 2, -w / 2 - 0.3, w / 2 + 0.3, PAVING.cement, { cell: 1.3, seed: seed + i, style: { rough: 0.5, halo: 0.35, mottle: 0.6, layer: -1 } });
      if (kind !== 'shop') ground.paved(frame, side > 0 ? road.width / 2 + 0.15 : -off, side > 0 ? off : -road.width / 2 - 0.15, -w / 2 + 0.05, w / 2 - 0.05, PAVING.brick, { cell: 0.26, seed: seed + i * 3, style: { rough: 0.08, halo: 0.04, mottle: 0.25 } });
      if (kind !== 'shop' && r() < 0.7) doorstep(k, w, r);
      else if (r() < 0.3) offeringTable(b.on(frame, side * (off - 0.35), 0, side > 0 ? -Math.PI / 2 : Math.PI / 2), r);
      ground.clear(centre, radius);
      others.push(centre);
      s += w + 0.35 + (r() < 0.2 ? 1.2 : 0);
    }
  }
}
