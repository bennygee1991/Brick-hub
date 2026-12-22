/** Bolt's Workshop island, where every level's door is. */
import type { LevelDef } from './types';

export const HUB: LevelDef = {
  id: 'hub',
  name: "Bolt's Workshop",
  intro: 'Step on a door to start a level!',
  start: [0, 0, 11],
  killY: -6,
  platforms: [{ at: [0, 0, 0], w: 30, round: true, h: 3 }],
  bolts: [],
  tinkerbots: [],
  checkpoints: [],
  enemies: [],
  mushrooms: [],
  signs: [],
  deco: {
    trees: [[-11, 0, -6, 1.3], [11.5, 0, -5, 1.2], [-12.5, 0, 3], [12.5, 0, 3.5, 1.1], [-6, 0, 11.5], [6.5, 0, 11.5, 1.2]],
    windmills: [[-9, 0, -10, 0.6], [9.5, 0, -10.5, -0.5]],
    flowers: [[-2.5, 0, 4], [2.5, 0, 4], [-8.5, 0, 8], [8.5, 0, 8], [-2, 0, 13.5], [2, 0, 13.5]],
    bushes: [[-11.5, 0, -1], [11.5, 0, -1]],
  },
  pads: [
    { id: 'w1-1', at: [-7.5, 0, 0.5] },
    { id: 'w1-2', at: [-2.5, 0, 1.5] },
    { id: 'w1-3', at: [2.5, 0, 1.5] },
    { id: 'w1-boss', at: [7.5, 0, 0.5] },
    { id: 'w2-1', at: [-5, 0, 6.5] },
    { id: 'w2-2', at: [0, 0, 7] },
    { id: 'w2-3', at: [5, 0, 6.5] },
  ],
  camera: { height: 8.5, back: 13 },
};
