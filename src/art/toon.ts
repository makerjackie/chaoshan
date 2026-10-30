import { Color, DoubleSide, ShaderMaterial, UniformsLib, UniformsUtils, Vector2, Vector3, Vector4, type Side } from 'three';
import { dir, PLANET_RADIUS, SEA_RADIUS } from '../chapter/data';
import { revivalGlsl, revivalUniforms } from './revival';
import { GPU_SKIN_DECLARATIONS, GPU_SKIN_POSITION } from './gpu-skin';
import { shadowFragmentDeclarations, shadowVertexDeclarations, shadowVertexPosition } from '../shadow-glsl';

/** Shared art-direction constants. Colors are authored in sRGB hex. */
export const PALETTE = {
  ink: '#2a2c3a',
  paper: '#ece6d8',
  shadowTint: '#8d8fd0',
  grass: '#93b26c', grassLight: '#abb97c', sand: '#ead8a8', path: '#d8c6a2', rock: '#a3a8b5',
  water: '#4fb8c9', roofTerracotta: '#e0705a', roofTeal: '#4aa39a', roofMustard: '#e8b84a',
  wallCream: '#f6ead2', wallPink: '#f2b8a8', wallBlue: '#9fd0e6', wood: '#b07a4f',
  leaf: '#5fae6a', leafLight: '#79c27a', blossom: '#f5a9c0', lantern: '#ff8a5c',
} as const;

/** One sun position object shared by every toon material; lighting.ts moves it. */
export const toonShared = {
  uLightPosition: { value: new Vector3(-32, 55, 38) },
  uShadowTint: { value: new Color(PALETTE.shadowTint) },
  uPaper: { value: new Color(PALETTE.paper) },
  uFringe: { value: new Color('#ffd27a') },
  /** 0 day … 1 dusk; sky.setDusk() drives it so toon materials and the grade follow. */
  uDusk: { value: 0 },
  /** PROTOTYPE (proto/woven): moonlit night for the woven title. */
  uNight: { value: 0 },
  /** The player's chest: foliage between the camera and this point is dithered away. */
  uFocus: { value: new Vector3(0, 1e4, 0) },
};

/** Stripes per world unit and the wall slope factor of the pencil hatch field. */
const HATCH_FREQUENCY = 12;
const HATCH_SLOPE = 0.9;

export interface ToonOptions {
  /** Base color multiplied with vertex/instance colors. Default white. */
  color?: string | Color;
  /** Use the geometry's `color` attribute (sRGB values converted to linear when authored with Color). */
  vertexColors?: boolean;
  /** Never desaturate to paper: player, threads, sockets, pickups. */
  alwaysAlive?: boolean;
  /** Self-lit amount (lamps, windows at night, socket glow). */
  emissive?: number;
  /** Requires a float `aSway` attribute (0 = rigid, 1 = tip): foliage/flags wind. */
  sway?: boolean;
  side?: Side;
  /** Skip outline contribution (soft effects). */
  noOutline?: boolean;
  name?: string;
  /** Casts shadows (applied by shadows.ts). Default true. */
  castShadow?: boolean;
  /** Pencil hatching strength in the paper state: 0 disables (tiny props), 1 default. */
  hatch?: number;
  /** Dither away fragments closer to the camera than this (canopies the camera pushes into). */
  nearFade?: number;
  /** The world atlas (leaf cards and painted decals, src/world/atlas-rects.ts): multiplies the
   * base color and cuts out where its alpha is under 0.5. Geometry without `uv` samples (0, 0),
   * the atlas's white corner, so untextured parts are unchanged. */
  atlas?: import('three').Texture;
  /** Painted texture (sign boards): multiplies the base color; geometry needs `uv`. */
  map?: import('three').Texture;
  /** Terrain only: soft grass mottling plus the premultiplied ground paint cube map (`uGroundPaint`, set later). */
  groundPaint?: boolean;
}

/** Hatching axes: pencil stripes are small circles around these two points of the
 * planet (plus a slope term for walls). The points sit in open sea and on the
 * unimportant back side, where the bull's-eye pattern would not be noticed. */
/** Built-up places the field patchwork fades out of (see `setTowns`). */
export const MAX_TOWNS = 40;

const HATCH_AXES = [dir(-38, 0), dir(-55, -80)];
const glslVec3 = (v: Vector3) => `vec3(${v.x.toFixed(5)}, ${v.y.toFixed(5)}, ${v.z.toFixed(5)})`;

const vertexShader = /* glsl */ `
  #include <common>
  ${shadowVertexDeclarations}
  uniform float uTime;
  uniform float uPlanetRadius;
  #ifdef USE_SWAY
    attribute float aSway;
  #endif
  #ifdef USE_SIGNMAP
    varying vec2 vSignUv;
  #endif
  #ifdef USE_ATLAS
    varying vec2 vAtlasUv;
  #endif
  #ifdef USE_GPUSKIN
    ${GPU_SKIN_DECLARATIONS}
  #endif
  varying vec3 vWorldPosition;
  varying vec3 vNormal;
  varying vec3 vColor;
  varying vec3 vHatch;
  varying vec2 vHatchOrigin;
  const vec3 HATCH_AXIS_A = ${glslVec3(HATCH_AXES[0])};
  const vec3 HATCH_AXIS_B = ${glslVec3(HATCH_AXES[1])};
  float hatchField(vec3 p, vec3 axis) {
    float h = length(p);
    float ang = acos(clamp(dot(p / max(h, 1e-3), axis), -1.0, 1.0));
    return (ang * uPlanetRadius + (h - uPlanetRadius) * ${HATCH_SLOPE.toFixed(2)}) * ${HATCH_FREQUENCY.toFixed(2)};
  }
  void main() {
    vec4 local = vec4(position, 1.0);
    #ifdef USE_ATLAS
      vAtlasUv = uv;
    #endif
    vec3 objectNormal = normal;
    #ifdef USE_GPUSKIN
      ${GPU_SKIN_POSITION}
      local = vec4(gpuSkinned, 1.0);
      objectNormal = gpuSkinnedNormal;
    #endif
    vColor = vec3(1.0);
    #ifdef USE_SIGNMAP
      vSignUv = uv;
    #endif
    #ifdef USE_COLOR
      vColor *= color.rgb;
    #endif
    vec3 origin = modelMatrix[3].xyz;
    #ifdef USE_INSTANCING
      local = instanceMatrix * local;
      objectNormal = mat3(instanceMatrix) * objectNormal;
      origin = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xyz;
    #endif
    #ifdef USE_INSTANCING_COLOR
      vColor *= instanceColor.rgb;
    #endif
    vec4 world = modelMatrix * local;
    // Pencil strokes are a world-space field whose phase is zero at the object's
    // origin: stable under camera motion, and they travel with props and characters
    // (translation) instead of sliding over them. World-fixed meshes use origin 0.
    vHatch = world.xyz - origin;
    vHatchOrigin = length(origin) > 0.5 ? vec2(hatchField(origin, HATCH_AXIS_A), hatchField(origin, HATCH_AXIS_B)) : vec2(0.0);
    #ifdef USE_SWAY
      vec3 up = normalize(world.xyz);
      vec3 side = normalize(cross(up, vec3(0.31, 0.83, 0.47)));
      float phase = dot(world.xyz, vec3(0.7, 0.4, 0.6)) + uTime * 1.7;
      world.xyz += (side * sin(phase) + cross(up, side) * cos(phase * 0.8)) * aSway * 0.06;
    #endif
    vWorldPosition = world.xyz;
    vNormal = normalize(mat3(modelMatrix) * objectNormal);
    ${shadowVertexPosition}
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragmentShader = /* glsl */ `
  ${shadowFragmentDeclarations}
  ${revivalGlsl}
  uniform vec3 uColor;
  uniform vec3 uLightPosition;
  uniform vec3 uShadowTint;
  uniform vec3 uPaper;
  uniform vec3 uFringe;
  uniform float uAlwaysAlive;
  uniform float uEmissive;
  uniform float uFlatten;
  uniform float uHatch;
  uniform float uDusk;
  uniform float uNight;
  #ifdef USE_SIGNMAP
    uniform sampler2D uSignMap;
    varying vec2 vSignUv;
  #endif
  #ifdef USE_ATLAS
    uniform sampler2D uAtlas;
    varying vec2 vAtlasUv;
  #endif
  varying vec3 vWorldPosition;
  varying vec3 vNormal;
  varying vec3 vColor;
  varying vec3 vHatch;
  varying vec2 vHatchOrigin;
  const vec3 HATCH_AXIS_A = ${glslVec3(HATCH_AXES[0])};
  const vec3 HATCH_AXIS_B = ${glslVec3(HATCH_AXES[1])};
  float hatchField(vec3 p, vec3 axis) {
    float h = length(p);
    float ang = acos(clamp(dot(p / max(h, 1e-3), axis), -1.0, 1.0));
    return (ang * uPlanetRadius + (h - uPlanetRadius) * ${HATCH_SLOPE.toFixed(2)}) * ${HATCH_FREQUENCY.toFixed(2)};
  }

  // Pencil coverage 0..1 of one stripe family. Strokes fatten with tone (pencil
  // pressure), wander a little, vary per stroke and break up along their length.
  float pencilFamily(float phase, vec3 hp, float tone, float seed, float aa) {
    float s = phase + unSine3(hp * 1.3 + seed) * 0.22;
    float id = floor(s);
    float f = fract(s) - 0.5;
    float r = unHash12(vec2(id, seed));
    float halfWidth = mix(0.04, 0.15, tone) * mix(0.7, 1.2, r);
    float stroke = 1.0 - smoothstep(halfWidth - aa, halfWidth + aa, abs(f));
    float along = unSine3(hp * 3.4 + vec3(id * 1.37, seed * 3.1, id * 0.61));
    float keep = smoothstep(mix(0.0, -0.9, tone), mix(0.45, -0.45, tone), along);
    return stroke * keep * mix(0.6, 1.0, r);
  }

  vec3 sketchColor(vec3 base, float lightAmt, float halfLight, float skyFill, vec3 hp,
      vec2 phase, vec2 fw, float pixelWorld) {
    float value = sqrt(max(unLuma(base), 0.0));
    float dark = 1.0 - smoothstep(0.25, 1.0, value);
    // 0 = fully lit paper, 1 = deepest shade (self shadow + cast shadow).
    float shade = clamp((1.0 - lightAmt) * 0.55 + (1.0 - halfLight) * 0.45, 0.0, 1.0);
    vec3 paper = uPaper * (1.0 - 0.07 * dark);
    paper *= mix(1.0, 0.9, shade);
    paper *= mix(vec3(1.0), vec3(0.95, 0.95, 1.03), shade);
    paper *= 1.0 + 0.03 * unSine3(hp * 0.55) + 0.018 * unSine3(hp * 1.7 + 4.0);
    float tone = clamp((shade - 0.18) * 1.25 * (0.55 + 0.6 * dark + (1.0 - skyFill) * 0.25), 0.0, 1.0) * uHatch;
    if (tone > 0.02) {
      // Screen-stable pencil: pick the stripe octave so strokes stay ~6–12 px
      // apart at any distance (close-ups double the frequency instead of
      // drawing fat bars), and cross-fade between neighbouring octaves.
      vec2 spacing = 1.0 / max(fw, vec2(1e-4));
      vec2 level = clamp(log2(spacing / 7.0), vec2(0.0), vec2(5.0));
      vec2 k = floor(level), t = fract(level);
      vec2 resolved = 1.0 - smoothstep(vec2(0.16), vec2(0.34), fw);
      float coverage = 0.0;
      float a0 = pencilFamily(phase.x * exp2(k.x), hp, tone, 1.0, clamp(fw.x * exp2(k.x) * 0.8, 0.02, 0.3));
      float a1 = pencilFamily(phase.x * exp2(k.x + 1.0), hp, tone, 1.0, clamp(fw.x * exp2(k.x + 1.0) * 0.8, 0.02, 0.3));
      coverage = mix(a0, a1, t.x) * resolved.x;
      float crossAmount = smoothstep(0.6, 0.9, tone);
      if (crossAmount > 0.0) {
        float b0 = pencilFamily(phase.y * exp2(k.y), hp, tone, 7.0, clamp(fw.y * exp2(k.y) * 0.8, 0.02, 0.3));
        float b1 = pencilFamily(phase.y * exp2(k.y + 1.0), hp, tone, 7.0, clamp(fw.y * exp2(k.y + 1.0) * 0.8, 0.02, 0.3));
        coverage = max(coverage, mix(b0, b1, t.y) * resolved.y * crossAmount);
      }
      float average = mix(0.035, 0.14, tone) * 1.2;
      coverage = mix(average, coverage, resolved.x);
      vec3 graphite = vec3(0.16, 0.165, 0.2);
      paper = mix(paper, graphite, clamp(coverage * 0.55, 0.0, 0.6));
    }
    return paper;
  }

  #ifdef USE_NEARFADE
    uniform float uNearFade;
    uniform vec3 uFocus;
  #endif
  #ifdef USE_GROUNDPAINT
    uniform samplerCube uGroundPaint;
    // x: sea radius, y: land radius
    uniform vec2 uFarm;
    // built-up places: xyz the centre direction, w cos of the inner radius; uTownOut cos of the outer
    uniform vec4 uTowns[${MAX_TOWNS}];
    uniform float uTownOut[${MAX_TOWNS}];
    float farmHash(vec2 id) { return fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5453); }
    vec3 srgb(vec3 c) { return pow(c, vec3(2.2)); }
    // Farmland: the patchwork under everything that is not painted. Laid out on the
    // latitude/longitude grid so every field lines up: blocks between straight irrigation
    // canals, long strip plots of one size inside, each strip a winter crop.
    vec4 farmland(vec3 gp, float level) {
      vec3 p = normalize(gp);
      float lat = asin(clamp(p.y, -1.0, 1.0)), lon = atan(p.x, p.z);
      float R = uFarm.y;
      const float BW = 9.6, BH = 7.2;
      float y = lat * R;
      float row = floor(y / BH);
      // a block row keeps one east-west scale, so its field lines run straight along the meridians
      float x = lon * R * cos((row + 0.5) * BH / R);
      float col = floor(x / BW);
      vec2 block = vec2(col, row);
      vec2 inBlock = vec2(x - col * BW, y - row * BH);
      // strips run north-south in some blocks, east-west in others
      bool ns = farmHash(block + 1.7) < 0.5;
      vec2 q = ns ? inBlock.yx : inBlock;
      vec2 size = ns ? vec2(BH / 3.0, BW / 8.0) : vec2(BW / 4.0, BH / 6.0);
      vec2 id = floor(q / size), f = q - id * size;
      float edge = min(min(f.x, size.x - f.x), min(f.y, size.y - f.y));
      float aa = fwidth(q.x) + fwidth(q.y);
      // neighbouring strips are often sown with the same crop
      float pick = farmHash(floor(id / vec2(1.0, 2.0)) + block * 17.0);
      vec3 plot; float rows = 0.0;
      if (pick < 0.2) plot = srgb(vec3(0.66, 0.77, 0.74));            // flooded, sky in the water
      else if (pick < 0.38) { plot = srgb(vec3(0.37, 0.54, 0.29)); rows = 0.5; }  // mustard greens in ridges
      else if (pick < 0.55) { plot = srgb(vec3(0.78, 0.71, 0.5)); rows = 0.2; }   // rice stubble
      else if (pick < 0.7) { plot = srgb(vec3(0.6, 0.46, 0.34)); rows = 0.35; }   // tilled earth
      else if (pick < 0.85) { plot = srgb(vec3(0.58, 0.7, 0.38)); rows = 0.4; }   // radish and garlic
      else plot = srgb(vec3(0.55, 0.64, 0.38));                        // fallow, weedy
      // crop rows run the long way of the strip
      float stripe = abs(fract(f.y / 0.2) - 0.5) * 2.0;
      plot *= 1.0 - rows * 0.45 * smoothstep(0.55, 0.85, stripe);
      plot *= 0.95 + 0.1 * farmHash(id * 3.3 + block);
      vec3 bund = srgb(vec3(0.64, 0.55, 0.42));
      plot = mix(bund, plot, smoothstep(0.05, 0.05 + aa, edge));
      // irrigation canals around each block, an earth track beside them
      vec2 bf = min(inBlock, vec2(BW, BH) - inBlock);
      float toCanal = min(bf.x, bf.y);
      plot = mix(srgb(vec3(0.7, 0.62, 0.48)), plot, smoothstep(0.32, 0.32 + aa, toCanal));
      plot = mix(srgb(vec3(0.4, 0.52, 0.47)), plot, smoothstep(0.14, 0.14 + aa, toCanal));
      float h = length(gp);
      float band = smoothstep(uFarm.x + 0.22, uFarm.x + 0.36, h) * (1.0 - smoothstep(uFarm.y + 0.6, uFarm.y + 0.95, h));
      // near the poles the grid pinches: leave the caps to the meadow
      float caps = 1.0 - smoothstep(0.975, 0.99, abs(p.y));
      float patches = smoothstep(0.16, 0.26, unNoise3(gp * 0.07 + 4.0));
      // inside villages and around the temples: beaten earth with weedy patches, no fields
      float town = 0.0;
      for (int i = 0; i < ${MAX_TOWNS}; i++) town = max(town, smoothstep(uTownOut[i], uTowns[i].w, dot(p, uTowns[i].xyz)));
      if (town > 0.0) {
        float n1 = unNoise3(gp * 0.55 + 3.0), n2 = unNoise3(gp * 2.3 + 9.0);
        vec3 earth = mix(srgb(vec3(0.69, 0.62, 0.5)), srgb(vec3(0.6, 0.53, 0.42)), smoothstep(0.35, 0.75, n2));
        earth = mix(earth, srgb(vec3(0.55, 0.62, 0.4)), smoothstep(0.55, 0.8, n1) * 0.7);
        plot = mix(plot, earth, town);
        patches = mix(patches, 1.0, town);
      }
      // the hills above the fields: grass and scrub, dry patches, bare red earth here and there
      float hill = smoothstep(uFarm.y + 0.55, uFarm.y + 1.15, h) * caps * (1.0 - town);
      if (hill > 0.0) {
        float g1 = unNoise3(gp * 0.45 + 1.0), g2 = unNoise3(gp * 1.4 + 5.0);
        vec3 hillside = mix(srgb(vec3(0.46, 0.6, 0.33)), srgb(vec3(0.66, 0.65, 0.42)), smoothstep(0.35, 0.8, g1));
        hillside = mix(hillside, srgb(vec3(0.64, 0.46, 0.34)), smoothstep(0.62, 0.86, g2) * 0.65);
        plot = mix(plot, hillside, hill);
      }
      return vec4(plot, max(band * level * patches, hill * 0.92) * caps);
    }
  #endif
  void main() {
    #ifdef USE_ATLAS
      vec4 atlas = texture2D(uAtlas, vAtlasUv);
      if (atlas.a < 0.5) discard;
    #endif
    #ifdef USE_NEARFADE
      // leaves near the lens, or between the lens and the player, open up in a dither
      vec3 toFocus = uFocus - cameraPosition;
      float focusLength = length(toFocus);
      vec3 focusDir = toFocus / max(focusLength, 1e-3);
      vec3 rel = vWorldPosition - cameraPosition;
      float along = dot(rel, focusDir);
      float off = length(rel - focusDir * along);
      float keep = smoothstep(0.45, 1.0, length(rel) / uNearFade);
      if (focusLength < 16.0 && along > 0.0 && along < focusLength - 0.4) keep = min(keep, smoothstep(0.9, 1.7, off + max(0.0, along - focusLength + 1.2) * 1.5));
      if (keep < 0.999) {
        vec2 cell = mod(floor(gl_FragCoord.xy), 4.0);
        float bayer = mod(cell.x * 4.0 + cell.y * 9.0 + cell.x * cell.y * 3.0, 16.0) / 16.0;
        if (keep < bayer + 0.03) discard;
      }
    #endif
    vec3 n = normalize(vNormal);
    if (!gl_FrontFacing) n = -n;
    vec3 toLight = normalize(uLightPosition - vWorldPosition);
    float diffuse = dot(n, toLight);
    float shadow = sunShadow();
    // One hard terminator: self shade and cast shadow fall into the same cel.
    float lightAmt = smoothstep(0.02, 0.1, min(diffuse, shadow));
    float halfLight = smoothstep(-0.32, -0.04, diffuse);
    // A soft sky fill keeps the dark side readable on both planet halves.
    vec3 radial = normalize(vWorldPosition);
    float skyFill = 0.5 + 0.5 * dot(n, radial);
    // uFlatten keeps only the vertex colors' brightness pattern (dyed yarn).
    vec3 base = uColor * mix(vColor, vec3(dot(vColor, vec3(0.299, 0.587, 0.114)) * 1.25), uFlatten);
    #ifdef USE_SIGNMAP
      base *= texture2D(uSignMap, vSignUv).rgb;
    #endif
    #ifdef USE_ATLAS
      base *= atlas.rgb;
    #endif
    #ifdef USE_GROUNDPAINT
      {
        // grass: slow light/dark drifts plus a fine meadow grain, then the painted ground on top
        vec3 gp = vWorldPosition;
        vec4 farm = farmland(gp, smoothstep(0.94, 0.985, dot(normalize(vNormal), normalize(gp))));
        base = mix(base, farm.rgb, farm.a);
        float drift = unNoise3(gp * 0.33) * 0.55 + unNoise3(gp * 1.05 + 7.0) * 0.3 + unNoise3(gp * 3.7 + 2.0) * 0.15;
        base *= vec3(0.93 + 0.14 * drift, 0.94 + 0.12 * drift, 0.93 + 0.1 * drift);
        vec4 paint = textureCube(uGroundPaint, normalize(gp));
        base = base * (1.0 - paint.a) + paint.rgb;
      }
    #endif
    float pixelWorld = max(length(dFdx(vHatch)), length(dFdy(vHatch)));
    vec2 phase = vec2(hatchField(vWorldPosition, HATCH_AXIS_A), hatchField(vWorldPosition, HATCH_AXIS_B)) - vHatchOrigin;
    vec2 fw = vec2(fwidth(phase.x), fwidth(phase.y));

    vec3 life = uAlwaysAlive > 0.5 ? vec3(1.0, 0.0, 0.0) : revivalDetail(vWorldPosition);
    float alive = max(life.x, uAlwaysAlive);

    // Revived: flat cel colors. The shadow is the same hue at half value (no
    // violet overlay, no rim), lifted a hair where it faces the open sky.
    vec3 dark = unCelShadow(base) * mix(0.94, 1.06, skyFill);
    vec3 colored = mix(dark, base, lightAmt) + base * 0.04;
    // Dusk warms the light side and deepens the shade.
    colored *= mix(vec3(1.0), mix(vec3(0.84, 0.78, 1.02), vec3(1.0, 0.8, 0.68), lightAmt), uDusk);

    vec3 color = colored;
    if (alive < 0.995) {
      vec3 sketch = sketchColor(base, lightAmt, halfLight, skyFill, vHatch, phase, fw, pixelWorld);
      color = mix(sketch, colored, alive);
    }
    color *= mix(vec3(1.0), vec3(0.34, 0.38, 0.62), uNight);
    color += base * uEmissive * alive;
    float fringe = life.y * (1.0 - uAlwaysAlive);
    color = mix(color, uFringe, fringe * 0.42) + uFringe * fringe * 0.16;
    gl_FragColor = vec4(color, 1.0);
  }
`;

/** The single surface material used by world, characters and props. All
 * instances share sun, palette and revival uniforms by reference. */
export function createToonMaterial(options: ToonOptions = {}): ShaderMaterial {
  const material = new ShaderMaterial({
    name: options.name ?? 'Toon',
    uniforms: {
      ...UniformsUtils.clone(UniformsLib.lights),
      ...revivalUniforms,
      ...toonShared,
      uColor: { value: new Color(options.color ?? '#ffffff') },
      uAlwaysAlive: { value: options.alwaysAlive ? 1 : 0 },
      uEmissive: { value: options.emissive ?? 0 },
      uFlatten: { value: 0 },
      uHatch: { value: options.hatch ?? 1 },
      uNearFade: { value: options.nearFade ?? 0 },
      uGroundPaint: { value: null },
      uAtlas: { value: options.atlas ?? null },
      /** The bone atlas of GPU-skinned characters (character/skin.ts puts it on their twin materials). */
      uBones: { value: null },
      uFarm: { value: new Vector2(SEA_RADIUS, PLANET_RADIUS) },
      uTowns: { value: Array.from({ length: MAX_TOWNS }, () => new Vector4(0, 0, 0, 2)) },
      uTownOut: { value: new Array(MAX_TOWNS).fill(1.5) },
    },
    vertexShader,
    fragmentShader,
    lights: true,
    vertexColors: !!options.vertexColors,
  });
  const side = options.side ?? (options.sway ? DoubleSide : undefined);
  if (side !== undefined) material.side = side;
  if (options.sway) material.defines = { ...material.defines, USE_SWAY: '' };
  if (options.nearFade) material.defines = { ...material.defines, USE_NEARFADE: '' };
  if (options.groundPaint) material.defines = { ...material.defines, USE_GROUNDPAINT: '' };
  if (options.atlas) material.defines = { ...material.defines, USE_ATLAS: '' };
  if (options.map) { material.defines = { ...material.defines, USE_SIGNMAP: '' }; material.uniforms.uSignMap = { value: options.map }; }
  material.userData.planetShadowReceiver = true;
  material.userData.castShadow = options.castShadow ?? true;
  material.userData.noOutline = !!options.noOutline;
  return material;
}

/** Built-up places for the terrain: inside `radius` (world units, from the centre direction)
 * the field patchwork gives way to beaten earth, fading out over `fade` beyond it. */
export function setTowns(material: ShaderMaterial, towns: { dir: Vector3; radius: number }[], fade = 1.8): void {
  const R = PLANET_RADIUS;
  const list = towns.slice(0, MAX_TOWNS);
  if (towns.length > MAX_TOWNS) console.warn(`${towns.length} towns, only ${MAX_TOWNS} fit`);
  list.forEach((t, i) => {
    const n = t.dir.clone().normalize();
    material.uniforms.uTowns.value[i].set(n.x, n.y, n.z, Math.cos(t.radius / R));
    material.uniforms.uTownOut.value[i] = Math.cos((t.radius + fade) / R);
  });
}

/** Linear-space color for vertex/instance color attributes. */
export function linearColor(hex: string): Color {
  return new Color(hex);
}
