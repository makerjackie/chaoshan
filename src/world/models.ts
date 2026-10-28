import { BufferAttribute, Group, Matrix4, Mesh, Vector3, type BufferGeometry, type Material } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createToonMaterial } from '../art/toon';
import type { Ctx, Kit } from './context';
import { frameRoot, Part } from './context';

/** Sculpted props generated offline (Codex concept → local Hunyuan3D-2mini → Blender
 * decimate + vertex colors, see art/hy3d/README.md) and shipped as small GLBs in
 * public/models/hy/<name>.glb: feet at the origin, facing +Z, 1 unit tall.
 * Districts place them with `placeModel` while the world is authored; a procedural
 * fallback is drawn right away and hidden once the model arrives (or kept if the
 * file is missing), so the world never waits on a download. */

interface Placement { name: string; group: Group; height: number; fallback: Part | null; tint?: [number, number, number] }

/** Models that ship in public/models/hy/ (others keep their procedural fallback without a request). */
const SHIPPED = new Set(['goose', 'stonelion', 'redboat', 'censer', 'sedan', 'drum', 'fishboat', 'tricycle']);

let placements: Placement[] = [];
export function resetModels(): void { placements = []; }

export interface ModelOptions {
  x?: number; y?: number; z?: number;
  /** Turn around local Y (radians). */
  yaw?: number;
  /** Final height in world units (the GLB is normalized to 1). */
  height?: number;
  /** Collision box [w, h, d] centered over the origin. */
  collider?: [number, number, number];
  /** Drawn now; hidden when the model loads. Authored at the model's origin. */
  fallback?: (k: Kit) => void;
  /** Multiply the baked colors (linear rgb). */
  tint?: [number, number, number];
}

/** Place model `name` at local (x, y, z) of kit `k`. Returns the group (animate it if you like). */
export function placeModel(ctx: Ctx, name: string, k: Kit, o: ModelOptions = {}): Group {
  const local = k.at(o.x ?? 0, o.y ?? 0, o.z ?? 0, o.yaw ?? 0);
  const m = local.s.base ? new Matrix4().multiplyMatrices(local.s.root, local.s.base) : local.s.root.clone();
  const origin = new Vector3().setFromMatrixPosition(m);
  const root = frameRoot(ctx, { ...k.frame, matrix: m, origin });
  const group = new Group();
  group.name = `Model:${name}`;
  root.add(group);
  let fallback: Part | null = null;
  if (o.fallback) {
    fallback = new Part(ctx, group, { ...k.frame, matrix: m, origin }, new Vector3(), placements.length + 3);
    o.fallback(fallback.kit);
    fallback.mount();
  }
  if (o.collider) { const [w, h, d] = o.collider; local.c.box(w, h, d, 0, h / 2, 0); }
  placements.push({ name, group, height: o.height ?? 1, fallback, tint: o.tint });
  return group;
}

const cache = new Map<string, Promise<BufferGeometry | null>>();
let material: Material | null = null;

function loadGeometry(name: string): Promise<BufferGeometry | null> {
  if (!SHIPPED.has(name)) return Promise.resolve(null);
  let pending = cache.get(name);
  if (!pending) {
    pending = new GLTFLoader().loadAsync(`${(import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/'}models/hy/${name}.glb`).then(gltf => {
      let geometry: BufferGeometry | null = null;
      gltf.scene.traverse(object => { const mesh = object as Mesh; if (mesh.isMesh && !geometry) geometry = mesh.geometry; });
      const g = geometry as BufferGeometry | null;
      if (g && !g.getAttribute('color')) {
        const count = g.getAttribute('position').count;
        g.setAttribute('color', new BufferAttribute(new Float32Array(count * 3).fill(0.8), 3));
      }
      // glTF vertex colors are linear RGBA (often normalized shorts): the toon shader wants linear RGB floats
      const color = g?.getAttribute('color');
      if (g && color && (color.itemSize !== 3 || !(color.array instanceof Float32Array))) {
        const out = new Float32Array(color.count * 3);
        for (let i = 0; i < color.count; i++) { out[i * 3] = color.getX(i); out[i * 3 + 1] = color.getY(i); out[i * 3 + 2] = color.getZ(i); }
        g.setAttribute('color', new BufferAttribute(out, 3));
      }
      return g;
    }).catch(() => null);
    cache.set(name, pending);
  }
  return pending;
}

/** A standalone mesh of model `name`, `height` units tall (null if the file is missing). */
export async function loadModelMesh(name: string, height: number): Promise<Mesh | null> {
  if (typeof window === 'undefined') return null;
  material ??= createToonMaterial({ vertexColors: true, name: 'HyModel' });
  const geometry = await loadGeometry(name);
  if (!geometry) return null;
  const mesh = new Mesh(geometry, material);
  mesh.scale.setScalar(height);
  mesh.castShadow = true;
  return mesh;
}

/** Fetch every placed model once and swap it in (fire and forget after the world is built). */
export function loadModels(): void {
  if (typeof window === 'undefined') return;
  material ??= createToonMaterial({ vertexColors: true, name: 'HyModel' });
  for (const p of placements) {
    void loadGeometry(p.name).then(geometry => {
      if (!geometry) return;
      const mesh = new Mesh(geometry, material!);
      mesh.name = `HY:${p.name}`;
      mesh.scale.setScalar(p.height);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      p.group.add(mesh);
      if (p.fallback) for (const part of p.fallback.meshes) part.visible = false;
    });
  }
}
