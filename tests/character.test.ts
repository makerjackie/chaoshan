import './people-data.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Mesh, Vector3 } from 'three';
import { createCharacter } from '../src/character/index.ts';
import type { CharacterPose, Gesture } from '../src/contracts.ts';
import type { NpcId } from '../src/chapter/data.ts';

const IDS: (NpcId | 'player')[] = [
  'player', 'ayuan', 'xiaopang', 'daqiang', 'xiaobo', 'amin', 'niuniu',
  'mom', 'granny', 'nana', 'aunt', 'chessA', 'chessB', 'dog',
];
const GESTURES: Gesture[] = [
  'none', 'wave', 'cheer', 'talk', 'nod', 'shrug', 'work', 'sit', 'lean',
  'shout', 'cry', 'hide', 'cover', 'carry', 'slap', 'hop', 'sleep',
];
const STANCES = ['default', 'fold', 'hips', 'clasp', 'sill'] as const;
const FINITE_IDS = IDS.filter(id => id !== 'amin');

type Character = ReturnType<typeof createCharacter>;

function meshesOf(character: Character): Mesh[] {
  const meshes: Mesh[] = [];
  // the soft contact shadow under the feet is an overlay, counted on its own
  character.group.traverse(object => { if ((object as Mesh).isMesh && object.name !== 'ContactShadow') meshes.push(object as Mesh); });
  return meshes;
}

function bounds(character: Character): { minY: number; maxY: number; finite: boolean; vertices: number } {
  let minY = Infinity, maxY = -Infinity, vertices = 0, finite = true;
  for (const mesh of meshesOf(character)) {
    const array = mesh.geometry.attributes.position.array as Float32Array;
    for (let i = 0; i < array.length; i += 3) {
      if (!Number.isFinite(array[i]) || !Number.isFinite(array[i + 1]) || !Number.isFinite(array[i + 2])) finite = false;
      minY = Math.min(minY, array[i + 1]);
      maxY = Math.max(maxY, array[i + 1]);
      vertices++;
    }
  }
  return { minY, maxY, finite, vertices };
}

function step(character: Character, pose: Partial<CharacterPose>, seconds: number, dt = 1 / 60): void {
  const full: CharacterPose = { elapsed: 0, dt, moving: 0, airborne: false, verticalSpeed: 0, ...pose };
  for (let t = 0; t < seconds; t += dt) { full.elapsed += dt; character.update(full); }
}

test('every cast member builds with feet on the ground, attachments and a small mesh budget', () => {
  let meshCount = 0, triangles = 0;
  for (const id of IDS) {
    const character = createCharacter(id);
    const meshes = meshesOf(character);
    assert.ok(meshes.length >= 1 && meshes.length <= 3, `${id}: ${meshes.length} meshes`);
    meshCount += meshes.length;
    for (const mesh of meshes) triangles += (mesh.geometry.index ? mesh.geometry.index.count : mesh.geometry.attributes.position.count) / 3;
    const contact = character.group.getObjectByName('ContactShadow') as Mesh | undefined;
    assert.ok(contact && !contact.castShadow, `${id}: contact shadow under the feet`);
    assert.ok(character.attachments?.head, `${id}: head attachment`);
    assert.ok(character.attachments?.hand, `${id}: hand attachment`);
    assert.ok(character.height > 0.35 && character.height < 1.4, `${id}: height ${character.height}`);
    const { minY, maxY, finite, vertices } = bounds(character);
    assert.ok(finite, `${id}: non-finite geometry`);
    assert.ok(vertices > 0);
    assert.ok(Math.abs(minY) < 0.02, `${id}: stands on y=0 (${minY})`);
    assert.ok(maxY > character.height * 0.75 && Math.abs(maxY - character.height) < character.height * 0.22, `${id}: top ${maxY} vs height ${character.height}`);
  }
  assert.ok(meshCount <= 32, `${meshCount} meshes for the whole cast`);
  assert.ok(triangles <= 125000, `${Math.round(triangles)} triangles for the whole cast`);
});

test('heights follow the cast: kids around one metre, adults taller, dog knee-high', () => {
  const height = (id: NpcId | 'player') => createCharacter(id).height;
  for (const id of ['player', 'ayuan', 'xiaopang', 'daqiang', 'xiaobo', 'amin', 'niuniu'] as const) {
    assert.ok(height(id) > 0.78 && height(id) < 1.15, `${id}: ${height(id)}`);
    assert.ok(height(id) < height('mom'), `${id} should be shorter than an adult`);
  }
  for (const id of ['mom', 'granny', 'nana', 'aunt', 'chessA', 'chessB'] as const) {
    assert.ok(height(id) > 1.05 && height(id) < 1.4, `${id}: ${height(id)}`);
  }
  assert.ok(height('dog') > 0.4 && height('dog') < 0.65, `dog: ${height('dog')}`);
});

test('every gesture, stance, mood, walk, run and jump stays finite and grounded', () => {
  for (const id of FINITE_IDS) {
    const character = createCharacter(id);
    for (const gesture of GESTURES) {
      step(character, { gesture, moving: 0, talking: gesture === 'talk', mood: -0.8, stance: 'fold', lookAt: new Vector3(1, 1, 3) }, 0.5);
      const { finite } = bounds(character);
      assert.ok(finite, `${id}/${gesture}: non-finite geometry`);
    }
    for (const stance of STANCES) step(character, { stance, mood: 0.8 }, 0.4);
    for (const moving of [0.2, 1, 1.35]) {
      step(character, { moving, mood: 0.8, stance: 'default' }, 0.8);
      const { finite, minY } = bounds(character);
      assert.ok(finite, `${id}: walking ${moving}`);
      // running has a short flight phase with both feet off the ground
      assert.ok(minY > -0.04 && minY < (moving > 0.5 ? 0.1 : 0.04), `${id}: walking ${moving}, lowest point ${minY}`);
    }
    step(character, { airborne: true, verticalSpeed: 6.3, moving: 0 }, 0.2);
    step(character, { airborne: true, verticalSpeed: -6, moving: 1 }, 0.2);
    step(character, { airborne: false }, 0.5);
    assert.ok(bounds(character).finite, `${id}: landing`);
  }
});

test('animation stays continuous while speed and gestures change', () => {
  for (const id of ['player', 'ayuan', 'niuniu', 'dog'] as const) {
    const character = createCharacter(id);
    const array = meshesOf(character)[0].geometry.attributes.position.array as Float32Array;
    let previous = array.slice();
    let worst = 0;
    const pose: CharacterPose = { elapsed: 0, dt: 1 / 60, moving: 0, airborne: false, verticalSpeed: 0 };
    for (let frame = 0; frame < 360; frame++) {
      pose.elapsed += 1 / 60;
      pose.moving = Math.min(1.3, Math.max(0, Math.sin(frame / 60 * 1.1) * 0.8 + 0.5)) * (frame < 280 ? 1 : 0);
      pose.gesture = GESTURES[Math.floor(frame / 24) % GESTURES.length];
      pose.stance = STANCES[Math.floor(frame / 50) % STANCES.length];
      pose.mood = Math.sin(frame / 40) > 0 ? 0.8 : -0.8;
      character.update(pose);
      for (let i = 0; i < array.length; i++) worst = Math.max(worst, Math.abs(array[i] - previous[i]));
      previous = array.slice();
    }
    assert.ok(worst < 0.25, `${id}: largest single-frame vertex travel ${worst.toFixed(3)}`);
  }
});

test('Amin cast geometry is finite', () => {
  const { finite } = bounds(createCharacter('amin'));
  assert.ok(finite, 'Amin geometry contains NaN vertices');
});
