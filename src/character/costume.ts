import { Matrix4 } from 'three';
import * as P from './parts';
import type { Character } from '../contracts';
import type { FriendId } from '../chapter/data';
import type { Ctx } from './humanoid';
import { sectionOf, torsoRing } from './humanoid';
import { heroOf } from './modelBody';
import type { AnimContext } from './animator';
import type { Pose } from './skin';

/** The kids' yingge costume (英歌): a black 勒头 headband with a red pompom (绒球) on
 * top, a red sash across the chest, black-and-white leg wraps, a hardwood stick in
 * each hand, and a simple kids' face paint (小花脸) per child, after the colour logic
 * of the troupe's masks (docs/research/yingge.md §3: red = loyal, black = fierce,
 * green = outlaw, white = clever; girls get the 女子英歌 forehead flame).
 *
 * Every piece is built once in `decorate` (`yinggeCostume`) on bones of its own and
 * shown by scaling those bones, so dressing up never rebuilds a character:
 *
 *   setCostume(character, true)   // StoryHost.costume(on): the player and all six friends
 *
 * Specs call `yinggeCostume(c, id)` from `decorate` and `animateCostume(F, a)` from
 * `animate`. Ahong and Ajuan carry their sticks all day (`sticks: 'always'`). */

export type CostumeId = 'player' | FriendId;

export interface FacePaint {
  /** Large cheek patches. */
  cheek: string;
  /** Rings around the eyes (眼窝). */
  eye: string;
  /** Forehead mark (flame / dot / crescent). */
  brow: string;
  mark: 'flame' | 'dot' | 'crescent';
  /** Small accent: white wings over the eyes or a red chin dot. */
  accent?: string;
}

/** One cartoon mask per child: readable from the follow camera, never a full-face fill. */
export const FACE_PAINT: Record<CostumeId, FacePaint> = {
  // 时迁-like: black mask swept up to the temples, red cheeks, red forehead flame (the new leader)
  player: { cheek: '#d6382e', eye: '#26232a', brow: '#d6382e', mark: 'flame', accent: '#26232a' },
  // 关胜-like: red face, black eye sockets, white wings, gold flame
  ahong: { cheek: '#c8402f', eye: '#26232a', brow: '#e0a62e', mark: 'flame', accent: '#f4efe6' },
  // 鲁智深-like: ivory face, red cheeks, gold crescent
  ahao: { cheek: '#d6382e', eye: '#26232a', brow: '#e0a62e', mark: 'crescent' },
  // 李逵-like: near-black cheeks, white eye rings, red dot
  ayan: { cheek: '#2c2a30', eye: '#f4efe6', brow: '#d6382e', mark: 'dot', accent: '#d6382e' },
  // 杨志-like: stone green, black eye sockets, red dot
  ahai: { cheek: '#2e6b4f', eye: '#26232a', brow: '#d6382e', mark: 'dot' },
  // 女子英歌, red flame (花木兰): pink cheeks, red flame
  ajuan: { cheek: '#ec8f8f', eye: '#b03a30', brow: '#d6382e', mark: 'flame' },
  // 女子英歌, green flame (穆桂英)
  arui: { cheek: '#f09aa0', eye: '#2e6b4f', brow: '#2e7d5b', mark: 'flame' },
};

const BAND = '#1f1d22', POM = '#d6382e', POM_SMALL = '#e0a62e', SASH = '#c8402f', SASH_TIE = '#e0a62e';
const WRAP = '#26232a', WRAP_LINE = '#f2ede2';
/** Stick: red ends, black shaft. */
const STICK = '#2a2224', STICK_END = '#c8402f';

/** Head frame in head design units: skull center, radii, eye height, how far the hair
 * stands off the skull (`hair`, for the headband), and `k` = offsets per kid-head unit. */
interface HeadFrame {
  cy: number; cz: number; rx: number; ry: number; rz: number; eyeX: number; eyeY: number; hair: number; lift: number; k: number;
  /** Where the face paint goes when the face is not on the band's skull (generated heroes). */
  face?: HeadFrame;
}

/** The generated hero's skull in character-root space (art/tripo/player/hero.json: head
 * center, ear width; its face anchors sit on this sphere). */
const HERO_SKULL = { center: [0, 0.86, -0.015] as const, r: 0.13, hair: 0.04 };

function headFrame(c: Ctx): HeadFrame {
  const hero = c.hero ? heroOf(c.spec.hero) : null;
  if (hero) {
    const J = hero.rig, u = c.state.headUnit ?? 0.33;
    const eye = J.eyeL ?? [0.045, 0.805, 0.094];
    if (J.skullC && J.skullR) {
      // a Hunyuan hero measured its skull with the hair on: the band sits just over it
      const [, cy, cz] = J.skullC, [rx, ry, rz] = J.skullR;
      const band: HeadFrame = {
        cy: (cy - J.head[1]) / u, cz: (cz - J.head[2]) / u, rx: rx * 0.92 / u, ry: ry * 0.92 / u, rz: rz * 0.92 / u,
        eyeX: Math.abs(eye[0]) / u, eyeY: (eye[1] - J.head[1]) / u,
        hair: Math.max(rx, rz) * 0.1 / u, lift: 0.005 / u, k: Math.abs(eye[0]) / u / 0.095,
      };
      // the face is flatter than the hair-wide skull: paint goes on an ellipsoid through the eyes
      const q = 1 - (band.eyeX / (rx / u)) ** 2 - ((band.eyeY - band.cy) / (ry / u)) ** 2;
      const faceDepth = ((eye[2] - J.head[2]) / u - band.cz) / Math.sqrt(Math.max(0.15, q));
      return { ...band, face: { ...band, rx: rx / u, ry: ry / u, rz: faceDepth, lift: 0.007 / u } };
    }
    const { center, r } = HERO_SKULL;
    return {
      cy: (center[1] - J.head[1]) / u, cz: (center[2] - J.head[2]) / u, rx: r / u, ry: r / u, rz: r / u,
      eyeX: Math.abs(eye[0]) / u, eyeY: (eye[1] - J.head[1]) / u,
      hair: HERO_SKULL.hair / u, lift: 0.005 / u, k: Math.abs(eye[0]) / u / 0.095,
    };
  }
  const h = c.head;
  return {
    cy: h.cy, cz: 0, rx: h.rx, ry: h.ry, rz: h.rz, eyeX: (c.spec.eyeGap ?? 0.095) * (h.rx / 0.245), eyeY: h.cy + 0.015 * (h.ry / 0.225),
    hair: 0.045, lift: 0.006, k: h.rx / 0.245,
  };
}

/** A point on the skull ellipsoid of the frame, lifted along the normal, with its orientation. */
function onSkull(f: HeadFrame, x: number, y: number, lift: number): { at: [number, number, number]; rot: [number, number, number] } {
  const dy = y - f.cy;
  const q = 1 - (x / f.rx) ** 2 - (dy / f.ry) ** 2;
  const z = f.rz * Math.sqrt(Math.max(0.02, q));
  const nx = x / f.rx ** 2, ny = dy / f.ry ** 2, nz = z / f.rz ** 2;
  const n = Math.hypot(nx, ny, nz);
  return { at: [x + nx / n * lift, y + ny / n * lift, f.cz + z + nz / n * lift], rot: [-Math.asin(ny / n), Math.atan2(nx, nz), 0] };
}

export interface CostumeOptions {
  /** 'always' = sticks in hand all day (Ahong, Ajuan); default only with the costume. */
  sticks?: 'always' | 'costume';
}

/** Build the yingge costume pieces for `id` (call at the end of a spec's decorate). */
export function yinggeCostume(c: Ctx, id: CostumeId, o: CostumeOptions = {}): void {
  const f = headFrame(c);
  const ff = f.face ?? f;
  const paint = FACE_PAINT[id];
  const k = f.k;
  // ---- head: headband + pompom (bone cosHead) and face paint (bone cosFace)
  const head = c.bone('cosHead', 'head', [0, 0, 0], 'XYZ');
  // the band sits on the forehead just above the brows, over the hair
  const bandY = f.eyeY + 0.12 * k;
  const ring = Math.sqrt(Math.max(0.1, 1 - (bandY - f.cy) ** 2 / f.ry ** 2));
  c.part(head, P.lathe([{ r: 1, y: 0.045 * k }, { r: 1.02, y: 0 }, { r: 1, y: -0.045 * k }], 12, ring * f.rx + f.hair, ring * f.rz + f.hair), BAND, { at: [0, bandY, f.cz] });
  // the knot and two short tails at the back
  const back = f.cz - ring * f.rz - f.hair;
  c.part(head, P.ellipsoid(0.05 * k, 0.04 * k, 0.035 * k, 6, 4), BAND, { at: [0, bandY, back] });
  for (const s of [-1, 1]) c.part(head, P.box(0.04 * k, 0.16 * k, 0.012 * k), BAND, { at: [s * 0.03 * k, bandY - 0.09 * k, back - 0.012 * k], rot: [0.15, 0, s * 0.2] });
  // pompoms: a big red one on a short stem on the crown, two small gold ones on the band
  const crown = f.cy + f.ry + f.hair * (c.hero ? 0.2 : 0.9);
  c.part(head, P.cylinder(0.012 * k, 0.014 * k, 0.08 * k, 5), BAND, { at: [0, crown + 0.02 * k, f.cz + 0.06 * k], rot: [0.25, 0, 0] });
  c.part(head, P.ellipsoid(0.085 * k, 0.08 * k, 0.085 * k, 7, 5), POM, { at: [0, crown + 0.1 * k, f.cz + 0.08 * k] });
  for (const s of [-1, 1]) {
    const side = onSkull(f, s * f.rx * 0.55, bandY, f.hair + 0.01 * k);
    c.part(head, P.ellipsoid(0.045 * k, 0.045 * k, 0.045 * k, 6, 4), POM_SMALL, { at: side.at });
  }
  // face paint: cheek patches, eye rings, a forehead mark
  const face = c.bone('cosFace', 'head', [0, 0, 0], 'XYZ');
  for (const s of [-1, 1]) {
    const cheek = onSkull(ff, s * f.eyeX * 1.3, f.eyeY - 0.06 * k, ff.lift + (f.face ? 0.02 * k : 0));
    c.part(face, P.ellipsoid(0.058 * k, 0.042 * k, 0.016 * k, 8, 4), paint.cheek, { at: cheek.at, rot: cheek.rot });
    const eye = onSkull(ff, s * f.eyeX, f.eyeY + 0.004 * k, ff.lift + 0.004 * k);
    // a ring round the eye so the eye itself still shows, swept up toward the temple
    c.part(face, P.torus(0.044 * k, 0.013 * k, 10, 3), paint.eye, { at: eye.at, rot: [eye.rot[0], eye.rot[1], s * 0.35], scale: [1.25, 1, 0.6] });
    if (paint.accent) {
      const wing = onSkull(ff, s * f.eyeX * 1.4, f.eyeY + 0.065 * k, ff.lift);
      c.part(face, P.box(0.07 * k, 0.018 * k, 0.012 * k), paint.accent, { at: wing.at, rot: [wing.rot[0], wing.rot[1], s * -0.45] });
    }
  }
  const forehead = onSkull(ff, 0, f.eyeY + 0.08 * k, ff.lift);
  if (paint.mark === 'dot') c.part(face, P.ellipsoid(0.03 * k, 0.03 * k, 0.012 * k, 6, 3), paint.brow, { at: forehead.at, rot: forehead.rot });
  else if (paint.mark === 'crescent') c.part(face, P.torus(0.04 * k, 0.012 * k, 8, 3, Math.PI), paint.brow, { at: forehead.at, rot: [forehead.rot[0], forehead.rot[1], Math.PI], scale: [1.3, 1, 0.5] });
  else {
    // flame: three tongues rising from the brow line
    for (const [x, h, r] of [[0, 0.06, 0.02], [-0.03, 0.04, 0.015], [0.03, 0.04, 0.015]] as const) {
      const p = onSkull(ff, x * k, f.eyeY + (0.055 + h / 2) * k, ff.lift);
      c.part(face, P.ellipsoid(r * k, h / 2 * k, 0.01 * k, 6, 3), paint.brow, { at: p.at, rot: [p.rot[0], p.rot[1], x * -6] });
    }
  }
  // ---- body: a sash over the left shoulder down to the right hip, a belt, leg wraps
  const torso = c.rig.bone('torso');
  const body = c.bone('cosBody', 'torso', [0, 0, 0], 'XYZ');
  if (torso.design) body.design = torso.design.clone();
  // a measured hero body is hugged closely; the player's loose shirt and modelled bodies need room
  const loose = c.section ? 0.025 : c.hero ? 0.06 : 0.02;
  const w = c.spec.torso?.w ?? 1;
  torsoRing(c, -0.05, 0.05, SASH, loose, body);
  for (let i = 0; i < 5; i++) {
    const t = i / 4, y = 0.26 - 0.29 * t;
    const [rx, rz, cz] = sectionOf(c, y);
    const x = c.section ? (0.62 - 1.24 * t) * rx : (0.1 - 0.2 * t) * w;
    // follow the torso's oval: depth shrinks toward the sides
    const z = rz * Math.sqrt(Math.max(0.2, 1 - (x / (rx + 0.001)) ** 2)) + loose;
    for (const zs of [1, -1]) c.part(body, P.box(0.075, 0.085, 0.05), SASH, { at: [x, y, cz + (z - 0.012) * zs], rot: [0, 0, -0.62] });
  }
  const [beltX, beltZ, beltC] = sectionOf(c, -0.05);
  c.part(body, P.ellipsoid(0.04, 0.04, 0.025, 6, 4), SASH_TIE, { at: [c.section ? -0.7 * beltX : -0.11 * w, -0.05, beltC + beltZ + loose + 0.01] });
  for (const side of ['L', 'R'] as const) {
    const shin = c.rig.bone(`shin${side}`);
    const wrap = c.bone(`cosShin${side}`, `shin${side}`, [0, 0, 0], 'XYZ');
    if (shin.design) wrap.design = shin.design.clone();
    // wrapped over trousers or bare shins, from the ankle up
    const r = c.hero ? 0.095 : 0.082;
    for (let i = 0; i < 3; i++) c.part(wrap, P.band(r - i * 0.003, 0.03, 8), i % 2 ? WRAP_LINE : WRAP, { at: [0, -0.06 - i * 0.026, 0] });
  }
  // ---- sticks: one in each fist
  for (const side of ['L', 'R'] as const) {
    const stick = c.bone(`stick${side}`, `hand${side}`, [0, -0.05, 0.02], 'XZY');
    // sticks keep real-world size whatever the hand's design scale
    stick.design = new Matrix4().makeScale(0.62, 0.62, 0.62);
    // the stick runs forward and a little up out of the fist, gripped a third of the way along
    const len = 0.5, tilt = 0.25, rot: [number, number, number] = [Math.PI / 2 - tilt, 0, 0];
    const along = (t: number): [number, number, number] => [0, t * Math.sin(tilt), t * Math.cos(tilt)];
    const mid = len / 6;
    c.part(stick, P.cylinder(0.022, 0.022, len, 6), STICK, { at: along(mid), rot });
    for (const e of [-1, 1]) {
      c.part(stick, P.cylinder(0.025, 0.025, 0.09, 6), STICK_END, { at: along(mid + e * (len / 2 - 0.045)), rot });
    }
  }
  c.state.costumeSticks = o.sticks === 'always' ? 1 : 0;
  c.state.costume = 0;
}

const HIDDEN = 1e-4;

/** Show the costume pieces (eased) and pose the stick-holding arms. Call from `animate`. */
export function animateCostume(F: Pose, a: AnimContext): void {
  if (!a.has('cosHead')) return;
  const w = a.ease('costume', a.state.costume ?? 0, 3);
  const s = Math.max(HIDDEN, w);
  for (const bone of ['cosHead', 'cosFace', 'cosBody', 'cosShinL', 'cosShinR']) F.scale(a.ix[bone], s, s, s);
  const sticks = Math.max(HIDDEN, Math.max(w, a.state.costumeSticks ?? 0));
  F.scale(a.ix.stickL, sticks, sticks, sticks);
  F.scale(a.ix.stickR, sticks, sticks, sticks);
  // sticks held up and ready while standing in costume (gestures and walking override)
  const ready = w * (1 - a.walkW) * (1 - Math.max(a.w.wave, a.w.talk, a.w.cheer, a.w.slap, a.w.shout, a.w.carry, a.w.hop, a.w.cry, a.w.hide));
  if (ready > 0.01) {
    F.mixRot(a.ix.armL, -0.55, 0, 0.3, ready);
    F.mixRot(a.ix.foreL, -1.35, 0, 0, ready);
    F.mixRot(a.ix.armR, -0.55, 0, -0.3, ready);
    F.mixRot(a.ix.foreR, -1.35, 0, 0, ready);
  }
}

/** Dress (or undress) a character built from a spec that called `yinggeCostume`. */
export function setCostume(character: Character, on: boolean): void {
  const state = character.group.userData.characterState as Record<string, number> | undefined;
  if (state && 'costume' in state) state.costume = on ? 1 : 0;
}

/** Whether a character has a costume to put on. */
export function hasCostume(character: Character): boolean {
  const state = character.group.userData.characterState as Record<string, number> | undefined;
  return !!state && 'costume' in state;
}
