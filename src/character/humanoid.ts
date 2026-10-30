import { Color, Euler, Matrix4, Object3D, Sphere, Vector3 } from 'three';
import { buildBody, type BodyDims } from './body';
import { buildHeroBody, buildModelBody, heroOf } from './modelBody';
import type { Outfit } from './outfit';
import { PALETTE } from '../art/toon';
import * as P from './parts';
import type { AnimContext, GestureFn, HumanoidAnimator, LayerName } from './animator';
import type { Stance } from '../contracts';
import { Rig, SkinBuilder, type Bone, type Pose, type EulerOrder, type Place, type Raw, type SkinMesh } from './skin';
import type { CharacterMaterials } from './materials';

/** The humanoid rig and its tailored body (body.ts dresses it from the spec's
 * outfit). Hair, faces, hats and props are added by each spec's `decorate`
 * (see cast/*). Units: a child stands about 1.0 tall at scale 1 and a grown-up
 * about 1.2; `spec.scale` resizes the whole character (the root bone's scale).
 * +Y up, +Z face, origin between the feet. Character left is +X.
 *
 * Design units: decorations are authored in each bone's *design* units (the
 * proportions of the first, rounder rig): the head subtree is uniformly scaled
 * by the head unit, torso/limb details are mapped onto the slimmer body by
 * `bone.design`. So a cap or a collar keeps fitting whatever the body. */

/** Old (design) dimensions decorations are authored against. */
export const DIM = {
  hipY: 0.30, thigh: 0.115, shin: 0.11, hipX: 0.085,
  waist: 0.33, neck: 0.30, shoulderX: 0.185, shoulderY: 0.235,
  upperArm: 0.115, foreArm: 0.10, headY: 0.19,
} as const;

export type Build = 'child' | 'adult' | 'elder';

/** Body proportions per build, before the spec's multipliers. */
function proportions(spec: HumanoidSpec): BodyDims & { headUnit: number } {
  const build = spec.build ?? 'child';
  const adult = build !== 'child';
  const legLong = spec.legLength ?? 1;
  const thigh = (adult ? 0.238 : 0.212) * legLong, shin = (adult ? 0.228 : 0.205) * legLong;
  const ankle = adult ? 0.066 : 0.062;
  const torsoH = (adult ? 1.14 : 1.0) * (spec.torsoLength ?? 1);
  const w = spec.torso?.w ?? 1, d = spec.torso?.d ?? 1;
  const shoulders = (adult ? 1.12 : 1.0) * (spec.shoulders ?? 1);
  return {
    ankle, shin, thigh, hipX: (adult ? 0.068 : 0.062) * (0.7 + 0.3 * w), hipY: ankle + shin + thigh,
    waistUp: (adult ? 0.085 : 0.075) * torsoH, crotch: -0.12 * torsoH,
    shoulderY: 0.196 * torsoH, shoulderX: (0.112 * w + 0.016) * (0.55 + 0.45 * shoulders), neckY: 0.252 * torsoH,
    upperArm: (adult ? 0.168 : 0.148) * (spec.armLength ?? 1), foreArm: (adult ? 0.15 : 0.13) * (spec.armLength ?? 1),
    torsoH, w, d, belly: (spec.torso?.belly ?? 0) * 0.7, shoulders, chest: spec.chest ?? 0,
    arm: (spec.arm ?? 1) * (adult ? 1.12 : 1), leg: (spec.leg ?? 1) * (adult ? 1.1 : 1), neck: adult ? 1.2 : 1,
    foot: (adult ? 1.12 : 1) * (spec.footSize ?? 1), hand: adult ? 1.12 : 1,
    headUnit: (adult ? 0.32 : 0.33) * (spec.headUnit ?? 1),
  };
}

export type HumanoidId = 'player' | Exclude<import('../chapter/data').NpcId, 'dog'> | 'marketveg' | 'marketfish' | 'marketbutcher' | 'marketgranny' | 'marketmom';

export interface Gait {
  /** Stride frequency multiplier (small legs scurry faster). */
  freq: number;
  /** Arm/leg swing multiplier. */
  swing: number;
  /** Vertical bob multiplier. */
  bob: number;
}

/** The skull ellipsoid in head design units; `cz` shifts it forward (generated heroes). */
export interface HeadSpec { rx: number; ry: number; rz: number; cy: number; cz?: number }

export interface HumanoidSpec {
  id: HumanoidId;
  scale: number;
  /** Body proportions: child (default), adult, elder (adult with a stoop). */
  build?: Build;
  /** Garments; when absent they are derived from the legacy color fields. */
  outfit?: Outfit;
  /** Proportion multipliers. */
  legLength?: number;
  armLength?: number;
  torsoLength?: number;
  shoulders?: number;
  chest?: number;
  footSize?: number;
  /** Head size multiplier on top of the build's head unit (headScale shapes the head in design units). */
  headUnit?: number;
  skin: string;
  /** Slightly darker/pinker skin for nose and ears. */
  skinShade?: string;
  blush?: string | null;
  shirt: string;
  pants: string;
  shoes: string;
  sleeve?: string;
  /** 'skin' = rolled sleeves (forearm bare); default sleeve color. */
  forearm?: 'sleeve' | 'skin';
  hem?: number;
  torso?: { w?: number; d?: number; belly?: number };
  arm?: number;
  leg?: number;
  headScale?: number;
  gait?: Partial<Gait>;
  /** Legacy: unscaled height of the tallest point; the build now measures it. */
  top?: number;
  /** Extra bounding radius for far props (kite). */
  reach?: number;
  /** Always colored (player). */
  alive?: boolean;
  /** Which mesh of a hero to build: 'full', the low-poly 'low' one, or 'auto' = both (Character.setDetail picks). */
  lod?: 'full' | 'low' | 'auto';
  noNose?: boolean;
  /** No white highlight in the eyes (sleepy or squinting faces). */
  noCatchlight?: boolean;
  noseScale?: number;
  /** Eye dot radii multiplier. */
  eye?: number;
  eyeGap?: number;
  /** Lower leg (boot/sock) color when different from the trousers. */
  shinColor?: string;
  /** Colored (non-ink) eyebrows, e.g. white bushy brows; size multiplier in `browSize`. */
  browColor?: string;
  browSize?: number;
  /** Ledge height used by the 'sit' gesture (hips rest this far above the feet's ground). */
  seat?: number;
  /** A whole generated character (art/blender/hero.py, `hero-<name>.bin.gz`) replacing the
   * modelled body, head and hair; the outfit only recolors it. Falls back when not loaded. */
  hero?: string;
  /** Hero slot colors beyond the outfit: accent = hair, button = eyes. */
  heroColors?: Record<string, string>;
  decorate?: (ctx: Ctx) => void;
  /** Character specific gesture layers replacing the defaults. */
  gestures?: Partial<Record<LayerName, GestureFn>>;
  stances?: Partial<Record<Exclude<Stance, 'default'>, GestureFn>>;
  /** Runs after all layers: props, secondary motion, face tweaks. */
  animate?: (final: Pose, a: AnimContext, animator: HumanoidAnimator) => void;
}

export interface Ctx {
  rig: Rig;
  /** Built from a generated hero mesh: it already has its hair and face. */
  hero: boolean;
  skin: SkinBuilder;
  spec: HumanoidSpec;
  head: HeadSpec;
  /** Per-character scratch numbers shared between build closures and the animator. */
  state: Record<string, number>;
  /** Add colored geometry to a bone (body channel). */
  part(bone: string | Bone, raw: Raw, color: string | number | Color, place?: Place): void;
  ink(bone: string | Bone, raw: Raw, place?: Place): void;
  thread(bone: string | Bone, raw: Raw, color: string | number | Color, place?: Place): void;
  bone(name: string, parent: string | Bone, rest: readonly [number, number, number], order?: EulerOrder): Bone;
  /** Point on the head ellipsoid at (x, y) in head-local space with outward yaw/pitch. */
  headPoint(x: number, y: number, lift?: number): { at: [number, number, number]; rot: [number, number, number] };
  /** A generated hero's measured torso: half width, half depth and centre z at torso-design height y. */
  section?: (y: number) => [number, number, number];
  /** Attachments exposed to other modules. */
  attachments: Record<string, { bone: Bone; offset: Matrix4; object: Object3D }>;
  attach(name: string, bone: string | Bone, at: readonly [number, number, number]): Object3D;
}

export const INK = PALETTE.ink;

const TORSO_POINTS = (belly: number): [number, number][] => [
  [0, 0.325], [0.075, 0.318], [0.12, 0.295], [0.152, 0.25], [0.163, 0.18], [0.166 + belly * 0.5, 0.10], [0.166 + belly, 0.02],
  [0.158 + belly * 0.6, -0.04], [0.135, -0.085], [0.06, -0.10], [0, -0.103],
];

/** Half-widths (x, z) of the bare torso at torso-local height y. */
export function torsoSection(spec: HumanoidSpec, y: number): [number, number] {
  const points = TORSO_POINTS(spec.torso?.belly ?? 0);
  const w = spec.torso?.w ?? 1, d = (spec.torso?.d ?? 1) * 0.82;
  let r = 0;
  for (let k = 1; k < points.length; k++) {
    const [r1, y1] = points[k - 1], [r2, y2] = points[k];
    if (y <= y1 && y >= y2) { r = r1 + (r2 - r1) * ((y1 - y) / (y1 - y2 || 1)); break; }
  }
  return [r * w, r * d];
}

/** Half-widths (x, z) and centre z of this character's torso at torso-local height y: the
 * hero's measured body, else the modelled one. */
export function sectionOf(c: Ctx, y: number): [number, number, number] {
  if (c.section) return c.section(y);
  const [rx, rz] = torsoSection(c.spec, y);
  return [rx, rz, 0];
}

/** A thin horizontal ring hugging the torso at height y (stripes, belts, hems). */
export function torsoRing(c: Ctx, y: number, thickness: number, color: string | number | Color, lift = 0.006, bone: string | Bone = 'torso'): void {
  const [rx, rz, cz] = sectionOf(c, y);
  const h = thickness / 2;
  c.part(bone, P.lathe([{ r: 1, y: h }, { r: 1, y: -h }], 18, rx + lift, rz + lift), color, { at: [0, y, cz] });
}

/** A cap/hair shell hugging the skull, open below `cutY` (head-local, relative to skull center). */
export function skullShell(c: Ctx, colorOf: (y: number, a: number) => string | number | Color, options: { grow?: number; cutY?: number; seg?: number; rings?: number; arc?: readonly [number, number]; bone?: string | Bone; tilt?: number } = {}): void {
  const { head } = c;
  const g = options.grow ?? 0.02;
  const rings = options.rings ?? 7;
  const cut = Math.acos(clamp01((options.cutY ?? 0.1) / (head.ry + g)));
  const profile: P.ProfilePoint[] = [];
  for (let k = 0; k <= rings; k++) {
    const a = (k / rings) * cut;
    const y = Math.cos(a) * (head.ry + g);
    profile.push({ r: Math.sin(a), y, color: colorOf(y, a) });
  }
  c.part(options.bone ?? 'head', P.lathe(profile, options.seg ?? 16, head.rx + g, head.rz + g, options.arc), '#ffffff', { at: [0, head.cy, 0], rot: [options.tilt ?? 0, 0, 0] });
}

function clamp01(x: number): number { return Math.min(1, Math.max(0, x)); }

export function shade(color: string | number | Color, factor: number): Color {
  return new Color(color as Color).multiplyScalar(factor);
}
export function tint(color: string | number | Color, toward: string | number | Color, amount: number): Color {
  return new Color(color as Color).lerp(new Color(toward as Color), amount);
}

export interface HumanoidBuild {
  dims: BodyDims & { headUnit: number };
  rig: Rig;
  meshes: SkinMesh[];
  spec: HumanoidSpec;
  attachments: Ctx['attachments'];
  height: number;
  head: HeadSpec;
  state: Record<string, number>;
}

function splitProfile(points: [number, number][], hem: number, upper: Color, lower: Color): P.ProfilePoint[] {
  const out: P.ProfilePoint[] = [];
  for (let k = 0; k < points.length; k++) {
    const [r, y] = points[k];
    if (k > 0) {
      const [r0, y0] = points[k - 1];
      if ((y0 - hem) * (y - hem) < 0) {
        const t = (hem - y0) / (y - y0);
        const rr = r0 + (r - r0) * t;
        out.push({ r: rr, y: hem, color: upper }, { r: rr, y: hem, color: lower });
      }
    }
    out.push({ r, y, color: y > hem ? upper : lower });
  }
  return out;
}

/** Garments for specs that only give legacy colors (shirt/pants/sleeves). */
export function legacyOutfit(spec: HumanoidSpec): Outfit {
  const bare = (c?: string) => !c || c === spec.skin;
  const singlet = spec.sleeve !== undefined && bare(spec.sleeve);
  const long = !singlet && spec.forearm !== 'skin';
  const shorts = spec.shinColor !== undefined && spec.shinColor !== spec.pants;
  const socks = shorts && !bare(spec.shinColor) ? spec.shinColor : null;
  return {
    top: { kind: singlet ? 'singlet' : long ? 'longsleeve' : 'tee', color: spec.shirt, sleeve: singlet ? 'none' : long ? 'long' : 'short' },
    bottom: bare(spec.pants) ? { kind: 'none', color: spec.pants } : { kind: shorts ? 'shorts' : 'trousers', color: spec.pants },
    shoes: { kind: 'cloth', color: spec.shoes },
    socks, sockHeight: socks ? 0.12 : undefined,
  };
}

export function buildHumanoid(spec: HumanoidSpec, materials: CharacterMaterials): HumanoidBuild {
  const rig = new Rig();
  const skin = new SkinBuilder(rig);
  const D = proportions(spec);
  const hero = heroOf(spec.hero);
  const J = hero?.rig;
  if (J) {
    // the hero's own skeleton: lengths for the animator, offsets below
    D.hipY = J.hips[1]; D.waistUp = J.torso[1] - J.hips[1]; D.neckY = J.head[1] - J.torso[1];
    D.ankle = J.footL[1]; D.shin = J.shinL[1] - J.footL[1]; D.thigh = J.thighL[1] - J.shinL[1]; D.hipX = J.thighL[0];
    D.shoulderX = J.armL[0]; D.shoulderY = J.armL[1] - J.torso[1];
    D.upperArm = Math.hypot(J.armL[0] - J.foreL[0], J.armL[1] - J.foreL[1]);
    D.foreArm = Math.hypot(J.foreL[0] - J.handL[0], J.foreL[1] - J.handL[1]);
  }
  /** Rest offset of a bone from its parent: the hero's joints, else straight down by `length`. */
  const offset = (name: string, parent: string, fallback: [number, number, number]): [number, number, number] =>
    J ? [J[name][0] - J[parent][0], J[name][1] - J[parent][1], J[name][2] - J[parent][2]] : fallback;
  const hs = spec.headScale ?? 1;
  const head: HeadSpec = { rx: 0.245 * hs, ry: 0.225 * hs, rz: 0.235 * hs, cy: DIM.headY * hs };
  if (J?.skullC && J.skullR) {
    // a hero measured its own skull (hair included): hats, bands and paint sit on it
    const u = D.headUnit;
    Object.assign(head, { rx: J.skullR[0] / u, ry: J.skullR[1] / u, rz: J.skullR[2] / u, cy: (J.skullC[1] - J.head[1]) / u, cz: (J.skullC[2] - J.head[2]) / u });
  }
  const attachments: Ctx['attachments'] = {};
  const boneOf = (b: string | Bone) => (typeof b === 'string' ? rig.bone(b) : b);
  /** Uniform design scale of a bone subtree (head = head unit, props = 1). */
  const unit = new Map<Bone, number>();
  const designPoint = (bone: Bone, at: readonly [number, number, number]): [number, number, number] => {
    const v = new Vector3(...at);
    if (bone.design) v.applyMatrix4(bone.design);
    return [v.x, v.y, v.z];
  };

  const state: Record<string, number> = {};
  const ctx: Ctx = {
    rig, skin, spec, head, attachments, state, hero: !!hero,
    part: (bone, raw, color, place) => skin.add('body', boneOf(bone), raw, color, place, true),
    ink: (bone, raw, place) => skin.add('ink', boneOf(bone), raw, INK, place, true),
    thread: (bone, raw, color, place) => skin.add('thread', boneOf(bone), raw, color, place, true),
    bone: (name, parent, rest, order = 'XZY') => {
      const p = boneOf(parent);
      const child = rig.add(name, p, designPoint(p, rest), order);
      const u = unit.get(p) ?? 1;
      unit.set(child, u);
      if (u !== 1) child.design = new Matrix4().makeScale(u, u, u);
      return child;
    },
    headPoint(x, y, lift = 0) {
      const dy = y - head.cy;
      const q = 1 - (x / head.rx) ** 2 - (dy / head.ry) ** 2;
      const z = head.rz * Math.sqrt(Math.max(0.02, q));
      const nx = x / head.rx ** 2, ny = dy / head.ry ** 2, nz = z / head.rz ** 2;
      const length = Math.hypot(nx, ny, nz);
      return {
        at: [x + (nx / length) * lift, y + (ny / length) * lift, (head.cz ?? 0) + z + (nz / length) * lift],
        rot: [-Math.asin(ny / length), Math.atan2(nx, nz), 0],
      };
    },
    attach(name, bone, at) {
      const object = new Object3D();
      object.name = name;
      const b = boneOf(bone);
      const [x, y, z] = designPoint(b, at);
      attachments[name] = { bone: b, offset: new Matrix4().makeTranslation(x, y, z), object };
      return object;
    },
  };

  // --- Skeleton -----------------------------------------------------------
  const root = rig.add('root', null, [0, 0, 0], 'YXZ');
  const body = rig.add('body', root, [0, 0, 0], 'YXZ');
  const hips = rig.add('hips', body, offset('hips', 'body', [0, D.hipY, 0]), 'YXZ');
  const torso = rig.add('torso', body, offset('torso', 'body', [0, D.hipY + D.waistUp, 0]), 'YXZ');
  const headBone = rig.add('head', torso, offset('head', 'torso', [0, D.neckY, 0]), 'YXZ');
  const pair = (name: string, parent: { L: Bone; R: Bone } | Bone, from: string, fallback: [number, number, number]) => {
    const p = (k: 'L' | 'R') => ('L' in parent ? parent[k] : parent);
    const at = (k: 'L' | 'R'): [number, number, number] => {
      const o = offset(`${name}L`, 'L' in parent ? `${from}L` : from, fallback);
      return k === 'L' ? o : [-o[0], o[1], o[2]];
    };
    return { L: rig.add(`${name}L`, p('L'), at('L')), R: rig.add(`${name}R`, p('R'), at('R')) };
  };
  const thigh = pair('thigh', hips, 'hips', [D.hipX, 0, 0]);
  const shin = pair('shin', thigh, 'thigh', [0, -D.thigh, 0]);
  const foot = pair('foot', shin, 'shin', [0, -D.shin, 0]);
  const arm = pair('arm', torso, 'torso', [D.shoulderX, D.shoulderY, 0]);
  const fore = pair('fore', arm, 'arm', [0, -D.upperArm, 0]);
  const hand = pair('hand', fore, 'fore', [0, -D.foreArm, 0]);

  // design mappings (old proportions -> this body)
  const tw = spec.torso?.w ?? 1;
  const sections = J ? Object.keys(J).filter(k => /^sec\d+$/.test(k)).map(k => J[k] as unknown as [number, number, number, number]).sort((a, b) => a[0] - b[0]) : [];
  // a measured hero maps the design torso (bottom -0.103 .. collar 0.325) onto its own hips .. neck
  const torsoSy = sections.length > 1 ? (J!.head[1] - J!.hips[1] + 0.01) / 0.428 : D.torsoH * (0.262 + 0.12) / 0.428;
  const lift = sections.length > 1 ? J!.hips[1] - 0.02 - J!.torso[1] + 0.103 * torsoSy : -0.12 * D.torsoH + 0.103 * torsoSy;
  const torsoDesign = new Matrix4().makeScale(0.675 * D.shoulders ** 0.5, torsoSy, 0.63).premultiply(new Matrix4().makeTranslation(0, lift, 0));
  torso.design = torsoDesign;
  if (sections.length > 1) {
    // design height -> game height above the torso joint (torsoDesign is scale then lift)
    const sx = 0.675 * D.shoulders ** 0.5;
    ctx.section = (y) => {
      const gy = J!.torso[1] + torsoSy * y + lift;
      let k = 1;
      while (k < sections.length - 1 && sections[k][0] < gy) k++;
      const [y0, ...a] = sections[k - 1], [y1, ...b] = sections[k];
      const t = Math.min(1, Math.max(0, (gy - y0) / (y1 - y0 || 1)));
      const [rx, rz, cz] = a.map((v, i) => v + (b[i] - v) * t);
      return [rx / sx, rz / 0.63, (cz - J!.torso[2]) / 0.63];
    };
  }
  hips.design = new Matrix4().makeTranslation(0, D.waistUp, 0).multiply(torsoDesign).multiply(new Matrix4().makeTranslation(0, -0.03, 0));
  const limbDesign = (r: number, len: number) => new Matrix4().makeScale(r, len, r);
  for (const k of ['L', 'R'] as const) {
    thigh[k].design = limbDesign(0.8, D.thigh / DIM.thigh);
    shin[k].design = limbDesign(0.68, D.shin / DIM.shin);
    foot[k].design = new Matrix4().makeScale(0.64 * D.foot, D.ankle / 0.072, 0.85 * D.foot);
    arm[k].design = limbDesign(0.68 * D.arm, D.upperArm / DIM.upperArm);
    fore[k].design = limbDesign(0.62 * D.arm, D.foreArm / DIM.foreArm);
    hand[k].design = new Matrix4().makeScale(0.62 * D.hand, 0.62 * D.hand, 0.62 * D.hand);
  }
  void tw;
  headBone.design = new Matrix4().makeScale(D.headUnit, D.headUnit, D.headUnit);
  unit.set(headBone, D.headUnit);
  state.headUnit = D.headUnit;
  state.hipY = D.hipY;
  state.legLength = D.thigh + D.shin;
  state.ankle = D.ankle;

  const eyeX = (spec.eyeGap ?? 0.095) * hs;
  const eyeY = head.cy + 0.015 * hs;
  /** A hero's face anchor (point + normal on its mesh) in head design units. */
  const heroPoint = (name: string, lift: number) => {
    const p = J![name], n = J![`${name}N`], u = D.headUnit;
    return {
      at: [(p[0] - J!.head[0]) / u + n[0] * lift, (p[1] - J!.head[1]) / u + n[1] * lift, (p[2] - J!.head[2]) / u + n[2] * lift] as [number, number, number],
      rot: [-Math.asin(n[1]), Math.atan2(n[0], n[2]), 0] as [number, number, number],
    };
  };
  const eyePoint = J?.eyeL ? heroPoint('eyeL', -0.012) : ctx.headPoint(eyeX, eyeY, -0.012);
  const mouthPoint = J?.mouth ? heroPoint('mouth', 0.002) : ctx.headPoint(0, head.cy - 0.095 * hs, 0.002);
  const browY = head.cy + 0.075 * hs;
  const browPoint = ctx.headPoint(eyeX, browY, 0.0);
  ctx.bone('eyeL', headBone, eyePoint.at, 'XZY');
  ctx.bone('eyeR', headBone, J?.eyeR ? heroPoint('eyeR', -0.012).at : [-eyePoint.at[0], eyePoint.at[1], eyePoint.at[2]], 'XZY');
  ctx.bone('mouth', headBone, mouthPoint.at, 'XZY');
  ctx.bone('browL', headBone, browPoint.at, 'XZY');
  ctx.bone('browR', headBone, [-browPoint.at[0], browPoint.at[1], browPoint.at[2]], 'XZY');

  // --- Body -----------------------------------------------------------------
  const outfit = spec.outfit ?? legacyOutfit(spec);
  let heroTop = 0;
  if (hero) {
    const band = outfit.top.bands?.[0]?.[2] ?? outfit.top.stripes?.color ?? outfit.top.trim ?? outfit.top.color;
    const lod = spec.lod ?? 'auto';
    const full = hero.part && (lod !== 'low' || !hero.lo) ? hero.part : null;
    const low = hero.lo && (lod !== 'full' || !hero.part) ? hero.lo : null;
    const colors = { skin: spec.skin, main: outfit.top.color, stripe: band, second: outfit.bottom.color, sole: outfit.shoes.color, accent: '#2b2420', button: '#2a2224', ...spec.heroColors };
    const both = !!(full && low);
    if (full) heroTop = buildHeroBody({ rig, skin, part: full, channel: both ? 'bodyHi' : 'body', colors });
    if (low) heroTop = Math.max(heroTop, buildHeroBody({ rig, skin, part: low, channel: both ? 'bodyLo' : 'body', colors }));
  }
  const modelled = hero || buildModelBody({
    rig, skin, dims: D, build: spec.build === 'elder' || spec.build === 'adult' ? 'adult' : 'child', skinColor: spec.skin, outfit, channel: 'body',
    heavy: Math.min(1, (spec.torso?.belly ?? 0) / 0.05), female: 0,
  });
  if (!modelled) buildBody({ rig, skin, dims: D, skinColor: spec.skin, outfit, channel: 'body' });

  // --- Head (design units) -----------------------------------------------------
  if (!hero) buildSkull();
  buildFeatures();
  function buildSkull(): void {
  const skinShade = spec.skinShade ?? tint(spec.skin, '#e07a6a', 0.22);
  ctx.part(headBone, P.ellipsoid(head.rx, head.ry, head.rz, 16, 10), spec.skin, { at: [0, head.cy, 0] });
  for (const sign of [1, -1]) ctx.part(headBone, P.ellipsoid(0.04 * hs, 0.052 * hs, 0.026 * hs, 6, 4), skinShade, { at: [sign * (head.rx - 0.01 * hs), head.cy - 0.005, -0.01], rot: [0, sign * 0.15, 0] });
  if (!spec.noNose) {
    const nose = ctx.headPoint(0, head.cy - 0.035 * hs, 0.004);
    const ns = spec.noseScale ?? 1;
    ctx.part(headBone, P.ellipsoid(0.03 * hs * ns, 0.027 * hs * ns, 0.03 * hs * ns, 7, 5), skinShade, { at: nose.at });
  }
  if (spec.blush !== null) {
    const cheek = spec.blush ?? '#f08a8a';
    for (const sign of [1, -1]) {
      const point = ctx.headPoint(sign * 0.15 * hs, head.cy - 0.06 * hs, 0.002);
      ctx.part(headBone, P.disc(0.038 * hs, 10), cheek, { at: point.at, rot: point.rot, scale: [1, 0.7, 1] });
    }
  }
  }
  function buildFeatures(): void {
  const ink = spec.eye ?? 1;
  for (const [name, sign] of [['eyeL', 1], ['eyeR', -1]] as const) {
    const rot: [number, number, number] = [eyePoint.rot[0], sign * eyePoint.rot[1], 0];
    ctx.ink(name, P.ellipsoid(0.026 * ink * hs, 0.034 * ink * hs, 0.02 * hs, 8, 5), { rot });
    // a catchlight up and toward the outside of each eye
    if (!spec.noCatchlight) {
      const offset = new Vector3(sign * 0.008 * ink * hs, 0.012 * ink * hs, 0.0205 * hs).applyEuler(new Euler(rot[0], rot[1], 0, 'YXZ'));
      ctx.part(name, P.disc(0.0085 * ink * hs, 7), '#fbfaf4', { at: [offset.x, offset.y, offset.z], rot });
    }
  }
  ctx.ink('mouth', P.halfDisc(10), { rot: mouthPoint.rot, scale: [0.036 * hs, 0.034 * hs, 1] });
  // a hero's brows are under its fringe
  if (!hero) for (const [name, sign] of [['browL', 1], ['browR', -1]] as const) {
    const bs = spec.browSize ?? 1;
    if (spec.browColor) ctx.part(name, P.ellipsoid(0.044 * hs * bs, 0.02 * hs * bs, 0.022 * hs * bs, 8, 5), spec.browColor, { rot: [browPoint.rot[0], sign * browPoint.rot[1], 0] });
    else ctx.ink(name, P.box(0.062 * hs, 0.013 * hs, 0.012 * hs), { rot: [browPoint.rot[0], sign * browPoint.rot[1], 0] });
  }
  }

  spec.decorate?.(ctx);

  // --- Bake ---------------------------------------------------------------
  // height: the head subtree's highest point (hair and hats included)
  const top = hero ? heroTop : headBone.bind.y + head.cy * D.headUnit + (head.ry + 0.03) * D.headUnit;
  const reach = spec.reach ?? 0;
  const radius = (top * 0.8 + 0.25) * spec.scale + reach;
  const bounds = new Sphere(new Vector3(0, top * 0.5 * spec.scale + reach * 0.5, 0), radius + reach * 0.5);
  const meshes = skin.build({
    body: spec.alive ? materials.player : materials.body,
    bodyHi: spec.alive ? materials.player : materials.body,
    bodyLo: spec.alive ? materials.player : materials.body,
    ink: materials.ink,
    thread: materials.thread,
  }, bounds);
  return { dims: D, rig, meshes, spec, attachments, height: top * spec.scale, head, state };
}
