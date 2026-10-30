import { Matrix3, Vector3, type BufferAttribute, type SkinnedMesh } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Rig, SkinBuilder } from './skin';

/** Optional generated dog. Failure leaves the procedural dog available. */
let source: SkinnedMesh | null = null;
export async function loadDog(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const gltf = await new GLTFLoader().loadAsync('/models/dog.glb');
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse(object => { if ((object as SkinnedMesh).isSkinnedMesh && !source) source = object as SkinnedMesh; });
  } catch { source = null; }
}

/** Convert the generated model's automatic weights to the existing two-bone CPU skin. */
export function addModelDog(rig: Rig, skin: SkinBuilder): boolean {
  const mesh: SkinnedMesh | null = source;
  if (!mesh?.skeleton) return false;
  const g = mesh.geometry;
  const pos = g.getAttribute('position') as BufferAttribute;
  const normal = g.getAttribute('normal') as BufferAttribute;
  const color = g.getAttribute('color') as BufferAttribute;
  const joints = g.getAttribute('skinIndex') as BufferAttribute;
  const weights = g.getAttribute('skinWeight') as BufferAttribute;
  if (!pos || !normal || !color || !joints || !weights || !g.index) return false;
  const map = mesh.skeleton.bones.map(bone => rig.ix[bone.name] ?? rig.ix.body);
  const n = pos.count, p = new Float32Array(n * 3), ns = new Float32Array(n * 3), c = new Float32Array(n * 3);
  const a = new Int32Array(n), b = new Int32Array(n), w = new Float32Array(n);
  const point = new Vector3(), direction = new Vector3(), normalMatrix = new Matrix3().getNormalMatrix(mesh.matrixWorld);
  for (let i = 0; i < n; i++) {
    point.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    direction.fromBufferAttribute(normal, i).applyMatrix3(normalMatrix).normalize();
    p.set([point.x, point.y, point.z], i * 3); ns.set([direction.x, direction.y, direction.z], i * 3);
    c.set([color.getX(i), color.getY(i), color.getZ(i)], i * 3);
    let first = -1, second = -1, fw = 0, sw = 0;
    for (let j = 0; j < 4; j++) {
      const weight = weights.getComponent(i, j), joint = joints.getComponent(i, j);
      if (weight > fw) { second = first; sw = fw; first = joint; fw = weight; }
      else if (weight > sw) { second = joint; sw = weight; }
    }
    a[i] = map[first] ?? rig.ix.body; b[i] = map[second] ?? a[i]; w[i] = fw + sw > 0 ? fw / (fw + sw) : 1;
  }
  skin.addBound('body', { p, n: ns, c, a, b, w, i: g.index.array });
  return true;
}
