/**
 * Workshop Island, where every level's door is. The workshop stands at the back, and a
 * coloured path runs out from the middle for each world, with its doors along it in order
 * and a World Gate at the end. The doors are laid out from the worlds themselves, so a new
 * world only needs its path.
 */
import { PAL } from '../../../core/palette';
import type { LevelDef, V3, WorldDef } from './types';

/** The middle of the island, and how far it is to the edge. */
export const ISLAND = { middle: [0, 0, 5] as V3, plaza: 4, r: 22 };

/** Paths to worlds that aren't built yet: Granny Sprocket is still working on them. */
export const SOON: { id: string; name: string; path: WorldDef['hubPath'] }[] = [
  { id: 'w3', name: 'Buzzy Woods', path: { from: [3.1, 0, 2.5], to: [15.8, 0, -8], colour: PAL.butter } },
  { id: 'w4', name: 'Clockwork Factory', path: { from: [4, 0, 5.7], to: [17.8, 0, 8], colour: PAL.steel } },
  { id: 'w5', name: 'Cloud Castle', path: { from: [0, 0, 9], to: [0, 0, 19], colour: PAL.peach } },
];

/** A spot `far` along a path from its start, and `side` to one side of it. */
export function beside(p: { from: V3; to: V3 }, far: number, side: number): V3 {
  const dx = p.to[0] - p.from[0], dz = p.to[2] - p.from[2], len = Math.hypot(dx, dz);
  return [p.from[0] + (dx * far - dz * side) / len, 0, p.from[2] + (dz * far + dx * side) / len];
}
const long = (p: { from: V3; to: V3 }) => Math.hypot(p.to[0] - p.from[0], p.to[2] - p.from[2]);

export const STALLS: { id: 'bench' | 'paint' | 'book'; at: V3 }[] = [
  { id: 'paint', at: [-7, 0, -10] },
  { id: 'bench', at: [7, 0, -10] },
  { id: 'book', at: [3.3, 0, -9.4] },
];

/** The big button to try a Bolt Bonk on. */
export const PRACTICE: V3 = [5.6, 0, 13];

export function makeHub(worlds: WorldDef[]): LevelDef {
  const pads: NonNullable<LevelDef['pads']> = [], spots: NonNullable<LevelDef['spots']> = [];
  for (const w of worlds) {
    const end = long(w.hubPath);
    // The first door on the side nearest the camera, then turn about
    w.levels.forEach((l, i) => pads.push({ id: l.id, at: beside(w.hubPath, 1.8 + i * 2.9, i % 2 ? 1.9 : -1.9) }));
    if (w.boss) pads.push({ id: w.boss.id, at: beside(w.hubPath, end - 3.2, -0.9), r: 1.7 });
    spots.push({ id: `gear:${w.id}`, at: beside(w.hubPath, end - 2.6, 3.2), r: 1.4 });
  }
  const paths = [...worlds.map((w) => ({ id: w.id, ...w.hubPath })), ...SOON.filter((s) => !worlds.some((w) => w.id === s.id)).map((s) => ({ id: s.id, ...s.path }))];
  for (const p of paths) spots.push({ id: `gate:${p.id}`, at: p.to, r: 1.2 });
  spots.push({ id: 'practice', at: PRACTICE, r: 2.2 });
  for (const s of STALLS) spots.push({ id: `stall:${s.id}`, at: [s.at[0], 0, s.at[2] + 2], r: 1.3 });
  return {
    id: 'hub',
    name: 'Workshop Island',
    intro: 'Step on a door to start a level!',
    start: [0, 0, 8],
    killY: -6,
    platforms: [{ at: [0, 0, 0], w: ISLAND.r * 2, round: true, h: 3 }],
    bolts: [], tinkerbots: [], checkpoints: [], enemies: [], mushrooms: [], signs: [],
    deco: {
      trees: [[-19.5, 0, -1, 1.3], [19.5, 0, -1, 1.2], [-11, 0, -16, 1.2], [11, 0, -16, 1.3], [-11, 0, 16.5, 1.1], [11, 0, 16.5], [-5.5, 0, 18.5], [6, 0, 19, 1.2], [0, 0, -19.5, 1.4]],
      windmills: [[-6, 0, -17.5, 0.4], [6, 0, -17.5, -0.4]],
      flowers: [[-3, 0, 12], [3, 0, 12], [-9, 0, 12.5], [9, 0, 12.5], [-10.5, 0, -10], [10.5, 0, -10], [-13, 0, 1.5], [13, 0, 1.5], [-3.4, 0, -8.6], [11, 0, -4.5]],
      bushes: [[-4.6, 0, -12.6], [4.6, 0, -12.6], [-15, 0, 13], [15, 0, 13]],
    },
    pads, spots, paths,
    kit: [{ type: 'button', at: PRACTICE, id: 'practice', mode: 'bonk', again: true }],
    camera: { height: 8.5, back: 13 },
  };
}
