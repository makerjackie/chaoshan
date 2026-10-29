import { LOW_DETAIL } from './performance';
import { BoxGeometry, Group, Mesh, Vector3 } from 'three';
import { createToonMaterial } from './art/toon';
import { createCharacter } from './character';
import type { Character } from './contracts';
import type { Gang } from './gang';
import { sphereOrientation, sphereTangent } from './sphere';
import { loadModelMesh } from './world/models';

/** The gods' sedan (神轿) carried by four villagers behind the yingge troupe during the
 * parade: it walks the player's footprint trail like the troupe does, a little way behind
 * the last dancer, bobbing on its bearers' shoulders. The deity stays behind closed
 * curtains (the Hunyuan sedan model's curtains are drawn). */
export interface Procession {
  group: Group;
  update(dt: number, elapsed: number, on: boolean, speed: number, ground: (normal: Vector3, near: number) => number): void;
}

const BEARERS = [
  { id: 'captain', shirt: '#f4f1e8', side: -1, along: 1 },
  { id: 'teafarmer', shirt: '#f4f1e8', side: 1, along: 1 },
  { id: 'beefman', shirt: '#f4f1e8', side: -1, along: -1 },
  { id: 'pijiao', shirt: '#f4f1e8', side: 1, along: -1 },
] as const;

export function createProcession(gang: Gang): Procession {
  const group = new Group();
  group.name = 'Procession';
  group.visible = false;
  const sedan = new Group();
  group.add(sedan);
  // a red-and-gold box until the sedan model has loaded
  const stand = new Mesh(new BoxGeometry(0.62, 0.9, 0.62), createToonMaterial({ color: '#b5342a' }));
  stand.position.y = 0.45;
  sedan.add(stand);
  void loadModelMesh('sedan', 1.35).then(mesh => { if (mesh) { sedan.remove(stand); sedan.add(mesh); } });
  const bearers: { character: Character; side: number; along: number }[] = BEARERS.map(b => {
    const character = createCharacter(b.id, { shirt: b.shirt, lod: LOW_DETAIL ? 'low' : 'full' });
    group.add(character.group);
    return { character, side: b.side, along: b.along };
  });
  const center = new Vector3(), centerN = new Vector3(), ahead = new Vector3(), aheadN = new Vector3();
  const forward = new Vector3(), right = new Vector3(), p = new Vector3();
  let walk = 0;
  return {
    group,
    update(dt, elapsed, on, speed, ground) {
      group.visible = on;
      if (!on) return;
      gang.behind(2.0, center, centerN);
      gang.behind(1.6, ahead, aheadN);
      forward.copy(sphereTangent(centerN, ahead.clone().sub(center)));
      if (forward.lengthSq() < 1e-6) forward.set(0, 0, 1);
      right.crossVectors(centerN, forward).normalize();
      walk += (Math.min(1, speed / 2.4) - walk) * (1 - Math.exp(-dt * 6));
      const lift = 0.62 + 0.025 * Math.sin(elapsed * 9) * walk;
      const r = ground(centerN, center.length());
      sedan.position.copy(centerN).multiplyScalar(r + lift);
      sedan.quaternion.copy(sphereOrientation(centerN, forward));
      for (const b of bearers) {
        p.copy(center).addScaledVector(right, b.side * 0.34).addScaledVector(forward, b.along * 0.62);
        const n = p.clone().normalize();
        b.character.group.position.copy(n).multiplyScalar(ground(n, p.length()));
        b.character.group.quaternion.copy(sphereOrientation(n, forward));
        b.character.update({ elapsed, dt, moving: walk * 0.72, airborne: false, verticalSpeed: 0, gesture: 'carry', mood: 0.6 });
      }
    },
  };
}
