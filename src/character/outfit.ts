/** Clothing as data. Every person wears one top, one bottom and one pair of
 * shoes (plus optional socks); the body builder (body.ts) tailors them onto
 * the skin as smooth shells with crisp hems, so the same garment library
 * dresses the player's wardrobe and every resident. Colors are plain hex. */

export type TopKind = 'tee' | 'singlet' | 'shirt' | 'polo' | 'longsleeve' | 'jacket' | 'dress';
export type SleeveKind = 'none' | 'short' | 'elbow' | 'long' | 'rolled';
export type BottomKind = 'shorts' | 'knee' | 'trousers' | 'rolled' | 'skirt' | 'none';
export type ShoeKind = 'sneaker' | 'cloth' | 'sandal' | 'flipflop' | 'leather' | 'boot' | 'canvas' | 'barefoot';

export interface Stripes {
  color: string;
  /** Distance between stripe starts (body units). */
  every?: number;
  /** Stripe width. */
  width?: number;
}

export interface Top {
  kind: TopKind;
  color: string;
  sleeve?: SleeveKind;
  /** Horizontal stripes over the body and sleeves (海魂衫). */
  stripes?: Stripes;
  /** Bands across the chest, torso-local [y, height, color] (y from the waist, chest is ~0.1..0.18). */
  bands?: readonly (readonly [number, number, string])[];
  /** Hem / cuff / collar trim color. */
  trim?: string;
  /** Collar style; shirts and polos default to a turned-down collar. */
  collar?: 'none' | 'round' | 'shirt' | 'mandarin';
  /** Button placket color (shirts). */
  buttons?: string;
  /** Chest pocket (shirts, jackets). */
  pocket?: boolean;
  /** Front opening shows this color underneath (an open jacket over a vest). */
  open?: string;
  /** Hem height, torso-local (default just below the waist). */
  hem?: number;
  /** Tucked into the bottoms (the bottoms are drawn over the top below the waist). */
  tucked?: boolean;
  /** Dress skirt. */
  skirt?: { color?: string; length?: number; flare?: number; trim?: string };
  /** Small flowers scattered over the garment (碎花): petal and center colors. */
  flowers?: { petal: string; center: string };
}

export interface Bottom {
  kind: BottomKind;
  color: string;
  /** Waistband / belt color. */
  belt?: string;
  /** Turned-up cuff color (rolled trousers). */
  cuff?: string;
  /** Suspender color (straps over the shoulders). */
  suspenders?: string;
  /** Skirt length below the waist and flare. */
  length?: number;
  flare?: number;
  /** Pleats drawn as darker vertical lines on a skirt. */
  pleats?: string;
}

export interface Shoes {
  kind: ShoeKind;
  color: string;
  sole?: string;
  accent?: string;
}

/** A sleeveless vest or a cardigan (with sleeves) worn over the top. */
export interface Vest {
  color: string;
  sleeve?: SleeveKind;
  /** Open front shows the top underneath. */
  open?: boolean;
  buttons?: string;
  /** Hem height, torso-local (default a little below the top's hem). */
  hem?: number;
  trim?: string;
}

/** An apron over the front: waist to above the knee, optionally with a bib. */
export interface Apron {
  color: string;
  bib?: boolean;
  /** Waist tie / strap color. */
  tie?: string;
  /** Length below the waist. */
  length?: number;
  pocket?: string;
  flowers?: { petal: string; center: string };
}

export interface Outfit {
  top: Top;
  vest?: Vest;
  apron?: Apron;
  /** Fabric sleeve covers on the forearms (套袖). */
  oversleeves?: string;
  bottom: Bottom;
  shoes: Shoes;
  /** Sock color (null/undefined = bare ankles). */
  socks?: string | null;
  /** Sock height above the ankle (default low). */
  sockHeight?: number;
}

// ---------------------------------------------------------------- wardrobe

/** The player's wardrobe: four categories with a few era pieces each. The hair
 * styles are drawn by the cast's hair helpers (cast/kids.ts). */
export const WARDROBE_CATEGORIES = ['hair', 'top', 'bottom', 'shoes'] as const;
export type WardrobeCategory = typeof WARDROBE_CATEGORIES[number];

export const HAIR_STYLES = ['bowl', 'buzz', 'flat', 'part', 'braids', 'ponytail', 'bob'] as const;
export type HairStyle = typeof HAIR_STYLES[number];

export const TOPS = {
  bandTee: { kind: 'tee', color: '#f7f4ec', sleeve: 'short', trim: '#e9e3d6', bands: [[0.115, 0.04, '#4c8fd1'], [0.082, 0.014, '#e0524a']] },
  sailor: { kind: 'tee', color: '#f4f2ea', sleeve: 'short', stripes: { color: '#28467e', every: 0.034, width: 0.014 } },
  singlet: { kind: 'singlet', color: '#f8f6f0' },
  whiteShirt: { kind: 'shirt', color: '#f2f1ea', sleeve: 'short', buttons: '#dcdad0', pocket: true },
  greenPolo: { kind: 'polo', color: '#3f6e4a', sleeve: 'short', trim: '#2f553a' },
  redTrack: { kind: 'jacket', color: '#c8463e', sleeve: 'long', trim: '#f2efe6', collar: 'mandarin', stripes: undefined, open: '#f7f4ec' },
  floralDress: { kind: 'dress', color: '#f2a7b8', sleeve: 'short', trim: '#fff6f0', skirt: { length: 0.2, flare: 0.07 }, flowers: { petal: '#fff6f0', center: '#f6c244' } },
  // home for the new year: a city kid's light hoodie, and Grandma's red padded jacket
  hoodie: { kind: 'longsleeve', color: '#d6dde3', sleeve: 'long', collar: 'round', trim: '#b8c4cf', bands: [[-0.03, 0.06, '#b8c4cf']] },
  // the default: a zip-up padded jacket in teal (new clothes for the new year, ~15 °C)
  paddedTeal: { kind: 'jacket', color: '#1f6b62', sleeve: 'long', collar: 'mandarin', trim: '#f2efe6', open: '#f2efe6' },
  paddedRed: { kind: 'jacket', color: '#c8402f', sleeve: 'long', collar: 'mandarin', trim: '#e0a62e', buttons: '#e0a62e', flowers: { petal: '#e8705e', center: '#f2c94c' } },
} as const satisfies Record<string, Top>;
export type TopStyle = keyof typeof TOPS;

export const BOTTOMS = {
  navyShorts: { kind: 'shorts', color: '#2e3f78' },
  khakiShorts: { kind: 'shorts', color: '#b9a272' },
  redShorts: { kind: 'shorts', color: '#d9473f' },
  rolledBlack: { kind: 'rolled', color: '#2c2c34', cuff: '#3a3a44' },
  blueTrousers: { kind: 'trousers', color: '#3a4f7a' },
  suspenderShorts: { kind: 'shorts', color: '#7a5a3c', suspenders: '#7a5a3c' },
  pleatSkirt: { kind: 'skirt', color: '#34508c', length: 0.17, flare: 0.06, pleats: '#2a4176' },
  jeans: { kind: 'trousers', color: '#3f5f8a', belt: '#33496a' },
  greyTrousers: { kind: 'trousers', color: '#45454c' },
} as const satisfies Record<string, Bottom>;
export type BottomStyle = keyof typeof BOTTOMS;

export const SHOES = {
  sandals: { kind: 'sandal', color: '#7a3f28' },
  whiteSneakers: { kind: 'sneaker', color: '#f4f2ea', sole: '#e6e0d2', accent: '#d9473f' },
  clothShoes: { kind: 'cloth', color: '#2a2a30', sole: '#efebe0' },
  flipflops: { kind: 'flipflop', color: '#3c78c4' },
  redShoes: { kind: 'leather', color: '#c8362f' },
  canvas: { kind: 'canvas', color: '#5b6b45', sole: '#3c3a34' },
} as const satisfies Record<string, Shoes>;
export type ShoeStyle = keyof typeof SHOES;

export interface WardrobeState { hair: HairStyle; top: TopStyle; bottom: BottomStyle; shoes: ShoeStyle }

export const WARDROBE_OPTIONS: { [K in WardrobeCategory]: readonly WardrobeState[K][] } = {
  hair: HAIR_STYLES,
  top: Object.keys(TOPS) as TopStyle[],
  bottom: Object.keys(BOTTOMS) as BottomStyle[],
  shoes: Object.keys(SHOES) as ShoeStyle[],
};

export const DEFAULT_WARDROBE: Readonly<WardrobeState> = Object.freeze({ hair: 'part', top: 'paddedTeal', bottom: 'greyTrousers', shoes: 'whiteSneakers' });

export function isWardrobeState(value: unknown): value is WardrobeState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const state = value as Record<string, unknown>;
  return WARDROBE_CATEGORIES.every(category => typeof state[category] === 'string' && (WARDROBE_OPTIONS[category] as readonly string[]).includes(state[category] as string));
}

export function sameWardrobe(a: WardrobeState, b: WardrobeState): boolean {
  return WARDROBE_CATEGORIES.every(category => a[category] === b[category]);
}

/** Outfit for a wardrobe state; white socks go with sneakers and cloth shoes. */
export function wardrobeOutfit(state: WardrobeState): Outfit {
  const shoes = SHOES[state.shoes];
  const socks = shoes.kind === 'sneaker' ? '#f6f4ec' : null;
  return { top: TOPS[state.top], bottom: BOTTOMS[state.bottom], shoes, socks };
}

export const WARDROBE_SAVE_KEY = 'chaoshan:wardrobe:v1';

export function parseWardrobeSave(raw: string | null): WardrobeState | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    if (value?.version !== 1 || !isWardrobeState(value.look)) return null;
    const { hair, top, bottom, shoes } = value.look;
    return { hair, top, bottom, shoes };
  } catch { return null; }
}

export function serializeWardrobe(state: WardrobeState): string {
  return JSON.stringify({ version: 1, look: { hair: state.hair, top: state.top, bottom: state.bottom, shoes: state.shoes } });
}
