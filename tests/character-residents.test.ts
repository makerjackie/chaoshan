import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, Vector3 } from 'three';
import { NPC_PLACEMENTS, dir, type NpcId } from '../src/chapter/data.ts';
import type { Resident, ResidentsContext, SurfaceAnchor, World } from '../src/contracts.ts';
import { createResidents, updateResidents } from '../src/residents/index.ts';
import { sphereTangent } from '../src/sphere.ts';

const RADIUS = 14;

function anchorAt(lat: number, lon: number, faceLat = lat + 5, faceLon = lon, radius = RADIUS): SurfaceAnchor {
  const normal = dir(lat, lon);
  const toward = dir(faceLat, faceLon).sub(normal);
  return { position: normal.clone().multiplyScalar(radius), normal, forward: sphereTangent(normal, toward) };
}

function stubWorld(withNpcs = true): World {
  const npcs = {} as World['anchors']['npcs'];
  if (withNpcs) for (const placement of NPC_PLACEMENTS) npcs[placement.id] = anchorAt(placement.lat, placement.lon, placement.faceLat, placement.faceLon);
  return {
    group: new Group(), radius: RADIUS, groundMeshes: [], obstacleMeshes: [], colliderMeshes: [],
    spawnNormal: new Vector3(0, 1, 0),
    anchors: {
      spawn: anchorAt(18.6, -2.4, 5, -1),
      spots: {} as World['anchors']['spots'],
      npcs,
      paths: {},
    },
    sampleRadius: () => RADIUS,
    isWater: () => false,
    setView() {},
    update() {},
    event() {},
    setTime() {},
    setHomeLight() {},
    stats: () => ({}),
  };
}

const far = new Vector3(0, -RADIUS, 0);

function context(playerPosition: Vector3, overrides: Partial<ResidentsContext> = {}): ResidentsContext {
  return { time: 0, dt: 1 / 30, playerPosition, speaking: false, day: 0, ...overrides };
}

function run(residents: readonly Resident[], seconds: number, base: Partial<ResidentsContext> & { playerPosition: Vector3 }): void {
  const dt = 1 / 30;
  for (let t = 0; t < seconds; t += dt) updateResidents(residents, context(base.playerPosition, { ...base, time: t, dt }));
}

const find = (residents: readonly Resident[], id: NpcId): Resident => residents.find(resident => resident.id === id)!;

test('createResidents builds the whole cast with sane state and talk distances', () => {
  const residents = createResidents(stubWorld());
  assert.deepEqual(residents.map(resident => resident.id), NPC_PLACEMENTS.map(placement => placement.id));
  for (const resident of residents) {
    assert.equal(resident.present, true, `${resident.id} present`);
    assert.equal(resident.mode, 'home', `${resident.id} mode`);
    assert.equal(resident.talkEnabled, true);
    assert.equal(resident.marker.visible, false);
    assert.ok(resident.height > 0.4, `${resident.id} height`);
    assert.ok(resident.talkDistance >= 1.3 && resident.talkDistance <= 2.5, `${resident.id} talk distance ${resident.talkDistance}`);
    assert.ok(resident.group.children.includes(resident.character.group), `${resident.id} character attached`);
    assert.ok(Math.abs(resident.position.length() - RADIUS) < 1e-6, `${resident.id} on the ground`);
    const head = resident.focusPosition.clone().sub(resident.position).dot(resident.normal);
    assert.ok(head > resident.height * 0.5 && head < resident.height, `${resident.id} focus ${head}`);
  }
});

test('residents fall back to the placement anchors when the world authors none', () => {
  const residents = createResidents(stubWorld(false));
  const xiaopang = find(residents, 'xiaopang');
  const placement = NPC_PLACEMENTS.find(candidate => candidate.id === 'xiaopang')!;
  const expected = dir(placement.lat, placement.lon).multiplyScalar(RADIUS);
  assert.ok(xiaopang.position.distanceTo(expected) < 1e-6, `fallback position ${xiaopang.position.toArray()}`);
  assert.equal(xiaopang.mode, 'home');
});

test('vanish, appear, place and drive control presence and the render pose', () => {
  const residents = createResidents(stubWorld());
  const xiaopang = find(residents, 'xiaopang');

  xiaopang.vanish();
  assert.equal(xiaopang.present, false);
  assert.equal(xiaopang.mode, 'away');
  assert.equal(xiaopang.group.visible, false);
  run(residents, 0.5, { playerPosition: far });
  assert.equal(xiaopang.group.visible, false, 'a vanished resident must stay hidden');

  xiaopang.appear(true);
  assert.equal(xiaopang.present, true);
  assert.equal(xiaopang.group.visible, true);
  assert.equal(xiaopang.character.group.scale.x, 1);

  const anchor = anchorAt(18, 8);
  xiaopang.place(anchor, 'hidden');
  assert.equal(xiaopang.mode, 'hidden');
  assert.equal(xiaopang.present, true);
  assert.equal(xiaopang.group.visible, true);
  assert.ok(xiaopang.position.distanceTo(anchor.position) < 1e-6);
  assert.ok(xiaopang.normal.distanceTo(anchor.normal) < 1e-6);
  assert.ok(Math.abs(xiaopang.forward.dot(anchor.normal)) < 1e-6);

  const driven = anchorAt(14, 12);
  xiaopang.mode = 'follow';
  xiaopang.drive(driven.position.clone(), driven.normal.clone(), driven.forward.clone(), 2);
  assert.ok(xiaopang.position.distanceTo(driven.position) < 1e-9);
  assert.ok(xiaopang.normal.distanceTo(driven.normal) < 1e-9);
  run(residents, 0.2, { playerPosition: far });
  assert.ok(xiaopang.position.distanceTo(driven.position) < 1e-9, 'drive() pose is not moved by idle ticking');
});

test('appear(false) pops in from small to full size', () => {
  const residents = createResidents(stubWorld());
  const xiaopang = find(residents, 'xiaopang');
  xiaopang.vanish();
  xiaopang.appear(false);
  assert.ok(xiaopang.character.group.scale.x < 0.1, `starts small (${xiaopang.character.group.scale.x})`);
  run(residents, 0.35, { playerPosition: far });
  const middle = xiaopang.character.group.scale.x;
  assert.ok(middle > 0.1, `grows through the middle (${middle})`);
  run(residents, 1.2, { playerPosition: far });
  assert.equal(xiaopang.character.group.scale.x, 1);
});

test('walkTo walks to the target, calls onArrive and returns to home mode', () => {
  const residents = createResidents(stubWorld());
  const xiaobo = find(residents, 'xiaobo');
  const placement = NPC_PLACEMENTS.find(candidate => candidate.id === 'xiaobo')!;
  const target = anchorAt(placement.lat + 2, placement.lon + 2).position;
  let arrivals = 0;
  xiaobo.walkTo(target, 2, () => { arrivals++; });
  assert.equal(xiaobo.mode, 'walk');
  assert.equal(xiaobo.present, true);
  run(residents, 4, { playerPosition: far });
  assert.equal(arrivals, 1, 'onArrive was not called exactly once');
  assert.equal(xiaobo.mode, 'home');
  assert.ok(xiaobo.position.distanceTo(target) < 0.2, `ended ${xiaobo.position.distanceTo(target).toFixed(3)} from the target`);
  assert.ok(Math.abs(xiaobo.position.length() - RADIUS) < 1e-4);
});

test('the news marker bobs while visible and freezes when hidden', () => {
  const residents = createResidents(stubWorld());
  const granny = find(residents, 'granny');
  granny.marker.visible = true;
  const player = granny.position.clone().addScaledVector(new Vector3(0, 0, 1).projectOnPlane(granny.normal).normalize().multiplyScalar(2));
  const heights = new Set<number>();
  for (let t = 0; t < 2; t += 1 / 30) {
    updateResidents(residents, context(player, { time: t }));
    heights.add(Math.round(granny.marker.position.y * 1000));
  }
  assert.ok(heights.size > 5, 'marker is not bobbing');
  assert.ok(granny.marker.position.y > granny.height);
  granny.marker.visible = false;
  const frozen = granny.marker.position.y;
  run(residents, 1, { playerPosition: player });
  assert.equal(granny.marker.position.y, frozen);
});
