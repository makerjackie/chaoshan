import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, SRGBColorSpace, Texture, UnsignedByteType } from 'three';

/** The world atlas (public/textures/world-atlas.webp, packed by scripts/build-atlas.mjs from
 * the Codex paintings in art/textures/): leaf cards and painted decals, sampled by the world
 * materials. Until it loads (and in node: tests, the ground bake) a 1x1 white texture stands
 * in, which leaves untextured geometry as it is. */
export const atlasTexture: Texture = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, RGBAFormat, UnsignedByteType);
atlasTexture.needsUpdate = true;

/** Load the atlas into `atlasTexture`'s users. Resolves false where it cannot (node, missing file). */
export async function loadAtlas(onReady: (texture: Texture) => void): Promise<boolean> {
  if (typeof fetch === 'undefined' || typeof createImageBitmap === 'undefined') return false;
  const base = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
  try {
    const response = await fetch(`${base}textures/world-atlas.webp`);
    if (!response.ok) throw new Error(String(response.status));
    // UVs run up from the bottom of the image (the white corner is uv 0,0): flip on decode
    const bitmap = await createImageBitmap(await response.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    const texture = new Texture(bitmap as unknown as HTMLImageElement);
    texture.flipY = false;
    texture.colorSpace = SRGBColorSpace;
    texture.premultiplyAlpha = false;
    texture.generateMipmaps = true;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.magFilter = LinearFilter;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    onReady(texture);
    return true;
  } catch (error) {
    console.warn('world atlas not loaded', error);
    return false;
  }
}
