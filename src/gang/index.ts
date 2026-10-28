import { Vector3 } from 'three';
import type { FriendId } from '../chapter/data';
import type { Resident } from '../contracts';
import { sphereTangent } from '../sphere';

/** The gang: friends who have come down walk in a line along the player's own
 * footprint trail. The trail is the player's real collision-resolved route, so
 * followers never need pathfinding and never cut through walls. A friend who
 * just joined runs from wherever they are to the end of the line first. */

interface Point { p: Vector3; n: Vector3; d: number }

/** Spacing along the trail between the player and the first friend, then between friends. */
export const LEAD_GAP = 1.0;
export const GAP = 0.82;
const SAMPLE = 0.1;
const MAX_POINTS = 1200;
const RUN = 3.2;

interface Member { id: FriendId; resident: Resident; joining: boolean; pos: Vector3; normal: Vector3; forward: Vector3; speed: number }

export class Gang {
  private readonly trail: Point[] = [];
  private total = 0;
  private readonly members: Member[] = [];
  private readonly scratch = new Vector3();
  private readonly scratchN = new Vector3();
  /** When false the gang stands still (cutscenes and mini-games position friends themselves). */
  active = true;

  get size(): number { return this.members.length; }
  get ids(): FriendId[] { return this.members.map(m => m.id); }
  has(id: FriendId): boolean { return this.members.some(m => m.id === id); }
  residents(): Resident[] { return this.members.map(m => m.resident); }

  /** Reset the trail to a straight line behind a pose (spawn, restore). */
  reset(position: Vector3, normal: Vector3, forward: Vector3): void {
    this.trail.length = 0;
    this.total = 0;
    const back = forward.clone().negate();
    const count = Math.ceil((LEAD_GAP + GAP * 8) / SAMPLE);
    for (let i = count; i >= 0; i--) {
      const n = normal.clone().multiplyScalar(position.length()).addScaledVector(back, i * SAMPLE).normalize();
      this.push(n.clone().multiplyScalar(position.length()), n);
    }
    for (const m of this.members) { this.slot(this.members.indexOf(m), m.pos, m.normal); m.resident.drive(m.pos, m.normal, forward, 0); }
  }

  private push(p: Vector3, n: Vector3): void {
    const last = this.trail[this.trail.length - 1];
    const d = last ? last.d + last.p.distanceTo(p) : 0;
    this.trail.push({ p: p.clone(), n: n.clone(), d });
    this.total = d;
    if (this.trail.length > MAX_POINTS) this.trail.splice(0, this.trail.length - MAX_POINTS);
  }

  /** Record the player's physical position (call every frame). */
  record(position: Vector3, normal: Vector3): void {
    const last = this.trail[this.trail.length - 1];
    if (!last || last.p.distanceTo(position) >= SAMPLE) this.push(position, normal);
  }

  /** Trail point `back` units behind the newest point (clamped to the oldest). */
  private sample(back: number, out: Vector3, outN: Vector3): void {
    const target = this.total - back;
    const t = this.trail;
    if (!t.length) return;
    if (target <= t[0].d) { out.copy(t[0].p); outN.copy(t[0].n); return; }
    let lo = 0, hi = t.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (t[mid].d < target) lo = mid; else hi = mid; }
    const a = t[lo], b = t[hi];
    const f = b.d > a.d ? (target - a.d) / (b.d - a.d) : 0;
    out.lerpVectors(a.p, b.p, f);
    outN.lerpVectors(a.n, b.n, f).normalize();
  }

  private slot(index: number, out: Vector3, outN: Vector3): void {
    this.sample(LEAD_GAP + index * GAP, out, outN);
  }

  /** A point on the trail `extra` units behind the last follower's slot (the parade's sedan). */
  behind(extra: number, out: Vector3, outN: Vector3): void {
    this.sample(LEAD_GAP + Math.max(0, this.members.length - 1) * GAP + extra, out, outN);
  }

  /** A friend comes down: they run to the end of the line. */
  join(id: FriendId, resident: Resident): void {
    if (this.has(id)) return;
    resident.mode = 'follow';
    resident.present = true;
    resident.group.visible = true;
    this.members.push({ id, resident, joining: true, pos: resident.position.clone(), normal: resident.normal.clone(), forward: resident.forward.clone(), speed: 0 });
  }

  /** Put a friend straight into the line (save restore). */
  add(id: FriendId, resident: Resident): void {
    if (this.has(id)) return;
    resident.mode = 'follow';
    resident.present = true;
    const index = this.members.length;
    const pos = new Vector3(), normal = new Vector3();
    this.slot(index, pos, normal);
    this.members.push({ id, resident, joining: false, pos, normal, forward: resident.forward.clone(), speed: 0 });
    resident.drive(pos, normal, resident.forward, 0);
  }

  /** A friend leaves the line (goes home, hides, plays). */
  leave(id: FriendId): Resident | undefined {
    const index = this.members.findIndex(m => m.id === id);
    if (index < 0) return undefined;
    const [member] = this.members.splice(index, 1);
    return member.resident;
  }

  /** Move every follower toward its slot. `playerSpeed` lets the line relax when idle. */
  update(dt: number, ground: (normal: Vector3, near: number) => number): void {
    if (!this.active) {
      // friends are placed by a cutscene or mini-game; resume from wherever they end up
      for (const m of this.members) { m.speed = 0; m.pos.copy(m.resident.position); m.normal.copy(m.resident.normal); m.forward.copy(m.resident.forward); m.joining = true; }
      return;
    }
    const target = this.scratch, targetN = this.scratchN;
    this.members.forEach((m, index) => {
      if (m.resident.mode === 'pose') m.resident.mode = 'follow';
      this.slot(index, target, targetN);
      const toward = target.clone().sub(m.pos);
      const distance = toward.length();
      if (m.joining && distance < 0.5) m.joining = false;
      // far behind (the player teleported or a friend just came out of a door): run, never fly
      const maxSpeed = m.joining ? RUN : distance > 2.5 ? RUN : 2.6;
      let step = 0;
      if (distance > 0.03) {
        const wanted = Math.min(maxSpeed, distance * (m.joining ? 3 : 5));
        m.speed += (wanted - m.speed) * (1 - Math.exp(-dt * 8));
        step = Math.min(distance, m.speed * dt);
        m.pos.addScaledVector(toward.normalize(), step);
        if (distance > 0.05) m.forward.copy(sphereTangent(m.pos.clone().normalize(), toward));
      } else m.speed *= Math.exp(-dt * 10);
      if (distance > 12) m.pos.copy(target);
      const n = m.pos.clone().normalize();
      m.normal.copy(n);
      m.pos.copy(n).multiplyScalar(ground(n, m.pos.length()));
      m.resident.drive(m.pos, m.normal, m.forward, step / Math.max(dt, 1e-4));
    });
  }
}
