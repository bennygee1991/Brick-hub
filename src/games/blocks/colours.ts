/** Block Builder's colours, each one a job for a colour in the app's palette. */
import { PAL } from '../../core/palette';

/** In block order (see B in world.ts). */
export const BLOCK_COLOURS = [
  PAL.sky, PAL.grass, PAL.wood, PAL.stone, PAL.slate, PAL.wood, PAL.leaf, PAL.sand, PAL.sky, PAL.stone,
  PAL.brick, PAL.glass, PAL.oak, PAL.red, PAL.butter, PAL.pink, PAL.red, PAL.yellow, PAL.blue, PAL.green,
  PAL.oak, PAL.oak, PAL.oak,
] as const;

export const C = {
  gem: PAL.pink, gemGlow: PAL.lilac,
  backSoil: '#8A5A33', backStone: '#8F8676', tray: PAL.slate,
  hills: [PAL.grass, PAL.leaf], cloud: PAL.white, sun: PAL.yellow, moon: PAL.ivory,
  blooms: [PAL.pink, PAL.yellow, PAL.lilac, PAL.white, PAL.orange], stem: PAL.leaf,
  day: PAL.sky, dusk: PAL.peach, night: PAL.night, nightLow: PAL.plum,
  dayLight: PAL.cream, moonLight: PAL.glass, dayFill: PAL.glass, nightFill: PAL.glass,
  hatLamp: PAL.butter, lampGlow: PAL.orange, firefly: PAL.butter, band: PAL.cream, star: PAL.yellow, lit: PAL.butter,
} as const;

export const PALETTE_HEX: readonly string[] = [...Object.values(PAL), C.backSoil, C.backStone];
