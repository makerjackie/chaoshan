import './people-data.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Mesh, Vector3 } from 'three';
import { createCharacter } from '../src/character/index.ts';
import { SPECS } from '../src/character/cast/index.ts';
import { hasCostume, setCostume } from '../src/character/costume.ts';
import type { CharacterPose, Gesture } from '../src/contracts.ts';
import { FRIENDS, NPC_PLACEMENTS, type NpcId } from '../src/chapter/data.ts';

const KIDS = ['player', ...FRIENDS] as const;
/** The whole cast: every placed resident, the player and the dog. */
const IDS: (NpcId | 'player')[] = ['player', ...new Set(NPC_PLACEMENTS.map(npc => npc.id))];
const ADULT_IDS = IDS.filter(id => id !== 'dog' && !(KIDS as readonly string[]).includes(id));
const GESTURES: Gesture[] = [
  'none', 'wave', 'cheer', 'talk', 'nod', 'shrug', 'work', 'sit', 'lean',
  'shout', 'cry', 'hide', 'cover', 'carry', 'slap', 'hop', 'sleep',
];
const STANCES = ['default', 'fold', 'hips', 'clasp', 'sill'] as const;
const FINITE_IDS = IDS.filter(id => id !== 'ajuan');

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
    const array = (mesh.userData.posed?.() ?? mesh.geometry.attributes.position.array) as Float32Array;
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

/** Per-person triangle budgets: the player carries every prop and the costume (hidden
 * until needed), the kids their costume, grown-ups just their trade. */
// generated heroes (one sculpted mesh each, about 8k triangles) plus their props and costume
const BUDGET = (id: NpcId | 'player') => SPECS[id]?.hero ? 11500 : (KIDS as readonly string[]).includes(id) ? 9000 : 7500;

test('every cast member builds with feet on the ground, attachments and a small mesh budget', () => {
  let meshCount = 0, triangles = 0;
  for (const id of IDS) {
    const character = createCharacter(id);
    const meshes = meshesOf(character);
    assert.ok(meshes.length >= 1 && meshes.length <= 3, `${id}: ${meshes.length} meshes`);
    meshCount += meshes.length;
    let own = 0;
    for (const mesh of meshes) own += (mesh.geometry.index ? mesh.geometry.index.count : mesh.geometry.attributes.position.count) / 3;
    assert.ok(own <= BUDGET(id), `${id}: ${Math.round(own)} triangles`);
    triangles += own;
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
  assert.ok(meshCount <= IDS.length * 2 + 4, `${meshCount} meshes for the whole cast`);
  // thirteen generated heroes at ~8k each; residents past 16.5 m are not drawn, past 9 m cast no shadow
  assert.ok(triangles <= 230000, `${Math.round(triangles)} triangles for the whole cast`);
});

test('heights follow the cast: kids around one metre, Ahong a teenager, adults taller, dog knee-high', () => {
  const height = (id: NpcId | 'player') => createCharacter(id).height;
  for (const id of KIDS) {
    const tall = id === 'ahong' ? 1.25 : 1.1;
    assert.ok(height(id) > 0.75 && height(id) < tall, `${id}: ${height(id)}`);
    assert.ok(height(id) < height('mom'), `${id} should be shorter than an adult`);
  }
  for (const id of ADULT_IDS) assert.ok(height(id) > 1.05 && height(id) < 1.4, `${id}: ${height(id)}`);
  assert.ok(height('dog') > 0.4 && height('dog') < 0.65, `dog: ${height('dog')}`);
});

test('the yingge costume goes on the player and every friend, grounded and finite', () => {
  for (const id of KIDS) {
    const character = createCharacter(id);
    assert.ok(hasCostume(character), `${id}: has a costume`);
    step(character, { stance: 'default' }, 0.3);
    const before = bounds(character);
    setCostume(character, true);
    step(character, { stance: 'default' }, 2);
    const dressed = bounds(character);
    assert.ok(dressed.finite, `${id}: costume geometry is finite`);
    // the pompom stands above the head
    assert.ok(dressed.maxY > before.maxY + 0.03, `${id}: pompom on top (${before.maxY.toFixed(3)} -> ${dressed.maxY.toFixed(3)})`);
    assert.ok(Math.abs(dressed.minY) < 0.04, `${id}: still standing (${dressed.minY})`);
    for (const gesture of ['slap', 'cheer', 'shout', 'wave'] as const) {
      step(character, { gesture, moving: 0 }, 0.5);
      assert.ok(bounds(character).finite, `${id}/${gesture} in costume`);
    }
    step(character, { moving: 1.2 }, 0.6);
    assert.ok(bounds(character).finite, `${id}: running in costume`);
    setCostume(character, false);
    step(character, { moving: 0, gesture: 'none' }, 2);
    assert.ok(Math.abs(bounds(character).maxY - before.maxY) < 0.03, `${id}: costume comes off`);
  }
  assert.equal(hasCostume(createCharacter('mom')), false, 'grown-ups have no costume');
});

test('the player can carry the laundry pole, the goose, the pompom and a snack', () => {
  const character = createCharacter('player');
  for (const carrying of ['pole', 'goose', 'pompom', 'food', null] as const) {
    step(character, { carrying, gesture: carrying ? 'carry' : 'none', moving: 0.7 }, 0.8);
    const { finite, minY } = bounds(character);
    assert.ok(finite, `carrying ${carrying}`);
    assert.ok(minY > -0.04, `carrying ${carrying}: ${minY}`);
  }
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
  for (const id of ['player', 'ahong', 'arui', 'dog'] as const) {
    const character = createCharacter(id);
    const mesh = meshesOf(character)[0];
    const posed = () => (mesh.userData.posed?.() ?? mesh.geometry.attributes.position.array) as Float32Array;
    let previous = posed();
    let worst = 0;
    const pose: CharacterPose = { elapsed: 0, dt: 1 / 60, moving: 0, airborne: false, verticalSpeed: 0 };
    for (let frame = 0; frame < 360; frame++) {
      pose.elapsed += 1 / 60;
      pose.moving = Math.min(1.3, Math.max(0, Math.sin(frame / 60 * 1.1) * 0.8 + 0.5)) * (frame < 280 ? 1 : 0);
      pose.gesture = GESTURES[Math.floor(frame / 24) % GESTURES.length];
      pose.stance = STANCES[Math.floor(frame / 50) % STANCES.length];
      pose.mood = Math.sin(frame / 40) > 0 ? 0.8 : -0.8;
      character.update(pose);
      const array = posed();
      for (let i = 0; i < array.length; i++) worst = Math.max(worst, Math.abs(array[i] - previous[i]));
      previous = array;
    }
    assert.ok(worst < 0.25, `${id}: largest single-frame vertex travel ${worst.toFixed(3)}`);
  }
});

test('Ajuan cast geometry is finite', () => {
  const { finite } = bounds(createCharacter('ajuan'));
  assert.ok(finite, 'Ajuan geometry contains NaN vertices');
});
