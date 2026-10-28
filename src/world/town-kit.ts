import { Shape, Vector3 } from 'three';
import type { Ctx, Kit } from './context';
import { shade, shapePrim, type ColorLike } from './kit';
import { GLOW } from './materials';
import { addHalo } from './halos';
import { CS } from './cskit';
import { sign } from './signs';
import { sphereTangent } from '../sphere';

/** Shared pieces of the town districts (arcade street, archway street, the overseas
 * mansion): lanterns on a chosen glow channel, strings of parade lanterns, the seam
 * that closes the V-gap between neighbouring buildings on this small planet, low
 * Chaoshan shopfronts and their wares. Frames as in cskit: +Z out of the front. */

/** A red lantern like cskit's, but lit on any glow channel (the parade lanterns stay dark until the parade). */
export function glowLantern(k: Kit, x: number, y: number, z: number, r = 0.14, cord = 0.14, glow: number = GLOW.parade, color: ColorLike = CS.lantern, detail = 1): void {
  k.s.rod(x, y, z, x, y - cord, z, 0.008, CS.lacquer, { seg: 3, jitter: 0, noFooting: true });
  const cy = y - cord - r;
  k.d.ball(r, x, cy, z, color, { glow, detail, scale: [1, 0.86, 1], jitter: 0 });
  k.s.cyl(r * 0.45, 0.035, x, cy + r * 0.82, z, CS.lanternGold, { seg: 6, jitter: 0, noFooting: true });
  k.s.cyl(r * 0.45, 0.035, x, cy - r * 0.88, z, CS.lanternGold, { seg: 6, jitter: 0, noFooting: true });
  k.s.cyl(r * 0.1, r * 0.8, x, cy - r * 0.88 - r * 0.8, z, color, { seg: 4, rTop: r * 0.04, jitter: 0, noFooting: true });
  addHalo(k.p(x, cy, z), r * 3.6, glow);
}

/** A sagging cord between two world points with `count` lanterns hanging from it (parade channel). */
export function lanternString(ctx: Ctx, a: Vector3, b: Vector3, count: number, sag = 0.35, glow: number = GLOW.parade, zone?: string): void {
  const { b: builder } = ctx;
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const up = mid.clone().normalize();
  const k = zone ? builder.worldKit(zone) : builder.worldKit(builder.zoneOf(mid).id);
  const steps = 6;
  const point = (t: number) => a.clone().lerp(b, t).addScaledVector(up, -sag * 4 * t * (1 - t));
  for (let i = 0; i < steps; i++) {
    const p = point(i / steps), q = point((i + 1) / steps);
    k.s.rod(p.x, p.y, p.z, q.x, q.y, q.z, 0.01, CS.lacquer, { seg: 3, jitter: 0, noFooting: true });
  }
  const along = b.clone().sub(a);
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const p = point(t);
    const lk = builder.kitAtPoint(p, sphereTangent(p.clone().normalize(), along));
    glowLantern(lk, 0, 0, 0, 0.11, 0.08 + 0.06 * (i % 2), glow, i % 4 === 1 ? CS.yellow : CS.lantern, 0);
  }
}

/** Fill the V-gap that opens between two neighbouring buildings standing on their own
 * tangent planes `spacing` apart: a trapezoid prism widening with height, in the seam's
 * own frame (origin on the ground at the shared edge, +Z out of the facade). Covers
 * y ∈ [y0, y1] and z ∈ [z0, z1]. */
export function seam(k: Kit, spacing: number, y0: number, y1: number, z0: number, z1: number, color: ColorLike): void {
  const theta = spacing / 14;
  const w0 = Math.max(0.01, y0 * theta + 0.03), w1 = y1 * theta + 0.04;
  const ratio = w0 / w1;
  const prim = shapePrim(`seam:${ratio.toFixed(3)}`, () => {
    const s = new Shape();
    s.moveTo(-0.5 * ratio, 0); s.lineTo(0.5 * ratio, 0); s.lineTo(0.5, 1); s.lineTo(-0.5, 1); s.lineTo(-0.5 * ratio, 0);
    return s;
  });
  k.s.shape(prim, w1, y1 - y0, z1 - z0, 0, y0, z0, color);
}

export interface LowShopOptions {
  w?: number;
  d?: number;
  h?: number;
  wall?: ColorLike;
  /** Shop sign text (horizontal board over the door). */
  sign?: string;
  /** Vertical banner text hung beside the door. */
  banner?: string;
  wares?: 'papercut' | 'lanterns' | 'teapots' | 'carving' | 'tea' | 'none';
  glow?: number;
}

/** A one-storey Chaoshan shopfront: plaster walls on a granite base, a grey tiled roof
 * with a short mosaic ridge, open wooden boards across the front, a black-and-gold sign,
 * and the shop's wares spilling out. Origin at the middle of the front edge. */
export function lowShop(k: Kit, o: LowShopOptions = {}): void {
  const w = o.w ?? 1.6, d = o.d ?? 1.6, h = o.h ?? 1.6;
  const wall = o.wall ?? CS.plaster;
  k.s.box(w, h, d, 0, h / 2, -d / 2, wall, { jitter: 0.008 });
  k.s.box(w + 0.01, 0.3, d + 0.01, 0, 0.15, -d / 2, CS.granite, { jitter: 0 });
  // roof: grey tiles, ridge along the street, a front eave reaching over the boards
  const rise = 0.5, over = 0.32;
  const slope = Math.atan2(rise, d / 2 + over);
  for (const s of [-1, 1]) {
    k.s.box(w + 0.16, 0.06, d / 2 + over + 0.1, 0, h + rise / 2, -d / 2 + s * (d / 4 + over / 2), s > 0 ? CS.tile : shade(CS.tile, -0.05), { rot: [s * slope, 0, 0], jitter: 0 });
    for (let i = 0; i < Math.floor(w / 0.2); i++) k.s.box(0.05, 0.05, d / 2 + over, -w / 2 + 0.1 + i * 0.2, h + rise / 2 + 0.05, -d / 2 + s * (d / 4 + over / 2), i % 2 ? CS.tileRib : CS.tileDark, { rot: [s * slope, 0, 0], jitter: 0 });
  }
  k.s.box(w + 0.2, 0.12, 0.16, 0, h + rise + 0.04, -d / 2, CS.tileDark, { jitter: 0 });
  k.s.box(w + 0.22, 0.03, 0.18, 0, h + rise + 0.11, -d / 2, CS.white, { jitter: 0 });
  for (let i = 0; i < 3; i++) k.d.box(0.08, 0.05, 0.01, -w / 4 + i * w / 4, h + rise + 0.04, -d / 2 + 0.085, [CS.red, CS.green, CS.yellow][i], { jitter: 0 });
  // the open front: dark interior, vertical shop boards stacked to one side, a counter
  const front = k.at(0, 0, 0);
  front.d.box(w - 0.3, h - 0.45, 0.02, 0, (h - 0.45) / 2 + 0.3, 0.011, '#3d3029', { glow: o.glow ?? GLOW.shopLights, jitter: 0 });
  for (let i = 0; i < 3; i++) front.s.box(0.12, h - 0.5, 0.03, -w / 2 + 0.22 + i * 0.13, (h - 0.5) / 2 + 0.3, 0.03, CS.timber, { jitter: 0.02 });
  front.s.box(w - 0.4, 0.5, 0.26, 0.1, 0.25, 0.14, shade(CS.timber, 0.15), { jitter: 0 });
  front.s.box(w - 0.36, 0.04, 0.3, 0.1, 0.52, 0.14, CS.timber, { jitter: 0 });
  if (o.sign) {
    front.s.box(Math.min(w - 0.2, 0.32 * o.sign.length + 0.2), 0.28, 0.05, 0, h - 0.08, 0.04, CS.lacquer, { jitter: 0 });
    sign(front, o.sign, Math.min(w - 0.3, 0.32 * o.sign.length + 0.08), 0.22, 0, h - 0.08, 0.07, { bg: CS.lacquer, fg: CS.goldBright, font: 'kai', weight: 800 });
  }
  if (o.banner) {
    front.s.box(0.2, 0.9, 0.012, w / 2 - 0.16, h - 0.65, 0.05, CS.red, { jitter: 0 });
    sign(front, o.banner, 0.18, 0.86, w / 2 - 0.16, h - 0.65, 0.058, { bg: CS.red, fg: CS.coupletInk, font: 'kai', vertical: true, weight: 700 });
  }
  wares(front, o.wares ?? 'none', w);
  k.c.box(w, h + rise, d, 0, (h + rise) / 2, -d / 2);
  k.c.box(w - 0.36, 0.55, 0.3, 0.1, 0.27, 0.14);
}

/** What a shop shows on its counter and around its door. */
export function wares(k: Kit, kind: LowShopOptions['wares'], w: number): void {
  const y = 0.55;
  switch (kind) {
    case 'papercut': {
      // red paper-cuts pinned up in rows, a stack on the counter
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
        const x = -w / 2 + 0.45 + i * 0.26, yy = 0.95 + j * 0.34;
        k.s.box(0.2, 0.2, 0.01, x, yy, 0.025, CS.red, { rot: [0, 0, j % 2 ? 0.785 : 0], jitter: 0 });
        k.s.box(0.07, 0.07, 0.012, x, yy, 0.03, CS.white, { rot: [0, 0, 0.785], jitter: 0 });
      }
      k.s.box(0.4, 0.04, 0.2, 0.2, y + 0.02, 0.14, CS.red, { jitter: 0 });
      break;
    }
    case 'lanterns': {
      // a cluster of painted Chaozhou lanterns: round, drum and lotus shapes in many colors
      const colors = [CS.red, CS.yellow, '#e86f8f', CS.green, '#f2a33a', CS.blue];
      for (let i = 0; i < 6; i++) {
        const x = -w / 2 + 0.3 + i * (w - 0.5) / 5, yy = 1.25 - (i % 2) * 0.22;
        k.s.rod(x, 1.55, 0.28, x, yy + 0.12, 0.28, 0.006, CS.lacquer, { seg: 3, jitter: 0, noFooting: true });
        k.d.ball(0.1, x, yy, 0.28, colors[i], { glow: GLOW.shopLights, detail: i % 2 ? 0 : 1, scale: i % 3 === 1 ? [0.8, 1.3, 0.8] : [1, 0.85, 1], jitter: 0 });
        k.s.cyl(0.03, 0.12, x, yy - 0.2, 0.28, CS.yellow, { seg: 4, rTop: 0.01, jitter: 0, noFooting: true });
      }
      k.s.rod(-w / 2, 1.55, 0.28, w / 2, 1.55, 0.28, 0.012, CS.timber, { seg: 4, jitter: 0, noFooting: true });
      break;
    }
    case 'teapots': {
      // red clay teapots (手拉壶) on stepped shelves and the counter
      for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) {
        const x = -w / 2 + 0.4 + i * 0.25, yy = 0.85 + row * 0.3;
        if (row > 0) k.s.box(1.0, 0.03, 0.14, -w / 2 + 0.78, yy - 0.06, 0.06, CS.timber, { jitter: 0 });
        teapot(k, x, row === 0 ? y : yy - 0.04, row === 0 ? 0.16 : 0.07, 0.05);
      }
      break;
    }
    case 'carving': {
      // gold-lacquer carved panels leaning on the counter and hung on the wall
      for (let i = 0; i < 3; i++) {
        const x = -w / 2 + 0.45 + i * 0.36;
        k.s.box(0.3, 0.4, 0.03, x, 1.2, 0.03, CS.lacquer, { jitter: 0 });
        k.s.frame(0.3, 0.4, 0.035, 0.03, x, 1.2, 0.035, CS.gold);
        for (let j = 0; j < 3; j++) k.d.ball(0.045, x, 1.08 + j * 0.12, 0.05, j % 2 ? CS.goldBright : CS.gold, { detail: 0, scale: [1.4, 0.8, 0.4], jitter: 0 });
      }
      k.s.box(0.3, 0.36, 0.03, 0.3, y + 0.18, 0.2, CS.lacquer, { rot: [-0.2, 0, 0], jitter: 0 });
      break;
    }
    case 'tea': {
      // tea tins and a big jar of dancong
      const colors = [CS.red, CS.green, CS.yellow, CS.blue];
      for (let i = 0; i < 5; i++) k.s.cyl(0.06, 0.16, -w / 2 + 0.4 + i * 0.16, y, 0.14, colors[i % 4], { seg: 6, jitter: 0, noFooting: true });
      k.s.cyl(0.14, 0.32, w / 2 - 0.4, y, 0.12, '#8f3b2a', { seg: 8, rTop: 0.08, jitter: 0, noFooting: true });
      break;
    }
    default: break;
  }
}

/** A small round red-clay teapot (朱泥手拉壶) sitting at (x, y, z). */
export function teapot(k: Kit, x: number, y: number, z: number, r = 0.05): void {
  k.s.ball(r, x, y + r * 0.8, z, '#8f3b2a', { detail: 1, scale: [1, 0.8, 1], jitter: 0 });
  k.s.cyl(r * 0.35, r * 0.25, x, y + r * 1.4, z, '#7a3122', { seg: 5, jitter: 0, noFooting: true });
  k.s.rod(x + r * 0.8, y + r * 0.7, z, x + r * 1.6, y + r * 1.3, z, r * 0.16, '#8f3b2a', { seg: 4, jitter: 0, noFooting: true });
  k.s.box(r * 0.25, r * 0.8, r * 0.2, x - r * 1.05, y + r * 0.85, z, '#7a3122', { jitter: 0 });
}

/** A short granite bollard / mounting stone. */
export function bollard(k: Kit, x: number, z: number): void {
  k.s.cyl(0.1, 0.4, x, 0, z, CS.granite, { seg: 6, rTop: 0.085, jitter: 0 });
  k.c.box(0.2, 0.4, 0.2, x, 0.2, z);
}

/** World point of a kit-local point (convenience for strings between kits). */
export function wp(k: Kit, x: number, y: number, z: number): Vector3 { return k.p(x, y, z); }
