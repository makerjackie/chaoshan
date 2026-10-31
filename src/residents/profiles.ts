import type { NpcId } from '../chapter/data';
import type { Gesture, Stance } from '../contracts';

/** Per-resident personality: how they idle at home and while tagging along.
 * Tune numbers here, not in the brain. A cast member's 'work' gesture is their
 * trade (cast/folk.ts): sipping tea, pounding beef, chopping goose, pressing kueh. */

export interface IdleInput {
  /** Player is within greeting range. */
  near: boolean;
  talking: boolean;
  /** Per-resident clock (seconds). */
  t: number;
  /** 0..1 time of day. */
  day: number;
  /** Random on/off pattern: returns true during "on" spans. */
  cycle(key: string, on: readonly [number, number], off: readonly [number, number]): boolean;
}

export interface IdleOutput { gesture: Gesture; stance: Stance; mood: number; seated?: boolean }

export interface Profile {
  talkDistance: number;
  /** Head follows the player inside this radius. */
  lookRadius: number;
  /** Body turns toward the player inside `turnRadius`, by at most this angle (rad) from its resting facing. */
  turnMax: number;
  turnRadius: number;
  greets?: boolean;
  farewell?: boolean;
  /** Idle at home (before joining / adults). */
  idle(i: IdleInput): IdleOutput;
  /** Idle while standing in the gang behind the player. */
  gang?(i: IdleInput): IdleOutput;
  /** Walks this world path (anchors.paths[path]) back and forth at `speed`, resting now and then. */
  route?: { path: string; speed: number };
}

const kidGang = (play: Gesture, on: readonly [number, number] = [2.5, 4], off: readonly [number, number] = [5, 9]) =>
  ({ near, cycle }: IdleInput): IdleOutput => ({ gesture: !near && cycle('play', on, off) ? play : 'none', stance: 'default', mood: 0.8 });

/** A seller at a stall: busy with the trade unless you come close, then a hand on the hip. */
const stall = (mood = 0.5, on: readonly [number, number] = [4, 7], off: readonly [number, number] = [1.5, 3], seated = false) =>
  ({ near, cycle }: IdleInput): IdleOutput => ({ gesture: !near && cycle('trade', on, off) ? 'work' : 'none', stance: near ? 'hips' : 'default', mood, seated });

/** The two uncles at the tea tray: seated, a sip now and then. */
const teaDrinker = (key: string, mood: number) =>
  ({ cycle }: IdleInput): IdleOutput => ({ gesture: cycle(key, [1.5, 2.4], [4, 8]) ? 'work' : 'none', stance: 'fold', mood, seated: true });

export const PROFILES: Record<NpcId, Profile> = {
  // ---------------------------------------------------------------- the troupe
  ahong: {
    talkDistance: 1.7, lookRadius: 4, turnMax: Math.PI, turnRadius: 4, greets: true, farewell: true,
    idle: ({ cycle }) => ({ gesture: cycle('call', [2.5, 3.5], [3, 5]) ? 'shout' : 'none', stance: 'hips', mood: 0.7 }),
    gang: kidGang('wave', [1.6, 2], [7, 12]),
  },
  ahao: {
    // dozing over his homework at the window
    talkDistance: 2.4, lookRadius: 3, turnMax: 0.4, turnRadius: 3, farewell: true,
    idle: () => ({ gesture: 'sleep', stance: 'sill', mood: 0.2 }),
    gang: kidGang('nod', [1.2, 2], [7, 11]),
  },
  ayan: {
    // pounding beef in a steady rhythm, pausing to wipe his brow when you come near
    talkDistance: 1.8, lookRadius: 3.6, turnMax: 1.2, turnRadius: 3.2, greets: false, farewell: true,
    idle: ({ near, cycle }) => ({ gesture: !near && cycle('pound', [3.5, 5.5], [0.8, 1.6]) ? 'slap' : 'none', stance: 'fold', mood: 0.3 }),
    gang: kidGang('slap', [1.6, 2.4], [6, 10]),
  },
  ahai: {
    talkDistance: 1.7, lookRadius: 3.4, turnMax: 1.4, turnRadius: 3, greets: true, farewell: true,
    idle: () => ({ gesture: 'none', stance: 'clasp', mood: -0.45 }),
    gang: kidGang('nod', [1.2, 1.8], [6, 10]),
  },
  ajuan: {
    // drilling her sticks alone by the chalk circle
    talkDistance: 1.8, lookRadius: 3.6, turnMax: 1.4, turnRadius: 3.4, greets: true, farewell: true,
    idle: ({ near, cycle }) => ({ gesture: !near && cycle('drill', [2.5, 4], [1.5, 3]) ? 'slap' : 'none', stance: 'hips', mood: 0.2 }),
    gang: kidGang('slap', [1.4, 2.2], [5, 8]),
  },
  arui: {
    talkDistance: 1.7, lookRadius: 3.4, turnMax: 1.4, turnRadius: 3, greets: false, farewell: true,
    idle: () => ({ gesture: 'cry', stance: 'default', mood: -0.8 }),
    gang: kidGang('hop', [1.5, 2.2], [4, 7]),
  },
  // ---------------------------------------------------------------- family
  mom: {
    talkDistance: 2.2, lookRadius: 5, turnMax: 0.8, turnRadius: 5, greets: true, farewell: false,
    idle: () => ({ gesture: 'none', stance: 'clasp', mood: 0.6 }),
  },
  granny: {
    talkDistance: 1.9, lookRadius: 3.6, turnMax: 0.5, turnRadius: 3, greets: true, farewell: true,
    idle: ({ cycle }) => ({ gesture: cycle('fan', [5, 9], [1.5, 3]) ? 'work' : 'none', stance: 'clasp', mood: 0.6, seated: true }),
  },
  grandpa: {
    // by the big drum, a hand on his sore back now and then
    talkDistance: 1.9, lookRadius: 3.6, turnMax: 0.7, turnRadius: 3.2, greets: true, farewell: true,
    idle: ({ cycle }) => ({ gesture: cycle('back', [3, 5], [4, 8]) ? 'work' : 'none', stance: 'clasp', mood: 0.3 }),
  },
  nana: {
    talkDistance: 2.4, lookRadius: 4, turnMax: 0.5, turnRadius: 4, farewell: false,
    idle: () => ({ gesture: 'work', stance: 'sill', mood: -0.4 }),
  },
  uncleA: {
    talkDistance: 1.8, lookRadius: 2.8, turnMax: 0.4, turnRadius: 2.5, greets: true, farewell: false,
    idle: teaDrinker('sipA', 0.4),
  },
  uncleB: {
    talkDistance: 1.8, lookRadius: 2.8, turnMax: 0.4, turnRadius: 2.5, farewell: false,
    idle: teaDrinker('sipB', 0.2),
  },
  // ---------------------------------------------------------------- sellers
  caoguo: {
    talkDistance: 1.9, lookRadius: 3, turnMax: 1.2, turnRadius: 3, greets: true, farewell: true,
    route: { path: 'caoguo', speed: 0.85 },
    idle: () => ({ gesture: 'none', stance: 'default', mood: 0.5 }),
  },
  douhua: {
    talkDistance: 1.9, lookRadius: 3, turnMax: 0.9, turnRadius: 3, greets: true, farewell: true,
    idle: () => ({ gesture: 'none', stance: 'default', mood: 0.6 }),
  },
  beefman: {
    talkDistance: 1.9, lookRadius: 3, turnMax: 0.5, turnRadius: 2.6, greets: true, farewell: true,
    idle: stall(0.5, [5, 9], [1, 2]),
  },
  noodleman: {
    talkDistance: 1.9, lookRadius: 3, turnMax: 0.6, turnRadius: 2.6, greets: true, farewell: true,
    idle: stall(0.5),
  },
  gooseaunt: {
    talkDistance: 2.0, lookRadius: 3.4, turnMax: 0.8, turnRadius: 3.2, greets: true, farewell: true,
    idle: stall(0.6, [3, 5], [2, 4]),
  },
  tangcong: {
    talkDistance: 1.9, lookRadius: 3.6, turnMax: 0.8, turnRadius: 3.2, greets: true, farewell: true,
    idle: ({ near }) => ({ gesture: 'none', stance: near ? 'default' : 'fold', mood: 0.6 }),
  },
  oyster: {
    talkDistance: 1.9, lookRadius: 3, turnMax: 0.6, turnRadius: 2.6, greets: true, farewell: true,
    idle: stall(0.5, [4, 8], [1, 2]),
  },
  guoaunt: {
    talkDistance: 1.9, lookRadius: 3.2, turnMax: 0.6, turnRadius: 3, greets: true, farewell: true,
    idle: stall(0.6, [5, 8], [1.5, 3]),
  },
  oliveaunt: {
    talkDistance: 1.9, lookRadius: 3.2, turnMax: 0.6, turnRadius: 2.8, greets: true, farewell: true,
    idle: ({ near, cycle }) => ({ gesture: !near && cycle('sort', [3, 6], [3, 5]) ? 'work' : 'none', stance: 'default', mood: 0.5, seated: true }),
  },
  // ---------------------------------------------------------------- the others
  actor: {
    // rehearsing a stage pose; stands ready once the parade (and the play) starts
    talkDistance: 1.9, lookRadius: 3.2, turnMax: 0.9, turnRadius: 3, greets: true, farewell: true,
    idle: ({ near, day, cycle }) => ({ gesture: !near && (day > 0.6 || cycle('pose', [4, 7], [3, 5])) ? 'work' : 'none', stance: 'default', mood: 0.6 }),
  },
  fanke: {
    talkDistance: 1.9, lookRadius: 3.4, turnMax: 0.7, turnRadius: 3, greets: true, farewell: true,
    idle: () => ({ gesture: 'none', stance: 'default', mood: 0.6 }),
  },
  pijiao: {
    talkDistance: 1.9, lookRadius: 3, turnMax: 0.6, turnRadius: 2.8, greets: true, farewell: true,
    idle: () => ({ gesture: 'none', stance: 'clasp', mood: 0.4 }),
  },
  teafarmer: {
    talkDistance: 1.9, lookRadius: 3.6, turnMax: 0.6, turnRadius: 3, greets: true, farewell: true,
    idle: stall(0.5, [5, 9], [2, 4]),
  },
  captain: {
    talkDistance: 1.9, lookRadius: 3, turnMax: 0.6, turnRadius: 2.6, greets: true, farewell: true,
    idle: stall(0.4, [6, 10], [2, 3]),
  },
  dog: {
    talkDistance: 1.4, lookRadius: 3, turnMax: Math.PI, turnRadius: 2.5, farewell: false,
    idle: ({ near, cycle }) => ({ gesture: near ? 'cheer' : cycle('sniff', [2, 3], [4, 7]) ? 'work' : 'none', stance: 'default', mood: 0.8 }),
  },
};

/** Dog walking speed (world units / s). */
export const DOG_SPEED = 0.8;
