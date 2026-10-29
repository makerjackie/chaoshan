import { CubeTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, SRGBColorSpace, UnsignedByteType } from 'three';

/** The painted ground as six pre-baked cube faces (public/ground/, written by
 * scripts/bake-ground.ts during `npm run build`). Production only: in dev and in node the
 * world bakes it live, so edits show at once. Resolves null when anything is missing, and
 * the caller bakes instead. The bytes are the bake's premultiplied colour, uploaded as is. */
export async function loadBakedGround(): Promise<CubeTexture | null> {
  const env = (import.meta as { env?: { PROD?: boolean; BASE_URL?: string } }).env;
  if (!env?.PROD || typeof fetch === 'undefined' || typeof createImageBitmap === 'undefined') return null;
  const base = `${env.BASE_URL ?? '/'}ground/`;
  try {
    const faces = await Promise.all([0, 1, 2, 3, 4, 5].map(async i => {
      const response = await fetch(`${base}face-${i}.webp`);
      if (!response.ok) throw new Error(String(response.status));
      return createImageBitmap(await response.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    }));
    const cube = new CubeTexture(faces as unknown as HTMLImageElement[]);
    cube.format = RGBAFormat;
    cube.type = UnsignedByteType;
    cube.colorSpace = SRGBColorSpace;
    cube.premultiplyAlpha = false;
    cube.generateMipmaps = true;
    cube.minFilter = LinearMipmapLinearFilter;
    cube.magFilter = LinearFilter;
    cube.flipY = false;
    cube.needsUpdate = true;
    return cube;
  } catch (error) {
    console.warn('baked ground not loaded; painting it here', error);
    return null;
  }
}
