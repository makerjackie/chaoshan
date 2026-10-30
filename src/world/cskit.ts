import { decal } from './cards';
import { Shape } from 'three';
import type { Kit } from './context';
import { shade, shapePrim, type ColorLike } from './kit';
import { GLOW } from './materials';
import { addHalo } from './halos';
import { sign } from './signs';

/** Chaoshan architecture parts shared by every district: grey tiled roofs with a
 * ceramic-mosaic ridge (嵌瓷), the five-element gable tops (厝角头), the courtyard
 * house types (下山虎, 四点金), arcade bays (骑楼), stone archways (牌坊), red
 * lanterns and spring couplets. Everything is authored in a local frame: origin on
 * the ground at the middle of the front face, +Z out of the front, +Y up.
 * Colors come from docs/research/culture.md §0.3. */

export const CS = {
  tile: '#6e7472', tileDark: '#565b59', tileRib: '#7f8583',
  plaster: '#e9e2d0', plasterShade: '#ddd4bf', shell: '#c9bca4',
  granite: '#b9b4a6', graniteDark: '#9d988b',
  gold: '#c8952f', goldBright: '#e0b24a', lacquer: '#2b211c',
  red: '#c8402f', green: '#2e7d5b', blue: '#2f6f9e', yellow: '#e0a62e', pink: '#d98a8a', white: '#f4efe6',
  qilouCream: '#d9c9a8', qilouGrey: '#cfc9bb', qilouBlue: '#9fb9bd', qilouGreen: '#a9bfa5', qilouPink: '#d8b3a4',
  lantern: '#d6382e', lanternGold: '#f2c94c', couplet: '#d6382e', coupletInk: '#f2c94c',
  door: '#3b2a22', doorRed: '#8f2e24', timber: '#6b4a35', brick: '#a9553f',
  window: '#33404a', shutterGreen: '#4f7f6a', shutterBlue: '#5a7d95',
} as const;

const MOSAIC = [CS.red, CS.green, CS.blue, CS.yellow, CS.pink, CS.white];

export type Element = 'metal' | 'wood' | 'water' | 'fire' | 'earth';

/** Top outline of a five-element gable (厝角头) from x = -0.5 to 0.5, as y values above
 * the eave line, for a gable 1 wide whose plain triangle peak would sit at y = 0.5. */
function gableTop(element: Element, x: number): number {
  const a = Math.abs(x);
  switch (element) {
    case 'metal': return 0.42 * Math.sqrt(Math.max(0, 1 - (a / 0.5) ** 2)) + 0.06; // round
    case 'wood': return a < 0.3 ? 0.58 - 0.6 * (a / 0.3) ** 2 * 0.25 : 0.43 * (0.5 - a) / 0.2; // tall, round-headed
    case 'water': return (0.5 - a) * 0.75 + 0.07 * Math.sin(a * 37) + 0.04; // rippling steps
    case 'fire': return (0.5 - a) * 1.25 + 0.08 * Math.max(0, Math.sin(a * 30)); // sharp flame peak
    case 'earth': return a < 0.24 ? 0.4 : 0.4 * (0.5 - a) / 0.26; // flat top
  }
}

/** The gable-end silhouette: a rectangle w × h with the element top above it, extruded t
 * along +Z from z. Outline in the XY plane, centered on x. */
function gablePrim(element: Element, rise: number) {
  // `rise` is relative to the wall height (the prim is scaled by h)
  return shapePrim(`gable:${element}:${rise.toFixed(3)}`, () => {
    const s = new Shape();
    s.moveTo(-0.5, 0);
    s.lineTo(0.5, 0);
    s.lineTo(0.5, 1);
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const x = 0.5 - i / steps;
      s.lineTo(x, 1 + rise * gableTop(element, x) / 0.5);  // gableTop peaks near 0.5
    }
    s.lineTo(-0.5, 0);
    return s;
  });
}

/** A gable-end wall with a five-element top (厝角头): plaster with a dark painted border
 * following the roofline and a small mosaic flower at the peak. Wall `w` wide, eave at
 * `h`, top rising `rise` more; `t` thick; centered at (x, z) facing +Z. */
export function gableEnd(k: Kit, element: Element, w: number, h: number, rise: number, t: number, x: number, z: number, wall: ColorLike = CS.plaster, lite = false): void {
  k.s.shape(gablePrim(element, rise / h), w, h, t, x, 0, z - t / 2, wall);
  if (lite) {
    // background house: the dark roofline border, one rosette and the white frieze band
    k.s.shape(gablePrim(element, (rise + 0.06) / (h + 0.04)), w + 0.1, h + 0.04, t * 0.8, x, 0, z - t * 0.42, CS.tileDark);
    k.d.ball(0.07, x, h + rise * gableTop(element, 0) / 0.5 - 0.26, z + t / 2 + 0.01, CS.red, { detail: 0, scale: [1, 1, 0.3], jitter: 0 });
    k.s.box(w + 0.02, 0.16, t + 0.02, x, h - 0.12, z, CS.white, { jitter: 0 });
    return;
  }
  // painted border: a slightly larger dark copy just behind, peeking out along the top
  k.s.shape(gablePrim(element, (rise + 0.06) / (h + 0.04)), w + 0.1, h + 0.04, t * 0.8, x, 0, z - t * 0.42, CS.tileDark);
  // the peak ornament (楚花): a small mosaic rosette and two scrolls under the peak
  const py = h + rise * gableTop(element, 0) / 0.5 - 0.26;
  k.d.ball(0.075, x, py, z + t / 2 + 0.01, CS.red, { detail: 0, scale: [1, 1, 0.3], jitter: 0 });
  k.d.ball(0.04, x, py, z + t / 2 + 0.03, CS.yellow, { detail: 0, scale: [1, 1, 0.4], jitter: 0 });
  for (const s of [-1, 1]) k.d.ball(0.05, x + s * 0.15, py - 0.05, z + t / 2 + 0.01, s < 0 ? CS.green : CS.blue, { detail: 0, scale: [1.5, 0.6, 0.3], jitter: 0 });
  // white plaster band under the eave line, the classic painted frieze
  k.s.box(w + 0.02, 0.16, t + 0.02, x, h - 0.12, z, CS.white, { jitter: 0 });
  for (let i = 0; i < 5; i++) k.d.box(0.12, 0.08, 0.01, x - w * 0.36 + i * w * 0.18, h - 0.12, z + t / 2 + 0.012, MOSAIC[i % MOSAIC.length], { jitter: 0 });
}

export interface RoofOptions {
  /** Ridge runs along local X (default) or Z. */
  ridge?: 'x' | 'z';
  overhang?: number;
  /** Upturned swallowtail ridge ends (temples, halls) instead of a plain ridge. */
  swallow?: boolean;
  /** Mosaic ornaments along the ridge (嵌瓷): 0 none, 1 flowers, 2 flowers + a pearl and dragons. */
  mosaic?: 0 | 1 | 2;
  color?: ColorLike;
  ribs?: boolean;
  /** Spacing of the tile ribs (default 0.2; background houses use wider). */
  ribStep?: number;
}

/** Grey tiled gable roof over a w × d footprint whose walls top out at y, rising `rise`.
 * Two tile slabs, tile ribs down the slope, a fat white-edged ridge, optional
 * swallowtail ends and ceramic-mosaic ornaments. */
export function tiledRoof(k: Kit, w: number, d: number, y: number, rise: number, x: number, z: number, o: RoofOptions = {}): void {
  const along = o.ridge ?? 'x';
  const over = o.overhang ?? 0.22;
  const len = (along === 'x' ? w : d) + over * 2;
  const half = (along === 'x' ? d : w) / 2 + over;
  const slope = Math.atan2(rise, half);
  const slab = Math.hypot(half, rise);
  const color = o.color ?? CS.tile;
  const r = (k2: Kit) => k2;
  const kk = along === 'x' ? k.at(x, y, z) : k.at(x, y, z, Math.PI / 2);
  for (const side of [-1, 1]) {
    // slab center halfway down the slope on this side
    const cz = side * half / 2, cy = rise / 2;
    r(kk).s.box(len, 0.07, slab + 0.02, 0, cy + 0.035, cz, side < 0 ? color : shade(color, -0.04), { rot: [side * slope, 0, 0], jitter: 0 });
    if (o.ribs !== false) {
      const n = Math.max(3, Math.floor(len / (o.ribStep ?? 0.16)));
      for (let i = 0; i < n; i++) {
        const rx = -len / 2 + (i + 0.5) * len / n;
        // a row of round cover tiles (筒瓦): a slim open prism riding the slab, its end showing at the eave
        kk.s.rib(0.06, 0.045, slab, rx, cy + 0.065, cz, i % 3 ? CS.tileRib : CS.tileDark, { rot: [side * slope, side > 0 ? Math.PI : 0, 0], jitter: 0 });
      }
    }
    // eave board: a thin dark line under the tiles, and the white lime the tile ends are set in
    kk.s.box(len, 0.08, 0.06, 0, 0.02, side * (half - 0.02), CS.tileDark, { jitter: 0 });
    kk.s.box(len + 0.01, 0.03, 0.07, 0, 0.075, side * (half - 0.03), CS.white, { rot: [side * slope, 0, 0], jitter: 0 });
  }
  // ridge: a fat grey beam with a white edge line
  kk.s.box(len + 0.04, 0.16, 0.2, 0, rise + 0.08, 0, CS.tileDark, { jitter: 0 });
  kk.s.box(len + 0.06, 0.04, 0.22, 0, rise + 0.12, 0, CS.white, { jitter: 0 });
  if (o.swallow) {
    for (const s of [-1, 1]) {
      // the swallowtail: two upturned forks at each end
      kk.s.box(0.5, 0.1, 0.16, s * (len / 2 + 0.12), rise + 0.2, 0, CS.tileDark, { rot: [0, 0, s * 0.45], jitter: 0 });
      kk.s.box(0.32, 0.07, 0.1, s * (len / 2 + 0.3), rise + 0.36, 0.06, CS.tileDark, { rot: [0.2, 0, s * 0.8], jitter: 0 });
      kk.s.box(0.32, 0.07, 0.1, s * (len / 2 + 0.3), rise + 0.36, -0.06, CS.tileDark, { rot: [-0.2, 0, s * 0.8], jitter: 0 });
    }
  }
  const mosaic = o.mosaic ?? 1;
  if (mosaic > 0) {
    // ceramic flowers along the ridge sides
    const n = Math.max(2, Math.floor(len / 0.55));
    for (let i = 0; i < n; i++) {
      const rx = -len / 2 + (i + 0.5) * len / n;
      for (const s of [-1, 1]) kk.d.box(0.09, 0.06, 0.012, rx, rise + 0.08, s * 0.106, MOSAIC[(i + (s > 0 ? 2 : 0)) % MOSAIC.length], { jitter: 0 });
    }
  }
  if (mosaic === 2) {
    // 嵌瓷 on the ridge: two phoenixes over peonies in broken porcelain, painted on both faces
    const mw = Math.min(len * 0.7, 2.8), mh = mw / 3;
    for (const s of [-1, 1]) decal(kk.s, 'qianci-ridge', mw, mh, 0, rise + 0.16 + mh / 2, s * 0.006, { rot: [0, s > 0 ? 0 : Math.PI, 0] });
  }
}

/** A red round lantern hanging from a short cord at (x, y, z): gold caps, a tassel, glowing at night. */
export function lantern(k: Kit, x: number, y: number, z: number, r = 0.16, cord = 0.18, glow = true): void {
  k.s.rod(x, y, z, x, y - cord, z, 0.008, CS.lacquer, { seg: 3, jitter: 0, noFooting: true });
  const cy = y - cord - r;
  if (glow) k.d.ball(r, x, cy, z, CS.lantern, { glow: GLOW.lamps, detail: 1, scale: [1, 0.86, 1], jitter: 0 });
  else k.s.ball(r, x, cy, z, CS.lantern, { detail: 1, scale: [1, 0.86, 1], jitter: 0 });
  k.s.cyl(r * 0.45, 0.04, x, cy + r * 0.82, z, CS.lanternGold, { seg: 8, jitter: 0, noFooting: true });
  k.s.cyl(r * 0.45, 0.04, x, cy - r * 0.88, z, CS.lanternGold, { seg: 8, jitter: 0, noFooting: true });
  k.s.cyl(r * 0.12, r * 0.9, x, cy - r * 0.88 - r * 0.9, z, CS.lantern, { seg: 5, rTop: r * 0.05, jitter: 0, noFooting: true });
  if (glow) addHalo(k.p(x, cy, z), r * 4, GLOW.lamps);
}

const COUPLETS: [string, string, string][] = [
  ['天增岁月人增寿', '春满乾坤福满门', '四季平安'],
  ['一帆风顺年年好', '万事如意步步高', '吉星高照'],
  ['和顺一门有百福', '平安二字值千金', '万象更新'],
  ['门迎百福福星照', '户纳千祥祥云开', '出入平安'],
];

/** Red spring couplets around a door `w` wide whose lintel is at `h`, on a wall face at z. */
export function couplets(k: Kit, x: number, z: number, w: number, h: number, variant = 0): void {
  const [left, right, top] = COUPLETS[variant % COUPLETS.length];
  const cw = Math.min(0.2, w * 0.24), ch = Math.min(1.3, h * 0.8);
  const style = { bg: CS.couplet, fg: CS.coupletInk, font: 'kai' as const, vertical: true, weight: 700 };
  k.s.box(cw, ch, 0.012, x + w / 2 + cw / 2 + 0.05, h - ch / 2 - 0.05, z + 0.006, CS.couplet, { jitter: 0 });
  k.s.box(cw, ch, 0.012, x - w / 2 - cw / 2 - 0.05, h - ch / 2 - 0.05, z + 0.006, CS.couplet, { jitter: 0 });
  sign(k, right, cw * 0.92, ch * 0.96, x + w / 2 + cw / 2 + 0.05, h - ch / 2 - 0.05, z + 0.014, style);
  sign(k, left, cw * 0.92, ch * 0.96, x - w / 2 - cw / 2 - 0.05, h - ch / 2 - 0.05, z + 0.014, style);
  k.s.box(w * 0.9, 0.2, 0.012, x, h + 0.14, z + 0.006, CS.couplet, { jitter: 0 });
  sign(k, top, w * 0.86, 0.18, x, h + 0.14, z + 0.014, { bg: CS.couplet, fg: CS.coupletInk, font: 'kai', weight: 700 });
}

/** A pair of red door leaves `w` wide, `h` tall, on a wall face at z. With `gods` (the main
 * doors) they carry the painted leaves: brass rings and rows of studs (no door gods drawn);
 * otherwise plain leaves with a brass ring each. */
export function doorLeaves(k: Kit, x: number, z: number, w: number, h: number, color: ColorLike = CS.doorRed, gods = true): void {
  for (const s of [-1, 1]) {
    k.s.box(w / 2 - 0.02, h, 0.05, x + s * w / 4, h / 2, z + 0.025, color, { jitter: 0 });
    if (!gods) k.d.ball(0.035, x + s * 0.06, h * 0.5, z + 0.06, CS.goldBright, { detail: 0, jitter: 0 });
  }
  if (gods) decal(k.s, 'red-door', w, h, x, h / 2, z + 0.054);
}

/** A black-and-gold carved panel (金漆木雕): lacquer ground with raised gold scrollwork. */
export function goldPanel(k: Kit, w: number, h: number, x: number, y: number, z: number): void {
  k.s.box(w, h, 0.04, x, y, z, CS.lacquer, { jitter: 0 });
  k.s.frame(w, h, 0.05, 0.035, x, y, z + 0.005, CS.gold);
  // the painted carving (pavilions, peonies, scrolls), repeated so it keeps its proportions
  const iw = w - 0.07, ih = h - 0.07, n = Math.max(1, Math.round(iw / ih / 2));
  for (let i = 0; i < n; i++) decal(k.s, 'carved-panel', iw / n, ih, x - iw / 2 + (i + 0.5) * iw / n, y, z + 0.021);
}

/** Small high windows with stone grilles on a back wall facing -Z at z, and a weathered band. */
/** Age on a plain wall: rain streaks down from the eaves, damp and moss along the foot (above the
 * granite skirt), now and then a patch where the lime has fallen off the brick. `k` faces the wall
 * out along +Z with its origin at the foot of the wall's middle; `w` wide, `h` high. A few atlas
 * quads in all. */
export function weather(k: Kit, w: number, h: number, seed: number, o: { streaks?: boolean; damp?: boolean; patch?: boolean; skirt?: number } = {}): void {
  let r = (seed * 9301 + 49297) % 233280;
  const rand = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  const z = 0.007;
  if ((o.streaks ?? true) && rand() < 0.75) {
    const n = w > 3.6 && rand() < 0.5 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const sw = Math.min(w / n * (0.4 + rand() * 0.4), 2.2), sh = Math.min(sw * (0.3 + rand() * 0.2), h * 0.4);
      const x = (i - (n - 1) / 2) * w / n + (rand() - 0.5) * (w / n - sw) * 0.9;
      decal(k.s, 'wall-streaks', sw, sh, x, h - sh / 2 - 0.03, z);
    }
  }
  if (o.damp ?? true) {
    const n = Math.max(1, Math.round(w / 1.5)), dw = w / n, y0 = o.skirt ?? 0.42;
    for (let i = 0; i < n; i++) decal(k.s, 'wall-damp', dw + 0.02, dw / 4, -w / 2 + (i + 0.5) * dw, y0 + dw / 8 - 0.01, z + 0.001 * (i % 2));
  }
  if ((o.patch ?? true) && rand() < 0.45) {
    const ps = 0.3 + rand() * 0.22;
    decal(k.s, 'wall-patch', ps, ps, (rand() - 0.5) * (w - ps - 0.4), 0.7 + rand() * (h - 1.4), z + 0.002);
  }
}

/** Age the back and both side walls of a house `w` by `d` and `h` high (front face at z = 0). */
export function weatherHouse(g: Kit, w: number, d: number, h: number, seed: number, o: { skirt?: number; streaks?: boolean } = {}): void {
  weather(g.at(0, 0, -d - 0.01, Math.PI), w, h, seed, o);
  for (const s of [-1, 1]) weather(g.at(s * (w / 2 + 0.01), 0, -d / 2, s * Math.PI / 2), d, h, seed + 7 * (s + 2), o);
}

function backWindows(k: Kit, w: number, h: number, z: number, glow?: number): void {
  const b = k.at(0, 0, z, Math.PI);
  for (const s of [-1, 1]) {
    const x = s * w * 0.27;
    b.d.box(0.3, 0.3, 0.02, x, h * 0.66, 0.01, CS.window, { glow: glow ?? GLOW.windows, jitter: 0 });
    b.s.frame(0.38, 0.38, 0.04, 0.05, x, h * 0.66, 0.01, CS.granite);
  }
  b.s.box(w + 0.01, 0.22, 0.02, 0, 0.52, 0.005, '#c9c0ac', { jitter: 0 });
}

export interface HouseOptions {
  /** Width across the front and depth back from it (world units). */
  w?: number;
  d?: number;
  wall?: ColorLike;
  gable?: Element;
  /** Collide (default true). */
  collide?: boolean;
  couplet?: number;
  /** Glow channel for its windows at night (default GLOW.windows). */
  glow?: number;
  lanterns?: boolean;
  /** Background house: wider tile ribs, plain lintel board, no lanterns or grille bars. */
  lite?: boolean;
}

/** 下山虎 ("tiger coming down the hill"): a three-sided courtyard house. The front face
 * shows two wing gable ends (厝角头) with a recessed doorway (凹肚门楼) between them; the
 * main hall sits behind a small sky-well. Returns the door point (local) for anchors. */
export function xiashanhu(k: Kit, o: HouseOptions = {}): { door: [number, number, number]; size: [number, number] } {
  const w = o.w ?? 5.0, d = o.d ?? 4.6;
  const wall = o.wall ?? CS.plaster;
  const element = o.gable ?? 'metal';
  const wing = w * 0.22, hallD = d * 0.42;
  const P = 0.16; // plinth
  // stone plinth under everything
  k.s.block(-w / 2 - 0.08, -0.6, -d - 0.08, w / 2 + 0.08, P, 0.08, CS.granite, { jitter: 0.01 });
  const H = 2.15, wingH = 1.95;
  const g = k.at(0, P, 0);
  // main hall across the back, ridge along X
  g.s.box(w, H, hallD, 0, H / 2, -d + hallD / 2, wall, { jitter: 0.01 });
  g.s.box(w + 0.01, 0.42, hallD + 0.01, 0, 0.21, -d + hallD / 2, CS.granite, { jitter: 0 });
  const ribStep = o.lite ? 0.22 : 0.16;
  tiledRoof(g, w, hallD, H, 0.85, 0, -d + hallD / 2, { mosaic: o.lite ? 1 : 2, swallow: false, ribStep });
  for (const s of [-1, 1]) gableEnd(g.at(s * (w / 2 + 0.02), 0, -d + hallD / 2, s * Math.PI / 2), element, hallD + 0.3, H, 0.85, 0.1, 0, 0, wall, o.lite);
  // two wings reaching forward, ridges along Z, gable ends facing the street
  for (const s of [-1, 1]) {
    const cx = s * (w / 2 - wing / 2);
    const wd = d - hallD;
    g.s.box(wing, wingH, wd, cx, wingH / 2, -wd / 2, wall, { jitter: 0.01 });
    g.s.box(wing + 0.01, 0.42, wd + 0.01, cx, 0.21, -wd / 2, CS.granite, { jitter: 0 });
    tiledRoof(g, wing, wd, wingH, 0.6, cx, -wd / 2, { ridge: 'z', mosaic: o.lite ? 0 : 1, overhang: 0.16, ribStep });
    gableEnd(g, element, wing + 0.24, wingH, 0.6, 0.12, cx, 0.02, wall, o.lite);
    // a small window high in the gable end
    // a carved granite grille window, and the mosaic flower at the top of the gable (厝角头)
    decal(g.s, 'stone-window', 0.4, 0.4, cx, wingH * 0.7, 0.092);
    decal(g.s, 'gable-qianci', wing * 0.66, wing * 0.44, cx, wingH + 0.1, 0.095);
  }
  // the plain back wall: two small high grilled windows and a weathered band above the plinth; rain streaks and damp
  backWindows(g, w, H, -d, o.glow);
  weatherHouse(g, w, d, wingH, Math.round(w * 97 + d * 31), { skirt: 0.42 });
  // the recessed doorway wall between the wings, set back 0.42
  const inner = w - 2 * wing;
  const R = 0.42, DH = 1.5, DW = 0.82;
  g.s.box(inner, 2.25, 0.16, 0, 1.125, -R, wall, { jitter: 0.01 });
  g.s.box(inner + 0.01, 0.42, 0.17, 0, 0.21, -R, CS.granite, { jitter: 0 });
  // alcove side walls with carved granite
  for (const s of [-1, 1]) {
    g.s.box(0.12, 2.25, R, s * inner / 2 - s * 0.06, 1.125, -R / 2, wall, { jitter: 0 });
    g.s.box(0.06, 1.3, R * 0.8, s * (inner / 2 - 0.13), 1.0, -R / 2, CS.granite, { jitter: 0 });
  }
  // granite door frame, lintel, carved gold panel above it, and the little door roof
  g.s.frame(DW + 0.24, DH + 0.14, 0.1, 0.12, 0, (DH + 0.14) / 2, -R + 0.1, CS.granite);
  doorLeaves(g, 0, -R + 0.06, DW, DH);
  if (o.lite) {
    g.s.box(inner * 0.7, 0.32, 0.04, 0, DH + 0.42, -R + 0.1, CS.lacquer, { jitter: 0 });
    const n = Math.max(1, Math.floor(inner * 0.66 / 0.56));
    for (let i = 0; i < n; i++) decal(g.s, 'carved-panel', 0.54, 0.27, (i - (n - 1) / 2) * 0.56, DH + 0.42, -R + 0.123);
  } else goldPanel(g, inner * 0.7, 0.26, 0, DH + 0.34, -R + 0.1);
  // 门肚: the painted band at the top of the doorway wall, landscapes and birds-and-flowers in frames
  {
    const fh = 0.26, n = Math.max(1, Math.floor((inner - 0.2) / (fh * 3)));
    for (let i = 0; i < n; i++) decal(g.s, 'eave-frieze', fh * 3, fh, (i - (n - 1) / 2) * fh * 3, 2.09, -R + 0.083);
  }
  g.s.box(inner + 0.3, 0.08, 0.5, 0, 2.3, -R + 0.12, CS.tileDark, { rot: [0.25, 0, 0], jitter: 0 });
  if (!o.lite) for (let i = 0; i < 7; i++) g.s.box(0.05, 0.05, 0.5, -inner / 2 - 0.1 + (i + 0.5) * (inner + 0.2) / 7, 2.34, -R + 0.12, CS.tileRib, { rot: [0.25, 0, 0], jitter: 0 });
  couplets(g, 0, -R + 0.11, DW + 0.24, DH + 0.1, o.couplet ?? 0);
  if (o.lanterns ?? !o.lite) for (const s of [-1, 1]) lantern(g, s * (DW / 2 + 0.36), 2.18, -R + 0.32, 0.14);
  // a granite step at the door
  k.s.block(-DW / 2 - 0.2, -0.4, -R + 0.05, DW / 2 + 0.2, 0.1, 0.2, CS.granite, { jitter: 0 });
  if (o.collide !== false) {
    k.c.block(-w / 2 - 0.08, -0.6, -d - 0.08, w / 2 + 0.08, P + H + 0.9, -R + 0.02);
    for (const s of [-1, 1]) k.c.block(s > 0 ? w / 2 - wing - 0.05 : -w / 2 - 0.08, -0.6, -R, s > 0 ? w / 2 + 0.08 : -w / 2 + wing + 0.05, P + wingH + 0.6, 0.1);
  }
  return { door: [0, 0, 0.35], size: [w, d] };
}

/** 四点金: a square courtyard house with four corner rooms ("four gold points"): front hall
 * with a recessed door, back hall, side rooms at the four corners, two-storey look from outside. */
export function sidianjin(k: Kit, o: HouseOptions = {}): { door: [number, number, number]; size: [number, number] } {
  const w = o.w ?? 6.0, d = o.d ?? 5.6;
  const wall = o.wall ?? CS.plaster;
  const element = o.gable ?? 'water';
  const P = 0.16, H = 2.2;
  k.s.block(-w / 2 - 0.08, -0.6, -d - 0.08, w / 2 + 0.08, P, 0.08, CS.granite, { jitter: 0.01 });
  const g = k.at(0, P, 0);
  // outer walls as one block, then roofs: front hall, back hall (ridges along X), side galleries (along Z)
  g.s.box(w, H, d, 0, H / 2, -d / 2, wall, { jitter: 0.01 });
  g.s.box(w + 0.01, 0.42, d + 0.01, 0, 0.21, -d / 2, CS.granite, { jitter: 0 });
  const hd = d * 0.3;
  const ribStep = o.lite ? 0.22 : 0.16;
  tiledRoof(g, w, hd, H, 0.8, 0, -hd / 2, { mosaic: o.lite ? 0 : 1, ribStep });
  tiledRoof(g, w, hd, H + 0.15, 0.9, 0, -d + hd / 2, { mosaic: o.lite ? 1 : 2, ribStep });
  for (const s of [-1, 1]) tiledRoof(g, w * 0.22, d - 2 * hd, H - 0.1, 0.5, s * (w / 2 - w * 0.11), -d / 2, { ridge: 'z', mosaic: 0, overhang: 0.12, ribStep });
  // the four "gold points": corner gables facing out to the sides
  for (const s of [-1, 1]) for (const zz of [-hd / 2, -d + hd / 2]) gableEnd(g.at(s * (w / 2 + 0.02), 0, zz, s * Math.PI / 2), element, hd + 0.3, H, 0.8, 0.1, 0, 0, wall, o.lite);
  // flat inner courtyard top so the open sky-well does not show a box lid
  g.s.box(w * 0.54, 0.06, d - 2 * hd - 0.1, 0, H + 0.03, -d / 2, CS.tileDark, { jitter: 0 });
  backWindows(g, w, H, -d, o.glow);
  weatherHouse(g, w, d, H, Math.round(w * 89 + d * 37), { skirt: 0.42 });
  // the corner gables carry the mosaic flower too
  for (const s of [-1, 1]) for (const zz of [-hd / 2, -d + hd / 2]) decal(g.at(s * (w / 2 + 0.13), 0, zz, s * Math.PI / 2).s, 'gable-qianci', hd * 0.6, hd * 0.4, 0, H + 0.12, 0);
  // recessed front door
  const R = 0.36, DH = 1.55, DW = 0.86;
  g.s.box(DW + 0.9, H + 0.02, R, 0, H / 2, -R / 2 + 0.01, CS.plasterShade, { jitter: 0 });
  g.s.frame(DW + 0.24, DH + 0.14, 0.1, 0.12, 0, (DH + 0.14) / 2, 0.02, CS.granite);
  doorLeaves(g, 0, -0.02, DW, DH);
  if (o.lite) g.s.box(DW + 0.6, 0.3, 0.04, 0, DH + 0.38, 0.03, CS.lacquer, { jitter: 0 });
  else goldPanel(g, DW + 0.6, 0.3, 0, DH + 0.38, 0.03);
  couplets(g, 0, 0.03, DW + 0.24, DH + 0.1, o.couplet ?? 1);
  for (const s of [-1, 1]) {
    if (o.lanterns ?? !o.lite) lantern(g, s * (DW / 2 + 0.4), H - 0.02, 0.22, 0.14);
    // front windows: granite grilles
    const wx = s * w * 0.32;
    g.d.box(0.42, 0.42, 0.02, wx, 1.35, 0.01, CS.window, { glow: o.glow ?? GLOW.windows, jitter: 0 });
    g.s.frame(0.52, 0.52, 0.05, 0.06, wx, 1.35, 0.01, CS.granite);
    if (!o.lite) for (let i = 0; i < 4; i++) g.s.box(0.03, 0.42, 0.03, wx - 0.15 + i * 0.1, 1.35, 0.03, CS.granite, { jitter: 0 });
    else decal(g.s, 'stone-window', 0.42, 0.42, wx, 1.35, 0.024);
  }
  k.s.block(-DW / 2 - 0.2, -0.4, -0.02, DW / 2 + 0.2, 0.1, 0.28, CS.granite, { jitter: 0 });
  if (o.collide !== false) k.c.block(-w / 2 - 0.08, -0.6, -d - 0.08, w / 2 + 0.08, P + H + 1.0, 0.02);
  return { door: [0, 0, 0.45], size: [w, d] };
}

export interface BayOptions {
  /** Bay width (along the street) and arcade depth. */
  w?: number;
  depth?: number;
  floors?: number;
  color?: ColorLike;
  trim?: ColorLike;
  shutters?: ColorLike;
  /** Pediment (山花) shape over this bay. */
  crest?: 'arch' | 'step' | 'flat' | 'scroll';
  /** Shop sign over the arcade (Chinese text). */
  shop?: string;
  shopColor?: ColorLike;
  glow?: number;
  collide?: boolean;
  /** Background bay: no shutters, no door mullions, a coarser arch. */
  lite?: boolean;
}

/** One bay of a 骑楼 (arcade house): the ground-floor walkway behind two square columns
 * and an arch, shop front at the back of the walkway, two or three upper floors with tall
 * shuttered windows, a parapet with a pediment. The street side is +Z; the bay spans
 * x ∈ [-w/2, w/2]; the building goes back to z = -depth - 3. Returns the walkway point. */
export function qilouBay(k: Kit, o: BayOptions = {}): { walk: [number, number, number]; window: [number, number, number] } {
  const w = o.w ?? 1.9, depth = o.depth ?? 1.2, floors = o.floors ?? 3;
  const color = o.color ?? CS.qilouCream, trim = o.trim ?? CS.white;
  const H1 = 1.9, Hn = 1.45, back = 2.6;
  const top = H1 + (floors - 1) * Hn;
  // columns at the street edge
  for (const s of [-1, 1]) {
    k.s.box(0.24, H1 - 0.01, 0.24, s * (w / 2 - 0.12), (H1 - 0.01) / 2, -0.12, color, { jitter: 0 });
    k.s.box(0.3, 0.14, 0.3, s * (w / 2 - 0.12), 0.07, -0.12, CS.granite, { jitter: 0 });
    k.s.box(0.3, 0.12, 0.3, s * (w / 2 - 0.12), H1 - 0.06, -0.12, trim, { jitter: 0 });
  }
  // arch between the columns: a beam with a shallow curve made of short tilted blocks
  const span = w - 0.48;
  const arcN = o.lite ? 3 : 6;
  for (let i = 0; i < arcN; i++) {
    const t0 = i / arcN, t1 = (i + 1) / arcN;
    const x0 = -span / 2 + span * t0, x1 = -span / 2 + span * t1;
    const y0 = H1 - 0.36 * Math.sin(Math.PI * t0) ** 0.5 * 0 - 0.3 + 0.3 * Math.sin(Math.PI * t0), y1 = H1 - 0.3 + 0.3 * Math.sin(Math.PI * t1);
    k.s.box(Math.hypot(x1 - x0, y1 - y0) + 0.02, 0.1, 0.22, (x0 + x1) / 2, (y0 + y1) / 2 - 0.05, -0.12, trim, { rot: [0, 0, Math.atan2(y1 - y0, x1 - x0)], jitter: 0 });
  }
  // walkway ceiling and floor tiles
  k.s.box(w, 0.12, depth + 0.24, 0, H1 + 0.06, -depth / 2, color, { jitter: 0 });
  k.s.box(w, 0.05, depth, 0, 0.02, -depth / 2 - 0.12, '#c8bfae', { jitter: 0, noFooting: true });
  // Nanyang cement tiles (花砖) on the walkway
  if (!o.lite) {
    const t = depth / 2, nx = Math.max(1, Math.round(w / t));
    for (let i = 0; i < nx; i++) for (let j = 0; j < 2; j++) decal(k.s, 'tile-floor', w / nx, t, -w / 2 + (i + 0.5) * w / nx, 0.046, -0.12 - (j + 0.5) * t, { rot: [-Math.PI / 2, 0, 0] });
  }
  // shop front at the back of the walkway: wooden folding doors, a counter, a sign
  const sf = k.at(0, 0, -depth - 0.12);
  sf.s.box(w, H1, 0.1, 0, H1 / 2, -0.05, shade(color, -0.06), { jitter: 0 });
  // looking into the shop: shelves of jars, biscuit tins and baskets, lit at night
  decal(sf.d, 'shop-interior', w - 0.5, H1 - 0.45, 0, (H1 - 0.45) / 2 + 0.05, 0.012, { glow: o.glow ?? GLOW.windows });
  // the folding doors stacked open at both sides
  if (!o.lite) for (const i of [0, 1, 3, 4]) sf.s.box(0.06, H1 - 0.45, 0.04, (i < 2 ? -1 : 1) * ((w - 0.5) / 2 - 0.04 - (i % 3 === 0 ? 0 : 0.07)), (H1 - 0.45) / 2 + 0.05, 0.03, CS.timber, { jitter: 0 });
  if (o.shop) {
    sf.s.box(w - 0.2, 0.3, 0.05, 0, H1 - 0.2, 0.03, o.shopColor ?? CS.lacquer, { jitter: 0 });
    sign(sf, o.shop, w - 0.3, 0.24, 0, H1 - 0.2, 0.06, { bg: (o.shopColor ?? CS.lacquer) as string, fg: CS.goldBright, font: 'kai', weight: 800 });
  }
  // upper floors: facade wall flush with the street edge
  const shutters = o.shutters ?? CS.shutterGreen;
  for (let f = 1; f < floors; f++) {
    const y0 = H1 + (f - 1) * Hn;
    k.s.box(w, Hn, 0.16, 0, y0 + Hn / 2 + 0.12, -0.08, color, { jitter: 0.008 });
    k.s.box(w + 0.04, 0.08, 0.22, 0, y0 + 0.14, -0.06, trim, { jitter: 0 });
    // two tall windows with arched heads and green shutters
    for (const s of [-1, 1]) {
      const wx = s * w * 0.22;
      k.d.box(0.36, 0.8, 0.02, wx, y0 + 0.72, 0.01, CS.window, { glow: o.glow ?? GLOW.windows, jitter: 0 });
      k.s.frame(0.46, 0.9, 0.05, 0.05, wx, y0 + 0.72, 0.0, trim);
      k.s.ball(0.23, wx, y0 + 1.16, -0.02, trim, { detail: 0, scale: [1, 0.45, 0.25], jitter: 0 });
      if (o.lite) continue;
      k.s.box(0.17, 0.78, 0.03, wx - 0.31, y0 + 0.72, 0.03, shutters, { rot: [0, 0.5, 0], jitter: 0 });
      k.s.box(0.17, 0.78, 0.03, wx + 0.31, y0 + 0.72, 0.03, shutters, { rot: [0, -0.5, 0], jitter: 0 });
    }
  }
  // parapet + pediment
  const py = top + 0.12;
  k.s.box(w, 0.5, 0.16, 0, py + 0.25, -0.08, color, { jitter: 0 });
  k.s.box(w + 0.06, 0.08, 0.24, 0, py + 0.52, -0.06, trim, { jitter: 0 });
  const crest = o.crest ?? 'arch';
  if (crest === 'arch') k.s.ball(w * 0.28, 0, py + 0.52, -0.08, color, { detail: 1, scale: [1, 0.7, 0.18], jitter: 0 });
  else if (crest === 'step') { k.s.box(w * 0.5, 0.26, 0.16, 0, py + 0.69, -0.08, color, { jitter: 0 }); k.s.box(w * 0.24, 0.2, 0.16, 0, py + 0.9, -0.08, color, { jitter: 0 }); }
  else if (crest === 'scroll') for (const s of [-1, 1]) k.s.ball(0.16, s * w * 0.18, py + 0.62, -0.08, trim, { detail: 0, scale: [1, 1, 0.3], jitter: 0 });
  // the building body behind the facade
  k.s.box(w, top + 0.3, back, 0, (top + 0.3) / 2, -depth - 0.22 - back / 2, shade(color, -0.04), { jitter: 0 });
  k.s.box(w + 0.02, 0.1, back + depth, 0, top + 0.35, -(back + depth) / 2 - 0.1, CS.tileDark, { jitter: 0 });
  if (o.collide !== false) {
    for (const s of [-1, 1]) k.c.box(0.26, H1, 0.26, s * (w / 2 - 0.12), H1 / 2, -0.12);
    k.c.box(w, H1 + 0.3, 0.6, 0, (H1 + 0.3) / 2, -depth - 0.45);
    k.c.box(w, top + 0.6, back, 0, (top + 0.6) / 2, -depth - 0.22 - back / 2);
    k.c.box(w, 0.4, depth + 0.3, 0, H1 + 0.2, -depth / 2);
  }
  return { walk: [0, 0, -depth / 2], window: [w * 0.22, H1 + 0.2, 0.15] };
}

/** A granite memorial archway (石牌坊): `bays` openings (1 or 3), posts with drum stones,
 * tiled roofs on each bay, a carved name plaque in the middle. Spans local X, faces ±Z. */
export function paifang(k: Kit, text: string, o: { w?: number; h?: number; bays?: 1 | 3 } = {}): void {
  const w = o.w ?? 4.2, h = o.h ?? 3.2, bays = o.bays ?? 3;
  const xs = bays === 3 ? [-w / 2, -w / 6, w / 6, w / 2] : [-w / 2, w / 2];
  for (const x of xs) {
    const inner = Math.abs(x) < w / 3;
    const ph = inner ? h : h * 0.78;
    k.s.box(0.28, ph, 0.28, x, ph / 2, 0, CS.granite, { jitter: 0 });
    // drum stones (抱鼓石) braced against the post on both sides
    for (const s of [-1, 1]) {
      k.s.box(0.2, 0.5, 0.5, x, 0.25, s * 0.38, CS.graniteDark, { jitter: 0 });
      k.s.barrelX(0.22, 0.18, x, 0.62, s * 0.38, CS.granite, { seg: 10 });
    }
    k.c.box(0.3, ph, 0.9, x, ph / 2, 0);
  }
  for (let i = 0; i + 1 < xs.length; i++) {
    const a = xs[i], b = xs[i + 1];
    const mid = (a + b) / 2, span = b - a;
    const central = bays === 1 || i === 1;
    const top = central ? h : h * 0.78;
    // beams with a carved band between them
    k.s.box(span + 0.2, 0.18, 0.26, mid, top - 0.55, 0, CS.granite, { jitter: 0 });
    k.s.box(span + 0.1, 0.3, 0.2, mid, top - 0.3, 0, CS.graniteDark, { jitter: 0 });
    k.s.box(span + 0.2, 0.14, 0.26, mid, top - 0.08, 0, CS.granite, { jitter: 0 });
    for (let j = 0; j < 4; j++) k.d.ball(0.06, mid - span * 0.35 + j * span * 0.233, top - 0.3, 0.11, CS.granite, { detail: 0, scale: [1.4, 0.8, 0.5], jitter: 0 });
    // the stone roof on top of this bay
    tiledRoof(k, span + 0.3, 0.5, top + 0.02, 0.32, mid, 0, { color: CS.graniteDark, mosaic: 0, ribs: false, swallow: central, overhang: 0.12 });
    if (central) {
      // the name plaque standing between the beams above the central opening
      k.s.box(span * 0.5, 0.42, 0.12, mid, top + 0.55, 0, CS.granite, { jitter: 0 });
      for (const zf of [1, -1]) sign(k, text, span * 0.44, 0.34, mid, top + 0.55, zf * 0.065, { bg: CS.lacquer, fg: CS.goldBright, font: 'kai', weight: 900 }, zf > 0 ? 0 : Math.PI);
    }
  }
}

/** A Teochew stone-lion stand-in until the Hunyuan model loads: a crouched lion on a plinth. */
export function stoneLion(k: Kit, mirror = 1): void {
  k.s.box(0.5, 0.36, 0.62, 0, 0.18, 0, CS.graniteDark, { jitter: 0 });
  const g = k.at(0, 0.36, 0);
  g.s.ball(0.2, 0, 0.22, -0.06, CS.granite, { detail: 1, scale: [1, 1.1, 1.3] });
  g.s.ball(0.2, 0, 0.52, 0.06, CS.granite, { detail: 1 });
  for (let i = 0; i < 6; i++) g.s.ball(0.07, Math.cos(i) * 0.16, 0.58 + Math.sin(i * 2) * 0.08, 0.02 - 0.03 * (i % 2), CS.graniteDark, { detail: 0 });
  g.s.ball(0.06, 0, 0.47, 0.24, CS.graniteDark, { detail: 0 });
  g.s.ball(0.08, mirror * 0.14, 0.09, 0.2, CS.granite, { detail: 0 });
  g.s.ball(0.06, mirror * 0.15, 0.2, 0.22, CS.graniteDark, { detail: 0 });
  k.c.box(0.5, 1.0, 0.62, 0, 0.5, 0);
}
