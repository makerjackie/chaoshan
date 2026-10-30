import { Vector3 } from 'three';
import { cached, type ColorLike, type Layer, type PartOptions, type Prim } from './kit';
import { ATLAS, type AtlasName } from './atlas-rects';

/** Leaf cards: flat or gently curved quads that show a painting of the world atlas (a banana
 * leaf, a spray of cane leaves, a clump of banyan leaves). Alpha-tested and drawn on the
 * double-sided foliage layer, a card is two triangles where a leaf clump of balls was hundreds.
 * Normals are bent away from the plant's centre so a crown of cards shades like one rounded
 * mass instead of a stack of flat planes. All prims carry `uv` (0..1 over the painting, v up). */

function prim(pos: number[], nor: number[], uv: number[]): Prim {
  return { pos: Float32Array.from(pos), nor: Float32Array.from(nor), uv: Float32Array.from(uv), count: pos.length / 3 };
}

/** Push a quad a-b-c-d (counter-clockwise from the front) as two triangles. */
function quad(out: { pos: number[]; nor: number[]; uv: number[] }, p: number[][], n: number[][], t: number[][]): void {
  for (const i of [0, 1, 2, 0, 2, 3]) { out.pos.push(...p[i]); out.nor.push(...n[i]); out.uv.push(...t[i]); }
}

const tmp = new Vector3();
function soft(x: number, y: number, z: number, cx: number, cy: number, cz: number, up = 0.6): number[] {
  tmp.set(x - cx, y - cy, z - cz).normalize();
  tmp.y += up;
  tmp.normalize();
  return [tmp.x, tmp.y, tmp.z];
}

/** A standing card: x -0.5..0.5, y 0..1, facing +Z; normals lean out of a point below its base. */
export const CARD = () => cached('card:quad', () => {
  const out = { pos: [] as number[], nor: [] as number[], uv: [] as number[] };
  const p = [[-0.5, 0, 0], [0.5, 0, 0], [0.5, 1, 0], [-0.5, 1, 0]];
  quad(out, p, p.map(([x, y, z]) => soft(x, y, z + 0.4, 0, -0.4, 0, 0.3)), [[0, 0], [1, 0], [1, 1], [0, 1]]);
  return prim(out.pos, out.nor, out.uv);
});

/** `n` standing cards crossed about the vertical axis (a tuft, a spray of cane leaves). */
export const CROSS = (n = 2) => cached(`card:cross:${n}`, () => {
  const out = { pos: [] as number[], nor: [] as number[], uv: [] as number[] };
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI, c = Math.cos(a) * 0.5, s = Math.sin(a) * 0.5;
    const p = [[-c, 0, s], [c, 0, -s], [c, 1, -s], [-c, 1, s]];
    quad(out, p, p.map(([x, y, z]) => soft(x, y, z, 0, -0.5, 0, 0.4)), [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
  return prim(out.pos, out.nor, out.uv);
});

/** A long leaf (banana) along +Z, 1 long and 1 wide, folded a little along its midrib (+Y at the
 * rib). It leaves the stem rising at `rise` radians above level and bends steadily down to
 * `tip` radians at its end, in `segments` steps. uv: u across, v from stem (0) to tip (1). */
export const LEAF = (rise: number, tip: number, segments = 4, fold = 0.08) => cached(`card:leaf:${rise.toFixed(2)}:${tip.toFixed(2)}:${segments}`, () => {
  const out = { pos: [] as number[], nor: [] as number[], uv: [] as number[] };
  const spine: [number, number][] = [[0, 0]];
  for (let i = 0; i < segments; i++) {
    const a = rise + (tip - rise) * (i + 0.5) / segments;
    const [y, z] = spine[i];
    spine.push([y + Math.sin(a) / segments, z + Math.cos(a) / segments]);
  }
  // width tapers to a rounded tip and a narrow base (the painting has the shape; this just fits it)
  for (let i = 0; i < segments; i++) {
    const [y0, z0] = spine[i], [y1, z1] = spine[i + 1];
    const v0 = i / segments, v1 = (i + 1) / segments;
    for (const side of [-1, 1]) {
      // half leaf from the midrib (x 0, raised by fold) to the edge (x ±0.5)
      const p = side < 0
        ? [[-0.5, y0, z0], [0, y0 + fold, z0], [0, y1 + fold, z1], [-0.5, y1, z1]]
        : [[0, y0 + fold, z0], [0.5, y0, z0], [0.5, y1, z1], [0, y1 + fold, z1]];
      const t = side < 0 ? [[0, v0], [0.5, v0], [0.5, v1], [0, v1]] : [[0.5, v0], [1, v0], [1, v1], [0.5, v1]];
      // normals: the leaf's own up, tilted toward the side it falls off to
      const n = p.map(([x, y, z]) => { tmp.set(x * 0.8, 1, -(z - y) * 0.15).normalize(); return [tmp.x, tmp.y, tmp.z]; });
      quad(out, p, n, t);
    }
  }
  return prim(out.pos, out.nor, out.uv);
});

/** A crown of `count` cards scattered over an ellipsoid (radii rx, ry, rz) around (0, 0, 0),
 * leaving out the underside. Each card is `size` across, faces outward with a random tilt, and
 * its normals point away from the crown's centre. Not cached: every tree is different. */
export function crownCards(r: () => number, count: number, rx: number, ry: number, rz: number, size: number, opts: { below?: number; tilt?: number } = {}): Prim {
  const out = { pos: [] as number[], nor: [] as number[], uv: [] as number[] };
  const below = opts.below ?? -0.35, tilt = opts.tilt ?? 0.9;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const start = r() * 10;
  const up = new Vector3(), side = new Vector3(), fwd = new Vector3(), n = new Vector3();
  for (let i = 0; i < count; i++) {
    // a Fibonacci spiral over the part of the sphere above `below`, jittered
    const y = 1 - (i + 0.5) / count * (1 - below);
    const ring = Math.sqrt(Math.max(0, 1 - y * y)), a = (i + start) * golden + (r() - 0.5) * 0.6;
    n.set(Math.cos(a) * ring, y, Math.sin(a) * ring).normalize();
    const cx = n.x * rx * 0.92, cy = n.y * ry * 0.92, cz = n.z * rz * 0.92;
    // the card plane: facing out, tilted at random so silhouettes break up
    fwd.copy(n).add(new Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(tilt)).normalize();
    side.set(0, 1, 0).cross(fwd);
    if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
    side.normalize();
    up.copy(fwd).cross(side).normalize();
    const spin = r() * Math.PI * 2, cs = Math.cos(spin), sn = Math.sin(spin);
    const u = side.clone().multiplyScalar(cs).addScaledVector(up, sn), v = up.clone().multiplyScalar(cs).addScaledVector(side, -sn);
    const h = size * (0.8 + r() * 0.4) / 2;
    const corner = (su: number, sv: number) => [cx + (u.x * su + v.x * sv) * h, cy + (u.y * su + v.y * sv) * h, cz + (u.z * su + v.z * sv) * h];
    const p = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
    quad(out, p, p.map(([x, y, z]) => soft(x, y, z, 0, -ry * 0.3, 0, 0.25)), [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
  return prim(out.pos, out.nor, out.uv);
}

/** A flat panel x, y -0.5..0.5 facing +Z (a painted decal on a wall, or laid on a floor). */
export const PANEL = () => cached('card:panel', () => {
  const out = { pos: [] as number[], nor: [] as number[], uv: [] as number[] };
  const p = [[-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0]];
  quad(out, p, p.map(() => [0, 0, 1]), [[0, 0], [1, 0], [1, 1], [0, 1]]);
  return prim(out.pos, out.nor, out.uv);
});

/** A painting of the atlas on a wall: `w` by `h` centred at (x, y, z), facing +Z (turn it with
 * `rot`). Put it a few millimetres proud of the surface it sits on. */
export function decal(layer: Layer, name: AtlasName, w: number, h: number, x: number, y: number, z: number, o: PartOptions & { color?: ColorLike } = {}): void {
  layer.shape(PANEL(), w, h, 1, x, y, z, o.color ?? '#ffffff', { jitter: 0, ...o, tex: ATLAS[name] });
}
