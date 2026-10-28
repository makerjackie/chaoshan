import * as P from '../parts';
import { both } from './common';
import type { Ctx, HumanoidSpec } from '../humanoid';
import { skullShell, torsoSection } from '../humanoid';
import type { Bone } from '../skin';
import { bowlCut, buzzCut, sideParting } from './kids';

/** The people of the new places: the street, the cinema field, the factory gate,
 * the bungalow lane and the melon field. Each one holds the thing that tells you
 * who they are from across the planet (scissors, a popcorn cooker crank, a palm-leaf
 * fan, a film reel, a tea jar, a bird cage, a washboard, marbles). */

const SKIN = '#efc7a3', TAN = '#d9a77c', DARK = '#c08a5e', OLD = '#e8bf9c';
const BLACK_HAIR = '#2b2420', GREY_HAIR = '#a7a39c', WHITE_HAIR = '#e6e2da';

function face(c: Ctx): void { c.attach('head', 'head', [0, c.head.cy, 0]); c.attach('hand', 'handR', [0, -0.05, 0]); }

/** Thinning grey hair: a horseshoe band round the back and over the ears, bare crown. */
function balding(c: Ctx, color = GREY_HAIR): void {
  const { head } = c;
  const g = 0.016;
  const profile: P.ProfilePoint[] = [];
  for (const y of [0.1, 0.06, 0.0, -0.06, -0.1]) profile.push({ r: Math.sqrt(Math.max(0.05, 1 - (y / (head.ry + g)) ** 2)), y });
  c.part('head', P.lathe(profile, 16, head.rx + g, head.rz + g, [Math.PI * 0.5 - 0.3, Math.PI + 0.6]), color, { at: [0, head.cy, 0] });
}

/** Woven straw hat with a wide brim and a dark band. */
function strawHat(c: Ctx, brim = 0.36): void {
  const { head } = c;
  const hat = c.bone('strawHat', 'head', [0, head.cy + head.ry - 0.03, -0.01], 'XZY');
  c.part(hat, P.cylinder(brim, brim, 0.018, 18), '#e2c27a');
  c.part(hat, P.cylinder(brim * 0.98, brim * 1.0, 0.006, 18), '#cfae63', { at: [0, 0.012, 0] });
  c.part(hat, P.dome(0.2, 0.13, 0.19, 14, 5), '#e8ca86', { at: [0, 0.008, 0] });
  c.part(hat, P.band(0.205, 0.035, 14), '#6a4a2e', { at: [0, 0.03, 0] });
}

/** A bone at the fist for things held in the hand. Its geometry keeps real-world
 * size (the hand's own details are scaled to the slimmer hand). */
function held(c: Ctx, name: string, hand: 'handL' | 'handR' = 'handR'): Bone {
  return c.bone(name, hand, [0, -0.05, 0.02], 'XZY');
}

/** A palm-leaf fan (蒲扇) in the right hand. */
function palmFan(c: Ctx): void {
  const fan = held(c, 'palmFan');
  c.part(fan, P.cylinder(0.01, 0.01, 0.1, 5), '#b8924a', { at: [0, -0.03, 0] });
  c.part(fan, P.ellipsoid(0.12, 0.13, 0.01, 12, 4), '#e2c27a', { at: [0, -0.17, 0.0] });
  for (let i = -2; i <= 2; i++) c.part(fan, P.box(0.004, 0.2, 0.014), '#c9a75e', { at: [i * 0.036, -0.155, 0.0], rot: [0, 0, i * 0.18] });
}

// ------------------------------------------------------------------ street

/** 理发师傅: white work coat, side parting, scissors and a comb. Snips the air. */
export const barber: HumanoidSpec = {
  id: 'barber', build: 'adult', scale: 1.14,
  skin: SKIN, shirt: '#f4f2ec', pants: '#3d4656', shoes: '#2a2a30',
  outfit: {
    // white work coat to mid-thigh over dark trousers
    top: { kind: 'dress', color: '#f4f2ec', sleeve: 'elbow', collar: 'shirt', buttons: '#c9c3b5', pocket: true, trim: '#e2ded2', skirt: { length: 0.17, flare: 0.025 } },
    bottom: { kind: 'trousers', color: '#3d4656' },
    shoes: { kind: 'leather', color: '#2a2a30' },
  },
  torso: { w: 1.0 }, blush: null, eye: 0.95,
  gait: { freq: 0.95, swing: 0.8, bob: 0.8 },
  decorate(c) {
    sideParting(c, '#1f1b19');
    // scissors (right) and comb (left)
    const scissors = held(c, 'scissors');
    both(sign => c.part(scissors, P.box(0.01, 0.1, 0.005), '#c9ced6', { at: [sign * 0.01, -0.055, 0.01], rot: [0, 0, sign * 0.18] }));
    both(sign => c.part(scissors, P.torus(0.018, 0.005, 8, 4), '#2a2c3a', { at: [sign * 0.017, 0.005, 0.01] }));
    const comb = held(c, 'comb', 'handL');
    c.part(comb, P.box(0.025, 0.11, 0.007), '#2a2c3a', { at: [0, -0.04, 0.01] });
    face(c);
  },
  animate(F, a) {
    const free = 1 - Math.max(a.w.wave, a.w.talk, a.w.cheer, a.walkW);
    const snip = Math.sin(a.t * 9) * 0.08;
    F.mixRot(a.ix.armR, -0.9, 0, -0.25, 0.8 * free);
    F.mixRot(a.ix.foreR, -0.9 + snip, 0, 0, 0.8 * free);
    F.mixRot(a.ix.armL, -0.7, 0, 0.3, 0.7 * free);
    F.mixRot(a.ix.foreL, -1.2, 0, 0, 0.7 * free);
    F.addRot(a.ix.torso, 0.12 * free, 0, 0);
  },
};

/** 理发的大爷: sits under a white cape, only his round bald head showing. */
export const customer: HumanoidSpec = {
  id: 'customer', build: 'adult', scale: 1.1, seat: 0.3,
  skin: OLD, shirt: '#f6f5f0', pants: '#45474e', shoes: '#2a2a30',
  outfit: {
    top: { kind: 'tee', color: '#f6f5f0', sleeve: 'short' },
    bottom: { kind: 'trousers', color: '#45474e' },
    shoes: { kind: 'cloth', color: '#2a2a30', sole: '#e6e1d4' },
  },
  torso: { w: 1.05, belly: 0.03 }, blush: '#ec9d8a',
  decorate(c) {
    balding(c, WHITE_HAIR);
    // the cape: a wide cone from the neck down over his lap, a band at the neck
    c.part('torso', P.lathe([{ r: 0.06, y: 0.33 }, { r: 0.16, y: 0.28 }, { r: 0.25, y: 0.05 }, { r: 0.33, y: -0.3 }, { r: 0.32, y: -0.33 }], 16, 1, 1.2), '#fbfaf6');
    c.part('torso', P.torus(0.075, 0.016, 12, 4), '#d9d6cc', { at: [0, 0.315, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 0.95, 1] });
    // a little clipped hair on the cape
    for (const [x, y] of [[0.08, 0.12], [-0.1, 0.05], [0.02, -0.06]]) {
      const z = 0.06 + (0.33 - y) * 0.5;
      c.part('torso', P.box(0.03, 0.004, 0.004), GREY_HAIR, { at: [x, y, z], rot: [0.5, 0, x * 6] });
    }
    face(c);
  },
};

/** 崩爆米花的: squats on a low stool turning the black pressure cooker over the fire. */
export const popcorn: HumanoidSpec = {
  id: 'popcorn', build: 'adult', scale: 1.1, seat: 0.12,
  skin: DARK, shirt: '#3e4c66', pants: '#2f333c', shoes: '#2a2a30',
  outfit: {
    top: { kind: 'shirt', color: '#3e4c66', sleeve: 'rolled', collar: 'shirt', buttons: '#2a2c3a', trim: '#34405a', hem: -0.06 },
    bottom: { kind: 'trousers', color: '#2f333c' },
    shoes: { kind: 'canvas', color: '#2a2a30', sole: '#3a3834' },
  },
  torso: { w: 1.0 }, blush: null, browColor: '#4a3a30',
  decorate(c) {
    buzzCut(c, '#5a5650');
    // a towel round the neck and soot on the cheek
    c.part('torso', P.torus(0.12, 0.024, 14, 5), '#f2efe4', { at: [0, 0.3, 0.0], rot: [Math.PI / 2 - 0.2, 0, 0] });
    const cheek = c.headPoint(0.13, c.head.cy - 0.05, 0.003);
    c.part('head', P.disc(0.03, 8), '#5a4a40', { at: cheek.at, rot: cheek.rot, scale: [1.3, 0.6, 1] });
    face(c);
  },
  animate(F, a) {
    // both hands on the crank, turning
    const turn = a.t * 2.4;
    const free = 1 - Math.max(a.w.wave, a.w.talk, a.walkW);
    F.mixRot(a.ix.armR, -0.9 + Math.sin(turn) * 0.25, 0, -0.1 + Math.cos(turn) * 0.12, free);
    F.mixRot(a.ix.foreR, -0.8 + Math.cos(turn) * 0.2, 0, 0, free);
    F.mixRot(a.ix.armL, -0.6, 0, 0.2, free);
    F.mixRot(a.ix.foreL, -1.0, 0, 0, free);
    F.addRot(a.ix.torso, 0.25 * free, 0, 0);
  },
};

/** 卖瓜的: tanned, straw hat, white undershirt with a towel over the shoulder, fans himself. */
export const melonSeller: HumanoidSpec = {
  id: 'melonSeller', build: 'adult', scale: 1.16,
  skin: TAN, shirt: '#f4f1e8', pants: '#5a6170', shoes: '#3a3530',
  outfit: {
    top: { kind: 'singlet', color: '#f4f1e8' },
    bottom: { kind: 'rolled', color: '#5a6170', cuff: '#4b515e' },
    shoes: { kind: 'sandal', color: '#3a3530' },
  },
  torso: { w: 1.08, belly: 0.04 }, blush: null,
  decorate(c) {
    buzzCut(c, BLACK_HAIR);
    strawHat(c, 0.34);
    // a towel over the left shoulder
    c.part('torso', P.box(0.07, 0.24, 0.14), '#e6e0cc', { at: [0.13, 0.22, 0.0], rot: [0, 0, -0.2] });
    palmFan(c);
    face(c);
  },
  animate(F, a) {
    const free = 1 - Math.max(a.w.wave, a.w.talk, a.walkW);
    const fan = Math.sin(a.t * 5) * 0.35;
    F.mixRot(a.ix.armR, -0.7, 0, -0.5, free);
    F.mixRot(a.ix.foreR, -1.6 + fan, 0, 0, free);
  },
};

// ------------------------------------------------------------------ cinema

/** 放映员: young, glasses, pale blue short sleeves, a round film tin under his arm. */
export const projectionist: HumanoidSpec = {
  id: 'projectionist', build: 'adult', scale: 1.12,
  skin: SKIN, shirt: '#b9d3e6', pants: '#3a3f4c', shoes: '#5a3b2a',
  outfit: {
    top: { kind: 'shirt', color: '#b9d3e6', sleeve: 'short', collar: 'shirt', buttons: '#f2f2f2', pocket: true, trim: '#a5c3d9', tucked: true },
    bottom: { kind: 'trousers', color: '#3a3f4c', belt: '#2a2a30' },
    shoes: { kind: 'leather', color: '#5a3b2a' },
  },
  torso: { w: 0.94 }, blush: null,
  decorate(c) {
    sideParting(c, '#231e1b');
    // glasses: two thin rings and a bridge
    both(sign => { const e = c.headPoint(sign * 0.095, c.head.cy + 0.015, 0.012); c.ink('head', P.torus(0.045, 0.007, 12, 4), { at: e.at, rot: e.rot }); });
    c.ink('head', P.box(0.05, 0.008, 0.008), { at: [0, c.head.cy + 0.03, c.head.rz + 0.004] });
    // a red pen in the chest pocket
    const [, zp] = torsoSection(c.spec, 0.2);
    c.part('torso', P.box(0.008, 0.06, 0.008), '#d9473f', { at: [0.085, 0.24, zp + 0.012] });
    // the film tin, held flat against his side
    const tin = held(c, 'tin', 'handL');
    c.part(tin, P.cylinder(0.13, 0.13, 0.035, 16), '#8a9098', { at: [0.03, -0.04, 0.0], rot: [0, 0, Math.PI / 2] });
    c.part(tin, P.cylinder(0.045, 0.045, 0.04, 10), '#5c6168', { at: [0.03, -0.04, 0.0], rot: [0, 0, Math.PI / 2] });
    face(c);
  },
  animate(F, a) {
    const free = 1 - Math.max(a.w.wave, a.w.cheer, a.walkW * 0.5);
    F.mixRot(a.ix.armL, -0.25, 0, 0.35, free);
    F.mixRot(a.ix.foreL, -1.1, 0, 0, free);
  },
};

// ------------------------------------------------------------------ factory

/** 厂门卫: grey jacket over a white shirt, flat cap, a glass jar of tea in his hand. */
export const guard: HumanoidSpec = {
  id: 'guard', build: 'adult', scale: 1.14, seat: 0.3,
  skin: OLD, shirt: '#7e8590', pants: '#3c4048', shoes: '#2a2a30',
  outfit: {
    // an old grey jacket hanging open over a white shirt
    top: { kind: 'jacket', color: '#7e8590', sleeve: 'long', collar: 'shirt', open: '#f4f2ec', pocket: true, hem: -0.07 },
    bottom: { kind: 'trousers', color: '#3c4048' },
    shoes: { kind: 'cloth', color: '#2a2a30', sole: '#e6e1d4' },
  },
  torso: { w: 1.04, belly: 0.03 }, blush: '#e9a08c',
  decorate(c) {
    balding(c, GREY_HAIR);
    const cap = c.bone('cap', 'head', [0, c.head.cy + 0.15, -0.005], 'XZY');
    c.part(cap, P.dome(0.255, 0.1, 0.245, 16, 6), '#5d6470');
    c.part(cap, P.ellipsoid(0.135, 0.016, 0.115, 12, 5), '#4c525d', { at: [0, -0.012, 0.18], rot: [0.1, 0, 0] });
    // tea jar: a glass jar with dark leaves, a red screw lid
    const jar = held(c, 'jar');
    c.part(jar, P.cylinder(0.042, 0.042, 0.12, 10), '#cfe3c8', { at: [0, -0.03, 0.02] });
    c.part(jar, P.cylinder(0.038, 0.038, 0.05, 10), '#8a7a3a', { at: [0, -0.06, 0.02] });
    c.part(jar, P.cylinder(0.044, 0.044, 0.022, 10), '#d9473f', { at: [0, 0.04, 0.02] });
    face(c);
  },
};

// ------------------------------------------------------------------ hutong

/** 遛鸟大爷: white short-sleeve shirt, cloth shoes, a cage with a blue cloth cover. */
export const birdman: HumanoidSpec = {
  id: 'birdman', build: 'elder', scale: 1.08,
  skin: OLD, shirt: '#f6f5ef', pants: '#4a4c54', shoes: '#262626',
  outfit: {
    top: { kind: 'shirt', color: '#f6f5ef', sleeve: 'short', collar: 'shirt', buttons: '#d8d4c8', trim: '#e6e3da' },
    bottom: { kind: 'trousers', color: '#4a4c54' },
    shoes: { kind: 'cloth', color: '#262626', sole: '#f1ece0' },
  },
  torso: { w: 0.98 }, blush: '#ec9d8a', browColor: WHITE_HAIR,
  decorate(c) {
    balding(c, WHITE_HAIR);
    // the cage hangs from his raised right hand
    const cage = c.bone('cage', 'handR', [0, -0.06, 0.02], 'XZY');
    c.part(cage, P.torus(0.03, 0.006, 8, 4), '#8a5a3c', { at: [0, 0.0, 0], rot: [0, Math.PI / 2, 0] });
    c.part(cage, P.cylinder(0.005, 0.005, 0.05, 4), '#8a5a3c', { at: [0, -0.04, 0] });
    c.part(cage, P.dome(0.1, 0.055, 0.1, 12, 4), '#3e6a9f', { at: [0, -0.11, 0] });
    c.part(cage, P.cylinder(0.1, 0.1, 0.15, 12, false), '#c9a46a', { at: [0, -0.185, 0] });
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; c.part(cage, P.box(0.005, 0.15, 0.005), '#8a5a3c', { at: [Math.cos(a) * 0.102, -0.185, Math.sin(a) * 0.102] }); }
    c.part(cage, P.cylinder(0.108, 0.108, 0.015, 12), '#8a5a3c', { at: [0, -0.26, 0] });
    c.part(cage, P.ellipsoid(0.03, 0.026, 0.045, 7, 5), '#c9a43a', { at: [0, -0.2, 0.015] });
    face(c);
  },
  animate(F, a) {
    const free = 1 - Math.max(a.w.wave, a.w.talk, a.w.cheer, a.walkW * 0.4);
    F.mixRot(a.ix.armR, -0.5, 0, -0.25, free);
    F.mixRot(a.ix.foreR, -1.1, 0, 0, free);
    if (a.has('cage')) F.rot(a.ix.cage, 1.6 * free + Math.sin(a.t * 1.6) * 0.06, 0, 0.1);
    F.mixRot(a.ix.armL, 0.25, 0, 0.15, free);
    F.mixRot(a.ix.foreL, -0.4, 0, 0, free);
  },
};

/** 洗衣服的大婶: floral shirt with rolled sleeves, short perm, scrubbing at a washboard. */
export const washer: HumanoidSpec = {
  id: 'washer', build: 'adult', scale: 1.12, seat: 0.18,
  skin: SKIN, shirt: '#f2b7a0', pants: '#3e5a7a', shoes: '#8c5d3d',
  outfit: {
    top: { kind: 'shirt', color: '#f2b7a0', sleeve: 'rolled', collar: 'shirt', buttons: '#f8f2e4', flowers: { petal: '#f8f2e4', center: '#d9473f' } },
    bottom: { kind: 'rolled', color: '#3e5a7a', cuff: '#4d6a8a' },
    shoes: { kind: 'sandal', color: '#8c5d3d' },
  },
  torso: { w: 1.08, d: 1.04, belly: 0.03 }, blush: '#ef9a93',
  decorate(c) {
    const { head } = c;
    skullShell(c, y => (y > 0.15 ? '#3a2e2a' : '#2e2422'), { grow: 0.02, cutY: 0.09, seg: 18 });
    // perm curls: a ring round the back and sides, none over the face
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * 0.5 - 0.2 + i / 8 * (Math.PI + 0.4);
      c.part('head', P.ellipsoid(0.055, 0.05, 0.055, 6, 4), '#2e2422', { at: [Math.sin(a) * head.rx * 0.98, head.cy + 0.04, Math.cos(a) * head.rz * 0.98] });
    }
    face(c);
  },
  animate(F, a) {
    const free = 1 - Math.max(a.w.wave, a.w.talk, a.walkW);
    const rub = Math.sin(a.t * 6);
    for (const [side, s] of [['L', 1], ['R', -1]] as const) {
      F.mixRot(a.ix[`arm${side}`], -0.75 + rub * 0.15 * s, 0, s * 0.15, free);
      F.mixRot(a.ix[`fore${side}`], -0.7 - rub * 0.2 * s, 0, 0, free);
    }
    F.addRot(a.ix.torso, 0.4 * free, 0, 0);
    F.addRot(a.ix.head, -0.2 * free, 0, 0);
  },
};

function marbleKid(F: Parameters<NonNullable<HumanoidSpec['animate']>>[0], a: Parameters<NonNullable<HumanoidSpec['animate']>>[1], phase: number): void {
  const free = 1 - Math.max(a.w.wave, a.w.talk, a.w.cheer, a.walkW);
  // crouched, right thumb flicking a marble every few seconds
  const cycle = (a.t * 0.5 + phase) % 1;
  const flick = cycle > 0.8 ? Math.sin((cycle - 0.8) / 0.2 * Math.PI) : 0;
  F.mixRot(a.ix.armR, -1.1, 0, -0.1, free);
  F.mixRot(a.ix.foreR, -0.3 - flick * 0.5, 0, 0, free);
  F.mixRot(a.ix.armL, -0.6, 0, 0.35, free);
  F.mixRot(a.ix.foreL, -0.9, 0, 0, free);
  F.addRot(a.ix.torso, 0.45 * free, 0, 0);
  F.addRot(a.ix.head, -0.3 * free, 0, 0);
}

/** 铁蛋: buzz cut, a red vest, blue shorts, a marble pinched in his fingers. */
export const marbleA: HumanoidSpec = {
  id: 'marbleA', build: 'child', scale: 0.96, headScale: 1.1, seat: 0.04,
  skin: TAN, shirt: '#d9473f', pants: '#2f4f8a', shoes: '#3c78c4',
  outfit: {
    top: { kind: 'singlet', color: '#d9473f' },
    bottom: { kind: 'shorts', color: '#2f4f8a' },
    shoes: { kind: 'sandal', color: '#3a3530' },
  },
  blush: '#e9927e', torso: { w: 0.98 },
  gait: { freq: 1.12, swing: 1.05, bob: 1.1 },
  decorate(c) {
    buzzCut(c);
    c.part(held(c, 'marble'), P.ellipsoid(0.016, 0.016, 0.016, 8, 5), '#5fb0d9', { at: [0, -0.005, 0.01] });
    face(c);
  },
  animate(F, a) { marbleKid(F, a, 0); },
};

/** 二丫: bowl cut, yellow-and-white stripes, shorts; the challenger across the ring. */
export const marbleB: HumanoidSpec = {
  id: 'marbleB', build: 'child', scale: 0.93, headScale: 1.12, seat: 0.04,
  skin: SKIN, shirt: '#f4f2ea', pants: '#5a7a4a', shoes: '#e0524a',
  outfit: {
    top: { kind: 'tee', color: '#f4f2ea', sleeve: 'short', stripes: { color: '#f0b43c', every: 0.036, width: 0.016 } },
    bottom: { kind: 'shorts', color: '#5a7a4a' },
    shoes: { kind: 'sandal', color: '#e0524a' },
  },
  blush: '#f2806f', torso: { w: 0.96 },
  gait: { freq: 1.12, swing: 1.05, bob: 1.1 },
  decorate(c) {
    bowlCut(c, '#3a2a22');
    c.part(held(c, 'marble'), P.ellipsoid(0.016, 0.016, 0.016, 8, 5), '#e86f8f', { at: [0, -0.005, 0.01] });
    face(c);
  },
  animate(F, a) { marbleKid(F, a, 0.5); },
};

// ------------------------------------------------------------------ fields

/** 看瓜老汉: straw hat, open white shirt over a brown chest, a palm-leaf fan; sits in the hut door. */
export const farmer: HumanoidSpec = {
  id: 'farmer', build: 'adult', scale: 1.1, seat: 0.3,
  skin: DARK, shirt: '#efece2', pants: '#3f4652', shoes: '#3a3530',
  outfit: {
    // an open white shirt over his brown chest
    top: { kind: 'shirt', color: '#efece2', sleeve: 'rolled', collar: 'shirt', open: DARK, hem: -0.06 },
    bottom: { kind: 'rolled', color: '#3f4652', cuff: '#4f5662' },
    shoes: { kind: 'sandal', color: '#3a3530' },
  },
  torso: { w: 0.98 }, blush: null, browColor: GREY_HAIR,
  decorate(c) {
    balding(c, GREY_HAIR);
    strawHat(c, 0.38);
    // a towel over the right shoulder
    c.part('torso', P.box(0.07, 0.22, 0.14), '#f4f1e8', { at: [-0.13, 0.23, 0.0], rot: [0, 0, 0.2] });
    palmFan(c);
    face(c);
  },
  animate(F, a) {
    const free = 1 - Math.max(a.w.wave, a.w.talk, a.walkW);
    const fan = Math.sin(a.t * 2.2) * 0.3;
    F.mixRot(a.ix.armR, -0.6, 0, -0.45, free);
    F.mixRot(a.ix.foreR, -1.5 + fan, 0, 0, free);
  },
};

// ------------------------------------------------------------------ the road

/** 磨刀师傅: walks the road with a long wooden bench over his shoulder (a whetstone
 * and a little water can strapped to it), calling out his trade. */
export const peddler: HumanoidSpec = {
  id: 'peddler', build: 'adult', scale: 1.12,
  skin: DARK, shirt: '#4a5a78', pants: '#3a3d46', shoes: '#262626',
  outfit: {
    top: { kind: 'longsleeve', color: '#4a5a78', sleeve: 'rolled', collar: 'shirt', buttons: '#2a2c3a', hem: -0.07 },
    bottom: { kind: 'trousers', color: '#3a3d46' },
    shoes: { kind: 'cloth', color: '#262626', sole: '#f1ece0' },
  },
  torso: { w: 1.0 }, blush: null, browColor: GREY_HAIR,
  gait: { freq: 0.85, swing: 0.6, bob: 0.8 },
  reach: 0.6,
  decorate(c) {
    balding(c, GREY_HAIR);
    // the bench rests on the right shoulder, running front to back
    const bench = c.bone('bench', 'torso', [-0.21, 0.265, 0], 'XZY');
    c.part(bench, P.box(0.13, 0.05, 1.0), '#9a6a42', { at: [0, 0.03, 0.05] });
    for (const z of [-0.38, 0.45]) both(sign => c.part(bench, P.box(0.03, 0.22, 0.04), '#7a5236', { at: [sign * 0.045, -0.08, z] }));
    c.part(bench, P.box(0.1, 0.07, 0.24), '#8a8f96', { at: [0, 0.085, 0.3] });
    c.part(bench, P.cylinder(0.04, 0.045, 0.1, 8), '#c4c8cc', { at: [0, 0.1, -0.3] });
    c.part(bench, P.box(0.14, 0.02, 0.02), '#d9473f', { at: [0, 0.06, 0.3] });
    face(c);
  },
  animate(F, a) {
    // right hand steadies the bench, left swings
    F.mixRot(a.ix.armR, -0.2, 0, -2.6, 0.85);
    F.mixRot(a.ix.foreR, -1.6, 0, 0, 0.85);
  },
};
