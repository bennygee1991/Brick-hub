/** World 1: Sunny Meadows, and Baron Gloop. Adding a level here is all it takes: the doors, boards and order follow. */
import { PAL } from '../../../core/palette';
import { MUSHROOM_MANIA } from './bonus';
import { arc, B, line, ring, MEADOW, type LevelDef, type WorldDef } from './types';

const SKY = '#7DD3FC';
const PINK = '#F2729B', GREEN = '#7BC74D', YELLOW = '#FFD84D';

// ---------------------------------------------------------------- Level 1

const LEVEL_1: LevelDef = {
  id: 'w1-1',
  name: 'Windmill Walk',
  pipTime: 50,
  intro: 'Beep! Let\'s find 3 Tinkerbots!',
  start: [0, 0, 1],
  killY: -8,
  platforms: [
    { at: [0, 0, -4], w: 10, d: 14 },
    { at: [0, 0, -17], w: 8, d: 8 },
    { at: [0, 1.2, -26], w: 7, d: 6, h: 2.4 },
    { at: [-7, 0.6, -27], w: 5, d: 5, round: true, h: 2 },
    { at: [0, 1.2, -32.2], w: 3, round: true, h: 2.5, look: 'stone' },
    { at: [1.5, 1.2, -35.7], w: 3, round: true, h: 2.5, look: 'stone' },
    { at: [0, 1.2, -39.2], w: 3, round: true, h: 2.5, look: 'stone' },
    { at: [0, 1.2, -47], w: 9, d: 10, h: 2.5 },
    { at: [0, 3.6, -57], w: 8, d: 6, h: 5 },
    { at: [0, 3.6, -66], w: 2.6, d: 12, h: 0.5, look: 'wood' },
    { at: [0, 3.6, -78], w: 10, d: 12, h: 5 },
  ],
  bolts: [
    ...line([0, B, -1], [0, B, -9], 5),
    ...arc([0, B, -11], [0, B, -14], 3, 1.2),
    ...ring([0, B, -17], 2.2, 6),
    ...line([0, 1.2 + B, -24], [0, 1.2 + B, -28], 3),
    ...arc([0, 1.2 + B, -30.5], [1.5, 1.2 + B, -37], 5, 1.5),
    ...line([-3, 1.2 + B, -44], [3, 1.2 + B, -44], 4),
    ...line([0, 3.6 + B, -55], [0, 3.6 + B, -59], 3),
    ...line([0, 3.6 + B, -61], [0, 3.6 + B, -71], 6),
    ...line([3, 3.6 + B, -75], [3, 3.6 + B, -81], 4),
  ],
  tinkerbots: [
    { id: 'painter', colour: PINK, tool: 'brush', at: [-3, 0, -8] },
    { id: 'gardener', colour: GREEN, tool: 'can', at: [3, 1.2, -48] },
    { id: 'baker', colour: YELLOW, tool: 'whisk', at: [-3, 3.6, -77] },
  ],
  gear: [-7.6, 1.8, -29.2],
  checkpoints: [[2.6, 1.2, -24.5], [-2.6, 3.6, -55.5]],
  kit: [
    { type: 'silly', at: [2.8, 0, -19.8], id: 'silly', prank: 'hats' },
    { type: 'animal', at: [2.8, 0, -0.6], kind: 'sheep' },
  ],
  enemies: [
    { type: 'gloopy', at: [-2.5, 0, -17], to: [2.5, 0, -17] },
    { type: 'gloopy', at: [-3, 1.2, -50], to: [3, 1.2, -50] },
    { type: 'gloopy', at: [2, 3.6, -79], to: [2, 3.6, -74] },
  ],
  mushrooms: [],
  finish: [0, 3.6, -82],
  signs: [
    { at: [2.8, 0, -9.5], kind: 'jump' },
    { at: [3.2, 1.2, -51], kind: 'double' },
  ],
  deco: {
    trees: [[-4, 0, 1], [4.2, 0, -2.5, 1.2], [-3.5, 1.2, -42.5], [4, 3.6, -82, 1.3], [-4.2, 3.6, -82.5, 1.1], [-3.2, 0, -19.5, 0.9]],
    windmills: [[-7.4, 0.6, -26.4, 0.25]],
    flowers: [[-1.5, 0, 0], [1.6, 0, -3.5], [-4, 0, -5], [3.8, 0, -7.2], [-2.6, 1.2, -27.5], [2.5, 1.2, -45], [-1.2, 3.6, -80], [1.4, 3.6, -76]],
    fences: [[-4.8, 0, -4, 8, Math.PI / 2], [4.8, 0, -6, 6, Math.PI / 2]],
    bushes: [[3.6, 0, 1.8], [-3.6, 1.2, -51], [3.8, 3.6, -73]],
  },
};

// ---------------------------------------------------------------- Level 2

const LEVEL_2: LevelDef = {
  id: 'w1-2',
  name: 'Mushroom Hops',
  pipTime: 55,
  intro: 'Bounce on the mushrooms! Boing!',
  start: [0, 0, 1],
  killY: -6,
  sky: '#7DD3FC',
  platforms: [
    { at: [0, 0, -2], w: 9, d: 10 },
    { at: [0, 4, -14], w: 7, d: 8, h: 6 },
    { at: [0, 4, -20], w: 3, d: 3, h: 0.6, look: 'wood', move: { to: [0, 4, -30], period: 6 } },
    { at: [0, 4, -36], w: 8, d: 8, h: 6 },
    { at: [4.5, 7.4, -38], w: 3, d: 3, h: 1.2, look: 'stone' },
    { at: [0, 4, -43], w: 3, d: 3, h: 0.6, look: 'wood', move: { to: [0, 7, -43], period: 4.5 } },
    { at: [0, 7, -51], w: 8, d: 10, h: 8 },
    { at: [-3, 10.8, -55], w: 2.6, d: 2.6, h: 1, look: 'stone' },
    { at: [0, 7, -63], w: 9, d: 10, h: 8 },
  ],
  bolts: [
    ...line([0, B, 0], [0, B, -4], 3),
    ...line([0, 2, -5.5], [0, 5.5, -6.5], 3),
    ...ring([0, 4 + B, -14], 2, 6),
    ...line([0, 4 + B, -21], [0, 4 + B, -29], 5),
    ...line([-2.5, 4 + B, -33], [-2.5, 4 + B, -39], 4),
    ...line([0, 5, -43], [0, 7.5, -43], 3),
    ...line([2.5, 7 + B, -48], [2.5, 7 + B, -54], 4),
    ...line([-3, 8.5, -51.5], [-3, 11, -53.5], 3),
    ...line([0, 7 + B, -59], [0, 7 + B, -65], 4),
  ],
  tinkerbots: [
    { id: 'builder', colour: PINK, tool: 'hammer', at: [2.4, 4, -16] },
    { id: 'tidy', colour: GREEN, tool: 'brush', at: [4.5, 7.4, -38] },
    { id: 'chef', colour: YELLOW, tool: 'whisk', at: [-2.5, 7, -48] },
  ],
  gear: [-3, 12.1, -55],
  checkpoints: [[-2.6, 4, -33.5], [2.8, 7, -47]],
  kit: [
    { type: 'silly', at: [-2.4, 4, -16.8], id: 'silly', prank: 'moustaches' },
    { type: 'animal', at: [-2.7, 0, -1.8], kind: 'duck' },
  ],
  enemies: [
    { type: 'buzzbee', at: [0, 5.3, -14], radius: 2.2, speed: 0.9 },
    { type: 'gloopy', at: [-2.5, 4, -38.5], to: [1, 4, -38.5] },
    { type: 'buzzbee', at: [1.5, 8.4, -52], radius: 2.2, speed: 1.1 },
    { type: 'gloopy', at: [-3, 7, -64], to: [3, 7, -64] },
  ],
  mushrooms: [[0, 0, -5.5], [3, 4, -34.2], [-3, 7, -50.6]],
  finish: [0, 7, -66],
  signs: [{ at: [-2.6, 0, -4.5], kind: 'arrow', rot: Math.PI / 2 }],
  deco: {
    trees: [[-3.5, 0, 1.5], [3.5, 0, -0.5, 1.1], [-2.6, 4, -11, 0.9], [3, 7, -67.5, 1.2], [-3.4, 7, -67]],
    flowers: [[1.5, 0, 0.5], [-1.5, 0, -1.2], [2.6, 4, -12], [-2, 4, -17], [2, 7, -57], [-3, 7, -60]],
    bushes: [[3.5, 0, -6], [-3.2, 4, -36], [3.4, 7, -61]],
  },
};

// ---------------------------------------------------------------- Level 3

const LEVEL_3: LevelDef = {
  id: 'w1-3',
  name: 'Rolling Ridge',
  pipTime: 60,
  intro: 'Grumble Gears! Spin into them!',
  start: [0, 0, 1],
  killY: -7,
  sky: '#7DD3FC',
  platforms: [
    { at: [0, 0, -2], w: 9, d: 10 },
    { at: [0, 0.8, -17], w: 5, d: 16, h: 3 },
    { at: [0, 2, -27.6], w: 3, d: 2.6, h: 3, look: 'stone' },
    { at: [0, 3.2, -30.6], w: 3, d: 2.6, h: 4, look: 'stone' },
    { at: [0, 4.4, -33.6], w: 3, d: 2.6, h: 5, look: 'stone' },
    { at: [0, 4.4, -41], w: 8, d: 10, h: 6 },
    { at: [0, 4.4, -65], w: 6, d: 12, h: 6 },
    { at: [6.4, 1.5, -66], w: 4, d: 6, h: 2.5 },
    { at: [0, 4.4, -77.5], w: 9, d: 9, h: 6 },
    { at: [-11, -2, -30], w: 6, round: true, h: 3 },
    { at: [12, -1, -50], w: 6, round: true, h: 3 },
  ],
  bolts: [
    ...line([0, B, -0], [0, B, -5], 3),
    ...line([-1.5, 0.8 + B, -10], [-1.5, 0.8 + B, -24], 7),
    ...line([0, 2 + B, -27.6], [0, 4.4 + B, -33.6], 3),
    ...ring([0, 4.4 + B, -41], 2.4, 8),
    ...line([0, 4.4 + B, -50], [0, 4.4 + B, -57], 4),
    ...line([1.5, 4.4 + B, -60], [1.5, 4.4 + B, -70], 5),
    ...line([6.4, 1.5 + B, -63.5], [6.4, 1.5 + B, -68.5], 3),
    ...line([0, 4.4 + B, -74], [0, 4.4 + B, -78], 3),
  ],
  tinkerbots: [
    { id: 'mechanic', colour: PINK, tool: 'hammer', at: [1.4, 0.8, -24] },
    { id: 'florist', colour: GREEN, tool: 'can', at: [-2.8, 4.4, -44.5] },
    { id: 'pastry', colour: YELLOW, tool: 'whisk', at: [-1.6, 4.4, -69.5] },
  ],
  gear: [7.2, 2.6, -64],
  checkpoints: [[2.8, 4.4, -37], [-1.8, 4.4, -60.5]],
  enemies: [
    { type: 'grumble', at: [-1.8, 0.8, -14], to: [1.8, 0.8, -14] },
    { type: 'grumble', at: [1.8, 0.8, -20], to: [-1.8, 0.8, -20] },
    { type: 'gloopy', at: [-2.5, 4.4, -42], to: [2.5, 4.4, -42] },
    { type: 'buzzbee', at: [1.5, 5.6, -39.5], radius: 1.8 },
    { type: 'grumble', at: [0, 4.4, -61.5], to: [0, 4.4, -68.5] },
    { type: 'gloopy', at: [-3, 4.4, -79], to: [3, 4.4, -79] },
  ],
  mushrooms: [[6.4, 1.5, -68.2]],
  // The windmill islands off to the sides, and the low one with the gear
  cameras: [
    { box: [[-14.5, -3, -33.5], [-7.5, 3, -26.5]], height: 7.5, back: 12, side: 3 },
    { box: [[8.5, -2, -53.5], [15.5, 4, -46.5]], height: 7.5, back: 12, side: -3 },
    { box: [[4.3, 0, -69.5], [9, 4, -62.5]], height: 7.5, back: 10, side: 2 },
  ],
  finish: [0, 4.4, -80.5],
  // The last bridge only comes up for a Bolt Bonk, so everyone can do one before they meet Baron Gloop
  kit: [
    { type: 'silly', at: [5.6, 1.5, -66], id: 'silly', prank: 'kazoo' },
    { type: 'animal', at: [3.2, 4.4, -75.6], kind: 'sheep' },
    { type: 'button', at: [0.6, 4.4, -44.3], id: 'last-bridge', mode: 'bonk' },
    { type: 'bridge', at: [0, 4.4, -52.5], w: 3, d: 13.4, listen: 'last-bridge' },
  ],
  spots: [{ id: 'bonk:last-bridge', at: [0.6, 4.4, -43.4], r: 2.4 }],
  signs: [{ at: [-3, 0, -5], kind: 'spin' }, { at: [3.2, 4.4, -44.5], kind: 'pound' }],
  deco: {
    windmills: [[-11, -2, -30, 1.1], [12, -1, -50, -0.6]],
    trees: [[-3.6, 0, 1.4], [3.6, 0, -1, 1.2], [-3.2, 4.4, -37.5, 0.9], [3.4, 4.4, -81.5, 1.2], [-3.6, 4.4, -81], [-12.5, -2, -28.5, 1.1]],
    flowers: [[1.5, 0, 0], [-1, 0, -3.5], [2.6, 4.4, -45], [-2, 4.4, -38], [2, 4.4, -75], [-2.6, 4.4, -76]],
    bushes: [[3.5, 0, -5.5], [-2.4, 0.8, -9.5], [3.3, 4.4, -37]],
  },
};

// ---------------------------------------------------------------- Boss

const BOSS_1: LevelDef = {
  id: 'w1-boss',
  name: "Baron Gloop's Puddle",
  intro: 'It\'s Baron Gloop! Jump his goo waves, then Bolt Bonk his button!',
  start: [0, 0, 9],
  killY: -6,
  sky: '#C9A7FF',
  platforms: [{ at: [0, 0, 0], w: 26, round: true, h: 3 }],
  bolts: ring([0, B, 0], 10.5, 16),
  tinkerbots: [],
  checkpoints: [],
  enemies: [],
  mushrooms: [],
  signs: [],
  deco: {
    trees: [[-10.5, 0, -4, 1.2], [10.5, 0, -4, 1.1], [-8, 0, -8.5], [8.4, 0, -8.4, 1.3]],
    flowers: [[-6, 0, 9], [6, 0, 9], [-11, 0, 3], [11, 0, 3]],
  },
  boss: 'gloop',
  camera: { height: 9, back: 13 },
};

export const WORLD_1: WorldDef = {
  id: 'w1',
  name: 'Sunny Meadows',
  theme: { sky: SKY, fog: SKY, horizon: '#BFE6FF', sea: SKY, ...MEADOW, music: 'bolt_w1', light: 'day' },
  levels: [LEVEL_1, LEVEL_2, LEVEL_3],
  boss: BOSS_1,
  bonus: MUSHROOM_MANIA,
  hubPath: { from: [-4, 0, 5.7], to: [-17.8, 0, 8], colour: PAL.leaf },
};
