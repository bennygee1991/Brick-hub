/**
 * The bonus levels, behind the Gear Doors: short, bright and silly, with nothing grumpy in them.
 * Each has one extra Golden Gear, and one friend who brings a hat for the Paint and Hat Shop.
 */
import { PAL } from '../../../core/palette';
import { B, line, ring, type LevelDef } from './types';

/** All bouncing: up a tower of mushrooms, off the top, and into a whole field of them. */
export const MUSHROOM_MANIA: LevelDef = {
  id: 'w1-bonus',
  name: 'Mushroom Mania',
  pipTime: 60,
  intro: 'Mushrooms everywhere! Boing, boing, boing!',
  start: [0, 0, 1],
  killY: -8,
  sky: PAL.peach,
  platforms: [
    { at: [0, 0, -2], w: 9, d: 10 },
    { at: [0, 4, -12], w: 7, d: 7, h: 5 },
    { at: [-5, 8, -19.5], w: 5, round: true, h: 3 },
    { at: [1, 12, -24], w: 6, round: true, h: 3 },
    { at: [1, 5, -37], w: 13, round: true, h: 4 },
    { at: [9.7, 9, -37], w: 3.6, round: true, h: 2 },
    { at: [1, 9, -48], w: 8, d: 8, h: 4 },
    { at: [1, 13, -57], w: 4.4, round: true, h: 2.4 },
    { at: [1, 17, -66], w: 11, d: 11, h: 4 },
  ],
  mushrooms: [
    [0, 0, -5.5], [-2.2, 4, -14.2], [-4.6, 8, -20.4],
    [1, 5, -37], [-2.4, 5, -34.6], [4.4, 5, -34.6], [-2.4, 5, -39.8], [6, 5, -37.4], [1, 5, -41.8],
    [2.4, 9, -50.6], [1, 13, -57.6], [-2.4, 17, -65], [4.4, 17, -65],
  ],
  bolts: [
    ...line([0, B, 0], [0, B, -3.6], 3), ...line([0, 2.2, -5.5], [0, 5.4, -5.9], 3), ...ring([0.6, 4 + B, -11.4], 2, 6),
    ...line([-2.2, 6.2, -14.2], [-3, 9, -15.6], 3), ...line([-4.6, 10.2, -20.4], [-3, 13, -21.6], 3), ...ring([1, 12 + B, -24], 1.8, 5),
    [1, 12.8, -27.6], [1, 8.4, -31], [1, 7.2, -33], ...[[1, -37], [-2.4, -34.6], [4.4, -34.6], [-2.4, -39.8]].flatMap(([x, z]) => line([x, 7.4, z], [x, 9.4, z], 3)),
    ...line([1, 7.4, -41.8], [1, 10, -43.4], 3), ...line([-1.6, 9 + B, -46], [3.4, 9 + B, -46], 4), ...line([2.4, 11.4, -50.6], [2.1, 12.5, -51.9], 3),
    ...line([1, 15.4, -57.6], [1, 18, -59.4], 3), ...line([-2.4, 19.4, -65], [-2.4, 21.4, -65], 3), ...line([4.4, 19.4, -65], [4.4, 21.4, -65], 3),
  ],
  tinkerbots: [{ id: 'bouncer', colour: PAL.orange, tool: 'whisk', at: [-1.8, 9, -50] }],
  gear: [9.9, 10.2, -37],
  checkpoints: [[2.8, 12, -24], [4.2, 9, -45.2]],
  enemies: [],
  finish: [1, 17, -69.4],
  // The big drop: look down at where he'll land
  cameras: [{ box: [[-3, 6, -31], [5, 18, -21]], height: 9, back: 9.5, lookAhead: 5 }],
  signs: [{ at: [-2.8, 0, -4.6], kind: 'arrow', rot: Math.PI / 2 }, { at: [3.6, 12, -25.4], kind: 'arrow' }],
  kit: [
    { type: 'silly', at: [-3.6, 5, -37.2], id: 'silly', prank: 'sheep' },
    { type: 'animal', at: [-2.6, 17, -61.8], kind: 'sheep' }, { type: 'animal', at: [4.6, 17, -61.8], kind: 'sheep' },
  ],
  deco: {
    trees: [[-3.6, 0, 1.4, 1.1], [3.6, 0, -0.4], [5.4, 17, -70, 1.2], [-3.4, 17, -70, 1.1]],
    flowers: [[1.6, 0, 0.4], [-1.8, 0, -2], [2.6, 4, -10], [-6.4, 8, -18.6], [-0.6, 12, -25.4], [3.6, 5, -39.6], [-0.6, 5, -34], [3.8, 9, -48], [2.8, 17, -67], [-1, 17, -68]],
    bushes: [[-3.6, 0, -5.4], [4.4, 5, -41], [-3.4, 17, -67.4]],
    windmills: [[-14, -2, -30, 0.6], [15, -2, -52, -0.6]],
  },
};

/** Hardly any walking at all: from bubble to bubble, up through the clouds. */
export const BUBBLE_EXPRESS: LevelDef = {
  id: 'w2-bonus',
  name: 'Bubble Express',
  pipTime: 60,
  intro: 'All aboard the Bubble Express! Hop in!',
  start: [0, 0, 1],
  killY: -8,
  sky: PAL.mint,
  platforms: [
    { at: [0, 0, -2], w: 10, round: true, h: 2.4, look: 'cloud' },
    { at: [-6, 4, -27], w: 6, round: true, h: 2.2, look: 'cloud' },
    { at: [6, 8, -48], w: 6.4, round: true, h: 2.2, look: 'cloud' },
    { at: [20.4, 11, -44], w: 5, round: true, h: 2, look: 'cloud' },
    { at: [-2, 13, -69], w: 7.4, round: true, h: 2.4, look: 'cloud' },
    { at: [-2, 18, -79.6], w: 12, round: true, h: 3, look: 'cloud' },
  ],
  kit: [
    { type: 'silly', at: [-2.8, 0, 0.5], id: 'silly', prank: 'sheep' },
    { type: 'bubble', from: [0, 1.1, -7.9], to: [-6, 5.4, -24.6] },
    { type: 'bubble', from: [-6, 5.1, -30.9], to: [6, 9.4, -45.6] },
    // There and back, for the gear
    { type: 'bubble', from: [10, 9.1, -48], to: [18.6, 12.4, -44.2] },
    { type: 'bubble', from: [18, 12.1, -46.6], to: [7.6, 9.6, -49.2] },
    { type: 'bubble', from: [5.4, 9.1, -52], to: [-2, 14.4, -66.4] },
    { type: 'fan', at: [-2, 13, -71.4], dir: [0, 1, 0], reach: 5.8, r: 1.4, strength: 6 },
    { type: 'animal', at: [-5, 18, -78], kind: 'duck' }, { type: 'animal', at: [1.2, 18, -78], kind: 'duck' },
  ],
  bolts: [
    ...line([0, B, 0], [0, B, -4.6], 3), ...line([-0.9, 1.9, -10.4], [-5.2, 4.9, -22.4], 7), ...ring([-6, 4 + B, -27], 1.9, 6),
    ...line([-4.6, 5.7, -32.6], [4.7, 9, -44], 7), ...ring([6, 8 + B, -48], 2, 6), ...line([11.4, 9.7, -47.4], [17.2, 11.9, -44.8], 4), ...line([16.2, 11.7, -47], [9.4, 10, -48.8], 4),
    ...line([4.6, 9.7, -53.5], [-1.2, 13.9, -65], 7), ...line([-2, 14.6, -71.4], [-2, 18.4, -71.4], 4), ...ring([-2, 18 + B, -79.6], 2.8, 8),
  ],
  tinkerbots: [{ id: 'bubbler', colour: PAL.mint, tool: 'whisk', at: [-4, 13, -69.6] }],
  gear: [21, 12.2, -44],
  checkpoints: [[8, 8, -47], [0.2, 13, -67.6]],
  enemies: [],
  mushrooms: [],
  finish: [-2, 18, -83],
  signs: [{ at: [2.6, 0, -5.2], kind: 'bubble' }, { at: [-8, 4, -28.6], kind: 'bubble' }, { at: [3.6, 8, -49.6], kind: 'bubble' }, { at: [0.4, 13, -71.4], kind: 'fan' }],
  deco: {
    flowers: [[-2.6, 0, -1], [2.4, 0, 0.4], [-7.6, 4, -26], [7.6, 8, -49.6], [21.6, 11, -45.4], [-4, 13, -67.4], [1, 18, -82.6], [-5, 18, -82.4]],
    bushes: [[-3.4, 0, -3.4], [2.4, 18, -80.6], [-6.4, 18, -80.8]],
    windmills: [[14, -2, -26, -0.6], [-16, -2, -52, 0.6]],
  },
};
