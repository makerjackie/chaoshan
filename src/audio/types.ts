import type { Vector3 } from 'three';

/** Public audio types. Kept free of runtime code so every module can import them. */

export interface SoundFrame {
  dt: number;
  moving: number;
  grounded: boolean;
  sprinting?: boolean;
  /** Player is in/over water (no footstep then: the splash was synthesized and is gone). */
  water?: boolean;
  /** False while a menu/dialogue/transition blocks play: ambience ducks. Undefined counts as true. */
  active?: boolean;
  /** Where the ears are (camera-relative left/right) for world emitters. */
  listener?: { position: Vector3; forward: Vector3; normal: Vector3 };
}

/** UI actions; a few play a recorded knock on wood (`UI_TAP` in audio/index.ts), the rest are silent. */
export type UiSound = 'click' | 'open' | 'close' | 'paper' | 'start' | 'hover' | 'toggle' | 'shutter' | 'stamp';
export type Voice = 'low' | 'mid' | 'high' | 'child' | 'cat';

/** Names that a registered recording plays under (see samples.ts). */
export const SOUND_EVENTS = [
  /** The afternoon's background track (a Chaozhou zheng recording), played now and then. */
  'music.summer',
  /** A bicycle bell (CC0). */
  'bell',
] as const;
export type SoundEvent = typeof SOUND_EVENTS[number];
