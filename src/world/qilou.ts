import { Vector3 } from 'three';
import type { Ctx, Kit } from './context';
import { frameRoot, Part } from './context';
import { shade, type ColorLike } from './kit';
import { GLOW } from './materials';
import { addHalo } from './halos';
import { CS, lantern, qilouBay, type BayOptions } from './cskit';
import { placeModel } from './models';
import { sign } from './signs';
import { groundAt, subDir } from './layout';
import { bollard, glowLantern, lanternString, seam, teapot } from './town-kit';
import type { Frame } from './frame';

/** 骑楼街, the arcade street (like Shantou's old Xiao Gongyuan quarter): two facing rows
 * of three-storey arcade houses along lat 4, a domed corner building closing the east
 * end. Under the arcades: the beef-ball shop where Ayan pounds beef, the kway-teow shop
 * with Ahao's window upstairs, the braised-goose shop, the old remittance-letter office
 * and a sugar-onion pancake stall at the corner building.
 * Street frame: origin at lat 4, lon 56, +Z east along the street, +X north. */

const BAY_W = 1.9;
/** Street half width between the two column lines. */
const HALF = 1.3;
const BAYS = [-2.85, -0.95, 0.95, 2.85];
const H1 = 1.9, HN = 1.45;

interface BayPlan extends BayOptions { z: number }

const NORTH: BayPlan[] = [
  { z: -2.85, color: CS.qilouGrey, crest: 'step', shop: '茶行', shopColor: CS.lacquer, shutters: CS.shutterBlue, floors: 2 },
  { z: -0.95, color: CS.qilouCream, crest: 'arch', shop: '粿条', shopColor: '#7a2a20', shutters: CS.shutterGreen },
  { z: 0.95, color: CS.qilouBlue, crest: 'scroll', shop: '布行', shopColor: CS.lacquer, shutters: CS.shutterGreen, trim: '#f2ece0' },
  { z: 2.85, color: CS.qilouPink, crest: 'arch', shop: '卤鹅', shopColor: '#7a2a20', shutters: CS.shutterBlue },
];
const SOUTH: BayPlan[] = [
  { z: -2.85, color: CS.qilouGreen, crest: 'arch', shop: '凉茶', shopColor: '#2e5a46', shutters: CS.shutterBlue },
  { z: -0.95, color: CS.qilouPink, crest: 'step', shop: '杂货', shopColor: CS.lacquer, shutters: CS.shutterGreen, floors: 2 },
  { z: 0.95, color: CS.qilouCream, crest: 'scroll', shop: '牛肉丸', shopColor: '#7a2a20', shutters: CS.shutterGreen },
  { z: 2.85, color: CS.qilouGrey, crest: 'flat', shop: '侨批局', shopColor: CS.lacquer, shutters: CS.shutterBlue, trim: '#efe6d2' },
];

/** Kit for a bay: north row faces south (-X), south row faces north (+X). */
function bayKit(ctx: Ctx, frame: Frame, north: boolean, z: number): Kit {
  return ctx.b.on(frame, north ? HALF : -HALF, z, north ? -Math.PI / 2 : Math.PI / 2, 0, 'qilou');
}

function row(ctx: Ctx, frame: Frame, north: boolean, plans: BayPlan[]): Kit[] {
  const kits = plans.map(plan => {
    const k = bayKit(ctx, frame, north, plan.z);
    qilouBay(k, { ...plan, w: BAY_W, depth: 1.2, floors: plan.floors ?? 3, glow: GLOW.windows });
    backAndRoof(k, plan.floors ?? 3, plan.color!, plan.z * 7 + (north ? 1 : 2));
    return k;
  });
  // close the V-gaps between neighbours (each bay stands on its own tangent plane)
  for (let i = 0; i + 1 < plans.length; i++) {
    const zMid = (plans[i].z + plans[i + 1].z) / 2;
    const k = bayKit(ctx, frame, north, zMid);
    const top = H1 + (Math.min(plans[i].floors ?? 3, plans[i + 1].floors ?? 3) - 1) * HN;
    const a = plans[i].color!, c = plans[i + 1].color!;
    seam(k, BAY_W, H1, top + 0.4, -4.02, 0.0, shade(a, -0.02));
    seam(k, BAY_W, top + 0.4, top + 0.68, -0.3, 0.0, shade(a, -0.02));
    seam(k, BAY_W, 0.6, H1, -4.02, -1.32, shade(c, -0.08));
    seam(k, BAY_W, 0.0, H1, -0.26, 0.0, a);
  }
  return kits;
}

/** The back of a bay (facing away from the street): small windows with grilles, a back
 * door, and roof clutter: water tanks, laundry, potted plants, a stair hut. */
function backAndRoof(k: Kit, floors: number, color: ColorLike, seed: number): void {
  const back = -4.02, top = H1 + (floors - 1) * HN;
  const r = (n: number) => Math.abs(Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453) % 1;
  // the back wall stands on lower ground (the planet curves away from the street): door on the real ground
  const g = k.groundY(0, back);
  const bk = k.at(0, g, back, Math.PI);
  bk.d.box(0.42, 0.9, 0.02, 0.35, 0.55, 0.01, '#4a3a30', { glow: GLOW.windows, jitter: 0 });
  bk.s.frame(0.52, 0.98, 0.04, 0.05, 0.35, 0.55, 0.0, shade(color, -0.12));
  bk.s.box(0.6, 0.08, 0.3, 0.35, 0.04, 0.14, CS.granite, { jitter: 0 });
  for (let f = 0; f < floors; f++) {
    const y = (f === 0 ? 1.2 : H1 + (f - 1) * HN + 0.75) - g;
    for (const x of f === 0 ? [-0.45] : [-0.45, 0.45]) {
      bk.d.box(0.36, 0.46, 0.02, x, y, 0.01, '#33404a', { glow: GLOW.windows, jitter: 0 });
      bk.s.frame(0.44, 0.54, 0.04, 0.04, x, y, 0.0, CS.white);
      for (let i = 0; i < 3; i++) bk.s.box(0.02, 0.46, 0.02, x - 0.12 + i * 0.12, y, 0.03, '#5d6170', { jitter: 0 });
      if (f > 0 && r(f * 3 + x) > 0.55) bk.s.box(0.3, 0.2, 0.18, x, y - 0.4, 0.1, '#e8e6e0', { jitter: 0 });
    }
  }
  const roof = k.at(0, top + 0.4, -2.4);
  if (r(1) > 0.4) {
    roof.s.cyl(0.24, 0.42, -0.4, 0, 0.2, r(2) > 0.5 ? '#4f7f9a' : '#d9d2c2', { seg: 10, noFooting: true });
    roof.s.cyl(0.25, 0.04, -0.4, 0.42, 0.2, '#5d6170', { seg: 10, noFooting: true });
  }
  if (r(3) > 0.45) {
    for (const x of [-0.7, 0.7]) roof.s.rod(x, 0, -0.6, x, 0.8, -0.6, 0.015, '#5d6170', { seg: 3, jitter: 0, noFooting: true });
    roof.s.rod(-0.7, 0.78, -0.6, 0.7, 0.78, -0.6, 0.008, '#3a3a44', { seg: 3, jitter: 0, noFooting: true });
    const cloth = ['#c94b45', '#2f6f9e', '#f1ead8', '#e0a62e'];
    for (let i = 0; i < 4; i++) roof.f.box(0.22, 0.32, 0.012, -0.45 + i * 0.3, 0.6, -0.6, cloth[(i + seed) % 4], { sway: 0.5, swayHeight: 0.3, jitter: 0 });
  }
  if (r(4) > 0.5) roof.s.box(0.7, 0.6, 0.7, 0.4, 0.3, 0.6, shade(color, -0.06), { jitter: 0 });
  for (let i = 0; i < 3; i++) if (r(5 + i) > 0.5) {
    roof.s.cyl(0.08, 0.12, -0.6 + i * 0.25, 0, 1.3, '#a9553f', { seg: 6, noFooting: true });
    roof.f.ball(0.11, -0.6 + i * 0.25, 0.2, 1.3, i % 2 ? '#4f7a45' : '#5f8f4f', { detail: 0, sway: 0.3, swayHeight: 0.4 });
  }
}

/** A strip of hanging red/yellow signboards down an arcade column. */
function columnSign(k: Kit, text: string, x: number, color: ColorLike = CS.red): void {
  k.s.box(0.2, 0.82, 0.03, x, 1.2, 0.03, color, { jitter: 0 });
  sign(k, text, 0.17, 0.76, x, 1.2, 0.05, { bg: color as string, fg: CS.coupletInk, font: 'kai', vertical: true, weight: 800 });
}

/** The braised-goose rack fallback: three lacquer-brown geese hanging from hooks on a bar. */
function gooseRack(k: Kit): void {
  k.s.box(0.9, 0.04, 0.04, 0, 0.98, 0, CS.timber, { jitter: 0 });
  for (const x of [-0.3, 0, 0.3]) {
    k.s.rod(x, 0.98, 0, x, 0.88, 0, 0.008, '#8a8f99', { seg: 3, jitter: 0, noFooting: true });
    k.s.ball(0.11, x, 0.68, 0, '#6b3a1e', { detail: 1, scale: [0.8, 1.35, 0.7], jitter: 0 });
    k.s.rod(x, 0.84, 0, x, 0.94, 0.02, 0.025, '#5a2f17', { seg: 4, jitter: 0, noFooting: true });
    k.s.ball(0.05, x, 0.9, 0.04, '#3a2416', { detail: 0, jitter: 0 });
  }
}

function beefShop(ctx: Ctx, k: Kit): void {
  // chopping block on the walkway, the steaming pot, trays of beef balls, a menu board
  const z = -1.0;
  k.s.cyl(0.24, 0.55, 0.1, 0, z, '#a87a52', { seg: 10 });
  k.s.cyl(0.25, 0.04, 0.1, 0.55, z, '#c79a6a', { seg: 10, noFooting: true });
  k.s.ball(0.12, 0.1, 0.62, z, '#9c4a3e', { detail: 1, scale: [1.3, 0.4, 1], jitter: 0 });
  // the two square iron bars resting on the block (Ayan picks them up)
  for (const s of [-1, 1]) k.s.box(0.04, 0.04, 0.42, 0.1 + s * 0.09, 0.6, z, '#5d6170', { rot: [0, s * 0.3, 0], jitter: 0 });
  k.c.box(0.42, 0.6, 0.42, 0.1, 0.3, z);
  // stove with a big aluminium pot, steam puffs
  const stove = k.at(-0.68, 0, -1.1);
  stove.s.box(0.42, 0.55, 0.42, 0, 0.275, 0, '#4a4a52', { jitter: 0 });
  stove.d.box(0.16, 0.08, 0.02, 0, 0.18, 0.212, '#ff8a3a', { glow: GLOW.stove, jitter: 0 });
  stove.s.cyl(0.2, 0.26, 0, 0.55, 0, '#c9ccd2', { seg: 10, noFooting: true });
  stove.s.cyl(0.21, 0.03, 0, 0.81, 0, '#dfe1e5', { seg: 10, noFooting: true });
  k.c.box(0.36, 0.9, 0.36, -0.68, 0.45, -1.1);
  // trays of beef balls on a low table
  const table = k.at(0.6, 0, -1.08);
  table.s.box(0.5, 0.05, 0.36, 0, 0.62, 0, CS.timber, { jitter: 0 });
  for (const x of [-0.2, 0.2]) for (const zz of [-0.14, 0.14]) table.s.box(0.04, 0.62, 0.04, x, 0.31, zz, CS.timber, { jitter: 0 });
  for (const zz of [-0.08, 0.09]) {
    table.s.box(0.42, 0.03, 0.15, 0, 0.66, zz, '#d8dce2', { jitter: 0 });
    for (let i = 0; i < 6; i++) table.s.ball(0.03, -0.16 + i * 0.065, 0.69, zz + (i % 2 ? 0.03 : -0.03), '#8a6a58', { detail: 0, jitter: 0 });
  }
  k.c.box(0.5, 0.7, 0.3, 0.6, 0.35, -1.08);
  // a menu board hung from the walkway ceiling
  k.s.box(0.7, 0.36, 0.03, 0.25, 1.55, -0.6, '#f3e9d2', { jitter: 0 });
  sign(k, '牛肉丸 牛筋丸', 0.66, 0.16, 0.25, 1.62, -0.58, { bg: '#f3e9d2', fg: '#7a2a20', font: 'kai', weight: 800 });
  sign(k, '手打 每日现捶', 0.6, 0.12, 0.25, 1.46, -0.58, { bg: '#f3e9d2', fg: '#3a3a44', font: 'hei', weight: 600 });
  for (const x of [0, 0.5]) k.s.rod(x, 1.73, -0.6, x, 1.9, -0.6, 0.006, CS.lacquer, { seg: 3, jitter: 0, noFooting: true });
  columnSign(k, '潮汕牛肉丸', BAY_W / 2 - 0.12, '#7a2a20');
  // stools on the walkway for customers
  for (const x of [0.62]) {
    const st = k.at(x, 0, -0.62);
    st.s.cyl(0.11, 0.04, 0, 0.32, 0, CS.red, { seg: 8, noFooting: true });
    for (let i = 0; i < 3; i++) st.s.rod(Math.cos(i * 2.1) * 0.08, 0, Math.sin(i * 2.1) * 0.08, Math.cos(i * 2.1) * 0.05, 0.32, Math.sin(i * 2.1) * 0.05, 0.012, '#c94b45', { seg: 3, jitter: 0 });
  }
}

function noodleShop(k: Kit): void {
  // a noodle cart with a big broth pot, bowls stacked, a basket of fresh kway teow sheets
  const cart = k.at(0.3, 0, -1.1);
  cart.s.box(0.75, 0.7, 0.4, 0, 0.35, 0, '#d9cbb0', { jitter: 0 });
  cart.s.box(0.8, 0.04, 0.45, 0, 0.72, 0, '#b8b0a0', { jitter: 0 });
  cart.s.box(0.75, 0.25, 0.02, 0, 0.45, 0.205, CS.red, { jitter: 0 });
  sign(cart, '粿条汤', 0.5, 0.18, 0, 0.45, 0.22, { bg: CS.red, fg: CS.white, font: 'kai', weight: 800 });
  cart.s.cyl(0.17, 0.24, -0.16, 0.74, 0, '#c9ccd2', { seg: 10, noFooting: true });
  for (let i = 0; i < 4; i++) cart.s.cyl(0.07, 0.035, 0.2, 0.74 + i * 0.035, 0.05, '#f4f2ee', { seg: 8, rTop: 0.09, noFooting: true });
  cart.s.box(0.22, 0.04, 0.18, 0.22, 0.75, -0.12, '#f1ead8', { jitter: 0.02 });
  k.c.box(0.8, 0.8, 0.36, 0.3, 0.4, -1.1);
  // a folding table and stools out on the street edge
  const t = k.at(-0.35, 0, 0.6);
  t.s.box(0.48, 0.03, 0.48, 0, 0.5, 0, '#e8e2d2', { jitter: 0 });
  t.s.cyl(0.03, 0.5, 0, 0, 0, '#8a8f99', { seg: 4 });
  t.s.cyl(0.08, 0.03, 0.06, 0.52, 0.05, '#f4f2ee', { seg: 8, rTop: 0.1, noFooting: true });
  t.s.rod(0.1, 0.56, 0.06, 0.2, 0.62, 0.0, 0.006, CS.timber, { seg: 3, jitter: 0, noFooting: true });
  for (const [x, zz] of [[-0.36, 0], [0.36, 0]]) t.s.cyl(0.1, 0.3, x, 0, zz, CS.blue, { seg: 8, rTop: 0.11 });
  k.c.box(0.5, 0.55, 0.5, -0.35, 0.27, 0.6);
  columnSign(k, '汕头粿条', -BAY_W / 2 + 0.12, CS.red);
}

function gooseShop(ctx: Ctx, k: Kit): void {
  // glass counter with sliced goose, the hanging geese behind it (model or fallback)
  const c = k.at(-0.12, 0, -1.1);
  c.s.box(0.9, 0.75, 0.34, 0, 0.375, 0, '#e6e1d4', { jitter: 0 });
  c.d.box(0.86, 0.32, 0.32, 0, 0.92, 0, '#bfe0e6', { glow: GLOW.shopLights, jitter: 0 });
  c.s.box(0.92, 0.03, 0.36, 0, 1.09, 0, '#d0d4d8', { jitter: 0 });
  for (let i = 0; i < 3; i++) c.s.box(0.22, 0.05, 0.16, -0.3 + i * 0.3, 0.8, 0, '#6b3a1e', { jitter: 0.02 });
  c.s.cyl(0.05, 0.03, 0.4, 1.1, 0.1, '#f4f2ee', { seg: 6, noFooting: true });
  k.c.box(0.9, 1.1, 0.34, -0.12, 0.55, -1.1);
  placeModel(ctx, 'luoose', k, { x: -0.12, y: 0.75, z: -1.27, height: 0.7, fallback: gooseRack });
  columnSign(k, '狮头鹅', BAY_W / 2 - 0.12, '#7a2a20');
}

function letterOffice(k: Kit): void {
  // the old 侨批局: a wooden counter with brass bars, a carrier's shoulder pole and baskets of letters
  const c = k.at(0.2, 0, -1.12);
  c.s.box(1.1, 0.8, 0.3, 0, 0.4, 0, CS.timber, { jitter: 0 });
  for (let i = 0; i < 7; i++) c.s.box(0.025, 0.5, 0.025, -0.45 + i * 0.15, 1.05, 0.0, CS.goldBright, { jitter: 0 });
  c.s.box(1.1, 0.05, 0.08, 0, 1.3, 0, CS.timber, { jitter: 0 });
  k.c.box(1.1, 1.3, 0.3, 0.2, 0.65, -1.12);
  const pole = k.at(-0.2, 0, 0.62);
  pole.s.box(1.2, 0.04, 0.05, 0, 0.62, 0, '#c9a46a', { rot: [0, 0.35, 0.05], jitter: 0 });
  for (const s of [-1, 1]) {
    const bx = s * 0.5 * Math.cos(0.35), bz = -s * 0.5 * Math.sin(0.35);
    pole.s.cyl(0.17, 0.22, bx, 0, bz, '#b8924a', { seg: 8, rTop: 0.19 });
    for (let i = 0; i < 4; i++) pole.s.box(0.12, 0.012, 0.08, bx + (i - 1.5) * 0.05, 0.24 + i * 0.012, bz, i % 2 ? CS.red : '#f1ead8', { rot: [0, i, 0], jitter: 0 });
    pole.s.rod(bx, 0.24, bz, bx, 0.62, bz, 0.006, '#cdb27d', { seg: 3, jitter: 0 });
  }
  k.c.box(0.8, 0.5, 0.7, -0.2, 0.25, 0.62);
  // the vertical wooden office sign on the column
  k.s.box(0.22, 0.95, 0.04, -BAY_W / 2 + 0.12, 1.25, 0.03, '#6b4a35', { jitter: 0 });
  sign(k, '大通侨批局', 0.18, 0.88, -BAY_W / 2 + 0.12, 1.25, 0.06, { bg: '#6b4a35', fg: '#f1ead8', font: 'kai', vertical: true, weight: 700 });
}

function herbalTea(k: Kit): void {
  // a pair of big brass urns of herbal tea and a row of covered bowls
  for (const x of [-0.45, 0.05]) {
    k.s.cyl(0.16, 0.42, x, 0.55, -1.1, '#c99a3a', { seg: 10, rTop: 0.12, noFooting: true });
    k.s.cyl(0.1, 0.06, x, 0.97, -1.1, '#a07a2a', { seg: 8, noFooting: true });
    k.s.rod(x + 0.12, 0.62, -1.1, x + 0.2, 0.62, -1.02, 0.015, '#a07a2a', { seg: 3, jitter: 0, noFooting: true });
  }
  k.s.box(1.2, 0.55, 0.3, -0.1, 0.275, -1.12, '#2e5a46', { jitter: 0 });
  for (let i = 0; i < 5; i++) k.s.cyl(0.05, 0.05, 0.25 + (i % 3) * 0.12, 0.55, -1.02 - Math.floor(i / 3) * 0.1, '#f4f2ee', { seg: 6, rTop: 0.06, noFooting: true });
  k.c.box(1.2, 1.0, 0.32, -0.1, 0.5, -1.12);
  columnSign(k, '廿四味', -BAY_W / 2 + 0.12, '#2e5a46');
}

function sundries(k: Kit): void {
  // baskets of dried goods and a rack of brooms, a bicycle parked by the column
  for (let i = 0; i < 3; i++) {
    k.s.cyl(0.15, 0.22, -0.55 + i * 0.4, 0, -1.1, '#b8924a', { seg: 8, rTop: 0.2 });
    k.s.ball(0.13, -0.55 + i * 0.4, 0.22, -1.1, ['#c94b45', '#e0a62e', '#7a5a3a'][i], { detail: 0, scale: [1, 0.35, 1], jitter: 0.04 });
  }
  for (let i = 0; i < 5; i++) k.s.rod(0.62 + i * 0.05, 0, -1.15, 0.6 + i * 0.05, 1.1, -1.2, 0.012, '#c9a46a', { seg: 3, jitter: 0 });
  k.c.box(1.3, 0.3, 0.32, -0.15, 0.15, -1.12);
}

function teaHouse(k: Kit): void {
  // a tea merchant: tins on the counter, a kungfu-tea tray with a clay pot for passers-by
  const c = k.at(0, 0, -1.12);
  c.s.box(1.2, 0.7, 0.3, 0, 0.35, 0, CS.timber, { jitter: 0 });
  const colors = [CS.red, CS.green, CS.yellow, CS.blue, CS.red];
  for (let i = 0; i < 5; i++) c.s.cyl(0.06, 0.18, -0.45 + i * 0.22, 0.7, 0, colors[i], { seg: 6, noFooting: true });
  k.c.box(1.2, 0.9, 0.3, 0, 0.45, -1.12);
  const tray = k.at(0.45, 0, 0.6);
  tray.s.box(0.4, 0.42, 0.3, 0, 0.21, 0, '#5a3a2a', { jitter: 0 });
  tray.s.box(0.34, 0.03, 0.24, 0, 0.44, 0, '#7a2a20', { jitter: 0 });
  teapot(tray, -0.06, 0.45, 0, 0.04);
  for (let i = 0; i < 3; i++) tray.s.cyl(0.02, 0.025, 0.06 + i * 0.045, 0.455, 0.06, '#f4f2ee', { seg: 6, noFooting: true });
  k.c.box(0.4, 0.45, 0.3, 0.45, 0.22, 0.6);
}

function clothShop(k: Kit): void {
  // bolts of cloth leaning in a rack, a tailor's dummy
  const colors = ['#c94b45', '#2f6f9e', '#e0a62e', '#2e7d5b', '#d98a8a', '#f1ead8'];
  for (let i = 0; i < 6; i++) k.s.cyl(0.07, 0.95, -0.6 + i * 0.16, 0, -1.05, colors[i], { seg: 6, rot: [0.12, 0, 0] });
  k.s.cyl(0.03, 0.9, 0.55, 0, -1.0, '#5a5a62', { seg: 4 });
  k.s.ball(0.17, 0.55, 1.05, -1.0, '#f1ead8', { detail: 1, scale: [1, 1.4, 0.8], jitter: 0 });
  k.c.box(1.4, 1.0, 0.3, -0.15, 0.5, -1.05);
}

/** Ahao's window: a little balcony with a solid balustrade, a red lantern, closed curtains
 * (he is stuck with homework) that open on 'ahao:awake', and a desk lamp. */
function ahaoWindow(ctx: Ctx, k: Kit): void {
  const y0 = H1 + 0.12;
  // balcony slab and balustrade across both windows
  k.s.box(1.4, 0.08, 0.5, 0, y0 + 0.04, 0.22, CS.qilouCream, { jitter: 0 });
  k.s.box(1.4, 0.42, 0.06, 0, y0 + 0.29, 0.44, CS.white, { jitter: 0 });
  for (let i = 0; i < 7; i++) k.s.box(0.07, 0.3, 0.04, -0.6 + i * 0.2, y0 + 0.24, 0.47, shade(CS.qilouCream, -0.1), { jitter: 0 });
  for (const s of [-1, 1]) k.s.box(0.06, 0.42, 0.5, s * 0.67, y0 + 0.29, 0.22, CS.white, { jitter: 0 });
  // potted plants and a drying rack with a towel
  k.s.cyl(0.07, 0.1, 0.55, y0 + 0.5, 0.42, '#a9553f', { seg: 6, noFooting: true });
  k.f.ball(0.09, 0.55, y0 + 0.66, 0.42, '#4f7a45', { detail: 0, sway: 0.2, swayHeight: 0.5 });
  lantern(k, 0, y0 + 1.25, 0.38, 0.13);
  // curtains closed while he is stuck inside
  const root = frameRoot(ctx, k.frame);
  const wx = -BAY_W * 0.22;
  const curtains = new Part(ctx, root, k.frame, new Vector3(), 61);
  curtains.kit.s.box(0.16, 0.7, 0.02, wx - 0.08, y0 + 0.6, 0.03, '#d96a5a', { jitter: 0 });
  curtains.kit.s.box(0.16, 0.7, 0.02, wx + 0.08, y0 + 0.6, 0.03, '#d96a5a', { jitter: 0 });
  curtains.mount();
  const open = new Part(ctx, root, k.frame, new Vector3(), 62);
  open.kit.s.box(0.06, 0.74, 0.025, wx - 0.17, y0 + 0.6, 0.03, '#d96a5a', { jitter: 0 });
  open.kit.s.box(0.06, 0.74, 0.025, wx + 0.17, y0 + 0.6, 0.03, '#d96a5a', { jitter: 0 });
  open.mount();
  open.group.visible = false;
  ctx.b.onEvent('ahao:awake', () => { curtains.group.visible = false; open.group.visible = true; });
  // the desk lamp glowing through the other window
  k.d.ball(0.05, BAY_W * 0.22, y0 + 0.5, -0.05, '#ffd98a', { glow: GLOW.windows, detail: 0, jitter: 0 });
}

/** The leaning bamboo laundry pole (晒衫竹) the noodle uncle lends you. */
function laundryPole(ctx: Ctx, frame: Frame): void {
  const { b } = ctx;
  const poleFrame = b.frameOn(frame, HALF - 0.32, -1.9 - 0.12, -Math.PI / 2);
  const pole = new Part(ctx, frameRoot(ctx, poleFrame), poleFrame, new Vector3(), 63);
  pole.kit.s.rod(0, 0.02, 0.05, 0.05, 2.5, -0.18, 0.028, '#d8b56a', { seg: 5 });
  for (let i = 1; i < 6; i++) pole.kit.s.cyl(0.032, 0.03, 0.05 * i / 6, 0.02 + 2.48 * i / 6, 0.05 - 0.23 * i / 6, '#b8924a', { seg: 5, rot: [-0.09, 0, 0] });
  pole.kit.d.ball(0.05, 0.05, 2.5, -0.18, '#f0d48a', { glow: GLOW.hint, detail: 0, jitter: 0 });
  pole.kit.d.ball(0.045, 0.0, 0.3, 0.05, '#f0d48a', { glow: GLOW.hint, detail: 0, jitter: 0 });
  pole.mount();
  b.onEvent('pole:taken', () => { pole.group.visible = false; });
  b.onEvent('pole:returned', () => { pole.group.visible = true; });
  b.spots.pole = b.on(frame, HALF - 0.75, -1.9 + 0.1, 0, 0, 'qilou').anchor(0, 0, 0, 1, 0);
}

/** The domed corner building closing the east end: a round arcaded drum, two floors of
 * arched windows, a cornice, a ribbed dome and a little cupola with a finial. */
function cornerTower(ctx: Ctx, k: Kit): void {
  const R = 1.55, H1t = 1.9, F = 1.4;
  const cream = '#e4d6b8', trim = '#f4efe6', blue = '#8fb3b8';
  const n = 12;
  // ground floor: a ring of columns around a recessed round wall
  k.s.cyl(R - 0.55, H1t, 0, 0, 0, shade(cream, -0.08), { seg: 16 });
  k.d.cyl(R - 0.54, H1t - 0.5, 0, 0.1, 0, '#4a3a30', { seg: 16, glow: GLOW.shopLights, caps: 'none' });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const x = Math.sin(a) * (R - 0.1), z = Math.cos(a) * (R - 0.1);
    k.s.box(0.2, H1t, 0.2, x, H1t / 2, z, cream, { rot: [0, a, 0], jitter: 0 });
    k.c.box(0.22, H1t, 0.22, x, H1t / 2, z, '#fff', { rot: [0, a, 0] });
  }
  // floor slab and upper drum
  k.s.cyl(R + 0.05, 0.14, 0, H1t, 0, trim, { seg: 16, noFooting: true });
  k.s.cyl(R - 0.05, F * 2, 0, H1t + 0.14, 0, cream, { seg: 16, noFooting: true });
  for (let f = 0; f < 2; f++) {
    const y = H1t + 0.14 + f * F;
    k.s.cyl(R + 0.02, 0.07, 0, y + F - 0.04, 0, trim, { seg: 16, noFooting: true });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      const wk = k.at(Math.sin(a) * (R - 0.02), y, Math.cos(a) * (R - 0.02), a);
      wk.d.box(0.36, 0.78, 0.02, 0, 0.62, 0.01, '#33404a', { glow: GLOW.windows, jitter: 0 });
      wk.s.frame(0.46, 0.88, 0.05, 0.05, 0, 0.62, 0.0, trim);
      wk.s.box(0.5, 0.07, 0.08, 0, 1.1, 0.03, trim, { jitter: 0 });
      wk.s.box(0.3, 0.07, 0.07, 0, 1.17, 0.03, trim, { jitter: 0 });
      if (f === 0) { wk.s.box(0.56, 0.06, 0.22, 0, 0.18, 0.1, trim, { jitter: 0 }); for (let j = 0; j < 4; j++) wk.s.box(0.04, 0.18, 0.04, -0.2 + j * 0.13, 0.27, 0.18, trim, { jitter: 0 }); }
    }
  }
  // cornice, dome, cupola, finial
  const top = H1t + 0.14 + 2 * F;
  k.s.cyl(R + 0.12, 0.14, 0, top, 0, trim, { seg: 16, noFooting: true });
  k.s.cyl(R, 0.3, 0, top + 0.14, 0, cream, { seg: 16, noFooting: true });
  k.s.ball(R - 0.05, 0, top + 0.44, 0, blue, { detail: 2, scale: [1, 0.78, 1], jitter: 0 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    k.s.rod(Math.sin(a) * (R - 0.04), top + 0.46, Math.cos(a) * (R - 0.04), Math.sin(a) * 0.32, top + 0.44 + (R - 0.05) * 0.74, Math.cos(a) * 0.32, 0.035, trim, { seg: 3, jitter: 0, noFooting: true });
  }
  const cy = top + 0.44 + (R - 0.05) * 0.76;
  k.s.cyl(0.3, 0.42, 0, cy, 0, cream, { seg: 8, noFooting: true });
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; k.s.box(0.06, 0.42, 0.06, Math.sin(a) * 0.33, cy + 0.21, Math.cos(a) * 0.33, trim, { jitter: 0 }); }
  k.s.ball(0.36, 0, cy + 0.44, 0, blue, { detail: 1, scale: [1, 0.7, 1], jitter: 0 });
  k.s.rod(0, cy + 0.6, 0, 0, cy + 1.05, 0, 0.025, CS.goldBright, { seg: 4, jitter: 0, noFooting: true });
  k.d.ball(0.07, 0, cy + 0.88, 0, CS.goldBright, { glow: GLOW.lamps, detail: 0, jitter: 0 });
  // name band on the drum facing the street (west, local -Z after the yaw)
  const band = k.at(0, H1t + 0.14 + F * 2 - 0.25, R - 0.01);
  band.s.box(1.2, 0.26, 0.04, 0, 0, 0.02, '#7a2a20', { jitter: 0 });
  sign(band, '百货公司', 1.1, 0.22, 0, 0, 0.045, { bg: '#7a2a20', fg: CS.goldBright, font: 'kai', weight: 900 });
  // collision: the inner drum (the arcade ring around it stays walkable)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    k.at(Math.sin(a) * (R - 0.75), 0, Math.cos(a) * (R - 0.75), a).c.box(0.9, top + 0.5, 0.4, 0, (top + 0.5) / 2, 0);
  }
  addHalo(k.p(0, cy + 0.88, 0), 0.4, GLOW.lamps);
  void ctx;
}

/** The sugar-onion pancake stall in front of the corner building. */
function tangcongStall(k: Kit): void {
  k.s.box(0.8, 0.72, 0.42, 0, 0.36, 0, '#2f6f9e', { jitter: 0 });
  k.s.box(0.86, 0.04, 0.48, 0, 0.74, 0, '#e8e2d2', { jitter: 0 });
  // the sugar "onions": a stack of white hollow sticks, pancakes, a jar of peanuts
  for (let i = 0; i < 6; i++) k.s.cyl(0.025, 0.36, -0.22 + (i % 3) * 0.06, 0.78 + Math.floor(i / 3) * 0.05, -0.05, '#fbf6ea', { seg: 5, rot: [0, 0, Math.PI / 2], noFooting: true });
  for (let i = 0; i < 4; i++) k.s.cyl(0.12, 0.012, 0.2, 0.77 + i * 0.012, 0.05, '#f6ead2', { seg: 10, noFooting: true });
  k.s.cyl(0.07, 0.14, 0.32, 0.76, -0.12, '#d9b06a', { seg: 6, noFooting: true });
  k.s.box(0.8, 0.22, 0.02, 0, 0.45, 0.215, '#f6ead2', { jitter: 0 });
  sign(k, '糖葱薄饼', 0.7, 0.18, 0, 0.45, 0.23, { bg: '#f6ead2', fg: '#c8402f', font: 'kai', weight: 800 });
  // a striped umbrella
  k.s.cyl(0.02, 1.9, -0.32, 0, -0.15, '#d9d2c2', { seg: 4 });
  k.s.cone(0.75, 0.32, -0.32, 1.82, -0.15, '#c8402f', { seg: 8 });
  k.s.cone(0.76, 0.02, -0.32, 1.8, -0.15, '#f4efe6', { seg: 8 });
  k.c.box(0.86, 0.8, 0.48, 0, 0.4, 0);
}

export function buildQilou(ctx: Ctx): void {
  const { b, ground } = ctx;
  const frame = b.place(4, 56, 90);
  // granite street and arcade walks
  ground.paved(frame, -HALF - 0.02, HALF + 0.02, -4.4, 5.0, ['#c9c1b0', '#bfb7a6', '#d2cab9'], { cell: 0.42, lift: 0.025, stagger: true });
  ground.paved(frame, -2.0, 2.0, 4.6, 8.4, ['#c9c1b0', '#bfb7a6'], { cell: 0.5, lift: 0.025 });
  ground.clear(subDir(frame, 0, 0.4), 6.2);
  ground.clear(subDir(frame, 0, 6.2), 2.4);

  const north = row(ctx, frame, true, NORTH);
  const south = row(ctx, frame, false, SOUTH);

  // shops along the north row
  teaHouse(north[0]);
  noodleShop(north[1]);
  ahaoWindow(ctx, north[1]);
  clothShop(north[2]);
  gooseShop(ctx, north[3]);
  // and the south row
  herbalTea(south[0]);
  sundries(south[1]);
  beefShop(ctx, south[2]);
  letterOffice(south[3]);

  // Ahao at his 2F window (on the balcony, behind the balustrade), Nana beside him
  const y0 = H1 + 0.12;
  b.npcs.ahao = north[1].anchor(-BAY_W * 0.22, y0 + 0.08, 0.16, 0, 1);
  b.npcs.nana = north[1].anchor(BAY_W * 0.22, y0 + 0.08, 0.16, 0, 1);
  b.spots.under_ahao = north[1].anchor(-BAY_W * 0.22, 0, 0.75, 0, -1);
  b.npcs.noodleman = north[1].anchor(-0.38, 0, -1.1, 0.2, 1);
  b.npcs.gooseaunt = north[3].anchor(0.6, 0, -1.08, -0.2, 1);
  b.npcs.ayan = south[2].anchor(-0.26, 0, -0.98, 0.45, 1);
  b.npcs.beefman = south[2].anchor(-0.45, 0, 0.4, 0.3, 1);
  b.npcs.pijiao = south[3].anchor(0.62, 0, 0.45, -0.3, 1);
  laundryPole(ctx, frame);
  // homes: the stair door beside the noodle shop, the beef shop door
  b.paths.home_ahao = [groundAt(subDir(frame, HALF + 1.32, -0.95 + 0.62), 0)];
  b.paths.home_ayan = [groundAt(subDir(frame, -HALF - 1.32, 0.95), 0)];
  b.spots.st_qilou = b.on(frame, 0, 0.6, 0, 0, 'qilou').anchor(0, 0, 0, 0, 1);

  // the domed corner building closing the east end, the pancake stall in front of it
  const tower = b.on(frame, 0, 6.6, Math.PI, 0, 'qilou');
  cornerTower(ctx, tower);
  const stall = b.on(frame, -0.6, 4.55, -Math.PI / 2, 0, 'qilou');
  tangcongStall(stall);
  b.npcs.tangcong = stall.anchor(0, 0, -0.55, 0, 1);
  placeModel(ctx, 'tricycle', b.on(frame, 1.55, 4.9, -2.3, 0, 'qilou'), { height: 1.0, collider: [0.7, 1.0, 1.5], fallback: tricycle });

  // granite bollards at the west entrance, red lantern strings across the street (lit for the parade)
  for (const x of [-0.9, 0.9]) bollard(b.on(frame, x, -4.3, 0, 0, 'qilou'), 0, 0);
  for (const z of [-3.8, -1.9, 0, 1.9, 3.8]) {
    const a = bayKitPoint(ctx, frame, true, z), c = bayKitPoint(ctx, frame, false, z);
    lanternString(ctx, a, c, 4, 0.32, GLOW.parade, 'qilou');
  }
  // a few lanterns always lit along the arcades
  for (const k of [...north, ...south]) glowLantern(k, BAY_W / 2 - 0.12, H1 - 0.02, 0.05, 0.1, 0.1, GLOW.lamps);
  b.emitter('kitchen', b.on(frame, -HALF - 0.6, 0.95).p(0, 1, 0), { reach: 7, to: 1 });
}

/** Facade point at the third-floor sill of a row, for the lantern strings. */
function bayKitPoint(ctx: Ctx, frame: Frame, north: boolean, z: number): Vector3 {
  return bayKit(ctx, frame, north, z).p(0, H1 + HN + 0.2, 0.12);
}

/** A rickshaw-style tricycle fallback: red seat with a hood, a front wheel, the rider's saddle. */
function tricycle(k: Kit): void {
  for (const x of [-0.32, 0.32]) k.s.cyl(0.22, 0.04, x, 0.22, -0.35, '#2a2c3a', { seg: 10, rot: [0, 0, Math.PI / 2], noFooting: true });
  k.s.cyl(0.22, 0.04, 0, 0.22, 0.5, '#2a2c3a', { seg: 10, rot: [0, 0, Math.PI / 2], noFooting: true });
  k.s.box(0.7, 0.32, 0.5, 0, 0.5, -0.35, '#b5342a', { jitter: 0 });
  k.s.box(0.7, 0.36, 0.08, 0, 0.82, -0.58, '#b5342a', { jitter: 0 });
  k.s.box(0.74, 0.04, 0.6, 0, 1.15, -0.4, '#c8402f', { rot: [0.2, 0, 0], jitter: 0 });
  for (const x of [-0.34, 0.34]) k.s.rod(x, 0.66, -0.62, x, 1.12, -0.6, 0.015, '#3a3a44', { seg: 3, jitter: 0 });
  k.s.rod(0, 0.45, -0.1, 0, 0.45, 0.5, 0.025, '#3a3a44', { seg: 4, jitter: 0 });
  k.s.rod(0, 0.45, 0.2, 0, 0.8, 0.25, 0.02, '#3a3a44', { seg: 4, jitter: 0 });
  k.s.box(0.16, 0.05, 0.22, 0, 0.82, 0.25, '#2a2c3a', { jitter: 0 });
  k.s.rod(-0.2, 0.95, 0.48, 0.2, 0.95, 0.48, 0.015, '#3a3a44', { seg: 3, jitter: 0 });
  k.s.rod(0, 0.45, 0.5, 0, 0.95, 0.48, 0.02, '#3a3a44', { seg: 4, jitter: 0 });
}
