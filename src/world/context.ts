import { Group, Matrix4, Mesh, Vector3, type Object3D, type ShaderMaterial } from 'three';
import { dir, PLANET_RADIUS, type NpcId, type SpotId } from '../chapter/data';
import type { SurfaceAnchor, WorldEmitter } from '../contracts';
import { sphereTangent } from '../sphere';
import {
  Collector, CollectorSink, ColliderSink, ColliderStore, Layer, mulberry32, BENT, type ColorLike, type PartOptions,
} from './kit';
import { DEG, frameAtBearing, makeFrame, type Frame } from './frame';
import { groundPoint, terrainHeight } from './terrain';
import { subDir } from './layout';
import type { Ground } from './ground';
import type { WorldMaterials } from './materials';
import type { PaintHook } from './terrainMesh';

/** Shared state while the planet is authored: per-zone geometry collectors,
 * the collision store, anchors and activation hooks. Districts receive this
 * object and place things through `Kit`s bound to local frames. */

export interface ZoneDef { id: string; lat: number; lon: number }
export const ZONES: ZoneDef[] = [
  { id: 'laocuo', lat: 5, lon: 0 }, { id: 'citang', lat: 29, lon: 0 }, { id: 'qilou', lat: 4, lon: 58 },
  { id: 'temple', lat: 8, lon: -60 }, { id: 'pagoda', lat: 50, lon: 115 }, { id: 'harbor', lat: -28, lon: 156 },
  { id: 'river-w', lat: -38, lon: -70 }, { id: 'river-m', lat: -40, lon: 5 }, { id: 'river-e', lat: -40, lon: 85 },
  { id: 'teahill', lat: 68, lon: -35 }, { id: 'fanke', lat: 40, lon: -112 }, { id: 'paifang', lat: 31.5, lon: 86 },
  { id: 'village', lat: -1, lon: -172 }, { id: 'fields-a', lat: -62, lon: 22 }, { id: 'fields-b', lat: -66, lon: -45 },
  { id: 'fields-c', lat: -64, lon: 115 },
  // the wild in between
  { id: 'wild-ne', lat: 40, lon: 45 }, { id: 'wild-n2', lat: 45, lon: 170 }, { id: 'wild-w', lat: 2, lon: -120 },
  { id: 'wild-e', lat: 5, lon: 115 }, { id: 'wild-sw', lat: -15, lon: -60 }, { id: 'wild-se', lat: -18, lon: 85 },
  { id: 'wild-s3', lat: -58, lon: -110 },
  // village blocks (cunluo.ts)
  { id: 'cun-e', lat: 32, lon: 36 }, { id: 'cun-w', lat: 34, lon: -36 }, { id: 'cun-sw', lat: -20, lon: -32 },
  { id: 'cun-se', lat: -20, lon: 34 }, { id: 'cun-n', lat: 64, lon: 52 }, { id: 'cun-nw', lat: 38, lon: -82 },
  { id: 'cun-far', lat: 30, lon: -160 }, { id: 'cun-q', lat: -18, lon: 92 }, { id: 'cun-ne', lat: 30, lon: 122 },
  { id: 'laojie', lat: 3, lon: 105 }, { id: 'yucun', lat: -16, lon: 183 },
  { id: 'caishichang', lat: 8, lon: 31.5 }, { id: 'cun-m', lat: 26, lon: 44 }, { id: 'cun-p', lat: 42, lon: 100 }, { id: 'cun-t', lat: 20, lon: -84 },
];

export interface Zone {
  id: string;
  dir: Vector3;
  solid: Collector;
  detail: Collector;
  foliage: Collector;
  /** Ground cover (grass, flowers, mushrooms): sways like foliage but casts no shadows. */
  small: Collector;
}

/** Drawing handles bound to one frame: solid / detail(glow) / foliage(sway) / collider. */
export class Kit {
  constructor(readonly frame: Frame, readonly s: Layer, readonly d: Layer, readonly f: Layer, readonly g: Layer, readonly c: Layer) {}
  at(x: number, y: number, z: number, yaw = 0, pitch = 0, roll = 0): Kit {
    return new Kit(this.frame, this.s.at(x, y, z, yaw, pitch, roll), this.d.at(x, y, z, yaw, pitch, roll), this.f.at(x, y, z, yaw, pitch, roll), this.g.at(x, y, z, yaw, pitch, roll), this.c.at(x, y, z, yaw, pitch, roll));
  }
  /** This kit with its geometry bent onto the sphere (see `bendPoint` in kit.ts): for narrow
   * buildings standing in a row, so neighbours meet along their whole height. Marks the frame. */
  bent(): this { BENT.add(this.s.root); return this; }
  /** World position of a local point. */
  p(x: number, y: number, z: number): Vector3 {
    return this.s.toWorld(x, y, z, new Vector3());
  }
  /** Local height of the real ground under local (x, z). A flat frame stands on the ground
   * only at its origin; away from it the planet curves down (d²/2R) and the terrain rolls,
   * so things spread along a frame add this to their y to stay on the ground. */
  groundY(x: number, z: number): number {
    const p = this.p(x, 0, z);
    const r = p.length();
    return terrainHeight(p.divideScalar(r)) - r;
  }
  /** A nested kit at local (x, z) set down on the real ground there (free-standing props
   * away from the frame's origin: crates, bicycles, posts). Same as at(x, groundY, z, yaw). */
  down(x: number, z: number, yaw = 0): Kit {
    return this.at(x, this.groundY(x, z), z, yaw);
  }
  /** This kit set down on the real ground under its origin and tilted to follow it over
   * ±hx along local X and ±hz along local Z (a gate on its track, rails, a bench on a slope).
   * Frames are tangent to the sphere, but the terrain rolls. */
  level(hx: number, hz: number): Kit {
    const g0 = this.groundY(0, 0);
    const roll = hx > 0 ? Math.atan2(this.groundY(hx, 0) - this.groundY(-hx, 0), 2 * hx) : 0;
    const pitch = hz > 0 ? -Math.atan2(this.groundY(0, hz) - this.groundY(0, -hz), 2 * hz) : 0;
    return this.at(0, g0, 0, 0, pitch, roll);
  }
  /** Surface anchor at a local point; `forward` is a local direction. */
  anchor(x: number, y: number, z: number, fx = 0, fz = 1): SurfaceAnchor {
    const position = this.p(x, y, z);
    const normal = position.clone().normalize();
    const forward = sphereTangent(normal, new Vector3(fx, 0, fz).transformDirection(this.s.worldMatrix()));
    return { position, normal, forward };
  }
}

export interface Hooks {
  events: Partial<Record<string, ((instant: boolean) => void)[]>>;
  updaters: ((time: number, dt: number, view?: Vector3) => void)[];
  /** Time of day 0 (afternoon) .. 1 (night). */
  time: ((day: number) => void)[];
  homes: Partial<Record<string, ((on: boolean) => void)[]>>;
}

export class Builder {
  readonly zones: Zone[];
  readonly structures = new ColliderStore();
  readonly spots: Partial<Record<SpotId, SurfaceAnchor>> = {};
  readonly npcs: Partial<Record<NpcId, SurfaceAnchor>> = {};
  readonly paths: Record<string, Vector3[]> = {};
  spawn?: SurfaceAnchor;
  readonly hooks: Hooks = { events: {}, updaters: [], time: [], homes: {} };
  /** Built-up places (village blocks): the terrain shader fades the field patchwork into
   * beaten earth inside them (`uTowns` in toon.ts). Radius in world units. */
  readonly towns: { dir: Vector3; radius: number }[] = [];
  /** Rectangles/discs where the sea wall must stay open (piers, quays). */
  readonly openings: ((p: Vector3) => boolean)[] = [];
  readonly random: () => number;
  triangles = 0;
  /** Ambient sound triggers queued by world updaters; main plays them. */
  readonly signals: { name: string; at: Vector3 }[] = [];
  /** Places that keep making a sound (radios, loudspeakers, ping-pong, street calls); see `emitter`. */
  readonly emitters: WorldEmitter[] = [];

  constructor(seed = 11) {
    this.random = mulberry32(seed);
    this.zones = ZONES.map((z, i) => ({
      id: z.id, dir: dir(z.lat, z.lon),
      solid: new Collector('plain', mulberry32(100 + i)),
      detail: new Collector('glow', mulberry32(200 + i)),
      foliage: new Collector('sway', mulberry32(300 + i)),
      small: new Collector('sway', mulberry32(400 + i)),
    }));
  }

  zoneOf(position: Vector3): Zone {
    const n = position.clone().normalize();
    let best = this.zones[0], score = -2;
    for (const zone of this.zones) {
      const d = zone.dir.dot(n);
      if (d > score) { score = d; best = zone; }
    }
    return best;
  }

  /** A frame standing on the ground at lat/lon with its +Z toward `bearingDeg` (0 = north, 90 = east). */
  place(lat: number, lon: number, bearingDeg = 0, lift = 0): Frame {
    const n = dir(lat, lon);
    const origin = groundPoint(n).addScaledVector(n, lift);
    return frameAtBearing(origin, bearingDeg * DEG);
  }
  /** Frame floating at a fixed radius (decks, piers) rather than on the terrain. */
  placeRadius(normal: Vector3, bearingRad: number, radius: number): Frame {
    const n = normal.clone().normalize();
    return frameAtBearing(n.clone().multiplyScalar(radius), bearingRad);
  }
  /** Frame at an arbitrary world direction. */
  placeAt(normal: Vector3, bearingRad = 0, lift = 0): Frame {
    const n = normal.clone().normalize();
    return frameAtBearing(groundPoint(n).addScaledVector(n, lift), bearingRad);
  }

  kit(frame: Frame, zoneId?: string): Kit {
    const zone = zoneId ? this.zones.find(z => z.id === zoneId)! : this.zoneOf(frame.origin);
    const root = frame.matrix;
    return new Kit(frame, new Layer(new CollectorSink(zone.solid), root), new Layer(new CollectorSink(zone.detail), root),
      new Layer(new CollectorSink(zone.foliage), root), new Layer(new CollectorSink(zone.small), root), new Layer(new ColliderSink(this.structures), root));
  }

  /** Kit drawing directly in world coordinates (wires, fences, ropes, scatter). */
  worldKit(zoneId: string): Kit {
    const zone = this.zones.find(z => z.id === zoneId)!;
    const identity = new Matrix4();
    return new Kit(makeFrame(new Vector3(0, PLANET_RADIUS, 0), new Vector3(0, 0, 1)), new Layer(new CollectorSink(zone.solid), identity), new Layer(new CollectorSink(zone.detail), identity),
      new Layer(new CollectorSink(zone.foliage), identity), new Layer(new CollectorSink(zone.small), identity), new Layer(new ColliderSink(this.structures), identity));
  }

  /** Kit standing on the real ground at local (x, z) of a district frame, turned by
   * `yaw` (radians, same sense as Kit.at). Use this instead of `kit.at(x, 0, z)` for
   * anything more than a step from the frame origin: a flat frame floats above the
   * curved planet by d²/2R (0.3 at 3 units, 2 at 7.5). */
  on(frame: Frame, x: number, z: number, yaw = 0, lift = 0, zoneId?: string): Kit {
    return this.kit(this.frameOn(frame, x, z, yaw, lift), zoneId);
  }
  /** The ground frame behind `on` (for animated Parts). */
  frameOn(frame: Frame, x: number, z: number, yaw = 0, lift = 0): Frame {
    const n = subDir(frame, x, z);
    const right = new Vector3(1, 0, 0).transformDirection(frame.matrix);
    const heading = frame.forward.clone().multiplyScalar(Math.cos(yaw)).addScaledVector(right, Math.sin(yaw));
    return makeFrame(groundPoint(n).addScaledVector(n, lift), sphereTangent(n, heading));
  }

  /** Kit with frame and zone decided from a ground point and a tangent heading. */
  kitAtPoint(point: Vector3, forward: Vector3): Kit {
    return this.kit(makeFrame(point, forward));
  }

  onEvent(id: string, run: (instant: boolean) => void): void {
    (this.hooks.events[id] ??= []).push(run);
  }
  onUpdate(run: (time: number, dt: number, view?: Vector3) => void): void { this.hooks.updaters.push(run); }
  onTime(run: (day: number) => void): void { this.hooks.time.push(run); }
  onHome(id: string, run: (on: boolean) => void): void { (this.hooks.homes[id] ??= []).push(run); }

  /** Queue an ambient sound at a world point: 'boom' (the popcorn cooker), 'bell' (shift bell), 'arcade' (cabinet beeps). */
  signal(name: string, at: Vector3): void { if (this.signals.length < 16) this.signals.push({ name, at: at.clone() }); }

  /** A sound that lives here: `b.emitter('tune', at, { tune: 'march', reach: 12 })`, `b.emitter('cry', at, { call: 'icepop' })`,
   * or an ambient happening ('pingpong', 'frogs', 'kitchen', 'skipping', 'bikebell', 'crossing'). */
  emitter(kind: string, at: Vector3, options: Omit<WorldEmitter, 'kind' | 'at'> = {}): void { this.emitters.push({ kind, at: at.clone(), ...options }); }

  /** Register a sea-wall opening (world-space predicate). */
  open(test: (p: Vector3) => boolean): void { this.openings.push(test); }
}

export type Colors = { [key: string]: ColorLike };
export type { PartOptions };

/** Everything a district needs while it is being authored. */
export interface Ctx {
  b: Builder;
  ground: Ground;
  mats: WorldMaterials;
  group: Group;
  dynamicGroup: Group;
  paint: PaintHook[];
}

/** A separately drawn, animatable piece (waterwheel, crane arm, awning...).
 * Geometry is authored in the parent's axes relative to `group`'s origin; the
 * caller rotates/moves `group`. Parts nest: pass another part's group as parent. */
export class Part {
  readonly group = new Group();
  readonly kit: Kit;
  private readonly solid: Collector;
  private readonly detail: Collector;
  private readonly foliage: Collector;
  readonly meshes: Mesh[] = [];
  constructor(private readonly ctx: Ctx, parent: Object3D, readonly frame: Frame, position = new Vector3(), seed = 1) {
    const identity = new Matrix4();
    this.solid = new Collector('plain', mulberry32(900 + seed));
    this.detail = new Collector('glow', mulberry32(950 + seed));
    this.foliage = new Collector('sway', mulberry32(970 + seed));
    this.kit = new Kit(frame, new Layer(new CollectorSink(this.solid), identity), new Layer(new CollectorSink(this.detail), identity),
      new Layer(new CollectorSink(this.foliage), identity), new Layer(new CollectorSink(this.foliage), identity), new Layer(new ColliderSink(ctx.b.structures), unbent(frame.matrix)));
    this.group.position.copy(position);
    parent.add(this.group);
  }
  /** Build the meshes (call once after authoring). */
  mount(): this {
    const make = (collector: Collector, material: ShaderMaterial, name: string) => {
      const geometry = collector.build();
      if (!geometry) return;
      const mesh = new Mesh(geometry, material);
      mesh.name = name;
      this.group.add(mesh);
      this.meshes.push(mesh);
    };
    make(this.solid, this.ctx.mats.solid, 'PartSolid');
    make(this.detail, this.ctx.mats.detail, 'PartDetail');
    make(this.foliage, this.ctx.mats.foliage, 'PartFoliage');
    return this;
  }
}

/** A copy of a frame matrix (never in `BENT`): an animated part's collider must match its
 * meshes, which are drawn flat under a moving group. */
function unbent(matrix: Matrix4): Matrix4 { return matrix.clone(); }

/** A group placed at a frame (origin + orientation) in the world. */
export function frameRoot(ctx: Ctx, frame: Frame): Group {
  const root = new Group();
  root.matrixAutoUpdate = false;
  root.matrix.copy(frame.matrix);
  root.matrixWorldNeedsUpdate = true;
  ctx.group.add(root);
  return root;
}
