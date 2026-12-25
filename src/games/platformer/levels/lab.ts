/**
 * The Lab: one of every moving piece, side by side, to try them out. Only opened with
 * `?test&boltlab` in the address, then `__boltHub.open('lab')`. Not in any world, so
 * children never see it.
 */
import type { LevelDef, Piece, PlatformDef, V3 } from './types';

/** Each piece has its own bay, 14 apart, with a landing on each side of a gap. */
const bay = (i: number, near = 6, gap = 8): PlatformDef[] => [
  { at: [i * 14, 0, 0], w: 8, d: near, h: 1.2 },
  { at: [i * 14, 0, -near / 2 - gap - 3], w: 8, d: 6, h: 1.2 },
];
export const BAYS = ['spring', 'step', 'bonk', 'lift', 'conveyor', 'turner', 'wobble', 'cloudPuff', 'honey', 'fan', 'bubble', 'toys', 'wind'] as const;
const x = (b: (typeof BAYS)[number]) => BAYS.indexOf(b) * 14;
const kit: Piece[] = [
  { type: 'spring', at: [x('spring'), 0, -1.5] }, { type: 'spring', at: [x('spring') + 2.5, 0, -1.5], look: 'flower' },
  { type: 'button', at: [x('step'), 0, 0], id: 'gate', mode: 'step' }, { type: 'gate', at: [x('step'), 0, -2.6], w: 8, h: 2.5, listen: 'gate' },
  { type: 'button', at: [x('bonk'), 0, 0], id: 'bridge', mode: 'bonk' }, { type: 'bridge', at: [x('bonk'), 0, -7], w: 3, d: 8, listen: 'bridge' },
  { type: 'button', at: [x('lift') - 2.5, 0, 0], id: 'lift', mode: 'step' }, { type: 'lift', at: [x('lift'), 0, -4.5], to: [x('lift'), 3, -9], w: 3, d: 3, listen: 'lift' },
  { type: 'conveyor', at: [x('conveyor'), 0, -7], w: 3, d: 8, dir: [0, -1], speed: 3 },
  { type: 'turner', at: [x('turner'), 0, -7], r: 3.6, speed: 8 },
  { type: 'wobble', from: [x('wobble'), 0, -3], to: [x('wobble'), 0, -11] },
  { type: 'cloudPuff', at: [x('cloudPuff'), 0, -5], w: 2.6 }, { type: 'cloudPuff', at: [x('cloudPuff'), 0, -8.8], w: 2.6 },
  { type: 'honey', at: [x('honey'), 0, 0], w: 5, d: 3.5 },
  { type: 'fan', at: [x('fan'), 0, 0], dir: [0, 1, 0], reach: 4, r: 1.3, strength: 6 },
  { type: 'bubble', from: [x('bubble'), 1, -4.2], to: [x('bubble'), 1.6, -12.5] },
  { type: 'animal', at: [x('toys') - 2.4, 0, -1], kind: 'sheep' }, { type: 'animal', at: [x('toys') + 2.4, 0, -1], kind: 'duck' }, { type: 'silly', at: [x('toys'), 0, -1.4], id: 'silly', prank: 'hats' },
  { type: 'fan', at: [x('wind') - 3.6, 1, 0], dir: [1, 0, 0], reach: 7, r: 1.6, strength: 3 },
];
export const LAB: LevelDef = {
  id: 'lab', name: 'The Lab', intro: 'Try everything!', start: [0, 0, 2] as V3, killY: -8,
  platforms: BAYS.flatMap((_, i) => bay(i)), bolts: [], tinkerbots: [], checkpoints: [], enemies: [], mushrooms: [], signs: [], deco: {}, kit,
};
