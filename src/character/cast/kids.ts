import * as P from '../parts';
import { both, hangingProp } from './common';
import type { Ctx, HumanoidSpec } from '../humanoid';
import { shade, skullShell, torsoRing, torsoSection } from '../humanoid';
import { BOTTOMS, DEFAULT_WARDROBE, SHOES, TOPS, wardrobeOutfit, type HairStyle, type WardrobeState } from '../outfit';
import { clamp, damp, smoothstep, type GestureFn } from '../animator';
import { modelHair } from '../modelBody';

/** The kids of the compound. Shared hair cuts and clothing helpers, then one spec
 * per child. Every kid has one signature thing (slingshot, popsicle, picture
 * cards, toy car, rubber band, shuttlecock) so they read in a line from afar. */

const SKIN = '#f6d1ad', TAN = '#e8b88c', SKIN_DARK = '#dba67c';
const HAIR = '#2b2420', HAIR_BROWN = '#4a3426';

// ---------------------------------------------------------------- hair

/** 西瓜头: a bowl cut with a straight fringe above the brows and longer at the back. */
export function bowlCut(c: Ctx, color = HAIR): void {
  const { head } = c;
  if (modelHair(c, 'bowl', { main: color }, 'head', { scale: head.ry / 0.225 })) return;
  skullShell(c, y => (y > 0.18 ? color : shade(color, 0.92)), { grow: 0.026, cutY: 0.085, seg: 20 });
  // longer at the back and over the ears
  skullShell(c, () => shade(color, 0.9), { grow: 0.02, cutY: -0.06, seg: 20, arc: [Math.PI * 0.5 + 0.35, Math.PI - 0.7] });
  // fringe: a slightly thicker band across the forehead
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.045 * head.rx / 0.245;
    const p = c.headPoint(x, head.cy + 0.105 * head.ry / 0.225, 0.02);
    c.part('head', P.ellipsoid(0.034, 0.03, 0.022, 6, 4), color, { at: p.at, rot: p.rot });
  }
}

/** 寸头: very short, a dark fuzz hugging the skull. */
export function buzzCut(c: Ctx, color = HAIR): void {
  if (modelHair(c, 'buzz', { main: color }, 'head', { scale: c.head.ry / 0.225 })) return;
  skullShell(c, y => (y > 0.1 ? color : shade(color, 1.15)), { grow: 0.012, cutY: 0.04, seg: 18 });
}

/** 板寸: crew cut with a flat top. */
export function flatTop(c: Ctx, color = HAIR): void {
  const { head } = c;
  if (modelHair(c, 'flat', { main: color }, 'head', { scale: head.ry / 0.225 })) return;
  skullShell(c, () => color, { grow: 0.018, cutY: 0.07, seg: 18 });
  c.part('head', P.cylinder(head.rx * 0.78, head.rx * 0.9, 0.06, 14), color, { at: [0, head.cy + head.ry - 0.005, -0.01], scale: [1, 1, head.rz / head.rx] });
}

/** Neat side parting with a swoop over the forehead. */
export function sideParting(c: Ctx, color = HAIR_BROWN): void {
  const { head } = c;
  if (modelHair(c, 'part', { main: color }, 'head', { scale: head.ry / 0.225 })) return;
  skullShell(c, () => color, { grow: 0.022, cutY: 0.08, seg: 18 });
  const p = c.headPoint(-0.06 * head.rx / 0.245, head.cy + 0.13 * head.ry / 0.225, 0.02);
  c.part('head', P.ellipsoid(0.13, 0.05, 0.06, 8, 5), color, { at: p.at, rot: [p.rot[0], p.rot[1], 0.25] });
  skullShell(c, () => shade(color, 0.92), { grow: 0.016, cutY: -0.02, seg: 18, arc: [Math.PI * 0.5 + 0.4, Math.PI - 0.8] });
}

/** Two braids with red hair ties (红头绳). */
export function braids(c: Ctx, color = HAIR, tie = '#d9473f'): void {
  const { head } = c;
  if (modelHair(c, 'braids', { main: color }, 'head', { scale: head.ry / 0.225 })) {
    both((sign, side) => {
      const root = c.bone(`braid${side}`, 'head', [sign * (head.rx - 0.02), head.cy - 0.05, -0.1], 'XZY');
      modelHair(c, 'braid', { main: color, accent: tie }, root, undefined, sign < 0);
    });
    return;
  }
  skullShell(c, () => color, { grow: 0.022, cutY: 0.05, seg: 20 });
  // centre parting line
  c.ink('head', P.box(0.006, 0.004, 0.16), { at: [0, head.cy + head.ry + 0.02, 0.05], rot: [0.5, 0, 0] });
  both((sign, side) => {
    const root = c.bone(`braid${side}`, 'head', [sign * (head.rx - 0.02), head.cy - 0.05, -0.1], 'XZY');
    c.part(root, P.ellipsoid(0.05, 0.05, 0.05, 8, 6), color);
    c.part(root, P.ellipsoid(0.034, 0.026, 0.034, 8, 5), tie, { at: [0, -0.05, 0] });
    for (let i = 0; i < 4; i++) c.part(root, P.ellipsoid(0.034 - i * 0.004, 0.034, 0.034 - i * 0.004, 7, 5), i % 2 ? shade(color, 1.2) : color, { at: [0, -0.09 - i * 0.05, 0] });
    c.part(root, P.ellipsoid(0.026, 0.02, 0.026, 7, 4), tie, { at: [0, -0.3, 0] });
    c.part(root, P.lathe([{ r: 0.02, y: -0.31 }, { r: 0.03, y: -0.36 }, { r: 0, y: -0.38 }], 7), color);
  });
}

/** 冲天辫: a single tuft sticking straight up, tied with a red band. */
export function sproutTuft(c: Ctx, color = HAIR, tie = '#e0524a'): void {
  const { head } = c;
  if (modelHair(c, 'tuft', { main: color }, 'head', { scale: head.ry / 0.225 })) {
    const tuft = c.bone('tuft', 'head', [0, head.cy + head.ry + 0.02, 0.0], 'XZY');
    modelHair(c, 'sprout', { main: color, accent: tie }, tuft);
    return;
  }
  skullShell(c, () => color, { grow: 0.02, cutY: 0.06, seg: 18 });
  const tuft = c.bone('tuft', 'head', [0, head.cy + head.ry + 0.02, 0.0], 'XZY');
  c.part(tuft, P.cylinder(0.03, 0.035, 0.05, 8), tie, { at: [0, 0.02, 0] });
  c.part(tuft, P.lathe([{ r: 0, y: 0.2 }, { r: 0.05, y: 0.16 }, { r: 0.07, y: 0.1 }, { r: 0.04, y: 0.04 }], 8), color);
}

// ---------------------------------------------------------------- clothes

/** Horizontal stripes across the torso between y0 and y1 (sailor shirt). */
export function stripes(c: Ctx, y0: number, y1: number, color: string, every = 0.05, thick = 0.022): void {
  for (let y = y1; y >= y0; y -= every) torsoRing(c, y, thick, color, 0.004);
}
export function sleeveStripes(c: Ctx, color: string): void {
  both((_s, side) => { for (const y of [-0.03, -0.07]) c.part(`arm${side}`, P.band(0.059, 0.016, 10), color, { at: [0, y, 0] }); });
}
/** Plastic sandals: a strap over the instep and a heel strap. */
export function sandals(c: Ctx, strap: string): void {
  both((_s, side) => {
    c.part(`foot${side}`, P.box(0.11, 0.022, 0.035), strap, { at: [0, -0.012, 0.06] });
    c.part(`foot${side}`, P.box(0.11, 0.022, 0.03), strap, { at: [0, -0.02, -0.02] });
  });
}
/** Canvas sneakers with a colored side stripe. */
export function sneakers(c: Ctx, stripe: string): void {
  both((sign, side) => c.part(`foot${side}`, P.box(0.012, 0.016, 0.12), stripe, { at: [sign * 0.058, -0.035, 0.04] }));
}
/** The house key on a red string around the neck (挂钥匙的孩子). */
function keyString(c: Ctx): void {
  const [, z] = torsoSection(c.spec, 0.18);
  c.part('torso', P.torus(0.105, 0.006, 16, 4), '#d9473f', { at: [0, 0.26, 0.012], rot: [Math.PI / 2 - 0.55, 0, 0], scale: [1.05, 1.0, 1] });
  c.part('torso', P.box(0.022, 0.05, 0.008), '#e8c547', { at: [0, 0.15, z + 0.012] });
  c.part('torso', P.ellipsoid(0.018, 0.018, 0.006, 8, 4), '#e8c547', { at: [0, 0.18, z + 0.01] });
}
/** Short-sleeve sleeve hems. */
export function sleeveHems(c: Ctx, color: string): void {
  both((_s, side) => c.part(`arm${side}`, P.band(0.06, 0.016, 10), color, { at: [0, -0.1, 0] }));
}

/** Wide button strip and collar for shirts. */
export function collar(c: Ctx, color: string): void {
  const [, z] = torsoSection(c.spec, 0.28);
  both(sign => c.part('torso', P.box(0.07, 0.015, 0.05), color, { at: [sign * 0.04, 0.3, z - 0.005], rot: [0.6, 0, sign * 0.5] }));
}

// ---------------------------------------------------------------- props

const prop = (c: Ctx, name: string, hand: 'handL' | 'handR', local: [number, number, number]) =>
  hangingProp(c, name, hand, local, () => [c.state[`${name}Tilt`] ?? 0, c.state[`${name}Roll`] ?? 0], () => c.state[`${name}Scale`] ?? 1);

function slingshot(c: Ctx): void {
  // tucked in the back pocket: a wooden Y with a red rubber band
  const [, z] = torsoSection(c.spec, -0.06);
  c.part('torso', P.cylinder(0.01, 0.012, 0.14, 5), '#8a5a3c', { at: [0.07, -0.02, -z - 0.012], rot: [0, 0, 0.1] });
  both(sign => c.part('torso', P.cylinder(0.008, 0.01, 0.08, 5), '#8a5a3c', { at: [0.07 + sign * 0.022, 0.08, -z - 0.012], rot: [0, 0, -sign * 0.45] }));
  c.part('torso', P.box(0.055, 0.008, 0.008), '#d9473f', { at: [0.07, 0.1, -z - 0.018] });
}

// ---------------------------------------------------------------- the kids

function face(c: Ctx): void { c.attach('head', 'head', [0, c.head.cy, 0]); c.attach('hand', 'handR', [0, -0.05, 0]); }

/** Common kid animation: restless weight shifts and tiny hops while idle. */
function fidget(a: Parameters<NonNullable<HumanoidSpec['animate']>>[1], F: Parameters<NonNullable<HumanoidSpec['animate']>>[0], energy = 1): void {
  const idle = (1 - a.walkW) * (1 - a.air);
  const sway = Math.sin(a.t * 1.3 + a.spec.scale * 9) * 0.035 * idle * energy;
  F.addRot(a.ix.torso, 0, sway, sway * 0.4);
  const hop = Math.max(0, Math.sin(a.t * 2.2 + a.spec.scale * 5)) ** 8 * 0.018 * idle * energy * (1 - a.w.talk);
  F.addPos(a.ix.body, 0, hop, 0);
}

/** Kids' default body tweaks: lively gait. */
const KID = { build: 'child' as const };

/** Ponytail (马尾): hair pulled back, a tail tied high at the back. */
export function ponytail(c: Ctx, color = HAIR, tie = '#e0524a'): void {
  const { head } = c;
  if (modelHair(c, 'ponytail', { main: color }, 'head', { scale: head.ry / 0.225 })) {
    const tail = c.bone('tail', 'head', [0, head.cy + 0.08, -head.rz - 0.01], 'XZY');
    modelHair(c, 'tail', { main: color, accent: tie }, tail);
    return;
  }
  skullShell(c, () => color, { grow: 0.022, cutY: 0.06, seg: 20 });
  skullShell(c, () => shade(color, 0.92), { grow: 0.018, cutY: -0.04, seg: 18, arc: [Math.PI * 0.5 + 0.5, Math.PI - 1.0] });
  const tail = c.bone('tail', 'head', [0, head.cy + 0.08, -head.rz - 0.01], 'XZY');
  c.part(tail, P.ellipsoid(0.04, 0.035, 0.04, 8, 5), tie);
  c.part(tail, P.lathe([{ r: 0.02, y: 0.0 }, { r: 0.055, y: -0.06 }, { r: 0.05, y: -0.16 }, { r: 0.028, y: -0.24 }, { r: 0, y: -0.27 }], 9), color, { at: [0, -0.01, -0.02] });
}

/** Short bob (短发) with a straight fringe, ending at the jaw. */
export function bob(c: Ctx, color = HAIR): void {
  const { head } = c;
  if (modelHair(c, 'bob', { main: color }, 'head', { scale: head.ry / 0.225 })) return;
  skullShell(c, () => color, { grow: 0.026, cutY: 0.09, seg: 22 });
  skullShell(c, () => shade(color, 0.92), { grow: 0.03, cutY: -0.13, seg: 22, arc: [Math.PI * 0.5 + 0.3, Math.PI - 0.6] });
  for (let i = -3; i <= 3; i++) {
    const p = c.headPoint(i * 0.042, head.cy + 0.1, 0.022);
    c.part('head', P.ellipsoid(0.034, 0.032, 0.022, 6, 4), color, { at: p.at, rot: p.rot });
  }
}

/** Wardrobe hair styles. */
export function hairStyle(c: Ctx, style: HairStyle): void {
  switch (style) {
    case 'bowl': bowlCut(c); break;
    case 'buzz': buzzCut(c); break;
    case 'flat': flatTop(c); break;
    case 'part': sideParting(c); break;
    case 'braids': braids(c); break;
    case 'ponytail': ponytail(c); break;
    case 'bob': bob(c); break;
  }
}

/** You: dressed from the wardrobe (default: bowl cut, white T-shirt with a blue
 * chest band, navy shorts, sandals), a key on a red string. */
export function playerSpec(look: WardrobeState = DEFAULT_WARDROBE): HumanoidSpec {
  return {
    id: 'player', ...KID, scale: 1.0, headScale: 1.1, alive: true, hero: 'player', eye: 1.35,
    skin: SKIN, shirt: '#f7f4ec', pants: '#2e3f78', shoes: '#9b5a3a',
    outfit: wardrobeOutfit(look),
    blush: '#f59a8c', torso: { w: 0.98, d: 0.98 },
    gait: { freq: 1.12, swing: 1.05, bob: 1.1 },
    reach: 1.6,
    decorate(c) {
      // the generated hero has its own hair; the key string would float off its loose shirt
      if (!c.hero) hairStyle(c, look.hair);
      if (!c.hero && TOPS[look.top].kind !== 'jacket') keyString(c);
      // carried things (shown by pose.carrying)
      const pole = prop(c, 'pole', 'handR', [0, -0.04, 0.03]);
      c.part(pole, P.cylinder(0.024, 0.028, 3.0, 6), '#d8b56a', { at: [0, 0.6, 0.3], rot: [-0.55, 0, 0] });
      const car = prop(c, 'car', 'handR', [-0.08, -0.06, 0.06]);
      c.part(car, P.box(0.16, 0.05, 0.3), '#2f6fd1', { at: [0, 0.02, 0] });
      c.part(car, P.box(0.12, 0.05, 0.14), '#f2f2f2', { at: [0, 0.06, -0.02] });
      both(sign => { for (const z of [-0.1, 0.1]) c.part(car, P.cylinder(0.04, 0.04, 0.03, 8), '#2a2c3a', { at: [sign * 0.09, 0, z], rot: [0, 0, Math.PI / 2] }); });
      const shuttle = prop(c, 'shuttle', 'handR', [0, -0.04, 0.03]);
      c.part(shuttle, P.cylinder(0.04, 0.05, 0.04, 8), '#e0524a');
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; c.part(shuttle, P.box(0.012, 0.16, 0.03), i % 2 ? '#f6d36a' : '#5cb0e0', { at: [Math.cos(a) * 0.04, 0.09, Math.sin(a) * 0.04], rot: [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4] }); }
      const ice = prop(c, 'ice', 'handR', [0, -0.04, 0.02]);
      c.part(ice, P.box(0.012, 0.09, 0.012), '#e8d6a8', { at: [0, 0.0, 0] });
      for (const sx of [-0.028, 0.028]) c.part(ice, P.box(0.05, 0.13, 0.035), '#f2efe2', { at: [sx, 0.1, 0] });
      face(c);
    },
    animate(F, a) {
      const carrying = a.input.carrying ?? null;
      for (const name of ['pole', 'car', 'shuttle', 'ice'] as const) {
        // TEMPORARY: the goose and the pompom borrow the summer props until their own land
        const want = (name === 'ice' ? carrying === 'food' : name === 'car' ? carrying === 'goose' : name === 'shuttle' ? carrying === 'pompom' : carrying === name) ? 1 : 0;
        a.state[`${name}Scale`] = a.ease(name, want, 8);
      }
      a.state.poleTilt = a.spring('poleTilt', 0.05 * a.accel - 0.1 * a.walkW, 40, 5);
      if (a.has('tail')) F.rot(a.ix.tail, 0.2 + a.spring('tail', -0.08 * a.accel - 0.4 * a.bobVel + 0.15 * Math.sin(a.phase * 2) * a.walkW, 60, 4.5), 0, 0.15 * Math.sin(a.phase) * a.walkW);
      if (a.has('braidL')) { const s = a.spring('braids', -0.06 * a.accel - 0.2 * a.bobVel + 0.12 * Math.sin(a.phase * 2) * a.walkW, 50, 4.5); F.rot(a.ix.braidL, 0.15 + s, 0, 0.12); F.rot(a.ix.braidR, 0.15 + s, 0, -0.12); }
      fidget(a, F, 0.6);
    },
  };
}
export const player: HumanoidSpec = playerSpec();

/** 阿远: buzz cut, navy-and-white sailor stripes, khaki shorts, white sneakers, slingshot. */
export const ahong: HumanoidSpec = {
  id: 'ahong', ...KID, scale: 1.02, headScale: 1.06,
  skin: TAN, shirt: '#f4f2ea', pants: '#b9a272', shoes: '#f4f2ea',
  outfit: { top: TOPS.sailor, bottom: BOTTOMS.khakiShorts, shoes: { kind: 'sneaker', color: '#f4f2ea', accent: '#d9473f' }, socks: '#f6f4ec' },
  blush: '#e9927e', torso: { w: 0.98 },
  gait: { freq: 1.1, swing: 1.1, bob: 1.05 },
  decorate(c) {
    buzzCut(c);
    slingshot(c);
    face(c);
  },
  animate(F, a) { fidget(a, F, 1.2); },
};

/** 小胖: round, white vest, red shorts, flip-flops, a mung-bean popsicle. */
export const ahao: HumanoidSpec = {
  id: 'ahao', ...KID, scale: 0.98, headScale: 1.14,
  skin: SKIN, shirt: '#f8f6f0', pants: '#d9473f', shoes: '#3c78c4',
  outfit: { top: TOPS.singlet, bottom: BOTTOMS.redShorts, shoes: SHOES.flipflops },
  blush: '#f2806f', torso: { w: 1.28, d: 1.22, belly: 0.06 }, arm: 1.22, leg: 1.2,
  gait: { freq: 1.0, swing: 0.9, bob: 1.25 },
  decorate(c) {
    bowlCut(c, '#1e1a18');
    const ice = prop(c, 'ice', 'handR', [0, -0.04, 0.02]);
    c.part(ice, P.box(0.012, 0.09, 0.012), '#e8d6a8');
    c.part(ice, P.box(0.08, 0.13, 0.035), '#8cc47a', { at: [0, 0.11, 0] });
    face(c);
  },
  animate(F, a) {
    // licks the popsicle now and then (unless doing something else with his arms)
    const free = 1 - Math.max(a.w.wave, a.w.cheer, a.w.shout, a.w.cry, a.w.hide, a.w.cover, a.w.carry, a.w.slap, a.w.hop, a.w.work, a.w.sit);
    const lick = smoothstep(0.6, 0.95, Math.sin(a.t * 0.9)) * free * (1 - a.walkW * 0.6);
    F.mixRot(a.ix.armR, -1.25, 0, -0.35, 0.65 * free);
    F.mixRot(a.ix.foreR, -1.5 - 0.5 * lick, 0, 0, 0.65 * free);
    F.addRot(a.ix.head, 0.12 * lick, -0.15 * lick, 0);
    a.state.iceScale = a.ease('ice', a.input.holding === false ? 0 : 1, 6);
    a.state.iceTilt = 0.4;
    fidget(a, F, 0.5);
  },
};

/** 大强: tall and tanned, green polo, black trousers rolled up, flat top, a fat stack of cards. */
export const ayan: HumanoidSpec = {
  id: 'ayan', ...KID, scale: 1.08, headScale: 1.0, legLength: 1.05,
  skin: SKIN_DARK, shirt: '#3f6e4a', pants: '#2c2c34', shoes: '#f0ede4',
  outfit: { top: TOPS.greenPolo, bottom: BOTTOMS.rolledBlack, shoes: { kind: 'sneaker', color: '#f0ede4', accent: '#3c78c4' }, socks: '#f6f4ec' },
  blush: null, torso: { w: 1.04 },
  gait: { freq: 0.95, swing: 1.0, bob: 0.9 },
  decorate(c) {
    flatTop(c);
    const cards = prop(c, 'cards', 'handL', [0, -0.05, 0.03]);
    for (let i = 0; i < 6; i++) c.part(cards, P.box(0.1, 0.008, 0.07), ['#f2c14a', '#e0524a', '#4c8fd1', '#f6f2e6', '#7bc46a', '#c9a0e0'][i], { at: [0, i * 0.009, 0], rot: [0, i * 0.12, 0] });
    face(c);
  },
  stances: {},
  animate(F, a) {
    a.state.cardsTilt = 0.1;
    fidget(a, F, 0.4);
  },
};

/** 小博: big round glasses, checked shirt buttoned to the top, suspender shorts, high socks. */
export const ahai: HumanoidSpec = {
  id: 'ahai', ...KID, scale: 0.95, headScale: 1.12,
  skin: SKIN, shirt: '#e9edf2', pants: '#7a5a3c', shoes: '#4a3a30',
  outfit: {
    top: { kind: 'shirt', color: '#e9edf2', sleeve: 'short', stripes: { color: '#8fa8d6', every: 0.04, width: 0.008 }, buttons: '#f6f8fb', tucked: true },
    bottom: BOTTOMS.suspenderShorts, shoes: { kind: 'leather', color: '#4a3a30' }, socks: '#f6f4ec', sockHeight: 0.13,
  },
  blush: '#f59a8c', torso: { w: 0.94 },
  gait: { freq: 1.15, swing: 0.85, bob: 1.0 },
  decorate(c) {
    const { head } = c;
    sideParting(c);
    // big round glasses
    both(sign => {
      const p = c.headPoint(sign * 0.095 * head.rx / 0.245, head.cy + 0.015, 0.018);
      c.ink('head', P.torus(0.052, 0.007, 14, 4), { at: p.at, rot: p.rot });
    });
    const bridge = c.headPoint(0, head.cy + 0.03, 0.03);
    c.ink('head', P.box(0.05, 0.007, 0.007), { at: bridge.at });
    const car = prop(c, 'car', 'handR', [-0.06, -0.05, 0.05]);
    c.part(car, P.box(0.14, 0.045, 0.26), '#2f6fd1', { at: [0, 0.02, 0] });
    c.part(car, P.box(0.1, 0.045, 0.12), '#f2f2f2', { at: [0, 0.055, -0.02] });
    c.part(car, P.box(0.17, 0.01, 0.05), '#e0524a', { at: [0, 0.06, -0.12] });
    face(c);
  },
  animate(F, a) {
    a.state.carScale = a.ease('car', a.input.holding === false ? 0 : 1, 6);
    // pushes his glasses up now and then
    const push = smoothstep(0.85, 0.99, Math.sin(a.t * 0.5 + 2)) * (1 - a.walkW) * (1 - Math.max(a.w.talk, a.w.cheer, a.w.cry, a.w.hide, a.w.cover, a.w.hop));
    F.mixRot(a.ix.armL, -1.6, 0, 0.2, push);
    F.mixRot(a.ix.foreL, -2.6, 0, 0, push);
    fidget(a, F, 0.5);
  },
};

/** 阿敏: two braids with red ties, pink floral dress, red sandals, rubber bands on the wrist. */
export const ajuan: HumanoidSpec = {
  id: 'ajuan', ...KID, scale: 0.98, headScale: 1.1,
  skin: SKIN, shirt: '#f2a7b8', pants: SKIN, shoes: '#d9473f',
  outfit: { top: TOPS.floralDress, bottom: { kind: 'none', color: SKIN }, shoes: { kind: 'sandal', color: '#d9473f' } },
  blush: '#f58f8c', torso: { w: 0.94 },
  gait: { freq: 1.18, swing: 1.0, bob: 1.1 },
  decorate(c) {
    braids(c);
    c.part('foreL', P.torus(0.05, 0.01, 10, 4), '#f2d04a', { at: [0, -0.07, 0], rot: [Math.PI / 2, 0, 0] });
    c.part('foreL', P.torus(0.05, 0.01, 10, 4), '#f2d04a', { at: [0, -0.05, 0], rot: [Math.PI / 2, 0, 0] });
    face(c);
  },
  animate(F, a) {
    const s = a.spring('braids', -0.06 * a.accel - 0.2 * a.bobVel + 0.12 * Math.sin(a.phase * 2) * a.walkW + 0.25 * a.w.hop * Math.sin(a.t * 6.9), 50, 4.5);
    if (a.has('braidL')) { F.rot(a.ix.braidL, 0.15 + s, 0, 0.12); F.rot(a.ix.braidR, 0.15 + s, 0, -0.12); }
    fidget(a, F, 0.9);
  },
};

/** 妞妞: the littlest, a sprout ponytail, yellow pinafore over a white blouse, red shoes, a shuttlecock. */
export const arui: HumanoidSpec = {
  id: 'arui', ...KID, scale: 0.84, headScale: 1.18, legLength: 0.94,
  skin: SKIN, shirt: '#f8f4ea', pants: SKIN, shoes: '#d9473f',
  outfit: {
    top: { kind: 'tee', color: '#f8f4ea', sleeve: 'short', trim: '#f2c13a', tucked: true },
    bottom: { kind: 'skirt', color: '#f2c13a', length: 0.15, flare: 0.05, suspenders: '#f2c13a' },
    shoes: { kind: 'leather', color: '#d9473f' }, socks: '#f8f4ea', sockHeight: 0.05,
  },
  blush: '#f4847c', torso: { w: 1.0, d: 1.0, belly: 0.02 }, arm: 0.95,
  gait: { freq: 1.35, swing: 1.0, bob: 1.3 },
  decorate(c) {
    const { spec } = c;
    sproutTuft(c);
    // pinafore bib with two red buttons
    const [, z] = torsoSection(spec, 0.12);
    c.part('torso', P.box(0.16, 0.14, 0.012), '#f2c13a', { at: [0, 0.07, z + 0.008] });
    both(sign => c.part('torso', P.ellipsoid(0.014, 0.014, 0.008, 6, 4), '#e0524a', { at: [sign * 0.06, 0.12, z + 0.016] }));
    const shuttle = prop(c, 'shuttle', 'handR', [0, -0.04, 0.03]);
    c.part(shuttle, P.cylinder(0.035, 0.045, 0.035, 8), '#e0524a');
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; c.part(shuttle, P.box(0.01, 0.13, 0.025), i % 2 ? '#f6d36a' : '#5cb0e0', { at: [Math.cos(a) * 0.035, 0.08, Math.sin(a) * 0.035], rot: [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4] }); }
    face(c);
  },
  animate(F, a) {
    a.state.shuttleScale = a.ease('shuttle', a.input.holding === false ? 0 : 1, 6);
    if (a.has('tuft')) F.rot(a.ix.tuft, a.spring('tuft', -0.08 * a.accel - 0.3 * a.bobVel, 70, 4) + 0.05 * Math.sin(a.t * 3), 0, 0);
    fidget(a, F, 1.4);
  },
};

void clamp; void damp;
export type { GestureFn };
