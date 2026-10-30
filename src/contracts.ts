import type { Group, Mesh, Object3D, Vector3 } from 'three';
import type { FriendId, NpcId, SpotId } from './chapter/data';

/** Module boundaries shared by every workstream. Implementations live in
 * src/world, src/character, src/residents, src/gang, src/play, src/fx, src/audio
 * and src/ui; the director in src/chapter wires them together in main.ts.
 * Extend an interface only additively and update every implementation. */

export interface SurfaceAnchor {
  /** World-space point on the walkable/standing surface. */
  position: Vector3;
  /** Local up (normally position.normalize()). */
  normal: Vector3;
  /** Unit tangent the object faces. */
  forward: Vector3;
}

export interface WorldAnchors {
  spawn: SurfaceAnchor;
  spots: Record<SpotId, SurfaceAnchor>;
  npcs: Record<NpcId, SurfaceAnchor>;
  /** Optional named polylines (dog walk, train...). */
  paths: Record<string, Vector3[]>;
}

/** Story events the world reacts to (props appear/disappear, windows light...). */
export type WorldEvent =
  | 'pole:taken' | 'pole:returned' | 'ahao:awake' | 'goose:found' | 'pompom:down'
  | 'drill:up' | 'drill:down' | 'drill:1' | 'drill:2' | 'drill:3'
  | 'parade:start' | `station:${import('./chapter/data').SpotId}`;

/** A sound that lives at a place (recordings only, see src/audio/clips.ts). `kind`: 'clip' (a recorded loop),
 * 'cry' (a street call, with `call`), or an ambient happening with recorded takes ('frogs' | 'kitchen' | 'goose' | 'dog'…). */
export interface WorldEmitter {
  kind: string;
  at: Vector3;
  /** Audible within this distance. */
  reach?: number;
  level?: number;
  /** Time-of-day window (0 afternoon … 1 night). */
  from?: number;
  to?: number;
  call?: string;
  /** A recorded loop that lives here ('clip' kind), see src/audio/clips.ts. */
  clip?: string;
  /** Seconds between calls [min, max] for 'cry'. */
  every?: [number, number];
  /** Seconds on / off for a tune that plays in bursts. */
  cycle?: [number, number];
  /** A 'cry' that walks this polyline back and forth (the junk collector). */
  route?: Vector3[];
}

export interface World {
  group: Group;
  dynamicGroup: Group;
  /** Nominal land radius used for distances and the title camera. */
  radius: number;
  groundMeshes: Mesh[];
  obstacleMeshes: Mesh[];
  /** The complete collision set, including floors, walls, roofs and props. */
  colliderMeshes: Mesh[];
  spawnNormal: Vector3;
  anchors: WorldAnchors;
  sampleRadius(normal: Vector3): number;
  isWater(position: Vector3): boolean;
  setView(position?: Vector3): void;
  update(time: number, dt: number): void;
  /** A story event happened (instant = restoring a save, skip transitions). */
  event(event: WorldEvent, instant: boolean): void;
  /** Ambient happenings since the last call (the popcorn cooker going off, the factory bell). */
  drainSignals?(): { name: string; at: Vector3 }[];
  /** Places that keep making a sound: radios, loudspeakers, ping-pong, frogs, street calls. */
  emitters?: readonly WorldEmitter[];
  /** 0 = 14:30 afternoon … 1 = night. Drives window lights, lamps, train headlight. */
  setTime(day: number): void;
  /** Light (or darken) a friend's home window at night. */
  setHomeLight(id: FriendId | 'player', on: boolean): void;
  stats(): Record<string, number>;
}

export type Gesture = 'none' | 'wave' | 'cheer' | 'talk' | 'nod' | 'shrug' | 'work' | 'sit' | 'lean'
  | 'shout' | 'cry' | 'hide' | 'cover' | 'carry' | 'slap' | 'hop' | 'sleep';

/** Resting arm posture while standing still (blended away when walking or
 * performing an arm gesture). 'sill' rests the forearms on a window sill. */
export type Stance = 'default' | 'fold' | 'hips' | 'clasp' | 'sill';

export interface CharacterPose {
  elapsed: number;
  dt: number;
  /** 0 idle, ~0.95 the player's walk, ~1.6 running (retained physics speed / 2.4). */
  moving: number;
  airborne: boolean;
  verticalSpeed: number;
  /** Mouth/hand animation while dialogue text is revealing. */
  talking?: boolean;
  gesture?: Gesture;
  /** Mood -1 (glum) .. 0 neutral .. +1 (happy). */
  mood?: number;
  stance?: Stance;
  /** Sitting (on a stool, a recliner, a chair) under whatever gesture plays. */
  seated?: boolean;
  /** World-space point to turn the head toward, if any. */
  lookAt?: Vector3 | null;
  /** Friends: false hides their signature item (the lost toy car, the stuck shuttlecock). */
  holding?: boolean;
  /** Player only: what is held in both arms. */
  carrying?: 'pole' | 'goose' | 'pompom' | 'food' | null;
}

export interface Character {
  group: Group;
  /** Feet-to-top height in world units. */
  height: number;
  update(pose: CharacterPose): void;
  attachments?: { hand?: Object3D; head?: Object3D };
}

/** What a resident is doing right now; the gang and the director switch it. */
/** 'pose': held exactly in place for a cutscene (no turning, no walking). */
export type ResidentMode = 'home' | 'follow' | 'walk' | 'hidden' | 'away' | 'pose';

export interface Resident {
  id: NpcId;
  group: Group;
  character: Character;
  position: Vector3;
  normal: Vector3;
  forward: Vector3;
  height: number;
  /** Head-height point used for line of sight and camera framing. */
  focusPosition: Vector3;
  talkDistance: number;
  /** False while not on the planet (not drawn, not interactable). */
  present: boolean;
  talkEnabled: boolean;
  /** Floating marker the director toggles for "this one has something to say". */
  marker: Object3D;
  mode: ResidentMode;
  /** Gang/script control: place the resident directly (render pose). `speed` in world units/s. */
  drive(position: Vector3, normal: Vector3, forward: Vector3, speed: number): void;
  /** Walk on the surface toward a point (straight great-circle steps), then call `onArrive`. */
  walkTo(target: Vector3, speed: number, onArrive?: () => void): void;
  /** Snap to an anchor and switch mode. */
  place(anchor: SurfaceAnchor, mode: ResidentMode): void;
  /** Make the resident appear (pop in) or vanish. */
  appear(instant: boolean): void;
  vanish(): void;
  /** One-shot or looping gesture chosen by the director. `seconds` Infinity holds it. */
  perform(gesture: Gesture, seconds?: number): void;
}

export interface ResidentsContext {
  time: number;
  dt: number;
  playerPosition: Vector3;
  talkingId?: NpcId;
  speaking: boolean;
  /** 0..1 time of day; residents yawn at dusk, look up at the lamps. */
  day: number;
  /** Camera far above the planet (title, overview): only residents near the player are drawn. */
  farView?: boolean;
}

export interface FxFrame {
  time: number;
  dt: number;
  playerPosition?: Vector3;
  playerNormal?: Vector3;
  playerSpeed: number;
  /** 0..1 time of day. */
  day: number;
}

export interface EnvironmentFx {
  group: Group;
  update(frame: FxFrame): void;
  /** Confetti/sparkle burst (a friend joins, a game is won). */
  burst(position: Vector3, normal: Vector3, color: string): void;
  /** 0 day … 1 dusk. */
  setDusk(amount: number): void;
  stats(): Record<string, number>;
}
