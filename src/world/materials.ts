import { ShaderMaterial, Vector3 } from 'three';
import { createToonMaterial } from '../art/toon';
import { atlasTexture } from './atlas';

/** Emissive channels for the detail material. Each vertex carries a channel
 * index (`aGlow`); activation code sets `glow[channel]` (tint x level) and the
 * whole district lights up with one uniform write instead of one draw call per
 * lamp. Glow is gated by revival (paper areas never glow). */
export const GLOW = {
  none: 0,
  /** Windows of every home: warm at night. */
  windows: 1,
  /** Lanterns, street lamps and bare bulbs. */
  lamps: 2,
  /** One channel per friend's own door lantern, lit when they get home. */
  homePlayer: 3,
  homeAhong: 4,
  homeAhao: 5,
  homeAyan: 6,
  homeAhai: 7,
  homeAjuan: 8,
  homeArui: 9,
  /** TV glow flickering in a few windows. */
  tv: 10,
  /** Shop interiors under the arcades (beef-ball shop, goose shop). */
  shopLights: 11,
  /** Parade lanterns strung along the route: dark until the parade starts. */
  parade: 12,
  /** Story highlight (chalk circles, the laundry pole, the goose) pulses here. */
  hint: 13,
  /** The pagoda's lamps at night. */
  pagoda: 14,
  /** Temple altar candles and the incense glow. */
  temple: 15,
  /** The opera stage lights (on once the parade starts). */
  stage: 16,
  /** Lighthouse lamp (pulses at night). */
  lighthouse: 17,
  /** Charcoal stoves (tea, oyster omelette) and the drying-room fire. */
  stove: 18,
  /** Station lanterns: each parade station lights its own as it is played. */
  station: 19,
  /** The daylight seen out of granny's front door from inside the full-size house. */
  homeDaylight: 20,
} as const;
export const GLOW_CHANNELS = 24;

export interface WorldMaterials {
  solid: ShaderMaterial;
  detail: ShaderMaterial;
  foliage: ShaderMaterial;
  small: ShaderMaterial;
  terrain: ShaderMaterial;
  /** Current additive emission per channel (rgb already multiplied by level). */
  glow: Vector3[];
  setGlow(channel: number, tint: Vector3 | string | [number, number, number], level: number): void;
}

const TINTS: Record<string, [number, number, number]> = {};

export function createWorldMaterials(): WorldMaterials {
  const solid = createToonMaterial({ vertexColors: true, name: 'WorldSolid', atlas: atlasTexture });
  const terrain = createToonMaterial({ vertexColors: true, name: 'WorldTerrain', castShadow: false, groundPaint: true });
  const small = createToonMaterial({ vertexColors: true, sway: true, name: 'WorldGroundCover', castShadow: false, atlas: atlasTexture });
  const foliage = createToonMaterial({ vertexColors: true, sway: true, name: 'WorldFoliage', nearFade: 3.2, atlas: atlasTexture });
  // round leaf clumps: outline the silhouette only, not every facet
  foliage.userData.smoothInkNormal = true;
  const detail = createToonMaterial({ vertexColors: true, name: 'WorldDetail', castShadow: false, atlas: atlasTexture });
  const glow = Array.from({ length: GLOW_CHANNELS }, () => new Vector3());
  patchGlow(detail, glow);
  const tints = new Map<number, Vector3>();
  return {
    solid, detail, foliage, small, terrain, glow,
    setGlow(channel, tint, level) {
      let rgb = tints.get(channel);
      if (!rgb) { rgb = new Vector3(1, 0.85, 0.5); tints.set(channel, rgb); }
      if (Array.isArray(tint)) rgb.set(tint[0], tint[1], tint[2]);
      else if (typeof tint !== 'string') rgb.copy(tint);
      glow[channel].copy(rgb).multiplyScalar(level);
    },
  };
}
void TINTS;

/** Adds the `aGlow` channel lookup on top of the shared toon shader. If the
 * toon shader changes shape the patch quietly degrades to no glow. */
export function patchGlow(material: ShaderMaterial, glow: Vector3[]): boolean {
  const vertex = material.vertexShader, fragment = material.fragmentShader;
  const anchor = 'color += base * uEmissive * alive;';
  if (!vertex.includes('void main() {') || !fragment.includes('void main() {') || !fragment.includes(anchor)) return false;
  material.vertexShader = vertex.replace('void main() {', 'attribute float aGlow;\nvarying float vGlow;\nvoid main() {\n    vGlow = aGlow;');
  material.fragmentShader = fragment
    .replace('void main() {', `varying float vGlow;\nuniform vec3 uGlow[${GLOW_CHANNELS}];\nvoid main() {`)
    .replace(anchor, `${anchor}\n    color += uGlow[int(vGlow + 0.5)] * alive;`);
  material.uniforms.uGlow = { value: glow };
  return true;
}
