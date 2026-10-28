import type { NpcId } from '../chapter/data';
import type { Gesture, Stance } from '../contracts';

/** Per-resident personality: how they idle at home and while tagging along.
 * Tune numbers here, not in the brain. */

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

export const PROFILES: Record<NpcId, Profile> = {
  ahong: {
    talkDistance: 1.7, lookRadius: 4, turnMax: Math.PI, turnRadius: 4, greets: true, farewell: true,
    idle: ({ cycle }) => ({ gesture: cycle('call', [2.5, 3.5], [3, 5]) ? 'shout' : 'none', stance: 'hips', mood: 0.7 }),
    gang: kidGang('wave', [1.6, 2], [7, 12]),
  },
  ahao: {
    talkDistance: 2.4, lookRadius: 3, turnMax: 0.4, turnRadius: 3, farewell: true,
    idle: () => ({ gesture: 'sleep', stance: 'sill', mood: 0.2 }),
    gang: kidGang('none'),
  },
  ayan: {
    talkDistance: 1.8, lookRadius: 3.6, turnMax: 1.2, turnRadius: 3.2, greets: false, farewell: true,
    idle: ({ near, cycle }) => ({ gesture: !near && cycle('slap', [2.2, 3.2], [3, 6]) ? 'slap' : 'none', stance: 'fold', mood: 0.3 }),
    gang: kidGang('slap', [1.6, 2.4], [6, 10]),
  },
  ahai: {
    talkDistance: 1.7, lookRadius: 3.4, turnMax: 1.4, turnRadius: 3, greets: true, farewell: true,
    idle: () => ({ gesture: 'none', stance: 'clasp', mood: -0.45 }),
    gang: kidGang('nod', [1.2, 1.8], [6, 10]),
  },
  ajuan: {
    talkDistance: 1.8, lookRadius: 3.6, turnMax: 1.4, turnRadius: 3.4, greets: true, farewell: true,
    idle: ({ near, cycle }) => ({ gesture: !near && cycle('hop', [2.5, 4], [3, 5]) ? 'hop' : 'none', stance: 'hips', mood: 0.1 }),
    gang: kidGang('hop', [1.8, 2.6], [5, 8]),
  },
  arui: {
    talkDistance: 1.7, lookRadius: 3.4, turnMax: 1.4, turnRadius: 3, greets: false, farewell: true,
    idle: ({ near }) => ({ gesture: near ? 'cry' : 'cry', stance: 'default', mood: -0.8 }),
    gang: kidGang('hop', [1.5, 2.2], [4, 7]),
  },
  mom: {
    talkDistance: 2.5, lookRadius: 6, turnMax: 0.6, turnRadius: 6, farewell: false,
    idle: () => ({ gesture: 'none', stance: 'sill', mood: 0.5 }),
  },
  granny: {
    talkDistance: 1.9, lookRadius: 3.6, turnMax: 0.5, turnRadius: 3, greets: true, farewell: true,
    idle: ({ cycle }) => ({ gesture: cycle('fan', [5, 9], [1.5, 3]) ? 'work' : 'none', stance: 'clasp', mood: 0.6, seated: true }),
  },
  nana: {
    talkDistance: 2.4, lookRadius: 4, turnMax: 0.5, turnRadius: 4, farewell: false,
    idle: () => ({ gesture: 'work', stance: 'sill', mood: -0.4 }),
  },
  gooseaunt: {
    talkDistance: 2.2, lookRadius: 3.6, turnMax: 0.9, turnRadius: 3.4, greets: true, farewell: true,
    idle: ({ near, cycle }) => ({ gesture: !near && cycle('seeds', [4, 7], [2, 4]) ? 'work' : 'none', stance: 'fold', mood: 0.5 }),
  },
  uncleA: {
    talkDistance: 1.8, lookRadius: 2.8, turnMax: 0.4, turnRadius: 2.5, farewell: false,
    idle: ({ cycle }) => ({ gesture: cycle('move', [1.2, 1.8], [6, 11]) ? 'work' : 'none', stance: 'fold', mood: 0.3, seated: true }),
  },
  uncleB: {
    talkDistance: 1.8, lookRadius: 2.8, turnMax: 0.4, turnRadius: 2.5, farewell: false,
    idle: ({ cycle }) => ({ gesture: cycle('think', [2, 3], [5, 9]) ? 'work' : 'none', stance: 'fold', mood: 0.1, seated: true }),
  },
  captain: {
    talkDistance: 1.8, lookRadius: 3, turnMax: 0.6, turnRadius: 2.6, greets: true, farewell: true,
    idle: ({ near, cycle }) => ({ gesture: !near && cycle('pump', [4, 7], [2, 4]) ? 'work' : 'none', stance: 'hips', mood: 0.4 }),
  },
  pijiao: {
    talkDistance: 1.8, lookRadius: 2.6, turnMax: 0.4, turnRadius: 2.4, farewell: false,
    idle: ({ near, cycle }) => ({ gesture: !near && cycle('read', [5, 9], [9, 16]) ? 'work' : near ? 'none' : 'sleep', stance: 'clasp', mood: near ? 0.2 : -0.6, seated: true }),
  },
  guoaunt: {
    talkDistance: 1.8, lookRadius: 3.2, turnMax: 0.5, turnRadius: 3, greets: true, farewell: true,
    idle: ({ near, cycle }) => ({ gesture: !near && cycle('knit', [6, 10], [1.5, 3]) ? 'work' : 'none', stance: 'clasp', mood: 0.5, seated: true }),
  },
  noodleman: {
    talkDistance: 1.8, lookRadius: 3, turnMax: 0.5, turnRadius: 2.5, greets: true, farewell: true,
    idle: ({ near }) => ({ gesture: 'none', stance: near ? 'hips' : 'default', mood: 0.5 }),
  },
  douhua: {
    talkDistance: 1.8, lookRadius: 2.6, turnMax: 0.3, turnRadius: 2.4, farewell: false,
    idle: ({ near, cycle }) => ({ gesture: !near && cycle('doze', [6, 10], [4, 7]) ? 'sleep' : 'none', stance: 'clasp', mood: 0.3, seated: true }),
  },
  beefman: {
    talkDistance: 1.9, lookRadius: 3, turnMax: 0.5, turnRadius: 2.6, greets: true, farewell: true,
    idle: () => ({ gesture: 'none', stance: 'default', mood: 0.5, seated: true }),
  },
  tangcong: {
    talkDistance: 1.9, lookRadius: 3.6, turnMax: 0.8, turnRadius: 3.2, greets: true, farewell: true,
    idle: () => ({ gesture: 'none', stance: 'default', mood: 0.6 }),
  },
  actor: {
    talkDistance: 1.8, lookRadius: 3.2, turnMax: 0.9, turnRadius: 3, greets: true, farewell: true,
    idle: ({ day }) => ({ gesture: 'none', stance: day > 0.7 ? 'hips' : 'default', mood: 0.4 }),
  },
  grandpa: {
    talkDistance: 1.8, lookRadius: 3, turnMax: 0.5, turnRadius: 2.6, farewell: false,
    idle: ({ near, cycle }) => ({ gesture: !near && cycle('sip', [2, 3], [6, 10]) ? 'work' : 'none', stance: 'default', mood: 0.1, seated: true }),
  },
  fanke: {
    talkDistance: 1.8, lookRadius: 3, turnMax: 0.6, turnRadius: 2.6, greets: true, farewell: true,
    idle: () => ({ gesture: 'none', stance: 'default', mood: 0.6 }),
  },
  oyster: {
    talkDistance: 1.8, lookRadius: 3, turnMax: 0.4, turnRadius: 2.4, greets: true, farewell: true,
    idle: () => ({ gesture: 'none', stance: 'default', mood: 0.3, seated: true }),
  },
  oliveaunt: {
    talkDistance: 1.9, lookRadius: 3.2, turnMax: 0.6, turnRadius: 2.8, greets: true, farewell: true,
    idle: ({ near, cycle }) => ({ gesture: !near && cycle('sort', [4, 7], [2, 4]) ? 'work' : 'none', stance: 'default', mood: 0.5, seated: true }),
  },
  teafarmer: {
    talkDistance: 1.9, lookRadius: 3.6, turnMax: 0.5, turnRadius: 3, greets: true, farewell: true,
    idle: () => ({ gesture: 'none', stance: 'default', mood: 0.4, seated: true }),
  },
  caoguo: {
    talkDistance: 1.9, lookRadius: 3, turnMax: 1.2, turnRadius: 3, greets: true, farewell: true,
    route: { path: 'caoguo', speed: 0.7 },
    idle: () => ({ gesture: 'none', stance: 'default', mood: 0.5 }),
  },
  dog: {
    talkDistance: 1.4, lookRadius: 3, turnMax: Math.PI, turnRadius: 2.5, farewell: false,
    idle: ({ near, cycle }) => ({ gesture: near ? 'cheer' : cycle('sniff', [2, 3], [4, 7]) ? 'work' : 'none', stance: 'default', mood: 0.8 }),
  },
};

/** Dog walking speed (world units / s). */
export const DOG_SPEED = 0.8;
