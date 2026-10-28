import { Color } from 'three';
import * as P from './parts';
import type { Bone, Binding, ChannelName, Rig, SkinBuilder } from './skin';
import type { Outfit, Top } from './outfit';

/** The tailored body: one smooth skin for torso, neck, legs and arms with the
 * outfit's garments as thicker rings (crisp hems, cuffs, stripes), plus rigid
 * hands and shoes. All geometry is authored in bind space and blends two bones
 * around the waist, neck, knees and elbows. */

export interface BodyDims {
  /** Foot bone (ankle) height above the soles. */
  ankle: number;
  shin: number;
  thigh: number;
  hipX: number;
  /** Hip joint height (hips bone). */
  hipY: number;
  /** Torso bone (waist) above the hips bone. */
  waistUp: number;
  /** Torso-local heights: crotch (negative), shoulder joints, neck pivot (head bone). */
  crotch: number;
  shoulderY: number;
  shoulderX: number;
  neckY: number;
  upperArm: number;
  foreArm: number;
  /** Torso height multiplier (profile is authored for a child). */
  torsoH: number;
  /** Width / depth multipliers and belly. */
  w: number;
  d: number;
  belly: number;
  /** Shoulder broadness (adults). */
  shoulders: number;
  /** Bust / chest depth (adults). */
  chest: number;
  /** Arm and leg thickness multipliers. */
  arm: number;
  leg: number;
  neck: number;
  /** Shoe size multiplier. */
  foot: number;
  hand: number;
}

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

interface Sample { y: number; r: number }
interface Layer {
  /** Covered span, from (top) > to (bottom). */
  from: number;
  to: number;
  thick: number;
  color: string | ((y: number) => string);
  /** Outward flare at the bottom hem. */
  flare?: number;
  /** Extra y positions where the color changes (stripes). */
  breaks?: readonly number[];
  /** Layer order: higher is drawn outside. */
  z: number;
}

function radiusAt(samples: readonly Sample[], y: number): number {
  if (y >= samples[0].y) return samples[0].r;
  for (let k = 1; k < samples.length; k++) {
    const a = samples[k - 1], b = samples[k];
    if (y <= a.y && y >= b.y) {
      const t = (a.y - y) / (a.y - b.y || 1);
      // smooth interpolation keeps silhouettes round between samples
      const s = t * t * (3 - 2 * t) * 0.35 + t * 0.65;
      return a.r + (b.r - a.r) * s;
    }
  }
  return samples[samples.length - 1].r;
}

/** Lathe profile (top -> bottom) of skin samples dressed with layers. */
function dress(samples: readonly Sample[], skin: string, layers: readonly Layer[], step = 0.03): P.ProfilePoint[] {
  const top = samples[0].y, bottom = samples[samples.length - 1].y;
  const ys = new Set<number>();
  for (const s of samples) ys.add(s.y);
  for (let y = top; y > bottom; y -= step) ys.add(y);
  for (const layer of layers) {
    for (const y of [layer.from, layer.to, ...(layer.breaks ?? [])]) if (y < top && y > bottom) ys.add(y);
    if (layer.flare && layer.to > bottom) ys.add(Math.min(layer.from, layer.to + 0.025));
  }
  const sorted = [...ys].sort((a, b) => b - a);
  const state = (y: number, probe: number): { r: number; color: string } => {
    const base = radiusAt(samples, y);
    let best: Layer | null = null;
    for (const layer of layers) {
      if (probe <= layer.to || probe > layer.from) continue;
      if (!best || layer.z > best.z) best = layer;
    }
    if (!best || base < 1e-5) return { r: base, color: skin };
    let r = base + best.thick;
    if (best.flare) r += best.flare * (1 - smooth(best.to, best.to + 0.025, y));
    // every other covering layer still pushes the outer one out a little
    for (const layer of layers) if (layer !== best && probe > layer.to && probe <= layer.from && layer.z < best.z) r = Math.max(r, base + layer.thick + 0.004);
    return { r, color: typeof best.color === 'function' ? best.color(probe) : best.color };
  };
  const out: P.ProfilePoint[] = [];
  const eps = 1e-4;
  for (const y of sorted) {
    const above = state(y, y + eps), below = state(y, y - eps);
    if (Math.abs(above.r - below.r) > 1e-5 || above.color !== below.color) {
      out.push({ r: above.r, y, color: above.color }, { r: below.r, y, color: below.color });
    } else out.push({ r: above.r, y, color: above.color });
  }
  return out;
}

/** Horizontal stripes: color function plus the break heights. */
function striped(base: string, stripe: string | undefined, from: number, to: number, every: number, width: number): { color: string | ((y: number) => string); breaks: number[] } {
  if (!stripe) return { color: base, breaks: [] };
  const breaks: number[] = [];
  for (let y = from - every * 0.5; y > to; y -= every) breaks.push(y, y - width);
  const color = (y: number) => {
    const k = ((from - every * 0.5 - y) % every + every) % every;
    return k >= 0 && k < width ? stripe : base;
  };
  return { color, breaks };
}

function bands(base: string | ((y: number) => string), list: readonly (readonly [number, number, string])[] | undefined): { color: string | ((y: number) => string); breaks: number[] } {
  if (!list?.length) return { color: base, breaks: [] };
  const breaks = list.flatMap(([y, h]) => [y + h / 2, y - h / 2]);
  const color = (y: number) => {
    for (const [cy, h, c] of list) if (y <= cy + h / 2 && y > cy - h / 2) return c;
    return typeof base === 'function' ? base(y) : base;
  };
  return { color, breaks };
}

export interface BodyBuild {
  rig: Rig;
  skin: SkinBuilder;
  dims: BodyDims;
  skinColor: string;
  outfit: Outfit;
  channel: ChannelName;
}

const SLEEVE_HEM: Record<string, (upper: number, fore: number) => number> = {
  none: () => -1,
  short: upper => upper * 0.42,
  elbow: upper => upper - 0.006,
  long: (upper, fore) => upper + fore - 0.012,
  rolled: (upper, fore) => upper + fore * 0.4,
};

function sleeveOf(top: Top): string {
  if (top.sleeve) return top.sleeve;
  if (top.kind === 'singlet') return 'none';
  if (top.kind === 'longsleeve' || top.kind === 'jacket') return 'long';
  return 'short';
}

export function buildBody(b: BodyBuild): void {
  const { rig, skin, dims: D, skinColor, outfit, channel } = b;
  const top = outfit.top, bottom = outfit.bottom;
  const bone = (name: string) => rig.bone(name);
  const hips = bone('hips'), torso = bone('torso'), head = bone('head');
  const tb = torso.bind;

  // ---- torso ---------------------------------------------------------------
  const H = D.torsoH, W = D.w, sh = D.shoulders;
  const torsoSamples: Sample[] = [
    [0.262, 0], [0.258, 0.03], [0.252, 0.05], [0.242, 0.074 * sh], [0.228, 0.097 * sh], [0.208, 0.111 * sh], [0.175, 0.114 * sh], [0.14, 0.11 * (0.5 + 0.5 * sh)],
    [0.115, 0.106], [0.06, 0.098], [0.01, 0.094], [-0.035, 0.098], [-0.07, 0.103], [-0.092, 0.095], [-0.108, 0.07], [-0.117, 0.035], [-0.12, 0],
  ].map(([y, r]) => {
    const yy = y * H;
    const belly = D.belly * Math.max(0, 1 - Math.abs(yy - 0.03 * H) / (0.09 * H));
    return { y: yy, r: (r + belly) * W };
  });
  const torsoTop = torsoSamples[0].y;
  const waistLine = 0.012 * H;
  const layers: Layer[] = [];
  const topHem = top.hem ?? (top.kind === 'dress' ? -0.02 * H : -0.038 * H);
  const neckline = top.kind === 'singlet' ? 0.2 * H : top.kind === 'shirt' || top.kind === 'polo' || top.kind === 'jacket' ? 0.246 * H : 0.234 * H;
  const topColor0 = striped(top.color, top.stripes?.color, neckline, topHem, top.stripes?.every ?? 0.034, top.stripes?.width ?? 0.014);
  const topColor = bands(topColor0.color, top.bands);
  const tucked = !!top.tucked;
  layers.push({ from: neckline, to: topHem, thick: tucked ? 0.008 : 0.012, color: topColor.color, breaks: [...topColor0.breaks, ...topColor.breaks], flare: tucked ? 0 : 0.004, z: tucked ? 1 : 3 });
  if (top.trim && !tucked && top.kind !== 'dress') layers.push({ from: topHem + 0.012, to: topHem, thick: 0.0125, color: top.trim, z: tucked ? 1.5 : 3.5 });
  if (bottom.kind !== 'none') {
    const pants = bottom.kind === 'skirt' ? bottom.color : bottom.color;
    layers.push({ from: waistLine, to: -1, thick: tucked ? 0.011 : 0.008, color: pants, z: tucked ? 2 : 1 });
    if (bottom.belt) layers.push({ from: waistLine + 0.004, to: waistLine - 0.014, thick: tucked ? 0.0125 : 0.0085, color: bottom.belt, z: tucked ? 2.5 : 1.5 });
  }
  const vest = outfit.vest;
  const vestHem = vest?.hem ?? Math.min(topHem, -0.03 * H) - 0.012;
  if (vest) {
    layers.push({ from: 0.226 * H, to: vestHem, thick: 0.019, flare: 0.004, color: vest.color, z: 5 });
    if (vest.trim) layers.push({ from: vestHem + 0.012, to: vestHem, thick: 0.0205, flare: 0.004, color: vest.trim, z: 5.5 });
  }
  const torsoProfile = dress(torsoSamples, skinColor, layers, 0.06);
  skin.addSmooth(channel, P.lathe(torsoProfile, 16, 1, 0.76 * D.d), '#ffffff', (_x, y) => {
    const local = y - tb.y;
    if (local > 0.03) return { a: torso };
    if (local < -0.035) return { a: hips };
    return { a: torso, b: hips, w: smooth(-0.035, 0.03, local) };
  }, { at: [tb.x, tb.y, tb.z] });
  // chest (adult women): two soft rounds under the top
  if (D.chest > 0) {
    for (const sign of [1, -1]) {
      const y = tb.y + 0.14 * H;
      const z = 0.76 * D.d * radiusAt(torsoSamples, 0.14 * H) - 0.01;
      skin.add(channel, torso, P.ellipsoid(0.045 * W, 0.04 * H, 0.03 * D.chest, 8, 5), top.kind === 'singlet' ? top.color : (typeof topColor.color === 'string' ? topColor.color : top.color), { at: [sign * 0.048 * W, y - tb.y, z] });
    }
  }

  // ---- neck ----------------------------------------------------------------
  const neckBottom = tb.y + 0.2 * H, neckTop = head.bind.y + 0.035;
  const neckR = 0.032 * D.neck;
  const neckProfile: P.ProfilePoint[] = [{ r: 0, y: neckTop + neckR * 0.6 }, { r: neckR * 0.8, y: neckTop + neckR * 0.3 }, { r: neckR, y: neckTop }, { r: neckR * 1.04, y: (neckTop + neckBottom) / 2 }, { r: neckR * 1.15, y: neckBottom }];
  skin.addSmooth(channel, P.lathe(neckProfile.map(p => ({ ...p, y: p.y - head.bind.y })), 9, 1, 0.95), skinColor, (_x, y) => {
    if (y > head.bind.y + 0.004) return { a: head };
    if (y < head.bind.y - 0.03) return { a: torso };
    return { a: head, b: torso, w: smooth(head.bind.y - 0.03, head.bind.y + 0.004, y) };
  }, { at: [0, head.bind.y, 0] });

  // ---- collars, plackets, straps -------------------------------------------
  const front = (y: number) => 0.76 * D.d * radiusAt(torsoSamples, y);
  const trim = top.trim ?? new Color(top.color).multiplyScalar(0.88).getStyle();
  const collar = top.collar ?? (top.kind === 'shirt' || top.kind === 'polo' ? 'shirt' : top.kind === 'jacket' ? 'mandarin' : 'round');
  if (collar === 'shirt') {
    for (const sign of [1, -1]) skin.add(channel, torso, P.box(0.05 * W, 0.008, 0.042), top.kind === 'polo' ? trim : top.color, { at: [sign * 0.026 * W, 0.237 * H, front(0.237 * H) - 0.012], rot: [0.9, sign * 0.45, sign * 0.55] });
  } else if (collar === 'mandarin') {
    skin.add(channel, torso, P.lathe([{ r: neckR * 1.32, y: 0.022 }, { r: neckR * 1.42, y: 0 }], 12, 1, 0.95), trim, { at: [0, 0.24 * H, 0] });
  } else if (collar === 'round' && top.kind !== 'singlet' && top.kind !== 'dress') {
    skin.add(channel, torso, P.torus(neckR * 1.25, 0.006, 14, 4), trim, { at: [0, 0.236 * H, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 0.9, 1] });
  }
  if (top.buttons || top.kind === 'shirt' || top.kind === 'polo') {
    const count = top.kind === 'polo' ? 2 : 4;
    for (let k = 0; k < count; k++) {
      const y = (0.21 - k * 0.055) * H;
      if (y < topHem + 0.02) break;
      skin.add(channel, torso, P.ellipsoid(0.007, 0.007, 0.004, 6, 3), top.buttons ?? trim, { at: [0, y, front(y) + 0.011] });
    }
  }
  if (top.pocket) skin.add(channel, torso, P.box(0.04 * W, 0.04, 0.006), new Color(top.color).multiplyScalar(0.94).getStyle(), { at: [0.05 * W, 0.15 * H, front(0.15 * H) + 0.011] });
  if (top.open) {
    for (let k = 0; k < 6; k++) {
      const y0 = 0.225 * H - k * 0.045 * H;
      if (y0 < topHem) break;
      skin.add(channel, torso, P.box(0.026, 0.046 * H, 0.004), top.open, { at: [0, y0 - 0.022 * H, front(y0 - 0.022 * H) + 0.012] });
    }
  }
  if (top.kind === 'singlet') {
    for (const sign of [1, -1]) {
      const x = sign * 0.055 * W;
      const yTop = 0.244 * H;
      skin.add(channel, torso, P.box(0.026, 0.05 * H, 0.008), top.color, { at: [x, 0.214 * H, front(0.214 * H) * 0.96], rot: [-0.35, 0, 0] });
      skin.add(channel, torso, P.box(0.026, 0.05 * H, 0.008), top.color, { at: [x, 0.214 * H, -front(0.214 * H) * 0.96], rot: [0.35, 0, 0] });
      skin.add(channel, torso, P.box(0.026, 0.008, 0.05 * D.d), top.color, { at: [x, yTop, 0] });
    }
  }
  if (vest) {
    // V neck and a front opening (top color) or a button line
    for (let k = 0; k < 7; k++) {
      const y = 0.205 * H - k * 0.038 * H;
      if (y < vestHem + 0.01) break;
      const wide = k === 0 ? 0.05 : k === 1 ? 0.034 : vest.open ? 0.026 : 0.012;
      if (k < 2 || vest.open) skin.add(channel, torso, P.box(wide * W, 0.04 * H, 0.004), typeof topColor.color === 'string' ? topColor.color : top.color, { at: [0, y, front(y) + 0.017] });
      if (!vest.open && k >= 1) skin.add(channel, torso, P.ellipsoid(0.007, 0.007, 0.004, 6, 3), vest.buttons ?? new Color(vest.color).multiplyScalar(0.7).getStyle(), { at: [0, y - 0.01, front(y) + 0.02] });
    }
  }
  if (bottom.suspenders) {
    for (const sign of [1, -1]) {
      for (const side of [1, -1]) {
        skin.add(channel, torso, P.box(0.02, 0.2 * H, 0.006), bottom.suspenders, { at: [sign * 0.05 * W, 0.11 * H, side * (front(0.11 * H) + 0.012)], rot: [side * -0.06, 0, sign * side * 0.05] });
      }
      skin.add(channel, torso, P.box(0.02, 0.006, 0.07 * D.d), bottom.suspenders, { at: [sign * 0.05 * W, 0.242 * H, 0] });
      skin.add(channel, torso, P.ellipsoid(0.008, 0.008, 0.004, 6, 3), '#d8c26a', { at: [sign * 0.05 * W, 0.02 * H, front(0.02 * H) + 0.016] });
    }
  }

  // ---- skirts --------------------------------------------------------------
  const skirt = top.kind === 'dress' ? { color: top.skirt?.color ?? top.color, length: top.skirt?.length ?? 0.2, flare: top.skirt?.flare ?? 0.07, trim: top.skirt?.trim ?? top.trim }
    : bottom.kind === 'skirt' ? { color: bottom.color, length: bottom.length ?? 0.18, flare: bottom.flare ?? 0.06, trim: bottom.pleats }
    : null;
  if (skirt) {
    const y0 = top.kind === 'dress' ? -0.02 * H : waistLine;
    const r0 = radiusAt(torsoSamples, y0) + 0.014;
    const r1 = radiusAt(torsoSamples, -0.07 * H) + 0.03 + skirt.flare;
    const L = skirt.length;
    const color = skirt.color;
    const profile: P.ProfilePoint[] = [
      { r: r0, y: y0, color }, { r: r0 + (r1 - r0) * 0.45, y: y0 - L * 0.35, color }, { r: r1, y: y0 - L + 0.012, color },
      { r: r1 + 0.004, y: y0 - L, color: skirt.trim ?? color }, { r: r1 - 0.012, y: y0 - L, color: skirt.trim ?? color }, { r: r0 - 0.02, y: y0 - 0.05, color },
    ];
    skin.add(channel, hips, P.lathe(profile, 20, 1, 0.82 * D.d), '#ffffff', { at: [0, tb.y - hips.bind.y, 0] });
    if (top.kind === 'dress' && top.flowers) {
      // flowers on the skirt: rings of small discs facing out
      for (let ring = 0; ring < 3; ring++) {
        const t = 0.22 + ring * 0.28, y = y0 - L * t;
        const r = (r0 + (r1 - r0) * Math.min(1, t * 1.1)) + 0.004;
        for (let k = 0; k < 9; k++) {
          const a = (k + ring * 0.5) / 9 * Math.PI * 2;
          const at: [number, number, number] = [Math.sin(a) * r, y + tb.y - hips.bind.y, Math.cos(a) * r * 0.82 * D.d];
          skin.add(channel, hips, P.disc(0.011, 6), top.flowers.petal, { at, rot: [0.12, a, 0] });
          skin.add(channel, hips, P.disc(0.0045, 5), top.flowers.center, { at: [at[0] + Math.sin(a) * 0.001, at[1], at[2] + Math.cos(a) * 0.001], rot: [0.12, a, 0] });
        }
      }
    }
  }
  if (top.flowers) {
    // flowers on the bodice front and back
    const spots: [number, number][] = [[-0.05, 0.17], [0.045, 0.13], [-0.015, 0.075], [0.06, 0.04], [-0.06, 0.01], [0.02, 0.2]];
    for (const back of [1, -1]) for (const [x, y0] of spots) {
      const y = y0 * H;
      const R = radiusAt(torsoSamples, y) + 0.011;
      const a = Math.asin(Math.max(-0.9, Math.min(0.9, x / R)));
      const at: [number, number, number] = [x, y, back * Math.cos(a) * R * 0.76 * D.d];
      const rot: [number, number, number] = [0, back > 0 ? a : Math.PI - a, 0];
      skin.add(channel, torso, P.disc(0.011, 6), top.flowers.petal, { at, rot });
      skin.add(channel, torso, P.disc(0.0045, 5), top.flowers.center, { at: [at[0], at[1], at[2] + back * 0.001], rot });
    }
  }

  // ---- apron ---------------------------------------------------------------
  const apron = outfit.apron;
  if (apron) {
    const L = apron.length ?? 0.22;
    const yw = waistLine;
    const rw = radiusAt(torsoSamples, yw) + 0.024;
    const rh = radiusAt(torsoSamples, -0.07 * H) + 0.03;
    const color = apron.color;
    const lower: P.ProfilePoint[] = [
      { r: rw, y: yw, color }, { r: rh, y: yw - L * 0.4, color }, { r: rh + 0.03, y: yw - L, color },
    ];
    skin.add(channel, hips, P.lathe(lower, 10, 1, 0.8 * D.d, [-1.15, 2.3]), '#ffffff', { at: [0, tb.y - hips.bind.y, 0] });
    if (apron.bib) {
      const yb = 0.19 * H;
      const bib: P.ProfilePoint[] = [{ r: radiusAt(torsoSamples, yb) + 0.02, y: yb, color }, { r: radiusAt(torsoSamples, 0.1 * H) + 0.022, y: 0.1 * H, color }, { r: rw - 0.002, y: yw, color }];
      skin.add(channel, torso, P.lathe(bib, 8, 1, 0.78 * D.d, [-0.62, 1.24]), '#ffffff');
      for (const sign of [1, -1]) skin.add(channel, torso, P.box(0.014, 0.006, 0.09 * D.d), apron.tie ?? color, { at: [sign * 0.045 * W, 0.248 * H, 0.0] });
    }
    const tie = apron.tie ?? new Color(color).multiplyScalar(0.85).getStyle();
    skin.add(channel, torso, P.lathe([{ r: rw + 0.003, y: 0.008 }, { r: rw + 0.003, y: -0.008 }], 14, 1, 0.8 * D.d), tie, { at: [0, yw, 0] });
    skin.add(channel, torso, P.ellipsoid(0.022, 0.016, 0.01, 6, 4), tie, { at: [0, yw - 0.004, -(rw + 0.003) * 0.8 * D.d - 0.008] });
    if (apron.pocket) skin.add(channel, hips, P.box(0.06 * W, 0.045, 0.006), apron.pocket, { at: [0.035, tb.y - hips.bind.y + yw - L * 0.45, (rh + 0.012) * 0.8 * D.d + 0.005] });
    if (apron.flowers) {
      for (const [x, t] of [[-0.06, 0.25], [0.05, 0.3], [-0.02, 0.6], [0.07, 0.7], [-0.07, 0.8]] as const) {
        const y = yw - L * t, r = rw + (rh + 0.03 - rw) * t + 0.003;
        const a = Math.asin(Math.max(-0.9, Math.min(0.9, x / r)));
        const at: [number, number, number] = [x, tb.y - hips.bind.y + y, Math.cos(a) * r * 0.8 * D.d];
        skin.add(channel, hips, P.disc(0.012, 6), apron.flowers.petal, { at, rot: [0.1, a, 0] });
        skin.add(channel, hips, P.disc(0.005, 5), apron.flowers.center, { at: [at[0], at[1], at[2] + 0.001], rot: [0.1, a, 0] });
      }
    }
  }

  // ---- legs ----------------------------------------------------------------
  const legLen = D.thigh + D.shin;
  const LR = D.leg;
  const legSamples: Sample[] = [
    [-0.045, 0], [-0.03, 0.042], [0, 0.057], [0.1, 0.051], [D.thigh, 0.04], [D.thigh + 0.07, 0.043],
    [D.thigh + D.shin * 0.7, 0.034], [legLen, 0.028], [legLen + 0.012, 0],
  ].map(([s, r]) => ({ y: -s, r: r * LR }));
  const sleeveLegLayers: Layer[] = [];
  const shoes = outfit.shoes;
  if (bottom.kind !== 'none' && bottom.kind !== 'skirt') {
    const hem = bottom.kind === 'shorts' ? D.thigh * 0.42 : bottom.kind === 'knee' ? D.thigh + 0.012 : bottom.kind === 'rolled' ? D.thigh + D.shin * 0.62 : legLen - 0.004;
    const loose = bottom.kind === 'shorts' ? 0.016 : bottom.kind === 'knee' ? 0.015 : 0.012;
    sleeveLegLayers.push({ from: 0.1, to: -hem, thick: loose, flare: bottom.kind === 'shorts' || bottom.kind === 'knee' ? 0.01 : 0.004, color: bottom.color, z: 2 });
    if (bottom.kind === 'rolled') sleeveLegLayers.push({ from: -hem + 0.032, to: -hem, thick: 0.02, color: bottom.cuff ?? new Color(bottom.color).multiplyScalar(1.15).getStyle(), z: 3 });
  }
  if (outfit.socks) sleeveLegLayers.push({ from: -(legLen - (outfit.sockHeight ?? 0.035)), to: -legLen - 0.02, thick: 0.004, color: outfit.socks, z: 1 });
  if (shoes.kind === 'boot') sleeveLegLayers.push({ from: -(D.thigh + 0.07), to: -legLen - 0.02, thick: 0.016, flare: 0.004, color: shoes.color, z: 4 });
  for (const [side, sign] of [['L', 1], ['R', -1]] as const) {
    const thigh = bone(`thigh${side}`), shin = bone(`shin${side}`);
    const kneeY = thigh.bind.y - D.thigh;
    const profile = dress(legSamples, skinColor, sleeveLegLayers, 0.08);
    skin.addSmooth(channel, P.lathe(profile, 11, 1, 1), '#ffffff', (_x, y) => {
      if (y > kneeY + 0.028) return { a: thigh };
      if (y < kneeY - 0.026) return { a: shin };
      return { a: thigh, b: shin, w: smooth(kneeY - 0.026, kneeY + 0.028, y) };
    }, { at: [sign * D.hipX, thigh.bind.y, 0] });
  }

  // ---- arms ----------------------------------------------------------------
  const sleeve = sleeveOf(top);
  const armLen = D.upperArm + D.foreArm;
  const AR = D.arm;
  const armSamples: Sample[] = [
    [-0.03, 0], [-0.018, 0.029], [0, 0.036], [0.06, 0.034], [D.upperArm, 0.028], [D.upperArm + 0.035, 0.03],
    [armLen - 0.01, 0.022], [armLen, 0.021], [armLen + 0.009, 0],
  ].map(([s, r]) => ({ y: -s, r: r * AR }));
  const armLayers: Layer[] = [];
  const hemS = SLEEVE_HEM[sleeve](D.upperArm, D.foreArm);
  if (hemS > 0) {
    const sleeveColor = striped(top.color, top.stripes?.color, 0.02, -hemS, top.stripes?.every ?? 0.034, top.stripes?.width ?? 0.014);
    armLayers.push({ from: 0.05, to: -hemS, thick: sleeve === 'short' ? 0.009 : 0.008, flare: sleeve === 'short' ? 0.007 : 0.002, color: sleeveColor.color, breaks: sleeveColor.breaks, z: 2 });
    if (top.trim && (sleeve === 'short' || sleeve === 'long')) armLayers.push({ from: -hemS + 0.012, to: -hemS, thick: 0.0125, flare: sleeve === 'short' ? 0.009 : 0.002, color: top.trim, z: 3 });
    if (sleeve === 'rolled') armLayers.push({ from: -hemS + 0.026, to: -hemS, thick: 0.016, color: new Color(top.color).multiplyScalar(0.94).getStyle(), z: 3 });
  }
  if (vest?.sleeve && vest.sleeve !== 'none') {
    const vs = SLEEVE_HEM[vest.sleeve](D.upperArm, D.foreArm);
    armLayers.push({ from: 0.05, to: -vs, thick: 0.015, flare: 0.002, color: vest.color, z: 4 });
    if (vest.trim) armLayers.push({ from: -vs + 0.012, to: -vs, thick: 0.017, color: vest.trim, z: 4.5 });
  }
  if (outfit.oversleeves) {
    armLayers.push({ from: -(D.upperArm - 0.01), to: -(armLen - 0.014), thick: 0.022, flare: 0.003, color: outfit.oversleeves, z: 6 });
    armLayers.push({ from: -(armLen - 0.026), to: -(armLen - 0.014), thick: 0.018, color: new Color(outfit.oversleeves).multiplyScalar(0.82).getStyle(), z: 6.5 });
  }
  for (const side of ['L', 'R'] as const) {
    const arm = bone(`arm${side}`), fore = bone(`fore${side}`);
    const elbowY = arm.bind.y - D.upperArm;
    const profile = dress(armSamples, skinColor, armLayers, 0.08);
    skin.addSmooth(channel, P.lathe(profile, 9, 1, 1), '#ffffff', (_x, y) => {
      if (y > elbowY + 0.024) return { a: arm };
      if (y < elbowY - 0.022) return { a: fore };
      return { a: arm, b: fore, w: smooth(elbowY - 0.022, elbowY + 0.024, y) };
    }, { at: [arm.bind.x, arm.bind.y, 0] });
    if (top.kind === 'jacket' && top.trim) {
      // two white stripes down the outside of each sleeve
      const sign = side === 'L' ? 1 : -1;
      for (const [b, len, at] of [[arm, D.upperArm, -D.upperArm / 2], [fore, D.foreArm - 0.012, -D.foreArm / 2 + 0.006]] as const) {
        for (const dz of [-0.008, 0.008]) skin.add(channel, b, P.box(0.004, len, 0.005), top.trim, { at: [sign * 0.037 * AR, at, dz] });
      }
    }
    // ---- hands: a palm, curled fingers and a thumb toward the front ----
    const hand = bone(`hand${side}`);
    const sign = side === 'L' ? 1 : -1;
    const k = D.hand;
    skin.add(channel, hand, P.ellipsoid(0.016 * k, 0.026 * k, 0.026 * k, 7, 4), skinColor, { at: [0, -0.02 * k, 0] });
    skin.add(channel, hand, P.ellipsoid(0.0145 * k, 0.026 * k, 0.023 * k, 7, 4), skinColor, { at: [-sign * 0.002, -0.044 * k, 0.004 * k], rot: [0.25, 0, 0] });
    skin.add(channel, hand, P.ellipsoid(0.009 * k, 0.019 * k, 0.009 * k, 5, 3), skinColor, { at: [-sign * 0.009 * k, -0.025 * k, 0.022 * k], rot: [0.5, 0, sign * 0.4] });
  }

  // ---- feet ----------------------------------------------------------------
  buildShoes(b, bone);
}

function buildShoes(b: BodyBuild, bone: (name: string) => Bone): void {
  const { skin, dims: D, skinColor, outfit, channel } = b;
  const s = outfit.shoes;
  const k = D.foot;
  const sole = -D.ankle;
  const darker = (c: string, f: number) => new Color(c).multiplyScalar(f).getStyle();
  for (const side of ['L', 'R'] as const) {
    const foot = bone(`foot${side}`);
    const add = (raw: ReturnType<typeof P.ellipsoid>, color: string, at: [number, number, number], rot?: [number, number, number]) => skin.add(channel, foot, raw, color, { at, rot });
    const bareFoot = () => {
      add(P.ellipsoid(0.031 * k, 0.026, 0.074 * k, 8, 5), skinColor, [0, sole + 0.024, 0.03 * k]);
      add(P.ellipsoid(0.03 * k, 0.018, 0.03 * k, 6, 3), skinColor, [0, sole + 0.017, 0.082 * k]);
    };
    switch (s.kind) {
      case 'sneaker':
      case 'canvas':
      case 'leather': {
        const soleColor = s.sole ?? (s.kind === 'leather' ? darker(s.color, 0.55) : '#e9e4d6');
        add(P.ellipsoid(0.038 * k, 0.034, 0.083 * k, 9, 5), s.color, [0, sole + 0.03, 0.03 * k]);
        add(P.lathe([{ r: 0, y: 0.008 }, { r: 0.96, y: 0.008 }, { r: 1, y: 0 }, { r: 0.98, y: -0.008 }, { r: 0, y: -0.008 }], 10, 0.041 * k, 0.09 * k), soleColor, [0, sole + 0.009, 0.03 * k]);
        if (s.kind !== 'leather') add(P.ellipsoid(0.03 * k, 0.018, 0.03 * k, 8, 4), soleColor, [0, sole + 0.018, 0.093 * k]);
        if (s.accent) for (const x of [1, -1]) add(P.box(0.004, 0.012, 0.06 * k), s.accent, [x * 0.036 * k, sole + 0.03, 0.02 * k], [0, 0, 0]);
        // laces / tongue
        add(P.ellipsoid(0.02 * k, 0.01, 0.03 * k, 6, 3), s.kind === 'leather' ? darker(s.color, 0.8) : '#f6f3ea', [0, sole + 0.056, 0.045 * k], [0.45, 0, 0]);
        break;
      }
      case 'cloth': {
        add(P.ellipsoid(0.034 * k, 0.026, 0.079 * k, 10, 6), s.color, [0, sole + 0.022, 0.03 * k]);
        add(P.ellipsoid(0.026 * k, 0.016, 0.034 * k, 8, 4), outfit.socks ?? skinColor, [0, sole + 0.036, 0.0]);
        add(P.lathe([{ r: 0, y: 0.005 }, { r: 1, y: 0.005 }, { r: 1, y: -0.005 }, { r: 0, y: -0.005 }], 10, 0.037 * k, 0.086 * k), s.sole ?? '#efebe0', [0, sole + 0.005, 0.03 * k]);
        add(P.box(0.05 * k, 0.005, 0.008), s.color, [0, sole + 0.04, 0.035 * k]);
        break;
      }
      case 'sandal':
      case 'flipflop': {
        bareFoot();
        add(P.lathe([{ r: 0, y: 0.005 }, { r: 1, y: 0.005 }, { r: 1, y: -0.005 }, { r: 0, y: -0.005 }], 10, 0.037 * k, 0.088 * k), s.kind === 'sandal' ? s.color : darker(s.color, 0.9), [0, sole + 0.005, 0.03 * k]);
        if (s.kind === 'sandal') {
          for (const [z, y] of [[0.075, 0.022], [0.04, 0.034], [0.0, 0.04]] as const) add(P.lathe([{ r: 1, y: 0.006 }, { r: 1, y: -0.006 }], 8, 0.034 * k, 0.03 * k), s.color, [0, sole + y, z * k]);
          add(P.lathe([{ r: 1, y: 0.006 }, { r: 1, y: -0.006 }], 8, 0.033 * k, 0.04 * k), s.color, [0, sole + 0.028, -0.022 * k]);
        } else {
          add(P.box(0.006, 0.02, 0.05 * k), '#f2f2f2', [0, sole + 0.02, 0.07 * k], [0.4, 0, 0]);
          for (const x of [1, -1]) add(P.box(0.03 * k, 0.006, 0.006), s.color, [x * 0.014 * k, sole + 0.03, 0.05 * k], [0, x * 0.5, 0]);
        }
        break;
      }
      case 'boot':
        add(P.ellipsoid(0.04 * k, 0.036, 0.084 * k, 10, 6), s.color, [0, sole + 0.032, 0.028 * k]);
        add(P.lathe([{ r: 0, y: 0.008 }, { r: 1, y: 0.008 }, { r: 1, y: -0.008 }, { r: 0, y: -0.008 }], 10, 0.042 * k, 0.09 * k), s.sole ?? darker(s.color, 0.6), [0, sole + 0.008, 0.028 * k]);
        break;
      case 'barefoot':
        bareFoot();
        break;
    }
  }
}
