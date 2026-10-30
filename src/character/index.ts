import { Group, Matrix4, Object3D, Vector3 } from 'three';
import type { Character, CharacterPose } from '../contracts';
import type { NpcId } from '../chapter/data';
import { characterMaterials } from './materials';
import { buildHumanoid, type HumanoidId, type HumanoidSpec } from './humanoid';
import { HumanoidAnimator, type Frame } from './animator';
import { DogAnimator, buildDog } from './dog';
import { SPECS } from './cast';
import type { Bone, Rig, SkinMesh } from './skin';
import { ContactShadow } from './contact';

/** Procedural low-poly character kit. Every character is a bone rig with
 * rigidly skinned, merged geometry (a few draw calls per character) driven by
 * `update(pose)`. See humanoid.ts / animator.ts / cast/* (people) and dog.ts. */

export type { HumanoidId };

const inverse = new Matrix4();
const lookLocal = new Vector3();

interface Rigged {
  rig: Rig;
  meshes: SkinMesh[];
  height: number;
  attachments: Record<string, { bone: Bone; offset: Matrix4 }>;
  /** Advance the animation; `look` is in character-local space. */
  step(pose: CharacterPose, look: Vector3 | null): void;
  /** The animator, for DEV measurements only. */
  animator?: unknown;
  /** Per-character scratch numbers shared with the animator (costume.ts toggles through it). */
  state?: Record<string, number>;
}

function riggedHumanoid(id: HumanoidId, variant?: Partial<HumanoidSpec>): Rigged {
  const build = buildHumanoid({ ...SPECS[id], lod: 'full', ...variant }, characterMaterials());
  const animator = new HumanoidAnimator(build);
  const frame: Frame = { dt: 0, input: { elapsed: 0, dt: 0, moving: 0, airborne: false, verticalSpeed: 0 }, look: null };
  return {
    rig: build.rig, meshes: build.meshes, height: build.height,
    attachments: Object.fromEntries(Object.entries(build.attachments).map(([name, entry]) => [name, { bone: entry.bone, offset: entry.offset }])),
    step: (pose, look) => { frame.dt = pose.dt; frame.input = pose; frame.look = look; animator.update(frame); },
    animator, state: build.state,
  };
}

function riggedDog(): Rigged {
  const build = buildDog(characterMaterials());
  const animator = new DogAnimator(build);
  return {
    rig: build.rig, meshes: build.meshes, height: build.height,
    attachments: Object.fromEntries(Object.entries(build.attachments).map(([name, entry]) => [name, { bone: entry.bone, offset: new Matrix4().makeTranslation(...entry.at) }])),
    step: (pose, look) => animator.update(pose, look),
  };
}

/** A character that may carry two meshes of a hero (built with `lod: 'auto'`, the default). */
export interface DetailCharacter extends Character {
  /** Show the full-detail (true) or low-poly (false) body; a no-op for characters built with one level. */
  setDetail(full: boolean): void;
  /** True when both levels were built, so `setDetail` does something. */
  readonly switchable: boolean;
}

/** `variant` overrides spec fields (other players wear different jackets); `variant.lod` picks the hero mesh. */
export function createCharacter(id: NpcId | HumanoidId, variant?: Partial<HumanoidSpec>): DetailCharacter {
  const group = new Group();
  group.name = `Character:${id}`;
  const rigged = id === 'dog' ? riggedDog() : riggedHumanoid(id, variant);
  for (const skin of rigged.meshes) group.add(skin.mesh);
  const hi = rigged.meshes.filter(skin => skin.channel === 'bodyHi');
  const lo = rigged.meshes.filter(skin => skin.channel === 'bodyLo');
  const switchable = hi.length > 0 && lo.length > 0;
  let showFull = true;
  const applyDetail = () => {
    for (const skin of hi) { const was = skin.mesh.visible; skin.mesh.visible = showFull; if (showFull && !was) skin.invalidate(); }
    for (const skin of lo) { const was = skin.mesh.visible; skin.mesh.visible = !showFull; if (!showFull && !was) skin.invalidate(); }
  };
  if (switchable) applyDetail();
  const contact = new ContactShadow(rigged.rig, rigged.height);
  group.add(contact.mesh);
  if (import.meta.env?.DEV) group.userData.animator = rigged.animator;
  if (rigged.state) group.userData.characterState = rigged.state;
  const syncs: (() => void)[] = [];
  const attachments: NonNullable<Character['attachments']> = {};
  for (const [name, entry] of Object.entries(rigged.attachments)) {
    const object = new Object3D();
    object.name = name;
    object.matrixAutoUpdate = false;
    group.add(object);
    syncs.push(() => { object.matrix.multiplyMatrices(entry.bone.world, entry.offset); object.matrixWorldNeedsUpdate = true; });
    (attachments as Record<string, Object3D>)[name] = object;
  }
  const character: DetailCharacter = {
    group,
    height: rigged.height,
    attachments,
    switchable,
    setDetail(full: boolean) {
      if (!switchable || full === showFull) return;
      showFull = full;
      applyDetail();
      // the new mesh must cast the same shadow as the old one
      for (const skin of full ? hi : lo) skin.mesh.castShadow = (full ? lo : hi)[0].mesh.castShadow;
    },
    update(pose: CharacterPose) {
      let look: Vector3 | null = null;
      if (pose.lookAt) {
        group.updateWorldMatrix(true, false);
        lookLocal.copy(pose.lookAt).applyMatrix4(inverse.copy(group.matrixWorld).invert());
        look = lookLocal;
      }
      rigged.step(pose, look);
      for (const skin of rigged.meshes) if (skin.mesh.visible || !switchable || (skin.channel !== 'bodyHi' && skin.channel !== 'bodyLo')) skin.update();
      contact.update();
      for (const sync of syncs) sync();
      // The follow camera fades the avatar out when a wall pulls it very close.
      const visibility = group.userData.cameraVisibility as number | undefined;
      if (visibility !== undefined) {
        for (const skin of rigged.meshes) {
          if (switchable && (skin.channel === 'bodyHi' || skin.channel === 'bodyLo')) skin.mesh.visible = visibility > 0.12 && (skin.channel === 'bodyHi') === showFull;
          else skin.mesh.visible = visibility > 0.12;
        }
        contact.mesh.visible = visibility > 0.12;
      }
    },
  };
  character.update({ elapsed: 0, dt: 0, moving: 0, airborne: false, verticalSpeed: 0 });
  return character;
}
