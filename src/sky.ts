import {
  BackSide, Color, DoubleSide, Mesh, Quaternion, RingGeometry, ShaderMaterial, SphereGeometry, Vector3,
} from 'three';
import { sphereOrientation, sphereTangent } from './sphere';
import { revivalUniforms } from './art/revival';
import { PALETTE, toonShared } from './art/toon';
import { glslColor as rgb, noiseGlsl } from './art/glsl';
import { overlayBlending } from './art/blend';
import { createSkyBodies } from './art/sky-bodies';

/** The sky removes character yaw, then compensates 90% of its transported
 * frame rotation. Keep a separate frame so turning or crossing a geographic
 * pole cannot spin the clouds. */
export class PlanetSkyOrientation {
  readonly rotation = new Quaternion();
  private readonly frame = new Quaternion();
  private readonly previousFrame = new Quaternion();
  private readonly offset = new Quaternion();
  private readonly correction = new Quaternion();
  private readonly target = new Quaternion();
  private readonly previousNormal = new Vector3();
  private initialized = false;

  reset(normal: Vector3, forward = sphereTangent(normal)): void {
    this.frame.copy(sphereOrientation(normal, forward));
    this.previousFrame.copy(this.frame);
    this.previousNormal.copy(normal).normalize();
    this.offset.setFromAxisAngle(new Vector3(0, 0, 1), Math.PI * .5);
    this.rotation.copy(this.frame).multiply(this.offset);
    this.initialized = true;
  }

  update(normal: Vector3, forward?: Vector3): Quaternion {
    if (!this.initialized) this.reset(normal, forward);
    const nextNormal = normal.clone().normalize();
    if (this.previousNormal.dot(nextNormal) < -1 + 1e-8) {
      this.reset(nextNormal, forward);
      return this.rotation;
    }
    this.correction.setFromUnitVectors(this.previousNormal, nextNormal);
    this.frame.premultiply(this.correction).normalize();
    this.correction.copy(this.frame).invert().multiply(this.previousFrame);
    this.target.copy(this.offset).premultiply(this.correction);
    this.offset.slerp(this.target, .9).normalize();
    this.rotation.copy(this.frame).multiply(this.offset).normalize();
    this.previousFrame.copy(this.frame);
    this.previousNormal.copy(nextNormal);
    return this.rotation;
  }

  /** The parallel-transported local frame (x = east, y = up, z = north/forward):
   * it follows the player around the planet but never yaws with the character. */
  basis(east: Vector3, up: Vector3, north: Vector3): void {
    east.set(1, 0, 0).applyQuaternion(this.frame);
    up.set(0, 1, 0).applyQuaternion(this.frame);
    north.set(0, 0, 1).applyQuaternion(this.frame);
  }
}

const vertexShader = /* glsl */ `
  varying vec3 vWorld;
  varying vec4 vClip;
  varying vec2 vProjection;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vProjection = vec2(1.0 / projectionMatrix[1][1], projectionMatrix[1][1] / projectionMatrix[0][0]);
    vClip = projectionMatrix * viewMatrix * world;
    gl_Position = vClip;
  }
`;

const fragmentShader = /* glsl */ `
  ${noiseGlsl}
  uniform float uGlobalLife, uTime, uDusk, uTitle, uNight;
  uniform vec3 uUp, uEast, uNorth, uSunDir, uSunShown, uPaper;
  uniform vec3 uHorizon, uMid, uTop;
  uniform float uSunVisible, uMoonVisible;
  varying vec3 vWorld;
  varying vec4 vClip;
  varying vec2 vProjection;

  vec3 graphite() { return ${rgb(0x5a5a68)}; }
  vec3 ink() { return ${rgb(0x2a2c3a)}; }

  float softBands(float t, float n, float softness) {
    float x = clamp(t, 0.0, 0.9999) * n;
    float b = floor(x);
    return (b + smoothstep(0.5 - softness * 0.5, 0.5 + softness * 0.5, fract(x))) / n;
  }

  // Diagonal pencil strokes in sky-direction space: stable while the camera moves.
  float skyStrokes(float az, float el, float freq, float width, float aa) {
    float s = az / 6.2831853 * floor(freq * 6.2831853) * 0.7 + el * freq;
    float f = abs(fract(s) - 0.5);
    return 1.0 - smoothstep(width - aa, width + aa, f);
  }

  // ---- clouds --------------------------------------------------------------
  const float PUFF_X[5] = float[5](-0.52, -0.27, 0.0, 0.27, 0.52);
  const float PUFF_R[5] = float[5](0.12, 0.19, 0.27, 0.2, 0.13);
  // Per-cell cloud parameters, hashed once per pixel instead of once per SDF evaluation.
  struct CloudShape { float scale; float shift; float base; vec4 jitterA; float jitterB; };
  CloudShape cloudShape(vec2 cell, float seed) {
    CloudShape c;
    c.scale = mix(0.62, 1.12, unHash12(cell + seed));
    c.shift = (unHash12(cell + seed + 9.1) - 0.5) * 0.5;
    c.base = 0.16 + unHash12(cell + seed + 4.7) * 0.3;
    c.jitterA = vec4(unHash12(cell + seed * 3.0), unHash12(cell + 1.7 + seed * 3.0), unHash12(cell + 3.4 + seed * 3.0), unHash12(cell + 5.1 + seed * 3.0));
    c.jitterB = unHash12(cell + 6.8 + seed * 3.0);
    return c;
  }
  float puffSdf(vec2 q, CloudShape c) {
    float d = 1e3;
    for (int i = 0; i < 5; i++) {
      float jitter = i < 4 ? c.jitterA[i] : c.jitterB;
      float radius = PUFF_R[i] * c.scale * mix(0.85, 1.15, jitter);
      vec2 center = vec2(c.shift + PUFF_X[i] * c.scale + (jitter - 0.5) * 0.06, c.base + radius * 0.62);
      d = min(d, length(q - center) - radius);
    }
    return max(d, c.base - q.y);
  }
  // x: coverage, y: lower shade, z: deeper lower shade, w: outline
  vec4 cloudLayer(float az, float elA, float cells, float rowH, float seed, float amount, float speed, float aa) {
    float v = elA / rowH + 0.5;
    float row = floor(v);
    float u = az / 6.2831853 * cells + uTime * speed + row * 0.41;
    vec2 cell = vec2(mod(floor(u), cells), row);
    vec2 p = vec2(fract(u), fract(v));
    float aspect = 6.2831853 / cells / rowH;
    vec2 q = vec2((p.x - 0.5) * aspect, p.y);
    float presence = step(1.0 - amount * (1.0 - 0.3 * max(row, 0.0)), unHash12(cell + seed));
    if (presence < 0.5 || row > 3.0) return vec4(0.0);
    CloudShape shape = cloudShape(cell, seed);
    float aaCell = aa / rowH;
    // bounding box of the puffs: most pixels of a populated cell are empty sky
    if (abs(q.x - shape.shift) > 0.7 * shape.scale + 0.04 || q.y > shape.base + 0.55 * shape.scale + 0.1 || q.y < shape.base - 0.05) return vec4(0.0);
    float d0 = puffSdf(q, shape);
    if (d0 > aaCell * 3.0) return vec4(0.0);
    float body = 1.0 - smoothstep(-aaCell, aaCell, d0);
    float lower = body * smoothstep(0.0, aaCell * 2.0, puffSdf(q - vec2(0.012, 0.042), shape));
    float deeper = body * smoothstep(0.0, aaCell * 2.0, puffSdf(q - vec2(0.03, 0.095), shape));
    float outline = 1.0 - smoothstep(0.0, aaCell * 1.6, abs(d0));
    return vec4(body, lower, deeper, outline);
  }

  void main() {
    vec3 rd = normalize(vWorld - cameraPosition);
    float pixelAngle = max(length(fwidth(rd)), 1e-5);
    float skyLife = 1.0 - exp(-uGlobalLife * 5.0);
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec3 forward = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
    vec3 result = vec3(0.0);

    // ============ gameplay sky ============
    if (uTitle < 0.999) {
      float el = dot(rd, uUp);
      float elA = asin(clamp(el, -1.0, 1.0));
      float az = atan(dot(rd, uNorth), dot(rd, uEast));
      float aa = pixelAngle;

      float t = smoothstep(-0.06, 0.62, el);
      vec3 sky = mix(mix(uHorizon, uMid, smoothstep(0.0, 0.42, t)), uTop, smoothstep(0.3, 1.0, t));

      // pencil strokes in the paper sky, fading as color arrives
      float sketchy = (1.0 - skyLife) * smoothstep(0.1, 0.6, el) * (1.0 - smoothstep(0.68, 0.92, el));
      if (sketchy > 0.01) {
        float s1 = skyStrokes(az, elA, 38.0, 0.07, 0.04);
        sky = mix(sky, graphite(), s1 * sketchy * 0.09 * (0.6 + 0.4 * unNoise2(vec2(az * 9.0, elA * 14.0))));
      }

      // sun (drops toward the horizon at dusk)
      float sunAngle = acos(clamp(dot(rd, uSunShown), -1.0, 1.0));
      float sunRadius = 0.052;
      float sunAA = pixelAngle;
      float halo = exp(-sunAngle * 6.0) * 0.16 + exp(-sunAngle * 16.0) * 0.22;
      sky += mix(${rgb(0xffe9a8)}, ${rgb(0xff9a62)}, uDusk) * halo * (0.25 + 0.75 * skyLife) * uSunVisible;
      float sunDisc = 1.0 - smoothstep(sunRadius - sunAA, sunRadius + sunAA, sunAngle);
      vec3 sunColor = mix(${rgb(0xfff6c8)}, ${rgb(0xffc066)}, uDusk);
      sky = mix(sky, mix(uPaper, sunColor, skyLife), sunDisc * uSunVisible);
      float sunRing = (1.0 - smoothstep(0.0, sunAA * 1.8, abs(sunAngle - sunRadius))) * (1.0 - skyLife * 0.85);
      sky = mix(sky, graphite(), sunRing * 0.7);

      // The moon shares the sky draw and sits opposite the sun's path.
      float moonAngle = acos(clamp(dot(rd, uSunShown), -1.0, 1.0));
      float moon = 1.0 - smoothstep(0.038 - pixelAngle, 0.038 + pixelAngle, moonAngle);
      sky += vec3(0.32, 0.37, 0.55) * exp(-moonAngle * 18.0) * uMoonVisible * 0.16;
      sky = mix(sky, vec3(0.91, 0.91, 0.82), moon * uMoonVisible);

      // stars at dusk
      float starAmount = uNight * smoothstep(0.05, 0.6, el);
      if (starAmount > 0.01) {
        vec3 sp = rd * 46.0;
        vec3 cell = floor(sp);
        float h = unHash13(cell);
        if (h > 0.94) {
          vec3 jitter = unHash33(cell + 4.0) * 0.6 + 0.2;
          float dist = length(fract(sp) - jitter) * 1.0;
          float twinkle = 0.65 + 0.35 * sin(uTime * (1.5 + h * 3.0) + h * 40.0);
          float star = (1.0 - smoothstep(0.05, 0.16 + (h - 0.94) * 3.0, dist)) * twinkle;
          sky = mix(sky, vec3(1.0, 0.97, 0.88), star * starAmount);
        }
      }

      // toon clouds
      if (el > -0.3) {
        // flat painted clouds: a pale minty lit shape with one darker underside
        vec3 shadeColor = mix(${rgb(0xc4e2dc)}, ${rgb(0xd9a6c4)}, uDusk);
        vec3 deepColor = mix(${rgb(0xc4e2dc)}, ${rgb(0xa77fb4)}, uDusk);
        vec3 litColor = mix(${rgb(0xe9f3e8)}, ${rgb(0xffc6ac)}, uDusk);
        for (int layer = 0; layer < 2; layer++) {
          vec4 cloud = layer == 0
            ? cloudLayer(az, elA, 6.0, 0.30, 3.0, 0.55, 0.006, aa)
            : cloudLayer(az, elA, 11.0, 0.17, 17.0, 0.45, -0.004, aa);
          if (cloud.x > 0.0) {
            float haze = layer == 1 ? 0.35 : 0.0;
            vec3 coloredCloud = mix(litColor, shadeColor, cloud.y);
            coloredCloud = mix(coloredCloud, deepColor, cloud.z);
            coloredCloud = mix(coloredCloud, sky, haze + (1.0 - smoothstep(-0.05, 0.3, el)) * 0.35);
            coloredCloud = mix(coloredCloud, ${rgb(0x6f9fa3)}, cloud.w * 0.18);
            vec3 paperCloud = uPaper * 1.04;
            float strokes = skyStrokes(az, elA, 52.0, 0.12, 0.05);
            paperCloud = mix(paperCloud, graphite(), (cloud.y * 0.35 + cloud.z * 0.2) * (0.3 + 0.7 * strokes));
            paperCloud = mix(paperCloud, graphite(), cloud.w * 0.55);
            vec3 cloudColor = mix(paperCloud, coloredCloud, skyLife);
            cloudColor = mix(cloudColor, cloudColor * vec3(0.32, 0.35, 0.6), uNight);
            sky = mix(sky, cloudColor, min(1.0, cloud.x + cloud.w * 0.6) * (layer == 1 ? 0.9 : 1.0));
          }
        }
      }
      result = sky;
    }

    // ============ title backdrop ============
    if (uTitle > 0.001) {
      vec2 ndc = vClip.xy / vClip.w;
      float tanY = vProjection.x, aspect = vProjection.y;
      vec2 q = vec2(ndc.x * aspect, ndc.y);
      float r = length(q);
      // a flat, painted summer sky: dusty teal above, a pale warm band at the horizon
      vec3 top = ${rgb(0x6db7c2)}, mid = ${rgb(0x95cdc8)}, low = ${rgb(0xe6e4c8)};
      float h = ndc.y * 0.5 + 0.5;
      vec3 col = mix(low, mid, smoothstep(0.0, 0.55, h));
      col = mix(col, top, smoothstep(0.5, 1.05, h));
      col += ${rgb(0xfff3c8)} * exp(-r * r * 1.4) * 0.1;
      float halo = exp(-pow((r - 0.6) * 2.4, 2.0));
      col = mix(col, ${rgb(0xf3f1df)}, halo * 0.18);
      // soft toon clouds drifting across the backdrop
      for (int i = 0; i < 2; i++) {
        float fi = float(i);
        vec2 cq = vec2(q.x * (0.9 + fi * 0.5) + uTime * (0.006 + fi * 0.004) + fi * 3.1, q.y * (2.4 + fi) - 1.1 + fi * 2.2);
        float c = sin(cq.x * 3.0) * 0.5 + sin(cq.x * 7.3 + 1.7) * 0.25 + sin(cq.x * 13.1 + 4.0) * 0.12 - cq.y;
        float cloud = smoothstep(0.0, 0.02, c) * (1.0 - smoothstep(0.55, 0.62, abs(cq.y + 0.35)));
        col = mix(col, mix(${rgb(0xe9f3e8)}, ${rgb(0xc4e2dc)}, step(0.3, c)), cloud * (0.8 - fi * 0.25));
      }
      if (uNight > 0.001) {
        // night sky behind the planet: deep indigo, a faint glow around the world, white stars
        vec3 night = mix(${rgb(0x262b55)}, ${rgb(0x0c0e22)}, smoothstep(0.2, 1.6, r));
        night += ${rgb(0x5a5fb0)} * exp(-pow((r - 0.55) * 2.4, 2.0)) * 0.35;
        vec2 sp = ndc * vec2(aspect, 1.0) * 60.0;
        vec2 sc = floor(sp);
        float sh = unHash12(sc + 11.0);
        float star = sh > 0.985 ? (1.0 - smoothstep(0.0, 0.18, length(fract(sp) - 0.5))) * (0.6 + 0.4 * sin(uTime * 1.7 + sh * 90.0)) : 0.0;
        night += vec3(0.95, 0.93, 1.0) * star * 0.8;
        col = mix(col, night, uNight);
      }
      result = mix(result, col, uTitle);
    }
    gl_FragColor = vec4(result, 1.0);
  }
`;

/** Procedural gradient dome. Paper-pale until the planet revives (uGlobalLife),
 * then a storybook sky with layered toon clouds, a sun disc and tiny distant
 * worlds; `setDusk` warms it and brings out the first stars. On the title
 * screen (no player normal) it paints a soft paper backdrop with a faint orbit. */
export function createPlanetSky() {
  const material = new ShaderMaterial({
    name: 'UnspoolSky',
    userData: { noOutline: true },
    uniforms: {
      uGlobalLife: revivalUniforms.uGlobalLife,
      uTime: { value: 0 },
      uDusk: toonShared.uDusk,
      uNight: toonShared.uNight,
      uTitle: { value: 1 },
      uUp: { value: new Vector3(0, 1, 0) },
      uEast: { value: new Vector3(1, 0, 0) },
      uNorth: { value: new Vector3(0, 0, 1) },
      uSunDir: { value: new Vector3(-0.4, 0.8, 0.45).normalize() },
      uSunShown: { value: new Vector3(-0.4, 0.8, 0.45).normalize() },
      uPaper: toonShared.uPaper,
      uHorizon: { value: new Color() }, uMid: { value: new Color() }, uTop: { value: new Color() },
      uSunVisible: { value: 1 }, uMoonVisible: { value: 0 },
    },
    vertexShader,
    fragmentShader,
    side: BackSide,
    depthWrite: false,
  });
  // Large enough that the portrait title camera (≈69 from the center) stays inside.
  const mesh = new Mesh(new SphereGeometry(90, 32, 24), material);
  mesh.name = 'UnspoolSky';
  // Drawn last among the opaque meshes with the depth test on: pixels already covered by the planet
  // and its props never run the (comparatively heavy) sky shader.
  mesh.renderOrder = 1000;
  mesh.userData.noOutline = true;
  mesh.userData.ignoreDepthPrepass = true;
  mesh.frustumCulled = false;

  // A faint dashed orbit line around the home planet, visible on the title screen only.
  const orbitMaterial = new ShaderMaterial({
    name: 'UnspoolTitleOrbit',
    side: DoubleSide,
    userData: { noOutline: true },
    uniforms: { uTime: { value: 0 }, uAmount: { value: 1 }, uColor: { value: new Color(PALETTE.ink) } },
    vertexShader: /* glsl */ `
      varying vec2 vPlane;
      void main() { vPlane = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime, uAmount;
      uniform vec3 uColor;
      varying vec2 vPlane;
      void main() {
        float angle = atan(vPlane.y, vPlane.x);
        float ring = step(0.5, fract(angle * 22.0 / 3.14159 + uTime * 0.02));
        gl_FragColor = vec4(uColor, 0.34 * uAmount * ring);
      }
    `,
  });
  overlayBlending(orbitMaterial);
  const orbit = new Mesh(new RingGeometry(21.45, 21.62, 192, 1), orbitMaterial);
  orbit.name = 'UnspoolTitleOrbit';
  orbit.rotation.set(Math.PI / 2 - 0.34, 0.2, 0.12);
  orbit.renderOrder = 5;
  orbit.userData.noOutline = true;
  orbit.userData.ignoreDepthPrepass = true;
  orbit.frustumCulled = false;
  mesh.add(orbit);

  const orientation = new PlanetSkyOrientation();
  const east = new Vector3(), up = new Vector3(), north = new Vector3(), sun = new Vector3();
  let title = 1, lastTime = 0, hour = 12;
  // Keyframes wrap at midnight; interpolated colors keep every transition continuous.
  const palette = [
    [0, 0x293957, 0x182747, 0x0c1731], [4.5, 0x3a4568, 0x202e51, 0x111d39],
    [6, 0xf2bdad, 0xa8b9cb, 0x6d96b3], [7.5, 0xf5ddbb, 0xb8d9df, 0x79b6d2],
    [12, 0xd8e9e5, 0x9fd1e1, 0x64a9cf], [16.5, 0xf3d4ac, 0xb9cfcd, 0x79afc4],
    [18, 0xffaa78, 0xd98faa, 0x716da7], [19, 0x9e859f, 0x596c98, 0x293d6a],
    [21, 0x354668, 0x202f50, 0x101b36], [24, 0x293957, 0x182747, 0x0c1731],
  ];
  const colorA = new Color(), colorB = new Color();
  function setHour(value: number) {
    hour = ((value % 24) + 24) % 24;
    const next = palette.findIndex(frame => frame[0] > hour);
    const a = palette[next - 1], b = palette[next];
    let t = (hour - a[0]) / (b[0] - a[0]); t = t * t * (3 - 2 * t);
    for (const [i, name] of ['uHorizon', 'uMid', 'uTop'].entries()) {
      material.uniforms[name].value.copy(colorA.setHex(a[i + 1])).lerp(colorB.setHex(b[i + 1]), t);
    }
    const fade = (x: number, lo: number, hi: number) => Math.min(1, Math.max(0, (x - lo) / (hi - lo)));
    material.uniforms.uSunVisible.value = fade(hour, 5.5, 6.2) * (1 - fade(hour, 18.2, 19));
    material.uniforms.uMoonVisible.value = 1 - fade(hour, 5.4, 6.5) + fade(hour, 18.4, 19.4);
  }
  setHour(hour);

  // Tiny distant worlds: a separate instanced-quad draw (keeps this shader small and cheap).
  const bodies = createSkyBodies();
  mesh.add(bodies.mesh);
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    bodies.mesh.visible = false;
  };

  const api = {
    mesh,
    reset(normal: Vector3, forward: Vector3) { orientation.reset(normal, forward); },
    setHour,
    setDusk(amount: number) { toonShared.uDusk.value = Math.min(1, Math.max(0, amount)); },
    update(time: number, normal?: Vector3, forward?: Vector3) {
      const dt = Math.min(0.1, Math.max(0, time - lastTime)); lastTime = time;
      const uniforms = material.uniforms;
      uniforms.uTime.value = time;
      title += ((normal ? 0 : 1) - title) * (1 - Math.exp(-dt * 3));
      if (Math.abs(title - (normal ? 0 : 1)) < 0.002) title = normal ? 0 : 1;
      uniforms.uTitle.value = title;
      orbit.visible = title > 0.01;
      orbitMaterial.uniforms.uAmount.value = title;
      orbitMaterial.uniforms.uTime.value = time;
      if (normal) {
        orientation.update(normal, forward);
        orientation.basis(east, up, north);
        uniforms.uUp.value.copy(normal).normalize();
        uniforms.uEast.value.copy(east);
        uniforms.uNorth.value.copy(north);
        sun.copy(toonShared.uLightPosition.value).addScaledVector(normal, -15).normalize();
        uniforms.uSunDir.value.copy(sun);
        // Follow the light direction, including its low morning and evening arcs.
        uniforms.uSunShown.value.copy(sun);
        bodies.setSun(sun);
        bodies.updateGame(east, north, uniforms.uUp.value, 1 - title);
      }
    },
  };
  // Dev-only handle for screenshots (look workstream): __unspoolLook.sky.setDusk(.6) etc.
  if (import.meta.env?.DEV && typeof window !== 'undefined') {
    const look = ((window as unknown as { __unspoolLook?: Record<string, unknown> }).__unspoolLook ??= {});
    look.sky = api;
  }
  return api;
}
