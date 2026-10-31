import { LOW_DETAIL } from '../performance';
import { Group, Quaternion, Vector3, type Mesh } from 'three';
import { NPC_PLACEMENTS, dir, type NpcId, type NpcPlacement } from '../chapter/data';
import type { Character, CharacterPose, Gesture, Resident, ResidentMode, ResidentsContext, SurfaceAnchor, World } from '../contracts';
import { createCharacter, type DetailCharacter } from '../character';
import { FULL_DETAIL_HEROES } from '../character/people';
import { Random, clamp, damp } from '../character/animator';
import { advanceOnSphere, sphereOrientation, sphereTangent, turnHeading } from '../sphere';
import { createMarker } from './marker';
import { DOG_SPEED, PROFILES, type Profile } from './profiles';
import { groundRadius } from './ground';

/** Residents: kids and grown-ups of the compound. Each has a mode the director
 * and the gang switch: at home (idling on their anchor), following (placed by
 * the gang every frame), walking somewhere on their own, hidden (hide and seek)
 * or away. Plus gaze, body turning, conversation reactions, a pop-in entrance,
 * the "has news" marker and the yard dog's stroll. */

const brains = new WeakMap<Resident, Brain>();
const toPlayer = new Vector3();
const tmp = new Vector3();
const tmp2 = new Vector3();
const inverse = new Quaternion();

/** Beyond this chord distance (the far side of the planet) nobody is animated. */
const AWAKE_DISTANCE = 18;
/** Past the horizon (seen from the follow camera) residents are not drawn at all. */
const DRAW_DISTANCE = LOW_DETAIL ? 11 : 16.5;
/** Residents farther than this cast no shadow: their shadow is a few pixels, their mesh ~8k triangles. */
const SHADOW_DISTANCE = LOW_DETAIL ? 5 : 9;

/** Heroes are ~8k triangles each; a resident this far from the player is small on screen, so the low-poly
 * mesh (~2k) stands in. Hysteresis keeps the switch from flickering at the border. */
const FULL_DETAIL_NEAR = 7;
const FULL_DETAIL_FAR = 8.5;
/** Phones draw the low mesh for everybody except the gang (the six kids, while following) and whoever is being talked to. */
const LOW_POLY_ONLY = LOW_DETAIL;

function fallbackAnchor(world: World, placement: NpcPlacement): SurfaceAnchor {
  const normal = dir(placement.lat, placement.lon);
  const sampled = world.sampleRadius(normal);
  const radius = Number.isFinite(sampled) && sampled > 0 ? sampled : world.radius;
  const toward = dir(placement.faceLat, placement.faceLon).sub(normal);
  return { position: normal.clone().multiplyScalar(radius), normal, forward: sphereTangent(normal, toward) };
}

type CycleState = { on: boolean; until: number };

class Brain {
  readonly group = new Group();
  readonly resident: Resident;
  readonly character: DetailCharacter;
  readonly profile: Profile;
  readonly marker: Mesh;
  readonly normal = new Vector3();
  readonly position = new Vector3();
  readonly forward = new Vector3();
  readonly baseForward = new Vector3();
  private readonly pose: CharacterPose = { elapsed: 0, dt: 0, moving: 0, airborne: false, verticalSpeed: 0 };
  private readonly look = new Vector3();
  private readonly rng: Random;
  private readonly cycles = new Map<string, CycleState>();
  private readonly cycle = (key: string, on: readonly [number, number], off: readonly [number, number]) => this.cycleAt(key, on, off);
  private readonly lastForward = new Vector3();
  private readonly lastNormal = new Vector3();
  private clock = 0;
  /** Meshes that cast a shadow when near (filled on first use: shadows are set up after spawning). */
  private casters: Mesh[] | null = null;
  private casting = true;
  private full = true;
  private override: { gesture: Gesture; until: number } | null = null;
  private popT = 1;
  private afterPop: Gesture | null = null;
  private wasTalking = false;
  private near = false;
  private lastGreet = -99;
  private sitK = 0;
  private speed = 0;
  private walkTarget: Vector3 | null = null;
  private walkSpeed = 2;
  private onArrive: (() => void) | undefined;
  private drivenSpeed = 0;
  private pathIndex = 0;
  private restUntil = 0;
  holding = true;

  constructor(private readonly world: World, readonly placement: NpcPlacement, anchor: SurfaceAnchor) {
    const id = placement.id;
    this.profile = PROFILES[id];
    // phones only ever fetch the full mesh of the gang; everybody else is built low-poly
    this.character = createCharacter(id, { lod: LOW_POLY_ONLY && !FULL_DETAIL_HEROES.includes(id) ? 'low' : 'auto' });
    if (this.character.switchable && LOW_POLY_ONLY) { this.full = false; this.character.setDetail(false); }
    this.rng = new Random(0.17 + NPC_PLACEMENTS.findIndex(p => p.id === id) * 0.09);
    this.group.name = `Resident:${id}`;
    this.group.add(this.character.group);
    this.setAnchor(anchor);
    this.marker = createMarker();
    this.marker.visible = false;
    this.group.add(this.marker);
    const brain = this;
    this.resident = {
      id, group: this.group, character: this.character,
      position: this.position, normal: this.normal, forward: this.forward,
      height: this.character.height,
      focusPosition: this.position.clone().addScaledVector(this.normal, this.character.height * 0.82),
      talkDistance: this.profile.talkDistance,
      present: true,
      talkEnabled: true,
      marker: this.marker,
      mode: 'home',
      drive: (position, normal, forward, speed) => brain.drive(position, normal, forward, speed),
      walkTo: (target, speed, onArrive) => brain.walkTo(target, speed, onArrive),
      place: (target, mode) => brain.place(target, mode),
      appear: instant => brain.appear(instant),
      vanish: () => brain.vanish(),
      perform: (gesture, seconds = 2) => brain.perform(gesture, seconds),
    };
    this.syncTransform(true);
    const first = this.idleNow(false);
    this.character.update({ elapsed: 0, dt: 0.016, moving: 0, airborne: false, verticalSpeed: 0, stance: first.stance, seated: first.seated });
  }

  private setAnchor(anchor: SurfaceAnchor): void {
    this.position.copy(anchor.position);
    this.normal.copy(anchor.normal).normalize();
    // glue to the terrain when the anchor sits within a hair of it; anchors authored on
    // balconies, steps or recliners (clearly above it) are trusted as given.
    const terrain = this.world.sampleRadius(this.normal);
    if (Number.isFinite(terrain) && terrain > 0 && Math.abs(terrain - this.position.length()) < 0.12) this.position.setLength(terrain);
    this.forward.copy(sphereTangent(this.normal, anchor.forward));
    this.baseForward.copy(this.forward);
  }

  private cycleAt(key: string, on: readonly [number, number], off: readonly [number, number]): boolean {
    let state = this.cycles.get(key);
    if (!state) { state = { on: false, until: this.clock + this.rng.range(off[0] * 0.3, off[1]) }; this.cycles.set(key, state); }
    if (this.clock >= state.until) {
      state.on = !state.on;
      const [a, b] = state.on ? on : off;
      state.until = this.clock + this.rng.range(a, b);
    }
    return state.on;
  }

  appear(instant: boolean): void {
    const r = this.resident;
    const was = r.present && this.group.visible;
    r.present = true;
    if (r.mode === 'away') r.mode = 'home';
    this.group.visible = true;
    if (instant || was) { this.popT = 1; this.applyPop(1); return; }
    this.popT = 0;
    this.applyPop(0);
    this.afterPop = this.placement.id === 'dog' ? null : 'wave';
  }

  vanish(): void {
    this.resident.present = false;
    this.resident.mode = 'away';
    this.group.visible = false;
    this.walkTarget = null;
  }

  perform(gesture: Gesture, seconds: number): void {
    this.override = gesture === 'none' ? null : { gesture, until: this.clock + Math.max(0.1, seconds) };
  }

  drive(position: Vector3, normal: Vector3, forward: Vector3, speed: number): void {
    this.position.copy(position);
    this.normal.copy(normal);
    if (forward.lengthSq() > 1e-6) this.forward.copy(sphereTangent(this.normal, forward));
    this.drivenSpeed = speed;
  }

  walkTo(target: Vector3, speed: number, onArrive?: () => void): void {
    this.walkTarget = target.clone();
    this.walkSpeed = speed;
    this.onArrive = onArrive;
    this.resident.mode = 'walk';
    this.resident.present = true;
    this.group.visible = true;
  }

  place(anchor: SurfaceAnchor, mode: ResidentMode): void {
    this.setAnchor(anchor);
    this.resident.mode = mode;
    this.walkTarget = null;
    this.speed = 0;
    this.drivenSpeed = 0;
    if (mode !== 'away') { this.resident.present = true; this.group.visible = true; }
    this.syncTransform(true);
  }

  private local(gesture: Gesture, seconds: number): void {
    if (this.override && this.override.until > this.clock + seconds) return;
    this.override = { gesture, until: this.clock + seconds };
  }

  private applyPop(t: number): void {
    const c1 = 1.70158, c3 = c1 + 1;
    const scale = t >= 1 ? 1 : Math.max(0.001, 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2));
    this.character.group.scale.setScalar(scale);
    this.character.group.position.y = t >= 1 ? 0 : 0.22 * Math.sin(Math.PI * t);
  }

  private syncTransform(force = false): void {
    this.group.position.copy(this.position);
    if (force || this.lastForward.distanceToSquared(this.forward) > 1e-10 || this.lastNormal.distanceToSquared(this.normal) > 1e-10) {
      this.group.quaternion.copy(sphereOrientation(this.normal, this.forward));
      this.lastForward.copy(this.forward);
      this.lastNormal.copy(this.normal);
    }
  }

  private idleNow(near: boolean, day = 0): ReturnType<Profile['idle']> {
    const input = { near, talking: false, t: this.clock, day, cycle: this.cycle };
    return this.resident.mode === 'follow' && this.profile.gang ? this.profile.gang(input) : this.profile.idle(input);
  }

  private collectCasters(): Mesh[] {
    const out: Mesh[] = [];
    this.group.traverse(object => { if ((object as Mesh).isMesh && object.castShadow) out.push(object as Mesh); });
    return out;
  }

  tick(ctx: ResidentsContext): void {
    const r = this.resident;
    if (r.mode === 'away' || !r.present) { this.group.visible = false; return; }
    const dt = clamp(ctx.dt, 0, 0.1);
    this.clock += dt;
    const profile = this.profile;
    const id = r.id;
    toPlayer.subVectors(ctx.playerPosition, r.position);
    const distance = toPlayer.length();
    this.group.visible = ctx.farView ? distance < 4 : distance < DRAW_DISTANCE || r.mode !== 'home';
    const cast = distance < SHADOW_DISTANCE || r.mode !== 'home';
    if (cast !== this.casting) {
      this.casters ??= this.collectCasters();
      for (const mesh of this.casters) mesh.castShadow = cast;
      this.casting = cast;
    }
    const talking = ctx.talkingId === id;
    if (this.character.switchable) {
      const full = LOW_POLY_ONLY
        ? r.mode === 'follow' || talking
        : r.mode !== 'home' || talking || distance < (this.full ? FULL_DETAIL_FAR : FULL_DETAIL_NEAR);
      if (full !== this.full) { this.full = full; this.character.setDetail(full); }
    }

    if (talking && !this.wasTalking && this.sitK < 0.5) this.local('nod', 0.9);
    if (!talking && this.wasTalking && profile.farewell && distance < 4 && r.mode === 'home') this.local('wave', 1.5);
    this.wasTalking = talking;
    if (this.near && distance > 5) this.near = false;
    if (!this.near && distance < 3.4) {
      this.near = true;
      if (profile.greets && r.mode === 'home' && !talking && this.clock - this.lastGreet > 14 && this.popT >= 1 && this.sitK < 0.5) { this.lastGreet = this.clock; this.local('wave', 1.6); }
    }
    if (this.popT < 1) {
      this.popT = Math.min(1, this.popT + dt / 0.7);
      this.applyPop(this.popT);
      if (this.popT >= 1 && this.afterPop) { this.perform(this.afterPop, 1.8); this.afterPop = null; this.lastGreet = this.clock; }
    }

    // behavior by mode
    const idle = this.idleNow(this.near, ctx.day);
    let gesture: Gesture = r.mode === 'hidden' ? 'hide' : idle.gesture;
    let stance = idle.stance;
    let moving = 0;
    if (r.mode === 'walk') {
      moving = this.walkBrain(dt);
      if (moving > 0.05) { gesture = 'none'; stance = 'default'; }
    } else if (r.mode === 'pose') {
      this.speed = 0;
      gesture = this.override && this.override.until > this.clock ? this.override.gesture : 'none';
      stance = 'default';
    } else if (r.mode === 'follow') {
      this.speed = damp(this.speed, this.drivenSpeed, 10, dt);
      moving = this.speed / 2.4;
      if (moving > 0.08) { gesture = 'none'; stance = 'default'; }
    } else if (id === 'dog') moving = this.dogBrain(dt, distance, talking);
    else if (profile.route && r.mode === 'home') moving = this.routeBrain(profile.route, dt, distance, talking);
    else this.speed = 0;
    if (this.override && this.override.until > this.clock) gesture = this.override.gesture;
    else this.override = null;
    if (talking && (gesture === 'work' || gesture === 'slap' || gesture === 'hop' || gesture === 'cry')) gesture = gesture === 'cry' ? 'cry' : 'none';

    this.turn(dt, distance, talking, moving > 0.05);
    this.syncTransform();
    this.sitK = damp(this.sitK, gesture === 'sit' || gesture === 'hide' ? 1 : 0, 4, dt);

    // gaze
    let lookAt: Vector3 | null = null;
    const head = tmp2.copy(ctx.playerPosition).normalize().multiplyScalar(0.85).add(ctx.playerPosition);
    if (r.mode !== 'pose' && gesture !== 'sleep' && gesture !== 'cover' && (talking || (distance < profile.lookRadius && toPlayer.dot(this.forward) > -0.35 * distance))) lookAt = this.look.copy(head);
    const speaking = talking && ctx.speaking;

    r.focusPosition.copy(r.position).addScaledVector(this.normal, this.character.height * (0.82 - 0.3 * this.sitK));
    if (distance < AWAKE_DISTANCE || this.popT < 1) {
      const pose = this.pose;
      pose.elapsed = ctx.time; pose.dt = dt; pose.moving = moving; pose.talking = speaking;
      pose.gesture = gesture; pose.mood = clamp(idle.mood + (talking ? 0.1 : 0), -1, 1); pose.stance = stance; pose.lookAt = lookAt;
      pose.seated = !!idle.seated && (r.mode === 'home' || r.mode === 'pose');
      pose.holding = this.holding;
      this.group.updateMatrixWorld(true);
      this.character.update(pose);
    }
    if (this.marker.visible) this.animateMarker(ctx, dt, toPlayer);
  }

  /** Turn toward the player while talking or nearby (bounded), otherwise back to rest. */
  private turn(dt: number, distance: number, talking: boolean, walking: boolean): void {
    if (walking || this.resident.mode === 'pose') return;
    const r = this.resident;
    const profile = this.profile;
    let desired = r.mode === 'follow' || r.mode === 'walk' ? this.forward : this.baseForward;
    let rate = 1.6;
    if (talking) {
      desired = sphereTangent(this.normal, tmp.copy(toPlayer));
      rate = 5;
      if (r.mode === 'home') desired = this.limited(desired, Math.max(profile.turnMax, 0.6));
    } else if (r.mode === 'follow' && distance < 4 && toPlayer.lengthSq() > 0.01) {
      desired = sphereTangent(this.normal, tmp.copy(toPlayer));
      rate = 3;
    } else if (r.mode !== 'hidden' && profile.turnMax > 0 && distance < profile.turnRadius && toPlayer.lengthSq() > 0.01) {
      desired = this.limited(sphereTangent(this.normal, tmp.copy(toPlayer)), profile.turnMax);
      rate = 2.4;
    }
    if (this.forward.dot(desired) < 0.99999) this.forward.copy(turnHeading(this.forward, desired, this.normal, 1 - Math.exp(-dt * rate)));
  }

  private limited(target: Vector3, limit: number): Vector3 {
    const out = tmp2.copy(target);
    if (limit >= Math.PI) return out;
    const cross = tmp.crossVectors(this.baseForward, target);
    const angle = Math.atan2(cross.dot(this.normal), this.baseForward.dot(target));
    return out.copy(this.baseForward).applyAxisAngle(this.normal, clamp(angle, -limit, limit));
  }

  /** Step along the surface toward a point, ignoring props (routes are chosen open). */
  private step(target: Vector3, speed: number, dt: number): boolean {
    tmp.copy(target).sub(this.position);
    const distance = tmp.length();
    if (distance < 0.15) { this.speed = damp(this.speed, 0, 8, dt); return true; }
    const desired = sphereTangent(this.normal, tmp);
    this.forward.copy(turnHeading(this.forward, desired, this.normal, 1 - Math.exp(-dt * 7)));
    const align = Math.max(0.3, this.forward.dot(desired));
    this.speed = damp(this.speed, speed * align * Math.min(1, distance / 0.6 + 0.3), 6, dt);
    const stepLength = Math.min(distance, this.speed * dt);
    const radius = this.position.length();
    const next = advanceOnSphere(this.normal, this.forward, this.forward, stepLength, radius);
    const nextRadius = groundRadius(this.world, next.normal, radius);
    this.normal.copy(next.normal);
    this.forward.copy(next.forward);
    this.position.copy(next.normal).multiplyScalar(nextRadius);
    return false;
  }

  private walkBrain(dt: number): number {
    if (!this.walkTarget) return 0;
    if (this.step(this.walkTarget, this.walkSpeed, dt)) {
      const done = this.onArrive;
      this.walkTarget = null; this.onArrive = undefined;
      this.resident.mode = 'home';
      this.baseForward.copy(this.forward);
      done?.();
    }
    return this.speed / 2.4;
  }

  private dogBrain(dt: number, distance: number, talking: boolean): number {
    const path = this.world.anchors.paths.dog;
    if (!path || path.length < 2 || talking || distance < 1.8 || this.clock < this.restUntil) {
      this.speed = damp(this.speed, 0, 6, dt);
      return this.speed / 0.9;
    }
    if (this.step(path[this.pathIndex % path.length], DOG_SPEED, dt)) {
      this.pathIndex = (this.pathIndex + 1) % path.length;
      if (this.rng.next() < 0.4) this.restUntil = this.clock + this.rng.range(3, 7);
    }
    return this.speed / 0.9;
  }

  /** Walk a long route (a peddler's round), turning back at either end. */
  private routeDir = 1;
  private routeBrain(route: { path: string; speed: number }, dt: number, distance: number, talking: boolean): number {
    const path = this.world.anchors.paths[route.path];
    if (!path || path.length < 2 || talking || distance < 1.4 || this.clock < this.restUntil) {
      this.speed = damp(this.speed, 0, 6, dt);
      return this.speed / 2.4;
    }
    if (this.step(path[this.pathIndex], route.speed, dt)) {
      if (this.pathIndex + this.routeDir < 0 || this.pathIndex + this.routeDir >= path.length) {
        this.routeDir = -this.routeDir;
        this.restUntil = this.clock + this.rng.range(6, 12);
      } else if (this.rng.next() < 0.06) this.restUntil = this.clock + this.rng.range(3, 6);
      this.pathIndex += this.routeDir;
    }
    // (the animator's unit is 2.4 m/s, as for every walker: the stride then matches the ground)
    return this.speed / 2.4;
  }

  private animateMarker(ctx: ResidentsContext, dt: number, toPlayerVector: Vector3): void {
    const t = ctx.time;
    const bob = Math.sin(t * 3.1) * 0.05;
    this.marker.position.set(0, this.character.height * (1 - 0.25 * this.sitK) + 0.42 + bob, 0);
    inverse.copy(this.group.quaternion).invert();
    tmp.copy(toPlayerVector).applyQuaternion(inverse);
    const target = Math.atan2(tmp.x, tmp.z);
    let yaw = this.marker.rotation.y;
    let delta = target - yaw;
    delta = Math.atan2(Math.sin(delta), Math.cos(delta));
    yaw += delta * (1 - Math.exp(-dt * 6));
    this.marker.rotation.y = yaw;
    const pulse = 1 + 0.06 * Math.sin(t * 6.2);
    this.marker.scale.set(pulse, 1 / pulse, pulse);
  }
}

export function createResidents(world: World): Resident[] {
  const residents = NPC_PLACEMENTS.map(placement => {
    const anchor = world.anchors.npcs?.[placement.id] ?? fallbackAnchor(world, placement);
    const brain = new Brain(world, placement, anchor);
    brains.set(brain.resident, brain);
    return brain.resident;
  });
  if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __residents: Resident[] }).__residents = residents;
  return residents;
}

/** Show or hide a friend's signature item (the lost toy car, the stuck shuttlecock). */
export function setHolding(resident: Resident, holding: boolean): void {
  const brain = brains.get(resident);
  if (brain) brain.holding = holding;
}

export function updateResidents(residents: readonly Resident[], context: ResidentsContext): void {
  for (const resident of residents) brains.get(resident)?.tick(context);
}
