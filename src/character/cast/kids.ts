import * as P from '../parts';
import { both, hangingProp } from './common';
import type { Ctx, HumanoidSpec } from '../humanoid';
import { sectionOf, shade, skullShell, torsoRing, torsoSection } from '../humanoid';
import { DEFAULT_WARDROBE, TOPS, wardrobeOutfit, type HairStyle, type WardrobeState } from '../outfit';
import { type GestureFn } from '../animator';
import { modelHair } from '../modelBody';
import { animateCostume, yinggeCostume } from '../costume';
import type { Bone } from '../skin';

/** The kids' yingge troupe. Shared hair cuts and clothing helpers, then one spec
 * per child. Every kid has one signature thing (yingge sticks, a homework roll, a
 * skewer of beef balls, the lion-head goose, a red pompom) so they read in a line
 * from afar; costume.ts adds the parade costume and face paint. */

const SKIN = '#f6d1ad', TAN = '#e8b88c', SKIN_DARK = '#dba67c';
const HAIR = '#2b2420', HAIR_BROWN = '#4a3426';

type Animate = NonNullable<HumanoidSpec['animate']>;

// ---------------------------------------------------------------- hair

/** 西瓜头: a bowl cut with a straight fringe above the brows and longer at the back. */
export function bowlCut(c: Ctx, color = HAIR): void {
  if (c.hero) return; // a generated hero has its own hair
  const { head } = c;
  if (modelHair(c, 'bowl', { main: color }, 'head', { scale: head.ry / 0.225 })) return;
  skullShell(c, y => (y > 0.18 ? color : shade(color, 0.92)), { grow: 0.026, cutY: 0.085, seg: 20 });
  skullShell(c, () => shade(color, 0.9), { grow: 0.02, cutY: -0.06, seg: 20, arc: [Math.PI * 0.5 + 0.35, Math.PI - 0.7] });
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.045 * head.rx / 0.245;
    const p = c.headPoint(x, head.cy + 0.105 * head.ry / 0.225, 0.02);
    c.part('head', P.ellipsoid(0.034, 0.03, 0.022, 6, 4), color, { at: p.at, rot: p.rot });
  }
}

/** 寸头: very short, a dark fuzz hugging the skull. */
export function buzzCut(c: Ctx, color = HAIR): void {
  if (c.hero) return; // a generated hero has its own hair
  if (modelHair(c, 'buzz', { main: color }, 'head', { scale: c.head.ry / 0.225 })) return;
  skullShell(c, y => (y > 0.1 ? color : shade(color, 1.15)), { grow: 0.012, cutY: 0.04, seg: 18 });
}

/** 板寸: crew cut with a flat top. */
export function flatTop(c: Ctx, color = HAIR): void {
  if (c.hero) return; // a generated hero has its own hair
  const { head } = c;
  if (modelHair(c, 'flat', { main: color }, 'head', { scale: head.ry / 0.225 })) return;
  skullShell(c, () => color, { grow: 0.018, cutY: 0.07, seg: 18 });
  c.part('head', P.cylinder(head.rx * 0.78, head.rx * 0.9, 0.06, 14), color, { at: [0, head.cy + head.ry - 0.005, -0.01], scale: [1, 1, head.rz / head.rx] });
}

/** Neat side parting with a swoop over the forehead. */
export function sideParting(c: Ctx, color = HAIR_BROWN): void {
  if (c.hero) return; // a generated hero has its own hair
  const { head } = c;
  if (modelHair(c, 'part', { main: color }, 'head', { scale: head.ry / 0.225 })) return;
  skullShell(c, () => color, { grow: 0.022, cutY: 0.08, seg: 18 });
  const p = c.headPoint(-0.06 * head.rx / 0.245, head.cy + 0.13 * head.ry / 0.225, 0.02);
  c.part('head', P.ellipsoid(0.13, 0.05, 0.06, 8, 5), color, { at: p.at, rot: [p.rot[0], p.rot[1], 0.25] });
  skullShell(c, () => shade(color, 0.92), { grow: 0.016, cutY: -0.02, seg: 18, arc: [Math.PI * 0.5 + 0.4, Math.PI - 0.8] });
}

/** Two braids with red hair ties (红头绳). */
export function braids(c: Ctx, color = HAIR, tie = '#d9473f'): void {
  if (c.hero) return; // a generated hero has its own hair
  const { head } = c;
  if (modelHair(c, 'braids', { main: color }, 'head', { scale: head.ry / 0.225 })) {
    both((sign, side) => {
      const root = c.bone(`braid${side}`, 'head', [sign * (head.rx - 0.02), head.cy - 0.05, -0.1], 'XZY');
      modelHair(c, 'braid', { main: color, accent: tie }, root, undefined, sign < 0);
    });
    return;
  }
  skullShell(c, () => color, { grow: 0.022, cutY: 0.05, seg: 20 });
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
  if (c.hero) return; // a generated hero has its own hair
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

/** Ponytail (马尾): hair pulled back, a tail tied high at the back. */
export function ponytail(c: Ctx, color = HAIR, tie = '#e0524a'): void {
  if (c.hero) return; // a generated hero has its own hair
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
  if (c.hero) return; // a generated hero has its own hair
  const { head } = c;
  if (modelHair(c, 'bob', { main: color }, 'head', { scale: head.ry / 0.225 })) return;
  skullShell(c, () => color, { grow: 0.026, cutY: 0.09, seg: 22 });
  skullShell(c, () => shade(color, 0.92), { grow: 0.03, cutY: -0.13, seg: 22, arc: [Math.PI * 0.5 + 0.3, Math.PI - 0.6] });
  for (let i = -3; i <= 3; i++) {
    const p = c.headPoint(i * 0.042, head.cy + 0.1, 0.022);
    c.part('head', P.ellipsoid(0.034, 0.032, 0.022, 6, 4), color, { at: p.at, rot: p.rot });
  }
}

/** Two little buns (两个小髻) high on the head, tied with red string, over a bob. */
export function twoBuns(c: Ctx, color = HAIR, tie = '#d6382e'): void {
  if (c.hero) return; // a generated hero has its own hair
  const { head } = c;
  bob(c, color);
  both((sign, side) => {
    const bun = c.bone(`bun${side}`, 'head', [sign * head.rx * 0.62, head.cy + head.ry * 1.0, -0.02], 'XZY');
    c.part(bun, P.ellipsoid(0.085, 0.08, 0.085, 8, 6), color, { at: [0, 0.04, 0] });
    c.part(bun, P.torus(0.055, 0.012, 10, 4), tie, { at: [0, -0.01, 0], rot: [Math.PI / 2, 0, 0] });
  });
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
/** Short-sleeve sleeve hems. */
export function sleeveHems(c: Ctx, color: string): void {
  both((_s, side) => c.part(`arm${side}`, P.band(0.06, 0.016, 10), color, { at: [0, -0.1, 0] }));
}
/** Wide button strip and collar for shirts. */
export function collar(c: Ctx, color: string): void {
  const [, z] = torsoSection(c.spec, 0.28);
  both(sign => c.part('torso', P.box(0.07, 0.015, 0.05), color, { at: [sign * 0.04, 0.3, z - 0.005], rot: [0.6, 0, sign * 0.5] }));
}

/** A plain black cloth headband (Ahong wears his 勒头 all day). */
function headband(c: Ctx): void {
  if (c.hero) return; // a generated hero has its own hair
  const { head } = c;
  const y = head.cy + head.ry * 0.42;
  const k = Math.sqrt(1 - 0.42 ** 2);
  c.part('head', P.lathe([{ r: 1, y: 0.04 }, { r: 1.02, y: 0 }, { r: 1, y: -0.04 }], 18, head.rx * k + 0.035, head.rz * k + 0.035), '#1f1d22', { at: [0, y, 0] });
}

// ---------------------------------------------------------------- props

const prop = (c: Ctx, name: string, hand: 'handL' | 'handR', local: [number, number, number]) =>
  hangingProp(c, name, hand, local, () => [c.state[`${name}Tilt`] ?? 0, c.state[`${name}Roll`] ?? 0], () => c.state[`${name}Scale`] ?? 1);

const GOOSE = { body: '#8a7b6c', wing: '#6c5f53', breast: '#f1ece2', neck: '#efe9de', knob: '#26232a', beak: '#e8892e', foot: '#e8892e' };

/** A lion-head goose (狮头鹅) hugged against the chest: grey-brown body, white breast and
 * neck, the black knob and dewlap that give the breed its name, an orange beak. Built on
 * a bone in torso space (real-world units), facing +Z; shown by scaling the bone. */
export function huggedGoose(c: Ctx, name: string): Bone {
  const bone = c.bone(name, 'torso', [0, 0, 0], 'XYZ');
  bone.design = undefined;
  const g = (raw: ReturnType<typeof P.box>, color: string, at: [number, number, number], rot?: [number, number, number]) => c.part(bone, raw, color, { at, rot });
  // measured heroes carry their torso joint higher: hold the goose a little lower, against their chest
  const z0 = c.section ? sectionOf(c, 0.1)[1] * 0.63 + 0.12 : 0.17, y0 = c.section ? -0.1 : 0.06;
  g(P.ellipsoid(0.17, 0.12, 0.2, 10, 6), GOOSE.body, [0, y0, z0 - 0.02]);
  g(P.ellipsoid(0.13, 0.1, 0.12, 8, 5), GOOSE.breast, [0, y0 - 0.02, z0 + 0.1]);
  both(sign => g(P.ellipsoid(0.05, 0.08, 0.17, 6, 4), GOOSE.wing, [sign * 0.14, y0 + 0.03, z0 - 0.04], [0.2, 0, sign * 0.2]));
  g(P.cone(0.06, 0.12, 6), GOOSE.wing, [0, y0 + 0.07, z0 - 0.22], [-1.9, 0, 0]);
  // neck rising from the breast, head looking forward over the arms
  g(P.cylinder(0.045, 0.06, 0.2, 7), GOOSE.neck, [0, y0 + 0.17, z0 + 0.16], [0.35, 0, 0]);
  g(P.ellipsoid(0.065, 0.06, 0.08, 7, 5), GOOSE.neck, [0, y0 + 0.28, z0 + 0.22]);
  g(P.ellipsoid(0.055, 0.045, 0.05, 6, 4), GOOSE.knob, [0, y0 + 0.33, z0 + 0.25]);
  both(sign => g(P.ellipsoid(0.03, 0.035, 0.03, 5, 3), GOOSE.knob, [sign * 0.05, y0 + 0.27, z0 + 0.25]));
  g(P.ellipsoid(0.04, 0.03, 0.04, 5, 3), GOOSE.knob, [0, y0 + 0.21, z0 + 0.24]);
  g(P.cone(0.032, 0.09, 5), GOOSE.beak, [0, y0 + 0.28, z0 + 0.32], [Math.PI / 2, 0, 0]);
  both(sign => c.ink(bone, P.ellipsoid(0.01, 0.012, 0.008, 4, 3), { at: [sign * 0.045, y0 + 0.3, z0 + 0.26] }));
  both(sign => g(P.box(0.05, 0.012, 0.06), GOOSE.foot, [sign * 0.06, y0 - 0.12, z0 + 0.04]));
  return bone;
}

/** A skewer of beef balls (牛肉丸) on a bamboo stick. */
function beefSkewer(c: Ctx, name: string, hand: 'handL' | 'handR'): void {
  const skewer = prop(c, name, hand, [0, -0.04, 0.02]);
  c.part(skewer, P.cylinder(0.006, 0.006, 0.26, 5), '#d9b77a', { at: [0, 0.08, 0] });
  for (let i = 0; i < 4; i++) c.part(skewer, P.ellipsoid(0.03, 0.03, 0.03, 8, 6), i % 2 ? '#8a6f5c' : '#7b604e', { at: [0, 0.07 + i * 0.055, 0] });
}

/** A red pompom (绒球) held in a fist. */
function pompomProp(c: Ctx, name: string, hand: 'handL' | 'handR'): void {
  const pom = prop(c, name, hand, [0, -0.06, 0.03]);
  c.part(pom, P.ellipsoid(0.07, 0.065, 0.07, 7, 5), '#d6382e', { at: [0, 0.02, 0] });
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; c.part(pom, P.ellipsoid(0.03, 0.03, 0.03, 5, 3), '#e2483c', { at: [Math.cos(a) * 0.055, 0.02 + Math.sin(a * 2) * 0.02, Math.sin(a) * 0.055] }); }
}

/** A small blue-rimmed bowl with a few beef balls and a spoon (whatever was just tasted). */
function snackBowl(c: Ctx, name: string, hand: 'handL' | 'handR'): void {
  const bowl = prop(c, name, hand, [0, -0.05, 0.04]);
  c.part(bowl, P.lathe([{ r: 0.0, y: -0.03 }, { r: 0.04, y: -0.03 }, { r: 0.075, y: 0.02 }, { r: 0.07, y: 0.025 }, { r: 0.0, y: 0.0 }], 10), '#f2efe6');
  c.part(bowl, P.band(0.073, 0.012, 10), '#3f6fa8', { at: [0, 0.012, 0] });
  for (let i = 0; i < 3; i++) c.part(bowl, P.ellipsoid(0.022, 0.02, 0.022, 5, 4), '#7b604e', { at: [-0.025 + i * 0.025, 0.025, (i % 2) * 0.015] });
  c.part(bowl, P.box(0.012, 0.004, 0.11), '#f2efe6', { at: [0.03, 0.04, -0.02], rot: [0.5, 0.4, 0] });
}

/** Ahao's homework, rolled into a tube. */
function homeworkRoll(c: Ctx): void {
  const roll = prop(c, 'roll', 'handL', [0, -0.05, 0.02]);
  c.part(roll, P.cylinder(0.028, 0.028, 0.24, 9), '#f4f1e6', { at: [0, 0.04, 0], rot: [0, 0, 0.3] });
  c.part(roll, P.band(0.03, 0.03, 9), '#3f78c4', { at: [-0.012, 0.0, 0], rot: [0, 0, 0.3] });
}

// ---------------------------------------------------------------- the kids

function face(c: Ctx): void { c.attach('head', 'head', [0, c.head.cy, 0]); c.attach('hand', 'handR', [0, -0.05, 0]); }

/** Common kid animation: restless weight shifts and tiny hops while idle. */
function fidget(a: Parameters<Animate>[1], F: Parameters<Animate>[0], energy = 1): void {
  const idle = (1 - a.walkW) * (1 - a.air);
  const sway = Math.sin(a.t * 1.3 + a.spec.scale * 9) * 0.035 * idle * energy;
  F.addRot(a.ix.torso, 0, sway, sway * 0.4);
  const hop = Math.max(0, Math.sin(a.t * 2.2 + a.spec.scale * 5)) ** 8 * 0.018 * idle * energy * (1 - a.w.talk);
  F.addPos(a.ix.body, 0, hop, 0);
}

/** Shared animate for every kid: hair follow-through, costume, fidget. */
function kidAnimate(F: Parameters<Animate>[0], a: Parameters<Animate>[1], energy: number): void {
  if (a.has('tail')) F.rot(a.ix.tail, 0.2 + a.spring('tail', -0.08 * a.accel - 0.4 * a.bobVel + 0.15 * Math.sin(a.phase * 2) * a.walkW, 60, 4.5), 0, 0.15 * Math.sin(a.phase) * a.walkW);
  if (a.has('braidL')) { const s = a.spring('braids', -0.06 * a.accel - 0.2 * a.bobVel + 0.12 * Math.sin(a.phase * 2) * a.walkW, 50, 4.5); F.rot(a.ix.braidL, 0.15 + s, 0, 0.12); F.rot(a.ix.braidR, 0.15 + s, 0, -0.12); }
  if (a.has('bunL')) { const s = a.spring('buns', -0.05 * a.accel - 0.3 * a.bobVel, 70, 4); F.rot(a.ix.bunL, s, 0, 0.05); F.rot(a.ix.bunR, s, 0, -0.05); }
  animateCostume(F, a);
  fidget(a, F, energy);
}

/** Show a bone-built prop (scale its bone) with an eased envelope. */
function showBone(F: Parameters<Animate>[0], a: Parameters<Animate>[1], name: string, want: number, rate = 8): number {
  const w = a.ease(name, want, rate);
  const s = Math.max(1e-4, w);
  F.scale(a.ix[name], s, s, s);
  return w;
}

/** Arms wrapped round a hugged goose. */
function hugArms(F: Parameters<Animate>[0], a: Parameters<Animate>[1], weight: number): void {
  if (weight < 0.01) return;
  F.mixRot(a.ix.armL, -0.95, 0, 0.12, weight); F.mixRot(a.ix.foreL, -1.25, 0, 0, weight);
  F.mixRot(a.ix.armR, -0.95, 0, -0.12, weight); F.mixRot(a.ix.foreR, -1.25, 0, 0, weight);
}

const KID = { build: 'child' as const };
const costumed = (a: Parameters<Animate>[1]) => (a.state.costume ?? 0) > 0.5;

/** You: dressed from the wardrobe (default: a city kid home for the new year — light
 * hoodie, jeans, white sneakers). Carried things are shown by pose.carrying. */
export function playerSpec(look: WardrobeState = DEFAULT_WARDROBE): HumanoidSpec {
  return {
    id: 'player', ...KID, scale: 1.0, headScale: 1.1, alive: true, hero: 'player', eye: 1.35,
    skin: SKIN, shirt: '#d6dde3', pants: '#3f5f8a', shoes: '#f4f2ea',
    outfit: wardrobeOutfit(look),
    blush: '#f59a8c', torso: { w: 0.98, d: 0.98 },
    gait: { freq: 1.12, swing: 1.05, bob: 1.1 },
    reach: 1.6,
    decorate(c) {
      // the generated hero has its own hair
      if (!c.hero) hairStyle(c, look.hair);
      const pole = prop(c, 'pole', 'handR', [0, -0.04, 0.03]);
      c.part(pole, P.cylinder(0.024, 0.028, 3.0, 6), '#d8b56a', { at: [0, 0.6, 0.3], rot: [-0.55, 0, 0] });
      huggedGoose(c, 'goose');
      pompomProp(c, 'pompom', 'handR');
      snackBowl(c, 'food', 'handR');
      face(c);
      yinggeCostume(c, 'player');
    },
    animate(F, a) {
      const carrying = a.input.carrying ?? null;
      for (const name of ['pole', 'pompom', 'food'] as const) a.state[`${name}Scale`] = a.ease(name, carrying === name ? 1 : 0, 8);
      showBone(F, a, 'goose', carrying === 'goose' ? 1 : 0);
      a.state.poleTilt = a.spring('poleTilt', 0.05 * a.accel - 0.1 * a.walkW, 40, 5);
      kidAnimate(F, a, 0.6);
    },
  };
}
export const player: HumanoidSpec = playerSpec();

/** 阿鸿: eighteen, the tall cousin and lead dancer (头槌): black tee, black trousers, a black
 * headband he never takes off, a pair of red-and-black yingge sticks. */
export const ahong: HumanoidSpec = {
  id: 'ahong', ...KID, scale: 1.17, headScale: 0.98, legLength: 1.1, torsoLength: 1.05, hero: 'ahong',
  skin: TAN, shirt: '#24232a', pants: '#2c2c34', shoes: '#f4f2ea',
  outfit: {
    top: { kind: 'tee', color: '#24232a', sleeve: 'short', trim: '#3a3942' },
    bottom: { kind: 'trousers', color: '#2c2c34' },
    shoes: { kind: 'sneaker', color: '#f4f2ea', sole: '#e6e0d2', accent: '#d6382e' }, socks: '#f6f4ec',
  },
  blush: null, torso: { w: 1.02 }, shoulders: 1.1,
  gait: { freq: 1.0, swing: 1.05, bob: 0.95 },
  decorate(c) {
    buzzCut(c);
    headband(c);
    face(c);
    yinggeCostume(c, 'ahong', { sticks: 'always' });
  },
  animate(F, a) { kidAnimate(F, a, 0.9); },
};

/** 阿豪: round, white long-sleeve vest top, red shorts, flip-flops, his winter homework rolled into a tube. */
export const ahao: HumanoidSpec = {
  id: 'ahao', ...KID, scale: 0.98, headScale: 1.14, hero: 'ahao',
  skin: SKIN, shirt: '#f8f6f0', pants: '#d9473f', shoes: '#3c78c4',
  outfit: {
    top: { kind: 'singlet', color: '#f8f6f0' },
    bottom: { kind: 'shorts', color: '#d9473f' },
    shoes: { kind: 'flipflop', color: '#3c78c4' },
  },
  blush: '#f2806f', torso: { w: 1.28, d: 1.22, belly: 0.06 }, arm: 1.22, leg: 1.2,
  gait: { freq: 1.0, swing: 0.9, bob: 1.25 },
  decorate(c) {
    bowlCut(c, '#1e1a18');
    homeworkRoll(c);
    face(c);
    yinggeCostume(c, 'ahao');
  },
  animate(F, a) {
    a.state.rollScale = a.ease('roll', costumed(a) ? 0 : 1, 6);
    a.state.rollTilt = 0.3;
    kidAnimate(F, a, 0.5);
  },
};

/** 阿炎: sturdy and tanned, white apron and sleeve covers from the beef-ball shop, a skewer of beef balls. */
export const ayan: HumanoidSpec = {
  id: 'ayan', ...KID, scale: 1.06, headScale: 1.0, legLength: 1.03, hero: 'ayan', heroColors: { stripe: '#f4f2ea' },
  skin: SKIN_DARK, shirt: '#3f5f8a', pants: '#2c2c34', shoes: '#2a2a30',
  outfit: {
    top: { kind: 'longsleeve', color: '#3f5f8a', sleeve: 'long', collar: 'round' },
    apron: { color: '#f4f2ea', bib: true, tie: '#d9d4c6', length: 0.22, pocket: '#e2ddd0' },
    oversleeves: '#f4f2ea',
    bottom: { kind: 'rolled', color: '#2c2c34', cuff: '#3a3a44' },
    shoes: { kind: 'boot', color: '#2a2a30' },
  },
  blush: null, torso: { w: 1.08, d: 1.04 },
  gait: { freq: 0.95, swing: 1.0, bob: 0.9 },
  decorate(c) {
    flatTop(c);
    beefSkewer(c, 'skewer', 'handL');
    face(c);
    yinggeCostume(c, 'ayan');
  },
  animate(F, a) {
    a.state.skewerScale = a.ease('skewer', costumed(a) ? 0 : 1, 6);
    a.state.skewerTilt = 0.15;
    kidAnimate(F, a, 0.4);
  },
};

/** 阿海: lanky harbor kid, navy-and-white striped tee, rolled trousers, rubber boots;
 * hugs his lion-head goose "Big Head" once he has it back (pose.holding). */
export const ahai: HumanoidSpec = {
  id: 'ahai', ...KID, scale: 1.04, headScale: 1.02, legLength: 1.1, hero: 'ahai',
  skin: TAN, shirt: '#f4f2ea', pants: '#4a5468', shoes: '#2f3a44',
  outfit: {
    top: { kind: 'tee', color: '#f4f2ea', sleeve: 'short', stripes: { color: '#2f4f7e', every: 0.036, width: 0.016 } },
    bottom: { kind: 'rolled', color: '#4a5468', cuff: '#5a6478' },
    shoes: { kind: 'boot', color: '#2f3a44' },
  },
  blush: '#e9927e', torso: { w: 0.9 },
  gait: { freq: 1.1, swing: 1.0, bob: 1.0 },
  decorate(c) {
    sideParting(c, '#231e1b');
    huggedGoose(c, 'goose');
    face(c);
    yinggeCostume(c, 'ahai');
  },
  animate(F, a) {
    // not while dancing in costume (the goose waits at the hall)
    const hug = showBone(F, a, 'goose', a.input.holding === false || costumed(a) ? 0 : 1, 6);
    hugArms(F, a, hug * (1 - Math.max(a.w.wave, a.w.cheer, a.w.shout, a.w.slap, a.w.talk * 0.5)));
    kidAnimate(F, a, 0.5);
  },
};

/** 阿娟: ponytail, red track jacket, jeans, white sneakers; practises with her sticks all day. */
export const ajuan: HumanoidSpec = {
  id: 'ajuan', ...KID, scale: 1.0, headScale: 1.08, hero: 'ajuan',
  skin: SKIN, shirt: '#c8463e', pants: '#3f5f8a', shoes: '#f4f2ea',
  outfit: {
    top: { kind: 'jacket', color: '#c8463e', sleeve: 'long', trim: '#f2efe6', collar: 'mandarin', open: '#f7f4ec' },
    bottom: { kind: 'trousers', color: '#3f5f8a' },
    shoes: { kind: 'sneaker', color: '#f4f2ea', sole: '#e6e0d2', accent: '#c8463e' }, socks: '#f6f4ec',
  },
  blush: '#f58f8c', torso: { w: 0.94 },
  gait: { freq: 1.18, swing: 1.0, bob: 1.1 },
  decorate(c) {
    ponytail(c, HAIR, '#d6382e');
    face(c);
    yinggeCostume(c, 'ajuan', { sticks: 'always' });
  },
  animate(F, a) { kidAnimate(F, a, 0.9); },
};

/** 阿蕊: the littlest, two little buns, a yellow padded jacket, red trousers and shoes;
 * holds her red pompom once it is down (pose.holding). */
export const arui: HumanoidSpec = {
  id: 'arui', ...KID, scale: 0.84, headScale: 1.18, legLength: 0.94, hero: 'arui', heroColors: { stripe: '#d6382e' },
  skin: SKIN, shirt: '#f2c13a', pants: '#d9473f', shoes: '#d9473f',
  outfit: {
    top: { kind: 'jacket', color: '#f2c13a', sleeve: 'long', collar: 'mandarin', trim: '#e0a62e', buttons: '#d6382e', hem: -0.09, flowers: { petal: '#f8e9b0', center: '#d6382e' } },
    bottom: { kind: 'trousers', color: '#d9473f' },
    shoes: { kind: 'leather', color: '#d9473f' },
  },
  blush: '#f4847c', torso: { w: 1.06, d: 1.04, belly: 0.03 }, arm: 0.95,
  gait: { freq: 1.35, swing: 1.0, bob: 1.3 },
  decorate(c) {
    twoBuns(c);
    pompomProp(c, 'pompom', 'handR');
    face(c);
    yinggeCostume(c, 'arui');
  },
  animate(F, a) {
    a.state.pompomScale = a.ease('pompom', a.input.holding === false || costumed(a) ? 0 : 1, 6);
    kidAnimate(F, a, 1.4);
  },
};

export type { GestureFn };
void TOPS;
