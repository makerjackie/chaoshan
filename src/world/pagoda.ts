import type { Ctx, Kit } from './context';
import { shade } from './kit';
import { C } from './palette';
import { GLOW } from './materials';
import { addHalo } from './halos';
import { subDir } from './layout';
import { CS } from './cskit';
import { sign } from './signs';

/** 塔: a seven-storey octagonal pagoda on its hill above the river bend — the landmark
 * you see from half the planet. Granite terrace with a balustrade, steps down toward
 * the archway road, the olive seller at their foot with her baskets.
 * Frame: origin at the pagoda's center (lat 50, lon 115), +Z down the steps (south-west). */

const ZONE = 'pagoda';
const BODY = '#ddd2bb', BODY_DARK = '#c9bea4', BRACKET = '#7a5a42';
const STOREYS = 7;
/** Cylinders with 8 segments put a corner on +Z; faces sit at 22.5° + k·45°. */
const FACE = Math.PI / 8;

function storey(k: Kit, r: number, h: number, level: number): void {
  // octagonal body, corner pilasters, a bracket band and the tiled eave skirt
  k.s.cyl(r, h, 0, 0, 0, level % 2 ? BODY : BODY_DARK, { seg: 8, rTop: r * 0.97, jitter: 0, noFooting: true });
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    k.s.box(0.07, h - 0.13, 0.07, Math.sin(a) * r * 0.99, (h - 0.13) / 2, Math.cos(a) * r * 0.99, shade(BODY_DARK, -0.12), { rot: [0, a, 0], jitter: 0, noFooting: true });
  }
  k.s.cyl(r + 0.08, 0.115, 0, h - 0.13, 0, BRACKET, { seg: 8, jitter: 0, noFooting: true });
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8 + FACE / 2;
    k.s.box(0.06, 0.06, 0.16, Math.sin(a) * (r + 0.12), h - 0.04, Math.cos(a) * (r + 0.12), shade(BRACKET, 0.1), { rot: [0, a, 0], jitter: 0, noFooting: true });
  }
  const eave = r + 0.42;
  k.s.cone(eave, 0.32, 0, h - 0.02, 0, CS.tile, { seg: 8 });
  k.s.cyl(eave, 0.066, 0, h - 0.06, 0, CS.tileDark, { seg: 8, jitter: 0, noFooting: true });
  // upturned eave corners, a little bell and a night lamp under each
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const x = Math.sin(a) * (eave + 0.04), z = Math.cos(a) * (eave + 0.04);
    k.s.box(0.08, 0.06, 0.28, x, h + 0.04, z, CS.tileDark, { rot: [-0.55, a, 0], jitter: 0, noFooting: true });
    if (i % 2 === 0) {
      k.s.cyl(0.03, 0.07, x * 0.96, h - 0.2, z * 0.96, CS.gold, { seg: 5, rTop: 0.012, jitter: 0, noFooting: true });
      k.d.ball(0.045, x * 0.9, h - 0.14, z * 0.9, '#ffe2a0', { glow: GLOW.pagoda, detail: 0, jitter: 0 });
    }
  }
  // arched niches on four faces, alternating with each storey; little windows on the others
  for (let i = 0; i < 4; i++) {
    const a = FACE + (i * 2 + (level % 2)) * Math.PI / 4;
    const d = r * Math.cos(FACE) + 0.005;
    const x = Math.sin(a) * d, z = Math.cos(a) * d;
    k.d.box(r * 0.42, h * 0.5, 0.04, x, h * 0.42, z, '#3a3030', { rot: [0, a, 0], glow: level < 2 ? GLOW.pagoda : GLOW.none, jitter: 0, noFooting: true });
    k.s.ball(r * 0.21, x, h * 0.67, z, '#3a3030', { detail: 0, scale: [1, 0.8, 0.2], rot: [0, a, 0], jitter: 0 });
    k.s.box(r * 0.55, 0.05, 0.08, x, h * 0.16, z, CS.granite, { rot: [0, a, 0], jitter: 0, noFooting: true });
  }
}

export function buildPagoda(ctx: Ctx): void {
  const { b, ground } = ctx;
  const frame = b.place(50, 115, 227);
  const k = b.kit(frame, ZONE);
  ground.disc(subDir(frame, 0, 0.4), 3.2, 3.2, '#d3c6a6', { frame, lift: 0.012, segments: 24 });
  ground.clear(subDir(frame, 0, 0), 2.8);
  // terrace: an octagonal granite platform with a balustrade and steps toward +Z
  const T = 0.42, TR = 1.9;
  k.s.cyl(TR, T + 0.5, 0, -0.5, 0, CS.granite, { seg: 8, jitter: 0, noFooting: true });
  k.s.cyl(TR + 0.04, 0.06, 0, T - 0.04, 0, CS.graniteDark, { seg: 8, jitter: 0, noFooting: true });
  k.c.cyl(TR, T, 0, -0.5, 0, undefined, { seg: 8 });
  for (let i = 0; i < 3; i++) {
    const h = T * (3 - i) / 3;
    k.s.block(-0.55, -0.4, TR - 0.1 + i * 0.25, 0.55, h, TR + 0.15 + i * 0.25, i % 2 ? CS.graniteDark : CS.granite, { jitter: 0 });
    k.c.block(-0.55, -0.4, TR - 0.1 + i * 0.25, 0.55, h, TR + 0.15 + i * 0.25);
  }
  const posts: [number, number][] = [];
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8;
    if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.3) continue; // the step opening
    posts.push([Math.sin(a) * (TR - 0.1), Math.cos(a) * (TR - 0.1)]);
  }
  for (const [x, z] of posts) {
    k.s.box(0.09, 0.42, 0.09, x, T + 0.21, z, CS.granite, { jitter: 0 });
    k.s.ball(0.06, x, T + 0.46, z, CS.graniteDark, { detail: 0, jitter: 0 });
  }
  for (let i = 0; i + 1 < posts.length; i++) {
    const [x0, z0] = posts[i], [x1, z1] = posts[i + 1];
    if (Math.hypot(x1 - x0, z1 - z0) > 1.0) continue;
    k.s.rod(x0, T + 0.34, z0, x1, T + 0.34, z1, 0.03, CS.granite, { seg: 4, jitter: 0 });
  }
  // the seven storeys, each a little smaller
  let y = T;
  for (let i = 0; i < STOREYS; i++) {
    const r = 1.05 - i * 0.078, h = 0.92 - i * 0.035;
    storey(k.at(0, y, 0), r, h, i);
    y += h + 0.1;
  }
  // roof cap and the gourd finial
  k.s.cone(0.55, 0.5, 0, y - 0.08, 0, CS.tile, { seg: 8 });
  k.s.rod(0, y + 0.3, 0, 0, y + 1.25, 0, 0.03, CS.gold, { seg: 5, jitter: 0, noFooting: true });
  for (const [dy, rr] of [[0.5, 0.12], [0.72, 0.17], [0.95, 0.11], [1.12, 0.07]] as const) k.s.ball(rr, 0, y + dy, 0, CS.goldBright, { detail: 1, jitter: 0 });
  addHalo(k.p(0, y - 1.2, 0), 1.2, GLOW.pagoda);
  // the door at the bottom, facing the steps, with a name board
  const fz = 1.05 * Math.cos(FACE) + 0.01;
  k.s.box(0.45, 0.68, 0.04, 0, T + 0.34, fz - 0.01, '#2e2626', { jitter: 0 });
  k.s.frame(0.58, 0.78, 0.06, 0.06, 0, T + 0.39, fz, CS.granite);
  k.s.box(0.56, 0.18, 0.04, 0, T + 0.86, fz + 0.01, CS.lacquer, { jitter: 0 });
  sign(k, '文光塔', 0.5, 0.15, 0, T + 0.86, fz + 0.035, { bg: CS.lacquer, fg: CS.goldBright, font: 'kai', weight: 900 });
  k.c.cyl(1.1, y + 1.2, 0, T, 0, undefined, { seg: 8 });

  // the olive seller at the foot of the steps: a low stool, two baskets on a shoulder pole
  const seller = b.on(frame, 1.25, 2.85, -0.4, 0, ZONE);
  seller.s.box(0.26, 0.04, 0.2, 0, 0.17, 0, C.woodLight, { jitter: 0.02 });
  for (const s of [-1, 1]) seller.s.box(0.03, 0.17, 0.16, s * 0.1, 0.085, 0, C.woodDark, { jitter: 0 });
  seller.c.box(0.3, 0.2, 0.24, 0, 0.1, 0);
  b.npcs.oliveaunt = seller.anchor(0, 0, 0, -0.25, 1);
  for (const [x, z] of [[-0.45, 0.45], [0.42, 0.42]] as const) {
    const bk = seller.at(x, 0, z);
    bk.s.cyl(0.2, 0.24, 0, 0, 0, '#c9a75e', { seg: 10, rTop: 0.23 });
    bk.s.cyl(0.235, 0.03, 0, 0.23, 0, '#a8873f', { seg: 10, jitter: 0, noFooting: true });
    for (let i = 0; i < 9; i++) {
      const a = i * 2.39, rr = 0.06 + (i % 3) * 0.05;
      bk.s.ball(0.045, Math.cos(a) * rr, 0.25 + (i % 2) * 0.02, Math.sin(a) * rr, x < 0 ? (i % 4 ? '#8fae4a' : '#a9c25a') : (i % 3 ? '#3a3a42' : '#55505a'), { detail: 0, scale: [1, 1.3, 1], jitter: 0 });
    }
    for (const s of [-1, 1]) bk.s.rod(s * 0.2, 0.24, 0, 0, 0.75, 0, 0.008, '#8a7a5a', { seg: 3, jitter: 0, noFooting: true });
    bk.c.cyl(0.22, 0.3, 0, 0, 0, undefined, { seg: 6 });
  }
  seller.s.rod(-0.45, 0.76, 0.45, 0.42, 0.76, 0.42, 0.025, '#b48a4a', { seg: 4, jitter: 0, noFooting: true });
  // a small paper of olives on a cloth, and her conical hat beside her
  seller.s.box(0.4, 0.01, 0.3, 0.05, 0.012, 0.75, '#3f6f9e', { jitter: 0, noFooting: true });
  seller.s.cone(0.22, 0.12, -0.38, 0.01, -0.15, '#d9c58a', { seg: 10 });
  // a stone lamp post on each side of the steps
  for (const s of [-1, 1]) {
    const lk = b.on(frame, s * 0.95, 2.55, 0, 0, ZONE);
    lk.s.box(0.18, 0.7, 0.18, 0, 0.35, 0, CS.granite, { jitter: 0 });
    lk.s.box(0.26, 0.26, 0.26, 0, 0.83, 0, CS.graniteDark, { jitter: 0 });
    lk.d.box(0.14, 0.14, 0.27, 0, 0.83, 0, '#ffe2a0', { glow: GLOW.pagoda, jitter: 0 });
    lk.s.cone(0.22, 0.14, 0, 0.96, 0, CS.granite, { seg: 4, rot: [0, Math.PI / 4, 0] });
    lk.c.box(0.2, 1.0, 0.2, 0, 0.5, 0);
    addHalo(lk.p(0, 0.85, 0), 0.6, GLOW.pagoda);
  }
}
