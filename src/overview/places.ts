import { Vector3 } from 'three';
import { DISTRICTS, dir, type DistrictId, type NpcId, type SpotId } from '../chapter/data';
import type { SurfaceAnchor, WorldAnchors } from '../contracts';
import type { CollisionWorld } from '../physics';
import { sphereTangent } from '../sphere';

/** The planet overview (M): district labels, safe arrival points and the rules
 * for when it may open. Everything here is pure enough to run in node tests
 * against the real collider set. */

/** What you look at when you arrive in a district: its signature feature. */
export const PLACE_FOCUS: Record<DistrictId, { kind: 'spot'; id: SpotId } | { kind: 'npc'; id: NpcId }> = {
  laocuo: { kind: 'spot', id: 'home_door' },
  citang: { kind: 'spot', id: 'photo' },
  qilou: { kind: 'npc', id: 'ayan' },
  temple: { kind: 'npc', id: 'uncleA' },
  pagoda: { kind: 'npc', id: 'oliveaunt' },
  hanjiang: { kind: 'spot', id: 'st_bridge' },
  harbor: { kind: 'npc', id: 'captain' },
  teahill: { kind: 'npc', id: 'teafarmer' },
  fanke: { kind: 'npc', id: 'fanke' },
  paifang: { kind: 'spot', id: 'st_paifang' },
  village: { kind: 'npc', id: 'guoaunt' },
  fields: { kind: 'spot', id: 'goose' },
  caishichang: { kind: 'spot', id: 'market' },
};

export function focusAnchor(anchors: WorldAnchors, district: DistrictId): SurfaceAnchor {
  const focus = PLACE_FOCUS[district];
  return focus.kind === 'spot' ? anchors.spots[focus.id] : anchors.npcs[focus.id];
}

/** Where a district's paper label floats: over the district centre, nudged toward its feature. */
export function labelNormal(anchors: WorldAnchors, district: DistrictId): Vector3 {
  const def = DISTRICTS.find(item => item.id === district)!;
  return dir(def.lat, def.lon).lerp(focusAnchor(anchors, district).normal, 0.5).normalize();
}

/** Label opacity from the angle between its surface normal and the camera: hidden on the far side,
 * faded out at the rim where labels would pile up on the horizon. */
export function labelFade(normal: Vector3, cameraPosition: Vector3): number {
  const facing = normal.dot(cameraPosition.clone().normalize());
  const t = Math.min(1, Math.max(0, (facing - 0.18) / 0.22));
  return t * t * (3 - 2 * t);
}

export interface StandProbe {
  collision: CollisionWorld;
  sampleRadius(normal: Vector3): number;
  isWater(point: Vector3): boolean;
}

const PLAYER_HEIGHT = 1.155;
const PLAYER_RADIUS = PLAYER_HEIGHT * 0.2;

/** A point where the player capsule can stand under `normal`: the first surface hit from high
 * above must be ground-level, flat, dry and leave the capsule free. Roofs, tables and wall tops
 * stand well above the terrain and are refused, so you never land on a building. */
export function standAt(probe: StandProbe, normal: Vector3): Vector3 | null {
  const up = normal.clone().normalize();
  const ground = probe.sampleRadius(up);
  if (!Number.isFinite(ground) || ground <= 0) return null;
  const support = probe.collision.supportAt(up.clone().multiplyScalar(ground + 9), up, 14);
  if (!support) return null;
  if (Math.abs(support.normal.dot(up)) < 0.82) return null;
  if (support.point.length() > ground + 0.4) return null;
  const at = support.point.clone().addScaledVector(up, 0.02);
  if (probe.isWater(at.clone().addScaledVector(up, 0.05))) return null;
  if (probe.collision.penetration(at, up, PLAYER_HEIGHT, PLAYER_RADIUS) > 0.02) return null;
  return at;
}

/** Free space around a standing point (the widest capsule that fits), so arrivals are not wedged in a corner. */
export function clearance(probe: StandProbe, at: Vector3): number {
  const up = at.clone().normalize();
  let best = 0;
  for (const radius of [0.3, 0.45, 0.65, 0.9]) {
    if (probe.collision.penetration(at.clone().addScaledVector(up, 0.06), up, PLAYER_HEIGHT, radius) > 0.005) break;
    best = radius;
  }
  return best;
}

/** Move `normal` across the surface along `direction` by `distance` (world units on the land sphere). */
export function stepAcross(normal: Vector3, direction: Vector3, distance: number, radius: number): Vector3 {
  const axis = new Vector3().crossVectors(normal, direction).normalize();
  if (axis.lengthSq() < 1e-8) return normal.clone();
  return normal.clone().applyAxisAngle(axis, distance / radius).normalize();
}

export interface Arrival { position: Vector3; forward: Vector3 }

/** The nearest good standing point to a tapped spot: the point itself, else rings around it. */
export function nearestStand(probe: StandProbe, normal: Vector3, radius: number, search = 1.4): Vector3 | null {
  const up = normal.clone().normalize();
  const here = standAt(probe, up);
  if (here && clearance(probe, here) >= 0.3) return here;
  const tangent = sphereTangent(up);
  for (let distance = 0.35; distance <= search + 1e-6; distance += 0.35) {
    for (let k = 0; k < 12; k++) {
      const direction = tangent.clone().applyAxisAngle(up, (k / 12) * Math.PI * 2);
      const at = standAt(probe, stepAcross(up, direction, distance, radius));
      if (at && clearance(probe, at) >= 0.3) return at;
    }
  }
  return null;
}

/** Arrival point for a district: in front of its feature, open around, with a clear view of it.
 * Searched from close to far, starting from the way the feature faces. */
export function placeArrival(probe: StandProbe, anchors: WorldAnchors, district: DistrictId, radius: number): Arrival | null {
  const focus = focusAnchor(anchors, district);
  const up = focus.normal.clone().normalize();
  const facing = sphereTangent(up, focus.forward);
  const look = focus.position.clone().addScaledVector(up, 0.8);
  const order = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6];
  let seesFeature: Arrival | null = null, fallback: Arrival | null = null;
  for (const distance of [1.9, 2.5, 3.2, 4, 5, 6.2]) {
    for (const step of order) {
      const direction = facing.clone().applyAxisAngle(up, step * Math.PI / 6);
      const at = standAt(probe, stepAcross(up, direction, distance, radius));
      if (!at || clearance(probe, at) < 0.45) continue;
      const normal = at.clone().normalize();
      const forward = sphereTangent(normal, focus.position.clone().sub(at));
      const arrival = { position: at, forward };
      fallback ??= arrival;
      const head = at.clone().addScaledVector(normal, 1.0);
      if (!probe.collision.hasLineOfSight(head, look, 0.25)) continue;
      seesFeature ??= arrival;
      // the follow camera arrives behind and above: keep that space free too
      const eye = at.clone().addScaledVector(forward, -4.2).addScaledVector(normal, 2.2);
      // signs and eaves are not colliders, so also keep a margin around the camera from any building
      if (probe.collision.hasLineOfSight(head, eye, 0.1) && probe.collision.hasLineOfSight(eye, look, 0.25)
        && probe.collision.penetration(eye.clone().addScaledVector(normal, -0.6), normal, 1.2, 0.9) < 1e-3) return arrival;
    }
  }
  return seesFeature ?? fallback;
}

export interface OverviewGate {
  phase: 'title' | 'arrival' | 'playing';
  storyPhase: string;
  blocked: boolean;
  cinematic: boolean;
  busy: boolean;
  ending: boolean;
}
export type OverviewRefusal = 'notYet' | 'busy' | 'ending';

/** Why the overview cannot open right now, or null when it can. */
export function overviewRefusal(gate: OverviewGate): OverviewRefusal | null {
  if (gate.phase !== 'playing' || gate.storyPhase === 'intro') return 'notYet';
  if (gate.ending) return 'ending';
  if (gate.blocked || gate.cinematic || gate.busy) return 'busy';
  return null;
}
