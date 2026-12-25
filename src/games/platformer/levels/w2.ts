/**
 * World 2: Cloudberry Hills. Airy and soft: mint hills on lilac earth, plank bridges, bubbles
 * and kites to ride, clouds to hop on. Each level teaches one new thing at its start, where
 * a fall costs nothing much, then uses it again higher up.
 */
import { PAL } from '../../../core/palette';
import { BUBBLE_EXPRESS } from './bonus';
import { arc, B, line, ring, type LevelDef, type V3, type WorldDef } from './types';

const BLUE = '#3BA7E8', ORANGE = '#F5A524', PURPLE = '#C9A7FF';

/** Bubbles: the first floats down the main path, so nobody can miss what they do. */
const BRIDGES: LevelDef = {
  id: 'w2-1',
  name: 'Bubbly Bridges',
  pipTime: 75,
  intro: 'Cloudberry Hills! Hop into a bubble for a ride!',
  start: [0, 0, 1],
  killY: -7,
  platforms: [
    { at: [0, 0, -2], w: 9, d: 10 },
    { at: [0, 0, -19], w: 8, round: true, h: 2.6 },
    { at: [0, 1, -38], w: 8, d: 7, h: 3 },
    { at: [13.4, 1, -38], w: 5, round: true, h: 2.4 },
    { at: [0, 1, -51.6], w: 4.4, round: true, h: 2.4 },
    { at: [-4, 3.6, -65], w: 7, d: 7, h: 4 },
    { at: [7.6, 5.4, -65], w: 4.6, round: true, h: 2.4 },
    { at: [-3, 3.6, -82], w: 11, d: 11, h: 4 },
  ],
  kit: [
    { type: 'silly', at: [13, 1, -36.8], id: 'silly', prank: 'moustaches' },
    { type: 'wobble', from: [0, 0, -7], to: [0, 0, -15.1] },
    { type: 'bubble', from: [0, 1.1, -23.7], to: [0, 2.4, -35.4] },
    // Out along the planks to the gear
    { type: 'wobble', from: [4, 1, -38], to: [11, 1, -38] },
    { type: 'wobble', from: [0, 1, -41.5], to: [0, 1, -49.6] },
    { type: 'bubble', from: [0, 2.1, -54.4], to: [-4, 5, -62.6] },
    // There and back for the jam maker
    { type: 'bubble', from: [0.3, 4.8, -64], to: [7.2, 6.8, -64.2] },
    { type: 'bubble', from: [4.9, 6.5, -66.6], to: [-2.6, 5, -66.8] },
    { type: 'wobble', from: [-4, 3.6, -68.5], to: [-4, 3.6, -76.5] },
    { type: 'animal', at: [-2.6, 0, -18.2], kind: 'sheep' },
    { type: 'animal', at: [0.6, 3.6, -79.5], kind: 'sheep' },
  ],
  bolts: [
    ...line([0, B, 0], [0, B, -5], 3), ...line([0, B, -8], [0, B, -14], 4), ...ring([0, B, -19], 2.4, 6),
    ...line([0, 1.6, -26], [0, 2.8, -33], 4), ...line([5, 1 + B, -38], [10, 1 + B, -38], 3), ...line([0, 1 + B, -42.5], [0, 1 + B, -48.5], 4),
    ...line([-1, 3.2, -56.5], [-3.2, 4.8, -60.8], 3), ...line([2, 5.4, -64], [5.4, 6.4, -64], 3), ...line([-4, 3.6 + B, -69.5], [-4, 3.6 + B, -75.5], 4),
    [-6.6, 5.6, -81], [-6.6, 6.6, -81], [-6.6, 7.6, -81],
  ],
  tinkerbots: [
    { id: 'kite', colour: BLUE, tool: 'brush', at: [2.4, 0, -20.4] },
    { id: 'potter', colour: ORANGE, tool: 'hammer', at: [-2.8, 1, -39.8] },
    { id: 'jam', colour: PURPLE, tool: 'whisk', at: [8.4, 5.4, -65.6] },
  ],
  gear: [13.8, 2.2, -38],
  checkpoints: [[2.8, 1, -36], [-6.4, 3.6, -63]],
  enemies: [
    { type: 'gloopy', at: [-2.8, 1, -37.4], to: [2.6, 1, -37.4] },
    { type: 'buzzbee', at: [-4, 4.9, -66], radius: 1.8, speed: 0.8 },
    { type: 'gloopy', at: [-7, 3.6, -84], to: [0.6, 3.6, -84] },
  ],
  mushrooms: [[-6.6, 3.6, -81]],
  finish: [-3, 3.6, -86],
  signs: [{ at: [2.4, 0, -21.8], kind: 'bubble' }, { at: [2.9, 1, -40.6], kind: 'arrow' }],
  deco: {
    trees: [[-3.6, 0, 1.4, 1.1], [3.7, 0, -4.6], [-6.8, 3.6, -67.4, 0.9], [1.6, 3.6, -86.2, 1.2], [-7.6, 3.6, -86.4, 1.1]],
    flowers: [[1.6, 0, 0], [-1.6, 0, -4], [-1.4, 0, -21], [2.6, 1, -39.6], [14.4, 1, -39.2], [-1.6, 3.6, -79], [-4.4, 3.6, -84.6]],
    windmills: [[-13, -2, -30, 0.6], [14, -2, -58, -0.5]],
    bushes: [[3.6, 0, 1.6], [-3.4, 1, -35.4], [1.4, 3.6, -77.6]],
  },
};

/** Up, up, up: fans blow Bolt up the cliffs, and kites carry him between them. */
const KITES: LevelDef = {
  id: 'w2-2',
  name: 'Kite Cliffs',
  pipTime: 75,
  intro: 'Whoosh! Step on the fan and up you go!',
  start: [0, 0, 1],
  killY: -7,
  platforms: [
    { at: [0, 0, -2], w: 9, d: 10, h: 3 },
    { at: [0, 4, -11], w: 8, d: 8, h: 9 },
    { at: [4, 5.4, -30], w: 8, d: 7, h: 11 },
    { at: [2.4, 7, -36.2], w: 3.2, round: true, h: 9, look: 'stone' },
    { at: [-1.2, 8.6, -39], w: 3.2, round: true, h: 11, look: 'stone' },
    { at: [0, 10, -46], w: 9, d: 9, h: 16 },
    { at: [7.4, 14.2, -47.6], w: 3.4, d: 3.4, h: 2, look: 'cloud' },
    { at: [-5, 7.5, -69], w: 8, d: 8, h: 13 },
    { at: [-3, 11.5, -79], w: 10, d: 11, h: 17 },
  ],
  kit: [
    { type: 'silly', at: [1.3, 5.4, -32.2], id: 'silly', prank: 'hats' },
    { type: 'fan', at: [0, 0, -5.6], dir: [0, 1, 0], reach: 5.6, r: 1.4, strength: 6 },
    { type: 'bubble', from: [0, 5, -15.7], to: [3.6, 7, -27.6], look: 'kite' },
    // Another fan, off to the side: the gear is up there
    { type: 'fan', at: [3.3, 10, -47.6], dir: [0, 1, 0], reach: 5.6, r: 1.3, strength: 6 },
    { type: 'bubble', from: [0, 11, -51.2], to: [-5, 9.2, -66], look: 'kite' },
    { type: 'fan', at: [-5, 7.5, -72.1], dir: [0, 1, 0], reach: 5.6, r: 1.4, strength: 6 },
    { type: 'animal', at: [1.4, 11.5, -77], kind: 'duck' },
  ],
  bolts: [
    ...line([0, B, 0], [0, B, -3.6], 3), ...line([0, 1.6, -5.6], [0, 4.6, -5.6], 4), ...ring([0, 4 + B, -11], 2.2, 6),
    ...line([0.8, 5.4, -18], [2.9, 6.6, -25], 4), [2.4, 7 + B, -36.2], [-1.2, 8.6 + B, -39], ...line([3.3, 11.6, -47.6], [3.3, 14.6, -47.6], 3),
    ...line([-3, 10 + B, -43.5], [-3, 10 + B, -48.5], 3), ...line([-1, 10.8, -54], [-4, 9.6, -63], 4), ...line([-5, 9, -72.1], [-5, 12.2, -72.1], 3),
    ...line([-3, 11.5 + B, -76], [-3, 11.5 + B, -80], 3),
  ],
  tinkerbots: [
    { id: 'tailor', colour: BLUE, tool: 'brush', at: [-2.8, 4, -13] },
    { id: 'beekeeper', colour: ORANGE, tool: 'can', at: [6.6, 5.4, -32] },
    { id: 'toymaker', colour: PURPLE, tool: 'hammer', at: [-7.8, 7.5, -71.6] },
  ],
  gear: [7.6, 15.4, -47.6],
  checkpoints: [[7, 5.4, -28], [-2.2, 7.5, -66.4]],
  enemies: [
    { type: 'gloopy', at: [-2.6, 4, -9.6], to: [2.6, 4, -9.6] },
    { type: 'grumble', at: [-3.4, 10, -45], to: [1.4, 10, -45] },
    { type: 'buzzbee', at: [-4.6, 8.8, -68.4], radius: 1.9, speed: 0.8 },
    { type: 'gloopy', at: [-6.6, 11.5, -81], to: [0.6, 11.5, -81] },
  ],
  mushrooms: [],
  finish: [-3, 11.5, -83],
  signs: [{ at: [2.4, 0, -5.4], kind: 'fan' }, { at: [2.4, 4, -14], kind: 'kite' }, { at: [-3.4, 10, -49.4], kind: 'kite' }],
  deco: {
    trees: [[-3.6, 0, 1.4, 1.2], [3.6, 0, 0], [-3.2, 4, -8, 0.9], [-3.8, 10, -42.6, 1], [1.4, 11.5, -83.4, 1.2], [-7.2, 11.5, -83.6]],
    flowers: [[1.6, 0, -1], [-1.8, 0, -3], [2.8, 4, -8.4], [5, 5.4, -28], [3.6, 10, -43], [-7.4, 7.5, -66.4], [-0.4, 11.5, -77.4]],
    bushes: [[-3.6, 0, -5.6], [1.2, 5.4, -28], [-7.2, 11.5, -75.4]],
    windmills: [[14, -2, -24, -0.6]],
  },
};

/** Clouds that fade once you've landed, a sliding cloud, and a rainbow that only a Bonk brings out. */
const CLOUDS: LevelDef = {
  id: 'w2-3',
  name: 'Cloud Hop',
  pipTime: 75,
  intro: 'Quick, hop! The clouds puff away!',
  start: [0, 0, 1],
  killY: -7,
  platforms: [
    { at: [0, 0, -2], w: 10, round: true, h: 2.4, look: 'cloud' },
    { at: [0, 1.6, -22], w: 9, round: true, h: 2.6, look: 'cloud' },
    { at: [0, 1.6, -28.3], w: 3.2, d: 3.2, h: 0.8, look: 'cloud', move: { to: [0, 6.5, -28.3], period: 7 } },
    { at: [0, 6.5, -34.2], w: 8, d: 8, h: 4 },
    { at: [13.2, 8.8, -36], w: 4.4, round: true, h: 2, look: 'cloud' },
    { at: [0, 6.5, -54], w: 8, d: 8, h: 4 },
    { at: [0, 11.6, -75], w: 11, round: true, h: 3, look: 'cloud' },
    // A long glide away: only the Puff Brolly gets here
    { at: [-15.6, 7.5, -66], w: 4, round: true, h: 2, look: 'cloud' },
  ],
  kit: [
    { type: 'silly', at: [-3.2, 11.6, -77], id: 'silly', prank: 'kazoo' },
    { type: 'cloudPuff', at: [0, 0.4, -9.4], w: 3.2 },
    { type: 'cloudPuff', at: [1.6, 0.8, -12.9], w: 3.2 },
    { type: 'cloudPuff', at: [-0.4, 1.2, -16], w: 3.2 },
    { type: 'cloudPuff', at: [6.2, 7.2, -34], w: 2.8 },
    { type: 'cloudPuff', at: [9.4, 8, -35.4], w: 2.8 },
    { type: 'button', at: [1, 6.5, -36.6], id: 'rainbow', mode: 'bonk' },
    { type: 'bridge', at: [0, 6.5, -44.1], w: 3.4, d: 12.4, listen: 'rainbow', look: 'rainbow' },
    // The step up to the last clouds is only there once its button is pressed
    { type: 'button', at: [2.4, 6.5, -55.4], id: 'step', mode: 'step' },
    { type: 'lift', at: [0, -1.5, -60], to: [0, 8, -60], w: 3.4, d: 3.4, listen: 'step' },
    { type: 'cloudPuff', at: [1.4, 9.3, -64.2], w: 3 },
    { type: 'cloudPuff', at: [-0.8, 10.5, -67.4], w: 3 },
    { type: 'animal', at: [-3, 1.6, -20.6], kind: 'sheep' },
  ],
  spots: [{ id: 'bonk:rainbow', at: [1, 6.5, -35.6], r: 2.4 }],
  gadgetSpots: [{ at: [-15.6, 7.5, -66], gadget: 'brolly' }],
  bolts: [
    ...line([0, B, 0], [0, B, -4], 3), [0, 0.4 + B, -9.4], [1.6, 0.8 + B, -12.9], [-0.4, 1.2 + B, -16], ...ring([0, 1.6 + B, -22], 2.4, 6),
    ...line([0, 3, -28.3], [0, 7.2, -28.3], 4), [6.2, 7.2 + B, -34], [9.4, 8 + B, -35.4], ...line([0, 6.5 + B, -39], [0, 6.5 + B, -49], 6),
    ...arc([0, 8 + B, -60], [-0.8, 10.5 + B, -67.4], 4, 0.4), ...ring([0, 11.6 + B, -75], 2.6, 7),
  ],
  tinkerbots: [
    { id: 'clockmaker', colour: PURPLE, tool: 'hammer', at: [2.8, 1.6, -23.4] },
    { id: 'painter2', colour: BLUE, tool: 'brush', at: [-2.8, 6.5, -36.6] },
    { id: 'gardener2', colour: ORANGE, tool: 'can', at: [-2.8, 6.5, -56.4] },
  ],
  gear: [13.6, 10, -36],
  checkpoints: [[2.9, 6.5, -31.6], [2.8, 6.5, -51.4]],
  enemies: [
    { type: 'buzzbee', at: [0, 2.9, -22.6], radius: 2.4, speed: 0.8 },
    { type: 'gloopy', at: [-2.8, 6.5, -33], to: [2.2, 6.5, -33] },
    { type: 'gloopy', at: [-2.8, 6.5, -53.4], to: [1, 6.5, -53.4] },
  ],
  mushrooms: [],
  finish: [0, 11.6, -78.4],
  signs: [{ at: [2.9, 0, -5], kind: 'cloud' }, { at: [3.2, 6.5, -37.4], kind: 'pound' }, { at: [3.3, 6.5, -57.2], kind: 'cloud' }],
  deco: {
    trees: [[-3.2, 6.5, -31.2, 0.9], [-3.2, 6.5, -51, 1]],
    flowers: [[-2.6, 0, -1], [2.4, 0, 0.4], [-1.6, 1.6, -24.6], [2.8, 6.5, -34.6], [-1.4, 6.5, -57], [3, 11.6, -76], [-3, 11.6, -73.6], [-15.4, 7.5, -66.6]],
    bushes: [[-3.4, 0, -3.4], [3.2, 11.6, -72.6]],
    windmills: [[-14, -2, -40, 0.6]],
  },
};

// ---------------------------------------------------------------- Boss

/** Where the machine's buttons are, on stands, and the spring that pops up beside each. */
export const BLOWER: { buttons: V3[]; springs: V3[] } = {
  buttons: [[0, 2.5, 5.6], [-6, 2.5, 0], [6, 2.5, 0]],
  springs: [[0, 0, 8.7], [-6.4, 0, 3.2], [6.4, 0, 3.2]],
};

const BOSS_2: LevelDef = {
  id: 'w2-boss',
  name: "Gloop's Bubble Blower",
  intro: 'Jump over the bubbles! Wait for the hiccup!',
  start: [3.4, 0, 9.4],
  killY: -6,
  platforms: [
    { at: [0, 0, 0], w: 24, round: true, h: 2.8, look: 'cloud' },
    ...BLOWER.buttons.map((at) => ({ at, w: 2.6, round: true, h: 2.5, look: 'stone' as const })),
  ],
  bolts: ring([0, B, 0], 10, 14),
  tinkerbots: [],
  checkpoints: [],
  enemies: [],
  mushrooms: [],
  signs: [],
  deco: {
    bushes: [[-8, 0, -6.6], [8, 0, -6.6]],
    flowers: [[-9.6, 0, 4], [9.6, 0, 4], [-4, 0, -9.6], [4, 0, -9.6]],
    windmills: [[-17, -2, -16, 0.6], [18, -2, -14, -0.6]],
  },
  boss: 'blower',
  camera: { height: 9.5, back: 13 },
};

export const WORLD_2: WorldDef = {
  id: 'w2',
  name: 'Cloudberry Hills',
  theme: {
    sky: PAL.glass, fog: PAL.lilac, horizon: PAL.lilac, grassTop: PAL.mint, grassSide: PAL.lilac,
    hills: PAL.mint, sea: PAL.glass, bouncer: 'cloudberry', music: 'bolt_w2', light: 'day',
  },
  levels: [BRIDGES, KITES, CLOUDS],
  boss: BOSS_2,
  bonus: BUBBLE_EXPRESS,
  hubPath: { from: [-3.1, 0, 2.5], to: [-15.8, 0, -8], colour: PAL.lilac },
};
