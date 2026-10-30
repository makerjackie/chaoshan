import {
  BufferAttribute, BufferGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Euler, Group, InstancedMesh, Matrix4,
  Quaternion, ShaderMaterial, SphereGeometry, Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { revivalGlsl } from '../art/revival';
import { noiseGlsl } from '../art/glsl';
import { fxCommonGlsl, fxUniforms, fxWorldUniforms, markEffect, mulberry32 } from './shared';

/** 白鹭: living egrets. They stand on the field/pond spots recorded by `world/tudi.ts`, stalk, peck and
 * preen; when somebody comes close (or now and then on their own) a few take off with strong flaps,
 * fly a low arc over the sphere and glide down onto another free spot. Everything is CPU-animated into
 * five InstancedMeshes (body, head+neck, legs, two wings), ~125 triangles per bird. */

export interface SpotLike { position: Vector3; normal: Vector3; facing: Vector3 }

export const SCARE_RADIUS = 3.5;
export const MAX_EGRETS = 56;
const SIZE = 1.2;
/** Model-space pivots (feet at y = 0, +Z forward, +X to the left of the bird). */
const HIP_Y = 0.3;
const NECK_BASE: [number, number, number] = [0, 0.35, 0.12];
const SHOULDER: [number, number, number] = [0.065, 0.32, 0.02];
const LEG_TOP: [number, number, number] = [0, 0.27, -0.01];

type Mode = 'stand' | 'fly';
type Act = 'still' | 'stalk' | 'peck' | 'preen';

export interface Egret {
  id: number;
  spot: number;
  mode: Mode;
  act: Act;
  actT: number;
  actDur: number;
  /** Standing: current ground normal, feet position (world), facing tangent. */
  n: Vector3;
  pos: Vector3;
  fwd: Vector3;
  size: number;
  seed: number;
  /** Delay before taking off (flock mates leave a beat after the first). */
  wait: number;
  cool: number;
  // flight
  from: Vector3; to: Vector3; omega: number; hA: number; hB: number;
  t: number; dur: number; peak: number; dest: number;
  // pose (smoothed)
  phase: number; spread: number; tuck: number; flapW: number; legs: number;
  wingAngle: number; pitch: number; roll: number;
  lastFwd: Vector3;
  /** Distance to the player last frame (used to skip far matrix writes). */
  far: boolean;
}

export interface EgretSimOptions {
  seed?: number;
  /** Ground radius at a unit direction. */
  height: (normal: Vector3) => number;
  max?: number;
}

const tmpA = new Vector3(), tmpB = new Vector3(), tmpC = new Vector3();

/** Pure simulation: no GL, deterministic for a given seed, testable. */
export class EgretSim {
  readonly birds: Egret[] = [];
  /** Occupant (bird id, reserved by the bird flying to it) of each spot, or -1. */
  readonly taken: Int32Array;
  private readonly random: () => number;
  private time = 0;
  private nextWander = 8;
  private readonly height: (normal: Vector3) => number;

  constructor(readonly spots: readonly SpotLike[], options: EgretSimOptions) {
    this.random = mulberry32(options.seed ?? 11);
    this.height = options.height;
    this.taken = new Int32Array(spots.length).fill(-1);
    const order = spots.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(this.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const count = Math.min(options.max ?? MAX_EGRETS, Math.max(0, Math.min(spots.length - 2, Math.round(spots.length * 0.7))));
    for (let k = 0; k < count; k++) this.addBird(order[k]);
  }

  private addBird(spot: number): void {
    const s = this.spots[spot];
    const id = this.birds.length;
    const r = this.random;
    const bird: Egret = {
      id, spot, mode: 'stand', act: 'still', actT: 0, actDur: 1 + r() * 3,
      n: s.normal.clone(), pos: s.position.clone(), fwd: s.facing.clone(),
      size: SIZE * (0.88 + r() * 0.26), seed: r() * 100, wait: 0, cool: 0,
      from: new Vector3(), to: new Vector3(), omega: 0, hA: 0, hB: 0, t: 0, dur: 1, peak: 2, dest: spot,
      phase: r() * 6, spread: 0, tuck: 0, flapW: 0, legs: 0, wingAngle: 0, pitch: 0, roll: 0,
      lastFwd: s.facing.clone(), far: false,
    };
    this.taken[spot] = id;
    this.birds.push(bird);
  }

  /** Is anybody standing at distance < radius of `point` and ready to leave? Start their flights. */
  scare(point: Vector3, radius = SCARE_RADIUS): number {
    let started = 0;
    const r2 = radius * radius;
    for (const bird of this.birds) {
      if (bird.mode !== 'stand' || bird.wait > 0 || bird.cool > 0) continue;
      if (bird.pos.distanceToSquared(point) > r2) continue;
      if (this.depart(bird, point, 0)) started++;
    }
    return started;
  }

  /** Pick a free spot 6-15 away (wider when nothing is free), preferring the side away from `threat`. */
  private pickTarget(bird: Egret, threat: Vector3 | undefined, minD = 6, maxD = 15): number {
    let best = -1, bestScore = -Infinity;
    for (let i = 0; i < this.spots.length; i++) {
      if (this.taken[i] >= 0) continue;
      const d = bird.pos.distanceTo(this.spots[i].position);
      if (d < minD || d > maxD) continue;
      if (threat && this.spots[i].position.distanceTo(threat) < 5) continue;
      let score = this.random();
      if (threat) {
        tmpA.subVectors(this.spots[i].position, bird.pos);
        tmpB.subVectors(bird.pos, threat);
        score += 0.7 * tmpA.normalize().dot(tmpB.normalize());
      }
      if (score > bestScore) { bestScore = score; best = i; }
    }
    if (best < 0 && minD > 3) return this.pickTarget(bird, threat, 3, 28);
    return best;
  }

  private depart(bird: Egret, threat: Vector3 | undefined, delay: number, forcedTarget = -1): boolean {
    const target = forcedTarget >= 0 && this.taken[forcedTarget] < 0 ? forcedTarget : this.pickTarget(bird, threat);
    if (target < 0) { bird.cool = 3; return false; }
    this.taken[target] = bird.id;
    bird.dest = target;
    bird.wait = delay;
    bird.mode = 'stand';
    bird.act = 'still';
    bird.actT = 0; bird.actDur = delay + 0.1;
    // flock mates nearby leave a beat later
    if (threat !== undefined) {
      for (const other of this.birds) {
        if (other === bird || other.mode !== 'stand' || other.wait > 0 || other.cool > 0 || other.dest !== other.spot) continue;
        if (other.pos.distanceToSquared(bird.pos) < 2.6 * 2.6) this.depart(other, threat, 0.08 + this.random() * 0.3);
      }
    }
    if (delay <= 0) this.launch(bird);
    return true;
  }

  private launch(bird: Egret): void {
    const dest = this.spots[bird.dest];
    bird.mode = 'fly';
    bird.t = 0;
    if (this.taken[bird.spot] === bird.id) this.taken[bird.spot] = -1;
    bird.from.copy(bird.n).normalize();
    bird.to.copy(dest.normal).normalize();
    bird.omega = Math.acos(Math.min(1, Math.max(-1, bird.from.dot(bird.to))));
    bird.hA = bird.pos.length();
    bird.hB = dest.position.length();
    const dist = Math.max(bird.omega * (bird.hA + bird.hB) / 2, 0.5);
    bird.dur = Math.max(2.4, dist / 3.8 + 1.1);
    bird.peak = Math.min(5, 2 + dist * 0.2 + this.random() * 0.8);
    bird.flapW = 1; bird.legs = 0;
    bird.lastFwd.copy(dest.position).sub(bird.pos).normalize();
  }

  /** Surface point of the arc at u in 0..1 (no terrain test). */
  arc(bird: Egret, u: number, out: Vector3): Vector3 {
    const s = u + (u * u * (3 - 2 * u) - u) * 0.55;
    if (bird.omega < 1e-4) out.copy(bird.from);
    else {
      const sw = Math.sin(bird.omega);
      out.copy(bird.from).multiplyScalar(Math.sin((1 - s) * bird.omega) / sw).addScaledVector(bird.to, Math.sin(s * bird.omega) / sw);
    }
    out.normalize();
    const alt = bird.peak * Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.7);
    return out.multiplyScalar(bird.hA + (bird.hB - bird.hA) * s + alt);
  }

  update(dt: number, player?: Vector3, extraScares: readonly Vector3[] = []): void {
    dt = Math.min(dt, 0.1);
    this.time += dt;
    if (player) this.scare(player);
    for (const p of extraScares) this.scare(p);
    for (const bird of this.birds) {
      bird.cool = Math.max(0, bird.cool - dt);
      if (bird.mode === 'stand') this.stand(bird, dt);
      else this.fly(bird, dt);
      this.pose(bird, dt);
    }
    this.nextWander -= dt;
    if (this.nextWander <= 0) { this.wander(player); this.nextWander = 20 + this.random() * 20; }
  }

  /** Now and then a pair or small group crosses the fields low and lands. */
  private wander(player?: Vector3): void {
    const ready = this.birds.filter(b => b.mode === 'stand' && b.wait <= 0 && b.dest === b.spot);
    if (!ready.length) return;
    const near = player ? ready.filter(b => b.pos.distanceTo(player) < 50) : [];
    const pool = near.length ? near : ready;
    const lead = pool[Math.floor(this.random() * pool.length)];
    const target = this.pickTarget(lead, undefined, 8, 15);
    if (target < 0) return;
    const group = [lead, ...ready.filter(b => b !== lead && b.pos.distanceTo(lead.pos) < 3.2)].slice(0, 3);
    // everybody to the free spots nearest the leader's target
    const dest = this.spots[target].position;
    const free = this.spots.map((_, i) => i).filter(i => this.taken[i] < 0).sort((a, b) => this.spots[a].position.distanceTo(dest) - this.spots[b].position.distanceTo(dest));
    group.forEach((bird, i) => {
      const spot = i === 0 ? target : free.find(f => this.taken[f] < 0 && this.spots[f].position.distanceTo(bird.pos) > 3) ?? -1;
      if (spot >= 0) this.depart(bird, undefined, i * (0.15 + this.random() * 0.25), spot);
    });
  }

  private stand(bird: Egret, dt: number): void {
    if (bird.wait > 0) {
      bird.wait -= dt;
      if (bird.wait <= 0) this.launch(bird);
      return;
    }
    bird.actT += dt;
    if (bird.act === 'stalk') {
      const step = 0.13 * dt;
      const R = bird.pos.length();
      tmpA.copy(bird.n).multiplyScalar(R).addScaledVector(bird.fwd, step).normalize();
      const home = this.spots[bird.spot];
      // wander at most half a unit from the spot, then turn round
      if (tmpA.dot(home.normal) < Math.cos(0.5 / R)) {
        bird.fwd.applyAxisAngle(bird.n, Math.PI * (0.7 + this.random() * 0.6));
      } else {
        bird.n.copy(tmpA);
        bird.fwd.addScaledVector(bird.n, -bird.fwd.dot(bird.n)).normalize();
        bird.pos.copy(bird.n).multiplyScalar(R);
      }
    }
    if (bird.actT >= bird.actDur) this.nextAct(bird);
  }

  private nextAct(bird: Egret): void {
    const r = this.random();
    bird.actT = 0;
    if (r < 0.3) { bird.act = 'still'; bird.actDur = 1.5 + this.random() * 2.5; }
    else if (r < 0.65) { bird.act = 'stalk'; bird.actDur = 2 + this.random() * 3; if (this.random() < 0.3) bird.fwd.applyAxisAngle(bird.n, (this.random() - 0.5) * 1.6); }
    else if (r < 0.88) { bird.act = 'peck'; bird.actDur = 1.8 + this.random() * 1.6; }
    else { bird.act = 'preen'; bird.actDur = 2 + this.random() * 2.2; }
  }

  private fly(bird: Egret, dt: number): void {
    bird.t += dt;
    const u = Math.min(1, bird.t / bird.dur);
    const ground = bird.pos; // reuse as the working position
    this.arc(bird, u, ground);
    // never through the planet: stay above the terrain below, easing to the exact spot at both ends
    const normal = tmpC.copy(ground).normalize();
    const floor = this.height(normal) + 0.3 * Math.sqrt(Math.max(0, Math.sin(Math.PI * u)));
    if (ground.length() < floor) ground.multiplyScalar(floor / ground.length());
    bird.n.copy(normal);
    // heading from the arc's velocity
    const a = this.arc(bird, Math.max(0, u - 0.02), tmpA), b = this.arc(bird, Math.min(1, u + 0.02), tmpB);
    const v = tmpB.sub(a);
    const up = v.dot(bird.n);
    v.addScaledVector(bird.n, -up);
    const horiz = v.length();
    if (horiz > 1e-5) {
      v.multiplyScalar(1 / horiz);
      const yaw = tmpA.crossVectors(bird.lastFwd, v).dot(bird.n) / Math.max(dt, 1e-3);
      bird.roll += ((-Math.max(-0.5, Math.min(0.5, yaw * 0.7))) - bird.roll) * Math.min(1, dt * 4);
      bird.fwd.copy(v);
      bird.lastFwd.copy(v);
    }
    bird.pitch += (Math.atan2(up, horiz + 1e-5) * 0.9 - bird.pitch) * Math.min(1, dt * 6);
    if (u >= 1) {
      bird.mode = 'stand';
      bird.spot = bird.dest;
      const spot = this.spots[bird.spot];
      bird.n.copy(spot.normal);
      bird.pos.copy(spot.position);
      bird.fwd.addScaledVector(bird.n, -bird.fwd.dot(bird.n)).normalize();
      bird.act = 'still'; bird.actT = 0; bird.actDur = 1.2 + this.random() * 1.5;
      bird.cool = 2.5;
      bird.roll = 0; bird.pitch = 0;
    }
  }

  /** Smoothed pose state: wing spread, flap, neck and legs. */
  private pose(bird: Egret, dt: number): void {
    const k = (rate: number) => Math.min(1, dt * rate);
    if (bird.mode === 'fly') {
      const u = Math.min(1, bird.t / bird.dur);
      const cruise = (bird.t * 0.9 + bird.seed) % 1 < 0.6;
      let target = 0, freq = 2.8, amp = 0.7;
      if (u < 0.3) { target = 1; freq = 3.6; amp = 1.0; }
      else if (u > 0.9) { target = 1; freq = 4.2; amp = 0.8; }
      else if (u < 0.62) { target = cruise ? 1 : 0; }
      bird.flapW += (target - bird.flapW) * k(9);
      bird.spread += (1 - bird.spread) * k(9);
      bird.tuck += (((bird.t > 0.3 && u < 0.9) ? 1 : 0) - bird.tuck) * k(4);
      bird.legs += ((u > 0.86 ? 0.25 : u > 0.05 ? 1 : 0.3) - bird.legs) * k(5);
      bird.phase += Math.PI * 2 * freq * dt;
      const stroke = Math.sin(bird.phase) + 0.22 * Math.sin(bird.phase * 2);
      const glide = 0.16 + 0.05 * Math.sin(bird.t * 2.3 + bird.seed);
      bird.wingAngle = glide * (1 - bird.flapW) + (0.22 + amp * stroke) * bird.flapW;
    } else {
      bird.spread = Math.max(0, bird.spread - dt * 2.2);
      bird.tuck = Math.max(0, bird.tuck - dt * 3);
      bird.flapW = Math.max(0, bird.flapW - dt * 6);
      bird.legs += (0 - bird.legs) * k(8);
      if (bird.spread > 0.02) {
        bird.phase += Math.PI * 2 * 3.5 * dt;
        bird.wingAngle = 0.2 + 0.5 * Math.sin(bird.phase) * bird.spread;
      }
      bird.pitch += (0 - bird.pitch) * k(8);
    }
  }

  /** Test helper: advance with a fixed step. */
  run(seconds: number, step = 1 / 30, player?: Vector3): void {
    for (let t = 0; t < seconds; t += step) this.update(step, player);
  }
}

// ---------------------------------------------------------------------------------------------
// Geometry: five small meshes, merged from primitives with per-vertex color.

const WHITE = '#f7f5ee', OFFWHITE = '#ece9df', BILL = '#e8b830', BLACK = '#26262a', TIP = '#d6d4cc';

function colored(g: BufferGeometry, hex: string, m = new Matrix4()): BufferGeometry {
  const geometry = g.index ? g.toNonIndexed() : g;
  geometry.applyMatrix4(m);
  geometry.deleteAttribute('normal');
  geometry.deleteAttribute('uv');
  const color = new Float32Array(geometry.attributes.position.count * 3);
  const c = new Vector3(parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)).multiplyScalar(1 / 255);
  for (let i = 0; i < color.length; i += 3) { color[i] = c.x; color[i + 1] = c.y; color[i + 2] = c.z; }
  geometry.setAttribute('aColor', new BufferAttribute(color, 3));
  return geometry;
}

const compose = (pos: [number, number, number], scale: [number, number, number] = [1, 1, 1], euler: [number, number, number] = [0, 0, 0]) =>
  new Matrix4().compose(new Vector3(...pos), new Quaternion().setFromEuler(new Euler(...euler)), new Vector3(...scale));

/** A thin tapered rod between two points (open 4-sided cylinder, 8 triangles). */
function rod(a: [number, number, number], b: [number, number, number], radius: number, hex: string, sides = 4): BufferGeometry {
  const from = new Vector3(...a), to = new Vector3(...b);
  const length = from.distanceTo(to);
  const geometry = new CylinderGeometry(radius, radius, length, sides, 1, true);
  const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), to.clone().sub(from).normalize());
  return colored(geometry, hex, new Matrix4().compose(from.clone().add(to).multiplyScalar(0.5), q, new Vector3(1, 1, 1)));
}

function tri(points: number[][], hexes: string[]): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(points.flat()), 3));
  const color = new Float32Array(points.length * 3);
  hexes.forEach((hex, i) => {
    const c = new Vector3(parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)).multiplyScalar(1 / 255);
    color.set([c.x, c.y, c.z], i * 3);
  });
  g.setAttribute('aColor', new BufferAttribute(color, 3));
  return g;
}

export function egretParts(): { body: BufferGeometry; head: BufferGeometry; legs: BufferGeometry; wingL: BufferGeometry; wingR: BufferGeometry } {
  // body: slim egg tilted nose-up, tail pointing back and down
  const tilt = -0.3;
  const body = mergeGeometries([
    colored(new SphereGeometry(1, 6, 4), WHITE, compose([0, HIP_Y, 0], [0.058, 0.064, 0.16], [tilt, 0, 0])),
    colored(new ConeGeometry(0.04, 0.2, 3), OFFWHITE, compose([0, HIP_Y - 0.035, -0.22], [1, 0.5, 1], [-Math.PI / 2 + tilt * 0.4 - 0.25, 0, 0])),
  ], false)!;
  // neck + head, origin at the neck base: an S of three rods, head ball, yellow bill
  const head = mergeGeometries([
    rod([0, 0, 0], [0, 0.055, 0.04], 0.014, WHITE),
    rod([0, 0.055, 0.04], [0, 0.105, -0.005], 0.013, WHITE),
    rod([0, 0.105, -0.005], [0, 0.16, 0.035], 0.012, WHITE),
    colored(new SphereGeometry(1, 5, 4), WHITE, compose([0, 0.172, 0.05], [0.026, 0.026, 0.04])),
    colored(new ConeGeometry(0.011, 0.11, 3), BILL, compose([0, 0.172, 0.14], [1, 1, 1], [Math.PI / 2, 0, 0])),
  ], false)!;
  // legs hang from the hip (origin at the top of the legs), with small feet
  const legs = mergeGeometries([-1, 1].flatMap(side => [
    rod([side * 0.028, 0, 0], [side * 0.03, -0.27, 0], 0.0065, BLACK, 3),
    tri([[side * 0.03, -0.268, 0.0], [side * 0.03, -0.27, 0.08], [side * 0.052, -0.27, 0.0]], [BLACK, BLACK, BLACK]),
  ]), false)!;
  const wing = (s: number) => {
    const rootF = [s * 0.0, 0, 0.08], rootB = [s * 0.0, 0, -0.1];
    const midF = [s * 0.22, 0.012, 0.07], midB = [s * 0.22, 0.004, -0.15];
    const tip = [s * 0.5, 0.03, -0.12], feather = [s * 0.38, 0.012, -0.22];
    const quads: [number[], number[], number[], string[]][] = [
      [rootF, rootB, midB, [WHITE, WHITE, WHITE]], [rootF, midB, midF, [WHITE, WHITE, WHITE]],
      [midF, midB, tip, [WHITE, WHITE, TIP]], [midB, feather, tip, [WHITE, TIP, TIP]],
    ];
    return mergeGeometries(quads.map(([a, b, c, h]) => tri([a, b, c], h)), false)!;
  };
  return { body, head, legs, wingL: wing(1), wingR: wing(-1) };
}

const vertexShader = /* glsl */ `
  ${revivalGlsl}
  ${fxCommonGlsl}
  attribute vec3 aColor;
  varying vec3 vWorld;
  varying vec3 vColor;
  varying float vAlive;
  varying float vFringe;
  void main() {
    vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vec3 origin = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    vWorld = world.xyz;
    vec3 life = revivalDetail(origin);
    vAlive = life.x;
    vFringe = life.y;
    vColor = aColor;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragmentShader = /* glsl */ `
  ${fxCommonGlsl}
  ${noiseGlsl}
  varying vec3 vWorld;
  varying vec3 vColor;
  varying float vAlive;
  varying float vFringe;
  void main() {
    vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
    if (dot(n, cameraPosition - vWorld) < 0.0) n = -n;
    float diffuse = dot(n, normalize(uLightPosition - vWorld));
    float lit = smoothstep(0.02, 0.1, diffuse);
    vec3 base = vColor;
    vec3 colored = mix(unCelShadow(base), base, lit) + base * 0.04;
    colored *= mix(vec3(1.0), mix(vec3(0.84, 0.78, 1.02), vec3(1.0, 0.82, 0.7), lit), uDusk);
    vec3 graphite = mix(vec3(0.07, 0.072, 0.1), uPaper * 0.6, lit * 0.6);
    vec3 color = mix(graphite, colored, vAlive);
    color = mix(color, uFringe, vFringe * 0.4);
    gl_FragColor = vec4(color, 1.0);
  }
`;

const _basis = new Matrix4(), _a = new Matrix4(), _b = new Matrix4(), _body = new Matrix4(), _side = new Vector3();
const _rx = new Matrix4(), _rz = new Matrix4(), _ry = new Matrix4(), _s = new Matrix4(), _t = new Matrix4();

/** Compose the five part matrices of a bird into the given arrays (each a Matrix4). */
export function poseMatrices(bird: Egret, time: number, out: { body: Matrix4; head: Matrix4; legs: Matrix4; wingL: Matrix4; wingR: Matrix4 }): void {
  const up = bird.n;
  _side.crossVectors(up, bird.fwd).normalize();
  // basis: X = side (left), Y = up, Z = forward
  tmpA.copy(bird.fwd).addScaledVector(up, -bird.fwd.dot(up)).normalize();
  _basis.makeBasis(_side, up, tmpA);
  _basis.setPosition(bird.pos);
  const fly = bird.spread;
  // whole bird: scale, then (flying) pitch and roll about the hip so the body stays over its path
  _s.makeScale(bird.size, bird.size, bird.size);
  _body.multiplyMatrices(_basis, _s);
  if (fly > 0.01) {
    _t.makeTranslation(0, HIP_Y, 0);
    _rx.makeRotationX(-(bird.pitch - 0.3) * fly);
    _rz.makeRotationZ(bird.roll * fly);
    _a.multiplyMatrices(_t, _rx).multiply(_rz).multiply(_b.makeTranslation(0, -HIP_Y, 0));
    _body.multiply(_a);
  }
  out.body.copy(_body);
  // legs: trail back in flight
  _t.makeTranslation(...LEG_TOP);
  _rx.makeRotationX(bird.legs * 1.35);
  out.legs.multiplyMatrices(_body, _t).multiply(_rx);
  // neck and head
  let tilt = -0.1, lean = 0, roll = 0, scale = 1;
  const t = bird.actT;
  if (bird.mode === 'stand' && bird.wait <= 0) {
    if (bird.act === 'stalk') { tilt = 0.18 + 0.12 * Math.sin(time * 2.6 + bird.seed); lean = 0.015 * Math.sin(time * 2.6 + bird.seed); }
    else if (bird.act === 'peck') { const p = Math.pow(Math.max(0, Math.sin(t * 3.4 + bird.seed)), 2); tilt = -0.05 + 1.55 * p; lean = 0.03 * p; }
    else if (bird.act === 'preen') { tilt = 0.85 + 0.12 * Math.sin(t * 11); roll = 0.9 * Math.min(1, t * 3, (bird.actDur - t) * 3 + 0.0001); }
    else tilt = 0.02 * Math.sin(time * 0.9 + bird.seed);
  } else if (bird.mode === 'stand') { tilt = -0.2; scale = 1.06; }
  tilt = tilt * (1 - bird.tuck) + 0.85 * bird.tuck;
  scale = scale * (1 - bird.tuck) + 0.55 * bird.tuck;
  _t.makeTranslation(NECK_BASE[0], NECK_BASE[1], NECK_BASE[2] + lean);
  _rx.makeRotationX(tilt);
  _rz.makeRotationZ(roll);
  _s.makeScale(scale, scale, scale);
  out.head.multiplyMatrices(_body, _t).multiply(_rz).multiply(_rx).multiply(_s);
  // wings: folded against the flank when standing, spread and flapping in the air
  const angle = -1.35 * (1 - bird.spread) + bird.wingAngle * bird.spread;
  const length = 0.5 + 0.5 * bird.spread;
  const sweep = 0.1 + (1 - bird.spread) * 0.12;
  for (const side of [1, -1] as const) {
    _t.makeTranslation(side * SHOULDER[0], SHOULDER[1], SHOULDER[2]);
    _rz.makeRotationZ(side * angle);
    _ry.makeRotationY(side * sweep);
    _s.makeScale(length, 1, 1);
    (side === 1 ? out.wingL : out.wingR).multiplyMatrices(_body, _t).multiply(_ry).multiply(_rz).multiply(_s);
  }
}

export interface EgretSystem {
  group: Group;
  sim: EgretSim;
  count: number;
  update(dt: number, player?: Vector3, extraScares?: readonly Vector3[]): void;
}

export function createEgrets(spots: readonly SpotLike[], height: (normal: Vector3) => number, seed = 11): EgretSystem {
  const sim = new EgretSim(spots, { height, seed });
  const group = new Group();
  group.name = 'Egrets';
  const parts = egretParts();
  const material = new ShaderMaterial({
    name: 'UnspoolEgrets',
    uniforms: { ...fxWorldUniforms, ...fxUniforms },
    vertexShader,
    fragmentShader,
    side: DoubleSide,
  });
  const count = sim.birds.length;
  const make = (geometry: BufferGeometry, name: string) => {
    const mesh = new InstancedMesh(geometry, material, Math.max(1, count));
    mesh.name = `Egret ${name}`;
    mesh.count = count;
    markEffect(mesh, { outline: true });
    if (count > 0) group.add(mesh);
    return mesh;
  };
  const meshes = {
    body: make(parts.body, 'body'), head: make(parts.head, 'head'), legs: make(parts.legs, 'legs'),
    wingL: make(parts.wingL, 'wing'), wingR: make(parts.wingR, 'wing'),
  };
  const out = { body: new Matrix4(), head: new Matrix4(), legs: new Matrix4(), wingL: new Matrix4(), wingR: new Matrix4() };
  const hide = new Matrix4().makeScale(0, 0, 0);
  const keys = Object.keys(meshes) as (keyof typeof meshes)[];
  let time = 0;
  const writeAll = () => {
    sim.birds.forEach((bird, i) => {
      poseMatrices(bird, time, out);
      for (const key of keys) meshes[key].setMatrixAt(i, out[key]);
    });
    for (const key of keys) meshes[key].instanceMatrix.needsUpdate = true;
  };
  writeAll();
  return {
    group, sim, count,
    update(dt, player, extraScares) {
      time += Math.min(dt, 0.1);
      sim.update(dt, player, extraScares);
      let dirty = false;
      sim.birds.forEach((bird, i) => {
        const far = !!player && bird.pos.distanceToSquared(player) > 90 * 90;
        if (far) {
          if (!bird.far) { for (const key of keys) meshes[key].setMatrixAt(i, hide); dirty = true; }
        } else {
          poseMatrices(bird, time, out);
          for (const key of keys) meshes[key].setMatrixAt(i, out[key]);
          dirty = true;
        }
        bird.far = far;
      });
      if (dirty) for (const key of keys) meshes[key].instanceMatrix.needsUpdate = true;
    },
  };
}
