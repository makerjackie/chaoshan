import { Vector3 } from 'three';
import type { Ctx, Kit } from './context';
import { frameRoot, Part } from './context';
import { shade } from './kit';
import { C } from './palette';
import { GLOW } from './materials';
import { sign } from './signs';
import { bicycle, chestFreezer, mazha, publicPhone, ring } from './props90';
import { awningOn } from './buildings';
import { subDir, groundAt } from './layout';
import { addHalo } from './halos';

/** The shop corner east of the yard: 小卖部 with the outdoor chest freezer and the
 * public phone, the long bike shed (the shuttlecock is stuck on its roof), and the
 * bike repair stall. Frame: origin at lat 6, lon 57, +Z west (toward the yard),
 * +X south. */

function shopHouse(k: Kit): void {
  const w = 3.2, d = 2.2, h = 2.0, P = 0.18;
  k.s.block(-w / 2 - 0.04, -0.5, -d / 2 - 0.04, w / 2 + 0.04, P, d / 2 + 0.04, C.concrete, { jitter: 0.02 });
  k.s.box(w, h, d, 0, P + h / 2, 0, C.limewash, { jitter: 0.015 });
  // white tiles below the counter window, brick sides
  k.s.box(w + 0.01, 0.75, 0.02, 0, P + 0.375, d / 2 + 0.005, '#e9eef0', { jitter: 0 });
  for (let i = 0; i < 9; i++) k.d.box(0.01, 0.74, 0.024, -w / 2 + 0.35 * (i + 0.6), P + 0.375, d / 2 + 0.006, '#c8d0d4', { jitter: 0 });
  for (const s of [-1, 1]) k.s.box(0.02, h, d, s * (w / 2 + 0.005), P + h / 2, 0, C.redBrick, { jitter: 0.02 });
  // flat roof with a lip, a few bricks and a tire up there
  k.s.box(w + 0.3, 0.14, d + 0.3, 0, P + h + 0.07, 0, C.concreteDark, { jitter: 0 });
  k.s.box(w + 0.3, 0.12, 0.08, 0, P + h + 0.2, d / 2 + 0.11, shade(C.concreteDark, -0.05), { jitter: 0 });
  ring(k.at(0.9, P + h + 0.2, -0.3, 0, -Math.PI / 2), 0, 0, 0, 0.2, 0.05, C.coalBlack, 10);
  // the counter window: sliding glass, shelves and hanging snack strips inside
  const front = k.at(0, 0, d / 2);
  front.s.frame(1.7, 0.95, 0.08, 0.06, -0.55, P + 1.27, -0.02, C.ironBlue);
  front.d.box(1.6, 0.85, 0.02, -0.55, P + 1.27, 0.012, '#3a4256', { glow: GLOW.windows, jitter: 0 });
  for (let i = 0; i < 4; i++) {
    const colors = ['#f2c14a', '#e0524a', '#4c8fd1', '#f08a3c', '#7bc46a'];
    for (let j = 0; j < 5; j++) front.d.box(0.08, 0.12, 0.012, -1.2 + i * 0.13 + 0.02, P + 1.6 - j * 0.14, 0.03, colors[(i + j) % colors.length], { jitter: 0.03 });
  }
  for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) front.d.cyl(0.035, 0.16, -0.65 + i * 0.12, P + 0.95 + j * 0.24, 0.035, ['#e8e2d0', '#c94b45', '#f2c14a', '#8fc3d6'][(i + j) % 4], { seg: 6, jitter: 0.03 });
  front.s.box(1.8, 0.06, 0.32, -0.55, P + 0.78, 0.12, C.woodLight, { jitter: 0 });
  // the door (a bead curtain over the doorway)
  front.d.box(0.72, 1.45, 0.02, 0.95, P + 0.73, 0.012, '#262433', { jitter: 0 });
  for (let i = 0; i < 9; i++) front.s.box(0.02, 1.35, 0.02, 0.66 + i * 0.072, P + 0.78, 0.04, ['#e0524a', '#f2c14a', '#4c8fd1'][i % 3], { jitter: 0 });
  front.s.frame(0.82, 1.55, 0.06, 0.05, 0.95, P + 0.775, -0.02, C.ironBlue);
  // signboard
  // the signboard stands on the roof edge, above the awning
  const SY = P + h + 0.42;
  for (const x of [-1.1, 1.1]) front.s.box(0.06, 0.4, 0.06, x, P + h + 0.05, -0.08, C.ironLight, { jitter: 0 });
  front.s.box(w - 0.1, 0.56, 0.08, 0, SY, -0.02, '#b63a30', { jitter: 0 });
  front.s.frame(w - 0.02, 0.64, 0.06, 0.05, 0, SY, -0.05, C.enamelWhite);
  sign(front, '小卖部', 1.6, 0.46, 0, SY, 0.025, { bg: '#b63a30', fg: '#fff3c4', font: 'kai', weight: 900 });
  sign(front, '烟酒糖茶', 0.55, 0.44, -1.2, SY, 0.025, { bg: '#b63a30', fg: '#fff3c4', font: 'hei', weight: 600 });
  sign(front, '冷饮', 0.42, 0.42, 1.25, SY, 0.025, { bg: '#2f6fa8', fg: '#ffffff', font: 'hei', weight: 800 });
  // awning over the counter and freezer
  awningOn(front, -0.3, P + 1.85, 2.6, [C.awningRed, C.awningWhite], 0.9, 0.3);
  // a bare bulb under the awning
  front.d.ball(0.06, -0.3, P + 1.6, 0.45, C.glassWarm, { glow: GLOW.lamps, detail: 0, jitter: 0 });
  addHalo(front.p(-0.3, P + 1.6, 0.45), 0.7, GLOW.lamps);
  // steps
  front.s.box(1.0, 0.12, 0.6, 0.95, 0.06, 0.3, C.concrete, { jitter: 0.02 });
  front.c.box(1.0, 0.12, 0.6, 0.95, 0.06, 0.3);
  k.c.block(-w / 2 - 0.04, -0.5, -d / 2 - 0.04, w / 2 + 0.04, P + h + 0.75, d / 2 + 0.04);
}

function bikeShed(ctx: Ctx, k: Kit, offset: Vector3): void {
  const len = 4.6, depth = 1.6, h = 1.85;
  for (let i = 0; i <= 4; i++) {
    const z = -len / 2 + len * i / 4;
    for (const x of [-depth / 2, depth / 2]) {
      k.s.box(0.08, x < 0 ? h + 0.15 : h, 0.08, x, (x < 0 ? h + 0.15 : h) / 2, z, C.ironGreen, { jitter: 0 });
      k.c.box(0.1, h, 0.1, x, h / 2, z);
    }
  }
  // corrugated roof, sloping toward the front (+X)
  const slope = Math.atan2(0.15, depth);
  k.s.box(depth + 0.4, 0.05, len + 0.3, 0, h + 0.1, 0, '#8fa3a8', { rot: [0, 0, -slope], jitter: 0 });
  for (let i = 0; i < 14; i++) k.s.box(depth + 0.42, 0.03, 0.05, 0, h + 0.135, -len / 2 + 0.05 + i * (len + 0.2) / 14, shade('#8fa3a8', -0.12), { rot: [0, 0, -slope], jitter: 0 });
  k.c.box(depth + 0.4, 0.1, len + 0.3, 0, h + 0.1, 0);
  // back wall of the shed: half brick
  k.s.box(0.12, 0.9, len, -depth / 2 - 0.06, 0.45, 0, C.redBrick, { jitter: 0.02 });
  k.c.box(0.12, 0.9, len, -depth / 2 - 0.06, 0.45, 0);
  const colors = [C.coal, C.ironGreen, '#7a2f2f', C.coal, C.ironBlue];
  colors.forEach((color, i) => bicycle(k.down(-0.1, -len / 2 + 0.55 + i * 0.85, Math.PI / 2 + (i % 2 ? 0.08 : -0.06)), color, { basket: i === 2, collide: false }));
  k.c.box(depth - 0.2, 0.9, len - 0.3, -0.1, 0.45, 0);
  sign(k, '车棚', 0.5, 0.2, depth / 2 + 0.05, h - 0.12, 1.0, { bg: C.limewash, fg: '#3a4256', font: 'hei', weight: 700 }, Math.PI / 2);
  // the shuttlecock stuck on the roof, near the front edge
  const root = frameRoot(ctx, k.frame);
  const shuttle = new Part(ctx, root, k.frame, offset, 41);
  const sk = shuttle.kit.at(0.55, h + 0.2, 1.1);
  sk.s.cyl(0.05, 0.05, 0, 0, 0, '#e0524a', { seg: 8 });
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    sk.s.rod(0, 0.04, 0, Math.cos(a) * 0.09, 0.2, Math.sin(a) * 0.09, 0.012, i % 2 ? '#f6d36a' : '#5cb0e0', { seg: 3, jitter: 0 });
  }
  sk.d.ball(0.05, 0, 0.12, 0, '#f0d48a', { glow: GLOW.hint, detail: 0, jitter: 0 });
  shuttle.mount();
  ctx.b.onEvent('shuttle:down', () => { shuttle.group.visible = false; });
  ctx.b.spots.shuttle = k.anchor(0.55, h + 0.2, 1.1);
  ctx.b.spots.stack = k.anchor(1.55, 0, 1.15, -1, 0);
}

function repairStall(k: Kit): void {
  // umbrella, a toolbox stand, an inner tube in a basin of water, a pump
  k.s.cyl(0.025, 1.8, 0, 0, 0, C.woodDark, { seg: 4 });
  k.s.cone(0.78, 0.42, 0, 1.75, 0, '#3e6a8f', { seg: 8 });
  k.s.cone(0.8, 0.02, 0, 1.73, 0, '#e8c547', { seg: 8 });
  k.s.box(0.7, 0.55, 0.4, 0.5, 0.275, -0.3, '#6a4c38', { jitter: 0.02 });
  for (let i = 0; i < 5; i++) k.s.box(0.06, 0.04, 0.2, 0.3 + i * 0.1, 0.57, -0.3, i % 2 ? C.ironLight : C.red, { jitter: 0.05 });
  k.c.box(0.7, 0.6, 0.4, 0.5, 0.3, -0.3);
  k.s.cyl(0.3, 0.18, -0.5, 0, 0.3, C.enamelWhite, { seg: 10, rTop: 0.36 });
  k.d.cyl(0.33, 0.01, -0.5, 0.16, 0.3, '#7fc0d0', { seg: 10, jitter: 0 });
  ring(k.at(-0.5, 0.2, 0.3, 0, 0.4), 0, 0, 0, 0.24, 0.035, C.coalBlack, 10);
  k.s.cyl(0.03, 0.6, -0.95, 0, -0.1, C.awningRed, { seg: 5 });
  k.s.box(0.2, 0.03, 0.06, -0.95, 0.02, -0.1, C.awningRed, { jitter: 0 });
  mazha(k.at(0.0, 0, 0.55));
  sign(k.at(0.0, 0, -0.55), '修车', 0.5, 0.26, 0.5, 0.75, -0.08, { bg: C.limewash, fg: '#b63a30', font: 'kai', worn: true }, Math.PI);
  bicycle(k.at(-0.2, 0, -1.1, 0.2), C.coal, { collide: true });
}

export function buildShop(ctx: Ctx): void {
  const { b, ground } = ctx;
  const frame = b.place(6, 57, 270);
  const k = b.kit(frame, 'shop');
  ground.disc(subDir(frame, 0, 0.6), 4.8, 3.8, '#d8c8a2', { frame, lift: 0.015, segments: 24 });
  ground.paved(frame, -2.2, 1.2, 1.1, 2.0, [C.concrete, shade(C.concrete, -0.04)], { cell: 0.45, lift: 0.03 });
  ground.clear(subDir(frame, 0, -0.4), 4.2);

  const shop = b.on(frame, -0.5, -0.2);
  shopHouse(shop);
  chestFreezer(shop.down(-1.0, 1.55, Math.PI));
  publicPhone(shop.down(1.65, 0.0, Math.PI / 2));
  sign(shop.down(1.65, 0.0, Math.PI / 2), '公用电话', 0.5, 0.18, 0, 1.92, 0.04, { bg: '#2f6fa8', fg: '#ffffff', font: 'hei', weight: 700 });
  // crates of soda bottles by the step
  const crate = shop.down(1.8, 1.6);
  crate.s.box(0.4, 0.26, 0.3, 0, 0.13, 0, '#3e6a8f', { jitter: 0.03 });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) crate.s.cyl(0.035, 0.12, -0.15 + i * 0.1, 0.26, -0.1 + j * 0.1, '#8fd0a8', { seg: 5, jitter: 0.03 });
  crate.c.box(0.4, 0.3, 0.3, 0, 0.15, 0);

  b.spots.popsicle = shop.anchor(-1.0, 0, 2.35, 0, -1);
  b.spots.phone = shop.anchor(2.25, 0, 0.0, -1, 0);
  b.npcs.aunt = shop.anchor(-0.6, 0.18, 0.75, 0, 1);
  // daqiang sits on the steps with his cards
  b.npcs.daqiang = shop.anchor(0.45, 0, 1.95, 0, 1);

  bikeShed(ctx, b.on(frame, -4.6, 0.2), new Vector3());
  b.npcs.niuniu = b.on(frame, -2.5, 2.5).anchor(0, 0, 0, -0.4, -1);

  const stall = b.on(frame, 3.0, 1.2, 0.3);
  repairStall(stall);
  b.npcs.repairman = stall.anchor(-0.25, 0, -0.45, 0, -1);

  // daqiang and niuniu's homes: a single-storey row behind the shop
  const row = b.on(frame, 1.0, -3.3);
  row.s.block(-2.6, -0.5, -0.9, 2.6, 0.12, 0.9, C.concrete, { jitter: 0.02 });
  row.s.box(5.2, 1.7, 1.8, 0, 0.97, 0, C.redBrick, { jitter: 0.02 });
  row.s.gable(5.5, 0.7, 2.2, 0, 1.82, 0, '#6d7177', { rot: [0, Math.PI / 2, 0] });
  row.c.block(-2.6, -0.5, -0.9, 2.6, 2.5, 0.9);
  const rf = row.at(0, 0, 0.9);
  for (const x of [-1.7, 0.9]) {
    rf.d.box(0.6, 1.15, 0.03, x, 0.7, 0.02, '#4f6e8a', { jitter: 0 });
    rf.d.box(0.6, 0.5, 0.03, x + 0.75, 1.05, 0.02, C.glassBlue, { glow: x < 0 ? GLOW.homeDaqiang : GLOW.homeNiuniu, jitter: 0 });
    rf.s.frame(0.7, 0.6, 0.05, 0.04, x + 0.75, 1.05, 0.0, C.enamelWhite);
    // red spring couplets faded by the summer
    rf.s.box(0.08, 0.8, 0.01, x - 0.38, 0.75, 0.035, '#c9655a', { jitter: 0 });
    rf.s.box(0.08, 0.8, 0.01, x + 0.38, 0.75, 0.035, '#c9655a', { jitter: 0 });
  }
  b.paths.home_daqiang = [groundAt(subDir(frame, 1.0 - 1.7 + 0.0, -3.3 + 1.4), 0)];
  b.paths.home_niuniu = [groundAt(subDir(frame, 1.0 + 0.9, -3.3 + 1.4), 0)];
}
