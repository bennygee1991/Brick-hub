/** Comet's colours: the shared palette (src/core/palette.ts) with jobs to do. Never a new colour here. */
import { PAL } from '../../core/palette';

export const COMET = {
  brand: PAL.french_blue, accent: PAL.teal, magic: PAL.lilac,
  space: PAL.space, night: PAL.night, plum: PAL.plum,
  /** Things to pick up: finds, dropped parcels, stars. */
  collect: PAL.yellow,
  /** This way: the big arrow, the bracket, the next race ring. */
  guide: PAL.orange,
  /** The dotted trail to follow. */
  halo: PAL.butter,
  beam: PAL.sky, glass: PAL.glass, tin: PAL.silver, tinDark: PAL.steel, ink: PAL.ink, paper: PAL.paper,
} as const;

/** Each region's light: two cloud colours and an accent. */
const LIGHT = {
  sparkle: [PAL.purple, PAL.pink, PAL.yellow],
  central: [PAL.blue, PAL.teal, PAL.purple],
  bloom: [PAL.mint, PAL.green, PAL.butter],
  crystal: [PAL.sky, PAL.blue, PAL.white],
  redrock: [PAL.brick, PAL.terracotta, PAL.peach],
  mining: [PAL.stone, PAL.slate, PAL.orange],
  neon: [PAL.purple, PAL.pink, PAL.teal],
  edge: [PAL.plum, PAL.lilac, PAL.teal],
};
/** The middle cloud: teal at home, and dark where the sky should stay deep. */
const DEEP: Partial<Record<keyof typeof LIGHT, string>> = { sparkle: PAL.teal, mining: PAL.space, neon: PAL.space, edge: PAL.space };
export type LightId = keyof typeof LIGHT;
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',');
/** The five clouds of a region's nebula, strongest first, over the same deep space blue. */
export const nebulaOf = (id: LightId): string[] => { const [a, b, c] = LIGHT[id]; return [a, b, DEEP[id] ?? PAL.french_blue, a, c].map(rgb); };

/** The ship paints before the shared palette, and what each one is now: a painted ship keeps its colour. */
export const OLD_PAINTS: Record<string, string> = Object.fromEntries([
  ['E8443A', PAL.red], ['FFB84D', PAL.orange], ['FFC93C', PAL.yellow], ['5EE0C8', PAL.teal], ['3A86FF', PAL.blue],
  ['B48CF2', PAL.lilac], ['FBFBF8', PAL.white], ['2B2F45', PAL.navy],
].map(([old, now]) => [`#${old}`, now]));
