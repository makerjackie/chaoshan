import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Euler, ExtrudeGeometry,
  IcosahedronGeometry, OctahedronGeometry, SphereGeometry, Matrix3, Matrix4, Quaternion, Shape, Vector3,
} from 'three';
import { terrainHeight } from './terrain';
import { PLANET_RADIUS } from '../chapter/data';
import type { AtlasRect } from './atlas-rects';

/** Geometry kit: every visible thing in the world is assembled from a handful
 * of flat-shaded primitives, transformed into world space and appended to a
 * few big collectors (one per zone and material kind). Static scenery is
 * therefore a few dozen draw calls no matter how many details exist. */

export type ColorLike = string | Color;
const colorCache = new Map<string, Color>();
export function toColor(value: ColorLike): Color {
  if (typeof value !== 'string') return value;
  let color = colorCache.get(value);
  if (!color) { color = new Color(value); colorCache.set(value, color); }
  return color;
}

/** Linear-space shading helpers. */
export function shade(value: ColorLike, amount: number): Color {
  const color = toColor(value).clone();
  if (amount >= 0) return color.lerp(new Color(1, 1, 1), amount);
  return color.multiplyScalar(1 + amount);
}
export function mix(a: ColorLike, b: ColorLike, t: number): Color { return toColor(a).clone().lerp(toColor(b), t); }

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A cached flat-shaded primitive: positions and face normals, no index. Cards carry `uv`
 * (0..1 over the painting) and are drawn with a `tex` rect of the world atlas. */
export interface Prim { pos: Float32Array; nor: Float32Array; count: number; uv?: Float32Array }

function toPrim(source: BufferGeometry): Prim {
  const geometry = source.index ? source.toNonIndexed() : source.clone();
  if (geometry.getAttribute('uv')) geometry.deleteAttribute('uv');
  geometry.computeVertexNormals();
  const pos = Float32Array.from(geometry.getAttribute('position').array as ArrayLike<number>);
  const nor = Float32Array.from(geometry.getAttribute('normal').array as ArrayLike<number>);
  geometry.dispose();
  return { pos, nor, count: pos.length / 3 };
}

/** Faces are given counter-clockwise as seen from outside. */
export function polyPrim(faces: number[][][]): Prim {
  const positions: number[] = [];
  for (const face of faces) {
    for (let i = 1; i + 1 < face.length; i++) positions.push(...face[0], ...face[i], ...face[i + 1]);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  return toPrim(geometry);
}

const cache = new Map<string, Prim>();
export function cached(key: string, make: () => Prim): Prim {
  let prim = cache.get(key);
  if (!prim) { prim = make(); cache.set(key, prim); }
  return prim;
}

/** Unit cube centered on the origin. */
export const BOX = () => cached('box', () => toPrim(new BoxGeometry(1, 1, 1)));
/** Cylinder of height 1 from y=0 up, bottom radius 1, top radius `ratio`. */
export type Caps = 'both' | 'top' | 'none';
export const CYL = (segments: number, ratio = 1, caps: Caps = 'top') => cached(`cyl:${segments}:${ratio.toFixed(3)}:${caps}`, () => {
  const g = new CylinderGeometry(ratio, 1, 1, segments, 1).translate(0, 0.5, 0).toNonIndexed();
  const position = g.getAttribute('position');
  const keep: number[] = [];
  for (const group of g.groups) {
    if (group.materialIndex === 0 || (group.materialIndex === 1 && caps !== 'none') || (group.materialIndex === 2 && caps === 'both')) {
      for (let i = group.start; i < group.start + group.count; i++) keep.push(position.getX(i), position.getY(i), position.getZ(i));
    }
  }
  const out = new BufferGeometry();
  out.setAttribute('position', new BufferAttribute(new Float32Array(keep), 3));
  return toPrim(out);
});
/** Octahedron of radius 1 (8 triangles): a cheap flower head or pebble. */
export const OCTA = () => cached('octa', () => toPrim(new OctahedronGeometry(1, 0)));
/** Box without its bottom face (things that stand on the ground). */
export const BOX_NB = () => cached('box-nb', () => {
  const g = new BoxGeometry(1, 1, 1).toNonIndexed();
  const p = g.getAttribute('position');
  const keep: number[] = [];
  for (let i = 0; i < p.count; i++) if (Math.floor(i / 6) !== 3) keep.push(p.getX(i), p.getY(i), p.getZ(i));
  const out = new BufferGeometry();
  out.setAttribute('position', new BufferAttribute(new Float32Array(keep), 3));
  return toPrim(out);
});
/** Rectangular picture frame in the unit box (z 0..1, open back): a hole of relative size hx by hy. */
export const FRAME = (hx: number, hy: number) => cached(`frame:${hx.toFixed(2)}:${hy.toFixed(2)}`, () => {
  const O: V3[] = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
  const I: V3[] = O.map(([x, y]) => [x * hx, y * hy]);
  const faces: number[][][] = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    faces.push([[O[i][0], O[i][1], 1], [O[j][0], O[j][1], 1], [I[j][0], I[j][1], 1], [I[i][0], I[i][1], 1]]);
    // outer wall (faces away from the center) and inner wall (faces the opening)
    faces.push([[O[j][0], O[j][1], 0], [O[i][0], O[i][1], 0], [O[i][0], O[i][1], 1], [O[j][0], O[j][1], 1]]);
    faces.push([[I[i][0], I[i][1], 0], [I[j][0], I[j][1], 0], [I[j][0], I[j][1], 1], [I[i][0], I[i][1], 1]]);
  }
  return polyPrim(faces);
});
type V3 = [number, number];
/** Cone of height 1 from y=0, base radius 1. */
export const CONE = (segments: number, base = false) => cached(`cone:${segments}:${base}`, () => {
  const g = new ConeGeometry(1, 1, segments, 1).translate(0, 0.5, 0).toNonIndexed();
  const position = g.getAttribute('position');
  const keep: number[] = [];
  for (const group of g.groups) {
    if (group.materialIndex === 0 || base) for (let i = group.start; i < group.start + group.count; i++) keep.push(position.getX(i), position.getY(i), position.getZ(i));
  }
  const out = new BufferGeometry();
  out.setAttribute('position', new BufferAttribute(new Float32Array(keep), 3));
  return toPrim(out);
});
/** Unit-radius low-poly ball. */
export const BALL = (detail = 1) => cached(`ball:${detail}`, () => toPrim(new IcosahedronGeometry(1, detail)));
/** A soft, slightly lumpy ball with smooth normals: leaf clumps read as round
 * puffs instead of faceted stones. */
export const SOFTBALL = (detail = 1) => cached(`softball:${detail}`, () => {
  // detail 0: a 42-triangle sphere (rounder than a 20-face icosahedron at about twice the cost)
  const source = detail > 0 ? new IcosahedronGeometry(1, detail) : new SphereGeometry(1, 7, 4);
  source.deleteAttribute('normal'); source.deleteAttribute('uv');
  const geometry = mergeVertices(source);
  source.dispose();
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const lump = detail > 0 ? 1 + 0.07 * Math.sin(5.1 * x + 1.3) * Math.sin(4.7 * y + 0.4) * Math.sin(5.3 * z + 2.1) : 1;
    position.setXYZ(i, x * lump, y * lump, z * lump);
  }
  geometry.computeVertexNormals();
  const flat = geometry.toNonIndexed();
  geometry.dispose();
  const pos = Float32Array.from(flat.getAttribute('position').array as ArrayLike<number>);
  const nor = Float32Array.from(flat.getAttribute('normal').array as ArrayLike<number>);
  flat.dispose();
  return { pos, nor, count: pos.length / 3 };
});
/** Gable roof prism, base 1x1 on y=0, ridge height 1 along Z. */
export const GABLE = () => cached('gable', () => {
  const a = 0.5, b = 0.5;
  const A = [-a, 0, -b], B = [a, 0, -b], C = [a, 0, b], D = [-a, 0, b], R1 = [0, 1, -b], R2 = [0, 1, b];
  return polyPrim([[D, C, R2], [B, A, R1], [C, B, R1, R2], [A, D, R2, R1], [A, B, C, D]]);
});
/** A round-tile rib (筒瓦 row) lying on a roof slab: the two slopes of a gable prism and the
 * end at -Z (the eave), no bottom and no top end. Base 1x1 on y=0, crest height 1 along Z. 5 triangles. */
export const RIB = () => cached('rib', () => {
  const a = 0.5, b = 0.5;
  const A = [-a, 0, -b], B = [a, 0, -b], C = [a, 0, b], D = [-a, 0, b], R1 = [0, 1, -b], R2 = [0, 1, b];
  return polyPrim([[B, A, R1], [C, B, R1, R2], [A, D, R2, R1]]);
});
/** Hip roof: base 1x1, ridge shortened by `inset` on both ends, height 1. */
export const HIP = (inset: number) => cached(`hip:${inset.toFixed(3)}`, () => {
  const a = 0.5, b = 0.5, r = Math.max(0, b - inset);
  const A = [-a, 0, -b], B = [a, 0, -b], C = [a, 0, b], D = [-a, 0, b], R1 = [0, 1, -r], R2 = [0, 1, r];
  return polyPrim([[D, C, R2], [B, A, R1], [C, B, R1, R2], [A, D, R2, R1], [A, B, C, D]]);
});
/** Ramp / wedge, base 1x1 on y=0 rising to y=1 at +Z. */
export const WEDGE = () => cached('wedge', () => {
  const a = 0.5, b = 0.5;
  const A = [-a, 0, -b], B = [a, 0, -b], C = [a, 0, b], D = [-a, 0, b], E = [-a, 1, b], F = [a, 1, b];
  return polyPrim([[A, E, F, B], [D, C, F, E], [B, F, C], [A, D, E], [A, B, C, D]]);
});

/** A single vertical triangle blade (double sided material): 1 wide at y=0, apex at y=1. */
export const BLADE = () => cached('blade', () => polyPrim([[[-0.5, 0, 0], [0.5, 0, 0], [0, 1, 0]]]));

/** Extrusion of a 2D outline along +Z from 0 to 1. */
export function shapePrim(key: string, make: () => Shape, curveSegments = 5): Prim {
  return cached(`shape:${key}`, () => toPrim(new ExtrudeGeometry(make(), { depth: 1, bevelEnabled: false, curveSegments })));
}

export interface PartOptions {
  rot?: [number, number, number];
  /** Do not extend a grounded box/cylinder down to the terrain (things meant to hover). */
  noFooting?: boolean;
  scale?: [number, number, number];
  /** Glow channel written to the `aGlow` attribute of glow collectors. */
  glow?: number;
  /** Foliage wind amount: 0 rigid; otherwise sway grows with local height / swayHeight. */
  sway?: number;
  swayHeight?: number;
  jitter?: number;
  /** Atlas rect (src/world/atlas-rects.ts) for a primitive with `uv`: the painting it shows. */
  tex?: AtlasRect;
}

export type Kind = 'plain' | 'sway' | 'glow';

const tmpMatrix = new Matrix4();
const tmpNormalMatrix = new Matrix3();
const tmpQuat = new Quaternion();
const tmpVec = new Vector3();
const tmpScale = new Vector3();
const tmpPos = new Vector3();
const tmpEuler = new Euler();

/* ------------------------------------------------ planet bend
 * Every kit draws in a flat frame that touches the planet only at its origin. A wide house
 * then floats at its corners, and a row of houses, each upright on its own tangent plane,
 * opens V-shaped gaps between neighbours. So geometry is bent onto the sphere as it is
 * collected: a point keeps the direction (from the planet centre) of its footprint on the
 * frame's tangent plane, and its height above the frame becomes height above the sphere.
 * This central projection maps straight lines of the plan to great circles, so every wall
 * stays a plane (trims and plinths a few millimetres proud of it stay proud) and footprints
 * land exactly where the flat frame put them. Up to BEND_FAN high the walls are radial, so
 * neighbours meet along their whole height; above it the widening eases off, so towers keep
 * their shape.
 * Only roots in `BENT` are bent (rows of narrow buildings: arcade bays, street blocks): a long
 * near-level face (a ridge, a roof slab) stays one flat triangle pair and would sag below the
 * curved small parts on it by L²/8R (12 cm over 5 m), and splitting every such face costs too
 * many triangles. Elsewhere `footingDrop` extends grounded boxes down to the curved ground. */
const BEND_FAN = 4, BEND_EASE = 2.5;
export const BENT = new WeakSet<Matrix4>();
/** Debug/tests: draw flat frames as before. */
export const BEND = { off: typeof location !== 'undefined' && new URLSearchParams(location.search).has('flat') };
const bendAxis = new Vector3();
let bendCos = 1, bendSin = 0, bendActive = false;

/** Spread gain over height: 1 (radial walls) up to BEND_FAN, then easing to a constant width. */
function bendGain(y: number): number {
  if (y <= BEND_FAN) return 1;
  const R = PLANET_RADIUS;
  const widen = 1 + (BEND_FAN + BEND_EASE * (1 - Math.exp(-(y - BEND_FAN) / BEND_EASE))) / R;
  return widen * R / (R + y);
}

/** Bend a world point `p` drawn flat in `root`'s frame onto the sphere (in place). Remembers
 * the rotation so `bendNormal` can turn this point's normal with it. */
export function bendPoint(root: Matrix4, p: Vector3): Vector3 {
  bendActive = false;
  if (BEND.off || !BENT.has(root)) return p;
  const e = root.elements;
  const cx = e[12], cy = e[13], cz = e[14];
  const r0 = Math.sqrt(cx * cx + cy * cy + cz * cz);
  if (r0 < 1) return p;
  const nx = cx / r0, ny = cy / r0, nz = cz / r0;
  const vx = p.x - cx, vy = p.y - cy, vz = p.z - cz;
  const y = vx * nx + vy * ny + vz * nz;
  const hx = vx - nx * y, hy = vy - ny * y, hz = vz - nz * y;
  const s = Math.sqrt(hx * hx + hy * hy + hz * hz);
  if (s < 1e-7) return p;
  const theta = Math.atan2(s * bendGain(y), r0);
  const c = Math.cos(theta), sn = Math.sin(theta), radius = r0 + y;
  const ux = hx / s, uy = hy / s, uz = hz / s;
  p.set((nx * c + ux * sn) * radius, (ny * c + uy * sn) * radius, (nz * c + uz * sn) * radius);
  bendAxis.set(ny * uz - nz * uy, nz * ux - nx * uz, nx * uy - ny * ux);
  bendCos = c; bendSin = sn; bendActive = true;
  return p;
}

/** Turn a direction by the rotation of the last `bendPoint` (in place). */
export function bendNormal(v: Vector3): Vector3 {
  if (!bendActive) return v;
  const k = bendAxis, d = k.dot(v);
  const cx = k.y * v.z - k.z * v.y, cy = k.z * v.x - k.x * v.z, cz = k.x * v.y - k.y * v.x;
  return v.set(v.x * bendCos + cx * bendSin + k.x * d * (1 - bendCos), v.y * bendCos + cy * bendSin + k.y * d * (1 - bendCos), v.z * bendCos + cz * bendSin + k.z * d * (1 - bendCos));
}

const bendScratch = new Vector3();
const bendQuat = new Quaternion();
/** The world matrix of a nested frame (`root` · `base`) with its origin bent onto the sphere and
 * its axes turned with it: for models and animated parts placed at a kit's origin. */
export function bentMatrix(root: Matrix4, base: Matrix4 | null, out = new Matrix4()): Matrix4 {
  out.copy(root);
  if (base) out.multiply(base);
  bendScratch.setFromMatrixPosition(out);
  bendPoint(root, bendScratch);
  if (bendActive) {
    bendQuat.setFromAxisAngle(bendAxis, Math.atan2(bendSin, bendCos));
    out.premultiply(new Matrix4().makeRotationFromQuaternion(bendQuat));
  }
  return out.setPosition(bendScratch);
}

/** Growable vertex store. `kind` decides the extra per-vertex attribute. */
export class Collector {
  private positions: number[] = [];
  private normals: number[] = [];
  private colors: number[] = [];
  private extra: number[] = [];
  /** Atlas UVs, created by the first textured part (earlier vertices get 0,0: the white corner). */
  private uvs: number[] | null = null;
  triangles = 0;
  /** Audit only (FIT.trace): first triangle index and source line of every part. */
  private sources: [number, string][] = [];
  constructor(readonly kind: Kind, private readonly random: () => number) {}

  get empty(): boolean { return this.positions.length === 0; }

  /** `rel` maps the primitive into the root frame, `root` maps the frame to the world. */
  add(prim: Prim, rel: Matrix4, root: Matrix4, color: ColorLike, options: PartOptions = {}): void {
    const world = tmpMatrix.multiplyMatrices(root, rel);
    tmpNormalMatrix.getNormalMatrix(world);
    const c = toColor(color);
    const jitter = options.jitter ?? 0.025;
    const v = 1 + (this.random() - 0.5) * 2 * jitter;
    const r = c.r * v, g = c.g * v, b = c.b * v;
    const swayHeight = options.swayHeight ?? 1;
    const swayAmount = options.sway ?? 0;
    const n = prim.count;
    const e = rel.elements;
    if (FIT.trace) this.sources.push([this.triangles, caller()]);
    const tex = prim.uv && options.tex;
    if (tex && !this.uvs) this.uvs = new Array((this.positions.length / 3) * 2).fill(0);
    if (this.uvs) {
      if (tex) for (let i = 0; i < n; i++) this.uvs.push(tex.u0 + prim.uv![i * 2] * (tex.u1 - tex.u0), tex.v0 + prim.uv![i * 2 + 1] * (tex.v1 - tex.v0));
      else for (let i = 0; i < n; i++) this.uvs.push(0, 0);
    }
    for (let i = 0; i < n; i++) {
      const o = i * 3;
      tmpVec.set(prim.pos[o], prim.pos[o + 1], prim.pos[o + 2]);
      if (this.kind === 'sway') {
        const y = e[1] * tmpVec.x + e[5] * tmpVec.y + e[9] * tmpVec.z + e[13];
        this.extra.push(swayAmount === 0 ? 0 : swayAmount * Math.pow(Math.min(1, Math.max(0, y / swayHeight)), 1.2));
      } else if (this.kind === 'glow') this.extra.push(options.glow ?? 0);
      bendPoint(root, tmpVec.applyMatrix4(world));
      this.positions.push(tmpVec.x, tmpVec.y, tmpVec.z);
      bendNormal(tmpVec.set(prim.nor[o], prim.nor[o + 1], prim.nor[o + 2]).applyMatrix3(tmpNormalMatrix).normalize());
      this.normals.push(tmpVec.x, tmpVec.y, tmpVec.z);
      this.colors.push(r, g, b);
    }
    this.triangles += n / 3;
  }

  /** World-space triangles (flat normals computed from winding), one color. */
  addSoup(points: number[], color: ColorLike, glow = 0): void {
    const c = toColor(color);
    const v = 1 + (this.random() - 0.5) * 0.04;
    if (FIT.trace) this.sources.push([this.triangles, caller()]);
    if (this.uvs) for (let i = 0; i < points.length / 3; i++) this.uvs.push(0, 0);
    const a = new Vector3(), b = new Vector3(), d = new Vector3();
    for (let i = 0; i + 8 < points.length + 0; i += 9) {
      a.set(points[i], points[i + 1], points[i + 2]); b.set(points[i + 3], points[i + 4], points[i + 5]); d.set(points[i + 6], points[i + 7], points[i + 8]);
      const n = b.clone().sub(a).cross(d.clone().sub(a)).normalize();
      for (let k = 0; k < 3; k++) {
        this.positions.push(points[i + k * 3], points[i + k * 3 + 1], points[i + k * 3 + 2]);
        this.normals.push(n.x, n.y, n.z);
        this.colors.push(c.r * v, c.g * v, c.b * v);
        if (this.kind !== 'plain') this.extra.push(this.kind === 'glow' ? glow : 0);
      }
    }
    this.triangles += points.length / 9;
  }

  build(): BufferGeometry | null {
    if (!this.positions.length) return null;
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(this.positions), 3));
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(this.normals), 3));
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(this.colors), 3));
    if (this.kind === 'sway') geometry.setAttribute('aSway', new BufferAttribute(new Float32Array(this.extra), 1));
    if (this.kind === 'glow') geometry.setAttribute('aGlow', new BufferAttribute(new Float32Array(this.extra), 1));
    if (this.uvs) geometry.setAttribute('uv', new BufferAttribute(new Float32Array(this.uvs), 2));
    geometry.computeBoundingSphere();
    geometry.computeBoundingBox();
    if (FIT.trace) geometry.userData.sources = this.sources;
    return geometry;
  }
}

/** Position-only triangle soup of invisible collision shapes. */
export class ColliderStore {
  positions: number[] = [];
  add(prim: Prim, rel: Matrix4, root: Matrix4): void {
    const world = tmpMatrix.multiplyMatrices(root, rel);
    for (let i = 0; i < prim.count; i++) {
      const o = i * 3;
      bendPoint(root, tmpVec.set(prim.pos[o], prim.pos[o + 1], prim.pos[o + 2]).applyMatrix4(world));
      this.positions.push(tmpVec.x, tmpVec.y, tmpVec.z);
    }
  }
  /** Raw triangles already in world space. */
  addWorldTriangles(points: ArrayLike<number>): void { for (let i = 0; i < points.length; i++) this.positions.push(points[i]); }
  build(): BufferGeometry | null {
    if (!this.positions.length) return null;
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(this.positions), 3));
    geometry.computeBoundingSphere();
    geometry.computeBoundingBox();
    return geometry;
  }
}

/** Local transform from translation, Euler (YXZ) rotation and scale. */
export function matrix(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, out = new Matrix4()): Matrix4 {
  tmpQuat.setFromEuler(tmpEuler.set(rx, ry, rz, 'YXZ'));
  return out.compose(tmpPos.set(x, y, z), tmpQuat, tmpScale.set(sx, sy, sz));
}

/** Anything that can receive primitives. */
export interface Sink {
  part(prim: Prim, rel: Matrix4, root: Matrix4, color: ColorLike, options?: PartOptions): void;
}
export class CollectorSink implements Sink {
  constructor(readonly collector: Collector) {}
  part(prim: Prim, rel: Matrix4, root: Matrix4, color: ColorLike, options?: PartOptions): void {
    this.collector.add(prim, rel, root, color, options);
  }
}
export class ColliderSink implements Sink {
  constructor(readonly store: ColliderStore) {}
  part(prim: Prim, rel: Matrix4, root: Matrix4): void { this.store.add(prim, rel, root); }
}

const relScratch = new Matrix4();
const footScratch = new Matrix4();
const footPoint = new Vector3();
const footDir = new Vector3();

/** Tally of automatic footings (see `footingDrop`), for the alignment report. */
export const FOOTINGS = { count: 0, maxDrop: 0 };

/** On a planet of radius 14 a flat footprint's corners lift off the ground (a 4 m
 * wide hut floats 0.3 m at its corners) and slopes make it worse. A box or
 * cylinder that stands on the ground at its centre is extended downward until
 * every corner is buried; anything deliberately raised (centre above ground) is
 * left alone. Returns the extra depth in layer units. */
function footingDrop(root: Matrix4, base: Matrix4 | null, x: number, z: number, hx: number, hz: number, bottom: number, round: boolean): number {
  const m = base ? footScratch.multiplyMatrices(root, base) : root;
  const gapAt = (px: number, pz: number) => {
    bendPoint(root, footPoint.set(px, bottom, pz).applyMatrix4(m));
    const r = footPoint.length();
    return r - terrainHeight(footDir.copy(footPoint).divideScalar(r));
  };
  if (gapAt(x, z) > 0.06) return 0;
  let worst = -Infinity;
  const corners = round ? [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]] : [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const [cx, cz] of corners) worst = Math.max(worst, gapAt(x + cx * hx, z + cz * hz));
  if (worst < 0.02) return 0;
  const drop = Math.min(1.2, worst + 0.05);
  FOOTINGS.count++; FOOTINGS.maxDrop = Math.max(FOOTINGS.maxDrop, drop);
  return drop;
}

/** Ground-fit audit (tests/tools/fit.ts, tests/fit.test.ts). When enabled every grounded
 * post (a steep rod or taper whose low end is at the layer's ground) records how far its
 * foot ends up above the real terrain, and every long horizontal run (rails, walls) how
 * much its clearance over the curved ground changes along its length. `noFix` turns the
 * automatic rod footings off to measure the authored geometry. */
export interface FitRecord { kind: 'post' | 'run' | 'spot'; gap: number; at: [number, number, number]; where: string; along?: number[] }
export const FIT = { enabled: false, noFix: false, trace: false, records: [] as FitRecord[] };

function caller(): string {
  const lines = (new Error().stack ?? '').split('\n');
  for (const line of lines) {
    const m = line.match(/src\/world\/([a-z0-9-]+)\.ts:(\d+)/i);
    if (m && m[1] !== 'kit' && m[1] !== 'context') return `${m[1]}.ts:${m[2]}`;
  }
  return '?';
}

/** Height of a world point above the terrain under it. */
function clearance(p: Vector3): number {
  const r = p.length();
  return r - terrainHeight(footDir.copy(p).divideScalar(r));
}

const runA = new Vector3();
const runB = new Vector3();
const runP = new Vector3();
const IDENTITY = new Matrix4();

/** A drawing surface bound to a frame. `root` maps the frame to the world; `base`
 * is the accumulated transform of nested `at()` frames. Every coordinate passed
 * to the methods is in the layer frame: +Y up, +Z front, +X to the viewer's right
 * when looking at the front. */
export class Layer {
  constructor(readonly sink: Sink, readonly root: Matrix4, readonly base: Matrix4 | null = null) {}
  private put(prim: Prim, m: Matrix4, color: ColorLike, o?: PartOptions): void {
    this.sink.part(prim, this.base ? relScratch.multiplyMatrices(this.base, m) : m, this.root, color, o);
  }

  /** Axis-aligned box by center and size. */
  box(sx: number, sy: number, sz: number, x: number, y: number, z: number, color: ColorLike = '#fff', o?: PartOptions): this {
    const r = o?.rot;
    // rails, kerbs and copings: long and thin in both other directions
    if (FIT.enabled && !r && this.sink instanceof CollectorSink && Math.max(sx, sz) > 1.2 && Math.min(sx, sz) <= 0.3 && sy <= 0.3) {
      const by = y - sy / 2;
      if (sx >= sz) this.auditRun(x - sx / 2, by, z, x + sx / 2, by, z); else this.auditRun(x, by, z - sz / 2, x, by, z + sz / 2);
    }
    if (!r && !o?.noFooting && y - sy / 2 <= 0.03 && y - sy / 2 >= -0.9) {
      const drop = footingDrop(this.root, this.base, x, z, sx / 2, sz / 2, y - sy / 2, false);
      if (drop > 0) { sy += drop; y -= drop / 2; }
    }
    // boxes resting on the ground plane never show their bottom face
    const grounded = !r && y - sy / 2 <= 0.03 && y - sy / 2 >= -0.9 && this.sink instanceof CollectorSink && this.base === null;
    this.put(grounded ? BOX_NB() : BOX(), matrix(x, y, z, r?.[0], r?.[1], r?.[2], sx, sy, sz), color, o);
    return this;
  }
  /** Open picture frame (hole relative size hx,hy) of outer size w x h and depth t, front toward +Z. */
  frame(w: number, h: number, t: number, thickness: number, x: number, y: number, z: number, color: ColorLike = '#fff', o?: PartOptions): this {
    this.put(FRAME(Math.max(0.05, (w - 2 * thickness) / w), Math.max(0.05, (h - 2 * thickness) / h)), matrix(x, y, z, 0, 0, 0, w, h, t), color, o);
    return this;
  }
  /** Octahedron (8 triangles) of radius r, scaled per axis. */
  octa(r: number, x: number, y: number, z: number, color: ColorLike = '#fff', o: PartOptions = {}): this {
    const s = o.scale ?? [1, 1, 1];
    const rot = o.rot;
    this.put(OCTA(), matrix(x, y, z, rot?.[0], rot?.[1], rot?.[2], r * s[0], r * s[1], r * s[2]), color, o);
    return this;
  }
  /** Box by min/max corners. */
  block(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, color: ColorLike = '#fff', o?: PartOptions): this {
    return this.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, color, o);
  }
  /** Vertical cylinder standing on y with bottom radius r, top radius rTop. */
  cyl(r: number, h: number, x: number, y: number, z: number, color: ColorLike = '#fff', o: PartOptions & { seg?: number; rTop?: number; caps?: Caps } = {}): this {
    const rot = o.rot;
    if (!rot && !o.noFooting && y <= 0.03 && y >= -0.9 && r > 0.12) {
      const drop = footingDrop(this.root, this.base, x, z, r, r, y, true);
      if (drop > 0) {
        // keep the authored top radius: a taper is extended along its own slope
        const top = o.rTop ?? r;
        o = { ...o, rTop: top };
        r = r + (r - top) * drop / h;
        h += drop; y -= drop;
      }
    }
    const ratio = o.rTop === undefined ? 1 : o.rTop / r;
    this.put(CYL(o.seg ?? 8, ratio, o.caps ?? 'top'), matrix(x, y, z, rot?.[0], rot?.[1], rot?.[2], r, h, r), color, o);
    return this;
  }
  /** Cylinder lying along local X, centered at (x,y,z). */
  barrelX(r: number, len: number, x: number, y: number, z: number, color: ColorLike = '#fff', o: PartOptions & { seg?: number } = {}): this {
    this.put(CYL(o.seg ?? 8, 1, 'both'), matrix(x - len / 2, y, z, 0, 0, -Math.PI / 2, r, len, r), color, o);
    return this;
  }
  /** Cylinder lying along local Z, centered at (x,y,z). */
  barrelZ(r: number, len: number, x: number, y: number, z: number, color: ColorLike = '#fff', o: PartOptions & { seg?: number } = {}): this {
    this.put(CYL(o.seg ?? 8, 1, 'both'), matrix(x, y, z - len / 2, Math.PI / 2, 0, 0, r, len, r), color, o);
    return this;
  }
  cone(r: number, h: number, x: number, y: number, z: number, color: ColorLike = '#fff', o: PartOptions & { seg?: number } = {}): this {
    const rot = o.rot;
    this.put(CONE(o.seg ?? 8), matrix(x, y, z, rot?.[0], rot?.[1], rot?.[2], r, h, r), color, o);
    return this;
  }
  /** Low-poly ball / ellipsoid centered at (x,y,z). */
  ball(r: number, x: number, y: number, z: number, color: ColorLike = '#fff', o: PartOptions & { detail?: number; soft?: boolean } = {}): this {
    const s = o.scale ?? [1, 1, 1];
    const rot = o.rot;
    // leaf clumps (the sway collectors) are soft unless told otherwise
    const soft = o.soft ?? (this.sink instanceof CollectorSink && this.sink.collector.kind === 'sway');
    this.put(soft ? SOFTBALL(o.detail ?? 1) : BALL(o.detail ?? 1), matrix(x, y, z, rot?.[0], rot?.[1], rot?.[2], r * s[0], r * s[1], r * s[2]), color, o);
    return this;
  }
  /** Gable roof: footprint w (x) by d (z), ridge along z, rising h from y. */
  gable(w: number, h: number, d: number, x: number, y: number, z: number, color: ColorLike = '#fff', o?: PartOptions): this {
    const r = o?.rot;
    this.put(GABLE(), matrix(x, y, z, r?.[0], r?.[1], r?.[2], w, h, d), color, o);
    return this;
  }
  /** Tile rib: like `gable` without bottom and top end (5 triangles); the -Z end is the eave. */
  rib(w: number, h: number, d: number, x: number, y: number, z: number, color: ColorLike = '#fff', o?: PartOptions): this {
    const r = o?.rot;
    this.put(RIB(), matrix(x, y, z, r?.[0], r?.[1], r?.[2], w, h, d), color, o);
    return this;
  }
  hip(w: number, h: number, d: number, inset: number, x: number, y: number, z: number, color: ColorLike = '#fff', o?: PartOptions): this {
    const r = o?.rot;
    this.put(HIP(inset), matrix(x, y, z, r?.[0], r?.[1], r?.[2], w, h, d), color, o);
    return this;
  }
  /** One grass blade (a single triangle), width w, height h, base at (x,y,z). */
  blade(w: number, h: number, x: number, y: number, z: number, color: ColorLike = '#fff', o: PartOptions = {}): this {
    const r = o.rot;
    this.put(BLADE(), matrix(x, y, z, r?.[0], r?.[1], r?.[2], w, h, 1), color, o);
    return this;
  }
  /** Ramp rising toward +Z. */
  wedge(w: number, h: number, d: number, x: number, y: number, z: number, color: ColorLike = '#fff', o?: PartOptions): this {
    const r = o?.rot;
    this.put(WEDGE(), matrix(x, y, z, r?.[0], r?.[1], r?.[2], w, h, d), color, o);
    return this;
  }
  /** Extruded 2D shape (local XY plane) scaled to w x h with thickness t along +Z from z. */
  shape(prim: Prim, w: number, h: number, t: number, x: number, y: number, z: number, color: ColorLike = '#fff', o?: PartOptions): this {
    const r = o?.rot;
    this.put(prim, matrix(x, y, z, r?.[0], r?.[1], r?.[2], w, h, t), color, o);
    return this;
  }
  /** World point of a local point, bent onto the sphere like the geometry. */
  toWorld(x: number, y: number, z: number, out: Vector3): Vector3 {
    out.set(x, y, z);
    if (this.base) out.applyMatrix4(this.base);
    return bendPoint(this.root, out.applyMatrix4(this.root));
  }
  /** World matrix of this layer's frame, bent onto the sphere at its origin (see `bentMatrix`). */
  worldMatrix(out = new Matrix4()): Matrix4 { return bentMatrix(this.root, this.base, out); }

  /** A post (a steep bar at least 8 mm thick whose low end stands on the frame's ground,
   * y within [-0.9, 0.05] of the root frame) on a flat frame floats where the planet curves
   * away: move its low end down along the bar until the foot is buried. World-space kits,
   * raised layers and hovering things (`noFooting`) are left alone. Returns the low end's
   * new local coordinates (or the old ones). */
  private footPost(ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number, o: PartOptions): [number, number, number, boolean] {
    const low = ay <= by;
    const [lx, ly, lz] = low ? [ax, ay, az] : [bx, by, bz];
    const [hx, hy, hz] = low ? [bx, by, bz] : [ax, ay, az];
    const length = Math.hypot(hx - lx, hy - ly, hz - lz);
    if (length < 0.1 || (hy - ly) / length < 0.8 || r < 0.008 || o.noFooting) return [lx, ly, lz, false];
    if (this.base === null && this.root.equals(IDENTITY)) return [lx, ly, lz, false];
    runA.set(lx, ly, lz);
    if (this.base) runA.applyMatrix4(this.base);
    if (runA.y > 0.05 || runA.y < -0.9) return [lx, ly, lz, false];
    let gap = clearance(this.toWorld(lx, ly, lz, runP));
    if (gap > 1.0) return [lx, ly, lz, false];
    if (!FIT.noFix && gap > 0.015) {
      // extend along the bar: the extra length that drops the foot by gap + a little
      const k = (gap + 0.04) / ((hy - ly) / length) / length;
      const nx = lx - (hx - lx) * k, ny = ly - (hy - ly) * k, nz = lz - (hz - lz) * k;
      FOOTINGS.count++; FOOTINGS.maxDrop = Math.max(FOOTINGS.maxDrop, gap + 0.04);
      gap = clearance(this.toWorld(nx, ny, nz, runP));
      if (FIT.enabled) FIT.records.push({ kind: 'post', gap, at: [runP.x, runP.y, runP.z], where: caller() });
      return [nx, ny, nz, true];
    }
    if (FIT.enabled) FIT.records.push({ kind: 'post', gap, at: [runP.x, runP.y, runP.z], where: caller() });
    return [lx, ly, lz, false];
  }

  /** Audit only: how much a long, low, level bar's clearance over the ground varies. */
  private auditRun(ax: number, ay: number, az: number, bx: number, by: number, bz: number): void {
    const length = Math.hypot(bx - ax, by - ay, bz - az);
    if (length < 1.2 || Math.abs(by - ay) / length > 0.3 || Math.max(ay, by) > 2.0 || Math.min(ay, by) < -0.2) return;
    if (this.base === null && this.root.equals(IDENTITY)) return;
    // only things near the frame's ground (a rail on a roof follows the roof, not the ground)
    runA.set(ax, Math.min(ay, by), az);
    if (this.base) runA.applyMatrix4(this.base);
    if (runA.y > 1.6 || runA.y < -0.3) return;
    this.toWorld(ax, ay, az, runA); this.toWorld(bx, by, bz, runB);
    const along: number[] = [];
    for (let i = 0; i <= 4; i++) along.push(clearance(runP.lerpVectors(runA, runB, i / 4)));
    FIT.records.push({ kind: 'run', gap: Math.max(...along) - Math.min(...along), at: [runP.x, runP.y, runP.z], where: caller(), along });
  }

  /** Thin straight bar between two points. */
  rod(ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number, color: ColorLike = '#fff', o: PartOptions & { seg?: number } = {}): this {
    if (FIT.enabled && r <= 0.05) this.auditRun(ax, ay, az, bx, by, bz);
    const [fx, fy, fz, moved] = this.footPost(ax, ay, az, bx, by, bz, r, o);
    if (moved) { if (ay <= by) { ax = fx; ay = fy; az = fz; } else { bx = fx; by = fy; bz = fz; } }
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    const length = Math.hypot(dx, dy, dz);
    if (length < 1e-6) return this;
    const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(dx / length, dy / length, dz / length));
    this.put(CYL(o.seg ?? 4, 1, r < 0.04 ? 'none' : 'both'), new Matrix4().compose(new Vector3(ax, ay, az), q, new Vector3(r, length, r)), color, o);
    return this;
  }
  /** Tapered bar between two points (radius r0 at a, r1 at b). */
  taper(ax: number, ay: number, az: number, bx: number, by: number, bz: number, r0: number, r1: number, color: ColorLike = '#fff', o: PartOptions & { seg?: number } = {}): this {
    // a trunk or post standing on its wide end: the foot follows the ground
    if (ay <= by) {
      const [fx, fy, fz, moved] = this.footPost(ax, ay, az, bx, by, bz, r0, o);
      if (moved) { ax = fx; ay = fy; az = fz; }
    }
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    const length = Math.hypot(dx, dy, dz);
    if (length < 1e-6) return this;
    const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(dx / length, dy / length, dz / length));
    this.put(CYL(o.seg ?? 6, Math.max(0.05, r1 / r0), 'top'), new Matrix4().compose(new Vector3(ax, ay, az), q, new Vector3(r0, length, r0)), color, o);
    return this;
  }
  /** A sagging cable between two points. */
  cable(ax: number, ay: number, az: number, bx: number, by: number, bz: number, sag: number, r: number, color: ColorLike = '#2a2c3a', segments = 8): this {
    let px = ax, py = ay, pz = az;
    for (let i = 1; i <= segments; i++) {
      const t = i / segments;
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      const y = ay + (by - ay) * t - sag * 4 * t * (1 - t);
      this.rod(px, py, pz, x, y, z, r, color, { seg: 3, jitter: 0 });
      px = x; py = y; pz = z;
    }
    return this;
  }
  /** Child layer in a nested frame (translate + yaw/pitch/roll). */
  at(x: number, y: number, z: number, yaw = 0, pitch = 0, roll = 0): Layer {
    // audit: a nested frame put down at the parent's ground level (things placed with k.at(x, 0, z))
    if (FIT.enabled && this.sink instanceof CollectorSink && y === 0 && !(this.base === null && this.root.equals(IDENTITY))) {
      runA.set(x, 0, z);
      if (this.base) runA.applyMatrix4(this.base);
      if (Math.abs(runA.y) < 0.05) {
        const gap = clearance(this.toWorld(x, 0, z, runP));
        if (gap < 1.0) FIT.records.push({ kind: 'spot', gap, at: [runP.x, runP.y, runP.z], where: caller() });
      }
    }
    const m = matrix(x, y, z, pitch, yaw, roll);
    return new Layer(this.sink, this.root, this.base ? new Matrix4().multiplyMatrices(this.base, m) : m);
  }
  withMatrix(m: Matrix4): Layer {
    return new Layer(this.sink, this.root, this.base ? new Matrix4().multiplyMatrices(this.base, m) : m.clone());
  }
}
