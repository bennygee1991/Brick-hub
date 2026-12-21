/**
 * The one palette for the whole app (the design pack's "Toy Box Town" colours).
 *
 * The same names and values live in `src/ui/styles.css` (as --c-red, --c-french-blue...)
 * and `art/blender/lib/toybrick.py` (P); tests/palette.test.ts keeps the three the same.
 * A game may have its own colours.ts, but only to give these colours a job
 * (`goo: PAL.lilac`), never a new hex. `npm run palette` counts what is still off it.
 *
 * Yellow means "you can collect me". Red never means danger. Nothing is pure black.
 */
export const PAL = {
  // Brick primaries: heroes, buttons, things to collect
  red: '#E5484D',
  yellow: '#FFD84D',
  blue: '#3BA7E8',
  green: '#7BC74D',
  // Brights and pastels
  orange: '#F5A524',
  pink: '#F2729B',
  teal: '#2EC4B6',
  purple: '#8B5CF6',
  lilac: '#C9A7FF',
  sky: '#7DD3FC',
  mint: '#9EE6C9',
  peach: '#FFC2A1',
  butter: '#FFF1A8',
  french_blue: '#3B5BDB',
  // Nature and materials
  grass: '#86CC63',
  leaf: '#5DB143',
  wood: '#A86B3C',
  oak: '#D9A066',
  brick: '#D9774B',
  brick_dark: '#B5523B',
  terracotta: '#C2410C',
  stone: '#B9AE9A',
  sand: '#D9C9A8',
  glass: '#BFE6FF',
  // Lights and neutrals
  white: '#FFFFFF',
  cream: '#FFF8EC',
  ivory: '#FFF4DC',
  paper: '#FFF9EE',
  silver: '#CBD5E1',
  steel: '#94A3B8',
  slate: '#66768D',
  // Darks: never large areas in daytime
  plum: '#5B3FA8',
  navy: '#2F3B52',
  ink: '#23324A',
  night: '#2B2F6B',
  space: '#1C1A4A',
} as const;

export type PalName = keyof typeof PAL;

/** The CSS variable for a palette colour, e.g. cssVar('french_blue') is 'var(--c-french-blue)'. */
export const cssVar = (name: PalName): string => `var(--c-${name.replace(/_/g, '-')})`;
