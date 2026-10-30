import './people-data.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCharacter } from '../src/character';
import { playerSpec } from '../src/character/cast/kids';
import { DEFAULT_WARDROBE, WARDROBE_CATEGORIES, WARDROBE_OPTIONS, isWardrobeState, parseWardrobeSave, serializeWardrobe, type WardrobeState } from '../src/character/outfit';
import { WARDROBE_NAMES } from '../src/ui-copy';

test('wardrobe saves round-trip and reject anything malformed', () => {
  const look: WardrobeState = { hair: 'braids', top: 'floralDress', bottom: 'pleatSkirt', shoes: 'redShoes' };
  assert.deepEqual(parseWardrobeSave(serializeWardrobe(look)), look);
  assert.equal(parseWardrobeSave(null), null);
  assert.equal(parseWardrobeSave('not json'), null);
  assert.equal(parseWardrobeSave(JSON.stringify({ version: 2, look })), null);
  assert.equal(parseWardrobeSave(JSON.stringify({ version: 1, look: { ...look, top: 'tuxedo' } })), null);
  assert.ok(isWardrobeState(DEFAULT_WARDROBE));
});

test('every wardrobe piece has a name in both languages and builds a grounded player', () => {
  for (const category of WARDROBE_CATEGORIES) {
    for (const option of WARDROBE_OPTIONS[category]) {
      assert.ok(WARDROBE_NAMES[option]?.zh && WARDROBE_NAMES[option]?.en, `${category}/${option} needs a name`);
      const character = createCharacter('player', playerSpec({ ...DEFAULT_WARDROBE, [category]: option } as WardrobeState));
      assert.ok(character.height > 0.85 && character.height < 1.15, `${option}: height ${character.height}`);
      let minY = Infinity;
      character.group.traverse(object => {
        const geometry = (object as { geometry?: { attributes: { position: { array: ArrayLike<number> } } } }).geometry;
        if (!geometry) return;
        const array = (object.userData.posed?.() ?? geometry.attributes.position.array) as ArrayLike<number>;
        for (let i = 1; i < array.length; i += 3) minY = Math.min(minY, array[i]);
      });
      assert.ok(Math.abs(minY) < 0.02, `${option}: stands on the ground (${minY})`);
    }
  }
});
