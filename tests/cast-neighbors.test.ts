import './people-data.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import type { CharacterPose, Gesture } from '../src/contracts.ts';
import { HumanoidAnimator } from '../src/character/animator.ts';
import { buildHumanoid, type HumanoidSpec } from '../src/character/humanoid.ts';
import { characterMaterials } from '../src/character/materials.ts';
import type { SkinMesh } from '../src/character/skin.ts';
import { repairman, gatekeeper, knitter } from '../src/character/cast/neighbors.ts';

const NEIGHBORS: HumanoidSpec[] = [repairman, gatekeeper, knitter];
const ADULT_GESTURES: Gesture[] = ['none', 'talk', 'work', 'sit', 'wave'];

function checkMeshes(meshes: readonly SkinMesh[], label: string): void {
  let vertices = 0;
  for (const skin of meshes) {
    skin.update();
    const array = skin.mesh.geometry.attributes.position.array as ArrayLike<number>;
    for (let i = 0; i < array.length; i++) {
      assert.ok(Number.isFinite(array[i]), `${label}: non-finite vertex component ${i}`);
    }
    vertices += array.length / 3;
  }
  assert.ok(vertices > 0, `${label}: has geometry`);
}

function pose(overrides: Partial<CharacterPose>): CharacterPose {
  return { elapsed: 0, dt: 1 / 60, moving: 0, airborne: false, verticalSpeed: 0, ...overrides };
}

function stepHumanoid(build: ReturnType<typeof buildHumanoid>, animator: HumanoidAnimator, base: Partial<CharacterPose>, seconds = 2): void {
  const dt = 1 / 60;
  const input = pose({ dt, ...base });
  for (let t = 0; t < seconds; t += dt) {
    input.elapsed += dt;
    animator.update({ dt, input, look: null });
    for (const skin of build.meshes) skin.update();
  }
}

test('every neighbor spec builds with finite vertices and an adult height', () => {
  for (const spec of NEIGHBORS) {
    const build = buildHumanoid(spec, characterMaterials());
    assert.ok(build.height >= 0.9 && build.height <= 1.5, `${spec.id} height ${build.height}`);
    assert.ok(build.meshes.length > 0, `${spec.id} has meshes`);
    assert.ok(build.attachments.head, `${spec.id} head attachment`);
    assert.ok(build.attachments.hand, `${spec.id} hand attachment`);
    checkMeshes(build.meshes, spec.id);
  }
});

test('neighbor animators survive two seconds of every core gesture', () => {
  for (const spec of NEIGHBORS) {
    const build = buildHumanoid(spec, characterMaterials());
    const animator = new HumanoidAnimator(build);
    for (const gesture of ADULT_GESTURES) {
      stepHumanoid(build, animator, { gesture, talking: gesture === 'talk' }, 2);
      checkMeshes(build.meshes, `${spec.id}/${gesture}`);
    }
  }
});
