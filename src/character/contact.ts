import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Mesh, ShaderMaterial } from 'three';
import { markEffect, overlayBlending } from '../fx/shared';
import type { Rig } from './skin';

/** Soft contact shadow under a character: one blob under the body and one under each foot,
 * fading as the foot lifts. The sun's cast shadow lands beside the feet in the afternoon
 * (and the shadow map is too coarse to reach the soles), so without this the feet read as
 * floating. Drawn in the character's own space (origin at the feet, +Y up) a little above
 * the ground, so it also shows on the precast slabs the feet sink into. */

/** Above the ground: clears slab tops (3 cm) and facet bumps under the flat decal. */
const LIFT = 0.04;

const vertexShader = /* glsl */ `
  attribute vec3 aSpot;
  varying vec3 vSpot;
  void main() {
    vSpot = aSpot;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vSpot;
  void main() {
    float r = length(vSpot.xy);
    float alpha = min(0.9, vSpot.z * (1.0 - smoothstep(0.2, 1.0, r)));
    if (alpha < 0.004) discard;
    // linear color: this is a deep warm brown on screen
    gl_FragColor = vec4(0.03, 0.02, 0.012, alpha);
  }
`;

let shared: ShaderMaterial | undefined;
function material(): ShaderMaterial {
  if (shared) return shared;
  shared = new ShaderMaterial({ name: 'ContactShadow', vertexShader, fragmentShader });
  overlayBlending(shared);
  shared.polygonOffset = true;
  shared.polygonOffsetFactor = -2;
  shared.polygonOffsetUnits = -2;
  shared.userData.noOutline = true;
  return shared;
}

const FEET = ['footL', 'footR', 'pawFL', 'pawFR', 'pawBL', 'pawBR'];

export class ContactShadow {
  readonly mesh: Mesh;
  private readonly feet: number[];
  private readonly body: number;
  private readonly position: BufferAttribute;
  private readonly spot: BufferAttribute;

  constructor(private readonly rig: Rig, private readonly height: number) {
    this.body = rig.ix.hips ?? rig.ix.body ?? 0;
    this.feet = FEET.map(name => rig.ix[name]).filter(index => index !== undefined);
    const quads = 1 + this.feet.length;
    const geometry = new BufferGeometry();
    this.position = new BufferAttribute(new Float32Array(quads * 4 * 3), 3);
    this.spot = new BufferAttribute(new Float32Array(quads * 4 * 3), 3);
    this.position.setUsage(DynamicDrawUsage);
    this.spot.setUsage(DynamicDrawUsage);
    const index: number[] = [];
    for (let q = 0; q < quads; q++) index.push(q * 4, q * 4 + 2, q * 4 + 1, q * 4, q * 4 + 3, q * 4 + 2);
    geometry.setIndex(index);
    geometry.setAttribute('position', this.position);
    geometry.setAttribute('aSpot', this.spot);
    this.mesh = new Mesh(geometry, material());
    this.mesh.name = 'ContactShadow';
    this.mesh.renderOrder = 1;
    markEffect(this.mesh);
  }

  /** After the rig has posed: place the blobs under the body and the feet. */
  update(): void {
    const h = this.height;
    this.position.needsUpdate = this.spot.needsUpdate = true;
    const hips = this.rig.bones[this.body].world.elements;
    // the body blob follows the hips' ground point, slightly longer front to back
    this.quad(0, hips[12], hips[14], h * 0.32, h * 0.36, 0.8);
    let lowest = Infinity;
    for (const b of this.feet) lowest = Math.min(lowest, this.rig.bones[b].world.elements[13]);
    const small = this.feet.length > 2;
    for (let i = 0; i < this.feet.length; i++) {
      const m = this.rig.bones[this.feet[i]].world.elements;
      // a foot lifting off loses its dark contact first, then the blob shrinks away
      const lift = Math.max(0, m[13] - lowest) / (h * 0.14);
      const strength = Math.max(0, 1 - lift) ** 2 * (small ? 0.7 : 1);
      const r = h * (small ? 0.09 : 0.13) * (1 + 0.4 * Math.min(1, lift));
      // centre under the sole: the ankle sits behind the ball of the foot
      this.quad(i + 1, m[12] + m[8] * h * 0.04, m[14] + m[10] * h * 0.04, r, r * 1.35, strength);
    }
  }

  private quad(q: number, x: number, z: number, rx: number, rz: number, strength: number): void {
    const p = this.position.array as Float32Array, s = this.spot.array as Float32Array;
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let c = 0; c < 4; c++) {
      const o = (q * 4 + c) * 3, [u, v] = corners[c];
      p[o] = x + u * rx; p[o + 1] = LIFT; p[o + 2] = z + v * rz;
      s[o] = u; s[o + 1] = v; s[o + 2] = strength;
    }
  }
}
