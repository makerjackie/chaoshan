import { decal } from './cards';
import { Matrix4, Mesh, Vector3, type ShaderMaterial } from 'three';
import { createToonMaterial } from '../art/toon';
import type { Ctx, Kit as KitT } from './context';
import { Kit, Part } from './context';
import { Collector, CollectorSink, Layer, mulberry32, polyPrim, shade, type ColorLike } from './kit';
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
  /** Width across the front and depth back from it. */
  w: 5.4, d: 5.4,
  /** The door wall stands this far behind the wing fronts (the recess). */
  recess: 0.5,
} as const;

const HW = HOME.w / 2, D = HOME.d, R = HOME.recess;
const T = 0.16;           // outer walls
const IT = 0.12;          // inner walls
const WX = 1.1;           // centre line of the wing / hall side walls
const ROW = -2.5;         // where the wings end and the hall row begins
const DW = 0.95, DH = 1.8; // the front door
/** Floor levels above the house base: wings and porch, sky-well (sunk), hall row (raised a step). */
const FW = 0.2, FT = 0.1, FH = 0.3;
/** Wall tops: wings, the door wall, hall row (eaves). */
const WH = FW + 2.25, DOORWALL = 2.62, HH = FH + 2.45;
const HALL_RISE = 1.0, WING_RISE = 0.6;
const HALL_Z = (ROW + -D) / 2, HALL_D = D + ROW;
/** The eight-immortals table, in front of the altar (supper is laid on it after dark). */
const TABLE_Z = -D + T + 0.82;
/** The big bedrooms' doors open off the front of the hall's side walls. */
const BED_DOOR = [-3.2, -2.6] as const, BED_MID = (BED_DOOR[0] + BED_DOOR[1]) / 2;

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
  /** True while a world point is inside the house (behind the door wall). */
  contains(point: Vector3): boolean;
  /** True over the house's footprint and its front steps, at any height (the camera leaving with you). */
  covers(point: Vector3): boolean;
  /** Camera collision may pass through the house's own walls and roof while indoors. */
  passable(point: Vector3): boolean;
  /** 0 = roof on (outside) … 1 = roof gone (the camera is in the rooms). */
  setCutaway(amount: number): void;
  /** Hall floor centre (for the supper table and story beats). */
  hall: Vector3;
  /** World point of a house-local spot (x east, y above the base, z out of the front). */
  point(x: number, y: number, z: number): Vector3;
}

let current: HomeInterior | undefined;
/** The player's family home, once the world is built (undefined in worlds without it). */
export function homeInterior(): HomeInterior | undefined { return current; }

/** Dither a material away as `uCutaway` rises (the same 4×4 pattern the foliage uses). */
function cutawayMaterial(name: string, uniform: { value: number }): ShaderMaterial {
  const material = createToonMaterial({ vertexColors: true, name });
  material.uniforms.uCutaway = uniform;
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace(/void main\(\) \{/, `uniform float uCutaway;
  void main() {
    if (uCutaway > 0.001) {
      vec2 cutCell = mod(floor(gl_FragCoord.xy), 4.0);
      float cutBayer = mod(cutCell.x * 4.0 + cutCell.y * 9.0 + cutCell.x * cutCell.y * 3.0, 16.0) / 16.0;
      if (uCutaway > cutBayer + 0.03) discard;
    }`);
  };
  material.customProgramCacheKey = () => `${name}:cutaway`;
  return material;
}

/** Granny's house, inside and out. `frame` is the district frame of laocuo; the house's front
 * face is centred on its local (x, 0). */
export function buildHome(ctx: Ctx, frame: Frame, x: number, element: Element = 'metal'): void {
  const { b } = ctx;
  const center = b.frameOn(frame, x, -D / 2);
  const zone = b.kit(center, 'laocuo');
  // the base sits on the highest ground under the footprint (the planet curves away 0.17 at the edges)
  let base = -Infinity;
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) base = Math.max(base, zone.groundY(i * HW / 2, j * D / 4));
  base = Math.max(0, base);
  const root = center.matrix;
  const wallCol = new Collector('plain', mulberry32(611));
  const timberCol = new Collector('plain', mulberry32(612));
  const roofCol = new Collector('plain', mulberry32(613));
  const layer = (c: Collector) => new Layer(new CollectorSink(c), root);
  const shift = (k: KitT) => k.at(0, base, D / 2);
  const g = shift(zone);
  const w = shift(new Kit(center, layer(wallCol), zone.d, zone.f, zone.g, zone.c));
  const t = shift(new Kit(center, layer(timberCol), zone.d, zone.f, zone.g, zone.c));
  const r = shift(new Kit(center, layer(roofCol), layer(roofCol), zone.f, zone.g, zone.c));
  const rand = mulberry32(617);

  shell(g, w, t, r, element);
  courtyard(g, rand);
  hall(g, rand);
  kitchen(g, rand);
  study(g, rand);
  bedrooms(g, rand);
  lights(g);

  // ---- the house's own meshes
  const cut = { value: 0 };
  const walls = createToonMaterial({ vertexColors: true, name: 'HomeWalls', nearFade: 0.55 });
  const timber = createToonMaterial({ vertexColors: true, name: 'HomeTimber', nearFade: 0.55, castShadow: false });
  const roof = cutawayMaterial('HomeRoof', cut);
  const meshes: Mesh[] = [];
  for (const [collector, material, name] of [[wallCol, walls, 'HomeWalls'], [timberCol, timber, 'HomeTimber'], [roofCol, roof, 'HomeRoof']] as const) {
    const geometry = collector.build();
    if (!geometry) continue;
    const mesh = new Mesh(geometry, material);
    mesh.name = name;
    ctx.group.add(mesh);
    meshes.push(mesh);
    b.triangles += collector.triangles;
  }
  const roofMesh = meshes.find(m => m.name === 'HomeRoof');

  // ---- supper in the hall from dusk (the porridge you are called home for)
  const hallPoint = g.p(0, FH, -3.6);
  const supperFrame = makeFrame(g.p(0, FH, TABLE_Z), new Vector3(0, 0, 1).transformDirection(root));
  const supper = new Part(ctx, ctx.group, supperFrame, new Vector3(), 71);
  supper.group.matrixAutoUpdate = false;
  supper.group.matrix.copy(supperFrame.matrix);
  supperDishes(supper.kit);
  supper.mount();
  supper.group.visible = false;
  b.onTime(day => { supper.group.visible = day > 0.6; });

  // ---- indoors test in the house frame
  const inverse = new Matrix4().copy(g.s.base ? new Matrix4().multiplyMatrices(root, g.s.base) : root).invert();
  const local = new Vector3();
  const toLocal = (p: Vector3) => local.copy(p).applyMatrix4(inverse);
  current = {
    contains(point) {
      const q = toLocal(point);
      return q.x > -HW + 0.05 && q.x < HW - 0.05 && q.z < -R - 0.1 && q.z > -D + 0.05 && q.y > -1 && q.y < 3;
    },
    covers(point) {
      const q = toLocal(point);
      return q.x > -HW && q.x < HW && q.z < 0.3 && q.z > -D;
    },
    passable(point) {
      const q = toLocal(point);
      return q.x > -HW - 0.45 && q.x < HW + 0.45 && q.z < 0.6 && q.z > -D - 0.45 && q.y < HH + HALL_RISE + 0.6;
    },
    setCutaway(amount) {
      cut.value = Math.min(1, Math.max(0, amount));
      if (roofMesh) roofMesh.visible = cut.value < 0.97;
    },
    hall: hallPoint,
    point: (px, py, pz) => g.p(px, py, pz),
  };
  // supper on the stove after dark
  b.emitter('kitchen', g.p(-1.9, 1.2, -1.0), { reach: 8, from: 0.62 });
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

function shell(g: KitT, w: KitT, t: KitT, r: KitT, element: Element): void {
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
  const drop = FW - Math.min(0, g.groundY(0, 0.45)); // the yard under the steps, relative to the base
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
  g.s.box(HOME.w + 0.02, 0.42, 0.02, 0, 0.21, back - 0.01, CS.granite, { jitter: 0 });
  g.s.box(HOME.w + 0.01, 0.22, 0.02, 0, 0.56, back - 0.015, '#c9c0ac', { jitter: 0 });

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
    g.s.box(0.014, DH * 0.2, DW * 0.26, lx + s * 0.032, FW + DH * 0.54, lz, CS.gold, { jitter: 0, noFooting: true });
    g.d.ball(0.035, lx + s * 0.04, FW + DH * 0.5, lz + DW / 4 - 0.07, CS.goldBright, { detail: 0, jitter: 0 });
  }
  // the inside of the door wall: the heaven-and-earth censer on a little shelf (天地父母), red paper behind
  const shelfX = -0.9;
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
      { a: -1.3, b: -0.6, y0: FW, y1: FW + 1.72 },
    ]);
    g.s.box(0.06, 1.2, R * 0.8, s * (WX - IT / 2 - 0.03), 0.95, -R / 2, CS.granite, { jitter: 0, noFooting: true });
    latticeWindow(g, 'z', -1.95, s * WX, FW + 1.45, 0.55, 0.5, IT, GLOW.windows);
    // the door frame into the wing room, with a 福 on the lintel side facing the sky-well
    for (const z of [-1.3, -0.6]) g.s.box(IT + 0.03, 1.74, 0.05, s * WX, FW + 0.87, z + (z < -1 ? 0.025 : -0.025), P.timber, { jitter: 0, noFooting: true });
    g.s.box(IT + 0.03, 0.06, 0.75, s * WX, FW + 1.75, -0.95, P.timber, { jitter: 0, noFooting: true });
    fu(g.at(s * (WX - s * (IT / 2 + 0.01)), 0, -0.95, -s * Math.PI / 2), 0, FW + 2.0, 0, 0.2);
    // cross wall between wing room and bedroom (full hall-row height)
    const ox0 = s < 0 ? -HW + T : WX + IT / 2, ox1 = s < 0 ? -WX - IT / 2 : HW - T;
    wallRun(w, 'x', ox0, ox1, ROW - IT / 2, ROW + IT / 2, 0, HH, wall);
    // hall partition with the bedroom door
    wallRun(w, 'z', -D + T, ROW - IT / 2, x0, x1, 0, HH, wall, [{ a: BED_DOOR[0], b: BED_DOOR[1], y0: FH, y1: FH + 1.75 }]);
    for (const z of BED_DOOR) g.s.box(IT + 0.03, 1.77, 0.05, s * WX, FH + 0.885, z + (z === BED_DOOR[0] ? 0.025 : -0.025), P.timber, { jitter: 0, noFooting: true });
    g.s.box(IT + 0.03, 0.06, 0.7, s * WX, FH + 1.78, BED_MID, P.timber, { jitter: 0, noFooting: true });
    // a cotton door curtain half drawn in the bedroom door
    g.f.box(0.012, 1.05, 0.32, s * (WX + IT / 2 + 0.02), FH + 1.2, BED_DOOR[0] + 0.17, s < 0 ? '#d9cfae' : '#b9cbd9', { sway: 0.15, swayHeight: 2.0, jitter: 0 });
    fu(g.at(s * (WX - IT / 2 - 0.01), 0, BED_MID, -s * Math.PI / 2), 0, FH + 2.02, 0, 0.2);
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
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
    const sx = (WX * 2 - IT - 0.24) / 4, sz = (ROW - (-R - T) + 0.0 - 0.24) / 3;
    g.s.box(sx - 0.02, 0.02, Math.abs(sz) - 0.02, -WX + IT / 2 + 0.12 + (i + 0.5) * sx, FT, -R - T - 0.12 + (j + 0.5) * sz, (i + j) % 2 ? CS.granite : '#c4bfb1', { jitter: 0.02, noFooting: true });
  }
  for (const s of [-1, 1]) g.s.block(s * (WX - IT / 2) - (s > 0 ? 0.12 : 0), FT, ROW, s * (WX - IT / 2) + (s < 0 ? 0.12 : 0), FW, -R - T, CS.graniteDark, { jitter: 0, noFooting: true });
  g.s.block(-WX + IT / 2, FT, -R - T - 0.12, WX - IT / 2, FW, -R - T, CS.graniteDark, { jitter: 0, noFooting: true });
  g.s.block(-WX + IT / 2, FT, ROW, WX - IT / 2, FH - 0.1, ROW + 0.18, CS.granite, { jitter: 0, noFooting: true });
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
    g.s.cyl(0.07, HH - FH, s * (WX - IT / 2 - 0.09), FH, ROW + 0.05, P.lacquer, { seg: 8, noFooting: true });
    g.s.cyl(0.1, 0.08, s * (WX - IT / 2 - 0.09), FH, ROW + 0.05, CS.granite, { seg: 8, noFooting: true });
    lantern(g, s * 0.62, HH - 0.48, ROW + 0.1, 0.13, 0.08);
  }
  // spring couplets on the hall columns
  for (const s of [-1, 1]) {
    const cx = s * (WX - IT / 2 - 0.09);
    g.s.box(0.14, 1.1, 0.01, cx, FH + 1.3, ROW + 0.125, CS.couplet, { jitter: 0, noFooting: true });
    sign(g, s < 0 ? '春满人间百花吐' : '福临门第喜事多', 0.12, 1.06, cx, FH + 1.3, ROW + 0.131, { bg: CS.couplet, fg: CS.coupletInk, font: 'kai', vertical: true, weight: 700 });
  }

  // ---- roofs (dissolve indoors) with the timber and tile undersides that stay
  tiledRoof(r, HOME.w, HALL_D, HH, HALL_RISE, 0, HALL_Z, { mosaic: 2, ribStep: 0.16 });
  for (const s of [-1, 1]) tiledRoof(r, HW - WX, -ROW, WH, WING_RISE, s * (HW + WX) / 2, ROW / 2, { ridge: 'z', mosaic: 1, overhang: 0.16, ribStep: 0.16 });
  // roof volumes keep the outdoor camera out of the attic
  g.c.block(-HW, HH, -D, HW, HH + HALL_RISE * 0.8, ROW);
  for (const s of [-1, 1]) g.c.block(s < 0 ? -HW : WX, WH, ROW, s < 0 ? -WX : HW, WH + WING_RISE * 0.7, 0);

  // hall row timber: ridge beam, purlins, rafters, trusses on the partitions; the tile underside
  const slope = Math.atan2(HALL_RISE, HALL_D / 2), slab = Math.hypot(HALL_D / 2, HALL_RISE);
  const inner = HOME.w - 2 * T;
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
}

// ------------------------------------------------------------------ the sky-well

function courtyard(g: KitT, r: () => number): void {
  const zf = -R - T - 0.12;      // front curb
  // (the front of the sky-well stays clear: the wing-room doors open there)
  // the big water jar on the kitchen side, a gourd ladle on its lid
  const jar = g.at(-0.72, FT, -1.62);
  jar.s.cyl(0.24, 0.5, 0, 0, 0, '#5a4636', { seg: 10, rTop: 0.28 });
  jar.s.cyl(0.29, 0.04, 0, 0.5, 0, VP.wood, { seg: 10 });
  jar.s.ball(0.07, 0.08, 0.6, 0.02, '#d9b86a', { detail: 0, scale: [1, 0.6, 1.2], jitter: 0 });
  jar.s.rod(0.1, 0.58, -0.05, 0.22, 0.6, -0.16, 0.012, '#b8963e', { seg: 3, jitter: 0, noFooting: true });
  jar.c.cyl(0.28, 0.56, 0, 0, 0, undefined, { seg: 8 });
  // the aluminium basin on a low stool with a washboard
  const wash = g.at(-0.6, FT, -2.18);
  wash.s.box(0.3, 0.2, 0.26, 0, 0.1, 0, '#c94f5a', { jitter: 0 });
  wash.s.cyl(0.2, 0.08, 0, 0.2, 0, '#c4c8cc', { seg: 10, rTop: 0.24, noFooting: true });
  wash.s.cyl(0.21, 0.01, 0, 0.27, 0, '#7fa6b8', { seg: 10, noFooting: true });
  wash.s.box(0.18, 0.36, 0.03, 0.2, 0.2, -0.12, '#c9a46a', { rot: [0.25, 0, -0.35], jitter: 0, noFooting: true });
  // pot plants along the far corner and the hall step: orchid, aloe, a jasmine, a rubber plant
  const pots: [number, number, 'tall' | 'aloe' | 'bush' | 'orchid'][] = [[0.86, -2.28, 'tall'], [-0.9, -2.32, 'orchid'], [0.9, -1.48, 'aloe']];
  for (const [x, z, kind] of pots) {
    const p = g.at(x, FT, z);
    const big = kind === 'tall';
    p.s.cyl(big ? 0.15 : 0.11, big ? 0.24 : 0.16, 0, 0, 0, kind === 'orchid' ? '#2f6f9e' : '#9a5a3a', { seg: 8, rTop: big ? 0.17 : 0.13 });
    p.s.cyl(big ? 0.15 : 0.11, 0.02, 0, big ? 0.22 : 0.15, 0, '#5a4030', { seg: 8, noFooting: true });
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
  rattanChair(g.at(0.62, FT, -1.9, -Math.PI / 2 - 0.35));
  // the drain in the front corner: a granite slab with a coin-shaped grate
  g.s.box(0.2, 0.012, 0.2, 0.82, FT + 0.012, zf - 0.08, CS.graniteDark, { jitter: 0, noFooting: true });
  g.s.cyl(0.06, 0.006, 0.82, FT + 0.018, zf - 0.08, '#2f3533', { seg: 10, noFooting: true });
  g.s.box(0.035, 0.008, 0.035, 0.82, FT + 0.024, zf - 0.08, CS.graniteDark, { jitter: 0, noFooting: true });
  // washing on a bamboo pole across the sky-well, resting on two hooks
  const poleY = FW + 1.95, poleZ = -1.25;
  g.s.rod(-WX + IT / 2, poleY, poleZ, WX - IT / 2, poleY + 0.04, poleZ, 0.022, VP.bamboo, { seg: 5, jitter: 0, noFooting: true });
  const clothes: [number, number, number, ColorLike][] = [[-0.68, 0.36, 0.5, '#3c6fb4'], [-0.22, 0.42, 0.62, '#f2efe6'], [0.2, 0.3, 0.42, '#c94f5a'], [0.55, 0.26, 0.55, '#7a9a5a']];
  for (const [x, wdt, h, col] of clothes) g.f.box(wdt, h, 0.015, x, poleY - h / 2 - 0.02, poleZ, col, { sway: 0.5, swayHeight: poleY, jitter: 0 });
  // a pair of small shorts and plastic sandals by the step
  g.f.box(0.18, 0.2, 0.012, 0.86, poleY - 0.12, poleZ, '#2f4f8a', { sway: 0.5, swayHeight: poleY, jitter: 0 });
  for (const [x, z] of [[-0.15, ROW + 0.32], [-0.05, ROW + 0.34]]) g.s.box(0.07, 0.02, 0.17, x, FT + 0.01, z, '#3f7fb8', { rot: [0, 0.2, 0], jitter: 0, noFooting: true });
}

// ------------------------------------------------------------------ the hall

function hall(g: KitT, r: () => number): void {
  const backFace = -D + T;
  const h = g.at(0, FH, 0);
  // ---- the ancestral altar: a long lacquered table against the back wall, the shrine on it
  const at = h.at(0, 0, backFace + 0.2);
  const tw = 1.55, th = 0.75;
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
  const sw = 0.92, shh = 0.7, sd = 0.28;
  sh.s.box(sw, 0.06, sd, 0, 0.03, 0, P.lacquer, { jitter: 0, noFooting: true });
  sh.s.box(sw, shh, 0.03, 0, shh / 2, -sd / 2 + 0.015, P.lacquerDark, { jitter: 0, noFooting: true });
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
  wall.s.box(0.62, 0.46, 0.01, 0, 1.96, 0, '#c9372b', { jitter: 0, noFooting: true });
  wall.s.frame(0.62, 0.46, 0.014, 0.045, 0, 1.96, 0.004, P.gold);
  wall.s.frame(0.5, 0.34, 0.014, 0.012, 0, 1.96, 0.006, P.goldBright);
  wall.s.box(0.92, 0.2, 0.04, 0, 2.33, 0.01, CS.lacquer, { jitter: 0, noFooting: true });
  wall.s.frame(0.92, 0.2, 0.045, 0.025, 0, 2.33, 0.012, P.gold);
  sign(wall, '祖德流芳', 0.82, 0.15, 0, 2.33, 0.034, { bg: CS.lacquer, fg: CS.goldBright, font: 'kai', weight: 700 });
  for (const s of [-1, 1]) {
    wall.s.box(0.15, 0.8, 0.01, s * 0.62, 1.85, 0, CS.couplet, { jitter: 0, noFooting: true });
    sign(wall, s < 0 ? '祖德源流远' : '宗功世泽长', 0.13, 0.76, s * 0.62, 1.85, 0.007, { bg: CS.couplet, fg: CS.coupletInk, font: 'kai', vertical: true, weight: 700 });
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
  const tea = h.at(-0.75, 0, -3.62);
  teaTable(tea.at(0, 0, 0, Math.PI / 2));
  clayStove(h.at(-0.86, 0, -4.06));
  thermos(tea, -0.12, 0, -0.42);
  bambooChair(h.at(-0.26, 0, -3.62, -Math.PI / 2), 0.34);
  // ---- the television on its cabinet (east), under a lace cover; granny's rattan chair in the
  // front corner of the hall, looking out over the sky-well
  tvCabinet(h.at(WX - IT / 2 - 0.22, 0, -3.62, -Math.PI / 2));
  // ---- the hall walls: the clock, the calendar, family photos, the fluorescent tube
  const east = (z: number) => h.at(WX - IT / 2 - 0.005, 0, z, -Math.PI / 2);
  const west = (z: number) => h.at(-WX + IT / 2 + 0.005, 0, z, Math.PI / 2);
  wallClock(east(-3.62), 1.95);
  calendar(east(-4.6), 1.5);
  photos(west(-4.3), 1.5, r);
  tube(west(-4.25), 2.15);
  // the ceiling fan hanging from the ridge
  const fan = h.at(0, 0, -3.6);
  const fy = HH - FH + HALL_RISE - 0.2;
  fan.s.rod(0, fy, 0, 0, 2.42, 0, 0.012, '#d8d4c8', { seg: 4, jitter: 0, noFooting: true });
  fan.s.cyl(0.08, 0.08, 0, 2.35, 0, '#e6e2d4', { seg: 10, noFooting: true });
  fan.s.cyl(0.04, 0.04, 0, 2.31, 0, '#c9c3b0', { seg: 8, noFooting: true });
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 + 0.4;
    fan.s.box(0.28, 0.01, 0.07, Math.cos(a) * 0.19, 2.36, -Math.sin(a) * 0.19, '#ecebe4', { rot: [0.08, a, 0], jitter: 0, noFooting: true });
  }
  // the broom and dustpan in the corner by the bedroom door
  const broom = h.at(WX - IT / 2 - 0.1, 0, ROW - 0.12, 0.3);
  broom.s.rod(0, 0.25, 0, 0.05, 1.15, -0.05, 0.012, VP.bamboo, { seg: 3, jitter: 0 });
  broom.s.box(0.18, 0.28, 0.06, 0, 0.14, 0, '#c9a860', { rot: [0.1, 0, 0.1], jitter: 0.04 });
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
  const st = k.at(wx + 0.31, 0, -0.95);
  const sl = 1.25, sd = 0.62, sh = 0.72;
  st.s.box(sd, sh, sl, 0, sh / 2, 0, '#e3dccb', { jitter: 0.01 });
  st.s.box(sd + 0.03, 0.05, sl + 0.03, 0, sh + 0.02, 0, '#c9c3b5', { jitter: 0, noFooting: true });
  st.s.box(0.02, 0.24, sl, sd / 2 + 0.005, 0.12, 0, '#a9553f', { jitter: 0.02, noFooting: true });
  for (const [z, rad, kind] of [[0.28, 0.27, 'wok'], [-0.32, 0.2, 'pot']] as const) {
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
  g.s.box(0.26, WH + WING_RISE + 0.5, 0.26, wx + 0.15, (WH + WING_RISE + 0.5) / 2, -0.32 - T, '#e3dccb', { jitter: 0.01 });
  g.s.box(0.3, 0.06, 0.3, wx + 0.15, WH + WING_RISE + 0.52, -0.32 - T, CS.tileDark, { jitter: 0, noFooting: true });
  // the kitchen god's red paper above the stove, a little incense cup
  k.s.box(0.006, 0.3, 0.22, wx + 0.004, 1.35, -0.95, CS.couplet, { jitter: 0, noFooting: true });
  k.s.box(0.12, 0.025, 0.12, wx + 0.06, 1.12, -0.95, P.timber, { jitter: 0, noFooting: true });
  k.s.cyl(0.035, 0.05, wx + 0.06, 1.135, -0.95, '#a8823a', { seg: 6, noFooting: true });
  // utensils on nails: a ladle, a wire strainer, a bamboo basket
  for (const [z, kind] of [[-1.45, 'ladle'], [-1.62, 'strainer']] as const) {
    k.s.rod(wx + 0.02, 1.3, z, wx + 0.02, 1.0, z, 0.008, kind === 'ladle' ? '#c4c8cc' : VP.bamboo, { seg: 3, jitter: 0, noFooting: true });
    k.s.cyl(0.05, 0.02, wx + 0.04, 0.96, z, kind === 'ladle' ? '#c4c8cc' : '#d8c890', { seg: 8, noFooting: true });
  }
  // firewood tied in bundles between the stove and the door, a broom against the wall
  firewoodBundle(k.at(-1.62, 0, -T - 0.32, Math.PI), r);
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
  const cb = k.at(ix - 0.19, 0, -1.98, -Math.PI / 2);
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
  k.s.rod(-1.85, WH - FW, -1.1, -1.85, 1.9, -1.1, 0.005, '#222', { seg: 3, jitter: 0, noFooting: true });
  k.d.ball(0.045, -1.85, 1.86, -1.1, '#ffe2a0', { glow: GLOW.windows, detail: 0, jitter: 0 });
  addHalo(k.p(-1.85, 1.86, -1.1), 1.2, GLOW.windows);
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
  const desk = k.at((ix + ex) / 2 + 0.1, 0, -T - 0.25, Math.PI);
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
  const stool = k.at((ix + ex) / 2 + 0.1, 0, -T - 0.7);
  stool.s.box(0.3, 0.035, 0.24, 0, 0.36, 0, '#9a6a42', { jitter: 0 });
  for (const [x, z] of [[-0.12, -0.09], [0.12, -0.09], [-0.12, 0.09], [0.12, 0.09]]) stool.s.box(0.03, 0.36, 0.03, x, 0.18, z, '#7a4a2e', { jitter: 0 });
  // the schoolbag dropped on the stool
  stool.s.box(0.24, 0.22, 0.12, 0, 0.49, 0, '#2f6f9e', { rot: [0, 0.3, 0], jitter: 0, noFooting: true });
  stool.s.box(0.2, 0.07, 0.124, 0, 0.44, 0, '#d6382e', { rot: [0, 0.3, 0], jitter: 0, noFooting: true });
  // certificates of merit (奖状) pasted on the east wall
  for (let i = 0; i < 3; i++) {
    const z = -0.75 - i * 0.48, y = 1.55 + (i % 2) * 0.06;
    k.s.box(0.006, 0.3, 0.42, ex - 0.004, y, z, '#f8f0d0', { jitter: 0, noFooting: true });
    k.s.box(0.008, 0.26, 0.38, ex - 0.006, y, z, '#e6c46a', { jitter: 0, noFooting: true });
    k.s.box(0.01, 0.22, 0.34, ex - 0.008, y, z, '#fbf6e2', { jitter: 0, noFooting: true });
    sign(k.at(ex - 0.012, 0, z, -Math.PI / 2), '奖状', 0.2, 0.08, 0, y + 0.05, 0, { bg: '#fbf6e2', fg: '#c8302a', font: 'song', weight: 700 });
  }
  // the family bicycle (二八大杠) parked along the east wall
  bicycle(k.at(ex - 0.22, 0, -1.55, Math.PI / 2), C.coal, { basket: false, collide: true });
  // farm things in the back: a conical bamboo hat on a nail, a hoe, nested baskets
  k.s.cone(0.22, 0.12, ix + 0.4, 1.55, ROW + IT / 2 + 0.03, '#d8c48a', { seg: 10, rot: [Math.PI / 2, 0, 0], jitter: 0 });
  k.s.rod(ix + 0.12, 0.0, ROW + IT / 2 + 0.1, ix + 0.08, 1.2, ROW + IT / 2 + 0.06, 0.016, '#9a7a4a', { seg: 4, jitter: 0 });
  k.s.box(0.18, 0.12, 0.02, ix + 0.12, 0.06, ROW + IT / 2 + 0.16, '#5a5f6a', { rot: [0.6, 0, 0], jitter: 0, noFooting: true });
  for (let i = 0; i < 3; i++) k.s.cyl(0.2 - i * 0.015, 0.14, ix + 0.62, i * 0.05, ROW + IT / 2 + 0.25, VP.bambooDark, { seg: 10, rTop: 0.24 - i * 0.015, caps: 'none' });
  k.c.cyl(0.22, 0.3, ix + 0.62, 0, ROW + IT / 2 + 0.25, undefined, { seg: 6 });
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
    canopyBed(k.at(cx, 0, back + 0.46), s < 0 ? P.quilt : '#e07a5f', s);
    // granny's room: the camphor chest and the treadle sewing machine; the parents': the big wardrobe
    if (s < 0) {
      const chest = k.at(outer - s * 0.23, 0, -3.65, Math.PI / 2);
      chest.s.box(0.62, 0.36, 0.4, 0, 0.18, 0, P.camphor, { jitter: 0.01 });
      chest.s.box(0.64, 0.05, 0.42, 0, 0.36, 0, shade(P.camphor, -0.1), { jitter: 0, noFooting: true });
      for (const x of [-0.3, 0.3]) for (const y of [0.04, 0.32]) chest.s.box(0.05, 0.05, 0.43, x, y, 0, CS.goldBright, { jitter: 0, noFooting: true });
      chest.s.box(0.08, 0.06, 0.02, 0, 0.3, 0.21, CS.goldBright, { jitter: 0, noFooting: true });
      // a folded red blanket and a sewing basket on the chest
      chest.s.box(0.4, 0.06, 0.3, -0.05, 0.415, 0, '#c84a4a', { jitter: 0, noFooting: true });
      chest.c.box(0.64, 0.45, 0.42, 0, 0.22, 0);
      sewingMachine(k.at(outer + 0.5, 0, ROW - IT / 2 - 0.26, Math.PI));
    } else {
      const wr = k.at(outer - 0.23, 0, -3.6, -Math.PI / 2);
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
    const pr = k.at(inner + s * 0.006, 0, -3.85, s * Math.PI / 2);
    pr.s.box(0.5, 0.36, 0.01, 0, 1.55, 0, '#e8e0c8', { jitter: 0, noFooting: true });
    pr.s.box(0.44, 0.1, 0.012, 0, 1.43, 0.002, '#7fb0b8', { jitter: 0, noFooting: true });
    for (let i = 0; i < 3; i++) pr.s.blade(0.2 + i * 0.04, 0.17 - i * 0.03, -0.12 + i * 0.12, 1.47, 0.008, i % 2 ? '#5f8a6a' : '#3f6a5a', { jitter: 0 });
    pr.s.cyl(0.035, 0.01, 0.15, 1.64, 0.008, '#d6382e', { seg: 8, rot: [Math.PI / 2, 0, 0], noFooting: true });
    pr.s.frame(0.52, 0.38, 0.016, 0.025, 0, 1.55, 0.004, '#4d2e1d');
    if (s < 0) {
      const fan = k.at(outer + 0.012, 0, -3.05, Math.PI / 2);
      fan.s.cyl(0.13, 0.01, 0, 1.45, 0, '#d8c48a', { seg: 10, rot: [Math.PI / 2, 0, 0], noFooting: true });
      fan.s.rod(0, 1.32, 0.01, 0, 1.15, 0.01, 0.012, VP.bambooDark, { seg: 3, jitter: 0, noFooting: true });
    }
    // the bedroom bulb
    const bx = cx, bz = -3.85;
    k.s.rod(bx, HH - FH + 0.2, bz, bx, 1.95, bz, 0.005, '#222', { seg: 3, jitter: 0, noFooting: true });
    k.s.cone(0.1, 0.06, bx, 1.92, bz, '#ecebe4', { seg: 8, jitter: 0 });
    k.d.ball(0.04, bx, 1.9, bz, '#ffe2a0', { glow: GLOW.windows, detail: 0, jitter: 0 });
    addHalo(k.p(bx, 1.88, bz), 1.15, GLOW.windows);
    // slippers by the bed
    for (const dx of [-0.07, 0.07]) k.s.box(0.08, 0.02, 0.18, cx + 0.25 + dx, 0.01, back + 1.05, s < 0 ? '#3a3a44' : '#d9473f', { jitter: 0, noFooting: true });
  }
  void r;
}

/** 眠床: a carved wooden canopy bed with a red-and-gold front valance, panelled sides, a mosquito
 * net hung round, a straw mat, a folded flowered quilt and two pillows. Centred, length along X,
 * the open side toward +Z. */
function canopyBed(k: KitT, quilt: ColorLike, side: number): void {
  const L = 1.26, Wd = 0.84, H = 1.72, deck = 0.42;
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

function lights(g: KitT): void {
  // the doorway lamp in the recess: lit when you are home at night
  g.s.rod(0, DOORWALL - 0.05, -R + 0.24, 0, DOORWALL - 0.16, -R + 0.24, 0.006, '#222', { seg: 3, jitter: 0, noFooting: true });
  g.d.ball(0.05, 0, DOORWALL - 0.2, -R + 0.24, '#ffd48a', { glow: GLOW.homePlayer, detail: 0, jitter: 0 });
  addHalo(g.p(0, DOORWALL - 0.2, -R + 0.3), 0.7, GLOW.homePlayer);
  // the rooms fill with warm lamplight at night: big soft glows under the lamps
  addHalo(g.p(0, FH + 1.5, -3.8), 1.9, GLOW.windows);
  addHalo(g.p(0, FT + 1.6, -1.5), 1.2, GLOW.windows);
}
