import { Vector3 } from 'three';
import { dir, PLANET_RADIUS, SEA_RADIUS } from '../chapter/data';
import { DEG } from './frame';

/** Analytic planet surface. Every other module derives ground heights from
 * `terrainHeight`, so buildings, paths and the collision mesh always agree.
 * Water: the Han river loops through the southern fields and opens into the
 * harbor bay on the back of the planet. Every part can be waded (tidal flats),
 * so it never needs invisible walls. The tea mountain rises over the north pole. */

export const BASE = PLANET_RADIUS;
/** Deepest point the player may wade to (the river bed never goes below it). */
export const WADE_DEPTH = 0.42;

/** River centerline (lat, lon), west to east. */
export const RIVER: [number, number][] = [
  [-26, -118], [-32, -100], [-40, -84], [-44, -64], [-41, -44], [-37, -26], [-38, -8], [-41, 8],
  [-43, 24], [-40, 40], [-35, 56], [-34, 72], [-38, 88], [-43, 104], [-42, 120], [-38, 134],
];
/** The river widens under the pontoon bridge, starts at a pond in the west and opens
 * into the harbor bay (two lobes) at the back of the planet. */
const PONDS: { lat: number; lon: number; r: number }[] = [
  { lat: -24, lon: -122, r: 2.1 },
  { lat: -41, lon: 7.5, r: 2.25 },     // the reach under the pontoon bridge (韩江)
  { lat: -40, lon: 152, r: 4.0 },      // harbor bay
  { lat: -47, lon: 166, r: 3.2 },      // the bay's eastern lobe (tidal flats)
];
export const RIVER_HALF_WIDTH = 1.05;

const riverDirs = RIVER.map(([a, o]) => dir(a, o));
const pondDirs = PONDS.map(p => dir(p.lat, p.lon));

function smoothstep(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function noise(n: Vector3): number {
  return 0.5 * Math.sin(n.x * 5.1 + 1.3) * Math.sin(n.y * 4.7 + n.z * 2.2)
    + 0.3 * Math.sin(n.z * 9.3 + n.x * 3.1 + 0.7) * Math.sin(n.y * 8.1 - n.x * 2.0)
    + 0.2 * Math.sin(n.x * 17.0 + n.y * 11.0) * Math.sin(n.z * 13.0 - 0.5);
}

/** Surface distance (world units) from a direction to the great-circle segment a→b. */
function segmentDistance(n: Vector3, a: Vector3, b: Vector3): number {
  const axis = new Vector3().crossVectors(a, b);
  const len = axis.length();
  if (len < 1e-8) return Math.acos(Math.min(1, Math.max(-1, n.dot(a)))) * PLANET_RADIUS;
  axis.divideScalar(len);
  const off = n.dot(axis);
  const p = n.clone().addScaledVector(axis, -off);
  const inside = new Vector3().crossVectors(a, p).dot(axis) >= 0 && new Vector3().crossVectors(p, b).dot(axis) >= 0;
  if (inside) return Math.asin(Math.min(1, Math.abs(off))) * PLANET_RADIUS;
  return Math.min(Math.acos(Math.min(1, Math.max(-1, n.dot(a)))), Math.acos(Math.min(1, Math.max(-1, n.dot(b))))) * PLANET_RADIUS;
}

/** Distance (world units) to the river centerline or a pond edge, negative inside a pond. */
export function riverDistance(n: Vector3): number {
  let best = Infinity;
  for (let i = 0; i + 1 < riverDirs.length; i++) {
    // cheap reject: far from both ends of a short segment
    if (n.dot(riverDirs[i]) < 0.8 && n.dot(riverDirs[i + 1]) < 0.8) continue;
    best = Math.min(best, segmentDistance(n, riverDirs[i], riverDirs[i + 1]));
  }
  for (let i = 0; i < PONDS.length; i++) {
    const d = Math.acos(Math.min(1, Math.max(-1, n.dot(pondDirs[i])))) * PLANET_RADIUS - PONDS[i].r + RIVER_HALF_WIDTH;
    best = Math.min(best, d);
  }
  return best;
}

/** Positive into water (world units from the bank). */
export function seaDepthField(n: Vector3): number {
  const d = riverDistance(n);
  if (d > 4) return -d;
  return RIVER_HALF_WIDTH - d + 0.12 * noise(n);
}

const HILLS: { lat: number; lon: number; sigma: number; amp: number }[] = [
  { lat: 70, lon: -35, sigma: 13, amp: 2.3 },    // the tea mountain (Phoenix-mountain terraces)
  { lat: 82, lon: 60, sigma: 10, amp: 1.2 },     // its eastern shoulder
  { lat: 54, lon: 118, sigma: 7, amp: 1.0 },     // pagoda hill
  { lat: 40, lon: -120, sigma: 9, amp: 0.7 },
  { lat: -24, lon: 171, sigma: 4.5, amp: 0.9 },  // headland east of the quay (lighthouse)
  { lat: -62, lon: -150, sigma: 9, amp: 2.2 },
  { lat: -70, lon: 40, sigma: 10, amp: 0.7 },
  { lat: 30, lon: 165, sigma: 8, amp: 1.8 },
  // rolling hills in the open country (longan orchards climb them, see tudi.ts)
  { lat: -60, lon: -108, sigma: 7, amp: 2.0 },
  { lat: -58, lon: 130, sigma: 7, amp: 1.8 },
  { lat: 63, lon: -142, sigma: 8, amp: 2.1 },
  { lat: 67, lon: 22, sigma: 6.5, amp: 1.6 },
  { lat: -76, lon: -45, sigma: 8, amp: 1.7 },
  { lat: -8, lon: -150, sigma: 8, amp: 0.6 },
  { lat: 45, lon: 40, sigma: 7, amp: 0.5 },
];

/** Areas kept level for yards and buildings: center, flat radius, blend radius (world units). */
const FLATS: { lat: number; lon: number; r0: number; r1: number }[] = [
  { lat: 6, lon: 0, r0: 6.0, r1: 9.0 },        // granny's house + front yard
  { lat: 28, lon: 0, r0: 4.8, r1: 7.2 },       // ancestral hall + forecourt
  { lat: 4, lon: 52, r0: 4.6, r1: 7.4 },       // arcade street, west half
  { lat: 4, lon: 66, r0: 4.6, r1: 7.4 },       // arcade street, east half + corner building
  { lat: 8, lon: -58, r0: 6.0, r1: 9.0 },      // temple square, stage and banyan
  { lat: 50, lon: 115, r0: 3.0, r1: 5.0 },     // pagoda terrace
  { lat: 63.5, lon: -19, r0: 1.6, r1: 2.8 },   // tea shed ledge
  { lat: 70, lon: -35, r0: 1.0, r1: 2.2 },     // tea-mountain summit
  { lat: -20, lon: 155, r0: 3.2, r1: 5.0 },    // harbor quay
  { lat: 40, lon: -112, r0: 3.8, r1: 6.0 },    // overseas mansion
  { lat: 31.5, lon: 86, r0: 4.2, r1: 6.8 },    // archway street
  { lat: -1, lon: -172, r0: 4.4, r1: 7.0 },    // village lanes
];
const flatDirs = FLATS.map(f => dir(f.lat, f.lon));
const hillDirs = HILLS.map(h => dir(h.lat, h.lon));

/** Weight (0..1) and index of the dominant level area at a direction. */
function flatInfo(n: Vector3): [number, number] {
  let w = 0, k = -1;
  for (let i = 0; i < FLATS.length; i++) {
    const f = FLATS[i];
    const d = Math.acos(Math.min(1, Math.max(-1, n.dot(flatDirs[i])))) * PLANET_RADIUS;
    const wi = 1 - smoothstep(f.r0, f.r1, d);
    if (wi > w) { w = wi; k = i; }
  }
  return [w, k];
}
export function flatness(n: Vector3): number { return flatInfo(n)[0]; }

/** River bed / bank profile as a function of u (world units into the water). */
function shoreProfile(u: number): number {
  return -0.74 * smoothstep(-1.3, 0.9, u);
}

function hillsAt(n: Vector3): number {
  let h = 0;
  for (let i = 0; i < HILLS.length; i++) {
    const hill = HILLS[i];
    const a = Math.acos(Math.min(1, Math.max(-1, n.dot(hillDirs[i])))) / DEG;
    h += hill.amp * Math.exp(-(a * a) / (2 * hill.sigma * hill.sigma));
  }
  return h;
}

/** Land height above the base radius: hills plus gentle noise. Level areas hold the
 * hill height of their center and lose the noise. */
export function landOffset(n: Vector3): number {
  const [w, k] = flatInfo(n);
  const hills = hillsAt(n);
  const anchorHeight = k >= 0 ? hillsAt(flatDirs[k]) : 0;
  const rough = 0.1 * noise(n) + 0.04 * Math.sin(n.x * 23 + n.z * 19) * Math.sin(n.y * 21 - n.x * 7);
  return hills * (1 - w) + anchorHeight * w + rough * (1 - 0.95 * w);
}

export function terrainHeight(normal: Vector3): number {
  const n = normal;
  const u = seaDepthField(n);
  const landMask = 1 - smoothstep(-2.0, 0.2, u);
  let h = BASE + landOffset(n) * landMask + shoreProfile(u);
  if (h > SEA_RADIUS - 0.012 && h < SEA_RADIUS + 0.012) h += 0.02;
  return h;
}

/** Ground point for a unit direction. */
export function groundPoint(normal: Vector3): Vector3 {
  const n = normal.clone().normalize();
  return n.multiplyScalar(terrainHeight(n));
}

export function isLandDirection(n: Vector3, margin = 0.1): boolean {
  return terrainHeight(n) > SEA_RADIUS + margin;
}
