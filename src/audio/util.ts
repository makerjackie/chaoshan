/** Small dependency-free helpers shared by the audio modules (unit-tested in node). */

export const clamp = (value: number, min = 0, max = 1): number => Math.min(max, Math.max(min, value));

/** Small seeded PRNG so the reverb room and tests are reproducible. */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Caps simultaneous sounds so a burst of events can never overload the audio thread.
 * priority 0 (footsteps, background) is dropped first, 1 is normal, 2 (story beats) always fits. */
export class VoiceBudget {
  private ends: number[] = [];
  constructor(readonly capacity: number) {}
  active(now: number): number {
    this.ends = this.ends.filter(end => end > now);
    return this.ends.length;
  }
  limit(priority: number): number {
    return priority >= 2 ? Math.ceil(this.capacity * 1.35) : priority >= 1 ? this.capacity : Math.floor(this.capacity * 0.6);
  }
  acquire(now: number, duration: number, priority = 1): boolean {
    if (this.active(now) >= this.limit(priority)) return false;
    this.ends.push(now + Math.max(0.01, duration));
    return true;
  }
  reset(): void { this.ends = []; }
}
