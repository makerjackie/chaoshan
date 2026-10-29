import { Matrix4 } from 'three';
import * as P from '../parts';
import { both } from './common';
import type { Ctx, HumanoidSpec } from '../humanoid';
import { sectionOf, skullShell } from '../humanoid';
import type { GestureFn } from '../animator';
import type { Bone } from '../skin';
import { buzzCut, flatTop, sideParting } from './kids';

/** The grown-ups of the Chaoshan planet: Grandpa the old drummer, the two tea-drinking
 * uncles under the banyan, the street sellers (grass jelly, beef balls, kway teow,
 * braised goose, sugar-onion pancakes, oyster omelette, kueh, olives, tofu pudding),
 * the opera actress, the overseas grandpa, the old letter carrier, the tea farmer and
 * the old captain. Each holds the one thing that says who they are from across the
 * planet. Gestures named 'work' are their trade (profiles.ts decides when). */

const SKIN = '#efc7a3', TAN = '#d9a77c', DARK = '#c08a5e', OLD = '#e8bf9c';
const BLACK_HAIR = '#2b2420', GREY_HAIR = '#a7a39c', WHITE_HAIR = '#e6e2da';
const BAMBOO = '#d8b56a', BAMBOO_DARK = '#b8924a', WOOD = '#8a5a3c', STEEL = '#c4c8cc', IRON = '#4a4e57';

function face(c: Ctx): void { c.attach('head', 'head', [0, c.head.cy, 0]); c.attach('hand', 'handR', [0, -0.05, 0]); }

/** Thinning hair: a horseshoe band round the back and over the ears, bare crown. */
function balding(c: Ctx, color = GREY_HAIR): void {
  if (c.hero) return; // a generated hero has its own hair
  const { head } = c;
  const g = 0.016;
  const profile: P.ProfilePoint[] = [];
  for (const y of [0.1, 0.06, 0.0, -0.06, -0.1]) profile.push({ r: Math.sqrt(Math.max(0.05, 1 - (y / (head.ry + g)) ** 2)), y });
  c.part('head', P.lathe(profile, 16, head.rx + g, head.rz + g, [Math.PI * 0.5 - 0.3, Math.PI + 0.6]), color, { at: [0, head.cy, 0] });
}

/** Short permed curls for the aunties. */
function perm(c: Ctx, color = '#2e2422'): void {
  if (c.hero) return; // a generated hero has its own hair
  const { head } = c;
  skullShell(c, y => (y > 0.15 ? '#3a2e2a' : color), { grow: 0.02, cutY: 0.09, seg: 18 });
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * 0.5 - 0.2 + i / 8 * (Math.PI + 0.4);
    c.part('head', P.ellipsoid(0.055, 0.05, 0.055, 6, 4), color, { at: [Math.sin(a) * head.rx * 0.98, head.cy + 0.04, Math.cos(a) * head.rz * 0.98] });
  }
}

/** Hair pulled back into a low bun (aunties, the actress under her headdress). */
function lowBun(c: Ctx, color = BLACK_HAIR, name = 'bun'): Bone {
  const { head } = c;
  if (c.hero) return c.bone(name, 'head', [0, head.cy - 0.06, -head.rz + 0.03], 'XZY'); // a generated hero has its own hair
  skullShell(c, () => color, { grow: 0.018, cutY: 0.03, seg: 18 });
  const bun = c.bone(name, 'head', [0, head.cy - 0.06, -head.rz + 0.03], 'XZY');
  c.part(bun, P.ellipsoid(0.075, 0.07, 0.06, 9, 6), color, { at: [0, 0, -0.015] });
  return bun;
}

/** A bone at the fist for things held in the hand, in real-world size. */
function held(c: Ctx, name: string, hand: 'handL' | 'handR' = 'handR'): Bone {
  const bone = c.bone(name, hand, [0, -0.05, 0.02], 'XZY');
  bone.design = new Matrix4().makeScale(0.62, 0.62, 0.62);
  return bone;
}

/** Woven straw hat with a wide brim and a dark band. */
function strawHat(c: Ctx, brim = 0.36): void {
  const { head } = c;
  const hat = c.bone('strawHat', 'head', [0, head.cy + head.ry - 0.03, -0.01], 'XZY');
  c.part(hat, P.cylinder(brim, brim, 0.018, 18), '#e2c27a');
  c.part(hat, P.dome(0.2, 0.13, 0.19, 14, 5), '#e8ca86', { at: [0, 0.008, 0] });
  c.part(hat, P.band(0.205, 0.035, 14), '#6a4a2e', { at: [0, 0.03, 0] });
}

/** 斗笠: a pointed bamboo rain hat. */
function conicalHat(c: Ctx, r = 0.4): void {
  const { head } = c;
  const hat = c.bone('conical', 'head', [0, head.cy + head.ry * 0.55, 0], 'XZY');
  c.part(hat, P.cone(r, 0.24, 18), '#d9be7c', { at: [0, 0.12, 0] });
  c.part(hat, P.torus(r * 0.98, 0.012, 18, 4), BAMBOO_DARK, { at: [0, 0.0, 0], rot: [Math.PI / 2, 0, 0] });
  c.part(hat, P.cone(0.05, 0.05, 8), BAMBOO_DARK, { at: [0, 0.26, 0] });
}

/** A palm-leaf fan (葵扇) in the right hand. */
function palmFan(c: Ctx): void {
  const fan = held(c, 'palmFan');
  c.part(fan, P.cylinder(0.016, 0.016, 0.14, 5), '#b8924a', { at: [0, -0.04, 0] });
  c.part(fan, P.ellipsoid(0.2, 0.22, 0.012, 12, 4), '#e2c27a', { at: [0, -0.27, 0] });
  for (let i = -2; i <= 2; i++) c.part(fan, P.box(0.006, 0.33, 0.02), '#c9a75e', { at: [i * 0.06, -0.25, 0], rot: [0, 0, i * 0.18] });
}

/** A tiny white kungfu-tea cup between thumb and fingers. */
function teaCup(c: Ctx, hand: 'handL' | 'handR' = 'handR'): void {
  const cup = held(c, 'cup', hand);
  c.part(cup, P.lathe([{ r: 0, y: -0.02 }, { r: 0.025, y: -0.02 }, { r: 0.04, y: 0.03 }, { r: 0.036, y: 0.032 }, { r: 0, y: 0.015 }], 10), '#f4f1ea', { at: [0, 0.01, 0.02] });
  c.part(cup, P.disc(0.034, 10), '#b9772e', { at: [0, 0.03, 0.02], rot: [-Math.PI / 2, 0, 0] });
}

/** A bamboo shoulder pole (扁担) on the right shoulder, running front to back, with a
 * load hanging from each end (two wooden buckets by default). */
function shoulderPole(c: Ctx, load: (bone: Bone, z: number) => void): void {
  const pole = c.bone('pole', 'torso', [-0.17, 0.27, 0], 'XZY');
  // real-world size; a generated hero carries it a touch smaller so the buckets clear the ground
  pole.design = c.section ? new Matrix4().makeScale(0.9, 0.9, 0.9) : undefined;
  c.part(pole, P.box(0.05, 0.03, 1.25), BAMBOO, { at: [0, 0.03, 0] });
  for (const z of [-0.55, 0.55]) {
    for (const s of [-1, 1]) c.part(pole, P.box(0.006, 0.42, 0.006), '#6a4a2e', { at: [s * 0.08, -0.19, z], rot: [0, 0, s * 0.18] });
    load(pole, z);
  }
}
/** Two wooden buckets with lids for a shoulder pole. */
function buckets(c: Ctx, lid: string, rim = WOOD): (bone: Bone, z: number) => void {
  return (bone, z) => {
    c.part(bone, P.cylinder(0.15, 0.13, 0.24, 12), '#a87a4e', { at: [0, -0.48, z] });
    c.part(bone, P.band(0.152, 0.025, 12), rim, { at: [0, -0.4, z] });
    c.part(bone, P.band(0.135, 0.025, 12), rim, { at: [0, -0.56, z] });
    c.part(bone, P.cylinder(0.15, 0.15, 0.02, 12), lid, { at: [0, -0.355, z] });
  };
}

/** A cloth band round the head (towel), knotted at the side. */
function towelBand(c: Ctx, color = '#f2efe4'): void {
  const { head } = c;
  c.part('head', P.lathe([{ r: 1, y: 0.035 }, { r: 1.02, y: 0 }, { r: 1, y: -0.035 }], 16, head.rx * 0.96 + 0.03, head.rz * 0.96 + 0.03), color, { at: [0, head.cy + 0.08, 0] });
  c.part('head', P.ellipsoid(0.04, 0.035, 0.035, 6, 4), color, { at: [head.rx + 0.02, head.cy + 0.07, -0.03] });
}

/** Common: right forearm up doing the trade (cleaver, spatula, ladle). */
const chop: GestureFn = (g, a) => {
  const t = a.t * 3.2, down = Math.max(0, Math.sin(t)) ** 2;
  a.arm(g, 'R', 0.9 + 0.35 * down, 0.15, -0.2, 1.5 - 0.6 * down);
  a.arm(g, 'L', 0.75, 0.2, 0, 1.3);
  g.addRot(a.ix.torso, 0.18, 0, 0);
  g.addRot(a.ix.head, 0.2, 0, 0);
};
/** Sipping from a little tea cup. */
const sip: GestureFn = (g, a) => {
  const t = (a.t * 0.35) % 1, up = t < 0.3 ? Math.sin(t / 0.3 * Math.PI) : 0;
  a.arm(g, 'R', 0.7 + 0.5 * up, 0.1, -0.3, 1.9 + 0.5 * up);
  a.arm(g, 'L', 0.45, 0.25, 0, 1.2);
  g.addRot(a.ix.head, -0.15 * up, 0, 0);
};

// ------------------------------------------------------------------ the hall

/** 阿公: Grandpa, the old drummer who hurt his back: bald with a white fringe, a grey
 * Mao-collar jacket, a medicated plaster on his back, the red drumsticks in his hand. */
export const grandpa: HumanoidSpec = {
  id: 'grandpa', build: 'elder', scale: 1.16, hero: 'grandpa', heroColors: { accent: WHITE_HAIR },
  skin: OLD, shirt: '#7e8590', pants: '#3c4048', shoes: '#2a2a30',
  outfit: {
    top: { kind: 'jacket', color: '#7e8590', sleeve: 'long', collar: 'mandarin', buttons: '#5d636d', pocket: true, hem: -0.08 },
    bottom: { kind: 'trousers', color: '#3c4048' },
    shoes: { kind: 'cloth', color: '#2a2a30', sole: '#e6e1d4' },
  },
  torso: { w: 1.04, belly: 0.03 }, blush: '#e9a08c', browColor: WHITE_HAIR, browSize: 1.15,
  gait: { freq: 0.75, swing: 0.6, bob: 0.7 },
  decorate(c) {
    balding(c, WHITE_HAIR);
    // the medicated plaster (膏药) square on his lower back, slightly crooked
    const [, z] = sectionOf(c, 0.02);
    c.part('torso', P.box(0.11, 0.09, 0.01), '#f2ead6', { at: [0.03, 0.03, -z - 0.03], rot: [0, 0, 0.12] });
    c.part('torso', P.box(0.05, 0.04, 0.012), '#7a4a32', { at: [0.03, 0.03, -z - 0.032], rot: [0, 0, 0.12] });
    // two red drumsticks with knobbed ends in the right hand
    const sticks = held(c, 'drumsticks');
    for (const s of [-1, 1]) {
      c.part(sticks, P.cylinder(0.014, 0.016, 0.42, 6), '#b8342a', { at: [s * 0.02, 0.1, 0.03], rot: [0.3, 0, s * 0.08] });
      c.part(sticks, P.ellipsoid(0.03, 0.03, 0.03, 6, 4), '#7a2a22', { at: [s * 0.035, 0.3, 0.1] });
    }
    face(c);
  },
  gestures: {
    // a hand pressed to his sore back, the other waving the sticks
    work(g, a) {
      a.arm(g, 'L', -0.6, 0.35, 0.4, 1.9);
      a.arm(g, 'R', 0.6 + 0.25 * Math.sin(a.t * 2.4), 0.25, 0, 1.3);
      g.addRot(a.ix.torso, 0.22, 0, 0.06);
    },
  },
};

/** The uncles under the banyan: brewing kungfu tea on a stone bench. */
export const uncleA: HumanoidSpec = {
  id: 'uncleA', build: 'elder', scale: 1.14, seat: 0.3, hero: 'uncleA', heroColors: { accent: GREY_HAIR },
  skin: TAN, shirt: '#f6f5ef', pants: '#4a4c54', shoes: '#262626',
  outfit: {
    top: { kind: 'singlet', color: '#f6f5ef' },
    bottom: { kind: 'trousers', color: '#4a4c54' },
    shoes: { kind: 'sandal', color: '#3a3530' },
  },
  torso: { w: 1.02, belly: 0.04 }, blush: null, browColor: GREY_HAIR,
  decorate(c) { balding(c, GREY_HAIR); teaCup(c); face(c); },
  gestures: { work: sip },
};

export const uncleB: HumanoidSpec = {
  id: 'uncleB', build: 'elder', scale: 1.16, seat: 0.3, hero: 'uncleB', heroColors: { accent: WHITE_HAIR },
  skin: OLD, shirt: '#b9c7d6', pants: '#3f4652', shoes: '#262626',
  outfit: {
    top: { kind: 'shirt', color: '#b9c7d6', sleeve: 'short', collar: 'shirt', buttons: '#e6ebf0', pocket: true },
    bottom: { kind: 'trousers', color: '#3f4652' },
    shoes: { kind: 'cloth', color: '#262626', sole: '#f1ece0' },
  },
  torso: { w: 0.96 }, blush: '#ec9d8a', browColor: WHITE_HAIR,
  decorate(c) {
    flatTop(c, '#d8d4cc');
    // reading glasses pushed down the nose
    if (c.hero) both((sign, side) => c.ink(`eye${side}`, P.torus(0.042, 0.005, 12, 4), { at: [sign * 0.003, -0.012, 0.025], rot: [0, sign * 0.3, 0] }));
    else both(sign => { const e = c.headPoint(sign * 0.095, c.head.cy - 0.005, 0.015); c.ink('head', P.torus(0.05, 0.007, 12, 4), { at: e.at, rot: e.rot }); });
    teaCup(c);
    face(c);
  },
  gestures: { work: sip },
};

// ------------------------------------------------------------------ the arcade street

/** 卖草粿的阿伯: an old man in a straw hat and a towel headband carrying grass jelly in
 * two wooden buckets on a bamboo shoulder pole; walks the road calling out. */
export const caoguo: HumanoidSpec = {
  id: 'caoguo', build: 'elder', scale: 1.14, hero: 'caoguo', heroColors: { accent: GREY_HAIR },
  skin: DARK, shirt: '#e6dcc4', pants: '#3a3d46', shoes: '#262626',
  outfit: {
    top: { kind: 'shirt', color: '#e6dcc4', sleeve: 'rolled', collar: 'mandarin', buttons: '#8a7a5a', hem: -0.07 },
    bottom: { kind: 'rolled', color: '#3a3d46', cuff: '#4a4e58' },
    shoes: { kind: 'sandal', color: '#3a3530' },
  },
  torso: { w: 0.98 }, blush: null, browColor: GREY_HAIR,
  gait: { freq: 0.85, swing: 0.6, bob: 0.85 },
  reach: 0.7,
  decorate(c) {
    balding(c, GREY_HAIR);
    strawHat(c, 0.36);
    shoulderPole(c, buckets(c, '#3a2e2a'));
    face(c);
  },
  animate(F, a) {
    // right hand on the pole in front of the shoulder, the pole bounces with each step
    F.mixRot(a.ix.armR, -1.45, 0, -0.12, 0.85);
    F.mixRot(a.ix.foreR, -0.3, 0, 0, 0.85);
    if (a.has('pole')) F.rot(a.ix.pole, 0.05 * Math.sin(a.phase * 2) * a.walkW, 0, 0);
  },
};

/** 卖豆花的阿兄: a young man with tofu pudding in buckets on a shoulder pole. */
export const douhua: HumanoidSpec = {
  id: 'douhua', build: 'adult', scale: 1.2, hero: 'douhua', heroColors: { accent: BLACK_HAIR },
  skin: TAN, shirt: '#f4f2ec', pants: '#2f4f8a', shoes: '#f0ede4',
  outfit: {
    top: { kind: 'tee', color: '#f4f2ec', sleeve: 'short', trim: '#d9d4c6' },
    bottom: { kind: 'trousers', color: '#2f4f8a' },
    shoes: { kind: 'sneaker', color: '#f0ede4', accent: '#2f4f8a' },
  },
  torso: { w: 1.0 }, blush: null,
  gait: { freq: 0.95, swing: 0.7, bob: 0.9 },
  reach: 0.7,
  decorate(c) {
    buzzCut(c);
    shoulderPole(c, buckets(c, '#f2efe6', '#3f6fa8'));
    face(c);
  },
  animate(F, a) {
    F.mixRot(a.ix.armR, -1.45, 0, -0.12, 0.85);
    F.mixRot(a.ix.foreR, -0.3, 0, 0, 0.85);
  },
};

/** 牛肉丸店阿叔: Ayan's dad, white apron and sleeve covers, two iron pounding bars. */
export const beefman: HumanoidSpec = {
  id: 'beefman', build: 'adult', scale: 1.22, hero: 'beefman', heroColors: { stripe: '#f4f2ea' },
  skin: TAN, shirt: '#5a6a80', pants: '#2f333c', shoes: '#2a2a30',
  outfit: {
    top: { kind: 'tee', color: '#5a6a80', sleeve: 'short' },
    apron: { color: '#f4f2ea', bib: true, tie: '#d9d4c6', length: 0.26 },
    oversleeves: '#f4f2ea',
    bottom: { kind: 'trousers', color: '#2f333c' },
    shoes: { kind: 'boot', color: '#2a2a30' },
  },
  torso: { w: 1.12, d: 1.06, belly: 0.05 }, blush: null, shoulders: 1.1,
  decorate(c) {
    flatTop(c);
    for (const hand of ['handL', 'handR'] as const) {
      const bar = held(c, `bar${hand}`, hand);
      c.part(bar, P.box(0.05, 0.05, 0.42), IRON, { at: [0, 0.0, 0.16] });
      c.part(bar, P.box(0.06, 0.06, 0.06), '#3a3d45', { at: [0, 0.0, 0.38] });
    }
    face(c);
  },
  gestures: {
    // the beef-ball beat: two iron bars falling one after the other
    work(g, a) {
      const t = a.t * 3.6;
      a.arm(g, 'L', 0.9 + 0.45 * Math.max(0, Math.sin(t)), 0.15, 0, 1.2 - 0.4 * Math.max(0, Math.sin(t)));
      a.arm(g, 'R', 0.9 + 0.45 * Math.max(0, Math.sin(t + Math.PI)), 0.15, 0, 1.2 - 0.4 * Math.max(0, Math.sin(t + Math.PI)));
      g.addRot(a.ix.torso, 0.2, 0, 0);
      g.addRot(a.ix.head, 0.25, 0, 0);
    },
  },
};

/** 粿条店阿叔: kway-teow shop: white tee, dark apron, a towel over the shoulder, a ladle. */
export const noodleman: HumanoidSpec = {
  id: 'noodleman', build: 'adult', scale: 1.2, hero: 'noodleman', heroColors: { stripe: '#3a3f4c', accent: '#4a4a50' },
  skin: SKIN, shirt: '#f4f2ec', pants: '#3d4656', shoes: '#2a2a30',
  outfit: {
    top: { kind: 'tee', color: '#f4f2ec', sleeve: 'short' },
    apron: { color: '#3a3f4c', tie: '#2a2e38', length: 0.24 },
    bottom: { kind: 'trousers', color: '#3d4656' },
    shoes: { kind: 'sandal', color: '#2a2a30' },
  },
  torso: { w: 1.02 }, blush: null,
  decorate(c) {
    sideParting(c, '#1f1b19');
    c.part('torso', P.box(0.07, 0.24, 0.14), '#e6e0cc', { at: [0.13, 0.22, 0.0], rot: [0, 0, -0.2] });
    const ladle = held(c, 'ladle');
    c.part(ladle, P.cylinder(0.012, 0.012, 0.36, 5), STEEL, { at: [0, 0.1, 0.06], rot: [0.5, 0, 0] });
    c.part(ladle, P.dome(0.06, 0.04, 0.06, 10, 4), STEEL, { at: [0, 0.25, 0.15], rot: [Math.PI, 0, 0] });
    face(c);
  },
  gestures: { work: chop },
};

/** 卤鹅店阿姨: floral blouse, apron, a cleaver for the braised goose. */
export const gooseaunt: HumanoidSpec = {
  id: 'gooseaunt', build: 'adult', scale: 1.17, hero: 'gooseaunt', heroColors: { stripe: '#a8302c', accent: '#2e2422' },
  skin: SKIN, shirt: '#f2b7a0', pants: '#3e5a7a', shoes: '#8c5d3d',
  outfit: {
    top: { kind: 'shirt', color: '#f2b7a0', sleeve: 'rolled', collar: 'shirt', buttons: '#f8f2e4', flowers: { petal: '#f8f2e4', center: '#d9473f' } },
    apron: { color: '#7a2f2a', tie: '#5a2420', length: 0.22, pocket: '#8f3a33' },
    oversleeves: '#e8e2d2',
    bottom: { kind: 'trousers', color: '#3e5a7a' },
    shoes: { kind: 'sandal', color: '#8c5d3d' },
  },
  torso: { w: 1.08, d: 1.04, belly: 0.03 }, blush: '#ef9a93',
  decorate(c) {
    perm(c);
    const cleaver = held(c, 'cleaver');
    c.part(cleaver, P.cylinder(0.016, 0.016, 0.1, 6), WOOD, { at: [0, 0.02, 0.0] });
    c.part(cleaver, P.box(0.012, 0.13, 0.2), STEEL, { at: [0, 0.12, 0.08] });
    face(c);
  },
  gestures: { work: chop },
};

/** 糖葱薄饼阿伯: an old man in a white cloth cap, a roll of sugar-onion pancake in hand. */
export const tangcong: HumanoidSpec = {
  id: 'tangcong', build: 'elder', scale: 1.14, hero: 'tangcong', heroColors: { stripe: '#e8e2d2', accent: WHITE_HAIR },
  skin: OLD, shirt: '#f4f1e8', pants: '#5a6170', shoes: '#3a3530',
  outfit: {
    top: { kind: 'shirt', color: '#f4f1e8', sleeve: 'long', collar: 'mandarin', buttons: '#d8d2c2' },
    apron: { color: '#e8e2d2', length: 0.2 },
    bottom: { kind: 'trousers', color: '#5a6170' },
    shoes: { kind: 'cloth', color: '#262626', sole: '#f1ece0' },
  },
  torso: { w: 0.98 }, blush: '#ec9d8a', browColor: WHITE_HAIR,
  decorate(c) {
    const { head } = c;
    balding(c, WHITE_HAIR);
    // white cloth cap
    c.part('head', P.dome(head.rx + 0.02, 0.13, head.rz + 0.02, 14, 5), '#f6f4ee', { at: [0, head.cy + 0.07, 0] });
    c.part('head', P.band(head.rx + 0.025, 0.04, 14), '#e6e2d6', { at: [0, head.cy + 0.08, 0], scale: [1, 1, head.rz / head.rx] });
    // a pancake rolled round white sugar sticks
    const roll = held(c, 'pancake');
    c.part(roll, P.cylinder(0.035, 0.035, 0.18, 8), '#f2e6c8', { at: [0, 0.06, 0.02], rot: [0.3, 0, 0.4] });
    for (const s of [-1, 1]) c.part(roll, P.cylinder(0.01, 0.01, 0.06, 5), '#fbfaf4', { at: [s * 0.012, 0.16, 0.05], rot: [0.3, 0, 0.4] });
    face(c);
  },
};

/** 侨批局的老批脚: the old remittance-letter carrier, blue shirt, a cloth satchel across his chest. */
export const pijiao: HumanoidSpec = {
  id: 'pijiao', build: 'elder', scale: 1.14, hero: 'pijiao', heroColors: { accent: WHITE_HAIR },
  skin: OLD, shirt: '#4f6f9a', pants: '#3a3d46', shoes: '#262626',
  outfit: {
    top: { kind: 'shirt', color: '#4f6f9a', sleeve: 'long', collar: 'shirt', buttons: '#e6e2d6', pocket: true },
    bottom: { kind: 'trousers', color: '#3a3d46' },
    shoes: { kind: 'cloth', color: '#262626', sole: '#f1ece0' },
  },
  torso: { w: 0.96 }, blush: '#ec9d8a', browColor: WHITE_HAIR,
  decorate(c) {
    balding(c, WHITE_HAIR);
    // satchel: strap from the left shoulder to a cloth bag on the right hip
    const [, z] = sectionOf(c, 0.1);
    for (let k = 0; k < 6; k++) {
      const t = k / 5;
      c.part('torso', P.box(0.04, 0.07, 0.012), '#8a6a45', { at: [0.11 - 0.24 * t, 0.29 - 0.33 * t, z + 0.02 - 0.03 * Math.abs(0.5 - t)], rot: [0, 0, -0.62] });
    }
    c.part('hips', P.box(0.2, 0.16, 0.07), '#b89a6a', { at: [-0.16, -0.02, 0.03] });
    c.part('hips', P.box(0.2, 0.06, 0.075), '#a68858', { at: [-0.16, 0.05, 0.035] });
    // a red-striped qiaopi envelope in hand
    const letter = held(c, 'letter');
    c.part(letter, P.box(0.11, 0.17, 0.006), '#f2ead6', { at: [0, 0.03, 0.03] });
    c.part(letter, P.box(0.025, 0.17, 0.007), '#c8402f', { at: [0, 0.03, 0.032] });
    face(c);
  },
};

// ------------------------------------------------------------------ harbor, pagoda, village

/** 蚝烙阿姆: a short perm, a flat spatula, an apron. */
export const oyster: HumanoidSpec = {
  id: 'oyster', build: 'adult', scale: 1.17, hero: 'oyster', heroColors: { stripe: '#f2e6c8', accent: '#2e2422' },
  skin: SKIN, shirt: '#8fb3a8', pants: '#3e4a5a', shoes: '#8c5d3d',
  outfit: {
    top: { kind: 'shirt', color: '#8fb3a8', sleeve: 'rolled', collar: 'shirt', buttons: '#f8f2e4' },
    apron: { color: '#f2e6c8', tie: '#c9a877', length: 0.22, flowers: { petal: '#e98b9c', center: '#fff4d8' } },
    bottom: { kind: 'trousers', color: '#3e4a5a' },
    shoes: { kind: 'sandal', color: '#8c5d3d' },
  },
  torso: { w: 1.08, d: 1.04, belly: 0.03 }, blush: '#ef9a93',
  decorate(c) {
    perm(c);
    const spatula = held(c, 'spatula');
    c.part(spatula, P.cylinder(0.012, 0.012, 0.22, 5), WOOD, { at: [0, 0.06, 0.04], rot: [0.5, 0, 0] });
    c.part(spatula, P.box(0.12, 0.008, 0.1), STEEL, { at: [0, 0.16, 0.12], rot: [0.5, 0, 0] });
    face(c);
  },
  gestures: { work: chop },
};

/** 老船长: the old captain, navy-striped shirt, a flat cap, rubber boots, mending a net. */
export const captain: HumanoidSpec = {
  id: 'captain', build: 'elder', scale: 1.18, hero: 'captain', heroColors: { accent: GREY_HAIR },
  skin: DARK, shirt: '#f4f2ea', pants: '#2f3a4a', shoes: '#2f3a44',
  outfit: {
    top: { kind: 'longsleeve', color: '#f4f2ea', sleeve: 'rolled', stripes: { color: '#2f4f7e', every: 0.04, width: 0.016 } },
    bottom: { kind: 'trousers', color: '#2f3a4a' },
    shoes: { kind: 'boot', color: '#2f3a44' },
  },
  torso: { w: 1.08, belly: 0.04 }, blush: null, browColor: GREY_HAIR, browSize: 1.2,
  decorate(c) {
    const { head } = c;
    balding(c, GREY_HAIR);
    // a generated hero's skull is measured (hair included): the cap sits on that
    const cap = c.hero ? c.bone('cap', 'head', [0, head.cy + head.ry * 0.2, head.cz ?? 0], 'XZY') : c.bone('cap', 'head', [0, head.cy + 0.15, -0.005], 'XZY');
    if (c.hero) {
      c.part(cap, P.dome(head.rx * 1.08, head.ry * 0.85, head.rz * 1.08, 16, 6), '#2f3a4a');
      c.part(cap, P.ellipsoid(head.rx * 0.6, 0.016, head.rz * 0.5, 12, 5), '#1f2733', { at: [0, -0.012, head.rz * 0.92], rot: [0.1, 0, 0] });
    } else {
      c.part(cap, P.dome(0.255, 0.1, 0.245, 16, 6), '#2f3a4a');
      c.part(cap, P.ellipsoid(0.14, 0.016, 0.115, 12, 5), '#1f2733', { at: [0, -0.012, 0.18], rot: [0.1, 0, 0] });
      // grey stubble
      const chin = c.headPoint(0, head.cy - 0.13, 0.003);
      c.part('head', P.ellipsoid(0.12, 0.05, 0.03, 10, 4), '#9a948a', { at: chin.at, rot: chin.rot });
    }
    // a hank of fishing net and a wooden shuttle
    const net = held(c, 'net', 'handL');
    c.part(net, P.ellipsoid(0.16, 0.08, 0.1, 10, 5), '#7f9a8a', { at: [0, -0.05, 0.05] });
    const shuttle = held(c, 'shuttle');
    c.part(shuttle, P.box(0.03, 0.012, 0.14), BAMBOO, { at: [0, 0.0, 0.05] });
    face(c);
  },
  gestures: {
    work(g, a) {
      const t = a.t * 2.4;
      a.arm(g, 'L', 0.8, 0.2, 0, 1.3);
      a.arm(g, 'R', 0.85 + 0.15 * Math.sin(t), 0.1, -0.2, 1.5 + 0.2 * Math.sin(t * 2));
      g.addRot(a.ix.torso, 0.2, 0, 0);
      g.addRot(a.ix.head, 0.3, 0, 0);
    },
  },
};

/** 卖橄榄的阿姆: sits by the pagoda steps under a conical bamboo hat, a basket of olives on her lap. */
export const oliveaunt: HumanoidSpec = {
  id: 'oliveaunt', build: 'elder', scale: 1.12, seat: 0.2, hero: 'oliveaunt', heroColors: { accent: BLACK_HAIR },
  skin: TAN, shirt: '#3c4a62', pants: '#2e2f36', shoes: '#232327',
  outfit: {
    top: { kind: 'jacket', color: '#3c4a62', sleeve: 'long', collar: 'mandarin', trim: '#56647c', hem: -0.07 },
    bottom: { kind: 'trousers', color: '#2e2f36' },
    shoes: { kind: 'cloth', color: '#232327', sole: '#e6e1d4' },
  },
  torso: { w: 1.02, belly: 0.03 }, blush: '#e59a92', browColor: GREY_HAIR,
  decorate(c) {
    lowBun(c, '#5a5650');
    conicalHat(c, 0.38);
    const basket = held(c, 'basket', 'handL');
    c.part(basket, P.cylinder(0.14, 0.11, 0.09, 12), BAMBOO_DARK, { at: [0.0, -0.02, 0.1] });
    for (let i = 0; i < 7; i++) c.part(basket, P.ellipsoid(0.03, 0.022, 0.022, 7, 4), i % 3 ? '#9fb45a' : '#3a3530', { at: [Math.cos(i) * 0.07, 0.04, 0.1 + Math.sin(i) * 0.07] });
    face(c);
  },
  gestures: { work: sip },
};

/** 做粿的阿姆: hair in a low bun, a floral apron, a carved wooden kueh mould (粿印). */
export const guoaunt: HumanoidSpec = {
  id: 'guoaunt', build: 'adult', scale: 1.15, hero: 'guoaunt', heroColors: { stripe: '#c8402f', accent: BLACK_HAIR },
  skin: SKIN, shirt: '#f2d9c6', pants: '#4c4f58', shoes: '#8c5d3d',
  outfit: {
    top: { kind: 'shirt', color: '#f2d9c6', sleeve: 'rolled', collar: 'shirt', buttons: '#fff4e8' },
    apron: { color: '#c8402f', tie: '#a5352a', length: 0.22, flowers: { petal: '#f2c94c', center: '#fff4d8' } },
    oversleeves: '#f4efe2',
    bottom: { kind: 'trousers', color: '#4c4f58' },
    shoes: { kind: 'sandal', color: '#8c5d3d' },
  },
  torso: { w: 1.06, d: 1.04, belly: 0.02 }, blush: '#ef9a93',
  decorate(c) {
    lowBun(c);
    const mould = held(c, 'mould');
    c.part(mould, P.box(0.13, 0.025, 0.32), '#8a5a3c', { at: [0, 0.0, 0.1] });
    c.part(mould, P.ellipsoid(0.045, 0.01, 0.055, 8, 4), '#c94f5a', { at: [0, 0.016, 0.16] });
    face(c);
  },
  gestures: {
    // pressing kueh into the mould and knocking it out
    work(g, a) {
      const t = a.t * 2.0, press = Math.max(0, Math.sin(t)) ** 3;
      a.arm(g, 'L', 0.75, 0.2, 0, 1.4);
      a.arm(g, 'R', 0.8 + 0.3 * press, 0.1, -0.2, 1.6 - 0.5 * press);
      g.addRot(a.ix.torso, 0.25, 0, 0);
      g.addRot(a.ix.head, 0.3, 0, 0);
    },
  },
};

// ------------------------------------------------------------------ temple, mansion, tea mountain

/** 潮剧演员: a Teochew opera maid (丫鬟) in costume: pink embroidered jacket with blue trim,
 * a pale-blue skirt, a black hair bun with a crown of pompoms and pearl tassels. */
export const actor: HumanoidSpec = {
  id: 'actor', build: 'adult', scale: 1.13, hero: 'actor', heroColors: { accent: BLACK_HAIR },
  skin: '#f7ded0', shirt: '#f2a7b8', pants: '#a9cde6', shoes: '#d6382e',
  outfit: {
    top: { kind: 'jacket', color: '#f2a7b8', sleeve: 'long', collar: 'mandarin', trim: '#5a8fc4', buttons: '#5a8fc4', hem: -0.12, flowers: { petal: '#fff4f6', center: '#e0a62e' } },
    bottom: { kind: 'skirt', color: '#a9cde6', length: 0.42, flare: 0.08, pleats: '#8fb6d3' },
    shoes: { kind: 'leather', color: '#d6382e' },
  },
  torso: { w: 0.92, d: 0.95 }, blush: '#f07f8a', eye: 1.05,
  gait: { freq: 1.05, swing: 0.6, bob: 0.6 },
  decorate(c) {
    const { head } = c;
    lowBun(c, BLACK_HAIR);
    // the headdress: a tiara band, pompoms and pearl strings framing the face
    c.part('head', P.band(head.rx + 0.025, 0.05, 16), '#e0a62e', { at: [0, head.cy + 0.1, 0], scale: [1, 1, head.rz / head.rx] });
    const colors = ['#d6382e', '#f2a7b8', '#e0a62e', '#f2a7b8', '#d6382e'];
    for (let i = 0; i < 5; i++) {
      const p = c.headPoint((i - 2) * 0.07, head.cy + 0.16 + (i % 2) * 0.03, 0.05);
      c.part('head', P.ellipsoid(0.04, 0.04, 0.04, 7, 5), colors[i], { at: p.at });
    }
    both(sign => { for (let k = 0; k < 3; k++) c.part('head', P.ellipsoid(0.012, 0.012, 0.012, 5, 3), '#fbfaf4', { at: [sign * (head.rx + 0.01), head.cy - 0.02 - k * 0.04, 0.05] }); });
    // white "water sleeves" hanging past the hands
    both((_s, side) => c.part(`fore${side}`, P.box(0.08, 0.22, 0.05), '#f8f5ee', { at: [0, -0.2, 0] }));
    face(c);
  },
  gestures: {
    // a stage pose: one hand raised in an orchid finger, a slow turn of the head
    work(g, a) {
      const t = a.t * 0.8;
      a.arm(g, 'R', 1.4, 0.35, -0.4, 1.6);
      a.arm(g, 'L', 0.35, 0.5, 0, 1.4);
      g.addRot(a.ix.torso, 0, 0.2 * Math.sin(t), 0.06);
      g.addRot(a.ix.head, -0.05, 0.3 * Math.sin(t + 0.6), 0.12);
    },
  },
};

/** 番客阿公: back from sixty years in Siam: a crisp white shirt, a cream panama hat, a cane. */
export const fanke: HumanoidSpec = {
  id: 'fanke', build: 'elder', scale: 1.14, hero: 'fanke', heroColors: { accent: WHITE_HAIR },
  skin: OLD, shirt: '#f8f7f2', pants: '#c9bfa6', shoes: '#4a3a30',
  outfit: {
    top: { kind: 'shirt', color: '#f8f7f2', sleeve: 'short', collar: 'shirt', buttons: '#e2ded2', pocket: true, tucked: true },
    bottom: { kind: 'trousers', color: '#c9bfa6', belt: '#4a3a30' },
    shoes: { kind: 'leather', color: '#4a3a30' },
  },
  torso: { w: 0.96, belly: 0.03 }, blush: '#ec9d8a', browColor: WHITE_HAIR,
  decorate(c) {
    const { head } = c;
    balding(c, WHITE_HAIR);
    const hat = c.bone('panama', 'head', [0, c.hero ? head.cy + head.ry * 0.62 : head.cy + head.ry - 0.02, c.hero ? head.cz ?? 0 : -0.01], 'XZY');
    c.part(hat, P.cylinder(0.33, 0.33, 0.016, 18), '#efe6cc');
    c.part(hat, P.cylinder(0.19, 0.21, 0.14, 14), '#f2ead4', { at: [0, 0.07, 0] });
    c.part(hat, P.band(0.212, 0.04, 14), '#2a2a30', { at: [0, 0.03, 0] });
    const cane = held(c, 'cane');
    // a generated hero's hand hangs lower: a shorter cane still reaches the ground
    c.part(cane, P.cylinder(0.014, 0.014, c.hero ? 0.72 : 0.85, 6), '#5a3b2a', { at: [0, c.hero ? -0.335 : -0.4, 0.04] });
    c.part(cane, P.torus(0.04, 0.014, 8, 4, Math.PI), '#5a3b2a', { at: [0, 0.02, 0.0], rot: [0, Math.PI / 2, 0] });
    face(c);
  },
};

/** 茶农阿叔: under a bamboo hat with rolled sleeves, a shallow basket of fresh leaves. */
export const teafarmer: HumanoidSpec = {
  id: 'teafarmer', build: 'adult', scale: 1.17, hero: 'teafarmer', heroColors: { accent: '#3a3530' },
  skin: DARK, shirt: '#6f8a5a', pants: '#3f4652', shoes: '#3a3530',
  outfit: {
    top: { kind: 'shirt', color: '#6f8a5a', sleeve: 'rolled', collar: 'shirt', buttons: '#4f6a40' },
    bottom: { kind: 'rolled', color: '#3f4652', cuff: '#4f5662' },
    shoes: { kind: 'canvas', color: '#5b6b45', sole: '#3c3a34' },
  },
  torso: { w: 0.98 }, blush: null,
  decorate(c) {
    buzzCut(c, '#3a3530');
    towelBand(c);
    conicalHat(c, 0.4);
    const basket = held(c, 'leaves', 'handL');
    c.part(basket, P.cylinder(0.2, 0.17, 0.06, 14), BAMBOO_DARK, { at: [0, -0.02, 0.12] });
    for (let i = 0; i < 9; i++) c.part(basket, P.ellipsoid(0.045, 0.012, 0.025, 6, 3), i % 2 ? '#5c9f58' : '#78b86a', { at: [Math.cos(i * 1.3) * 0.12, 0.02, 0.12 + Math.sin(i * 1.3) * 0.12], rot: [0, i, 0] });
    palmFan(c);
    face(c);
  },
  gestures: {
    // turning leaves over in the roasting basket
    work(g, a) {
      const t = a.t * 2.2;
      a.arm(g, 'L', 0.75, 0.25, 0, 1.2);
      a.arm(g, 'R', 0.85 + 0.2 * Math.sin(t), 0.2 + 0.1 * Math.cos(t), -0.2, 1.4);
      g.addRot(a.ix.torso, 0.25, 0, 0);
      g.addRot(a.ix.head, 0.3, 0, 0);
    },
  },
};
