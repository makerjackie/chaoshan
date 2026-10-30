import { decal } from './cards';
import { BackSide, Matrix4, Mesh, ShaderMaterial, SphereGeometry, Vector3 } from 'three';
import { toonShared } from '../art/toon';
import type { Ctx, Kit as KitT } from './context';
import { Kit, Part } from './context';
import { ColliderSink, Collector, CollectorSink, Layer, mulberry32, polyPrim, shade, type ColorLike } from './kit';
import { makeFrame, type Frame } from './frame';
import { CS, couplets, gableEnd, goldPanel, lantern, tiledRoof, type Element } from './cskit';
import { GLOW } from './materials';
import { addHalo } from './halos';
import { sign } from './signs';
import { C } from './palette';
import { bambooChair, clayStove, teaTable, VP } from './village-props';
import { firewoodBundle } from './village-life';
import { bicycle, thermos } from './props90';

/** 阿嬷家 from the inside: granny's 下山虎 at walk-in scale. A recessed door (凹斗门) opens on the
 * sky-well (天井: water jar, pot plants, washing on a bamboo pole, the drain), the main hall (大厅)
 * faces the door across it with the ancestral altar, the eight-immortals table, the kungfu-tea
 * corner and the television; the two big bedrooms (大房) flank the hall, the kitchen and a
 * store-and-study room sit in the wings by the entrance.
 *
 * The house draws into three meshes of its own besides the zone ones: the walls (dithered open
 * between the camera and the player, so the rooms read from the follow camera), the exposed roof
 * timber and the tiles' underside (same, and casting no shadow), and the tiled roof, which
 * dissolves while the player is indoors (`setCutaway`). Everything else, furniture included,
 * goes into the zone meshes. Local frame: origin on the ground at the middle of the front face,
 * +Z out of the front (south, over the yard), +X east. */

export const HOME = {
  /** Width across the front and depth back from it (the house on the planet). */
  w: 5.4, d: 5.4,
  /** The door wall stands this far behind the wing fronts (the recess). */
  recess: 0.5,
} as const;

/** Every measure of the house. The planet carries a small one (the planet is small: a 5.4-wide
 * house is a doll's house next to the player); stepping through its door fades into the
 * full-size house (`FULL`), built far out in space where the floor is flat and the rooms have
 * room for the follow camera at eye level. Furniture is drawn at the player's own scale in both. */
interface Plan {
  w: number; d: number; recess: number;
  /** Outer and inner wall thickness; centre line of the wing / hall side walls; where the wings end. */
  T: number; IT: number; WX: number; ROW: number;
  /** The front door. */
  DW: number; DH: number;
  /** Floor levels above the house base: wings and porch, sky-well (sunk), hall row (raised a step). */
  FW: number; FT: number; FH: number;
  /** Wall tops: wings, the door wall, hall row (eaves); roof rises. */
  WH: number; DOORWALL: number; HH: number; HALL_RISE: number; WING_RISE: number;
  /** Doors from the sky-well into the wing rooms (z range) and from the hall into the bedrooms, their height. */
  wingDoor: [number, number]; bedDoor: [number, number]; doorH: number;
  /** Ornament scale (couplets, lanterns, columns), the altar's length, the bed's size factor. */
  orn: number; altar: number; bed: number;
}

const SMALL: Plan = {
  w: HOME.w, d: HOME.d, recess: HOME.recess, T: 0.16, IT: 0.12, WX: 1.1, ROW: -2.5, DW: 0.95, DH: 1.8,
  FW: 0.2, FT: 0.1, FH: 0.3, WH: 0.2 + 2.25, DOORWALL: 2.62, HH: 0.3 + 2.45, HALL_RISE: 1.0, WING_RISE: 0.6,
  wingDoor: [-1.3, -0.6], bedDoor: [-3.2, -2.6], doorH: 1.75, orn: 1, altar: 1.55, bed: 1,
};

/** The full-size house: about 12 m across and 12.6 m deep for a player 1.155 tall (a kid of 1.35 m). */
const FULL: Plan = {
  w: 10.4, d: 10.8, recess: 0.9, T: 0.24, IT: 0.16, WX: 1.95, ROW: -4.6, DW: 1.3, DH: 2.35,
  FW: 0.2, FT: 0.06, FH: 0.36, WH: 0.2 + 3.0, DOORWALL: 3.75, HH: 0.36 + 3.5, HALL_RISE: 1.6, WING_RISE: 0.9,
  wingDoor: [-2.35, -1.4], bedDoor: [-6.1, -5.15], doorH: 2.1, orn: 1.3, altar: 2.1, bed: 1.38,
};

// The measures of the house being drawn (set by `usePlan`; the room builders read them).
let PL: Plan = SMALL;
let HW = 0, D = 0, R = 0, T = 0, IT = 0, WX = 0, ROW = 0, DW = 0, DH = 0, FW = 0, FT = 0, FH = 0;
let WH = 0, DOORWALL = 0, HH = 0, HALL_RISE = 0, WING_RISE = 0, HALL_Z = 0, HALL_D = 0;
/** The eight-immortals table, in front of the altar (supper is laid on it after dark). */
let TABLE_Z = 0;
let BED_DOOR: [number, number] = [0, 0], BED_MID = 0;
/** Inner half-width of the sky-well and hall; front and back of the sky-well. */
let WI = 0, WELL_F = 0, WELL_B = 0;
function usePlan(p: Plan): void {
  PL = p;
  ({ T, IT, WX, ROW, DW, DH, FW, FT, FH, WH, DOORWALL, HH, HALL_RISE, WING_RISE } = p);
  HW = p.w / 2; D = p.d; R = p.recess;
  HALL_Z = (ROW - D) / 2; HALL_D = D + ROW;
  TABLE_Z = -D + T + 0.82 * p.orn;
  BED_DOOR = p.bedDoor; BED_MID = (BED_DOOR[0] + BED_DOOR[1]) / 2;
  WI = WX - IT / 2; WELL_F = -R - T; WELL_B = ROW;
}
usePlan(SMALL);

const P = {
  wallIn: '#eee8d9', dado: '#a9c2b0', dadoLine: '#7e9c88', skirt: '#d8d0bd',
  tileA: '#b4553a', tileB: '#a64b32', tileC: '#bf6045', grout: '#8a3e2a',
  cement: '#b9b3a6', earth: '#a8987e',
  timber: '#6e4b33', timberDark: '#4d3324', underside: '#7b6f63', rafter: '#5e4230',
  lacquer: '#8e2a1f', lacquerDark: '#5e1d16', gold: CS.gold, goldBright: CS.goldBright,
  quilt: '#d0485a', quiltFlower: '#f2c94c', net: '#f1eee4', mat: '#d9c58a',
  camphor: '#9a6438', iron: '#2e2e33', tv: '#3a3836', lace: '#f6f2e8',
} as const;

export interface HomeInterior {
  /** The player has stepped into the doorway of the house on the planet (walking in). */
  atDoor(point: Vector3): boolean;
  /** True anywhere in the full-size house (the scene you are in after walking in). */
  inside(point: Vector3): boolean;
  /** The player has stepped back into the full-size house's front door (walking out). */
  atExit(point: Vector3): boolean;
  /** Where you stand after walking in (inside the door, facing the hall) and after walking out (in the yard, facing it). */
  entry: { position: Vector3; forward: Vector3 };
  exit: { position: Vector3; forward: Vector3 };
  /** Hall floor centre of the full-size house (story beats, tests). */
  hall: Vector3;
  /** World point of a spot in the full-size house (x east, y above the base, z out of the front). */
  point(x: number, y: number, z: number): Vector3;
}

let current: HomeInterior | undefined;
/** The player's family home, once the world is built (undefined in worlds without it). */
export function homeInterior(): HomeInterior | undefined { return current; }

/** How far out from the planet's centre the full-size house is built: far beyond every view of the
 * planet (camera far plane 200), where the radial gravity is straight down over the whole house. */
export const HOME_SCENE_RADIUS = 420;

/** Granny's house. `frame` is the district frame of laocuo; the house's front face is centred on
 * its local (x, 0). On the planet: the small house, its sky-well and hall seen through the door
 * and from the sky. Out in space: the full-size house with every room. */
export function buildHome(ctx: Ctx, frame: Frame, x: number, element: Element = 'metal'): void {
  const { b } = ctx;
  // ---- the small house on the planet (the zone's own meshes)
  usePlan(SMALL);
  const center = b.frameOn(frame, x, -D / 2);
  const zone = b.kit(center, 'laocuo');
  // the base sits on the highest ground under the footprint (the planet curves away 0.17 at the edges)
  let base = -Infinity;
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) base = Math.max(base, zone.groundY(i * HW / 2, j * D / 4));
  base = Math.max(0, base);
  const g = zone.at(0, base, D / 2);
  const outside = shell(g, g, g, g, element);
  courtyard(g, mulberry32(617));
  hall(g, mulberry32(618));
  doorLamp(g);
  const small = new Matrix4().copy(g.s.base ? new Matrix4().multiplyMatrices(center.matrix, g.s.base) : center.matrix).invert();
  const local = new Vector3();
  const atDoor = (point: Vector3) => {
    const q = local.copy(point).applyMatrix4(small);
    return Math.abs(q.x) < HW && q.z < -R - T * 0.6 && q.z > -D && q.y > -1 && q.y < 3;
  };
  const exit = { position: g.p(0, outside.yard + 0.12, outside.front + 0.55), forward: new Vector3(0, 0, 1).transformDirection(center.matrix) };

  // ---- the full-size house, out in space
  usePlan(FULL);
  const up = new Vector3(0, -1, 0);
  const far = makeFrame(up.clone().multiplyScalar(HOME_SCENE_RADIUS), new Vector3(0, 0, 1));
  const root = far.matrix;
  const solid = new Collector('plain', mulberry32(611));
  const detail = new Collector('glow', mulberry32(612));
  const leaves = new Collector('sway', mulberry32(613));
  const layer = (c: Collector) => new Layer(new CollectorSink(c), root);
  const big = new Kit(far, layer(solid), layer(detail), layer(leaves), layer(leaves), new Layer(new ColliderSink(b.structures), root));
  const h = big.at(0, 0, D / 2);
  shell(h, h, h, h, element);
  courtyard(h, mulberry32(617));
  hall(h, mulberry32(618));
  kitchen(h, mulberry32(619));
  study(h, mulberry32(620));
  bedrooms(h, mulberry32(621));
  porch(h);
  lights(h);
  for (const [collector, material, name] of [[solid, ctx.mats.solid, 'HomeSolid'], [detail, ctx.mats.detail, 'HomeDetail'], [leaves, ctx.mats.foliage, 'HomeFoliage']] as const) {
    const geometry = collector.build();
    if (!geometry) continue;
    const mesh = new Mesh(geometry, material);
    mesh.name = name;
    ctx.group.add(mesh);
    b.triangles += collector.triangles;
  }
  ctx.group.add(homeSky(far));

  // ---- supper in the hall from dusk (the porridge you are called home for)
  const supperFrame = makeFrame(h.p(0, FH, TABLE_Z), new Vector3(0, 0, 1).transformDirection(root));
  const supper = new Part(ctx, ctx.group, supperFrame, new Vector3(), 71);
  supper.group.matrixAutoUpdate = false;
  supper.group.matrix.copy(supperFrame.matrix);
  supperDishes(supper.kit);
  supper.mount();
  supper.group.visible = false;
  b.onTime(day => { supper.group.visible = day > 0.6; });
  // supper on the stove after dark
  b.emitter('kitchen', h.p((-HW + T - WX) / 2, 1.2, (ROW - T) / 2), { reach: 8, from: 0.62 });

  const inverse = new Matrix4().copy(h.s.base ? new Matrix4().multiplyMatrices(root, h.s.base) : root).invert();
  const toLocal = (p: Vector3) => local.copy(p).applyMatrix4(inverse);
  const entryZ = WELL_F - 0.75;
  current = {
    atDoor,
    inside(point) { return point.lengthSq() > (HOME_SCENE_RADIUS * 0.5) ** 2; },
    atExit(point) {
      const q = toLocal(point);
      return Math.abs(q.x) < DW / 2 + 0.3 && q.z > -R - T * 0.4 && q.y > -1 && q.y < 3;
    },
    entry: { position: h.p(0, FT + 0.1, entryZ), forward: new Vector3(0, 0, -1).transformDirection(root) },
    exit,
    hall: h.p(0, FH, HALL_Z + 0.6),
    point: (px, py, pz) => h.p(px, py, pz),
  };
  usePlan(SMALL);
}

/** The sky over the sky-well of the full-size house: a dome that follows the time of day. */
function homeSky(frame: Frame): Mesh {
  const material = new ShaderMaterial({
    name: 'HomeSky',
    side: BackSide,
    depthWrite: false,
    uniforms: { uDusk: toonShared.uDusk, uNight: toonShared.uNight },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uDusk, uNight;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 day = mix(vec3(0.86, 0.90, 0.86), vec3(0.47, 0.70, 0.82), pow(h, 0.6));
        vec3 dusk = mix(vec3(0.98, 0.72, 0.50), vec3(0.36, 0.40, 0.62), pow(h, 0.7));
        vec3 night = mix(vec3(0.16, 0.18, 0.30), vec3(0.05, 0.07, 0.16), h);
        vec3 c = mix(day, dusk, clamp(uDusk / 0.65, 0.0, 1.0));
        c = mix(c, night, clamp(max(uNight, (uDusk - 0.65) / 0.35), 0.0, 1.0));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const mesh = new Mesh(new SphereGeometry(70, 24, 12), material);
  mesh.name = 'HomeSky';
  mesh.matrixAutoUpdate = false;
  mesh.matrix.copy(frame.matrix);
  mesh.renderOrder = 1000;
  mesh.userData.noOutline = true;
  mesh.userData.ignoreDepthPrepass = true;
  return mesh;
}

// ------------------------------------------------------------------ helpers

interface Hole { a: number; b: number; y0: number; y1: number }

/** A wall run along X (at z0..z1) or along Z (at x0..x1) from y0 to y1, with openings along the run.
 * Every piece collides. */
function wallRun(k: KitT, axis: 'x' | 'z', a0: number, a1: number, c0: number, c1: number, y0: number, y1: number, color: ColorLike, holes: Hole[] = []): void {
  const piece = (s0: number, s1: number, h0: number, h1: number) => {
    if (s1 - s0 < 0.005 || h1 - h0 < 0.005) return;
    if (axis === 'x') { k.s.block(s0, h0, c0, s1, h1, c1, color, { jitter: 0.008 }); k.c.block(s0, h0, c0, s1, h1, c1); }
    else { k.s.block(c0, h0, s0, c1, h1, s1, color, { jitter: 0.008 }); k.c.block(c0, h0, s0, c1, h1, s1); }
  };
  const sorted = [...holes].sort((p, q) => p.a - q.a);
  let s = a0;
  for (const hole of sorted) {
    piece(s, hole.a, y0, y1);
    piece(hole.a, hole.b, y0, hole.y0);
    piece(hole.a, hole.b, hole.y1, y1);
    s = hole.b;
  }
  piece(s, a1, y0, y1);
}

/** Painted dado (墙裙) on an inside wall face: a pale green band with a darker top line.
 * `face` is the wall face coordinate, `n` the direction into the room (+1/-1). */
function dado(k: KitT, axis: 'x' | 'z', a0: number, a1: number, face: number, n: number, floor: number, skip: [number, number][] = []): void {
  const h = 0.62;
  let s = a0;
  const runs: [number, number][] = [];
  for (const [p, q] of [...skip].sort((u, v) => u[0] - v[0])) { runs.push([s, p]); s = q; }
  runs.push([s, a1]);
  for (const [p, q] of runs) {
    if (q - p < 0.02) continue;
    const c = (p + q) / 2, len = q - p;
    if (axis === 'x') {
      k.s.box(len, h, 0.012, c, floor + h / 2, face + n * 0.006, P.dado, { jitter: 0, noFooting: true });
      k.s.box(len, 0.03, 0.016, c, floor + h, face + n * 0.008, P.dadoLine, { jitter: 0, noFooting: true });
    } else {
      k.s.box(0.012, h, len, face + n * 0.006, floor + h / 2, c, P.dado, { jitter: 0, noFooting: true });
      k.s.box(0.016, 0.03, len, face + n * 0.008, floor + h, c, P.dadoLine, { jitter: 0, noFooting: true });
    }
  }
}

/** A floor of square clay tiles over x0..x1, z0..z1 at height y (the slab itself collides). */
function tileFloor(k: KitT, x0: number, x1: number, z0: number, z1: number, y: number, cell: number, colors: ColorLike[], r: () => number): void {
  k.s.block(x0, y - 0.04, z0, x1, y - 0.005, z1, P.grout, { jitter: 0 });
  const nx = Math.max(1, Math.round((x1 - x0) / cell)), nz = Math.max(1, Math.round((z1 - z0) / cell));
  const cx = (x1 - x0) / nx, cz = (z1 - z0) / nz;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    k.s.box(cx - 0.018, 0.012, cz - 0.018, x0 + (i + 0.5) * cx, y + 0.001, z0 + (j + 0.5) * cz, colors[Math.floor(r() * colors.length)], { jitter: 0.03, noFooting: true });
  }
}

/** A single quad facing down (-Y): seen from below, invisible from above (back-face culled). */
const UNDER = polyPrim([[[-0.5, 0, -0.5], [0.5, 0, -0.5], [0.5, 0, 0.5], [-0.5, 0, 0.5]]]);

/** A lattice window (木窗棂) through a wall along Z (normal ±X) or along X (normal ±Z), seen from both sides. */
function latticeWindow(k: KitT, axis: 'x' | 'z', a: number, c: number, y: number, wdt: number, h: number, thick: number, glow?: number): void {
  const opts = { jitter: 0, noFooting: true };
  const put = (sx: number, sy: number, sz: number, px: number, py: number, pz: number, col: ColorLike) =>
    axis === 'x' ? k.s.box(sx, sy, sz, px, py, pz, col, opts) : k.s.box(sz, sy, sx, pz, py, px, col, opts);
  // the dark opening (glows a little at night) and a timber frame and bars both sides
  if (axis === 'x') k.d.box(wdt, h, thick + 0.01, a, y, c, '#2d3036', { glow: glow ?? GLOW.none, jitter: 0, noFooting: true });
  else k.d.box(thick + 0.01, h, wdt, c, y, a, '#2d3036', { glow: glow ?? GLOW.none, jitter: 0, noFooting: true });
  for (const s of [-1, 1]) {
    const f = c + s * (thick / 2 + 0.01);
    put(wdt + 0.1, 0.05, 0.03, a, y + h / 2 + 0.025, f, P.timber);
    put(wdt + 0.1, 0.05, 0.03, a, y - h / 2 - 0.025, f, P.timber);
    put(0.05, h, 0.03, a - wdt / 2 - 0.025, y, f, P.timber);
    put(0.05, h, 0.03, a + wdt / 2 + 0.025, y, f, P.timber);
    for (let i = 1; i < 4; i++) put(0.022, h, 0.022, a - wdt / 2 + i * wdt / 4, y, f, P.timberDark);
    put(wdt, 0.022, 0.022, a, y, f, P.timberDark);
  }
}

/** 福 on a red diamond, facing +Z at (x, y, z). */
function fu(k: KitT, x: number, y: number, z: number, s = 0.26): void {
  k.s.box(s, s, 0.008, x, y, z, CS.couplet, { rot: [0, 0, Math.PI / 4], jitter: 0, noFooting: true });
  sign(k, '福', s * 0.66, s * 0.66, x, y, z + 0.006, { bg: CS.couplet, fg: CS.coupletInk, font: 'kai', weight: 700 });
}

// ------------------------------------------------------------------ the shell

/** Walls, floors, doors, roofs and roof timber. Returns the yard level and the front edge of the steps (house-local). */
function shell(g: KitT, w: KitT, t: KitT, r: KitT, element: Element): { yard: number; front: number } {
  const wall = CS.plaster;
  // ---- plinth and floors (granite skirt outside, floor slabs inside; all collide)
  g.s.block(-HW - 0.08, -0.9, -D - 0.08, HW + 0.08, 0.08, 0.0, CS.granite, { jitter: 0.01 });
  // the porch floor in the recess and the wings, the sunk sky-well, the raised hall row
  for (const s of [-1, 1]) g.c.block(s < 0 ? -HW : WX, -0.9, ROW, s < 0 ? -WX : HW, FW, 0);
  g.c.block(-WX, -0.9, -R - T, WX, FW, 0);
  g.c.block(-WX, -0.9, ROW, WX, FT, -R - T);
  g.c.block(-HW, -0.9, -D, HW, FH, ROW);
  g.s.block(-WX + 0.01, FW - 0.06, -R - 0.02, WX - 0.01, FW, 0, CS.granite, { jitter: 0, noFooting: true });
  // front steps down to the yard: as many as the slope needs
  const yard = PL === SMALL ? Math.min(0, g.groundY(0, 0.45)) : -0.3; // the yard under the steps, relative to the base
  const drop = FW - yard;
  const steps = Math.max(1, Math.ceil(drop / 0.16));
  for (let i = 1; i <= steps; i++) {
    const top = FW - drop * i / (steps + 1) + 0.02;
    const z0 = (i - 1) * 0.26, z1 = i * 0.26;
    g.s.block(-DW / 2 - 0.35 - i * 0.05, -0.9, z0 - 0.02, DW / 2 + 0.35 + i * 0.05, top, z1, i % 2 ? CS.granite : '#c4bfb1', { jitter: 0.01 });
    g.c.block(-DW / 2 - 0.35 - i * 0.05, -0.9, z0 - 0.02, DW / 2 + 0.35 + i * 0.05, top, z1);
  }

  // ---- outer walls: back, sides (hall row taller), wing fronts (gable ends)
  const back = -D;
  wallRun(w, 'x', -HW, HW, back, back + T, 0, HH, wall);
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -HW : HW - T, x1 = x0 + T;
    wallRun(w, 'z', back + T, ROW, x0, x1, 0, HH, wall);
    wallRun(w, 'z', ROW, -T, x0, x1, 0, WH, wall);
    // granite skirt outside
    g.s.box(0.02, 0.42, D, s * (HW + 0.01), 0.21, -D / 2, CS.granite, { jitter: 0 });
    // the hall's five-element gable end, and the wing's facing the yard
    gableEnd(w.at(s * (HW + 0.02), 0, HALL_Z, s * Math.PI / 2), element, HALL_D + 0.3, HH, HALL_RISE, 0.1, 0, 0, wall);
    const cx = s * (HW + WX) / 2, wing = HW - WX;
    gableEnd(w, element, wing + 0.24, WH, WING_RISE, T, cx, -T / 2, wall);
    w.c.block(cx - wing / 2, 0, -T, cx + wing / 2, WH, 0);
    g.s.box(wing + 0.02, 0.42, 0.02, cx, 0.21, 0.01, CS.granite, { jitter: 0 });
    // the small window high in the gable end, a carved granite grille; the mosaic flower at the gable top
    decal(g.s, 'stone-window', 0.42, 0.42, cx, WH * 0.72, 0.014);
    decal(g.s, 'gable-qianci', wing * 0.66, wing * 0.44, cx, WH + 0.1, 0.016);
    // the same window from inside: a deep sill and a timber frame
    g.d.box(0.3, 0.3, 0.02, cx, WH * 0.72, -T - 0.005, '#3a4048', { glow: GLOW.windows, jitter: 0, noFooting: true });
    g.s.frame(0.4, 0.4, 0.03, 0.05, cx, WH * 0.72, -T - 0.01, P.timber);
    // back windows of the bedrooms: small, high, grilled
    const bx = s * (HW + WX) / 2;
    g.d.box(0.32, 0.3, 0.02, bx, HH * 0.7, back - 0.01, CS.window, { glow: GLOW.windows, jitter: 0, noFooting: true });
    g.s.frame(0.4, 0.38, 0.04, 0.05, bx, HH * 0.7, back - 0.01, CS.granite);
    g.d.box(0.32, 0.3, 0.02, bx, HH * 0.7, back + T + 0.005, '#3a4048', { glow: GLOW.windows, jitter: 0, noFooting: true });
    g.s.frame(0.42, 0.4, 0.03, 0.05, bx, HH * 0.7, back + T + 0.01, P.timber);
    for (let i = 0; i < 4; i++) g.s.box(0.022, 0.3, 0.022, bx - 0.12 + i * 0.08, HH * 0.7, back + T + 0.02, P.timberDark, { jitter: 0, noFooting: true });
  }
  g.s.box(PL.w + 0.02, 0.42, 0.02, 0, 0.21, back - 0.01, CS.granite, { jitter: 0 });
  g.s.box(PL.w + 0.01, 0.22, 0.02, 0, 0.56, back - 0.015, '#c9c0ac', { jitter: 0 });

  // ---- the door wall in the recess, with the big door
  const dz0 = -R - T, dz1 = -R;
  wallRun(w, 'x', -WX + IT / 2, WX - IT / 2, dz0, dz1, 0, DOORWALL, wall, [{ a: -DW / 2, b: DW / 2, y0: FW, y1: FW + DH }]);
  g.s.box(WX * 2 - IT, 0.42, 0.02, 0, 0.21, dz1 + 0.01, CS.granite, { jitter: 0 });
  // granite door frame, threshold, the carved gold panel and the little roof over the recess
  g.s.frame(DW + 0.24, DH + 0.14, 0.1, 0.12, 0, FW + (DH + 0.14) / 2 - 0.07, dz1 + 0.03, CS.granite);
  g.s.box(DW, 0.05, T + 0.04, 0, FW + 0.025, (dz0 + dz1) / 2, CS.granite, { jitter: 0, noFooting: true });
  goldPanel(g, (WX * 2 - IT) * 0.7, 0.3, 0, FW + DH + 0.42, dz1 + 0.04);
  // 门肚: the painted band above the gold panel, under the little roof
  {
    const y0 = FW + DH + 0.6, fh = Math.min(0.3, DOORWALL - 0.14 - y0);
    if (fh > 0.14) {
      const n = Math.max(1, Math.floor((WX * 2 - IT - 0.2) / (fh * 3)));
      for (let i = 0; i < n; i++) decal(g.s, 'eave-frieze', fh * 3, fh, (i - (n - 1) / 2) * fh * 3, y0 + fh / 2, dz1 + 0.012);
    }
  }
  r.s.box(WX * 2 + 0.3, 0.08, 0.6, 0, DOORWALL - 0.02, dz1 + 0.18, CS.tileDark, { rot: [0.25, 0, 0], jitter: 0 });
  for (let i = 0; i < 8; i++) r.s.box(0.05, 0.05, 0.6, -WX - 0.1 + (i + 0.5) * (WX * 2 + 0.2) / 8, DOORWALL + 0.02, dz1 + 0.18, CS.tileRib, { rot: [0.25, 0, 0], jitter: 0 });
  couplets(g, 0, dz1 + 0.05, DW + 0.24, FW + DH + 0.1, 0);
  for (const s of [-1, 1]) lantern(g, s * (DW / 2 + 0.42), DOORWALL - 0.08, dz1 + 0.3, 0.14);
  // the door leaves stand open, folded back against the inside of the door wall
  for (const s of [-1, 1]) {
    const lx = s * (DW / 2 + 0.03), lz = dz0 - DW / 4 - 0.01;
    g.s.box(0.05, DH - 0.02, DW / 2 - 0.02, lx, FW + DH / 2, lz, CS.doorRed, { jitter: 0, noFooting: true });
    g.s.box(0.012, DH * 0.42, DW * 0.3, lx + s * 0.03, FW + DH * 0.56, lz, shade(CS.doorRed, -0.2), { jitter: 0, noFooting: true });
    g.s.box(0.014, DH * 0.2, DW * 0.26, lx + s * 0.037, FW + DH * 0.54, lz, CS.gold, { jitter: 0, noFooting: true });
    g.d.ball(0.035, lx + s * 0.04, FW + DH * 0.5, lz + DW / 4 - 0.07, CS.goldBright, { detail: 0, jitter: 0 });
  }
  // the inside of the door wall: the heaven-and-earth censer on a little shelf (天地父母), red paper behind
  const shelfX = -WX * 0.82;
  g.s.box(0.28, 0.42, 0.006, shelfX, 1.62, dz0 - 0.004, CS.couplet, { jitter: 0, noFooting: true });
  sign(g.at(0, 0, dz0 - 0.008, Math.PI), '天地父母', 0.08, 0.36, -shelfX, 1.64, 0, { bg: CS.couplet, fg: CS.coupletInk, font: 'kai', vertical: true, weight: 700 });
  g.s.box(0.3, 0.03, 0.16, shelfX, 1.32, dz0 - 0.08, P.timber, { jitter: 0, noFooting: true });
  g.s.cyl(0.06, 0.08, shelfX, 1.335, dz0 - 0.09, '#c9a43e', { seg: 8, rTop: 0.07, noFooting: true });
  for (let i = 0; i < 3; i++) {
    g.s.rod(shelfX - 0.02 + i * 0.02, 1.4, dz0 - 0.09, shelfX - 0.03 + i * 0.03, 1.56, dz0 - 0.09, 0.004, '#b0563a', { seg: 3, jitter: 0, noFooting: true });
    g.d.box(0.012, 0.016, 0.012, shelfX - 0.03 + i * 0.03, 1.565, dz0 - 0.09, '#ff7a3a', { glow: GLOW.temple, jitter: 0, noFooting: true });
  }

  // ---- inner walls: wing walls along the sky-well (doors and windows), cross walls, hall partitions
  for (const s of [-1, 1]) {
    const x0 = s * WX - IT / 2, x1 = s * WX + IT / 2;
    // recess side (alcove) and sky-well side: the room door near the front, a lattice window near the back
    wallRun(w, 'z', ROW + IT / 2, 0, x0, x1, 0, WH, wall, [
      { a: PL.wingDoor[0], b: PL.wingDoor[1], y0: FW, y1: FW + PL.doorH - 0.03 },
    ]);
    g.s.box(0.06, 1.2, R * 0.8, s * (WX - IT / 2 - 0.03), 0.95, -R / 2, CS.granite, { jitter: 0, noFooting: true });
    latticeWindow(g, 'z', (PL.wingDoor[0] + ROW) / 2, s * WX, FW + 1.45 * PL.orn, 0.55 * PL.orn, 0.5 * PL.orn, IT, GLOW.windows);
    // the door frame into the wing room, with a 福 on the lintel side facing the sky-well
    const [wd0, wd1] = PL.wingDoor, wdm = (wd0 + wd1) / 2;
    for (const z of PL.wingDoor) g.s.box(IT + 0.03, PL.doorH - 0.01, 0.05, s * WX, FW + (PL.doorH - 0.01) / 2, z + (z === wd0 ? 0.025 : -0.025), P.timber, { jitter: 0, noFooting: true });
    g.s.box(IT + 0.03, 0.06, wd1 - wd0 + 0.05, s * WX, FW + PL.doorH, wdm, P.timber, { jitter: 0, noFooting: true });
    fu(g.at(s * (WX - s * (IT / 2 + 0.01)), 0, wdm, -s * Math.PI / 2), 0, FW + PL.doorH + 0.25, 0, 0.2 * PL.orn);
    // cross wall between wing room and bedroom (full hall-row height)
    const ox0 = s < 0 ? -HW + T : WX + IT / 2, ox1 = s < 0 ? -WX - IT / 2 : HW - T;
    wallRun(w, 'x', ox0, ox1, ROW - IT / 2, ROW + IT / 2, 0, HH, wall);
    // hall partition with the bedroom door
    wallRun(w, 'z', -D + T, ROW - IT / 2, x0, x1, 0, HH, wall, [{ a: BED_DOOR[0], b: BED_DOOR[1], y0: FH, y1: FH + PL.doorH }]);
    for (const z of BED_DOOR) g.s.box(IT + 0.03, PL.doorH + 0.02, 0.05, s * WX, FH + (PL.doorH + 0.02) / 2, z + (z === BED_DOOR[0] ? 0.025 : -0.025), P.timber, { jitter: 0, noFooting: true });
    g.s.box(IT + 0.03, 0.06, BED_DOOR[1] - BED_DOOR[0] + 0.1, s * WX, FH + PL.doorH + 0.03, BED_MID, P.timber, { jitter: 0, noFooting: true });
    // a cotton door curtain half drawn in the bedroom door
    g.f.box(0.012, PL.doorH * 0.6, (BED_DOOR[1] - BED_DOOR[0]) * 0.5, s * (WX + IT / 2 + 0.02), FH + PL.doorH * 0.68, BED_DOOR[0] + (BED_DOOR[1] - BED_DOOR[0]) * 0.27, s < 0 ? '#d9cfae' : '#b9cbd9', { sway: 0.15, swayHeight: 2.0, jitter: 0 });
    fu(g.at(s * (WX - IT / 2 - 0.01), 0, BED_MID, -s * Math.PI / 2), 0, FH + PL.doorH + 0.27, 0, 0.2 * PL.orn);
  }

  // ---- inside faces: lime-washed walls with a painted dado
  // hall
  dado(g, 'x', -WX + IT / 2, WX - IT / 2, -D + T, 1, FH);
  for (const s of [-1, 1]) dado(g, 'z', -D + T, ROW, s * (WX - IT / 2), -s, FH, [[BED_DOOR[0], BED_DOOR[1]]]);
  // bedrooms
  for (const s of [-1, 1]) {
    const xa = s < 0 ? -HW + T : WX + IT / 2, xb = s < 0 ? -WX - IT / 2 : HW - T;
    dado(g, 'x', xa, xb, -D + T, 1, FH);
    dado(g, 'x', xa, xb, ROW - IT / 2, -1, FH);
    dado(g, 'z', -D + T, ROW - IT / 2, s * (HW - T), -s, FH);
  }

  // ---- floors: red clay tiles in the hall and bedrooms, granite in the sky-well, cement and earth in the wings
  const rr = mulberry32(19);
  tileFloor(g, -WX + IT / 2, WX - IT / 2, -D + T, ROW, FH, 0.3, [P.tileA, P.tileB, P.tileC, P.tileA], rr);
  for (const s of [-1, 1]) {
    const xa = s < 0 ? -HW + T : WX + IT / 2, xb = s < 0 ? -WX - IT / 2 : HW - T;
    g.s.block(xa, FH - 0.03, -D + T, xb, FH, ROW - IT / 2, P.tileB, { jitter: 0, noFooting: true });
    for (let i = 1; i < 5; i++) g.s.box(xb - xa, 0.004, 0.012, (xa + xb) / 2, FH + 0.002, -D + T + i * (ROW - IT / 2 + D - T) / 5, P.grout, { jitter: 0, noFooting: true });
    for (let i = 1; i < 3; i++) g.s.box(0.012, 0.004, ROW - IT / 2 + D - T, xa + i * (xb - xa) / 3, FH + 0.002, (-D + T + ROW - IT / 2) / 2, P.grout, { jitter: 0, noFooting: true });
    g.s.block(xa, FW - 0.03, ROW + IT / 2, xb, FW, -T, s < 0 ? P.earth : P.cement, { jitter: 0, noFooting: true });
  }
  // the sky-well: big granite slabs, a raised curb, the step up to the hall
  const nsx = Math.round(4 * PL.orn), nsz = Math.round(3 * PL.orn);
  for (let i = 0; i < nsx; i++) for (let j = 0; j < nsz; j++) {
    const sx = (WX * 2 - IT - 0.24) / nsx, sz = (ROW - (-R - T) + 0.0 - 0.24) / nsz;
    g.s.box(sx - 0.02, 0.02, Math.abs(sz) - 0.02, -WX + IT / 2 + 0.12 + (i + 0.5) * sx, FT, -R - T - 0.12 + (j + 0.5) * sz, (i + j) % 2 ? CS.granite : '#c4bfb1', { jitter: 0.02, noFooting: true });
  }
  for (const s of [-1, 1]) g.s.block(s * (WX - IT / 2) - (s > 0 ? 0.12 : 0), FT, ROW, s * (WX - IT / 2) + (s < 0 ? 0.12 : 0), FW, -R - T, CS.graniteDark, { jitter: 0, noFooting: true });
  g.s.block(-WX + IT / 2, FT, -R - T - 0.12, WX - IT / 2, FW, -R - T, CS.graniteDark, { jitter: 0, noFooting: true });
  g.s.block(-WX + IT / 2, FT, ROW, WX - IT / 2, FH - 0.09, ROW + 0.18, CS.granite, { jitter: 0, noFooting: true });
  g.s.block(-WX + IT / 2, 0, ROW - 0.03, WX - IT / 2, FH - 0.01, ROW, CS.graniteDark, { jitter: 0, noFooting: true });
  g.c.block(-WX + IT / 2, FT, ROW, WX - IT / 2, FH - 0.1, ROW + 0.18);

  // ---- the hall front: open on the sky-well under a carved beam, two red lanterns
  // (beam and carved board are timber: they open up when they come between the camera and you)
  const bw = WX * 2 - IT;
  t.s.box(bw, 0.16, 0.14, 0, HH - 0.08, ROW, P.timber, { jitter: 0, noFooting: true });
  t.s.box(bw - 0.2, 0.26, 0.04, 0, HH - 0.32, ROW + 0.05, CS.lacquer, { jitter: 0, noFooting: true });
  t.s.frame(bw - 0.2, 0.26, 0.05, 0.035, 0, HH - 0.32, ROW + 0.055, CS.gold);
  for (let i = 0; i < 7; i++) t.s.box(0.16, 0.08 + (i % 2) * 0.04, 0.02, -bw / 2 + 0.25 + i * (bw - 0.5) / 6, HH - 0.32, ROW + 0.075, i % 3 ? CS.gold : CS.goldBright, { rot: [0, 0, (i % 2 ? 1 : -1) * 0.3], jitter: 0, noFooting: true });
  for (const s of [-1, 1]) {
    g.s.cyl(0.07 * PL.orn, HH - FH, s * (WX - IT / 2 - 0.09 * PL.orn), FH, ROW + 0.05, P.lacquer, { seg: 8, noFooting: true });
    g.s.cyl(0.1 * PL.orn, 0.08, s * (WX - IT / 2 - 0.09 * PL.orn), FH, ROW + 0.05, CS.granite, { seg: 8, noFooting: true });
    lantern(g, s * WX * 0.56, HH - 0.48 * PL.orn, ROW + 0.1, 0.13 * PL.orn, 0.08 * PL.orn);
  }
  // spring couplets on the hall columns
  for (const s of [-1, 1]) {
    const cx = s * (WX - IT / 2 - 0.09 * PL.orn), o = PL.orn;
    g.s.box(0.14 * o, 1.1 * o, 0.01, cx, FH + 1.3 * o, ROW + 0.055 + 0.07 * o, CS.couplet, { jitter: 0, noFooting: true });
    sign(g, s < 0 ? '春满人间百花吐' : '福临门第喜事多', 0.12 * o, 1.06 * o, cx, FH + 1.3 * o, ROW + 0.061 + 0.07 * o, { bg: CS.couplet, fg: CS.coupletInk, font: 'kai', vertical: true, weight: 700 });
  }

  // ---- roofs (dissolve indoors) with the timber and tile undersides that stay
  tiledRoof(r, PL.w, HALL_D, HH, HALL_RISE, 0, HALL_Z, { mosaic: 2, ribStep: 0.16 });
  for (const s of [-1, 1]) tiledRoof(r, HW - WX, -ROW, WH, WING_RISE, s * (HW + WX) / 2, ROW / 2, { ridge: 'z', mosaic: 1, overhang: 0.16, ribStep: 0.16 });
  // roof volumes keep the outdoor camera out of the attic
  g.c.block(-HW, HH, -D, HW, HH + HALL_RISE * 0.8, ROW);
  for (const s of [-1, 1]) g.c.block(s < 0 ? -HW : WX, WH, ROW, s < 0 ? -WX : HW, WH + WING_RISE * 0.7, 0);

  // hall row timber: ridge beam, purlins, rafters, trusses on the partitions; the tile underside
  const slope = Math.atan2(HALL_RISE, HALL_D / 2), slab = Math.hypot(HALL_D / 2, HALL_RISE);
  const inner = PL.w - 2 * T;
  t.s.barrelX(0.075, inner, 0, HH + HALL_RISE - 0.14, HALL_Z, P.timberDark, { seg: 8 });
  t.d.box(0.4, 0.12, 0.02, 0, HH + HALL_RISE - 0.26, HALL_Z, CS.couplet, { jitter: 0, noFooting: true });
  for (const s of [-1, 1]) {
    for (const f of [0.36, 0.72]) t.s.barrelX(0.045, inner, 0, HH + HALL_RISE * (1 - f) - 0.13, HALL_Z + s * HALL_D / 2 * f, P.timber, { seg: 6 });
    // the underside of the tiles and the rafters (桷) on it: faces turned down, so they show
    // from the rooms below and vanish from the camera above
    t.s.shape(UNDER, inner, 1, slab, 0, HH + HALL_RISE / 2 - 0.09, HALL_Z + s * HALL_D / 4, P.underside, { rot: [s * slope, 0, 0], jitter: 0 });
    for (let i = 0; i < 16; i++) t.s.shape(UNDER, 0.05, 1, slab - 0.05, -inner / 2 + (i + 0.5) * inner / 16, HH + HALL_RISE / 2 - 0.1, HALL_Z + s * HALL_D / 4, P.rafter, { rot: [s * slope, 0, 0], jitter: 0 });
  }
  for (const s of [-1, 1]) {
    const x = s * WX;
    t.s.box(0.1, 0.14, HALL_D - T, x, HH + 0.04, HALL_Z + T / 2, P.timberDark, { jitter: 0, noFooting: true });
    t.s.box(0.08, HALL_RISE - 0.2, 0.08, x, HH + 0.1 + (HALL_RISE - 0.2) / 2, HALL_Z, P.timber, { jitter: 0, noFooting: true });
    for (const side of [-1, 1]) t.s.rod(x, HH + 0.1, HALL_Z + side * (HALL_D / 2 - 0.3), x, HH + HALL_RISE * 0.55, HALL_Z + side * 0.25, 0.03, P.timber, { seg: 4, jitter: 0, noFooting: true });
  }
  // wing timber and undersides (ridges along Z)
  const wslope = Math.atan2(WING_RISE, (HW - WX) / 2), wslab = Math.hypot((HW - WX) / 2, WING_RISE);
  for (const s of [-1, 1]) {
    const cx = s * (HW + WX) / 2, len = -ROW - T;
    t.s.barrelZ(0.055, len, cx, WH + WING_RISE - 0.12, ROW / 2 - T / 2, P.timberDark, { seg: 6 });
    for (const side of [-1, 1]) {
      t.s.barrelZ(0.04, len, cx + side * (HW - WX) / 4, WH + WING_RISE / 2 - 0.1, ROW / 2 - T / 2, P.timber, { seg: 6 });
      t.s.shape(UNDER, wslab, 1, len, cx + side * (HW - WX) / 4, WH + WING_RISE / 2 - 0.08, ROW / 2 - T / 2, P.underside, { rot: [0, 0, -side * wslope], jitter: 0 });
      for (let i = 0; i < 8; i++) t.s.shape(UNDER, wslab - 0.04, 1, 0.05, cx + side * (HW - WX) / 4, WH + WING_RISE / 2 - 0.09, -T - (i + 0.5) * len / 8, P.rafter, { rot: [0, 0, -side * wslope], jitter: 0 });
    }
  }
  return { yard, front: steps * 0.26 };
}

// ------------------------------------------------------------------ the sky-well

function courtyard(g: KitT, r: () => number): void {
  const zf = WELL_F - 0.12;      // front curb
  const zb = WELL_B, wide = WI / 1.04;
  // (the front of the sky-well stays clear: the wing-room doors open there)
  // the big water jar on the kitchen side, a gourd ladle on its lid
  const jar = g.at(-WI + 0.38, FT, zb + 0.88);
  jar.s.cyl(0.24, 0.5, 0, 0, 0, '#5a4636', { seg: 10, rTop: 0.28 });
  jar.s.cyl(0.29, 0.04, 0, 0.5, 0, VP.wood, { seg: 10 });
  jar.s.ball(0.07, 0.08, 0.6, 0.02, '#d9b86a', { detail: 0, scale: [1, 0.6, 1.2], jitter: 0 });
  jar.s.rod(0.1, 0.58, -0.05, 0.22, 0.6, -0.16, 0.012, '#b8963e', { seg: 3, jitter: 0, noFooting: true });
  jar.c.cyl(0.28, 0.56, 0, 0, 0, undefined, { seg: 8 });
  // the aluminium basin on a low stool with a washboard
  const wash = g.at(-WI + 0.5, FT, zb + 0.32);
  wash.s.box(0.3, 0.2, 0.26, 0, 0.1, 0, '#c94f5a', { jitter: 0 });
  wash.s.cyl(0.2, 0.08, 0, 0.2, 0, '#c4c8cc', { seg: 10, rTop: 0.24, noFooting: true });
  wash.s.cyl(0.21, 0.01, 0, 0.262, 0, '#7fa6b8', { seg: 10, noFooting: true });
  wash.s.box(0.18, 0.36, 0.03, 0.2, 0.2, -0.12, '#c9a46a', { rot: [0.25, 0, -0.35], jitter: 0, noFooting: true });
  // pot plants along the far corner and the hall step: orchid, aloe, a jasmine, a rubber plant
  const pots: [number, number, 'tall' | 'aloe' | 'bush' | 'orchid'][] = [[WI - 0.18, zb + 0.22, 'tall'], [-WI + 0.14, zb + 0.18, 'orchid'], [WI - 0.14, zb + 1.02, 'aloe']];
  // the full-size sky-well has room for granny's whole row of pots along the east side
  if (PL !== SMALL) pots.push([WI - 0.16, zb + 1.5, 'bush'], [WI - 0.16, zb + 1.95, 'orchid'], [WI - 0.18, zb + 2.45, 'tall'], [-WI + 0.16, zb + 1.6, 'bush']);
  for (const [x, z, kind] of pots) {
    const p = g.at(x, FT, z);
    const big = kind === 'tall';
    p.s.cyl(big ? 0.15 : 0.11, big ? 0.24 : 0.16, 0, 0, 0, kind === 'orchid' ? '#2f6f9e' : '#9a5a3a', { seg: 8, rTop: big ? 0.17 : 0.13 });
    p.s.cyl(big ? 0.15 : 0.11, 0.02, 0, big ? 0.214 : 0.134, 0, '#5a4030', { seg: 8, noFooting: true });
    const top = big ? 0.24 : 0.16;
    if (kind === 'tall') {
      p.s.rod(0, top, 0, 0.02, top + 0.7, 0, 0.02, '#6b5a3a', { seg: 4, jitter: 0, noFooting: true });
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4 + r();
        p.f.box(0.22, 0.02, 0.12, Math.cos(a) * 0.12, top + 0.3 + i * 0.07, Math.sin(a) * 0.12, i % 2 ? '#2f5f35' : '#3f7a45', { rot: [0, -a, -0.35], sway: 0.25, swayHeight: 1.0, jitter: 0.05 });
      }
    } else if (kind === 'aloe') {
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * Math.PI * 2;
        p.f.blade(0.06, 0.32, Math.cos(a) * 0.03, top, Math.sin(a) * 0.03, '#6f9a6a', { rot: [Math.cos(a) * 0.5, -a, Math.sin(a) * 0.5], sway: 0.1, swayHeight: 0.5, jitter: 0.05 });
      }
    } else if (kind === 'orchid') {
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2 + r();
        p.f.blade(0.035, 0.36, Math.cos(a) * 0.02, top, Math.sin(a) * 0.02, '#3f6a3a', { rot: [Math.cos(a) * 0.6, -a, Math.sin(a) * 0.6], sway: 0.2, swayHeight: 0.5, jitter: 0.05 });
      }
      p.s.rod(0, top, 0, 0.06, top + 0.42, 0, 0.006, '#3f6a3a', { seg: 3, jitter: 0, noFooting: true });
      for (let i = 0; i < 3; i++) p.d.ball(0.025, 0.04 + i * 0.012, top + 0.34 + i * 0.03, 0, '#f2e6f0', { detail: 0, jitter: 0 });
    } else {
      p.f.ball(0.15, 0, top + 0.13, 0, '#4f7a45', { detail: 1, sway: 0.15, swayHeight: 0.6, scale: [1, 0.8, 1] });
      for (let i = 0; i < 4; i++) p.d.ball(0.025, Math.cos(i * 1.7) * 0.11, top + 0.18 + (i % 2) * 0.05, Math.sin(i * 1.7) * 0.11, '#f8f6ee', { detail: 0, jitter: 0 });
    }
    p.c.cyl(0.14, 0.4, 0, 0, 0, undefined, { seg: 6 });
  }
  // granny's rattan chair in the sky-well, by the step up to the hall
  rattanChair(g.at(WI - 0.42 * wide, FT, zb + 0.6, -Math.PI / 2 - 0.35));
  // the drain in the front corner: a granite slab with a coin-shaped grate
  const dx = WI - 0.22;
  g.s.box(0.2, 0.012, 0.2, dx, FT + 0.012, zf - 0.08, CS.graniteDark, { jitter: 0, noFooting: true });
  g.s.cyl(0.06, 0.006, dx, FT + 0.018, zf - 0.08, '#2f3533', { seg: 10, noFooting: true });
  g.s.box(0.035, 0.008, 0.035, dx, FT + 0.024, zf - 0.08, CS.graniteDark, { jitter: 0, noFooting: true });
  // washing on a bamboo pole across the sky-well, resting on two hooks
  const poleY = FW + 1.95 * Math.sqrt(PL.orn), poleZ = WELL_F - (WELL_F - WELL_B) * 0.32;
  g.s.rod(-WX + IT / 2, poleY, poleZ, WX - IT / 2, poleY + 0.04, poleZ, 0.022, VP.bamboo, { seg: 5, jitter: 0, noFooting: true });
  const clothes: [number, number, number, ColorLike][] = [[-0.68, 0.36, 0.5, '#3c6fb4'], [-0.22, 0.42, 0.62, '#f2efe6'], [0.2, 0.3, 0.42, '#c94f5a'], [0.55, 0.26, 0.55, '#7a9a5a']];
  for (const [x, wdt, h, col] of clothes) g.f.box(wdt, h, 0.015, x * wide, poleY - h / 2 - 0.02, poleZ, col, { sway: 0.5, swayHeight: poleY, jitter: 0 });
  // a pair of small shorts and plastic sandals by the step
  g.f.box(0.18, 0.2, 0.012, 0.86 * wide, poleY - 0.12, poleZ, '#2f4f8a', { sway: 0.5, swayHeight: poleY, jitter: 0 });
  for (const [x, z] of [[-0.15, ROW + 0.32], [-0.05, ROW + 0.34]]) g.s.box(0.07, 0.02, 0.17, x, FT + 0.01, z, '#3f7fb8', { rot: [0, 0.2, 0], jitter: 0, noFooting: true });
  if (PL !== SMALL) wellExtras(g, r);
}

/** The full-size sky-well: a stone washing slab and a bucket by the jar, a low bamboo stool and a basin of
 * soaking greens, a bicycle-tyre planter of scallions, drying radish on a round tray in the sun, a broom. */
function wellExtras(g: KitT, r: () => number): void {
  const zb = WELL_B;
  // the stone washing slab (洗衫石) against the west wing wall, an aluminium bucket beside it
  const slab = g.at(-WI + 0.3, FT, zb + 1.75);
  slab.s.box(0.5, 0.36, 0.7, 0, 0.18, 0, CS.granite, { jitter: 0.01 });
  slab.s.box(0.46, 0.03, 0.62, 0.02, 0.37, 0, '#b8b3a6', { rot: [0, 0, 0.12], jitter: 0, noFooting: true });
  for (let i = 0; i < 5; i++) slab.s.box(0.4, 0.006, 0.02, 0.02, 0.39, -0.24 + i * 0.12, '#9a958a', { rot: [0, 0, 0.12], jitter: 0, noFooting: true });
  slab.c.box(0.5, 0.4, 0.7, 0, 0.2, 0);
  const bucket = g.at(-WI + 0.75, FT, zb + 2.25);
  bucket.s.cyl(0.14, 0.3, 0, 0, 0, '#c4c8cc', { seg: 10, rTop: 0.17 });
  bucket.s.cyl(0.155, 0.01, 0, 0.29, 0, '#7fa6b8', { seg: 10, noFooting: true });
  bucket.s.rod(-0.16, 0.3, 0, 0.16, 0.3, 0, 0.006, '#9aa0a6', { seg: 3, jitter: 0, noFooting: true });
  bucket.c.cyl(0.17, 0.32, 0, 0, 0, undefined, { seg: 6 });
  // a low bamboo stool and a red plastic basin of greens soaking, in the middle of the well
  bambooChair(g.at(-0.55, FT, zb + 2.45, 0.4), 0.24);
  const basin = g.at(-0.05, FT, zb + 2.35);
  basin.s.cyl(0.26, 0.14, 0, 0, 0, '#c8402f', { seg: 12, rTop: 0.3 });
  basin.s.cyl(0.27, 0.01, 0, 0.12, 0, '#7fa6b8', { seg: 12, noFooting: true });
  for (let i = 0; i < 6; i++) basin.f.box(0.16, 0.02, 0.07, Math.cos(i * 1.1) * 0.12, 0.14, Math.sin(i * 1.1) * 0.12, i % 2 ? '#4f8a3f' : '#6fa04f', { rot: [0, i * 1.1, 0.2], jitter: 0.05 });
  basin.c.cyl(0.3, 0.16, 0, 0, 0, undefined, { seg: 8 });
  // scallions and chillies grown in old tyres and a cracked wok
  for (const [x, z] of [[WI - 0.2, zb + 2.9], [WI - 0.62, zb + 3.15]] as const) {
    const t = g.at(x, FT, z);
    t.s.cyl(0.2, 0.12, 0, 0, 0, '#2a2a2c', { seg: 12, caps: 'none' });
    t.s.cyl(0.17, 0.1, 0, 0.0, 0, '#6b5038', { seg: 10, noFooting: true });
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7 + r();
      t.f.blade(0.025, 0.28 + r() * 0.12, Math.cos(a) * 0.1, 0.1, Math.sin(a) * 0.1, '#5f9a4a', { rot: [Math.cos(a) * 0.25, -a, Math.sin(a) * 0.25], sway: 0.15, swayHeight: 0.5, jitter: 0.05 });
    }
    t.c.cyl(0.2, 0.2, 0, 0, 0, undefined, { seg: 6 });
  }
  // radish strips drying on a round bamboo tray set on two stools in the sun
  const tray = g.at(0.65, FT, zb + 1.2);
  for (const sx of [-0.2, 0.2]) {
    tray.s.box(0.14, 0.32, 0.14, sx, 0.16, 0, VP.wood, { jitter: 0.02 });
  }
  tray.s.cyl(0.4, 0.02, 0, 0.33, 0, VP.bamboo, { seg: 16, noFooting: true });
  for (let i = 0; i < 16; i++) tray.s.box(0.12, 0.01, 0.03, Math.cos(i * 2.3) * (0.08 + (i % 4) * 0.07), 0.35, Math.sin(i * 2.3) * (0.08 + (i % 4) * 0.07), '#e8d6a8', { rot: [0, i * 1.3, 0], jitter: 0.04, noFooting: true });
  tray.c.cyl(0.4, 0.36, 0, 0, 0, undefined, { seg: 8 });
}

// ------------------------------------------------------------------ the hall

function hall(g: KitT, r: () => number): void {
  const backFace = -D + T;
  const h = g.at(0, FH, 0);
  // ---- the ancestral altar: a long lacquered table against the back wall, the shrine on it
  const at = h.at(0, 0, backFace + 0.2);
  const tw = PL.altar, th = 0.75;
  /** The wall of the full-size hall is taller: its boards and couplets hang higher. */
  const lift = (HH - FH - 2.45) * 0.55;
  at.s.box(tw, 0.06, 0.38, 0, th, 0, P.lacquerDark, { jitter: 0 });
  at.s.box(tw + 0.12, 0.04, 0.4, 0, th + 0.04, 0, P.lacquer, { jitter: 0 });
  for (const s of [-1, 1]) {
    at.s.box(0.06, th, 0.32, s * (tw / 2 - 0.08), th / 2, 0, P.lacquerDark, { jitter: 0 });
    // the upturned scroll ends of the altar table
    at.s.box(0.1, 0.06, 0.4, s * (tw / 2 + 0.08), th + 0.08, 0, P.lacquer, { rot: [0, 0, s * 0.5], jitter: 0, noFooting: true });
  }
  at.s.box(tw - 0.2, 0.16, 0.02, 0, th - 0.1, 0.18, P.gold, { jitter: 0, noFooting: true });
  at.c.box(tw + 0.1, th + 0.1, 0.4, 0, (th + 0.1) / 2, 0);
  // the shrine (神龛): a red-and-gold cabinet with a dark niche; the ancestors' tablets inside
  const sh = at.at(0, th + 0.06, -0.04);
  const sw = 0.92 * (PL.altar / 1.55), shh = 0.7 * Math.sqrt(PL.orn), sd = 0.28 * PL.orn;
  sh.s.box(sw, 0.06, sd, 0, 0.03, 0, P.lacquer, { jitter: 0, noFooting: true });
  sh.s.box(sw, shh, 0.03, 0, shh / 2, -sd / 2 + 0.018, P.lacquerDark, { jitter: 0, noFooting: true });
  for (const s of [-1, 1]) sh.s.box(0.08, shh, sd, s * (sw / 2 - 0.04), shh / 2, 0, P.lacquer, { jitter: 0, noFooting: true });
  sh.s.box(sw + 0.1, 0.1, sd + 0.04, 0, shh + 0.05, 0.01, P.lacquer, { jitter: 0, noFooting: true });
  sh.s.box(sw + 0.18, 0.05, sd + 0.08, 0, shh + 0.12, 0.01, P.gold, { jitter: 0, noFooting: true });
  sh.s.frame(sw - 0.04, shh - 0.02, 0.03, 0.05, 0, shh / 2 + 0.02, sd / 2 - 0.01, P.gold);
  goldPanel(sh, sw - 0.1, 0.13, 0, shh - 0.06, sd / 2 + 0.005);
  // tablets: plain red boards with gold edges and caps, on little stepped bases
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.24, big = i === 1;
    const tH = big ? 0.42 : 0.36;
    sh.s.box(0.15, 0.05, 0.08, x, 0.085, -0.03, P.lacquerDark, { jitter: 0, noFooting: true });
    sh.s.box(0.11, tH, 0.025, x, 0.11 + tH / 2, -0.03, '#b8392a', { jitter: 0, noFooting: true });
    sh.s.frame(0.11, tH, 0.03, 0.012, x, 0.11 + tH / 2, -0.025, P.goldBright);
    sh.s.box(0.13, 0.04, 0.04, x, 0.11 + tH + 0.02, -0.03, P.gold, { jitter: 0, noFooting: true });
    sh.s.box(0.025, tH * 0.7, 0.004, x, 0.11 + tH * 0.5, -0.016, P.goldBright, { jitter: 0, noFooting: true });
  }
  // on the altar table: the censer with incense, red electric candle lamps, oranges, tea cups
  const top = at.at(0, th + 0.06, 0.12);
  top.s.cyl(0.08, 0.09, 0, 0, 0, '#a8823a', { seg: 10, rTop: 0.095, noFooting: true });
  top.s.cyl(0.09, 0.015, 0, 0.09, 0, '#d8c8a0', { seg: 10, noFooting: true });
  for (const s of [-1, 1]) top.s.box(0.025, 0.04, 0.02, s * 0.09, 0.1, 0, '#a8823a', { jitter: 0, noFooting: true });
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.03;
    top.s.rod(x, 0.1, 0, x * 1.4, 0.3, 0, 0.004, '#b0563a', { seg: 3, jitter: 0, noFooting: true });
    top.d.box(0.012, 0.018, 0.012, x * 1.4, 0.305, 0, '#ff7a3a', { glow: GLOW.temple, jitter: 0, noFooting: true });
  }
  for (const s of [-1, 1]) {
    const x = s * 0.55;
    top.s.cyl(0.045, 0.04, x, 0, 0, P.gold, { seg: 8, noFooting: true });
    top.s.cyl(0.03, 0.3, x, 0.04, 0, '#c8302a', { seg: 8, noFooting: true });
    top.s.cyl(0.04, 0.02, x, 0.34, 0, P.gold, { seg: 8, noFooting: true });
    top.d.ball(0.028, x, 0.39, 0, '#ffb46a', { glow: GLOW.temple, detail: 0, scale: [1, 1.5, 1], jitter: 0 });
    addHalo(top.p(x, 0.4, 0.02), 0.32, GLOW.temple);
    // a plate of mandarins piled up (柑, luck)
    const fx = s * 0.33;
    top.s.cyl(0.1, 0.015, fx, 0, 0.02, '#f2efe6', { seg: 10, noFooting: true });
    const pile: [number, number, number][] = [[-0.045, 0.04, -0.03], [0.045, 0.04, -0.03], [0, 0.04, 0.05], [0, 0.1, 0]];
    for (const [px, py, pz] of pile) top.s.ball(0.045, fx + px, py, 0.02 + pz, '#f09a28', { detail: 0, jitter: 0.04 });
    top.s.box(0.02, 0.012, 0.03, fx, 0.15, 0.02, '#4f7a45', { jitter: 0, noFooting: true });
  }
  for (let i = 0; i < 3; i++) top.s.cyl(0.022, 0.03, -0.09 + i * 0.09, 0, 0.13, VP.porcelain, { seg: 6, rTop: 0.028, noFooting: true });
  // on the wall above: the red paper with a gold border where the gods' picture would hang (no figure),
  // the hall-name board and the ancestral couplets
  const wall = h.at(0, 0, backFace + 0.006);
  const o = PL.orn;
  wall.s.box(0.62 * o, 0.46 * o, 0.01, 0, 1.96 + lift, 0, '#c9372b', { jitter: 0, noFooting: true });
  wall.s.frame(0.62 * o, 0.46 * o, 0.014, 0.045, 0, 1.96 + lift, 0.004, P.gold);
  wall.s.frame(0.5 * o, 0.34 * o, 0.014, 0.012, 0, 1.96 + lift, 0.006, P.goldBright);
  const by = 2.33 + lift + 0.25 * (o - 1);
  wall.s.box(0.92 * o, 0.2 * o, 0.04, 0, by, 0.01, CS.lacquer, { jitter: 0, noFooting: true });
  wall.s.frame(0.92 * o, 0.2 * o, 0.045, 0.025, 0, by, 0.012, P.gold);
  sign(wall, '祖德流芳', 0.82 * o, 0.15 * o, 0, by, 0.034, { bg: CS.lacquer, fg: CS.goldBright, font: 'kai', weight: 700 });
  for (const s of [-1, 1]) {
    wall.s.box(0.15 * o, 0.8 * o, 0.01, s * 0.62 * o, 1.85 + lift, 0, CS.couplet, { jitter: 0, noFooting: true });
    sign(wall, s < 0 ? '祖德源流远' : '宗功世泽长', 0.13 * o, 0.76 * o, s * 0.62 * o, 1.85 + lift, 0.007, { bg: CS.couplet, fg: CS.coupletInk, font: 'kai', vertical: true, weight: 700 });
  }

  // ---- the eight-immortals table (八仙桌) in front of the altar, long benches either side
  const tz = TABLE_Z;
  const t8 = h.at(0, 0, tz);
  t8.s.box(0.8, 0.05, 0.8, 0, 0.66, 0, '#7a4a2e', { jitter: 0 });
  t8.s.box(0.74, 0.08, 0.74, 0, 0.6, 0, '#5e3824', { jitter: 0, noFooting: true });
  for (const [x, z] of [[-0.36, -0.36], [0.36, -0.36], [-0.36, 0.36], [0.36, 0.36]]) t8.s.box(0.055, 0.64, 0.055, x, 0.32, z, '#5e3824', { jitter: 0 });
  t8.c.box(0.8, 0.7, 0.8, 0, 0.35, 0);
  // a red lacquer New Year sweet box (全盒) and a thermos on it
  t8.s.cyl(0.09, 0.07, -0.26, 0.685, -0.26, '#b8302a', { seg: 8, noFooting: true });
  t8.s.cyl(0.09, 0.02, -0.26, 0.755, -0.26, P.gold, { seg: 8, noFooting: true });
  thermos(t8, 0.22, 0.685, -0.27);
  for (const s of [-1, 1]) {
    const bench = t8.at(s * 0.6, 0, 0.0);
    bench.s.box(0.2, 0.04, 0.78, 0, 0.42, 0, '#7a4a2e', { jitter: 0 });
    for (const z of [-0.33, 0.33]) for (const x of [-0.07, 0.07]) bench.s.box(0.035, 0.42, 0.035, x, 0.21, z, '#5e3824', { jitter: 0 });
    bench.c.box(0.2, 0.46, 0.78, 0, 0.23, 0);
  }

  // ---- the kungfu-tea corner against the west wall: low table, red clay stove, a bamboo chair
  // (the middle of the hall stays clear from the sky-well to the altar)
  // (in the full-size hall the corner sits behind the bedroom doors)
  const cz = PL === SMALL ? ROW - 1.12 : BED_DOOR[0] - 0.95;
  const tea = h.at(-WI + 0.35, 0, cz);
  teaTable(tea.at(0, 0, 0, Math.PI / 2));
  clayStove(h.at(-WI + 0.24, 0, cz - 0.44));
  thermos(tea, -0.12, 0, -0.42);
  bambooChair(h.at(-WI + 0.84, 0, cz, -Math.PI / 2), 0.34);
  // ---- the television on its cabinet (east), under a lace cover; granny's rattan chair in the
  // front corner of the hall, looking out over the sky-well
  tvCabinet(h.at(WI - 0.22, 0, cz, -Math.PI / 2));
  // ---- the hall walls: the clock, the calendar, family photos, the fluorescent tube
  const east = (z: number) => h.at(WI - 0.005, 0, z, -Math.PI / 2);
  const west = (z: number) => h.at(-WI + 0.005, 0, z, Math.PI / 2);
  wallClock(east(cz), 1.95 + lift * 0.5);
  calendar(east(cz - 0.98 * PL.orn), 1.5);
  photos(west(cz - 0.68 * PL.orn), 1.5, r);
  tube(west(cz - 0.63 * PL.orn), 2.15 + lift);
  // the ceiling fan hanging from the ridge
  const fan = h.at(0, 0, cz + 0.02);
  const fy = HH - FH + HALL_RISE - 0.2, fb = HH - FH - 0.1;
  fan.s.rod(0, fy, 0, 0, fb + 0.07, 0, 0.012, '#d8d4c8', { seg: 4, jitter: 0, noFooting: true });
  fan.s.cyl(0.08, 0.08, 0, fb, 0, '#e6e2d4', { seg: 10, noFooting: true });
  fan.s.cyl(0.04, 0.04, 0, fb - 0.04, 0, '#c9c3b0', { seg: 8, noFooting: true });
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 + 0.4;
    fan.s.box(0.28 * PL.orn, 0.01, 0.07, Math.cos(a) * 0.19 * PL.orn, fb + 0.01, -Math.sin(a) * 0.19 * PL.orn, '#ecebe4', { rot: [0.08, a, 0], jitter: 0, noFooting: true });
  }
  // the broom and dustpan in the corner by the bedroom door
  const broom = h.at(WI - 0.1, 0, ROW - 0.12, 0.3);
  broom.s.rod(0, 0.25, 0, 0.05, 1.15, -0.05, 0.012, VP.bamboo, { seg: 3, jitter: 0 });
  broom.s.box(0.18, 0.28, 0.06, 0, 0.14, 0, '#c9a860', { rot: [0.1, 0, 0.1], jitter: 0.04 });
  if (PL === SMALL) return;
  // ---- the full-size hall: a pair of armchairs (太师椅) and a tea stand along each side wall, a tall
  // vase each side of the altar, palace lanterns hanging from the beam
  for (const s of [-1, 1]) {
    const wx = s * (WI - 0.32), mz = (TABLE_Z + cz) / 2 - 0.2;
    for (const dz of [-0.5, 0.5]) armchair(h.at(wx, 0, mz + dz, -s * Math.PI / 2));
    const stand = h.at(wx, 0, mz);
    stand.s.box(0.36, 0.04, 0.36, 0, 0.7, 0, '#5e3824', { jitter: 0 });
    for (const [x, z] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]]) stand.s.box(0.035, 0.7, 0.035, x, 0.35, z, '#4d2e1d', { jitter: 0 });
    stand.s.cyl(0.035, 0.05, 0, 0.72, 0, VP.porcelain, { seg: 6, rTop: 0.045, noFooting: true });
    stand.c.box(0.36, 0.74, 0.36, 0, 0.37, 0);
    const vase = h.at(s * (PL.altar / 2 + 0.4), 0, -D + T + 0.3);
    vase.s.cyl(0.13, 0.12, 0, 0, 0, '#3a5a8a', { seg: 10, rTop: 0.2 });
    vase.s.cyl(0.2, 0.4, 0, 0.12, 0, '#f2efe6', { seg: 10, rTop: 0.12, noFooting: true });
    vase.s.cyl(0.12, 0.3, 0, 0.52, 0, '#f2efe6', { seg: 10, rTop: 0.1, noFooting: true });
    for (const [y, rr] of [[0.3, 0.205], [0.42, 0.18], [0.66, 0.12]] as const) vase.s.cyl(rr, 0.035, 0, y, 0, '#2f5f9e', { seg: 10, noFooting: true });
    vase.c.cyl(0.2, 0.82, 0, 0, 0, undefined, { seg: 6 });
    lantern(h, s * 0.9, HH - FH - 0.55, mz, 0.18, 0.12);
  }
}

/** 太师椅: a lacquered armchair with a carved splat, back toward -Z. */
function armchair(k: KitT): void {
  const wood = '#5e3824', dark = '#4d2e1d';
  k.s.box(0.5, 0.05, 0.46, 0, 0.44, 0, wood, { jitter: 0 });
  for (const [x, z] of [[-0.22, -0.2], [0.22, -0.2], [-0.22, 0.2], [0.22, 0.2]]) k.s.box(0.045, 0.44, 0.045, x, 0.22, z, dark, { jitter: 0 });
  k.s.box(0.5, 0.06, 0.04, 0, 0.08, 0.2, dark, { jitter: 0, noFooting: true });
  k.s.box(0.5, 0.56, 0.04, 0, 0.74, -0.21, wood, { jitter: 0, noFooting: true });
  k.s.box(0.2, 0.36, 0.01, 0, 0.74, -0.188, P.lacquer, { jitter: 0, noFooting: true });
  k.s.frame(0.22, 0.38, 0.012, 0.02, 0, 0.74, -0.186, P.gold);
  k.s.box(0.58, 0.05, 0.06, 0, 1.03, -0.21, dark, { jitter: 0, noFooting: true });
  for (const sx of [-1, 1]) k.s.box(0.04, 0.2, 0.44, sx * 0.24, 0.57, 0, wood, { jitter: 0, noFooting: true });
  k.c.box(0.56, 1.0, 0.5, 0, 0.5, 0);
}

/** 藤椅: a rattan armchair, back toward -Z. */
function rattanChair(k: KitT): void {
  const c = '#c8a25e', d = '#a4803e';
  k.s.box(0.44, 0.05, 0.42, 0, 0.36, 0, c, { jitter: 0.02 });
  k.s.cyl(0.2, 0.34, 0, 0, 0, d, { seg: 8, rTop: 0.18 });
  k.s.box(0.44, 0.5, 0.06, 0, 0.62, -0.2, c, { rot: [-0.18, 0, 0], jitter: 0.02 });
  for (const s of [-1, 1]) k.s.box(0.05, 0.05, 0.42, s * 0.22, 0.55, 0, d, { jitter: 0 });
  for (let i = 0; i < 4; i++) k.s.box(0.46, 0.012, 0.07, 0, 0.45 + i * 0.12, -0.2 - i * 0.02, d, { rot: [-0.18, 0, 0], jitter: 0, noFooting: true });
  k.c.box(0.46, 0.8, 0.46, 0, 0.4, 0);
}

/** The CRT television on a low cabinet with a crocheted lace cover and rabbit ears; screen glows (TV channel). */
function tvCabinet(k: KitT): void {
  const ch = 0.5;
  k.s.box(0.82, ch, 0.42, 0, ch / 2, 0, '#7a4a2e', { jitter: 0 });
  for (const s of [-1, 1]) {
    k.s.box(0.36, 0.38, 0.012, s * 0.2, 0.25, 0.212, '#8a5a3a', { jitter: 0, noFooting: true });
    k.s.box(0.03, 0.06, 0.02, s * 0.04, 0.3, 0.22, CS.goldBright, { jitter: 0, noFooting: true });
  }
  k.s.box(0.86, 0.025, 0.46, 0, ch + 0.01, 0, '#5e3824', { jitter: 0, noFooting: true });
  // the set: a deep box, a grey bezel, the screen
  const y = ch + 0.025;
  k.s.box(0.5, 0.42, 0.42, 0, y + 0.21, -0.02, P.tv, { jitter: 0, noFooting: true });
  k.s.box(0.36, 0.3, 0.2, 0, y + 0.2, -0.3, P.tv, { jitter: 0, noFooting: true });
  k.d.box(0.36, 0.28, 0.01, -0.04, y + 0.22, 0.195, '#7fa0b8', { glow: GLOW.tv, jitter: 0, noFooting: true });
  k.s.frame(0.42, 0.34, 0.012, 0.03, -0.04, y + 0.22, 0.193, '#55524e');
  for (let i = 0; i < 3; i++) k.s.box(0.03, 0.03, 0.012, 0.2, y + 0.3 - i * 0.07, 0.196, '#888', { jitter: 0, noFooting: true });
  // lace: a white cloth over the top hanging down the front in little points
  k.s.box(0.4, 0.01, 0.3, 0, y + 0.425, 0.04, P.lace, { jitter: 0, noFooting: true });
  for (let i = 0; i < 5; i++) k.s.cone(0.035, 0.06, -0.16 + i * 0.08, y + 0.43, 0.2, P.lace, { seg: 3, rot: [Math.PI, 0, 0], jitter: 0 });
  // rabbit-ear antenna
  for (const s of [-1, 1]) k.s.rod(0, y + 0.44, -0.1, s * 0.22, y + 0.85, -0.14, 0.005, '#c4c8cc', { seg: 3, jitter: 0, noFooting: true });
  k.s.ball(0.035, 0, y + 0.445, -0.1, '#333', { detail: 0, jitter: 0 });
  // a pot of plastic flowers and a radio by the set
  k.s.cyl(0.04, 0.1, 0.33, ch + 0.025, 0.05, '#2f6f9e', { seg: 6, noFooting: true });
  for (let i = 0; i < 3; i++) k.d.ball(0.03, 0.33 + (i - 1) * 0.03, ch + 0.2 + (i % 2) * 0.03, 0.05, i % 2 ? '#e05a6a' : '#f2c94c', { detail: 0, jitter: 0 });
  k.c.box(0.86, 1.0, 0.46, 0, 0.5, 0);
}

/** A pendulum wall clock (wooden case, round face, brass pendulum) at (z, y) on a kit facing +Z. */
function wallClock(c: KitT, y: number): void {
  c.s.box(0.3, 0.62, 0.08, 0, y, 0.04, '#5e3824', { jitter: 0, noFooting: true });
  c.s.box(0.34, 0.06, 0.1, 0, y + 0.33, 0.05, '#4d2e1d', { jitter: 0, noFooting: true });
  c.s.cyl(0.11, 0.012, 0, y + 0.13, 0.082, '#f2efe6', { rot: [Math.PI / 2, 0, 0], seg: 12, noFooting: true });
  c.s.box(0.008, 0.08, 0.006, 0, y + 0.16, 0.095, '#222', { jitter: 0, noFooting: true });
  c.s.box(0.06, 0.008, 0.006, 0.025, y + 0.13, 0.095, '#222', { jitter: 0, noFooting: true });
  c.s.box(0.18, 0.26, 0.006, 0, y - 0.13, 0.082, '#3a3d40', { jitter: 0, noFooting: true });
  c.s.rod(0, y - 0.03, 0.088, 0.02, y - 0.2, 0.088, 0.004, CS.goldBright, { seg: 3, jitter: 0, noFooting: true });
  c.s.cyl(0.035, 0.008, 0.02, y - 0.22, 0.088, CS.goldBright, { rot: [Math.PI / 2, 0, 0], seg: 8, noFooting: true });
}

/** A tear-off calendar pad with a big red date, on a printed card. */
function calendar(c: KitT, y: number): void {
  c.s.box(0.3, 0.42, 0.008, 0, y, 0.004, '#f3e7c8', { jitter: 0, noFooting: true });
  c.s.box(0.3, 0.1, 0.01, 0, y + 0.16, 0.006, '#c8402f', { jitter: 0, noFooting: true });
  sign(c, '1998', 0.2, 0.07, 0, y + 0.16, 0.012, { bg: '#c8402f', fg: '#f6e7b0', font: 'hei', weight: 700 });
  c.s.box(0.2, 0.22, 0.02, 0, y - 0.06, 0.012, '#fbf8f0', { jitter: 0, noFooting: true });
  sign(c, '初一', 0.17, 0.16, 0, y - 0.05, 0.024, { bg: '#fbf8f0', fg: '#c8402f', font: 'song', weight: 700 });
}

/** A row of framed family photos on the wall (sepia blocks, nobody's face). */
function photos(c: KitT, y: number, r: () => number): void {
  // the big frame of many small snapshots behind glass, as every family had
  c.s.box(0.62, 0.44, 0.02, 0, y, 0.01, '#4d2e1d', { jitter: 0, noFooting: true });
  c.s.box(0.56, 0.38, 0.01, 0, y, 0.022, '#e8e0cc', { jitter: 0, noFooting: true });
  for (let i = 0; i < 7; i++) {
    const px = -0.2 + (i % 4) * 0.13 + (i > 3 ? 0.06 : 0), py = y + (i > 3 ? -0.09 : 0.08);
    c.s.box(0.1, 0.075, 0.006, px, py, 0.029, r() > 0.5 ? '#a89a82' : '#7f8a8c', { rot: [0, 0, (r() - 0.5) * 0.2], jitter: 0, noFooting: true });
  }
  // two portrait frames
  for (const s of [-1, 1]) {
    c.s.box(0.2, 0.26, 0.02, s * 0.46, y + 0.02, 0.01, '#3a2a20', { jitter: 0, noFooting: true });
    c.s.box(0.15, 0.2, 0.006, s * 0.46, y + 0.02, 0.022, '#b8ab90', { jitter: 0, noFooting: true });
    c.s.box(0.08, 0.1, 0.004, s * 0.46, y - 0.01, 0.026, '#6e665a', { jitter: 0, noFooting: true });
  }
}

/** A fluorescent tube in its white fitting (glows at night). */
function tube(c: KitT, y: number): void {
  c.s.box(0.92, 0.05, 0.06, 0, y, 0.03, '#ecebe4', { jitter: 0, noFooting: true });
  c.d.cyl(0.022, 0.84, -0.42, y - 0.035, 0.06, '#f6f8ff', { rot: [0, 0, -Math.PI / 2], seg: 6, glow: GLOW.windows, jitter: 0, noFooting: true });
  c.s.cable(0.46, y, 0.03, 0.5, y + 0.6, 0.02, 0.02, 0.006, '#ecebe4', 3);
  addHalo(c.p(0, y - 0.04, 0.12), 1.0, GLOW.windows);
}

// ------------------------------------------------------------------ the kitchen (west wing)

function kitchen(g: KitT, r: () => number): void {
  const k = g.at(0, FW, 0);
  const wx = -HW + T, ix = -WX - IT / 2;  // west wall inner face, inner wall face
  // the brick stove (灶) along the west wall: two wok holes, the fire mouths facing the room
  const stz = -T - 1.25, sl = 1.6, sd = 0.66, sh = 0.72;
  const st = k.at(wx + 0.33, 0, stz);
  st.s.box(sd, sh, sl, 0, sh / 2, 0, '#e3dccb', { jitter: 0.01 });
  st.s.box(sd + 0.03, 0.05, sl + 0.03, 0, sh + 0.02, 0, '#c9c3b5', { jitter: 0, noFooting: true });
  st.s.box(0.02, 0.24, sl, sd / 2 + 0.005, 0.12, 0, '#a9553f', { jitter: 0.02, noFooting: true });
  for (const [z, rad, kind] of [[0.4, 0.29, 'wok'], [-0.38, 0.22, 'pot']] as const) {
    st.s.cyl(rad + 0.02, 0.01, 0, sh + 0.045, z, '#3a3533', { seg: 12, noFooting: true });
    if (kind === 'wok') {
      // the big wok (大鼎) under its domed wooden lid with a handle
      st.s.ball(rad - 0.02, 0, sh + 0.06, z, '#7a5a3a', { detail: 1, scale: [1, 0.35, 1], jitter: 0 });
      st.s.box(0.16, 0.04, 0.04, 0, sh + 0.16, z, '#5e3824', { jitter: 0, noFooting: true });
    } else {
      st.s.cyl(rad - 0.03, 0.18, 0, sh + 0.05, z, '#c4c8cc', { seg: 10, noFooting: true });
      st.s.cyl(rad - 0.02, 0.02, 0, sh + 0.23, z, '#aeb3b8', { seg: 10, noFooting: true });
    }
    // fire mouth with embers
    st.at(sd / 2 + 0.005, 0, z, Math.PI / 2).s.frame(0.2, 0.2, 0.02, 0.03, 0, 0.18, 0, '#3a3533');
    st.d.box(0.012, 0.13, 0.13, sd / 2 + 0.01, 0.17, z, '#ff7a3a', { glow: GLOW.stove, jitter: 0, noFooting: true });
  }
  addHalo(st.p(sd / 2 + 0.1, 0.2, 0), 0.5, GLOW.stove);
  st.c.box(sd, sh + 0.1, sl, 0, (sh + 0.1) / 2, 0);
  // the chimney rising from the stove's front end up the corner and out through the roof
  const chz = stz + sl / 2 - 0.16;
  g.s.box(0.3, WH + WING_RISE + 0.5, 0.3, wx + 0.17, (WH + WING_RISE + 0.5) / 2, chz, '#e3dccb', { jitter: 0.01 });
  g.s.box(0.34, 0.06, 0.34, wx + 0.17, WH + WING_RISE + 0.52, chz, CS.tileDark, { jitter: 0, noFooting: true });
  // the kitchen god's red paper above the stove, a little incense cup
  k.s.box(0.006, 0.3, 0.22, wx + 0.004, 1.35, stz - 0.1, CS.couplet, { jitter: 0, noFooting: true });
  k.s.box(0.12, 0.025, 0.12, wx + 0.06, 1.12, stz - 0.1, P.timber, { jitter: 0, noFooting: true });
  k.s.cyl(0.035, 0.05, wx + 0.06, 1.135, stz - 0.1, '#a8823a', { seg: 6, noFooting: true });
  // utensils on nails: a ladle, a wire strainer, a bamboo basket
  for (const [z, kind] of [[stz - sl / 2 - 0.18, 'ladle'], [stz - sl / 2 - 0.36, 'strainer']] as const) {
    k.s.rod(wx + 0.02, 1.3, z, wx + 0.02, 1.0, z, 0.008, kind === 'ladle' ? '#c4c8cc' : VP.bamboo, { seg: 3, jitter: 0, noFooting: true });
    k.s.cyl(0.05, 0.02, wx + 0.04, 0.96, z, kind === 'ladle' ? '#c4c8cc' : '#d8c890', { seg: 8, noFooting: true });
  }
  // firewood tied in bundles between the stove and the door, a broom against the wall
  firewoodBundle(k.at(ix - 0.45, 0, -T - 0.34, Math.PI), r);
  firewoodBundle(k.at(ix - 0.95, 0, -T - 0.3, Math.PI + 0.2), r);
  // the rice jar (米缸) in the back corner with the round bamboo tray of kueh cooling on its lid
  const jar = k.at(wx + 0.3, 0, ROW + IT / 2 + 0.3);
  jar.s.cyl(0.2, 0.46, 0, 0, 0, '#7a5a3e', { seg: 10, rTop: 0.22 });
  jar.s.cyl(0.24, 0.04, 0, 0.46, 0, VP.wood, { seg: 10, noFooting: true });
  jar.c.cyl(0.24, 0.5, 0, 0, 0, undefined, { seg: 8 });
  kuehTray(jar.at(0.05, 0.5, 0.02), r);
  // pickle jars (咸菜) along the back wall
  for (const [x, s] of [[wx + 0.62, 1], [wx + 0.84, 0.8]] as const) {
    const pj = k.at(x, 0, ROW + IT / 2 + 0.16);
    pj.s.cyl(0.1 * s, 0.24 * s, 0, 0, 0, '#5a3e28', { seg: 8, rTop: 0.07 * s });
    pj.s.ball(0.11 * s, 0, 0.13 * s, 0, '#6b4a2e', { detail: 0, scale: [1, 0.8, 1], jitter: 0 });
    pj.s.cyl(0.075 * s, 0.03, 0, 0.24 * s, 0, '#c9b9a0', { seg: 8, noFooting: true });
    pj.c.cyl(0.1, 0.26, 0, 0, 0, undefined, { seg: 6 });
  }
  // the kueh mould (粿印) hanging on the back wall: a paddle with a carved peach
  const mould = k.at(wx + 0.62, 1.28, ROW + IT / 2 + 0.012);
  mould.s.box(0.2, 0.28, 0.025, 0, 0, 0, '#8a5a3a', { jitter: 0, noFooting: true });
  mould.s.box(0.06, 0.16, 0.025, 0, -0.2, 0, '#8a5a3a', { jitter: 0, noFooting: true });
  mould.s.ball(0.07, 0, 0.02, 0.012, '#5e3824', { detail: 0, scale: [1, 1.15, 0.2], jitter: 0 });
  mould.s.cone(0.03, 0.05, 0, 0.1, 0.014, '#5e3824', { seg: 3, jitter: 0 });
  // a shelf on the back wall: fish sauce (鱼露), soy, a jar of lard, the salt pot, a garlic braid below
  const shelf = k.at(wx + 0.75, 1.62, ROW + IT / 2 + 0.09);
  shelf.s.box(0.62, 0.025, 0.16, 0, 0, 0, P.timber, { jitter: 0, noFooting: true });
  for (const sx of [-0.25, 0.25]) shelf.s.box(0.02, 0.1, 0.12, sx, -0.06, -0.02, P.timberDark, { jitter: 0, noFooting: true });
  const bottles: [number, number, number, ColorLike][] = [[-0.22, 0.2, 0.035, '#6a3a1e'], [-0.13, 0.17, 0.03, '#2e2420'], [0.0, 0.1, 0.055, '#f2efe6'], [0.14, 0.08, 0.05, '#c9b38a'], [0.23, 0.16, 0.03, '#3f7a45']];
  for (const [bx, bh, br, col] of bottles) {
    shelf.s.cyl(br, bh, bx, 0.012, 0, col, { seg: 6, noFooting: true });
    if (bh > 0.12) shelf.s.cyl(br * 0.4, 0.04, bx, 0.012 + bh, 0, col, { seg: 5, noFooting: true });
  }
  shelf.s.box(0.06, 0.04, 0.003, -0.22, 0.1, 0.036, '#f2c94c', { jitter: 0, noFooting: true });
  k.s.rod(wx + 1.0, 1.55, ROW + IT / 2 + 0.04, wx + 1.0, 1.2, ROW + IT / 2 + 0.04, 0.006, C.rope, { seg: 3, jitter: 0, noFooting: true });
  for (let i = 0; i < 5; i++) k.s.ball(0.035, wx + 1.0 + (i % 2 ? 0.025 : -0.025), 1.5 - i * 0.065, ROW + IT / 2 + 0.06, '#efe6d2', { detail: 0, jitter: 0.04 });
  // the mesh-door food cupboard (菜橱) against the inner wall at the back
  const cb = k.at(ix - 0.19, 0, ROW + IT / 2 + 0.6, -Math.PI / 2);
  cb.s.box(0.72, 1.12, 0.36, 0, 0.56, 0, '#8a5a3a', { jitter: 0 });
  for (const s of [-1, 1]) {
    cb.s.frame(0.32, 0.42, 0.02, 0.035, s * 0.17, 0.82, 0.185, '#6e4630');
    cb.s.box(0.26, 0.36, 0.006, s * 0.17, 0.82, 0.18, '#5f6a6a', { jitter: 0, noFooting: true });
    cb.s.box(0.32, 0.38, 0.012, s * 0.17, 0.3, 0.183, '#7a4a2e', { jitter: 0, noFooting: true });
  }
  cb.s.box(0.76, 0.03, 0.4, 0, 1.13, 0, '#6e4630', { jitter: 0, noFooting: true });
  // bowls stacked on the cupboard top, a chopping board
  for (let i = 0; i < 3; i++) cb.s.cyl(0.07 - i * 0.004, 0.035, -0.18, 1.145 + i * 0.03, 0, '#f2efe6', { seg: 8, rTop: 0.075, noFooting: true });
  cb.s.cyl(0.13, 0.04, 0.15, 1.145, 0.02, '#c9a46a', { seg: 10, noFooting: true });
  cb.c.box(0.74, 1.15, 0.38, 0, 0.58, 0);
  // the bare bulb over the stove side
  const bx = (wx + ix) / 2, bz = (ROW - T) / 2;
  k.s.rod(bx, WH - FW, bz, bx, 2.1, bz, 0.005, '#222', { seg: 3, jitter: 0, noFooting: true });
  k.d.ball(0.05, bx, 2.06, bz, '#ffe2a0', { glow: GLOW.windows, detail: 0, jitter: 0 });
  addHalo(k.p(bx, 2.06, bz), 1.5, GLOW.windows);
  // the low work table in the middle: a chopping block, a cleaver, a bowl of garlic; stools
  const wt = k.at(bx + 0.15, 0, bz - 0.55);
  wt.s.box(0.7, 0.04, 0.5, 0, 0.42, 0, '#9a6a42', { jitter: 0 });
  for (const [x, z] of [[-0.31, -0.21], [0.31, -0.21], [-0.31, 0.21], [0.31, 0.21]]) wt.s.box(0.04, 0.42, 0.04, x, 0.21, z, '#7a4a2e', { jitter: 0 });
  wt.s.cyl(0.14, 0.08, -0.12, 0.44, 0, '#b88a5a', { seg: 10, noFooting: true });
  wt.s.box(0.16, 0.005, 0.08, -0.1, 0.525, 0.02, '#aeb3b8', { rot: [0, 0.4, 0], jitter: 0, noFooting: true });
  wt.s.cyl(0.07, 0.04, 0.2, 0.44, 0.05, '#f2efe6', { seg: 8, rTop: 0.08, noFooting: true });
  for (let i = 0; i < 4; i++) wt.s.ball(0.022, 0.18 + (i % 2) * 0.03, 0.49, 0.03 + (i > 1 ? 0.03 : 0), '#f1e8d6', { detail: 0, jitter: 0.05 });
  wt.c.box(0.7, 0.46, 0.5, 0, 0.23, 0);
  for (const sx of [-0.55, 0.55]) {
    const stool = wt.at(sx, 0, 0.05);
    stool.s.box(0.24, 0.03, 0.24, 0, 0.26, 0, '#c9a46a', { jitter: 0 });
    for (const [x, z] of [[-0.09, -0.09], [0.09, -0.09], [-0.09, 0.09], [0.09, 0.09]]) stool.s.box(0.025, 0.26, 0.025, x, 0.13, z, '#9a7a4a', { jitter: 0 });
  }
  // dried fish and sausages hung from a bamboo pole under the eaves, bamboo steamers stacked on the stove end
  const hz = ROW + IT / 2 + 0.35;
  k.s.rod(wx + 1.3, WH - FW - 0.5, hz, ix - 0.2, WH - FW - 0.5, hz, 0.015, VP.bamboo, { seg: 4, jitter: 0, noFooting: true });
  for (let i = 0; i < 6; i++) {
    const x = wx + 1.45 + i * (ix - wx - 1.75) / 5;
    if (i % 2) k.s.box(0.035, 0.32, 0.02, x, WH - FW - 0.7, hz, '#9a3a2a', { jitter: 0.03, noFooting: true });
    else k.s.box(0.14, 0.26, 0.012, x, WH - FW - 0.66, hz, '#c9b38a', { jitter: 0.03, noFooting: true });
  }
  for (let i = 0; i < 3; i++) st.s.cyl(0.2, 0.09, 0, sh + 0.05 + i * 0.09, -sl / 2 + 0.05, i === 2 ? '#d8c48a' : VP.bamboo, { seg: 12, noFooting: true });
}

/** A round bamboo tray (竹筛) of fresh kueh: red peach kueh, black-green rice-herb kueh, white sweet kueh. */
function kuehTray(k: KitT, r: () => number): void {
  k.s.cyl(0.28, 0.02, 0, 0, 0, VP.bamboo, { seg: 14, noFooting: true });
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2;
    k.s.box(0.13, 0.04, 0.02, Math.cos(a) * 0.27, 0.03, Math.sin(a) * 0.27, VP.bambooDark, { rot: [0, -a + Math.PI / 2, 0], jitter: 0, noFooting: true });
  }
  const colors = ['#e0607a', '#e0607a', '#3f4a3a', '#f2ead8', '#e0607a', '#3f4a3a', '#e0607a'];
  for (let i = 0; i < colors.length; i++) {
    const a = i / colors.length * Math.PI * 2 + 0.3, d = i === 0 ? 0 : 0.15;
    const x = i === 0 ? 0 : Math.cos(a) * d, z = i === 0 ? 0 : Math.sin(a) * d;
    // peach kueh are peach-shaped (a pointed tip); the others round
    k.s.ball(0.055, x, 0.035, z, colors[i], { detail: 0, scale: [1, 0.5, colors[i] === '#e0607a' ? 1.25 : 1], rot: [0, r() * 3, 0], jitter: 0.03 });
    k.s.box(0.08, 0.004, 0.08, x, 0.016, z, '#5f8a3f', { rot: [0, r() * 3, 0], jitter: 0, noFooting: true });
  }
}

// ------------------------------------------------------------------ the east wing: store and study

function study(g: KitT, r: () => number): void {
  const k = g.at(0, FW, 0);
  const ex = HW - T, ix = WX + IT / 2;
  // the desk under the front window, a stool, the lamp, a schoolbag, books
  const desk = k.at((ix + ex) / 2 + 0.3, 0, -T - 0.25, Math.PI);
  desk.s.box(0.82, 0.04, 0.44, 0, 0.62, 0, '#9a6a42', { jitter: 0 });
  for (const s of [-1, 1]) desk.s.box(0.04, 0.62, 0.42, s * 0.38, 0.31, 0, '#7a4a2e', { jitter: 0 });
  desk.s.box(0.3, 0.14, 0.4, 0.22, 0.52, 0, '#8a5a3a', { jitter: 0, noFooting: true });
  desk.s.box(0.28, 0.012, 0.2, -0.08, 0.645, 0.04, '#f6f2e6', { rot: [0, 0.1, 0], jitter: 0, noFooting: true });
  desk.s.box(0.2, 0.05, 0.14, 0.2, 0.665, -0.08, '#3c6fb4', { jitter: 0, noFooting: true });
  desk.s.box(0.18, 0.03, 0.05, -0.08, 0.655, -0.12, '#4f8a3f', { jitter: 0, noFooting: true });
  desk.s.cyl(0.05, 0.02, 0.3, 0.64, -0.12, '#2f5f45', { seg: 8, noFooting: true });
  desk.s.rod(0.3, 0.66, -0.12, 0.26, 0.92, -0.05, 0.01, '#2f5f45', { seg: 3, jitter: 0, noFooting: true });
  desk.s.cone(0.08, 0.1, 0.24, 0.88, 0.0, '#2f7f5b', { seg: 8, rot: [0.4, 0, 0], jitter: 0 });
  desk.d.ball(0.025, 0.24, 0.87, 0.02, '#ffe8b0', { glow: GLOW.windows, detail: 0, jitter: 0 });
  addHalo(desk.p(0.24, 0.8, 0.05), 0.8, GLOW.windows);
  desk.c.box(0.82, 0.7, 0.44, 0, 0.35, 0);
  const stool = k.at((ix + ex) / 2 + 0.3, 0, -T - 0.7);
  stool.s.box(0.3, 0.035, 0.24, 0, 0.36, 0, '#9a6a42', { jitter: 0 });
  for (const [x, z] of [[-0.12, -0.09], [0.12, -0.09], [-0.12, 0.09], [0.12, 0.09]]) stool.s.box(0.03, 0.36, 0.03, x, 0.18, z, '#7a4a2e', { jitter: 0 });
  // the schoolbag dropped on the stool
  stool.s.box(0.24, 0.22, 0.12, 0, 0.49, 0, '#2f6f9e', { rot: [0, 0.3, 0], jitter: 0, noFooting: true });
  stool.s.box(0.2, 0.07, 0.124, 0, 0.44, 0, '#d6382e', { rot: [0, 0.3, 0], jitter: 0, noFooting: true });
  // certificates of merit (奖状) pasted on the east wall
  for (let i = 0; i < 3; i++) {
    const z = -1.0 - i * 0.48, y = 1.55 + (i % 2) * 0.06;
    k.s.box(0.006, 0.3, 0.42, ex - 0.004, y, z, '#f8f0d0', { jitter: 0, noFooting: true });
    k.s.box(0.008, 0.26, 0.38, ex - 0.006, y, z, '#e6c46a', { jitter: 0, noFooting: true });
    k.s.box(0.01, 0.22, 0.34, ex - 0.008, y, z, '#fbf6e2', { jitter: 0, noFooting: true });
    sign(k.at(ex - 0.012, 0, z, -Math.PI / 2), '奖状', 0.2, 0.08, 0, y + 0.05, 0, { bg: '#fbf6e2', fg: '#c8302a', font: 'song', weight: 700 });
  }
  // the family bicycle (二八大杠) parked along the east wall
  bicycle(k.at(ex - 0.25, 0, -2.9, Math.PI / 2), C.coal, { basket: false, collide: true });
  // your bed in here: a bamboo bed (竹床) under a mat, comics and a tin frog on it
  const bed = k.at(ix + 0.48, 0, (ROW + IT / 2 + PL.wingDoor[0]) / 2 - 0.15);
  bed.s.box(0.82, 0.05, 1.7, 0, 0.42, 0, VP.bamboo, { jitter: 0 });
  for (let i = 0; i < 9; i++) bed.s.box(0.82, 0.012, 0.05, 0, 0.452, -0.8 + i * 0.2, VP.bambooDark, { jitter: 0, noFooting: true });
  for (const [x, z] of [[-0.36, -0.78], [0.36, -0.78], [-0.36, 0.78], [0.36, 0.78]]) bed.s.cyl(0.03, 0.42, x, 0, z, VP.bambooDark, { seg: 5 });
  bed.s.box(0.72, 0.02, 1.5, 0, 0.465, 0.05, P.mat, { jitter: 0, noFooting: true });
  bed.s.box(0.36, 0.08, 0.22, 0, 0.51, -0.6, '#f4efe2', { jitter: 0, noFooting: true });
  bed.s.box(0.6, 0.06, 0.5, 0.02, 0.5, 0.45, '#5f8ac8', { jitter: 0.01, noFooting: true });
  for (let i = 0; i < 3; i++) bed.s.box(0.12, 0.012, 0.17, -0.18 + i * 0.03, 0.475 + i * 0.012, -0.1 + i * 0.02, ['#d6382e', '#f2c94c', '#3c6fb4'][i], { rot: [0, i * 0.3, 0], jitter: 0, noFooting: true });
  bed.s.ball(0.04, 0.2, 0.5, -0.2, '#4f9a4a', { detail: 0, scale: [1, 0.7, 1.2], jitter: 0 });
  bed.c.box(0.82, 0.48, 1.7, 0, 0.24, 0);
  // a wall poster of the solar system over the bed, the kind every classroom shop sold
  const poster = k.at(ix + 0.006, 0, (ROW + IT / 2 + PL.wingDoor[0]) / 2 - 0.15, Math.PI / 2);
  poster.s.box(0.62, 0.44, 0.006, 0, 1.35, 0, '#16224a', { jitter: 0, noFooting: true });
  for (let i = 0; i < 6; i++) poster.s.cyl(0.02 + (i % 3) * 0.012, 0.004, -0.22 + i * 0.09, 1.35 + Math.sin(i) * 0.06, 0.005, ['#f2c94c', '#c8402f', '#7fb0e0', '#e0a060', '#c8b48a', '#9ad0e0'][i], { rot: [Math.PI / 2, 0, 0], seg: 8, noFooting: true });
  // farm things in the back: a conical bamboo hat on a nail, a hoe, nested baskets
  const fx = PL === SMALL ? ix : ex - 1.4;
  k.s.cone(0.22, 0.12, fx + 0.4, 1.55, ROW + IT / 2 + 0.03, '#d8c48a', { seg: 10, rot: [Math.PI / 2, 0, 0], jitter: 0 });
  k.s.rod(fx + 0.12, 0.0, ROW + IT / 2 + 0.1, fx + 0.08, 1.2, ROW + IT / 2 + 0.06, 0.016, '#9a7a4a', { seg: 4, jitter: 0 });
  k.s.box(0.18, 0.12, 0.02, fx + 0.12, 0.06, ROW + IT / 2 + 0.16, '#5a5f6a', { rot: [0.6, 0, 0], jitter: 0, noFooting: true });
  for (let i = 0; i < 3; i++) k.s.cyl(0.2 - i * 0.015, 0.14, fx + 0.62, i * 0.05, ROW + IT / 2 + 0.25, VP.bambooDark, { seg: 10, rTop: 0.24 - i * 0.015, caps: 'none' });
  k.c.cyl(0.22, 0.3, fx + 0.62, 0, ROW + IT / 2 + 0.25, undefined, { seg: 6 });
  void r;
}

// ------------------------------------------------------------------ bedrooms

function bedrooms(g: KitT, r: () => number): void {
  for (const s of [-1, 1]) {
    const k = g.at(0, FH, 0);
    const outer = s * (HW - T), inner = s * (WX + IT / 2);
    const cx = (outer + inner) / 2;
    const back = -D + T;
    // the canopy bed (眠床) against the back wall
    canopyBed(k.at(cx, 0, back + 0.46 * PL.bed), s < 0 ? P.quilt : '#e07a5f', s, PL.bed);
    // granny's room: the camphor chest and the treadle sewing machine; the parents': the big wardrobe
    if (s < 0) {
      const chest = k.at(outer - s * 0.23, 0, back + 2.2, Math.PI / 2);
      chest.s.box(0.62, 0.36, 0.4, 0, 0.18, 0, P.camphor, { jitter: 0.01 });
      chest.s.box(0.64, 0.05, 0.42, 0, 0.36, 0, shade(P.camphor, -0.1), { jitter: 0, noFooting: true });
      for (const x of [-0.3, 0.3]) for (const y of [0.04, 0.32]) chest.s.box(0.05, 0.05, 0.43, x, y, 0, CS.goldBright, { jitter: 0, noFooting: true });
      chest.s.box(0.08, 0.06, 0.02, 0, 0.3, 0.21, CS.goldBright, { jitter: 0, noFooting: true });
      // a folded red blanket and a sewing basket on the chest
      chest.s.box(0.4, 0.06, 0.3, -0.05, 0.415, 0, '#c84a4a', { jitter: 0, noFooting: true });
      chest.c.box(0.64, 0.45, 0.42, 0, 0.22, 0);
      sewingMachine(k.at(outer + 0.5, 0, ROW - IT / 2 - 0.26, Math.PI));
    } else {
      const wr = k.at(outer - 0.23, 0, back + 2.3, -Math.PI / 2);
      wr.s.box(0.92, 1.75, 0.44, 0, 0.875, 0, '#8a5a3a', { jitter: 0.01 });
      wr.s.box(0.96, 0.08, 0.48, 0, 1.79, 0, '#6e4630', { jitter: 0, noFooting: true });
      wr.s.box(0.28, 1.2, 0.012, -0.2, 1.0, 0.226, '#b8c8cc', { jitter: 0, noFooting: true });
      wr.s.frame(0.32, 1.24, 0.016, 0.03, -0.2, 1.0, 0.226, '#6e4630');
      wr.s.box(0.4, 1.2, 0.012, 0.2, 1.0, 0.226, '#9a6a42', { jitter: 0, noFooting: true });
      for (const x of [-0.04, 0.04]) wr.s.box(0.02, 0.1, 0.02, x, 1.0, 0.24, CS.goldBright, { jitter: 0, noFooting: true });
      wr.s.box(0.88, 0.16, 0.012, 0, 0.2, 0.226, '#7a4a2e', { jitter: 0, noFooting: true });
      // a red double-happiness paper still on the wardrobe from the wedding years ago
      wr.s.box(0.12, 0.12, 0.004, 0.2, 1.3, 0.234, CS.couplet, { rot: [0, 0, Math.PI / 4], jitter: 0, noFooting: true });
      wr.c.box(0.92, 1.8, 0.44, 0, 0.9, 0);
      // a dressing table with a round mirror, a desk fan on it
      const dt = k.at(outer - 0.54, 0, ROW - IT / 2 - 0.22, Math.PI);
      dt.s.box(0.7, 0.04, 0.36, 0, 0.66, 0, '#9a6a42', { jitter: 0 });
      for (const x of [-0.31, 0.31]) dt.s.box(0.06, 0.66, 0.34, x, 0.33, 0, '#7a4a2e', { jitter: 0 });
      dt.s.cyl(0.18, 0.015, 0, 1.0, -0.15, '#b8c8cc', { rot: [Math.PI / 2, 0, 0], seg: 12, noFooting: true });
      dt.s.cyl(0.2, 0.012, 0, 1.0, -0.16, '#6e4630', { rot: [Math.PI / 2, 0, 0], seg: 12, noFooting: true });
      dt.s.box(0.06, 0.3, 0.03, 0, 0.82, -0.15, '#6e4630', { jitter: 0, noFooting: true });
      for (let i = 0; i < 3; i++) dt.s.cyl(0.025, 0.08 + i * 0.02, -0.2 + i * 0.07, 0.68, 0.05, ['#f2c94c', '#e05a6a', '#f6f2e6'][i], { seg: 6, noFooting: true });
      thermos(dt, 0.22, 0.68, 0.04);
      dt.c.box(0.7, 0.7, 0.36, 0, 0.35, 0);
    }
    // a landscape print on the inner wall (山水: blue hills, a river, red sun; no figures)
    const pr = k.at(inner + s * 0.006, 0, back + 2.6, s * Math.PI / 2);
    pr.s.box(0.5, 0.36, 0.01, 0, 1.55, 0, '#e8e0c8', { jitter: 0, noFooting: true });
    pr.s.box(0.44, 0.1, 0.012, 0, 1.43, 0.002, '#7fb0b8', { jitter: 0, noFooting: true });
    for (let i = 0; i < 3; i++) pr.s.blade(0.2 + i * 0.04, 0.17 - i * 0.03, -0.12 + i * 0.12, 1.47, 0.008, i % 2 ? '#5f8a6a' : '#3f6a5a', { jitter: 0 });
    pr.s.cyl(0.035, 0.01, 0.15, 1.64, 0.008, '#d6382e', { seg: 8, rot: [Math.PI / 2, 0, 0], noFooting: true });
    pr.s.frame(0.52, 0.38, 0.016, 0.025, 0, 1.55, 0.004, '#4d2e1d');
    if (s < 0) {
      const fan = k.at(outer + 0.012, 0, back + 3.2, Math.PI / 2);
      fan.s.cyl(0.13, 0.01, 0, 1.45, 0, '#d8c48a', { seg: 10, rot: [Math.PI / 2, 0, 0], noFooting: true });
      fan.s.rod(0, 1.32, 0.01, 0, 1.15, 0.01, 0.012, VP.bambooDark, { seg: 3, jitter: 0, noFooting: true });
    }
    // the bedroom bulb
    const bx = cx, bz = (back + ROW) / 2;
    k.s.rod(bx, HH - FH + 0.2, bz, bx, 2.35, bz, 0.005, '#222', { seg: 3, jitter: 0, noFooting: true });
    k.s.cone(0.1, 0.06, bx, 2.32, bz, '#ecebe4', { seg: 8, jitter: 0 });
    k.d.ball(0.04, bx, 2.3, bz, '#ffe2a0', { glow: GLOW.windows, detail: 0, jitter: 0 });
    addHalo(k.p(bx, 2.28, bz), 1.6, GLOW.windows);
    // slippers by the bed
    for (const dx of [-0.07, 0.07]) k.s.box(0.08, 0.02, 0.18, cx + 0.25 + dx, 0.01, back + 0.46 * PL.bed + 0.62 * PL.bed + 0.3, s < 0 ? '#3a3a44' : '#d9473f', { jitter: 0, noFooting: true });
  }
  void r;
}

/** 眠床: a carved wooden canopy bed with a red-and-gold front valance, panelled sides, a mosquito
 * net hung round, a straw mat, a folded flowered quilt and two pillows. Centred, length along X,
 * the open side toward +Z. */
function canopyBed(k: KitT, quilt: ColorLike, side: number, size = 1): void {
  const L = 1.26 * size, Wd = 0.84 * size, H = 1.72 * Math.sqrt(size), deck = 0.42;
  const wood = '#6e4630', dark = '#4d2e1d';
  // the frame: posts, rails, deck
  for (const x of [-L / 2, L / 2]) for (const z of [-Wd / 2, Wd / 2]) k.s.box(0.06, H, 0.06, x, H / 2, z, wood, { jitter: 0 });
  k.s.box(L, 0.12, Wd, 0, deck - 0.06, 0, wood, { jitter: 0 });
  k.s.box(L + 0.06, 0.18, 0.04, 0, 0.18, Wd / 2, dark, { jitter: 0 });
  k.s.box(L + 0.1, 0.06, Wd + 0.1, 0, H, 0, wood, { jitter: 0, noFooting: true });
  // panelled back and ends up to shoulder height
  k.s.box(L, 0.5, 0.03, 0, deck + 0.25, -Wd / 2, wood, { jitter: 0, noFooting: true });
  for (const x of [-L / 2, L / 2]) k.s.box(0.03, 0.5, Wd, x, deck + 0.25, 0, wood, { jitter: 0, noFooting: true });
  // the carved valance across the front (眉板): red lacquer with gold
  k.s.box(L, 0.22, 0.04, 0, H - 0.13, Wd / 2, P.lacquer, { jitter: 0, noFooting: true });
  k.s.frame(L - 0.04, 0.2, 0.045, 0.03, 0, H - 0.13, Wd / 2 + 0.003, P.gold);
  for (let i = 0; i < 5; i++) k.s.ball(0.035, -L / 2 + 0.18 + i * (L - 0.36) / 4, H - 0.13, Wd / 2 + 0.02, i % 2 ? P.goldBright : P.gold, { detail: 0, scale: [1.4, 0.8, 0.4], jitter: 0 });
  // mosquito net: back and ends above the panels, the front gathered at the posts on hooks
  const nh = H - deck - 0.55, ny = deck + 0.5 + nh / 2;
  k.s.box(L - 0.04, nh, 0.008, 0, ny, -Wd / 2 + 0.02, P.net, { jitter: 0, noFooting: true });
  for (const x of [-L / 2, L / 2]) k.s.box(0.008, nh, Wd - 0.04, x - Math.sign(x) * 0.02, ny, 0, P.net, { jitter: 0, noFooting: true });
  // soft pleats in the gauze, a darker hem along the top
  for (let i = 0; i < 9; i++) k.s.box(0.035, nh, 0.012, -L / 2 + 0.1 + i * (L - 0.2) / 8, ny, -Wd / 2 + 0.03, '#dfe3e0', { jitter: 0, noFooting: true });
  for (const x of [-L / 2, L / 2]) for (let i = 0; i < 5; i++) k.s.box(0.012, nh, 0.035, x - Math.sign(x) * 0.03, ny, -Wd / 2 + 0.12 + i * (Wd - 0.24) / 4, '#dfe3e0', { jitter: 0, noFooting: true });
  k.s.box(L, 0.05, 0.012, 0, H - 0.06, -Wd / 2 + 0.03, '#b8c4c8', { jitter: 0, noFooting: true });
  // gold trim on the panelled back and ends
  k.s.frame(L - 0.08, 0.42, 0.04, 0.025, 0, deck + 0.25, -Wd / 2 + 0.02, P.gold);
  for (const x of [-L / 2 + 0.1, L / 2 - 0.1]) {
    k.s.taper(x, H - 0.25, Wd / 2 - 0.04, x - Math.sign(x) * 0.02, deck + 0.3, Wd / 2 - 0.05, 0.045, 0.025, P.net, { seg: 5, jitter: 0, noFooting: true });
    k.s.rod(x, deck + 0.75, Wd / 2 - 0.02, x - Math.sign(x) * 0.08, deck + 0.75, Wd / 2 - 0.02, 0.008, CS.goldBright, { seg: 3, jitter: 0, noFooting: true });
  }
  // the straw mat, a folded quilt and pillows
  k.s.box(L - 0.06, 0.04, Wd - 0.06, 0, deck + 0.02, 0, P.mat, { jitter: 0, noFooting: true });
  // the red cotton quilt with big peonies (大红花被), folded at the foot
  k.s.box(0.5, 0.12, 0.42, side * 0.3, deck + 0.1, -0.12, quilt, { jitter: 0.01, noFooting: true });
  for (let i = 0; i < 4; i++) {
    const fx = side * 0.3 + (i - 1.5) * 0.11, fz = -0.2 + (i % 2) * 0.16;
    k.s.ball(0.045, fx, deck + 0.16, fz, i % 2 ? '#f2a0b0' : P.quiltFlower, { detail: 0, scale: [1, 0.15, 1], jitter: 0 });
    k.s.box(0.06, 0.004, 0.025, fx + 0.05, deck + 0.163, fz + 0.03, '#3f8a4a', { rot: [0, 0.6, 0], jitter: 0, noFooting: true });
  }
  k.s.box(0.5, 0.025, 0.42, side * 0.3, deck + 0.04, -0.12, '#f2efe6', { jitter: 0, noFooting: true });
  for (const z of [-0.18, 0.12]) k.s.box(0.18, 0.08, 0.3, -side * 0.48, deck + 0.08, z * 0.6, '#f4efe2', { jitter: 0, noFooting: true });
  // the low step in front (脚踏)
  k.s.box(L * 0.8, 0.12, 0.24, 0, 0.06, Wd / 2 + 0.16, wood, { jitter: 0 });
  k.c.box(L + 0.1, H, Wd + 0.1, 0, H / 2, 0);
}

/** The treadle sewing machine (蝴蝶牌): iron legs and treadle, a wooden top, the black head with gold. */
function sewingMachine(k: KitT): void {
  for (const s of [-1, 1]) {
    k.s.box(0.04, 0.66, 0.36, s * 0.3, 0.33, 0, P.iron, { jitter: 0 });
    k.s.cyl(0.13, 0.03, s * 0.3, 0.25, 0.0, P.iron, { rot: [0, 0, Math.PI / 2], seg: 10, noFooting: true });
  }
  k.s.box(0.4, 0.03, 0.22, 0, 0.12, 0.05, P.iron, { rot: [0.25, 0, 0], jitter: 0, noFooting: true });
  k.s.box(0.72, 0.04, 0.42, 0, 0.68, 0, '#8a5a3a', { jitter: 0 });
  k.s.box(0.3, 0.12, 0.42, 0.18, 0.6, 0, '#7a4a2e', { jitter: 0, noFooting: true });
  const head = k.at(-0.05, 0.7, -0.04);
  head.s.box(0.34, 0.07, 0.11, 0, 0.035, 0, '#1e1e22', { jitter: 0, noFooting: true });
  head.s.box(0.07, 0.2, 0.1, 0.15, 0.17, 0, '#1e1e22', { jitter: 0, noFooting: true });
  head.s.box(0.3, 0.07, 0.09, 0.02, 0.27, 0, '#1e1e22', { jitter: 0, noFooting: true });
  head.s.box(0.06, 0.12, 0.08, -0.12, 0.2, 0, '#1e1e22', { jitter: 0, noFooting: true });
  head.s.box(0.2, 0.02, 0.092, 0.02, 0.27, 0, CS.goldBright, { jitter: 0, noFooting: true });
  head.s.cyl(0.05, 0.03, 0.2, 0.24, 0, '#aeb3b8', { rot: [0, 0, Math.PI / 2], seg: 10, noFooting: true });
  head.s.cyl(0.015, 0.05, -0.04, 0.31, 0, '#e8dcc0', { seg: 6, noFooting: true });
  // a cloth on the table, a bright reel
  k.s.box(0.24, 0.006, 0.18, 0.15, 0.703, 0.06, '#7fa6c8', { rot: [0, 0.3, 0], jitter: 0, noFooting: true });
  k.c.box(0.74, 0.9, 0.44, 0, 0.45, 0);
}

/** 食糜: supper on the eight-immortals table — the clay pot of rice porridge, braised goose, a
 * radish omelette (菜脯卵), greens, fish balls, a bowl and chopsticks at each side. */
function supperDishes(k: KitT): void {
  const top = 0.69;
  k.s.cyl(0.11, 0.12, 0, top, 0.05, '#6e2c20', { seg: 10, rTop: 0.13, noFooting: true });
  k.s.cyl(0.12, 0.01, 0, top + 0.11, 0.05, '#f2eee2', { seg: 10, noFooting: true });
  k.d.ball(0.05, 0.02, top + 0.2, 0.05, '#f8f6f0', { detail: 0, scale: [1, 1.6, 1], jitter: 0 });
  const dish = (x: number, z: number, food: string, r = 0.09) => {
    k.s.cyl(r, 0.015, x, top, z, '#f2efe6', { seg: 8, noFooting: true });
    k.s.cyl(r * 0.75, 0.025, x, top + 0.015, z, food, { seg: 8, rTop: r * 0.6, noFooting: true });
  };
  dish(0.22, 0.12, '#9a5a2e', 0.1);
  dish(-0.22, 0.14, '#e8b84a');
  dish(0.24, -0.1, '#4f8a3f', 0.08);
  dish(-0.05, 0.28, '#efe6d2', 0.08);
  for (const [x, z] of [[0.3, 0.3], [-0.3, 0.3], [0.32, -0.05], [-0.32, -0.05]] as const) {
    k.s.cyl(0.04, 0.035, x, top, z, '#f2efe6', { seg: 7, rTop: 0.05, noFooting: true });
    k.s.rod(x + 0.04, top + 0.01, z - 0.05, x + 0.06, top + 0.01, z + 0.07, 0.005, '#c9a46a', { seg: 3, jitter: 0, noFooting: true });
  }
}

// ------------------------------------------------------------------ night

/** The doorway lamp in the recess: lit when you are home at night. */
function doorLamp(g: KitT): void {
  g.s.rod(0, DOORWALL - 0.05, -R + 0.24, 0, DOORWALL - 0.16, -R + 0.24, 0.006, '#222', { seg: 3, jitter: 0, noFooting: true });
  g.d.ball(0.05, 0, DOORWALL - 0.2, -R + 0.24, '#ffd48a', { glow: GLOW.homePlayer, detail: 0, jitter: 0 });
  addHalo(g.p(0, DOORWALL - 0.2, -R + 0.3), 0.7, GLOW.homePlayer);
}

/** The full-size rooms fill with warm lamplight at night: big soft glows under the lamps. */
function lights(g: KitT): void {
  doorLamp(g);
  addHalo(g.p(0, FH + 1.9, HALL_Z), 2.6, GLOW.windows);
  addHalo(g.p(0, FT + 1.8, (WELL_F + WELL_B) / 2), 1.8, GLOW.windows);
}

/** Outside the full-size house's door: the porch and steps, then the bright afternoon (a glowing
 * screen that dims with the day), and walls that keep you on the porch. */
function porch(g: KitT): void {
  const z = 2.2, wdt = PL.w + 6, ht = DOORWALL + 4;
  g.d.box(wdt, ht, 0.05, 0, ht / 2 - 1.2, z, '#fff4dc', { glow: GLOW.homeDaylight, jitter: 0, noFooting: true });
  g.s.block(-PL.w / 2 - 3, -1.25, 0, PL.w / 2 + 3, -0.3, z, '#cfc6b2', { jitter: 0 });
  g.c.block(-PL.w / 2 - 3, -0.3, z - 0.3, PL.w / 2 + 3, ht, z);
  for (const s of [-1, 1]) g.c.block(s < 0 ? -PL.w / 2 - 3 : PL.w / 2, -0.3, 0, s < 0 ? -PL.w / 2 : PL.w / 2 + 3, ht, z);
}
