import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, Vector3 } from 'three';
import { GAP, Gang, LEAD_GAP } from '../src/gang/index.ts';
import type { FriendId } from '../src/chapter/data.ts';
import type { Resident } from '../src/contracts.ts';
import { advanceOnSphere, sphereTangent } from '../src/sphere.ts';

const RADIUS = 14;
const START_NORMAL = new Vector3(0, 0, 1);
const START = START_NORMAL.clone().multiplyScalar(RADIUS);
const HEADING = sphereTangent(START_NORMAL, new Vector3(1, 0, 0));

class FakeResident {
  readonly group = new Group();
  readonly position = START.clone();
  readonly normal = START_NORMAL.clone();
  readonly forward = HEADING.clone();
  mode = 'home';
  present = false;
  constructor(readonly id: FriendId) {}
  drive(position: Vector3, normal: Vector3, forward: Vector3): void {
    this.position.copy(position);
    this.normal.copy(normal);
    this.forward.copy(forward);
  }
}

const fake = (id: FriendId): Resident => new FakeResident(id) as unknown as Resident;

/** Record a straight great-circle walk, mirroring Gang.record's 0.1 sampling. */
function walk(gang: Gang, steps = 120, step = 0.11): { points: Vector3[]; cumulative: number[]; normal: Vector3; forward: Vector3 } {
  let normal = START_NORMAL.clone();
  let forward = HEADING.clone();
  const points = [START.clone()];
  gang.record(START, normal);
  for (let i = 0; i < steps; i++) {
    const next = advanceOnSphere(normal, forward, HEADING, step, RADIUS);
    normal = next.normal;
    forward = next.forward;
    const position = normal.clone().multiplyScalar(RADIUS);
    // record() only pushes when the last sample is at least SAMPLE (0.1) away.
    if (points[points.length - 1].distanceTo(position) >= 0.1) points.push(position.clone());
    gang.record(position, normal);
  }
  const cumulative = [0];
  for (let i = 1; i < points.length; i++) cumulative.push(cumulative[i - 1] + points[i - 1].distanceTo(points[i]));
  return { points, cumulative, normal, forward };
}

function sampled(trail: { points: Vector3[]; cumulative: number[] }, back: number): Vector3 {
  const total = trail.cumulative[trail.cumulative.length - 1];
  const target = Math.max(0, total - back);
  let lo = 0, hi = trail.points.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (trail.cumulative[mid] < target) lo = mid; else hi = mid;
  }
  const a = trail.points[lo], b = trail.points[hi];
  const span = trail.cumulative[hi] - trail.cumulative[lo];
  return a.clone().lerp(b, span > 1e-9 ? (target - trail.cumulative[lo]) / span : 0);
}

function settle(gang: Gang, seconds = 10): void {
  for (let frame = 0; frame < seconds * 60; frame++) gang.update(1 / 60, () => RADIUS);
}

test('followers fall in behind the player along the recorded trail, in order', () => {
  const gang = new Gang();
  const trail = walk(gang);
  const player = trail.points[trail.points.length - 1].clone();
  const ids: FriendId[] = ['ayuan', 'xiaopang', 'daqiang'];
  for (const id of ids) gang.join(id, fake(id));
  assert.deepEqual(gang.ids, ids);
  assert.equal(gang.size, 3);

  settle(gang);
  gang.ids.forEach((id, index) => {
    const follower = gang.residents()[index];
    const expected = sampled(trail, LEAD_GAP + index * GAP);
    assert.ok(follower.position.distanceTo(expected) < 0.3, `${id} is ${follower.position.distanceTo(expected).toFixed(3)} off its slot`);
    assert.ok(Math.abs(follower.position.length() - RADIUS) < 1e-6, `${id} left the ground`);
    // The trail is straight, so the follower must never be in front of the player.
    const ahead = follower.position.clone().sub(player).dot(trail.forward);
    assert.ok(ahead < -0.01, `${id} stands ${ahead.toFixed(3)} ahead of the player`);
  });
  // Gaps really are LEAD_GAP + i*GAP, not an arbitrary spread.
  const first = gang.residents()[0].position.distanceTo(player);
  const second = gang.residents()[1].position.distanceTo(player);
  assert.ok(Math.abs(first - LEAD_GAP) < 0.3, `lead gap ${first}`);
  assert.ok(Math.abs(second - (LEAD_GAP + GAP)) < 0.3, `second gap ${second}`);
});

test('leave() keeps the remaining order and join() appends to the end', () => {
  const gang = new Gang();
  const trail = walk(gang);
  const [ayuan, xiaopang, daqiang] = [fake('ayuan'), fake('xiaopang'), fake('daqiang')];
  gang.join('ayuan', ayuan);
  gang.join('xiaopang', xiaopang);
  gang.join('daqiang', daqiang);
  settle(gang);

  assert.equal(gang.leave('xiaopang'), xiaopang);
  assert.deepEqual(gang.ids, ['ayuan', 'daqiang']);
  assert.equal(gang.has('xiaopang'), false);
  assert.equal(gang.leave('xiaopang'), undefined);

  gang.join('niuniu', fake('niuniu'));
  assert.deepEqual(gang.ids, ['ayuan', 'daqiang', 'niuniu']);
  // Joining someone already in line is a no-op.
  gang.join('ayuan', fake('ayuan'));
  assert.deepEqual(gang.ids, ['ayuan', 'daqiang', 'niuniu']);

  settle(gang);
  gang.ids.forEach((id, index) => {
    const follower = gang.residents()[index];
    const expected = sampled(trail, LEAD_GAP + index * GAP);
    assert.ok(follower.position.distanceTo(expected) < 0.3, `${id} lost its place after re-ordering`);
  });
  const player = trail.points[trail.points.length - 1].clone();
  assert.ok(gang.residents().every((resident, index) => resident.position.distanceTo(player) > LEAD_GAP * 0.7 + GAP * index * 0.7));
});
