import { dir } from '../chapter/data';
import type { Ctx, Kit } from './context';
import { CS, tiledRoof } from './cskit';
import { PAVING } from './cunluo';
import { mulberry32, shade, type ColorLike } from './kit';
import { GLOW } from './materials';
import { C } from './palette';
import { sign } from './signs';
import { motorbike, scooter } from './village-life';
import { VP } from './village-props';

/** 菜市场: the morning wet market every Chaoshan child remembers from going with 阿嬷.
 * A roofed concrete-post shed with open ends, tiled stall counters in a back row and an
 * island, a drain down the aisle and wet patches on the floor. Back row: vegetables
 * (芥蓝, 芋头, 番薯), pork on a hook rail, 粿 on banana leaves, tofu, dried goods
 * (菜脯, 橄榄, 老香黄). Island: 鱼饭 in bamboo baskets next to the fish on ice, shrimp and
 * crab in red basins with an air pump, pickles (菜脯 trays, 酸咸菜 vats). Outside: live
 * poultry in bamboo cages, umbrella stalls on the road shoulder, a parked scooter.
 * Frame: origin at the shed centre, +Z the open front (toward the road), +X toward the
 * west. Built before the village streets so they leave the lawn alone. */

const LAT = 8, LON = 31.5;
const HX = 1.5, HZ = 1.0;
const TOP = 0.8;
const TILE_W = '#ecebe1', TILE_B = '#5f9fae', GRANITE = '#cfcbbd';
const RED_BASIN = '#d8423a', BLUE_BASIN = '#3f7fc4', FOAM = '#f1efe8';
const SKIN = ['#efc7a3', '#d9a77c', '#e8bf9c', '#c9966a'];
const LEAF = '#4a9a4e', LEAF_LIGHT = '#79b95a';

type Maker = (x: number, z: number, yaw?: number) => Kit;

/** A tiled stall counter: white tile body with a blue-green band, a granite top, centred
 * on the origin, front toward +Z. */
function counter(k: Kit, w: number, d = 0.45, h = TOP): void {
  k.s.box(w, h - 0.05, d, 0, (h - 0.05) / 2, 0, TILE_W, { jitter: 0 });
  k.s.box(w + 0.004, 0.09, 0.008, 0, h * 0.62, d / 2 + 0.003, TILE_B, { jitter: 0 });
  k.s.box(w + 0.004, 0.05, 0.008, 0, 0.05, d / 2 + 0.003, '#8d908a', { jitter: 0 });
  for (let i = 1; i < Math.round(w / 0.16); i++) k.s.box(0.004, h - 0.14, 0.006, -w / 2 + i * 0.16, (h - 0.1) / 2 + 0.02, d / 2 + 0.002, '#d3d2c6', { jitter: 0 });
  k.s.box(w + 0.04, 0.05, d + 0.04, 0, h - 0.025, 0, GRANITE, { jitter: 0 });
  k.c.box(w, h, d, 0, h / 2, 0);
}

function redBags(k: Kit, x: number, y: number, z: number, n = 3): void {
  k.s.rod(x, y + 0.08, z, x, y, z, 0.006, C.iron, { seg: 3, jitter: 0, noFooting: true });
  for (let i = 0; i < n; i++) k.s.octa(0.05, x + (i - (n - 1) / 2) * 0.035, y - 0.07 - i * 0.015, z + i * 0.012, C.plasticRed, { scale: [0.7, 1.2, 0.3], rot: [0, i * 0.6, 0.1 * (i - 1)], jitter: 0, noFooting: true });
}

/** 杆秤: a wooden steelyard hung from a hook, brass weight, pan on three cords. */
function steelyard(k: Kit, x: number, y: number, z: number): void {
  k.s.rod(x, y + 0.16, z, x, y + 0.06, z, 0.006, C.iron, { seg: 3, jitter: 0, noFooting: true });
  k.s.rod(x - 0.28, y, z, x + 0.1, y + 0.02, z, 0.011, '#8a5a3c', { seg: 4, jitter: 0, noFooting: true });
  k.s.ball(0.025, x - 0.02, y - 0.1, z, C.brass, { detail: 0, scale: [1, 1.3, 1], jitter: 0 });
  k.s.rod(x - 0.02, y, z, x - 0.02, y - 0.08, z, 0.004, C.rope, { seg: 3, jitter: 0, noFooting: true });
  k.s.rod(x + 0.1, y + 0.02, z, x + 0.1, y - 0.22, z, 0.004, C.rope, { seg: 3, jitter: 0, noFooting: true });
  k.s.cyl(0.07, 0.015, x + 0.1, y - 0.25, z, '#c4c8cc', { seg: 8, jitter: 0, noFooting: true });
}

/** An electronic scale: a white case, a dark display, a steel dish. */
function eScale(k: Kit, x: number, y: number, z: number): void {
  k.s.box(0.15, 0.045, 0.19, x, y + 0.022, z, C.enamelWhite, { jitter: 0 });
  k.s.box(0.07, 0.012, 0.03, x, y + 0.05, z + 0.07, '#2e3a3a', { jitter: 0 });
  k.d.box(0.05, 0.004, 0.015, x, y + 0.057, z + 0.07, '#9fe0a8', { jitter: 0, glow: GLOW.shopLights });
  k.s.cyl(0.075, 0.012, x, y + 0.05, z - 0.02, '#c4c8cc', { seg: 8, rTop: 0.085, jitter: 0 });
}

function hen(k: Kit, x: number, y: number, z: number, yaw: number, color: string): void {
  const h = k.at(x, y, z, yaw);
  h.s.ball(0.07, 0, 0.09, 0, color, { detail: 0, scale: [1.2, 0.9, 1], jitter: 0 });
  h.s.ball(0.035, 0.08, 0.18, 0, shade(color, 0.1), { detail: 0, jitter: 0 });
  h.s.cone(0.014, 0.04, 0.12, 0.18, 0, '#e0a62e', { seg: 3, rot: [0, 0, -Math.PI / 2], jitter: 0 });
  h.s.octa(0.02, 0.08, 0.225, 0, CS.red, { scale: [1.2, 0.9, 0.4], jitter: 0 });
  h.s.blade(0.08, 0.1, -0.08, 0.1, 0, shade(color, -0.15), { rot: [0, 0, 0.9], jitter: 0 });
}

function goose(k: Kit, x: number, y: number, z: number, yaw: number): void {
  const g = k.at(x, y, z, yaw);
  g.s.ball(0.11, 0, 0.14, 0, '#f4f1ea', { detail: 0, scale: [1.5, 0.9, 1], jitter: 0 });
  g.s.rod(0.12, 0.2, 0, 0.17, 0.36, 0, 0.026, '#f4f1ea', { seg: 4, jitter: 0, noFooting: true });
  g.s.ball(0.04, 0.18, 0.39, 0, '#f4f1ea', { detail: 0, jitter: 0 });
  g.s.cone(0.02, 0.06, 0.23, 0.38, 0, '#e8962a', { seg: 4, rot: [0, 0, -Math.PI / 2], jitter: 0 });
  g.s.octa(0.026, 0.2, 0.43, 0, '#e8962a', { scale: [1, 1.2, 0.5], jitter: 0 });
  g.s.blade(0.12, 0.12, -0.15, 0.14, 0, '#d8d4c8', { rot: [0, 0, 0.8], jitter: 0 });
}

/** 竹笼: a bamboo bird cage of upright canes and hoops with its birds inside. */
function cage(k: Kit, r: number, h: number, birds: 'hens' | 'goose' | 'hen', seed: number): void {
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2;
    k.s.rod(Math.cos(a) * r, 0.03, Math.sin(a) * r, Math.cos(a) * r * 0.9, h, Math.sin(a) * r * 0.9, 0.009, i % 2 ? VP.bamboo : VP.bambooDark, { seg: 3, jitter: 0 });
  }
  for (const t of [0.05, 0.5, 0.97]) {
    const rr = r * (1 - 0.1 * t), y = 0.03 + (h - 0.03) * t;
    for (let i = 0; i < n; i++) {
      const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2;
      k.s.rod(Math.cos(a0) * rr, y, Math.sin(a0) * rr, Math.cos(a1) * rr, y, Math.sin(a1) * rr, 0.008, VP.bambooDark, { seg: 3, jitter: 0 });
    }
  }
  k.s.cyl(r * 0.9, 0.012, 0, h, 0, VP.bambooDark, { seg: n, jitter: 0, caps: 'top' });
  k.s.rod(0, h, 0, 0, h + 0.1, 0, 0.012, VP.bambooDark, { seg: 3, jitter: 0 });
  k.s.cyl(r, 0.02, 0, 0.0, 0, VP.bambooDark, { seg: n, jitter: 0, noFooting: true });
  const r2 = mulberry32(seed);
  if (birds === 'goose') goose(k, 0, 0.03, 0, 0.5);
  else if (birds === 'hen') hen(k, 0, 0.03, 0, r2() * 6, '#a0643a');
  else { hen(k, -r * 0.35, 0.03, 0, 0.6, '#a0643a'); hen(k, r * 0.35, 0.03, 0.05, 3.4, '#d8b078'); hen(k, 0, 0.03, -r * 0.35, 1.8, '#5a4638'); }
  k.c.box(r * 2, h, r * 2, 0, h / 2, 0);
}

interface PersonOptions { skin?: string; shirt: ColorLike; pants?: ColorLike; apron?: ColorLike; hat?: 'straw' | 'cap' | 'bun' | 'none'; hair?: string; s?: number; basket?: boolean; bag?: boolean; arms?: 'down' | 'front' | 'chop' }

/** A market person, a plain stand-in built from boxes and balls (about 200 triangles). Feet
 * at the origin, face toward +Z. */
function person(k: Kit, o: PersonOptions): void {
  const s = o.s ?? 1;
  const p = k.at(0, 0, 0);
  const skin = o.skin ?? SKIN[0];
  const hair = o.hair ?? '#2b2420';
  for (const x of [-0.055, 0.055]) p.s.box(0.08 * s, 0.7 * s, 0.09 * s, x * s, 0.35 * s, 0, o.pants ?? '#4a5568', { jitter: 0 });
  p.s.box(0.27 * s, 0.5 * s, 0.16 * s, 0, 0.95 * s, 0, o.shirt, { jitter: 0 });
  if (o.apron) p.s.box(0.24 * s, 0.4 * s, 0.012 * s, 0, 0.88 * s, 0.087 * s, o.apron, { jitter: 0 });
  const arms = o.arms ?? 'front';
  for (const sx of [-1, 1]) {
    const hand: [number, number, number] = arms === 'down' ? [sx * 0.17, 0.74, 0.02] : arms === 'chop' ? [sx * 0.1, sx > 0 ? 1.18 : 0.9, 0.2] : [sx * 0.12, 0.9, 0.2];
    p.s.rod(sx * 0.15 * s, 1.15 * s, 0, hand[0] * s, hand[1] * s, hand[2] * s, 0.032 * s, o.shirt, { seg: 4, jitter: 0, noFooting: true });
    p.s.ball(0.032 * s, hand[0] * s, hand[1] * s, hand[2] * s, skin, { detail: 0, jitter: 0 });
  }
  p.s.rod(0, 1.2 * s, 0, 0, 1.27 * s, 0, 0.045 * s, skin, { seg: 4, jitter: 0, noFooting: true });
  p.s.ball(0.11 * s, 0, 1.34 * s, 0, skin, { detail: 1, scale: [1, 1.08, 1], jitter: 0 });
  p.s.ball(0.115 * s, 0, 1.37 * s, -0.018 * s, hair, { detail: 0, scale: [1, 0.85, 1], jitter: 0 });
  for (const x of [-0.04, 0.04]) p.s.box(0.014 * s, 0.018 * s, 0.01 * s, x * s, 1.34 * s, 0.103 * s, '#2a2220', { jitter: 0 });
  if (o.hat === 'straw') p.s.cone(0.2 * s, 0.09 * s, 0, 1.4 * s, 0, '#d8b56a', { seg: 8, jitter: 0 });
  else if (o.hat === 'cap') {
    p.s.ball(0.12 * s, 0, 1.4 * s, -0.005 * s, '#3c5a8a', { detail: 0, scale: [1, 0.7, 1.05], jitter: 0 });
    p.s.box(0.16 * s, 0.012 * s, 0.09 * s, 0, 1.385 * s, 0.13 * s, '#2c4468', { jitter: 0 });
  }
  else if (o.hat === 'bun') p.s.ball(0.05 * s, 0, 1.4 * s, -0.12 * s, hair, { detail: 0, jitter: 0 });
  if (o.basket) {
    p.s.cyl(0.09 * s, 0.1, 0.17 * s, 0.62 * s, 0.17 * s, VP.bamboo, { seg: 8, rTop: 0.11 * s, jitter: 0, noFooting: true });
    p.s.ball(0.08 * s, 0.17 * s, 0.73 * s, 0.17 * s, LEAF, { detail: 0, scale: [1, 0.5, 1], jitter: 0 });
  }
  if (o.bag) {
    p.s.octa(0.08 * s, -0.19 * s, 0.6 * s, 0.05 * s, C.plasticRed, { scale: [0.8, 1.2, 0.5], jitter: 0, noFooting: true });
    p.s.octa(0.05 * s, -0.19 * s, 0.5 * s, 0.07 * s, '#f2d8a0', { scale: [0.8, 1.2, 0.5], jitter: 0, noFooting: true });
  }
}

/** 红桃粿, 鼠曲粿 and 甜粿 on banana leaves. */
function kueh(k: Kit, y: number): void {
  for (const [x, z] of [[-0.2, 0.03], [0.04, -0.02], [0.24, 0.04]] as const) {
    k.s.box(0.22, 0.012, 0.24, x, y + 0.006, z, '#4f9a45', { jitter: 0, rot: [0, x * 3, 0] });
  }
  // 红桃粿: red peach-shaped kueh with a pinched tip
  for (let i = 0; i < 6; i++) {
    const px = -0.27 + (i % 3) * 0.075, pz = -0.05 + Math.floor(i / 3) * 0.1;
    k.s.ball(0.04, px, y + 0.03, pz, i % 2 ? '#d9484f' : '#e2575c', { detail: 0, scale: [1, 0.65, 1.2], jitter: 0 });
    k.s.octa(0.012, px, y + 0.06, pz + 0.045, '#f5b3b0', { jitter: 0 });
  }
  // 鼠曲粿: dark green domes with a gloss
  for (let i = 0; i < 5; i++) {
    const px = -0.02 + (i % 3) * 0.07, pz = -0.06 + Math.floor(i / 3) * 0.1;
    k.s.ball(0.04, px, y + 0.03, pz, '#566c34', { detail: 0, scale: [1, 0.6, 1], jitter: 0 });
  }
  // 甜粿: thick brown discs, one wedge cut away to show the inside
  k.s.cyl(0.095, 0.045, 0.24, y + 0.01, 0.04, '#7a4a28', { seg: 10, jitter: 0 });
  k.s.cyl(0.095, 0.045, 0.24, y + 0.055, 0.04, '#8a5a30', { seg: 10, jitter: 0 });
  k.s.box(0.06, 0.09, 0.1, 0.3, y + 0.05, 0.08, '#b88a52', { jitter: 0, rot: [0, 0.5, 0] });
  // a bamboo steamer with its lid ajar behind, a little steam
  k.s.cyl(0.14, 0.09, 0, y + 0.01, -0.15, '#d2b47a', { seg: 10, jitter: 0 });
  k.s.cyl(0.15, 0.025, 0.02, y + 0.12, -0.15, shade('#d2b47a', -0.12), { seg: 10, jitter: 0, rot: [0.18, 0, 0] });
  k.f.ball(0.05, 0.06, y + 0.2, -0.15, '#f4f1ea', { detail: 0, sway: 0.6, swayHeight: 1.2 });
  k.f.ball(0.06, 0.08, y + 0.3, -0.15, '#f4f1ea', { detail: 0, sway: 0.6, swayHeight: 1.2 });
}

function vegetables(k: Kit, r: () => number): void {
  const y = TOP + 0.03;
  const basket = (x: number, z: number, color: string, w = 0.2, d = 0.17, h = 0.09) => {
    k.s.box(w, h, d, x, TOP + h / 2, z, color, { jitter: 0 });
    k.s.box(w + 0.01, 0.014, d + 0.01, x, TOP + h, z, shade(color, -0.12), { jitter: 0 });
  };
  // 芥蓝: bundles of tall stalks with white flowers
  basket(-0.2, 0.03, C.plasticRed);
  for (let i = 0; i < 6; i++) {
    const a = (i - 2.5) * 0.028;
    k.s.rod(-0.2 + a - 0.02, y + 0.05, -0.04, -0.2 + a + 0.05, y + 0.2, 0.09, 0.011, '#3f8f4a', { seg: 3, jitter: 0 });
    k.s.ball(0.032, -0.2 + a + 0.05, y + 0.2, 0.09, LEAF, { detail: 0, scale: [1, 0.5, 1], jitter: 0 });
    k.s.ball(0.012, -0.2 + a + 0.052, y + 0.23, 0.095, '#fffaf0', { detail: 0, jitter: 0 });
  }
  // 青菜 greens
  basket(0.02, 0.03, '#3c7fb8');
  for (let i = 0; i < 5; i++) k.s.ball(0.06, 0.02 + (i - 2) * 0.034, y + 0.08 + (i % 2) * 0.02, 0.03 + (i % 3 - 1) * 0.03, i % 2 ? LEAF : LEAF_LIGHT, { detail: 0, scale: [1, 0.7, 1], jitter: 0 });
  // 芋头 (taro)
  basket(0.23, 0.03, C.plasticRed);
  for (let i = 0; i < 5; i++) {
    const px = 0.23 + (i % 3 - 1) * 0.055, pz = 0.03 + (i < 3 ? -0.03 : 0.04);
    k.s.ball(0.045, px, y + 0.045, pz, i % 2 ? '#7a5a45' : '#8a6a52', { detail: 0, scale: [1, 0.9, 1], jitter: 0 });
    k.s.box(0.07, 0.006, 0.006, px, y + 0.045, pz + 0.04, '#b79a7c', { jitter: 0 });
  }
  // the floor baskets: 番薯 (sweet potatoes) and a net of garlic bulbs
  for (const [x, c] of [[-0.14, '#c9774a'], [0.16, '#9c4a52']] as const) {
    const f = k.at(x, 0, 0.36);
    f.s.cyl(0.14, 0.2, 0, 0, 0, VP.bamboo, { seg: 9, rTop: 0.17, jitter: 0 });
    f.s.cyl(0.17, 0.02, 0, 0.19, 0, VP.bambooDark, { seg: 9, jitter: 0 });
    for (let i = 0; i < 6; i++) f.s.ball(0.05, ((i % 3) - 1) * 0.065, 0.24 + (i > 2 ? 0.03 : 0), (i > 2 ? 0.04 : -0.04), c, { detail: 0, scale: [1.5, 0.85, 0.85], rot: [0, i * 0.9, 0], jitter: 0 });
    f.c.box(0.3, 0.25, 0.3, 0, 0.12, 0);
  }
  steelyard(k, 0.2, 1.38, 0.1);
  redBags(k, -0.27, 1.5, 0.12, 3);
  void r;
}

function pork(k: Kit): void {
  // chopping block, slab of pork, cleaver
  k.s.cyl(0.13, 0.17, -0.12, TOP, 0.04, '#c9a070', { seg: 10, jitter: 0 });
  k.s.cyl(0.13, 0.012, -0.12, TOP + 0.17, 0.04, '#d8b484', { seg: 10, jitter: 0 });
  k.s.box(0.2, 0.05, 0.14, -0.12, TOP + 0.2, 0.04, '#e8a29a', { jitter: 0 });
  k.s.box(0.2, 0.015, 0.14, -0.12, TOP + 0.23, 0.04, '#f6e6dc', { jitter: 0 });
  k.s.box(0.12, 0.07, 0.008, -0.04, TOP + 0.23, 0.06, '#c4c8cc', { rot: [0, 0.3, 0.12], jitter: 0 });
  k.s.rod(-0.17, TOP + 0.22, 0.08, -0.12, TOP + 0.25, 0.08, 0.012, '#6b4a35', { seg: 4, jitter: 0, noFooting: true });
  // trays: ribs, liver, trotters
  k.s.box(0.26, 0.03, 0.18, 0.2, TOP + 0.015, 0.02, '#d9d4c8', { jitter: 0 });
  for (let i = 0; i < 5; i++) k.s.box(0.035, 0.035, 0.15, 0.115 + i * 0.043, TOP + 0.045, 0.02, i % 2 ? '#e8a29a' : '#dd8f88', { jitter: 0 });
  for (let i = 0; i < 5; i++) k.s.box(0.008, 0.012, 0.155, 0.115 + i * 0.043 + 0.02, TOP + 0.066, 0.02, '#f6f0e4', { jitter: 0 });
  k.s.box(0.2, 0.03, 0.16, 0.2, TOP + 0.015, 0.2, '#d9d4c8', { jitter: 0 });
  for (let i = 0; i < 3; i++) k.s.ball(0.045, 0.14 + i * 0.07, TOP + 0.05, 0.2, '#7a2a30', { detail: 0, scale: [1, 0.55, 1.1], jitter: 0 });
  k.s.cyl(0.04, 0.12, -0.2, TOP, 0.23, '#e8a29a', { seg: 6, rTop: 0.03, rot: [0, 0, 1.45], jitter: 0, noFooting: true });
  // hook rail on two iron uprights, hooks with hanging cuts
  for (const x of [-0.33, 0.33]) k.s.rod(x, 0, -0.2, x, 1.62, -0.2, 0.012, C.iron, { seg: 4, jitter: 0 });
  k.s.rod(-0.34, 1.6, -0.2, 0.34, 1.6, -0.2, 0.011, C.iron, { seg: 4, jitter: 0, noFooting: true });
  for (let i = 0; i < 4; i++) {
    const x = -0.24 + i * 0.16, belly = i % 2 === 0;
    k.s.rod(x, 1.6, -0.2, x, 1.49, -0.2, 0.005, C.ironLight, { seg: 3, jitter: 0, noFooting: true });
    k.s.rod(x, 1.49, -0.2, x + 0.02, 1.46, -0.2 + 0.03, 0.005, C.ironLight, { seg: 3, jitter: 0, noFooting: true });
    if (belly) {
      k.s.box(0.1, 0.32, 0.045, x, 1.28, -0.19, '#f1d3c8', { jitter: 0, noFooting: true });
      for (const [yy, c] of [[1.38, '#e08a84'], [1.28, '#e8a29a'], [1.18, '#e08a84']] as const) k.s.box(0.102, 0.045, 0.048, x, yy, -0.19, c, { jitter: 0, noFooting: true });
    } else {
      k.s.box(0.12, 0.3, 0.05, x, 1.3, -0.19, '#e8a29a', { jitter: 0, noFooting: true });
      for (let j = 0; j < 4; j++) k.s.box(0.012, 0.22, 0.054, x - 0.04 + j * 0.027, 1.3, -0.19, '#f6f0e4', { jitter: 0, noFooting: true });
    }
  }
  // a warm butcher's bulb and the red bags
  k.s.rod(0, 1.9, -0.2, 0, 1.76, -0.2, 0.005, CS.lacquer, { seg: 3, jitter: 0, noFooting: true });
  k.d.ball(0.045, 0, 1.72, -0.2, '#ff8a5a', { glow: GLOW.lamps, detail: 0, jitter: 0 });
  redBags(k, 0.28, 1.5, 0.1, 3);
  eScale(k, 0.02, TOP + 0.05, 0.12);
}

function tofu(k: Kit): void {
  const y = TOP + 0.05;
  k.s.box(0.52, 0.07, 0.3, -0.02, TOP + 0.035, 0.0, '#4a86c8', { jitter: 0 });
  k.s.box(0.46, 0.006, 0.24, -0.02, TOP + 0.072, 0.0, '#cfe3e8', { jitter: 0 });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
    k.s.box(0.1, 0.07, 0.1, -0.15 + i * 0.105, y + 0.02, -0.06 + j * 0.115, '#f6f1e2', { jitter: 0 });
  }
  k.s.box(0.12, 0.04, 0.1, 0.27, TOP + 0.02, 0.1, '#a9743e', { jitter: 0 });
  k.s.box(0.12, 0.04, 0.1, 0.27, TOP + 0.06, 0.1, '#b9844a', { jitter: 0 });
  k.s.box(0.1, 0.03, 0.14, 0.27, TOP + 0.015, -0.08, '#e8c870', { jitter: 0 });
  // 豆皮 hung from a rod
  for (const x of [-0.3, 0.3]) k.s.rod(x, 0, -0.2, x, 1.4, -0.2, 0.01, VP.bambooDark, { seg: 4, jitter: 0 });
  k.s.rod(-0.31, 1.38, -0.2, 0.31, 1.38, -0.2, 0.01, VP.bambooDark, { seg: 4, jitter: 0, noFooting: true });
  for (let i = 0; i < 5; i++) k.s.box(0.08, 0.3, 0.01, -0.22 + i * 0.11, 1.22, -0.2, i % 2 ? '#e8c870' : '#dfba5a', { jitter: 0, noFooting: true });
  // the soy-milk bucket and a ladle
  const bucket = k.at(0.38, 0, 0.3);
  bucket.s.cyl(0.1, 0.26, 0, 0, 0, C.enamelWhite, { seg: 9, rTop: 0.11, jitter: 0 });
  bucket.s.cyl(0.1, 0.01, 0, 0.255, 0, '#f2e8c8', { seg: 9, jitter: 0 });
  bucket.s.rod(0.04, 0.3, 0, 0.12, 0.36, 0.02, 0.008, '#8a5a3c', { seg: 3, jitter: 0, noFooting: true });
  bucket.c.box(0.22, 0.28, 0.22, 0, 0.14, 0);
  eScale(k, -0.25, TOP + 0.05, 0.19);
}

function dried(k: Kit): void {
  const y = TOP + 0.05;
  // 菜脯 in glass jars with brass lids
  for (let i = 0; i < 3; i++) {
    const x = -0.22 + i * 0.12;
    k.s.cyl(0.055, 0.15, x, y - 0.025, -0.02, '#cfe0d8', { seg: 8, jitter: 0 });
    k.s.cyl(0.05, 0.12, x, y - 0.01, -0.02, '#c98a3a', { seg: 8, jitter: 0 });
    k.s.cyl(0.058, 0.02, x, y + 0.125, -0.02, C.brass, { seg: 8, jitter: 0 });
  }
  // 橄榄 in a pottery jar, 老香黄 in a small dark pot
  for (let i = 0; i < 2; i++) {
    const x = 0.17 + i * 0.12;
    k.s.cyl(0.065, 0.16, x, y - 0.02, 0, '#8a5a3a', { seg: 8, rTop: 0.045, jitter: 0 });
    k.s.cyl(0.05, 0.02, x, y + 0.14, 0, '#5a3a24', { seg: 8, jitter: 0 });
  }
  k.s.cyl(0.05, 0.09, 0.28, y - 0.02, 0.12, '#3c2a22', { seg: 8, rTop: 0.04, jitter: 0 });
  // a shallow basket of 菜脯 strips and olives
  k.s.cyl(0.13, 0.05, -0.1, y - 0.02, 0.15, VP.bamboo, { seg: 9, rTop: 0.14, jitter: 0 });
  for (let i = 0; i < 8; i++) k.s.box(0.012, 0.012, 0.09, -0.15 + (i % 4) * 0.03, y + 0.04 + (i > 3 ? 0.01 : 0), 0.13 + (i > 3 ? 0.03 : 0), '#c9a66b', { jitter: 0, rot: [0, i * 0.7, 0] });
  for (let i = 0; i < 7; i++) k.s.ball(0.016, -0.04 + (i % 3) * 0.02, y + 0.05, 0.12 + Math.floor(i / 3) * 0.02, '#8a9a4a', { detail: 0, jitter: 0 });
  // bags of dried shrimp, mushrooms and seaweed hanging from a rod
  for (const x of [-0.3, 0.3]) k.s.rod(x, 0, -0.2, x, 1.5, -0.2, 0.01, VP.bambooDark, { seg: 4, jitter: 0 });
  k.s.rod(-0.31, 1.48, -0.2, 0.31, 1.48, -0.2, 0.01, VP.bambooDark, { seg: 4, jitter: 0, noFooting: true });
  const bagColors = ['#e8b88a', '#4a3a2e', '#2f4a3a', '#d8a45e', '#f2e8d0', '#7a4a3a'];
  for (let i = 0; i < 6; i++) {
    k.s.octa(0.06, -0.25 + i * 0.1, 1.38 - (i % 2) * 0.05, -0.19, bagColors[i], { scale: [0.8, 1.1, 0.35], jitter: 0, noFooting: true });
  }
  // a string of dried fish
  for (let i = 0; i < 3; i++) k.s.ball(0.035, 0, 1.2 - i * 0.07, -0.19, '#b8aa90', { detail: 0, scale: [0.5, 1.5, 0.35], jitter: 0, noFooting: true });
  eScale(k, 0.2, y - 0.02, 0.17);
}

/** 鱼饭 in round bamboo baskets (cold-cooked fish laid out), plus fish on ice and a foam box. */
function fishStall(k: Kit): void {
  const y = TOP;
  const fishAt = (kk: Kit, x: number, yy: number, z: number, yaw: number, color: string, back: string, len = 1) => {
    kk.s.ball(0.045 * len, x, yy, z, color, { detail: 0, scale: [2.2, 0.55, 0.8], rot: [0, yaw, 0], jitter: 0 });
    kk.s.ball(0.038 * len, x, yy + 0.012, z, back, { detail: 0, scale: [2.0, 0.35, 0.55], rot: [0, yaw, 0], jitter: 0 });
    kk.s.octa(0.022 * len, x - Math.cos(yaw) * 0.1 * len, yy, z + Math.sin(yaw) * 0.1 * len, color, { scale: [0.4, 0.2, 1], rot: [0, yaw, 0], jitter: 0 });
  };
  // 鱼饭: two round bamboo baskets with cooked fish in neat rings, a cloth over half of one
  for (const [bx, kind] of [[-0.2, 0], [0.02, 1]] as const) {
    k.s.cyl(0.115, 0.06, bx, y, -0.02, VP.bamboo, { seg: 10, rTop: 0.13, jitter: 0 });
    k.s.cyl(0.125, 0.014, bx, y + 0.055, -0.02, VP.bambooDark, { seg: 10, jitter: 0 });
    k.s.cyl(0.108, 0.006, bx, y + 0.062, -0.02, '#d8c8a4', { seg: 10, jitter: 0 });
    const n = kind ? 5 : 6;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2;
      fishAt(k, bx + Math.cos(a) * 0.065, y + 0.085, -0.02 + Math.sin(a) * 0.065, -a + Math.PI / 2, i % 2 ? '#d8c8a4' : '#cdb89a', '#8a9aa0', 0.9);
    }
    if (kind) k.s.box(0.15, 0.012, 0.11, bx - 0.05, y + 0.12, -0.02, '#f4efe2', { jitter: 0, rot: [0, 0, 0.25] });
  }
  // fish on ice in a foam box with silver and yellow croaker
  k.s.box(0.3, 0.1, 0.26, 0.28, y + 0.05, 0.0, FOAM, { jitter: 0 });
  k.s.box(0.26, 0.012, 0.22, 0.28, y + 0.105, 0.0, '#e8f2f4', { jitter: 0 });
  for (let i = 0; i < 6; i++) k.s.ball(0.025, 0.2 + (i % 3) * 0.06, y + 0.12, -0.06 + Math.floor(i / 3) * 0.12, '#f4fbfc', { detail: 0, jitter: 0 });
  for (let i = 0; i < 5; i++) fishAt(k, 0.2 + (i % 3) * 0.075, y + 0.14, -0.07 + Math.floor(i / 3) * 0.12, 0.3 * (i % 2 ? 1 : -1), i === 2 ? '#e0b24a' : '#b9c6cc', '#6a7a86', 0.85);
  eScale(k, -0.1, y + 0.0, 0.19);
  // the floor: a foam box of fish and a blue basin with a live one, a stack of baskets
  const f = k.at(-0.2, 0, 0.37);
  f.s.box(0.28, 0.14, 0.2, 0, 0.07, 0, FOAM, { jitter: 0 });
  for (let i = 0; i < 4; i++) fishAt(f, -0.08 + i * 0.055, 0.17, 0, 0.1 * i, i % 2 ? '#b9c6cc' : '#aab8c0', '#5a6a76', 0.6);
  const b2 = k.at(0.22, 0, 0.36);
  b2.s.cyl(0.14, 0.12, 0, 0, 0, BLUE_BASIN, { seg: 10, rTop: 0.17, jitter: 0 });
  b2.s.cyl(0.15, 0.004, 0, 0.1, 0, '#7fb8c4', { seg: 10, jitter: 0 });
  fishAt(b2, 0.0, 0.105, 0, 0.8, '#6a7a86', '#46525c', 0.8);
}

/** Shrimp and crab in red basins, bubbled by an air pump. */
function shrimpStall(k: Kit): void {
  const basin = (kk: Kit, x: number, y: number, z: number, r: number, color: string) => {
    kk.s.cyl(r, 0.11, x, y, z, color, { seg: 10, rTop: r * 1.18, jitter: 0, noFooting: true });
    kk.s.cyl(r * 1.2, 0.015, x, y + 0.1, z, shade(color, -0.12), { seg: 10, jitter: 0, noFooting: true });
    kk.s.cyl(r * 1.1, 0.004, x, y + 0.085, z, '#7fb8c4', { seg: 10, jitter: 0, noFooting: true });
  };
  basin(k, -0.17, TOP, 0.02, 0.1, RED_BASIN);
  basin(k, 0.1, TOP, 0.02, 0.1, RED_BASIN);
  // prawns, curled and pale grey-pink, resting in the first basin
  for (let i = 0; i < 9; i++) {
    const a = i * 0.9;
    k.s.octa(0.026, -0.17 + Math.cos(a) * 0.05 * (i % 2 + 0.3), TOP + 0.092, 0.02 + Math.sin(a) * 0.05 * (i % 2 + 0.3), i % 3 ? '#c9a894' : '#e0bba6', { scale: [1.8, 0.45, 0.7], rot: [0, a, 0], jitter: 0 });
  }
  // crabs, tied with red cord, in the second
  for (let i = 0; i < 5; i++) {
    const a = i * 1.3, cx = 0.1 + Math.cos(a) * 0.045, cz = 0.02 + Math.sin(a) * 0.045;
    k.s.ball(0.032, cx, TOP + 0.1, cz, '#b34a3a', { detail: 0, scale: [1.1, 0.5, 0.85], rot: [0, a, 0], jitter: 0 });
    k.s.octa(0.016, cx + 0.03, TOP + 0.105, cz + 0.02, '#c85a40', { scale: [1, 0.5, 0.8], jitter: 0 });
    k.s.octa(0.016, cx - 0.03, TOP + 0.105, cz + 0.02, '#c85a40', { scale: [1, 0.5, 0.8], jitter: 0 });
  }
  // the air pump (氧气泵) and its two tubes with a rising chain of bubbles
  k.s.box(0.09, 0.055, 0.07, -0.03, TOP + 0.03, 0.2, C.enamelWhite, { jitter: 0 });
  k.d.box(0.012, 0.012, 0.004, -0.05, TOP + 0.04, 0.237, '#7fe08a', { glow: GLOW.shopLights, jitter: 0 });
  k.s.cable(-0.04, TOP + 0.05, 0.2, -0.15, TOP + 0.095, 0.05, 0.05, 0.006, '#3a3a44', 4);
  k.s.cable(-0.02, TOP + 0.05, 0.2, 0.09, TOP + 0.095, 0.05, 0.05, 0.006, '#3a3a44', 4);
  for (let i = 0; i < 4; i++) {
    k.f.ball(0.008, -0.16 + i * 0.01, TOP + 0.13 + i * 0.025, 0.04, '#f4fbfc', { detail: 0, sway: 0.3, swayHeight: 0.4 });
    k.f.ball(0.008, 0.11 - i * 0.01, TOP + 0.13 + i * 0.025, 0.04, '#f4fbfc', { detail: 0, sway: 0.3, swayHeight: 0.4 });
  }
  // a big blue basin on the floor with oysters-on-ice style shells, and a red one with clams
  const f = k.at(0.2, 0, 0.36);
  basin(f, 0, 0, 0, 0.15, BLUE_BASIN);
  for (let i = 0; i < 7; i++) f.s.ball(0.03, Math.cos(i) * 0.07, 0.095, Math.sin(i) * 0.07, i % 2 ? '#8a7a6a' : '#a8987e', { detail: 0, scale: [1, 0.5, 0.8], jitter: 0 });
  const g = k.at(-0.22, 0, 0.35);
  basin(g, 0, 0, 0, 0.12, RED_BASIN);
  steelyard(k, -0.05, 1.4, 0.25);
}

/** 咸菜 and 菜脯 in plastic trays, with the pickling vats (酸咸菜缸) on the floor. */
function pickleStall(k: Kit): void {
  for (const [x, z, color, w] of [[-0.14, 0.0, '#c9a66b', 0.2], [0.12, 0.0, '#9a9a3a', 0.2]] as const) {
    k.s.cyl(0.11, 0.05, x, TOP, z, '#e0d8c4', { seg: 9, rTop: 0.12, jitter: 0 });
    for (let i = 0; i < 6; i++) k.s.ball(0.045, x + (i % 3 - 1) * 0.045, TOP + 0.07 + (i > 2 ? 0.02 : 0), z + (i > 2 ? 0.03 : -0.03), color, { detail: 0, scale: [1.2, 0.7, 1], rot: [0, i, 0], jitter: 0 });
    void w;
  }
  k.s.cyl(0.06, 0.07, 0.0, TOP + 0.05, 0.17, '#2a2a30', { seg: 8, rTop: 0.07, jitter: 0 });
  k.s.ball(0.04, 0.0, TOP + 0.13, 0.17, '#1a1a22', { detail: 0, scale: [1.3, 0.5, 1.3], jitter: 0 });
  // the vats: glazed brown, one with a woven lid and a stone, one open on yellow-green pickled greens
  for (const [x, z, open] of [[-0.12, 0.38, false], [0.2, 0.4, true]] as const) {
    const v = k.at(x, 0, z);
    v.s.cyl(0.19, 0.4, 0, 0, 0, '#6b3f25', { seg: 10, rTop: 0.2, jitter: 0 });
    v.s.cyl(0.17, 0.1, 0, 0.1, 0, '#7a4a2a', { seg: 10, rTop: 0.21, jitter: 0 });
    v.s.cyl(0.2, 0.035, 0, 0.4, 0, '#55321e', { seg: 10, jitter: 0 });
    if (open) {
      v.s.cyl(0.17, 0.004, 0, 0.405, 0, '#8a9a3a', { seg: 10, jitter: 0 });
      for (let i = 0; i < 5; i++) v.s.ball(0.06, Math.cos(i * 1.3) * 0.08, 0.43, Math.sin(i * 1.3) * 0.08, i % 2 ? '#9aa83e' : '#b0b84a', { detail: 0, scale: [1, 0.55, 1], jitter: 0 });
      v.s.rod(0.05, 0.43, 0, 0.2, 0.62, 0.06, 0.009, '#8a5a3c', { seg: 3, jitter: 0, noFooting: true });
      v.s.cyl(0.05, 0.03, 0.2, 0.6, 0.06, '#8a5a3c', { seg: 6, jitter: 0, noFooting: true });
    } else {
      v.s.cyl(0.19, 0.03, 0, 0.405, 0, VP.bambooDark, { seg: 10, rTop: 0.2, jitter: 0 });
      v.s.ball(0.08, 0.02, 0.46, 0, '#8e8b82', { detail: 0, scale: [1, 0.7, 1], jitter: 0 });
    }
    v.c.box(0.4, 0.45, 0.4, 0, 0.22, 0);
  }
  // a ledger tag sign on a stick
  k.s.box(0.22, 0.1, 0.01, -0.22, TOP + 0.14, 0.2, '#f4efe2', { jitter: 0, rot: [-0.3, 0, 0] });
}

/** An umbrella stall on the road shoulder: a woven tarp on the ground, bunches of greens,
 * two plastic stools, a big umbrella leaning over it all. */
function umbrellaStall(k: Kit, color: string, goods: 'greens' | 'oranges', r: () => number): void {
  const stripes = ['#d8423a', '#f4efe2', '#3f7fc4', '#f4efe2'];
  for (let i = 0; i < 8; i++) k.s.box(0.1, 0.014, 0.62, -0.4 + i * 0.1 + 0.05, 0.007, 0.02, stripes[i % 4], { jitter: 0, noFooting: true });
  if (goods === 'greens') {
    for (let i = 0; i < 6; i++) {
      const x = -0.3 + i * 0.12;
      k.s.rod(x, 0.03, -0.08, x + 0.04, 0.06, 0.15, 0.022, '#3f8f4a', { seg: 4, jitter: 0, noFooting: true });
      k.s.ball(0.06, x + 0.04, 0.07, 0.15, i % 2 ? LEAF : LEAF_LIGHT, { detail: 0, scale: [1, 0.6, 1.1], jitter: 0 });
      k.s.ball(0.04, x - 0.01, 0.06, -0.06, '#6aa850', { detail: 0, scale: [1, 0.6, 1], jitter: 0 });
    }
  } else {
    for (const x of [-0.18, 0.18]) {
      k.s.box(0.3, 0.14, 0.24, x, 0.07, 0.0, FOAM, { jitter: 0 });
      for (let i = 0; i < 7; i++) k.s.ball(0.04, x + ((i % 3) - 1) * 0.07, 0.16, (Math.floor(i / 3) - 0.5) * 0.09, '#f08a2a', { detail: 0, jitter: 0 });
    }
  }
  // umbrella
  k.s.rod(-0.45, 0, -0.3, -0.45, 1.85, -0.3, 0.014, C.iron, { seg: 4, jitter: 0 });
  k.s.cone(0.66, 0.26, -0.3, 1.78, -0.2, color, { seg: 8, rot: [0.08, 0, -0.1], jitter: 0, noFooting: true });
  k.s.cone(0.38, 0.1, -0.3, 1.92, -0.2, '#f4efe2', { seg: 8, rot: [0.08, 0, -0.1], jitter: 0, noFooting: true });
  k.s.ball(0.025, -0.33, 2.04, -0.2, C.iron, { detail: 0, jitter: 0 });
  for (const [x, z, c] of [[0.52, -0.08, C.plasticRed], [0.4, 0.2, C.plasticBlue]] as const) {
    const t = k.at(x, 0, z, r() * 2);
    t.s.box(0.28, 0.035, 0.28, 0, 0.28, 0, c, { jitter: 0 });
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) t.s.rod(sx * 0.11, 0.27, sz * 0.11, sx * 0.14, 0, sz * 0.14, 0.011, shade(c, -0.1), { seg: 3, jitter: 0 });
  }
}

export function buildCaishichang(ctx: Ctx): void {
  const { b, ground } = ctx;
  const r = mulberry32(2929);
  const frame = b.place(LAT, LON, 180);
  const Z = 'caishichang';
  const on: Maker = (x, z, yaw = 0) => b.on(frame, x, z, yaw, 0, Z);
  const centre = dir(LAT, LON);
  ground.clear(centre, 3.6);

  // ---- floor: old cast concrete, a rougher strip toward the road, and an earth-and-gravel forecourt
  ground.paved(frame, -HX - 0.55, HX + 0.55, -HZ - 0.15, HZ + 0.1, PAVING.cement, { cell: 0.7, seed: 31, style: { rough: 0.2, halo: 0.2, mottle: 0.5, layer: -1 } });
  ground.paved(frame, -HX - 0.55, HX + 0.55, HZ + 0.1, HZ + 0.5, PAVING.granite, { cell: 0.5, stagger: true, seed: 32, style: { rough: 0.2, halo: 0.1, mottle: 0.4, layer: -1 } });

  // ---- structure: posts, beams, back wall, tiled roof
  const POST = C.concrete;
  for (const x of [-HX, 0, HX]) for (const z of [-HZ + 0.05, HZ]) {
    if (x === 0 && z === HZ) continue; // the entrance stays open
    const k = on(x, z);
    k.s.box(0.11, 2.12, 0.11, 0, 1.06, 0, POST, { jitter: 0 });
    k.s.box(0.15, 0.1, 0.15, 0, 0.05, 0, C.concreteDark, { jitter: 0 });
    k.s.box(0.16, 0.14, 0.16, 0, 2.1, 0, C.concreteDark, { jitter: 0 });
    k.c.box(0.12, 2.1, 0.12, 0, 1.05, 0);
  }
  // beams and tie rods under the roof
  for (const z of [-HZ + 0.05, HZ]) for (const sx of [-1, 1]) {
    const k = on(sx * HX / 2, z);
    k.s.box(HX, 0.1, 0.1, 0, 2.08, 0, C.concreteDark, { jitter: 0, noFooting: true });
  }
  for (const x of [-HX, 0, HX]) on(x, 0).s.box(0.1, 0.1, 2 * HZ - 0.1, 0, 2.08, 0, C.concreteDark, { jitter: 0, noFooting: true });
  // the back wall: concrete skirt, pale green plaster above, a tile line; a gap for light
  for (const sx of [-1, 1]) {
    const k = on(sx * HX / 2, -HZ - 0.04);
    k.s.box(HX + 0.02, 1.05, 0.1, 0, 0.525, 0, C.concrete, { jitter: 0 });
    k.s.box(HX + 0.02, 0.9, 0.08, 0, 1.52, 0, '#cfe0cf', { jitter: 0 });
    k.s.box(HX + 0.02, 0.1, 0.12, 0, 1.0, 0.0, '#5f9fae', { jitter: 0 });
    k.c.box(HX, 2.1, 0.1, 0, 1.05, 0);
  }
  for (const [side, x] of [[-1, -HX - 0.04], [1, HX + 0.04]] as const) {
    const k = on(x, -HZ / 2 + 0.2);
    k.s.box(0.08, 1.0, HZ * 0.9, 0, 0.5, 0, C.concrete, { jitter: 0 });
    k.c.box(0.1, 1.0, HZ * 0.9, 0, 0.5, 0);
    void side;
  }
  // the roof: grey tiles, plus translucent blue sheet strips either side of the ridge
  const roof = on(0, 0);
  tiledRoof(roof, 2 * HX, 2 * HZ + 0.05, 2.15, 0.5, 0, 0, { mosaic: 0, overhang: 0.28, ribStep: 0.2 });
  for (const s of [-1, 1]) {
    roof.s.box(0.6, 0.012, 0.6, s * 0.5, 2.15 + 0.5 * 0.5 + 0.1, s * 0.35, '#a9cde8', { jitter: 0, noFooting: true, rot: [s * 0.45, 0, 0] });
  }

  // ---- light: bulbs and tubes under the beams
  for (const [x, z] of [[-0.9, -0.5], [0, -0.5], [0.9, -0.5], [-0.9, 0.55], [0, 0.55], [0.9, 0.55]] as const) {
    const k = on(x, z);
    k.s.rod(0, 2.08, 0, 0, 1.98, 0, 0.005, CS.lacquer, { seg: 3, jitter: 0, noFooting: true });
    k.d.ball(0.04, 0, 1.94, 0, '#fff0b8', { glow: GLOW.lamps, detail: 0, jitter: 0 });
  }
  for (const x of [-0.6, 0.6]) {
    const k = on(x, 0);
    k.d.box(0.5, 0.025, 0.04, 0, 1.97, 0, '#f4fff0', { glow: GLOW.shopLights, jitter: 0 });
  }

  // ---- back row: vegetables, pork, 粿, tofu, dried goods (5 stalls of 0.6)
  const backZ = -HZ + 0.52;
  const back: [number, string, (k: Kit) => void, string][] = [
    [-1.2, '蔬菜', k => vegetables(k, r), '#2e7d5b'],
    [-0.6, '猪肉', pork, '#a8302c'],
    [0, '粿品', k => kueh(k, TOP + 0.02), '#c8402f'],
    [0.6, '豆腐', tofu, '#3f6fa8'],
    [1.2, '干货', dried, '#6b4a35'],
  ];
  for (const [x, name, fill, board] of back) {
    const k = on(x, backZ);
    counter(k, 0.6);
    fill(k);
    // the name board on the wall behind
    const wall = on(x, -HZ + 0.05);
    wall.s.box(0.5, 0.2, 0.03, 0, 1.58, 0.03, board, { jitter: 0 });
    sign(wall, name, 0.44, 0.15, 0, 1.58, 0.055, { bg: board, fg: '#f4efe2', font: 'hei', weight: 800, border: '#f4efe2' });
  }
  // ---- island: fish (鱼饭), shrimp & crab, pickles
  const IZ = 0.5;
  const island: [number, string, (k: Kit) => void, string][] = [
    [-0.64, '鱼饭', fishStall, '#2f6f9e'],
    [0, '虾蟹', shrimpStall, '#c8402f'],
    [0.64, '咸菜', pickleStall, '#6b4a35'],
  ];
  for (const [x, name, fill, board] of island) {
    const k = on(x, IZ);
    counter(k, 0.62, 0.38);
    fill(k);
    // an A-frame sign on the seller side of the counter
    const s = k.at(0, TOP + 0.05, -0.15, 0, -0.35);
    s.s.box(0.34, 0.15, 0.02, 0, 0.1, 0, board, { jitter: 0 });
    sign(s, name, 0.3, 0.12, 0, 0.1, 0.012, { bg: board, fg: '#f4efe2', font: 'hei', weight: 800, border: '#f4efe2' });
  }
  // ---- drain down the aisle, wet patches on the floor
  for (let i = 0; i < 5; i++) {
    const x = -1.5 + i * 0.6 + 0.3;
    const k = on(x, 0.02);
    k.s.box(0.6, 0.016, 0.1, 0, 0.008, 0, '#454a52', { jitter: 0 });
    for (let j = 0; j < 4; j++) k.s.box(0.015, 0.02, 0.1, -0.22 + j * 0.15, 0.012, 0, '#6a7078', { jitter: 0 });
  }
  const drainOut = on(-HX - 0.2, 0.02);
  drainOut.s.box(0.35, 0.016, 0.1, 0, 0.008, 0, '#454a52', { jitter: 0 });
  for (const [x, z, w, d] of [[-0.64, 0.95, 0.5, 0.5], [0.05, 0.9, 0.55, 0.45], [0.7, 0.9, 0.45, 0.4], [-0.9, 0.12, 0.4, 0.26], [0.3, -0.12, 0.4, 0.24], [-0.3, -0.12, 0.34, 0.2], [0.95, -0.12, 0.3, 0.2], [-0.45, 0.2, 0.2, 0.16]] as const) {
    const k = on(x, z, r() * 3);
    k.s.ball(0.5, 0, 0.012, 0, '#9c9d94', { detail: 0, scale: [w, 0.025, d], jitter: 0, noFooting: true });
  }
  // fish scales and leaf scraps on the floor: little bright specks
  for (let i = 0; i < 14; i++) {
    const k = on((r() - 0.5) * 2.4, 0.2 + r() * 0.8, r() * 6);
    k.s.box(0.05, 0.006, 0.03, 0, 0.012, 0, i % 3 ? '#a4c8a0' : '#d9dadb', { jitter: 0, noFooting: true });
  }
  // a hose and a bucket by the fish
  const bucket = on(-1.05, 0.32);
  bucket.s.cyl(0.1, 0.22, 0, 0, 0, C.plasticRed, { seg: 8, rTop: 0.12, jitter: 0 });
  bucket.c.box(0.22, 0.22, 0.22, 0, 0.11, 0);

  // ---- people: sellers behind their counters, shoppers in the aisle
  const stand = (x: number, z: number, yaw: number, o: PersonOptions) => person(on(x, z, yaw), o);
  stand(-0.975, -HZ + 0.18, 0, { shirt: '#6aa88a', apron: '#e8e4d4', hat: 'bun', hair: '#8a8780', skin: SKIN[2], arms: 'front' });
  stand(-0.325, -HZ + 0.18, 0, { shirt: '#f2f2ee', apron: '#c94b45', hat: 'cap', skin: SKIN[1], arms: 'chop', s: 1.04 });
  stand(0.325, -HZ + 0.18, 0, { shirt: '#e8a29a', apron: '#f4efe2', hat: 'bun', hair: '#3a2e2a', skin: SKIN[0], arms: 'front' });
  stand(0.975, -HZ + 0.18, 0, { shirt: '#7f8fa8', apron: '#d9d4c4', hat: 'none', skin: SKIN[3], arms: 'front', s: 1.02 });
  stand(-0.64, IZ - 0.35, 0, { shirt: '#3f7fc4', apron: '#e8e4d4', hat: 'cap', skin: SKIN[1], arms: 'front' });
  stand(0, IZ - 0.35, 0, { shirt: '#d9d4c4', apron: '#2f6f9e', hat: 'none', skin: SKIN[0], arms: 'front' });
  stand(0.64, IZ - 0.35, 0, { shirt: '#9a7a5a', apron: '#d8c8a4', hat: 'bun', hair: '#a7a39c', skin: SKIN[2], arms: 'front' });
  // 阿嬷 with her bamboo basket and red bag, and a boy (阿弟) carrying the bag
  stand(0.42, IZ + 0.62, Math.PI * 0.95, { shirt: '#c28a8a', pants: '#3a3a44', hat: 'bun', hair: '#d8d4cc', skin: SKIN[2], basket: true, arms: 'front', s: 0.93 });
  stand(0.18, IZ + 0.6, Math.PI * 0.9, { shirt: '#4c8fd1', pants: '#3a4a62', hair: '#2b2420', skin: SKIN[0], bag: true, arms: 'down', s: 0.7 });
  stand(-0.45, IZ + 0.65, Math.PI * 1.1, { shirt: '#5a6a4a', pants: '#4a4a52', hat: 'cap', skin: SKIN[3], arms: 'front', s: 1.05 });

  // ---- east end (toward the temple): live poultry in bamboo cages, an old man in a straw hat
  const e1 = on(-HX - 0.4, -0.5);
  cage(e1, 0.16, 0.34, 'hens', 1);
  cage(e1.at(0, 0.0, 0.38), 0.15, 0.32, 'hen', 2);
  const e2 = on(-HX - 0.45, -0.05, 0.5);
  cage(e2, 0.2, 0.46, 'goose', 3);
  cage(on(-HX - 0.15, -0.8), 0.15, 0.3, 'hens', 4);
  stand(-HX - 0.78, -0.3, Math.PI * 0.5, { shirt: '#8a6a4a', pants: '#3a3a44', hat: 'straw', skin: SKIN[3], arms: 'front' });
  // ---- west end: parked scooter and a motorbike with its red crate
  scooter(on(HX + 0.38, 0.55, 1.2), C.plasticBlue);
  motorbike(on(HX + 0.45, -0.55, 0.2), '#2f6a4a');

  // ---- on the road shoulder: umbrella stalls with their sellers
  umbrellaStall(on(-0.55, HZ + 0.52, 0), '#d9533f', 'greens', r);
  stand(-0.3, HZ + 0.22, 0, { shirt: '#d8a45e', pants: '#3a3a44', hat: 'straw', skin: SKIN[2], arms: 'front', s: 0.95 });
  umbrellaStall(on(0.7, HZ + 0.5, 0), '#3f7fc4', 'oranges', r);
  stand(0.95, HZ + 0.25, 0, { shirt: '#e8e4d4', pants: '#4a5568', hat: 'none', skin: SKIN[1], arms: 'front' });

  // ---- the name board over the front, price tags on sticks, stacked baskets, a cat under the fish
  const fascia = on(0, HZ + 0.02);
  fascia.s.box(1.5, 0.26, 0.04, 0, 1.86, 0, CS.doorRed, { jitter: 0, noFooting: true });
  fascia.s.box(1.56, 0.03, 0.06, 0, 2.0, 0, CS.gold, { jitter: 0, noFooting: true });
  fascia.s.box(1.56, 0.03, 0.06, 0, 1.72, 0, CS.gold, { jitter: 0, noFooting: true });
  sign(fascia, '菜市场', 1.4, 0.2, 0, 1.86, 0.025, { bg: CS.doorRed, fg: CS.goldBright, font: 'kai', weight: 900 });
  for (const x of [-0.7, 0.7]) fascia.s.rod(x, 2.08, 0, x, 2.0, 0, 0.006, CS.lacquer, { seg: 3, jitter: 0, noFooting: true });
  const tags: [number, string, string][] = [[-1.2, '芥蓝 6元', '#f4efe2'], [-0.6, '五花 22元', '#f4efe2'], [0, '红桃粿 3元', '#f4efe2'], [0.6, '豆腐 2元', '#f4efe2'], [1.2, '菜脯 8元', '#f4efe2']];
  for (const [x, text] of tags) {
    const t = on(x + 0.2, backZ + 0.2);
    t.s.rod(0, TOP, 0, 0, TOP + 0.2, 0, 0.005, '#8a5a3c', { seg: 3, jitter: 0, noFooting: true });
    t.s.box(0.17, 0.07, 0.008, 0, TOP + 0.2, 0, '#f4efe2', { jitter: 0, noFooting: true });
    sign(t, text, 0.16, 0.06, 0, TOP + 0.2, 0.006, { bg: '#f4efe2', fg: '#a8302c', font: 'hei', weight: 800 });
  }
  for (const [x, z, c] of [[-HX + 0.08, -HZ + 0.15, C.plasticRed], [HX - 0.08, -HZ + 0.15, C.plasticBlue]] as const) {
    const k = on(x, z, r() * 0.4);
    for (let i = 0; i < 4; i++) {
      k.s.box(0.3, 0.13, 0.22, (i % 2) * 0.02, 0.065 + i * 0.13, 0, shade(c, i % 2 ? 0.05 : -0.05), { jitter: 0, noFooting: i > 0 });
      k.s.box(0.26, 0.012, 0.18, (i % 2) * 0.02, 0.13 + i * 0.13, 0, shade(c, -0.3), { jitter: 0, noFooting: true });
    }
    k.c.box(0.3, 0.52, 0.22, 0, 0.26, 0);
  }
  const cat = on(-0.5, IZ + 0.62, 0.4);
  cat.s.ball(0.07, 0, 0.09, 0, '#d9a05a', { detail: 0, scale: [1.4, 0.95, 0.9], jitter: 0 });
  cat.s.ball(0.05, 0.1, 0.15, 0, '#d9a05a', { detail: 0, jitter: 0 });
  for (const z of [-0.025, 0.025]) cat.s.octa(0.016, 0.1, 0.205, z, '#c68a44', { scale: [0.6, 1.2, 0.5], jitter: 0 });
  cat.s.rod(-0.09, 0.07, 0, -0.17, 0.02, 0.07, 0.014, '#d9a05a', { seg: 3, jitter: 0, noFooting: true });
  // two more shoppers by the entrance
  stand(-0.15, IZ + 0.62, Math.PI * 0.85, { shirt: '#e0a62e', pants: '#4a5568', hat: 'bun', hair: '#2b2420', skin: SKIN[1], bag: true, arms: 'down', s: 0.96 });

  // spot: the aisle, facing the road
  b.spots.market = on(0, 0.05).anchor(0, 0, 0, 0, 1);
  void shade;
}
