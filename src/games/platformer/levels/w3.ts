/**
 * World 3: Buzzy Woods, and Big Buzz. Warm and golden: giant daisies to hop on, honeycomb,
 * sticky honey, and big friendly bees that give rides. The bees here are never grumpy.
 */
import { PAL } from '../../../core/palette';
import { B, line, ring, type LevelDef, type V3, type WorldDef } from './types';

const PINK = PAL.pink, YELLOW = PAL.yellow, TEAL = PAL.teal;

/** Up through the flower tops: flower springs, and honey to wade through. */
const DAISY: LevelDef = {
  id: 'w3-1',
  name: 'Daisy Steps',
  pipTime: 60,
  intro: 'Buzzy Woods! Hop up the giant daisies!',
  start: [0, 0, 1],
  killY: -8,
  platforms: [
    { at: [0, 0, -2], w: 9, d: 10 },
    { at: [0, 0.8, -10.4], w: 4, round: true, h: 1, look: 'daisy' },
    { at: [3, 1.8, -15], w: 4, round: true, h: 1, look: 'daisy' },
    { at: [0, 2.4, -22], w: 8, d: 8, h: 4 },
    { at: [0, 8, -31], w: 8, d: 7, h: 9 },
    { at: [7.6, 8.6, -32], w: 4, round: true, h: 1, look: 'daisy' },
    { at: [0, 8.4, -38.4], w: 3.8, round: true, h: 1, look: 'daisy' },
    { at: [-3.4, 9.2, -42.2], w: 3.8, round: true, h: 1, look: 'daisy' },
    { at: [0, 10, -46], w: 3.8, round: true, h: 1, look: 'daisy' },
    { at: [0, 10, -54], w: 9, d: 10, h: 11 },
    { at: [6.9, 15.2, -54], w: 4.2, round: true, h: 1, look: 'daisy' },
    { at: [0, 15.4, -66], w: 11, d: 11, h: 14 },
  ],
  kit: [
    { type: 'silly', at: [2.8, 8, -33.2], id: 'silly', prank: 'hats' },
    { type: 'honey', at: [-1.6, 2.4, -20.4], w: 3.6, d: 2.6 },
    { type: 'spring', at: [2.4, 2.4, -24.6], look: 'flower' },
    { type: 'honey', at: [1.2, 10, -52.6], w: 3.4, d: 3 },
    { type: 'spring', at: [3.4, 10, -55.4], look: 'flower' },
    { type: 'spring', at: [-2.8, 10, -57.4], look: 'flower' },
    { type: 'animal', at: [-3.6, 15.4, -63.4], kind: 'sheep' },
  ],
  bolts: [
    ...line([0, B, 0], [0, B, -5], 3), [0, 0.8 + B, -10.4], [3, 1.8 + B, -15], ...ring([0, 2.4 + B, -22], 2.6, 6), ...line([2.4, 5, -24.6], [1.8, 9.4, -27.2], 4),
    ...line([3, 8 + B, -29.6], [-2.6, 8 + B, -29.6], 4), [0, 8.4 + B, -38.4], [-3.4, 9.2 + B, -42.2], [0, 10 + B, -46], ...line([-2.8, 10 + B, -50.4], [-2.8, 10 + B, -55], 4),
    ...line([-2.8, 12.6, -57.4], [-2.4, 17, -59.8], 4), ...ring([0, 15.4 + B, -66], 2.8, 7),
  ],
  tinkerbots: [
    { id: 'honeybaker', colour: YELLOW, tool: 'whisk', at: [-2.8, 2.4, -24.8] },
    { id: 'petal', colour: PINK, tool: 'brush', at: [7.8, 8.6, -32.4] },
    { id: 'sweeper', colour: TEAL, tool: 'brush', at: [3.4, 10, -51] },
  ],
  gear: [7.2, 16.4, -54],
  checkpoints: [[-2.8, 8, -32.8], [-3.6, 10, -51.6]],
  enemies: [
    { type: 'sticky', at: [-2.8, 2.4, -22.6], to: [2.6, 2.4, -22.6] },
    { type: 'sticky', at: [-3, 10, -56], to: [1.4, 10, -56] },
    { type: 'gloopy', at: [-3.6, 15.4, -67.4], to: [3.6, 15.4, -67.4] },
  ],
  mushrooms: [],
  finish: [0, 15.4, -69.6],
  signs: [{ at: [3, 0, -5.8], kind: 'jump' }, { at: [3.3, 2.4, -21], kind: 'arrow', rot: Math.PI / 2 }],
  deco: {
    trees: [[-3.6, 0, 1.4, 1.2], [3.7, 0, 0.4], [-3.4, 8, -28.4, 0.9], [-3.8, 10, -58, 1], [4.6, 15.4, -70, 1.3], [-4.6, 15.4, -70.2, 1.1]],
    flowers: [[1.6, 0, -1], [-1.8, 0, -3.4], [3, 2.4, -18.8], [1.4, 8, -33.6], [3.6, 10, -58], [2.6, 15.4, -62.6], [-1.8, 15.4, -68.6]],
    bushes: [[-3.6, 0, -5.8], [3.4, 8, -28.2], [4.6, 15.4, -62.4]],
  },
};

/** Inside the honeycomb: lifts of honey, and golden doors that open for a button. */
const HOLLOW: LevelDef = {
  id: 'w3-2',
  name: 'Honeycomb Hollow',
  pipTime: 70,
  intro: 'Mmm, honeycomb! Find the buttons to open the honey doors!',
  start: [0, 0, 1],
  killY: -7,
  platforms: [
    { at: [0, 0, -2], w: 9, d: 10 },
    { at: [0, 0.6, -15], w: 9, d: 13, h: 3, look: 'comb' },
    { at: [0, 0.6, -23.6], w: 3.2, d: 3.2, h: 0.8, look: 'comb', move: { to: [0, 7, -23.6], period: 7 } },
    { at: [0, 7, -30], w: 9, d: 9, h: 4, look: 'comb' },
    { at: [-7, 7.6, -30], w: 3.6, round: true, h: 1.4, look: 'comb' },
    { at: [-11, 8.6, -32], w: 4.4, round: true, h: 1, look: 'daisy' },
    { at: [0, 7, -51.5], w: 9, d: 9, h: 4, look: 'comb' },
    { at: [6.8, 8, -49.6], w: 3.8, round: true, h: 1.4, look: 'comb' },
    { at: [0, 7, -58], w: 3.2, d: 3.2, h: 0.8, look: 'comb', move: { to: [0, 12.6, -58], period: 7 } },
    { at: [0, 12.6, -65.5], w: 11, d: 11, h: 4 },
  ],
  kit: [
    { type: 'silly', at: [-3.2, 0.6, -20.2], id: 'silly', prank: 'kazoo' },
    { type: 'button', at: [-2.8, 0.6, -11.4], id: 'first-door', mode: 'step' },
    { type: 'gate', at: [0, 0.6, -17.6], w: 9, h: 4.4, listen: 'first-door', look: 'honey' },
    { type: 'honey', at: [1.4, 0.6, -13.4], w: 3.6, d: 2.8 },
    { type: 'button', at: [2.6, 7, -32.4], id: 'honey-bridge', mode: 'bonk' },
    { type: 'bridge', at: [0, 7, -40.8], w: 3.4, d: 11, listen: 'honey-bridge' },
    { type: 'button', at: [6.9, 8, -49.6], id: 'last-door', mode: 'step' },
    { type: 'gate', at: [0, 7, -53.4], w: 9, h: 4.4, listen: 'last-door', look: 'honey' },
    { type: 'animal', at: [-3.4, 12.6, -62.4], kind: 'duck' },
  ],
  spots: [{ id: 'bonk:honey-bridge', at: [2.6, 7, -31.4], r: 2.4 }],
  bolts: [
    ...line([0, B, 0], [0, B, -5], 3), ...line([2.6, 0.6 + B, -10], [2.6, 0.6 + B, -15.6], 4), ...line([-1.6, 0.6 + B, -19.6], [1.6, 0.6 + B, -19.6], 3), ...line([0, 2.4, -23.6], [0, 7.6, -23.6], 4),
    ...ring([0, 7 + B, -29.6], 2.4, 6), [-7, 7.6 + B, -30], ...line([0, 7 + B, -37], [0, 7 + B, -45], 5), ...line([-2, 7 + B, -49.4], [2.6, 7 + B, -49.4], 4),
    ...line([0, 8.6, -58], [0, 13.2, -58], 4), ...ring([0, 12.6 + B, -65.5], 2.8, 7),
  ],
  tinkerbots: [
    { id: 'hive', colour: YELLOW, tool: 'hammer', at: [3.2, 0.6, -20.2] },
    { id: 'beefriend', colour: TEAL, tool: 'can', at: [-3.2, 7, -27] },
    { id: 'jarrer', colour: PINK, tool: 'whisk', at: [3.2, 7, -54.9] },
  ],
  gear: [-11.4, 9.8, -32.2],
  checkpoints: [[3.4, 7, -27], [-3.4, 7, -48.4]],
  enemies: [
    { type: 'gloopy', at: [-0.6, 0.6, -15.8], to: [3.4, 0.6, -15.8] },
    { type: 'sticky', at: [-3, 7, -33], to: [0.4, 7, -33] },
    { type: 'sticky', at: [-3.4, 12.6, -66.8], to: [3.4, 12.6, -66.8] },
  ],
  mushrooms: [],
  finish: [0, 12.6, -69],
  signs: [{ at: [3.6, 7, -34], kind: 'pound' }, { at: [3.8, 7, -47.8], kind: 'arrow', rot: -Math.PI / 2 }],
  deco: {
    trees: [[-3.6, 0, 1.4, 1.1], [3.7, 0, -0.6, 1.2], [4.7, 12.6, -69.6, 1.2], [-4.6, 12.6, -69.8]],
    flowers: [[1.6, 0, -1.4], [-1.8, 0, -3.8], [-10.4, 8.6, -30.8], [3, 12.6, -62], [-2, 12.6, -68]],
    bushes: [[-3.6, 0, -5.8], [4.6, 12.6, -62]],
  },
};

/** The bees fly to and fro, and carry anyone who stands on their backs. */
const PARADE: LevelDef = {
  id: 'w3-3',
  name: 'Buzzbee Parade',
  pipTime: 75,
  intro: 'Hop on the friendly bees! Bzzz!',
  start: [0, 0, 1],
  killY: -8,
  platforms: [
    { at: [0, 0, -2], w: 9, d: 10 },
    { at: [0, 0.4, -9.4], w: 3, round: true, h: 0.9, look: 'bee', move: { to: [0, 0.4, -20.4], period: 8 } },
    { at: [0, 0.6, -25.4], w: 6.6, round: true, h: 1, look: 'daisy' },
    { at: [0, 1, -30.8], w: 3, round: true, h: 0.9, look: 'bee', move: { to: [-7, 3, -38], period: 7.5 } },
    { at: [-7, 3.2, -44], w: 8, round: true, h: 5 },
    { at: [-12.9, 3.6, -44], w: 3, round: true, h: 0.9, look: 'bee', move: { to: [-17, 6, -47], period: 7 } },
    { at: [-20.6, 6.4, -49], w: 4.4, round: true, h: 1, look: 'daisy' },
    { at: [-7, 3.6, -50.2], w: 3, round: true, h: 0.9, look: 'bee', move: { to: [0, 6, -57.8], period: 7.5 } },
    { at: [0, 6.4, -64.4], w: 9, d: 9, h: 6 },
    { at: [-2, 6.8, -71], w: 3, round: true, h: 0.9, look: 'bee', move: { to: [-2, 9, -82], period: 8 } },
    { at: [2, 6.8, -71], w: 3, round: true, h: 0.9, look: 'bee', move: { to: [2, 9, -82], period: 8, phase: 4 } },
    { at: [0, 9.4, -90], w: 12, round: true, h: 6 },
  ],
  kit: [
    { type: 'silly', at: [-21, 6.4, -50], id: 'silly', prank: 'moustaches' },
    { type: 'honey', at: [1.8, 6.4, -62.6], w: 3.4, d: 2.8 },
    { type: 'animal', at: [-3.6, 9.4, -88.4], kind: 'sheep' },
    { type: 'animal', at: [3.8, 9.4, -88.4], kind: 'duck' },
  ],
  bolts: [
    ...line([0, B, 0], [0, B, -5], 3), ...line([0, 0.6 + B, -11], [0, 0.6 + B, -20], 5), ...ring([0, 0.6 + B, -25.4], 1.9, 6), ...line([-0.8, 2.4, -31.6], [-6.2, 4, -37.2], 4),
    ...ring([-7, 3.2 + B, -44], 2.4, 6), ...line([-13.6, 5.2, -44.5], [-16.4, 6.8, -46.6], 3), ...line([-6.2, 5.2, -51], [-0.8, 7, -57], 4), ...line([-3, 6.4 + B, -61.6], [-3, 6.4 + B, -67], 4),
    ...line([-2, 8.4, -72], [-2, 10.4, -81], 5), ...ring([0, 9.4 + B, -90], 3, 7),
  ],
  tinkerbots: [
    { id: 'candle', colour: YELLOW, tool: 'brush', at: [-1.9, 0.6, -26.9] },
    { id: 'weaver', colour: TEAL, tool: 'hammer', at: [-9.4, 3.2, -45.6] },
    { id: 'driver', colour: PINK, tool: 'can', at: [3, 6.4, -67] },
  ],
  gear: [-20.8, 7.6, -48.2],
  checkpoints: [[-4.4, 3.2, -42.6], [3.2, 6.4, -60.8]],
  enemies: [
    { type: 'gloopy', at: [-9, 3.2, -42.2], to: [-5.4, 3.2, -46.4] },
    { type: 'sticky', at: [-3, 6.4, -65.6], to: [2.6, 6.4, -65.6] },
    { type: 'gloopy', at: [-3, 9.4, -91.6], to: [3, 9.4, -91.6] },
  ],
  mushrooms: [],
  finish: [0, 9.4, -94],
  signs: [{ at: [2.8, 0, -5.8], kind: 'bee' }, { at: [2.3, 0.6, -27], kind: 'bee' }, { at: [3.4, 6.4, -68], kind: 'bee' }],
  deco: {
    trees: [[-3.6, 0, 1.4, 1.2], [3.7, 0, -1], [-10, 3.2, -42.4, 0.8], [-3.9, 6.4, -68, 0.9], [4.2, 9.4, -93, 1.2], [-4.2, 9.4, -93, 1.1]],
    flowers: [[1.6, 0, -1], [-1.8, 0, -3.4], [-6, 3.2, -46.8], [-1, 6.4, -61], [2.4, 9.4, -92.6], [-1.6, 9.4, -87]],
    bushes: [[-3.6, 0, -5.8], [5, 9.4, -90]],
  },
};

/** All flowers and friendly bees, right up to the Queen's own garden. */
const QUEEN: LevelDef = {
  id: 'w3-bonus',
  name: "The Queen's Garden",
  pipTime: 45,
  intro: "The Queen Bee's garden! So many flowers!",
  start: [0, 0, 1],
  killY: -8,
  sky: PAL.peach,
  platforms: [
    { at: [0, 0, -2], w: 10, round: true, h: 1, look: 'daisy' },
    { at: [0, 5.6, -10.8], w: 5.8, round: true, h: 1, look: 'daisy' },
    { at: [4, 11, -17.6], w: 5.8, round: true, h: 1, look: 'daisy' },
    { at: [4, 11.2, -22.6], w: 3, round: true, h: 0.9, look: 'bee', move: { to: [-4, 11.2, -31.6], period: 7 } },
    { at: [-4, 11.4, -37], w: 7.4, round: true, h: 1, look: 'daisy' },
    { at: [1.6, 11.6, -37], w: 3, round: true, h: 0.9, look: 'bee', move: { to: [9, 13, -37], period: 7 } },
    { at: [13, 13.4, -37], w: 4.4, round: true, h: 1, look: 'daisy' },
    { at: [-2, 16.8, -46.6], w: 12, round: true, h: 5 },
  ],
  kit: [
    { type: 'silly', at: [2.8, 0, 0.2], id: 'silly', prank: 'sheep' },
    { type: 'spring', at: [0, 0, -5.4], look: 'flower' },
    { type: 'spring', at: [1.4, 5.6, -12.2], look: 'flower' },
    { type: 'spring', at: [-4, 11.4, -39.6], look: 'flower' },
    { type: 'animal', at: [-5.4, 16.8, -45], kind: 'sheep' }, { type: 'animal', at: [1.4, 16.8, -45], kind: 'duck' },
  ],
  bolts: [
    ...line([0, B, 0], [0, B, -3], 3), ...line([0, 2.6, -5.4], [0, 6.8, -7.4], 4), ...ring([0, 5.6 + B, -10.8], 1.7, 5), ...line([1.4, 8, -12.2], [2.6, 12.2, -14.6], 4), ...ring([4, 11 + B, -17.6], 1.7, 5),
    ...line([3.2, 12.6, -23.4], [-3.2, 12.6, -30.8], 5), ...ring([-4, 11.4 + B, -36.6], 2, 5), ...line([2.4, 13, -37], [8.4, 14.2, -37], 4), ...line([-4, 13.8, -39.6], [-3.6, 18.2, -41.8], 4), ...ring([-2, 16.8 + B, -46.6], 2.8, 8),
  ],
  tinkerbots: [{ id: 'queengardener', colour: PINK, tool: 'can', at: [-6.2, 11.4, -36.4] }],
  gear: [13.2, 14.6, -37],
  checkpoints: [[-1.8, 11.4, -35.6]],
  enemies: [],
  mushrooms: [],
  finish: [-2, 16.8, -50.6],
  signs: [{ at: [-2.6, 0, -4.4], kind: 'arrow', rot: Math.PI / 2 }, { at: [6.1, 11, -18.8], kind: 'bee' }],
  deco: {
    trees: [[2.4, 16.8, -49.6, 1.2], [-6.4, 16.8, -49.6, 1.1]],
    flowers: [[-2.8, 0, -1], [2.6, 0, -2.6], [-1.6, 5.6, -9.6], [5.4, 11, -16], [-5.4, 11.4, -38.8], [0, 16.8, -48.6], [-4, 16.8, -48.6], [1, 16.8, -42.8], [-5, 16.8, -42.8], [13.8, 13.4, -38]],
    bushes: [[2.8, 16.8, -46], [-6.8, 16.8, -46]],
  },
};

// ---------------------------------------------------------------- Boss

/** Where Big Buzz sits down for a rest, the goo on his back (as he sits), and the flower that springs up for each. */
export const BUZZ: { rest: V3; goo: V3[]; springs: V3[] } = {
  rest: [0, 0, -1],
  goo: [[-1.05, 3.75, -1.3], [1.05, 3.75, -1.3], [0, 4, 0]],
  springs: [[-4.2, 0, -0.8], [4.2, 0, -0.8], [-3, 0, 2.2]],
};

const BOSS_3: LevelDef = {
  id: 'w3-boss',
  name: "Big Buzz's Clearing",
  intro: "It's Big Buzz! His wings are stuck! Let's help him!",
  start: [0, 0, 7.8],
  killY: -6,
  platforms: [{ at: [0, 0, 0], w: 26, round: true, h: 3 }],
  bolts: ring([0, B, 0], 10.8, 16),
  tinkerbots: [],
  checkpoints: [],
  enemies: [],
  mushrooms: [],
  signs: [],
  deco: {
    trees: [[-10.4, 0, -5, 1.3], [10.4, 0, -5, 1.2], [-7.6, 0, -9, 1.1], [7.8, 0, -9, 1.3]],
    flowers: [[-7, 0, 8.6], [7, 0, 8.6], [-11.4, 0, 2], [11.4, 0, 2], [-3, 0, -11], [3, 0, -11]],
  },
  boss: 'buzz',
  // Looking well ahead, so that all of Big Buzz is in the picture
  camera: { height: 10, back: 14 },
  cameras: [{ box: [[-14, -1, -14], [14, 14, 14]], height: 10, back: 14, lookAhead: 3 }],
};

export const WORLD_3: WorldDef = {
  id: 'w3',
  name: 'Buzzy Woods',
  theme: {
    sky: PAL.sky, fog: PAL.butter, horizon: PAL.butter, grassTop: PAL.green, grassLip: PAL.butter, grassSide: PAL.oak,
    hills: PAL.leaf, sea: PAL.leaf, music: 'bolt_w3', light: 'golden',
  },
  levels: [DAISY, HOLLOW, PARADE],
  boss: BOSS_3,
  bonus: QUEEN,
  hubPath: { from: [3.1, 0, 2.5], to: [15.8, 0, -8], colour: PAL.butter },
};
