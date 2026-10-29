import type { Kit } from './context';
import { CS } from './cskit';
import { shade, type ColorLike } from './kit';
import { C } from './palette';
import { VP } from './village-props';
import { GLOW } from './materials';

/** Everyday props of a Teochew village yard: the underbone motorbike, foam planting
 * boxes, a leftover brick stack, a sand pile, a roof solar heater, a bamboo chicken
 * coop, plastic stools, the 天地父母 incense shelf, the electric-scooter charging
 * corner and a bundle of firewood. Every builder works in a local frame: origin on
 * the ground, +Y up, +Z front. `k.s` draws, `k.f` sways, `k.g` is ground litter,
 * `k.c` collides. Sizes are metres (a grown-up is about 1.6 tall). */

const TIRE = '#26262c';
const CHROME = '#b7bcc4';
const SOIL = '#5d4330';
const BRONZE = '#8a6a2e';

/** 弯梁摩托车：潮汕农村最常见的代步车，后架绑一只红塑料筐 / a parked underbone motorbike with a red crate. */
export function motorbike(k: Kit, color: ColorLike = '#b8322e'): void {
  // parked on the side stand, leaning away from the wall a little
  const b = k.at(0, 0.01, 0, 0, 0, 0.08);
  for (const z of [0.68, -0.66]) {
    b.s.barrelX(0.26, 0.1, 0, 0.27, z, TIRE, { seg: 10, jitter: 0 });
    b.s.barrelX(0.15, 0.11, 0, 0.27, z, CHROME, { seg: 8, jitter: 0 });
  }
  // forks, steering head, handlebar, two mirrors
  for (const x of [-0.045, 0.045]) b.s.rod(x, 0.27, 0.68, x * 0.6, 0.78, 0.52, 0.016, CHROME, { seg: 4, jitter: 0 });
  b.s.rod(0, 0.6, 0.55, 0, 0.93, 0.45, 0.022, CHROME, { seg: 4, jitter: 0 });
  b.s.rod(-0.27, 0.96, 0.43, 0.27, 0.96, 0.43, 0.016, CHROME, { seg: 4, jitter: 0 });
  for (const s of [-1, 1]) {
    b.s.rod(s * 0.2, 0.96, 0.43, s * 0.27, 1.08, 0.45, 0.008, CHROME, { seg: 3, jitter: 0 });
    b.s.octa(0.035, s * 0.28, 1.09, 0.46, CHROME, { scale: [1, 0.8, 0.25], jitter: 0 });
  }
  b.s.octa(0.06, 0, 0.82, 0.56, C.chalk, { scale: [1, 0.85, 0.55], jitter: 0 });
  // the curved underbone body, seat and rear cowl
  b.s.box(0.3, 0.34, 0.08, 0, 0.6, 0.51, color, { rot: [0.22, 0, 0], jitter: 0 });
  b.s.box(0.2, 0.12, 0.55, 0, 0.4, 0.08, color, { jitter: 0 });
  b.s.box(0.3, 0.26, 0.5, 0, 0.52, -0.38, color, { jitter: 0 });
  b.s.box(0.29, 0.08, 0.55, 0, 0.71, -0.32, '#2a2a30', { rot: [-0.04, 0, 0], jitter: 0 });
  b.s.rod(0, 0.3, -0.64, 0, 0.4, -0.15, 0.02, C.iron, { seg: 4, jitter: 0 });
  b.s.barrelZ(0.035, 0.44, 0.13, 0.26, -0.32, CHROME, { seg: 5, jitter: 0 });
  b.s.rod(0.11, 0.26, -0.32, 0.29, -0.03, -0.18, 0.011, C.iron, { seg: 3, jitter: 0 });
  // rear rack and the red plastic crate tied on it
  b.s.box(0.34, 0.03, 0.28, 0, 0.75, -0.64, CHROME, { jitter: 0 });
  b.s.box(0.34, 0.2, 0.3, 0, 0.87, -0.64, C.plasticRed, { jitter: 0 });
  b.s.box(0.28, 0.02, 0.24, 0, 0.965, -0.64, shade(C.plasticRed, -0.35), { jitter: 0 });
  k.c.box(0.7, 1.05, 1.9, 0, 0.52, 0);
}

/** 泡沫箱菜圃：门口墙脚一排便丽龙箱，种葱、蒜苗或青菜，边角磕破一点 / a row of foam planting boxes with scallions. */
export function foamBoxes(k: Kit, r: () => number, count = 3): void {
  const w = 0.5, h = 0.25, d = 0.35, boxes = Math.max(1, count);
  for (let i = 0; i < boxes; i++) {
    const x = (i - (boxes - 1) / 2) * 0.62;
    const foam = shade(C.enamelWhite, (r() - 0.5) * 0.08);
    k.s.box(w, h, d, x, h / 2, 0, foam, { jitter: 0.01 });
    k.s.box(w + 0.02, 0.035, d + 0.02, x, h - 0.01, 0, shade(foam, -0.04), { jitter: 0 });
    k.s.box(w - 0.08, 0.03, d - 0.08, x, h - 0.015, 0, SOIL, { jitter: 0.02 });
    if (r() < 0.55) {
      // a chipped corner: a dark little box standing in for the missing foam
      const s = r() < 0.5 ? -1 : 1;
      k.s.box(0.09, 0.05, 0.09, x + s * (w / 2 - 0.04), h + 0.005, -d / 2 + 0.05, '#6b5a48', { jitter: 0.03 });
    }
    // scallion / garlic shoots: cheap single-triangle blades
    const greens = [VP.leaf, C.leafMid, C.leafLight];
    const n = 5 + Math.floor(r() * 3);
    for (let j = 0; j < n; j++) {
      const a = r() * Math.PI * 2, rad = r() * 0.16;
      k.f.blade(0.035, 0.18 + r() * 0.22, x + Math.cos(a) * rad, h, Math.sin(a) * rad * 0.7, greens[j % greens.length],
        { rot: [(r() - 0.5) * 0.3, a, 0], sway: 0.8, swayHeight: 0.5, jitter: 0.04 });
    }
  }
}

/** 剩砖垛：木托盘上码三四层红砖，顶层少几块，旁边两块散砖 / a pallet of leftover red bricks, top layer short. */
export function brickStack(k: Kit, r: () => number): void {
  k.s.box(0.78, 0.05, 0.58, 0, 0.075, 0, VP.wood, { jitter: 0.02 });
  for (const z of [-0.2, 0.2]) k.s.box(0.78, 0.05, 0.07, 0, 0.025, z, shade(VP.wood, -0.18), { jitter: 0 });
  const bw = 0.3, bh = 0.075, bd = 0.15;
  for (let l = 0; l < 4; l++) {
    // the top course is half missing (盖房剩下的，随手一摞)
    for (let i = 0; i < 4; i++) {
      if (l === 3 && i > 1) continue;
      const x = (i % 2 ? 0.16 : -0.16) + (r() - 0.5) * 0.012;
      const z = (i < 2 ? -0.085 : 0.085) + (r() - 0.5) * 0.012;
      const y = 0.1 + bh / 2 + l * (bh + 0.006);
      k.s.box(bw, bh, bd, x, y, z, (i + l) % 2 ? C.redBrick : C.redBrickDark, { rot: [0, (r() - 0.5) * 0.08, 0], jitter: 0.02 });
    }
  }
  for (let i = 0; i < 2; i++) {
    k.s.box(bw, bh, bd, 0.56 + i * 0.12, bh / 2, 0.26 - i * 0.2, i ? C.redBrickLight : C.redBrick, { rot: [0, 0.5 + i * 0.8, 0], jitter: 0.03 });
  }
  k.c.box(0.9, 0.55, 0.66, 0, 0.27, 0);
}

/** 黄沙堆和铁锹：建房用剩的黄沙，旁边一袋水泥 / a flattened sand pile, leaning shovel and a cement bag. */
export function sandPile(k: Kit, r: () => number): void {
  const sand = '#d9b46a';
  k.s.cone(0.7, 0.46, 0, 0, 0, sand, { seg: 8, jitter: 0.06 });
  k.s.cone(0.38, 0.24, -0.2, 0.01, 0.12, shade(sand, -0.06), { seg: 6, jitter: 0.05 });
  // a couple of damp lumps at the foot
  for (let i = 0; i < 3; i++) {
    const a = r() * Math.PI * 2, d = 0.72 + r() * 0.16;
    k.s.octa(0.07 + r() * 0.04, Math.cos(a) * d, 0.02, Math.sin(a) * d, shade(sand, -0.04), { scale: [1.3, 0.55, 1], jitter: 0.02 });
  }
  // shovel stuck in the pile: wooden shaft, grey blade, T grip
  k.s.rod(0.05, 0.06, 0.62, -0.04, 0.95, 0.22, 0.018, VP.wood, { seg: 4, jitter: 0 });
  k.s.box(0.2, 0.03, 0.24, 0.07, 0.1, 0.55, C.ironLight, { rot: [0.3, 0.3, 0.15], jitter: 0 });
  k.s.box(0.14, 0.03, 0.035, -0.04, 0.96, 0.22, VP.wood, { rot: [0, 0.2, 0.1], jitter: 0 });
  // cement bag slumped beside it
  k.s.box(0.5, 0.17, 0.32, -0.78, 0.085, 0.18, '#b5b0a4', { rot: [0, 0.35, 0], jitter: 0.03 });
  k.s.box(0.42, 0.025, 0.24, -0.78, 0.18, 0.18, shade('#b5b0a4', -0.12), { rot: [0, 0.35, 0], jitter: 0 });
}

/** 屋顶太阳能热水器：倾斜的深蓝真空管排、白保温水箱和铁支架，约 1.6 宽 / a roof solar water heater, eight vacuum tubes under a white tank. */
export function solarHeater(k: Kit): void {
  const tilt = 0.6, tubes = 8, tubeLen = 1.15, lowY = 0.3, lowZ = 0.52;
  // two runners, back legs, front legs and the two sloping side rails
  for (const x of [-0.62, 0.62]) k.s.box(0.06, 0.05, 0.95, x, 0.025, 0.1, C.iron, { jitter: 0 });
  for (const x of [-0.62, 0.62]) {
    k.s.rod(x, 0, -0.32, x, 1.28, -0.32, 0.022, C.ironLight, { seg: 3, jitter: 0 });
    k.s.rod(x, 0, lowZ, x, lowY, lowZ, 0.02, C.ironLight, { seg: 3, jitter: 0 });
    k.s.rod(x, lowY, lowZ, x, 1.26, -0.3, 0.02, C.ironLight, { seg: 3, jitter: 0 });
  }
  k.s.box(1.6, 0.06, 0.08, 0, 1.2, -0.26, C.ironLight, { jitter: 0 });
  // the white insulated tank across the top
  k.s.barrelX(0.16, 1.6, 0, 1.34, -0.24, '#eeeadf', { seg: 8, jitter: 0 });
  // eight dark-blue vacuum tubes, low edge toward +Z
  for (let i = 0; i < tubes; i++) {
    const x = (i - (tubes - 1) / 2) * 0.17;
    k.s.cyl(0.034, tubeLen, x, lowY, lowZ, '#26334a', { seg: 5, rTop: 0.028, rot: [-tilt, 0, 0], jitter: 0 });
  }
  // bottom manifold and two risers to the tank
  k.s.rod(-0.68, lowY, lowZ, 0.68, lowY, lowZ, 0.022, C.ironLight, { seg: 4, jitter: 0 });
  for (const s of [-1, 1]) k.s.rod(s * 0.68, lowY, lowZ, s * 0.52, 1.28, -0.24, 0.012, C.ironLight, { seg: 3, jitter: 0 });
}

/** 竹编鸡罩：八根竹条拼的穹顶，罩着一只棕色母鸡，地上撒几粒米 / a bamboo chicken coop dome over a brown hen, with a little rice. */
export function chickenCoop(k: Kit, r: () => number): void {
  const R = 0.55, midR = 0.4, midY = 0.32, H = 0.62;
  // eight ribs, each bent in two straight bamboo pieces, and one hoop at the shoulder
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    k.s.rod(Math.cos(a) * R, 0.01, Math.sin(a) * R, Math.cos(a) * midR, midY, Math.sin(a) * midR, 0.012, VP.bambooDark, { seg: 3, jitter: 0 });
    k.s.rod(Math.cos(a) * midR, midY, Math.sin(a) * midR, 0, H, 0, 0.011, VP.bamboo, { seg: 3, jitter: 0 });
  }
  for (let i = 0; i < 6; i++) {
    const a0 = i / 6 * Math.PI * 2, a1 = (i + 1) / 6 * Math.PI * 2;
    k.s.rod(Math.cos(a0) * midR, midY, Math.sin(a0) * midR, Math.cos(a1) * midR, midY, Math.sin(a1) * midR, 0.008, VP.bamboo, { seg: 3, jitter: 0 });
  }
  // the hen: body, head, beak, comb, tail, legs
  const hen = k.at(0.06, 0, 0.04, -0.5);
  hen.s.ball(0.19, 0, 0.22, 0, '#9a6a3f', { detail: 0, scale: [1.2, 0.95, 1.05], jitter: 0 });
  hen.s.ball(0.085, 0.2, 0.4, 0, '#b78552', { detail: 0, jitter: 0 });
  hen.s.cone(0.024, 0.06, 0.28, 0.4, 0, '#e0a62e', { seg: 3, rot: [0, 0, -Math.PI / 2], jitter: 0 });
  hen.s.octa(0.033, 0.19, 0.49, 0, CS.red, { scale: [1.2, 0.9, 0.5], jitter: 0 });
  hen.s.blade(0.1, 0.18, -0.16, 0.22, 0, shade('#9a6a3f', -0.12), { rot: [0, 0, 0.9], jitter: 0 });
  hen.s.blade(0.09, 0.15, -0.18, 0.2, 0.03, '#8a5a35', { rot: [0.2, 0, 1.1], jitter: 0 });
  for (const z of [-0.05, 0.05]) hen.s.rod(0.02, 0, z, 0.02, 0.07, z, 0.006, '#c99a4a', { seg: 3, jitter: 0 });
  // a few grains of rice on the ground
  for (let i = 0; i < 4; i++) {
    const a = r() * Math.PI * 2, d = 0.18 + r() * 0.32;
    k.g.box(0.028, 0.006, 0.02, Math.cos(a) * d, 0.008, Math.sin(a) * d, '#f4ead0', { rot: [0, r() * 3, 0], jitter: 0 });
  }
}

/** 塑料凳：三四个红或蓝塑料凳叠在一起，旁边再放一只 / a stack of three or four plastic stools with one set apart. */
export function plasticStools(k: Kit, r: () => number): void {
  const color = r() < 0.65 ? C.plasticRed : C.plasticBlue;
  const n = 3 + (r() < 0.5 ? 1 : 0);
  for (let i = 0; i < n; i++) {
    const stool = k.at(0, 0, 0, (r() - 0.5) * 0.5);
    const y = 0.3 + i * 0.13;
    stool.s.box(0.3, 0.04, 0.3, 0, y, 0, shade(color, (i % 2 ? 0.05 : -0.03)), { jitter: 0 });
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
      stool.s.rod(sx * 0.12, y - 0.02, sz * 0.12, sx * 0.155, i === 0 ? 0 : y - 0.14, sz * 0.155, 0.012, shade(color, -0.1), { seg: 3, jitter: 0 });
    }
  }
  // the odd one out, ready for someone to sit on
  const one = k.at(0.46, 0, 0.3, r() * 2);
  one.s.box(0.3, 0.04, 0.3, 0, 0.3, 0, shade(color, 0.04), { jitter: 0 });
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    one.s.rod(sx * 0.12, 0.28, sz * 0.12, sx * 0.155, 0, sz * 0.155, 0.012, shade(color, -0.1), { seg: 3, jitter: 0 });
  }
}

/** 天地父母香炉台：贴墙的红木小台，台面红纸，一个香炉插三根香，背后一块红牌 / a wall-side 天地父母 incense shelf with three sticks. */
export function wallIncense(k: Kit): void {
  const top = 1.0, w = 0.56;
  // z = 0 is the wall; the shelf reaches 0.25 out to +Z
  k.s.box(w, 0.05, 0.25, 0, top, 0.125, CS.doorRed, { jitter: 0 });
  k.s.box(w * 0.82, 0.006, 0.18, 0, top + 0.028, 0.13, CS.couplet, { jitter: 0 });
  k.s.box(w, 0.18, 0.03, 0, top - 0.1, 0.015, shade(CS.doorRed, -0.12), { jitter: 0 });
  for (const s of [-1, 1]) k.s.rod(s * 0.24, 0.72, 0.02, s * 0.24, top - 0.02, 0.23, 0.016, CS.doorRed, { seg: 3, jitter: 0 });
  // red paper plaque with a gold border, high on the wall
  k.s.box(0.34, 0.4, 0.01, 0, top + 0.36, 0.005, CS.gold, { jitter: 0 });
  k.s.box(0.28, 0.34, 0.012, 0, top + 0.36, 0.01, CS.couplet, { jitter: 0 });
  // censer and three incense sticks with red tips
  k.s.cyl(0.065, 0.075, 0, top + 0.025, 0.14, BRONZE, { seg: 6, rTop: 0.08, jitter: 0 });
  k.s.cyl(0.078, 0.015, 0, top + 0.1, 0.14, shade(BRONZE, -0.15), { seg: 6, jitter: 0 });
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.028;
    k.s.rod(x, top + 0.09, 0.14, x * 1.2, top + 0.38, 0.145, 0.004, '#8a5a3a', { seg: 3, jitter: 0 });
    k.d.octa(0.012, x * 1.2, top + 0.385, 0.145, '#e04a3a', { jitter: 0 });
  }
}

/** 电动踏板车：比摩托车小，有前挡风和脚踏板，充电角用 / a small electric scooter with a front shield and footboard. */
export function scooter(k: Kit, color: ColorLike = C.plasticBlue): void {
  const b = k.at(0, 0.015, 0, 0, 0, 0.03);
  for (const z of [0.58, -0.52]) {
    b.s.barrelX(0.21, 0.08, 0, 0.22, z, TIRE, { seg: 10, jitter: 0 });
    b.s.barrelX(0.12, 0.09, 0, 0.22, z, CHROME, { seg: 8, jitter: 0 });
  }
  // fork, steering column, handlebar, mirrors
  for (const x of [-0.04, 0.04]) b.s.rod(x, 0.22, 0.58, x * 0.75, 0.62, 0.46, 0.014, CHROME, { seg: 4, jitter: 0 });
  b.s.rod(0, 0.5, 0.48, 0, 0.76, 0.4, 0.02, CHROME, { seg: 4, jitter: 0 });
  b.s.rod(-0.24, 0.78, 0.4, 0.24, 0.78, 0.4, 0.015, CHROME, { seg: 4, jitter: 0 });
  for (const s of [-1, 1]) {
    b.s.rod(s * 0.19, 0.78, 0.4, s * 0.25, 0.9, 0.42, 0.007, CHROME, { seg: 3, jitter: 0 });
    b.s.octa(0.03, s * 0.26, 0.91, 0.43, CHROME, { scale: [1, 0.8, 0.25], jitter: 0 });
  }
  b.s.octa(0.05, 0, 0.72, 0.5, C.chalk, { scale: [1, 0.85, 0.55], jitter: 0 });
  // footboard, front shield, front mudguard, rear body and seat
  b.s.box(0.36, 0.05, 0.55, 0, 0.25, 0.1, color, { jitter: 0 });
  b.s.box(0.36, 0.5, 0.06, 0, 0.5, 0.47, color, { rot: [0.2, 0, 0], jitter: 0 });
  b.s.box(0.13, 0.04, 0.32, 0, 0.42, 0.58, shade(color, -0.1), { jitter: 0 });
  b.s.box(0.3, 0.22, 0.45, 0, 0.42, -0.38, color, { jitter: 0 });
  b.s.box(0.3, 0.07, 0.42, 0, 0.565, -0.36, '#2a2a30', { jitter: 0 });
  b.s.rod(0, 0.25, -0.5, 0, 0.4, -0.15, 0.014, C.iron, { seg: 4, jitter: 0 });
  b.s.rod(0.1, 0.22, -0.34, 0.24, 0.02, -0.2, 0.01, C.iron, { seg: 3, jitter: 0 });
}

/** 电动车充电角：踏板车靠墙停好，墙上一个充电器，电线垂下来插着 / a scooter charging corner against the wall. */
export function mopedRack(k: Kit): void {
  // nose along the wall: turn the scooter so it parks parallel to it
  scooter(k.at(0.08, 0, 0.62, Math.PI / 2), C.plasticBlue);
  k.s.box(0.2, 0.26, 0.09, -0.5, 1.0, 0.045, C.enamelWhite, { jitter: 0 });
  k.d.octa(0.018, -0.45, 1.08, 0.1, C.plasticRed, { jitter: 0 });
  k.s.cable(-0.5, 0.88, 0.1, -0.42, 0.45, 0.6, 0.12, 0.009, C.coal, 3);
}

/** 墙角柴火：两捆柴叠在墙边，一把竹扫帚靠着，散几根树枝 / two tied bundles of firewood and a bamboo broom leaning on the wall. */
export function firewoodBundle(k: Kit, r: () => number): void {
  // one bundle: five logs with two rope bands
  const bundle = (kit: Kit, lift: number): void => {
    const len = 0.58 + r() * 0.12;
    const spots: [number, number][] = [[-0.09, 0.045], [0, 0.045], [0.09, 0.045], [-0.045, 0.125], [0.045, 0.125]];
    const tones = [VP.wood, shade(VP.wood, -0.12), C.woodDark, VP.wood, shade(VP.wood, 0.08)];
    for (let i = 0; i < spots.length; i++) {
      const [z, dy] = spots[i];
      kit.s.cyl(0.042, len, -len / 2, lift + dy, z, tones[i], { rot: [0, 0, -Math.PI / 2], seg: 4, jitter: 0.04 });
    }
    for (const x of [-len * 0.28, len * 0.28]) kit.s.box(0.035, 0.2, 0.22, x, lift + 0.085, 0, C.rope, { jitter: 0 });
  };
  bundle(k.at(0, 0, 0.2, 0, 0, 0.02), 0);
  bundle(k.at(0.03, 0.15, 0.2, 0.12, 0, -0.02), 0);
  // the broom leaning back against the wall
  const broom = k.at(-0.52, 0, 0.16, 0.15, 0, -0.14);
  broom.s.rod(0.03, 0.24, 0.02, 0.13, 1.28, 0.02, 0.012, VP.bamboo, { seg: 3, jitter: 0 });
  broom.s.box(0.16, 0.26, 0.06, 0.03, 0.13, 0.02, '#c9a860', { rot: [0.08, 0, 0.2], jitter: 0.04 });
  broom.s.box(0.17, 0.03, 0.07, 0.03, 0.26, 0.02, C.rope, { jitter: 0 });
  for (let i = 0; i < 4; i++) {
    broom.f.blade(0.03, 0.18 + r() * 0.06, 0.03 + (i - 1.5) * 0.035, 0.01, 0.02 + (i % 2) * 0.02, '#c9a860',
      { rot: [0.2, (i - 1.5) * 0.3, (i - 1.5) * 0.15], sway: 0.1, swayHeight: 0.3, jitter: 0.04 });
  }
  // a few loose twigs
  for (let i = 0; i < 2; i++) k.g.box(0.18, 0.015, 0.022, 0.34 + i * 0.1, 0.015, 0.38 - i * 0.08, VP.wood, { rot: [0, 0.7 + i, 0.04], jitter: 0 });
}

/** 拜老爷桌: on parade day every household sets a table at its door for the gods passing by —
 * a red cloth with a gold band, two red candles, a censer of incense, a pyramid of oranges
 * (柑, luck), red peach kueh, a whole boiled chicken, a slab of pork, three cups of tea. */
export function offeringTable(k: Kit, r: () => number): void {
  const h = 0.62, w = 0.9, d = 0.55;
  k.s.box(w, 0.05, d, 0, h, 0, '#8a5a3a', { jitter: 0 });
  for (const [x, z] of [[-0.4, -0.23], [0.4, -0.23], [-0.4, 0.23], [0.4, 0.23]]) k.s.box(0.05, h, 0.05, x, h / 2, z, '#6e4630', { jitter: 0 });
  // the red table cloth hanging in front, a gold band near its top
  k.s.box(w + 0.02, 0.5, 0.012, 0, h - 0.24, d / 2 + 0.01, CS.red, { jitter: 0 });
  k.d.box(w + 0.025, 0.06, 0.014, 0, h - 0.06, d / 2 + 0.012, CS.gold, { jitter: 0 });
  k.d.box(0.22, 0.22, 0.015, 0, h - 0.3, d / 2 + 0.015, CS.gold, { rot: [0, 0, Math.PI / 4], jitter: 0 });
  const top = h + 0.025;
  // candles at the back corners and the censer between them
  for (const s of [-1, 1]) {
    k.s.cyl(0.03, 0.22, s * 0.34, top, -0.18, CS.red, { seg: 6, jitter: 0, noFooting: true });
    k.d.cone(0.022, 0.06, s * 0.34, top + 0.22, -0.18, '#ffd27a', { seg: 4, glow: GLOW.temple, jitter: 0 });
  }
  k.s.cyl(0.08, 0.09, 0, top, -0.18, '#8a6a2e', { seg: 6, rTop: 0.09, jitter: 0, noFooting: true });
  for (let i = 0; i < 3; i++) k.s.rod((i - 1) * 0.03, top + 0.08, -0.18, (i - 1) * 0.04, top + 0.34, -0.2, 0.005, '#8a5a3a', { seg: 3, jitter: 0 });
  // oranges stacked on a plate
  k.s.cyl(0.13, 0.015, -0.22, top, 0.05, '#f2efe6', { seg: 8, jitter: 0, noFooting: true });
  for (const [x, y, z] of [[-0.27, 0.05, 0.02], [-0.17, 0.05, 0.02], [-0.22, 0.05, 0.11], [-0.22, 0.05, -0.04], [-0.22, 0.13, 0.03]]) k.s.ball(0.05, x, top + y, z, '#f09a2a', { detail: 0, jitter: 0 });
  // red peach kueh on a plate
  k.s.cyl(0.12, 0.015, 0.2, top, 0.08, '#f2efe6', { seg: 8, jitter: 0, noFooting: true });
  for (let i = 0; i < 3; i++) k.s.ball(0.05, 0.16 + (i % 2) * 0.08, top + 0.04, 0.04 + i * 0.04, '#e0607a', { detail: 0, scale: [1, 0.6, 1.25], jitter: 0 });
  // the chicken and the pork on a red tray
  k.s.box(0.3, 0.02, 0.2, 0.02, top + 0.01, -0.02, CS.red, { jitter: 0 });
  k.s.ball(0.09, -0.02, top + 0.08, -0.02, '#e3b766', { detail: 0, scale: [1.2, 0.8, 0.9], jitter: 0 });
  k.s.ball(0.035, 0.08, top + 0.14, -0.02, '#e3b766', { detail: 0, jitter: 0 });
  k.s.box(0.12, 0.06, 0.08, 0.1, top + 0.05, 0.05, '#e8c8a8', { jitter: 0 });
  k.d.box(0.12, 0.012, 0.08, 0.1, top + 0.085, 0.05, '#d89a78', { jitter: 0 });
  // three cups of tea in front
  for (let i = 0; i < 3; i++) k.s.cyl(0.022, 0.035, (i - 1) * 0.08, top, 0.2, '#f2efe6', { seg: 6, rTop: 0.028, jitter: 0, noFooting: true });
  if (r() < 0.5) firecrackerHeap(k, r);
  k.c.box(w, h + 0.1, d, 0, (h + 0.1) / 2, 0);
}

/** A little heap of spent firecracker paper by the table. */
function firecrackerHeap(k: Kit, r: () => number): void {
  for (let i = 0; i < 14; i++) k.g.box(0.06, 0.008, 0.03, 0.55 + (r() - 0.5) * 0.5, 0.005, 0.35 + (r() - 0.5) * 0.4, r() > 0.3 ? '#d6382e' : '#e8b24a', { rot: [0, r() * 3, 0], jitter: 0 });
}

/** 白鹭: a little egret standing in the paddies — white body, S-necked, black bill and legs. */
export function egret(k: Kit, r: () => number): void {
  const s = 0.85 + r() * 0.3, lean = (r() - 0.5) * 0.4;
  const b = k.at(0, 0, 0, lean);
  b.s.ball(0.07 * s, 0, 0.3 * s, 0, '#f6f4ee', { detail: 0, scale: [0.75, 0.8, 1.5], jitter: 0 });
  b.s.cone(0.04 * s, 0.14 * s, 0, 0.3 * s, -0.12 * s, '#eeebe2', { seg: 4, rot: [-1.9, 0, 0], jitter: 0 });
  // the neck: down-forward, then up to the head (or folded when resting)
  const up = r() < 0.6;
  const nx = 0.07 * s, ny = up ? 0.46 * s : 0.38 * s;
  b.s.rod(0, 0.33 * s, 0.07 * s, 0, ny - 0.06 * s, nx, 0.016 * s, '#f6f4ee', { seg: 4, jitter: 0 });
  b.s.ball(0.03 * s, 0, ny, nx + 0.01 * s, '#f6f4ee', { detail: 0, scale: [0.8, 0.9, 1.2], jitter: 0 });
  b.s.cone(0.012 * s, 0.1 * s, 0, ny, nx + 0.08 * s, '#2a2a2a', { seg: 3, rot: [Math.PI / 2 + 0.15, 0, 0], jitter: 0 });
  for (const x of [-0.025, 0.025]) b.s.rod(x * s, 0, 0, x * s, 0.26 * s, 0, 0.007 * s, '#2a2a2a', { seg: 3, jitter: 0, noFooting: true });
}

/** 食糜: supper on a round table in the yard — a clay pot of rice porridge, braised goose,
 * a radish omelette (菜脯卵), fish balls, greens, bowls and chopsticks for the family, and a
 * bare bulb hung over it. Shown from dusk, when the mothers call the kids home. */
export function supperTable(k: Kit): void {
  const h = 0.5, R = 0.48;
  k.s.cyl(R, 0.04, 0, h, 0, '#8a5a3a', { seg: 14, noFooting: true });
  k.s.cyl(0.06, h, 0, 0, 0, '#5e3c28', { seg: 6 });
  k.s.cyl(0.24, 0.03, 0, 0, 0, '#5e3c28', { seg: 8 });
  // low stools round it
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2 + 0.3;
    k.s.cyl(0.12, 0.3, Math.cos(a) * 0.72, 0, Math.sin(a) * 0.72, i % 2 ? C.plasticRed : C.plasticBlue, { seg: 6, rTop: 0.13 });
  }
  const top = h + 0.04;
  // the porridge pot in the middle, steam-white rice inside
  k.s.cyl(0.13, 0.13, 0, top, 0, '#6e2c20', { seg: 10, rTop: 0.15, noFooting: true });
  k.s.cyl(0.14, 0.01, 0, top + 0.12, 0, '#f2eee2', { seg: 10, noFooting: true });
  k.d.ball(0.06, 0.02, top + 0.22, 0, '#f8f6f0', { detail: 0, scale: [1, 1.6, 1], jitter: 0 });
  // dishes round the pot
  const dish = (x: number, z: number, food: string, r = 0.1) => {
    k.s.cyl(r, 0.015, x, top, z, '#f2efe6', { seg: 8, noFooting: true });
    k.s.cyl(r * 0.75, 0.025, x, top + 0.015, z, food, { seg: 8, rTop: r * 0.6, noFooting: true });
  };
  dish(0.27, 0.05, '#9a5a2e', 0.12);   // braised goose
  dish(-0.24, 0.14, '#e8b84a');        // radish omelette
  dish(-0.06, -0.28, '#4f8a3f');       // greens
  dish(0.12, 0.27, '#efe6d2', 0.09);   // fish balls
  // bowls and chopsticks at each place
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2 + 0.3, x = Math.cos(a) * 0.38, z = Math.sin(a) * 0.38;
    k.s.cyl(0.045, 0.04, x, top, z, '#f2efe6', { seg: 7, rTop: 0.055, noFooting: true });
    k.s.rod(x + 0.05, top + 0.01, z - 0.05, x + 0.1, top + 0.01, z + 0.08, 0.005, '#c9a46a', { seg: 3, jitter: 0, noFooting: true });
  }
  // the bulb on its wire above
  k.s.rod(0, top + 1.25, 0, 0, top + 0.85, 0, 0.006, '#2a2a2a', { seg: 3, jitter: 0, noFooting: true });
  k.d.ball(0.05, 0, top + 0.82, 0, '#ffe2a0', { glow: GLOW.homePlayer, detail: 0, jitter: 0 });
}
