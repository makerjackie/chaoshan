import { Vector3 } from 'three';
import type { CallId } from '../audio';
import type { Resident, WorldEmitter } from '../contracts';
import type { NpcId } from './data';
import type { StoryKey } from './script';
import { storyText } from './text';
import type { BubbleStyle } from '../ui/bubbles';

/** Street calls (吆喝) on a schedule: the knife grinder, the popcorn man and the melon
 * seller call out their trade as you pass; voices without a body drift in from beyond
 * a wall (the ice-pop seller), walk a road (the junk collector), or come from a balcony
 * at dusk (mothers calling kids home). Each call is sung by the audio side and shown as
 * a bubble at the caller. Nothing calls while the story is busy or when you are far. */

export interface CallHost {
  sing?(call: CallId, at: Vector3 | null, reach?: number, nameIndex?: number): number;
  bubble(text: () => string, anchor: () => Vector3 | null, seconds?: number, style?: BubbleStyle, key?: string): void;
}

/** A person in the world who calls out their trade. */
export const TRADE_CALLS: { npc: NpcId; call: CallId; every: [number, number]; reach: number; to: number }[] = [
  { npc: 'caoguo', call: 'knife', every: [18, 30], reach: 13, to: 0.9 },
  { npc: 'beefman', call: 'popcorn', every: [35, 60], reach: 12, to: 0.9 },
  { npc: 'tangcong', call: 'melon', every: [30, 55], reach: 12, to: 0.88 },
  { npc: 'douhua', call: 'douhua', every: [20, 34], reach: 13, to: 0.9 },
];

const CALL_TEXT: Record<CallId, StoryKey> = {
  knife: 'caoguo.call', douhua: 'douhua.call', icepop: 'cry.icepop', popcorn: 'cry.popcorn', melon: 'cry.melon', junk: 'cry.junk', bike: 'cry.bike', dinner: 'cry.dinner',
};
const KID_NAMES: StoryKey[] = ['kid.1', 'kid.2', 'kid.3', 'kid.4'];
const WALK_SPEED = 0.55;

interface Caller {
  call: CallId;
  every: [number, number];
  reach: number;
  from: number;
  to: number;
  clock: number;
  /** Where the voice is now. */
  readonly position: Vector3;
  route?: Vector3[];
  /** Distance walked along the route (ping-pong). */
  walked: number;
  routeLength: number;
  npc?: NpcId;
  names: number;
}

export function callText(call: CallId, nameIndex = 0): string {
  if (call === 'dinner') return storyText('cry.dinner', { name: storyText(KID_NAMES[nameIndex % KID_NAMES.length]) });
  return storyText(CALL_TEXT[call]);
}

/** Point at `walked` along a polyline walked back and forth. */
export function alongRoute(route: readonly Vector3[], walked: number, out = new Vector3()): Vector3 {
  if (route.length === 1) return out.copy(route[0]);
  const lengths = route.slice(1).map((p, i) => p.distanceTo(route[i]));
  const total = lengths.reduce((a, b) => a + b, 0);
  if (total <= 0) return out.copy(route[0]);
  let d = ((walked % (2 * total)) + 2 * total) % (2 * total);
  if (d > total) d = 2 * total - d;
  for (let i = 0; i < lengths.length; i++) {
    if (d <= lengths[i] || i === lengths.length - 1) return out.copy(route[i]).lerp(route[i + 1], Math.min(1, d / (lengths[i] || 1)));
    d -= lengths[i];
  }
  return out.copy(route[route.length - 1]);
}

export class Soundscape {
  private readonly callers: Caller[] = [];
  private random: () => number;

  constructor(emitters: readonly WorldEmitter[], private readonly residents: Map<NpcId, Resident>, private readonly host: CallHost, random: () => number = Math.random) {
    this.random = random;
    for (const e of emitters) {
      if (e.kind !== 'cry' || !e.call || !(e.call in CALL_TEXT)) continue;
      const route = e.route && e.route.length > 1 ? e.route.map(p => p.clone()) : undefined;
      this.callers.push({
        call: e.call as CallId, every: e.every ?? [40, 70], reach: e.reach ?? 14, from: e.from ?? 0, to: e.to ?? 2,
        clock: 0, position: e.at.clone(), route, walked: 0, names: Math.floor(random() * KID_NAMES.length),
        routeLength: route ? route.slice(1).reduce((sum, p, i) => sum + p.distanceTo(route[i]), 0) : 0,
      });
    }
    for (const trade of TRADE_CALLS) {
      if (!residents.has(trade.npc)) continue;
      this.callers.push({ call: trade.call, every: trade.every, reach: trade.reach, from: 0, to: trade.to, clock: 0, position: new Vector3(), walked: 0, routeLength: 0, npc: trade.npc, names: 0 });
    }
    // the first calls come soon, then settle into their rhythm
    for (const caller of this.callers) caller.clock = 4 + random() * caller.every[0] * 0.6;
  }

  get count(): number { return this.callers.length; }

  update(dt: number, listener: Vector3, day: number, busy: boolean): void {
    for (const caller of this.callers) {
      if (caller.route) {
        caller.walked += dt * WALK_SPEED;
        alongRoute(caller.route, caller.walked, caller.position);
      }
      if (caller.npc) {
        const resident = this.residents.get(caller.npc);
        if (!resident?.present) continue;
        caller.position.copy(resident.position).addScaledVector(resident.normal, 1.15);
      }
      caller.clock -= dt;
      if (caller.clock > 0) continue;
      if (busy || day < caller.from || day > caller.to || caller.position.distanceTo(listener) > caller.reach) {
        caller.clock = 2 + this.random() * 3; // try again a little later
        continue;
      }
      const name = caller.names++;
      const sung = this.host.sing?.(caller.call, caller.position, caller.reach, name) ?? 0;
      // far calls are only heard, near ones are also seen
      const anchor = caller.position;
      if (caller.position.distanceTo(listener) < caller.reach * 0.7) this.host.bubble(() => callText(caller.call, name), () => anchor, Math.max(3, sung + 0.8), 'call', `cry-${caller.call}-${this.callers.indexOf(caller)}`);
      caller.clock = caller.every[0] + this.random() * (caller.every[1] - caller.every[0]);
    }
  }
}
