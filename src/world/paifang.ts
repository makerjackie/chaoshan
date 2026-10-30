import type { Ctx, Kit } from './context';
import { GLOW } from './materials';
import { CS, lantern, paifang as archway } from './cskit';
import { subDir } from './layout';
import { glowLantern, lowShop, teapot, type LowShopOptions } from './town-kit';
import { shade } from './kit';

/** 牌坊街, the archway street (like Chaozhou's old city): a granite-slab street running
 * south-west to north-east with three stone memorial archways across it and low
 * Chaoshan shopfronts on both sides selling paper-cuts, painted lanterns, red clay
 * teapots, gold-lacquer carvings and dancong tea.
 * Frame: origin at lat 28.5, lon 82, +Z along the street toward the north-east. */

const HALF = 1.75;
const ARCHES: [number, string][] = [[-2.6, '状元及第'], [0, '圣旨'], [2.6, '大宗伯']];

const EAST: (LowShopOptions & { z: number })[] = [
  { z: -3.9, sign: '剪纸', wares: 'papercut', wall: CS.plaster },
  { z: -1.3, sign: '潮州花灯', wares: 'lanterns', wall: '#e4dccb', banner: '元宵灯会' },
  { z: 1.3, sign: '手拉壶', wares: 'teapots', wall: CS.plaster },
  { z: 3.9, sign: '潮绣', wares: 'carving', wall: '#ece4d2' },
];
const WEST: (LowShopOptions & { z: number })[] = [
  { z: -3.9, sign: '木雕', wares: 'carving', wall: '#e8e0cd' },
  { z: -1.3, sign: '单丛茶', wares: 'tea', wall: CS.plaster, banner: '凤凰单丛' },
  { z: 1.3, sign: '剪纸', wares: 'papercut', wall: '#e4dccb' },
  { z: 3.9, sign: '花灯', wares: 'lanterns', wall: CS.plaster },
];

/** A potted kumquat (年桔) with orange fruit, by a shop door. */
function kumquat(k: Kit): void {
  k.s.cyl(0.12, 0.18, 0, 0, 0, '#8f3b2a', { seg: 8, rTop: 0.14 });
  k.f.ball(0.2, 0, 0.42, 0, '#3f7a45', { detail: 1, sway: 0.15, swayHeight: 0.6 });
  for (let i = 0; i < 6; i++) k.d.ball(0.03, Math.cos(i * 1.1) * 0.16, 0.36 + (i % 3) * 0.08, Math.sin(i * 1.1) * 0.16, '#f2a33a', { detail: 0, jitter: 0 });
  k.c.box(0.3, 0.5, 0.3, 0, 0.25, 0);
}

export function buildPaifang(ctx: Ctx): void {
  const { b, ground } = ctx;
  const frame = b.place(31.5, 86, 45);
  ground.paved(frame, -HALF + 0.05, HALF - 0.05, -4.8, 4.8, ['#bdb6a6', '#c8c1b1', '#b2ab9b', '#c3bcab'], { cell: 0.5, lift: 0.025, stagger: true });
  ground.clear(subDir(frame, 0, 0), 6.0);

  for (const [z, text] of ARCHES) {
    const k = b.on(frame, 0, z, 0, 0, 'paifang');
    archway(k, text, { w: 2.9, h: 2.75, bays: 3 });
    // parade lanterns hung from the side bays (dark until the parade)
    for (const s of [-1, 1]) glowLantern(k, s * 0.97, 2.0, 0.18, 0.11, 0.1, GLOW.parade);
  }
  for (const plan of EAST) {
    const k = b.on(frame, HALF, plan.z, -Math.PI / 2, 0, 'paifang');
    lowShop(k, { ...plan, w: 1.55, d: 1.5, h: 1.55 });
  }
  for (const plan of WEST) {
    const k = b.on(frame, -HALF, plan.z, Math.PI / 2, 0, 'paifang');
    lowShop(k, { ...plan, w: 1.55, d: 1.5, h: 1.55 });
  }
  // the gaps between shopfronts: narrow lanes closed with plaster walls and a red lantern
  for (const side of [-1, 1]) for (const [z, w] of [[-2.6, 1.15], [0, 1.08], [2.6, 1.15]] as const) {
    const k = b.on(frame, side * (HALF + 0.75), z, side < 0 ? Math.PI / 2 : -Math.PI / 2, 0, 'paifang');
    k.s.box(w, 1.3, 0.12, 0, 0.65, -0.05, shade(CS.plaster, -0.05), { jitter: 0 });
    k.s.box(w + 0.04, 0.08, 0.2, 0, 1.34, -0.05, CS.tileDark, { jitter: 0 });
    // a round moon window into the lane behind
    k.s.cyl(0.24, 0.136, 0, 0.75, -0.12, '#5f9a7a', { seg: 12, rot: [Math.PI / 2, 0, 0], noFooting: true });
    k.s.cyl(0.28, 0.12, 0, 0.75, -0.115, CS.white, { seg: 12, rot: [Math.PI / 2, 0, 0], noFooting: true });
    k.c.box(w, 1.3, 0.2, 0, 0.65, -0.05);
  }
  // potted kumquats and a teapot seller's low table on the street
  for (const [x, z] of [[1.35, -2.6 + 0.95], [-1.35, 0.95], [1.35, 2.6 + 0.95]]) kumquat(b.on(frame, x, z, 0, 0, 'paifang'));
  const t = b.on(frame, -1.25, -0.9, 0.3, 0, 'paifang');
  t.s.box(0.5, 0.35, 0.34, 0, 0.175, 0, CS.timber, { jitter: 0 });
  for (let i = 0; i < 3; i++) teapot(t, -0.16 + i * 0.16, 0.36, (i % 2) * 0.06 - 0.03, 0.045);
  t.c.box(0.5, 0.4, 0.34, 0, 0.2, 0);
  // red lanterns at the two street ends, always lit at night
  for (const z of [-4.6, 4.6]) for (const s of [-1, 1]) {
    const k = b.on(frame, s * 1.45, z, 0, 0, 'paifang');
    k.s.cyl(0.04, 2.1, 0, 0, 0, CS.timber, { seg: 5 });
    k.s.box(0.04, 0.04, 0.4, 0, 2.05, 0, CS.timber, { jitter: 0, rot: [0, 0, 0] });
    lantern(k, 0, 2.03, 0.18, 0.13);
    k.c.box(0.1, 2.1, 0.1, 0, 1.05, 0);
  }
  b.spots.st_paifang = b.on(frame, 0, -3.05, 0, 0, 'paifang').anchor(0, 0, 0, 0, -1);
}
