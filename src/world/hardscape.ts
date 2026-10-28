import type { Ctx } from './context';
import type { Frame } from './frame';
import { subDir } from './layout';
import { shade, mix } from './kit';
import { C } from './palette';
import { CAST } from './groundPaint';

/** Built ground: precast concrete slabs, bricks set on edge, a brick ring round a tree.
 * Low real geometry instead of ground paint, so paths read by their lit edges and the
 * shadow line under them, the way built streets do; the paint underneath only shows in
 * the joints. Everything sits on the ground through `b.on` (each piece on its own
 * tangent frame), stands at most a few centimetres proud and has no collider: feet
 * sink by less than a sole. */

/** Height of a slab's top above the ground. */
const SLAB_TOP = 0.03;

export interface WalkOptions {
  /** Slab edge (m). */
  cell?: number;
  /** Bricks set on edge, tilted like teeth, along both sides (`狗牙砖`). */
  teeth?: boolean;
  /** First leg (index into `line`) that gets teeth: leave a junction open. */
  teethFrom?: number;
  zone?: string;
  seed?: number;
}

/** A path of square slabs along `line` (local x,z of `frame`), `width` across. */
export function slabWalk(ctx: Ctx, frame: Frame, line: [number, number][], width: number, o: WalkOptions = {}): void {
  const { b, ground } = ctx;
  const cell = o.cell ?? 0.45;
  const columns = Math.max(1, Math.round(width / cell));
  const placed: [number, number][] = [];
  let seed = o.seed ?? 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const shades = [C.concrete, shade(C.concrete, -0.035), shade(C.concrete, 0.025), mix(C.concrete, '#b9b3a2', 0.5)];
  // the bed the slabs are laid in: shows as dark joints between them
  ground.ribbon(line.map(([x, z]) => subDir(frame, x, z)), columns * cell + 0.06, shade(C.concrete, -0.32), { lift: 0.02, strips: 2, style: CAST });
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i], [bx, bz] = line[i + 1];
    const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz);
    if (length < 1e-3) continue;
    const hx = dx / length, hz = dz / length, yaw = Math.atan2(dx, dz);
    for (let s = cell / 2; s < length + cell * 0.3; s += cell) {
      for (let j = 0; j < columns; j++) {
        const across = (j - (columns - 1) / 2) * cell;
        const x = ax + hx * s + hz * across, z = az + hz * s - hx * across;
        // corners: the next leg starts where this one ended; skip slabs that would overlap
        if (placed.some(([px, pz]) => (px - x) ** 2 + (pz - z) ** 2 < (cell * 0.75) ** 2)) continue;
        placed.push([x, z]);
        const k = b.on(frame, x, z, yaw + (rand() - 0.5) * 0.03, 0, o.zone);
        const sink = rand() * 0.006;
        k.s.box(cell - 0.03, 0.08, cell - 0.03, 0, SLAB_TOP - sink - 0.04, 0, shades[Math.floor(rand() * shades.length)], { jitter: 0, noFooting: true });
      }
    }
    if (o.teeth && i >= (o.teethFrom ?? 0)) {
      for (const side of [-1, 1]) {
        // each brick leans 45° along the path, half buried: a sawtooth of brick corners
        const off = side * (columns * cell / 2 + 0.07);
        for (let s = 0.04; s < length; s += 0.08) {
          const x = ax + hx * s + hz * off, z = az + hz * s - hx * off;
          const k = ctx.b.on(frame, x, z, yaw, 0, o.zone);
          k.at(0, -0.045, 0, 0, 0.78).s.box(0.11, 0.24, 0.053, 0, 0, 0, rand() > 0.3 ? C.redBrick : shade(C.redBrick, -0.08), { jitter: 0, noFooting: true });
        }
      }
    }
  }
}

/** A ring of bricks on edge round a tree, dark earth inside. */
export function treeRing(ctx: Ctx, frame: Frame, x: number, z: number, radius: number, zone?: string): void {
  const { b, ground } = ctx;
  ground.disc(subDir(frame, x, z), radius, radius, '#5e4a3a', { lift: 0.03, segments: 18 });
  // bricks on end, side by side round the ring (each one's length along the ring)
  const count = Math.round(radius * Math.PI * 2 / 0.12);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const k = b.on(frame, x + Math.cos(a) * radius, z + Math.sin(a) * radius, -a, 0, zone);
    k.s.box(0.06, 0.13, 0.115, 0, 0.03, 0, i % 5 ? C.redBrick : shade(C.redBrick, -0.1), { jitter: 0, noFooting: true });
  }
}

/** A cast-iron manhole cover flush with the ground (a slab path's junction, a yard). */
export function manhole(ctx: Ctx, frame: Frame, x: number, z: number, zone?: string): void {
  const k = ctx.b.on(frame, x, z, 0, 0, zone);
  k.s.cyl(0.3, 0.05, 0, SLAB_TOP - 0.02, 0, C.concreteDark, { seg: 14, noFooting: true });
  k.s.cyl(0.24, 0.05, 0, SLAB_TOP - 0.015, 0, '#4a4a4e', { seg: 14, noFooting: true });
  for (const r of [0.08, 0.16]) k.d.cyl(r, 0.01, 0, SLAB_TOP + 0.011, 0, '#5c5c62', { seg: 10, noFooting: true, rTop: r - 0.02 });
}
