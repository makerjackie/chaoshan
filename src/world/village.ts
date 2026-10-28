import type { Ctx, Kit } from './context';
import { CS, couplets, doorLeaves, gableEnd, lantern, tiledRoof, xiashanhu, type Element } from './cskit';
import { shade, mix, type ColorLike } from './kit';

import { GLOW } from './materials';
import { addHalo } from './halos';
import { placeModel } from './models';
import { sign } from './signs';
import { grassTuft } from './foliage';
import { subDir, groundAt } from './layout';
import { C } from './palette';
import {
  bambooLaundry, censerFallback, kuehTable, poleBuckets, radishTrays, shrine, steamerStack, VP, waterJar,
} from './village-props';

/** The village lanes (村巷) on the far side of the planet: two rows of 下山虎 houses with
 * different five-element gables facing each other across a narrow granite-slab lane, the
 * kueh shop where an auntie presses red peach kueh in wooden moulds, the tofu-pudding
 * seller resting his shoulder pole, a tiny earth-god shrine, and a threshing floor with
 * rice, radish trays and laundry. The lane runs east–west along lat −1 from lon −158 to
 * lon 168 (−192). */

const LANE_LAT = -1;

interface HouseAt { lon: number; north: boolean; w: number; d: number; gable: Element; wall?: ColorLike; couplet: number }

const HOUSES: HouseAt[] = [
  { lon: -164.5, north: true, w: 3.2, d: 2.6, gable: 'wood', couplet: 1 },
  { lon: -185.5, north: true, w: 3.2, d: 2.6, gable: 'fire', wall: '#e6dcc6', couplet: 2 },
];

/** Front-face latitude of each row (the lane is about 1.4 units wide between them). */
const FRONT = { north: 1.9, south: -3.9 };

export function buildVillage(ctx: Ctx): void {
  const { b, ground } = ctx;
  const r = b.random;
  const kitAt = (lat: number, lon: number, bearing: number) => b.kit(b.place(lat, lon, bearing), 'village');

  // ---- the lane: granite slabs, a gutter of dark stones along each side
  const lane = b.place(LANE_LAT, -175, 90);
  ground.paved(lane, -0.7, 0.7, -4.4, 4.4, [CS.granite, '#c4bfb1', '#aea99b', '#bdb7a8'], { cell: 0.46, stagger: true, seed: 17 });
  ground.ribbon([subDir(lane, 0.74, -4.4), subDir(lane, 0.74, 4.4)], 0.08, '#8f8a7e', { register: false });
  ground.ribbon([subDir(lane, -0.74, -4.4), subDir(lane, -0.74, 4.4)], 0.08, '#8f8a7e', { register: false });
  for (let i = -4; i <= 4; i++) ground.clear(subDir(lane, 0, i), 1.1);

  // ---- houses
  for (const h of HOUSES) {
    const k = kitAt(h.north ? FRONT.north : FRONT.south, h.lon, h.north ? 180 : 0);
    xiashanhu(k, { w: h.w, d: h.d, gable: h.gable, wall: h.wall, couplet: h.couplet });
    // a water jar against the wing's side wall, a kumquat pot tucked into the door recess
    waterJar(k.down(h.w / 2 + 0.3, -0.5));
    ground.clear(subDir(k.frame, 0, -h.d / 2), Math.max(h.w, h.d) * 0.6);
  }
  // Arui lives in the first north-row house: a lantern by her door lights when she gets home
  const arui = kitAt(FRONT.north, -164.5, 180);
  arui.d.ball(0.11, 0.55, 1.9, -0.2, CS.lantern, { glow: GLOW.homeArui, detail: 1, jitter: 0 });
  addHalo(arui.p(0.55, 1.9, -0.15), 0.6, GLOW.homeArui);
  b.paths.home_arui = [groundAt(subDir(arui.frame, 0, 0.35), 0)];

  // ---- across the lane: a courtyard wall with its own little gate house, banana leaves over it
  const wall = kitAt(FRONT.south, -165.5, 0);
  gateWall(wall, 3.4, 2);
  for (const x of [-1.1, 1.0]) bananaTop(wall.down(x, -0.7), r);
  ground.clear(subDir(wall.frame, 0, -0.6), 2.0);

  // ---- the kueh shop (粿店) in the north row
  const shop = kitAt(FRONT.north, -175, 180);
  kuehShop(shop, r);
  b.npcs.guoaunt = shop.anchor(0.1, 0.12, -0.66, 0, 1);

  // ---- the earth-god shrine in the south row, a censer before it
  const altar = kitAt(FRONT.south - 0.05, -175.5, 0);
  // its censer stands just in front, at the lane's edge
  shrine(altar);
  placeModel(ctx, 'censer', altar.down(0, 0.35), { height: 0.7, collider: [0.4, 0.6, 0.4], fallback: k => censerFallback(k) });
  for (const s of [-1, 1]) lantern(altar, s * 0.62, 1.35, 0.05, 0.09, 0.08);
  ground.clear(subDir(altar.frame, 0, -0.4), 1.0);

  // ---- the tofu-pudding seller resting on the lane with his buckets
  const tofu = kitAt(LANE_LAT - 0.62, -180.0, 90);
  poleBuckets(tofu.down(0, 0, Math.PI / 2), '#a0703f');
  b.npcs.douhua = kitAt(LANE_LAT - 0.35, -178.2, 90).anchor(0, 0, 0, 0.5, 0.8);

  // ---- the threshing floor past the west end of the lane: rice spread to dry, radish, laundry
  const floor = b.place(-2, -197.5, 90);
  ground.disc(subDir(floor, 0, 0), 1.3, 1.5, '#cfc8b8', { frame: floor, lift: 0.012, segments: 24 });
  ground.disc(subDir(floor, 0.2, 0.3), 0.7, 0.8, '#e2c46a', { frame: floor, lift: 0.02, segments: 18 });
  ground.clear(subDir(floor, 0, 0), 1.9);
  const fk = (x: number, z: number, yaw = 0) => b.on(floor, x, z, yaw, 0, 'village');
  radishTrays(fk(-0.1, 0.95, 0.1), r, 2);
  bambooLaundry(fk(-0.9, -0.8, Math.PI / 2 + 0.1), 1.9, ['#3c6fb4', '#f2efe6', '#c94f5a', '#e0a62e', '#6f9a5a']);
  // a wooden rake leaning on rice sacks
  const sacks = fk(0.9, -0.7);
  for (let i = 0; i < 3; i++) sacks.s.ball(0.22, (i - 1) * 0.36, 0.2, (i % 2) * 0.1, '#d8c79a', { detail: 1, scale: [1, 0.9, 0.8] });
  sacks.s.rod(0.5, 0, 0.3, 0.2, 1.05, 0.0, 0.018, VP.wood, { seg: 4 });
  sacks.s.box(0.36, 0.06, 0.05, 0.52, 0.04, 0.32, VP.wood, { jitter: 0 });
  sacks.c.box(1.1, 0.45, 0.5, 0, 0.22, 0.05);

  // ---- grass in the corners, banana clumps behind the houses
  for (let i = 0; i < 18; i++) {
    const n = subDir(lane, (r() - 0.5) * 7, (r() - 0.5) * 9);
    if (!ground.isClear(n, 0.15)) continue;
    grassTuft(b.kit(b.placeAt(n, r() * 6)), r, r() > 0.5 ? C.leafLight : C.leafMid);
  }
  b.emitter('kitchen', kitAt(FRONT.north, -185.5, 180).p(0, 1.3, -1.4), { reach: 8, from: 0.62 });
}

/** The kueh shop: a one-room shopfront with its folding boards opened, a counter of moulds
 * and trays under the eave, steamers going at the back, a black-and-gold name board. */
function kuehShop(k: Kit, r: () => number): void {
  const w = 2.0, d = 1.7, H = 1.95, P = 0.12;
  k.s.block(-w / 2 - 0.05, -0.5, -d - 0.05, w / 2 + 0.05, P, 0.05, CS.granite, { jitter: 0.01 });
  const g = k.at(0, P, 0);
  // back and side walls; the front is open between two timber posts
  g.s.box(w, H, 0.12, 0, H / 2, -d + 0.06, CS.plaster, { jitter: 0.01 });
  for (const s of [-1, 1]) {
    g.s.box(0.12, H, d, s * (w / 2 - 0.06), H / 2, -d / 2, CS.plaster, { jitter: 0.01 });
    g.s.box(0.13, 0.5, d + 0.01, s * (w / 2 - 0.06), 0.25, -d / 2, CS.granite, { jitter: 0 });
    g.s.box(0.1, H, 0.1, s * (w / 2 - 0.08), H / 2, -0.02, CS.timber, { jitter: 0 });
    // folded shutter boards stacked against the posts
    for (let i = 0; i < 3; i++) g.s.box(0.04, H - 0.3, 0.3, s * (w / 2 - 0.2 - i * 0.05), (H - 0.3) / 2, -0.3, shade(CS.timber, 0.1 - i * 0.05), { jitter: 0 });
  }
  g.d.box(w - 0.3, H - 0.2, 0.02, 0, (H - 0.2) / 2, -d + 0.13, '#5a4434', { glow: GLOW.shopLights, jitter: 0 });
  g.s.box(w, 0.06, d, 0, H, -d / 2, '#6a5444', { jitter: 0 });
  tiledRoof(g, w, d, H, 0.62, 0, -d / 2, { mosaic: 1, overhang: 0.3 });
  for (const s of [-1, 1]) gableEnd(g.at(s * (w / 2 + 0.02), 0, -d / 2, s * Math.PI / 2), 'earth', d + 0.3, H, 0.62, 0.1, 0, 0);
  // name board under the eave
  g.s.box(1.2, 0.3, 0.05, 0, H - 0.2, 0.06, CS.lacquer, { jitter: 0 });
  sign(g, '阿珍粿店', 1.08, 0.24, 0, H - 0.2, 0.09, { bg: CS.lacquer, fg: CS.goldBright, font: 'kai', weight: 900 });
  lantern(g, -0.75, H - 0.05, 0.25, 0.1, 0.08);
  lantern(g, 0.75, H - 0.05, 0.25, 0.1, 0.08);
  // inside: steamers at the back, a counter under the eave, a bucket of rice dough
  steamerStack(g.at(-0.5, 0, -1.1), 4);
  steamerStack(g.at(0.25, 0, -1.15), 3);
  kuehTable(g.at(0.1, 0, -0.16), r);
  g.s.cyl(0.16, 0.26, 0.75, 0, -0.75, '#a0703f', { seg: 8 });
  g.s.cyl(0.14, 0.02, 0.75, 0.26, -0.75, mix('#f4efe2', VP.peach, 0.3), { seg: 8, noFooting: true });
  k.c.block(-w / 2 - 0.05, -0.5, -d - 0.05, w / 2 + 0.05, P + H + 0.8, -d + 0.12);
  for (const s of [-1, 1]) k.c.block(s > 0 ? w / 2 - 0.15 : -w / 2 - 0.05, -0.5, -d, s > 0 ? w / 2 + 0.05 : -w / 2 + 0.15, P + H, 0.05);
  k.c.box(1.1, 0.85, 0.55, 0.1, 0.42, -0.16);
}

/** A courtyard wall (围墙) along the lane with a small gate house: granite footing, plaster,
 * a tiled coping; the gate has its own little roof, door leaves, couplets and lanterns. */
function gateWall(k: Kit, len: number, couplet: number): void {
  const h = 1.75;
  for (const s of [-1, 1]) {
    const cx = s * (len / 4 + 0.35), l = len / 2 - 0.7;
    k.s.box(l, h, 0.22, cx, h / 2, -0.11, CS.plaster, { jitter: 0.01 });
    k.s.box(l + 0.01, 0.45, 0.23, cx, 0.225, -0.11, CS.granite, { jitter: 0 });
    k.s.box(l + 0.08, 0.1, 0.36, cx, h + 0.05, -0.11, CS.tileDark, { jitter: 0 });
    k.s.box(l + 0.04, 0.06, 0.2, cx, h + 0.13, -0.11, CS.white, { jitter: 0 });
    k.c.box(l, h + 0.2, 0.22, cx, (h + 0.2) / 2, -0.11);
  }
  // the gate house: two short piers, a lintel panel, a little roof
  const gh = 2.15, gw = 1.4;
  for (const s of [-1, 1]) {
    k.s.box(0.22, gh, 0.42, s * (gw / 2 - 0.11), gh / 2, -0.15, CS.plaster, { jitter: 0 });
    k.s.box(0.23, 0.5, 0.43, s * (gw / 2 - 0.11), 0.25, -0.15, CS.granite, { jitter: 0 });
    k.c.box(0.22, gh, 0.42, s * (gw / 2 - 0.11), gh / 2, -0.15);
  }
  k.s.frame(0.98, 1.6, 0.08, 0.1, 0, 0.8, -0.1, CS.granite);
  doorLeaves(k, 0, -0.2, 0.78, 1.5, CS.doorRed, false);
  k.s.box(gw - 0.1, 0.36, 0.06, 0, 1.82, -0.08, CS.lacquer, { jitter: 0 });
  for (let i = 0; i < 4; i++) k.d.ball(0.05, -0.42 + i * 0.28, 1.82, -0.04, i % 2 ? CS.gold : CS.goldBright, { detail: 0, scale: [1.3, 0.8, 0.4], jitter: 0 });
  tiledRoof(k, gw + 0.2, 0.6, gh, 0.42, 0, -0.15, { mosaic: 1, overhang: 0.18 });
  couplets(k, 0, -0.04, 0.98, 1.5, couplet);
  for (const s of [-1, 1]) lantern(k, s * 0.5, gh - 0.05, 0.12, 0.09, 0.06);
  k.c.box(0.9, 1.6, 0.2, 0, 0.8, -0.2);
}

/** Banana leaves showing over a wall: a stem and a few big ragged leaves. */
function bananaTop(k: Kit, r: () => number): void {
  const h = 1.9 + r() * 0.4;
  k.s.taper(0, 0, 0, 0.05, h, 0, 0.08, 0.06, '#7a9a5a', { seg: 6 });
  for (let j = 0; j < 5; j++) {
    const la = j / 5 * Math.PI * 2 + r();
    k.f.box(0.85, 0.02, 0.26, Math.cos(la) * 0.42, h + 0.08 - (j % 2) * 0.14, Math.sin(la) * 0.42, j % 2 ? VP.leaf : VP.leafLight,
      { rot: [0, -la, -0.4], sway: 0.6, swayHeight: h + 0.4, jitter: 0.04 });
  }
}
