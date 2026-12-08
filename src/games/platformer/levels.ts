/**
 * Level data for Bolt's Big Rescue. Positions are [x, y, z]; levels run away
 * from the camera along -z. Platform y is the TOP surface.
 *
 * Bolt's reach (see player constants in world.ts): single jump about 2 high
 * and 4.5 long, double jump about 3.4 high, mushrooms bounce about 4.6.
 */

export type V3 = [number, number, number];

export interface PlatformDef {
  at: V3;
  /** Width (x) and depth (z); for round platforms w is the diameter. */
  w: number;
  d?: number;
  /** How far the platform extends below its top. */
  h?: number;
  round?: boolean;
  look?: 'grass' | 'wood' | 'stone' | 'goo';
  /** Moving platforms go to `to` and back, `period` seconds per round trip. */
  move?: { to: V3; period: number; phase?: number };
}

export type EnemyDef =
  | { type: 'gloopy'; at: V3; to: V3 }
  | { type: 'buzzbee'; at: V3; radius: number; speed?: number }
  | { type: 'grumble'; at: V3; to: V3 };

export interface TinkerbotDef { id: string; colour: string; tool: 'brush' | 'hammer' | 'whisk' | 'can'; at: V3 }

export interface LevelDef {
  id: string;
  name: string;
  /** Short spoken-style line Pip says at the start. */
  intro: string;
  start: V3;
  killY: number;
  sky: string;
  platforms: PlatformDef[];
  bolts: V3[];
  tinkerbots: TinkerbotDef[];
  gear?: V3;
  checkpoints: V3[];
  enemies: EnemyDef[];
  mushrooms: V3[];
  finish?: V3;
  signs: { at: V3; kind: 'jump' | 'double' | 'spin' | 'pound' | 'arrow'; rot?: number }[];
  deco: {
    trees?: [number, number, number, number?][];
    flowers?: V3[];
    windmills?: [number, number, number, number?][];
    fences?: [number, number, number, number, number?][];
    bushes?: V3[];
  };
  boss?: boolean;
  /** Hub only: level doors. */
  pads?: { id: string; at: V3 }[];
  camera?: { height: number; back: number };
}

/** n bolts in a line from a to b. */
function line(a: V3, b: V3, n: number): V3[] {
  return Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  });
}
/** n bolts in an arc (for jumps) from a to b, `lift` high in the middle. */
function arc(a: V3, b: V3, n: number, lift: number): V3[] {
  return line(a, b, n).map(([x, y, z], i) => [x, y + Math.sin((i / (n - 1)) * Math.PI) * lift, z]);
}
function ring(c: V3, r: number, n: number): V3[] {
  return Array.from({ length: n }, (_, i) => [c[0] + Math.cos((i / n) * Math.PI * 2) * r, c[1], c[2] + Math.sin((i / n) * Math.PI * 2) * r]);
}

const PINK = '#F2729B', GREEN = '#7BC74D', YELLOW = '#FFD84D';
const B = 0.9; // bolts float this high above the floor

// ---------------------------------------------------------------- Level 1

export const LEVEL_1: LevelDef = {
  id: 'w1-1',
  name: 'Windmill Walk',
  intro: 'Beep! Let\'s find 3 Tinkerbots!',
  start: [0, 0, 1],
  killY: -8,
  sky: '#AEE0FF',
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

export const LEVEL_2: LevelDef = {
  id: 'w1-2',
  name: 'Mushroom Hops',
  intro: 'Bounce on the mushrooms! Boing!',
  start: [0, 0, 1],
  killY: -6,
  sky: '#B8E4FF',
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

export const LEVEL_3: LevelDef = {
  id: 'w1-3',
  name: 'Rolling Ridge',
  intro: 'Grumble Gears! Spin with B to bonk them!',
  start: [0, 0, 1],
  killY: -7,
  sky: '#A9DCFF',
  platforms: [
    { at: [0, 0, -2], w: 9, d: 10 },
    { at: [0, 0.8, -17], w: 5, d: 16, h: 3 },
    { at: [0, 2, -27.6], w: 3, d: 2.6, h: 3, look: 'stone' },
    { at: [0, 3.2, -30.6], w: 3, d: 2.6, h: 4, look: 'stone' },
    { at: [0, 4.4, -33.6], w: 3, d: 2.6, h: 5, look: 'stone' },
    { at: [0, 4.4, -41], w: 8, d: 10, h: 6 },
    { at: [0, 4.4, -49], w: 3, d: 3, h: 0.6, look: 'wood', move: { to: [0, 4.4, -57.5], period: 6 } },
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
  finish: [0, 4.4, -80.5],
  signs: [{ at: [-3, 0, -5], kind: 'spin' }, { at: [3.2, 4.4, -44.5], kind: 'pound' }],
  deco: {
    windmills: [[-11, -2, -30, 1.1], [12, -1, -50, -0.6]],
    trees: [[-3.6, 0, 1.4], [3.6, 0, -1, 1.2], [-3.2, 4.4, -37.5, 0.9], [3.4, 4.4, -81.5, 1.2], [-3.6, 4.4, -81], [-12.5, -2, -28.5, 1.1]],
    flowers: [[1.5, 0, 0], [-1, 0, -3.5], [2.6, 4.4, -45], [-2, 4.4, -38], [2, 4.4, -75], [-2.6, 4.4, -76]],
    bushes: [[3.5, 0, -5.5], [-2.4, 0.8, -9.5], [3.3, 4.4, -37]],
  },
};

// ---------------------------------------------------------------- Boss

export const BOSS_1: LevelDef = {
  id: 'w1-boss',
  name: "Baron Gloop's Puddle",
  intro: 'It\'s Baron Gloop! Jump his goo waves, then Bolt Bonk his button!',
  start: [0, 0, 9],
  killY: -6,
  sky: '#C7B8FF',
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
  boss: true,
  camera: { height: 9, back: 13 },
};


// ---------------------------------------------------------------- World 2: Cloudberry Hills

const BLUE = '#5AB8F0', ORANGE = '#FF9F45', PURPLE = '#B28DFF';

export const LEVEL_4: LevelDef = {
  id: 'w2-1',
  name: 'Bubbly Bridges',
  intro: 'World 2! Ride the sliding platform!',
  start: [0, 0, 1],
  killY: -7,
  sky: '#C4E6FF',
  platforms: [
    { at: [0, 0, -3], w: 10, d: 12 },
    { at: [0, 0, -14], w: 2.6, d: 10, h: 0.5, look: 'wood' },
    { at: [0, 0, -24], w: 8, d: 10 },
    { at: [-3, 0, -32.5], w: 3, d: 3, h: 0.6, look: 'wood', move: { to: [3, 0, -32.5], period: 5 } },
    { at: [0, 0, -38], w: 8, d: 6 },
    { at: [0, 1.2, -44], w: 3, round: true, h: 2.5, look: 'stone' },
    { at: [-2, 2.4, -47.5], w: 3, round: true, h: 3.5, look: 'stone' },
    { at: [0, 3.6, -51], w: 3, round: true, h: 4.5, look: 'stone' },
    { at: [0, 3.6, -58], w: 9, d: 10, h: 5 },
    { at: [4.5, 7, -61.5], w: 3, d: 3, h: 1.2, look: 'stone' },
    { at: [0, 3.6, -68], w: 2.6, d: 10, h: 0.5, look: 'wood' },
    { at: [0, 3.6, -78], w: 10, d: 10, h: 5 },
  ],
  bolts: [
    ...line([0, B, -1], [0, B, -7], 4),
    ...line([0, B, -10], [0, B, -18], 5),
    ...ring([0, B, -24], 2.2, 6),
    ...line([-3, B, -32.5], [3, B, -32.5], 4),
    ...arc([0, B, -41.5], [0, 3.6 + B, -51], 5, 1.4),
    ...line([-2.5, 3.6 + B, -55], [-2.5, 3.6 + B, -61], 4),
    ...line([3, 5, -58], [3, 7.5, -58], 3),
    ...line([0, 3.6 + B, -64], [0, 3.6 + B, -72], 5),
    ...line([3, 3.6 + B, -75], [3, 3.6 + B, -81], 4),
  ],
  tinkerbots: [
    { id: 'kite', colour: BLUE, tool: 'brush', at: [3, 0, -21.5] },
    { id: 'potter', colour: ORANGE, tool: 'hammer', at: [-3, 0, -38] },
    { id: 'jam', colour: PURPLE, tool: 'whisk', at: [-3, 3.6, -76] },
  ],
  gear: [4.5, 8.1, -61.5],
  checkpoints: [[2.6, 0, -20.5], [-2.6, 3.6, -54.5]],
  enemies: [
    { type: 'gloopy', at: [-3, 0, -27], to: [3, 0, -27] },
    { type: 'buzzbee', at: [0, 4.9, -58], radius: 2, speed: 0.9 },
    { type: 'gloopy', at: [-3, 3.6, -80], to: [3, 3.6, -80] },
  ],
  mushrooms: [[3, 3.6, -58]],
  finish: [0, 3.6, -81.5],
  signs: [{ at: [3.2, 0, -36], kind: 'jump' }],
  deco: {
    trees: [[-4, 0, 1, 1.1], [4.2, 0, -2.5], [-3.4, 0, -21, 0.9], [-3.6, 3.6, -62, 1.2], [4, 3.6, -82, 1.3], [-4.2, 3.6, -82.5]],
    flowers: [[-1.5, 0, 0], [1.6, 0, -3.5], [-4, 0, -6], [2.6, 0, -26], [-2, 0, -40], [2.4, 3.6, -55], [-1.2, 3.6, -79], [1.4, 3.6, -75]],
    windmills: [[-11, -1, -40, 0.4]],
    bushes: [[3.6, 0, 1.8], [-3.4, 0, -35.5], [3.8, 3.6, -74]],
  },
};

export const LEVEL_5: LevelDef = {
  id: 'w2-2',
  name: 'Bumble Woods',
  intro: 'Ride the lift up! Watch out for buzzbees!',
  start: [0, 0, 1],
  killY: -6,
  sky: '#BFE3F5',
  platforms: [
    { at: [0, 0, -2], w: 9, d: 10 },
    { at: [0, 1.5, -11], w: 6, d: 6, h: 3 },
    { at: [0, 1.5, -17], w: 3, d: 3, h: 0.6, look: 'wood', move: { to: [0, 5, -17], period: 5 } },
    { at: [0, 5, -24], w: 7, d: 8, h: 7 },
    { at: [2, 5, -31], w: 3, round: true, h: 3, look: 'stone' },
    { at: [-1, 5, -35], w: 3, round: true, h: 3, look: 'stone' },
    { at: [2, 5, -39], w: 3, round: true, h: 3, look: 'stone' },
    { at: [0, 5, -46], w: 8, d: 10, h: 7 },
    { at: [0, 5, -54], w: 3, d: 3, h: 0.6, look: 'wood', move: { to: [0, 5, -62], period: 6 } },
    { at: [0, 5, -69], w: 8, d: 10, h: 7 },
    { at: [-4.5, 8, -71], w: 3, d: 3, h: 1.2, look: 'stone' },
    { at: [0, 6.5, -80], w: 9, d: 10, h: 8 },
  ],
  bolts: [
    ...line([0, B, 0], [0, B, -5], 3),
    ...line([0, 1.5 + B, -9], [0, 1.5 + B, -13], 3),
    ...line([0, 2.6, -17], [0, 6, -17], 4),
    ...ring([0, 5 + B, -24], 2.2, 6),
    [2, 5 + B, -31], [0.5, 6.6, -33], [-1, 5 + B, -35], [0.5, 6.6, -37], [2, 5 + B, -39],
    ...line([-2.5, 5 + B, -43], [-2.5, 5 + B, -49], 4),
    ...line([0, 5 + B, -55], [0, 5 + B, -62], 4),
    ...line([-4.5, 6.5, -68], [-4.5, 8.6, -70], 3),
    ...line([0, 6.5 + B, -77], [0, 6.5 + B, -83], 4),
  ],
  tinkerbots: [
    { id: 'beekeeper', colour: ORANGE, tool: 'can', at: [-2, 1.5, -12] },
    { id: 'tailor', colour: BLUE, tool: 'brush', at: [2.5, 5, -26] },
    { id: 'toymaker', colour: PURPLE, tool: 'hammer', at: [3, 5, -71] },
  ],
  gear: [-4.5, 9.1, -71],
  checkpoints: [[-2.6, 5, -21], [2.8, 5, -65.5]],
  enemies: [
    { type: 'buzzbee', at: [0, 6.3, -24], radius: 2, speed: 0.9 },
    { type: 'grumble', at: [-3, 5, -44], to: [3, 5, -44] },
    { type: 'buzzbee', at: [0, 6.3, -47.5], radius: 2.2, speed: 1.1 },
    { type: 'gloopy', at: [-3, 6.5, -82], to: [3, 6.5, -82] },
  ],
  mushrooms: [],
  finish: [0, 6.5, -83.5],
  signs: [{ at: [2.6, 1.5, -9], kind: 'arrow', rot: Math.PI / 2 }, { at: [-2.8, 5, -66], kind: 'double' }],
  deco: {
    trees: [[-3.5, 0, 1.5, 1.2], [3.5, 0, -0.5], [-2.8, 5, -21, 0.9], [3, 5, -49, 1.1], [3.4, 6.5, -84.5, 1.2], [-3.4, 6.5, -84]],
    flowers: [[1.5, 0, 0.5], [-1.5, 0, -1.2], [2.5, 5, -21.5], [-2.2, 5, -27], [1.8, 5, -72], [-2.6, 6.5, -77]],
    bushes: [[3.5, 0, -5.5], [-3.2, 5, -50], [3.4, 6.5, -77]],
  },
};

export const LEVEL_6: LevelDef = {
  id: 'w2-3',
  name: 'Gearworks Climb',
  intro: 'Up, up, up! Spin to bonk the Grumble Gears!',
  start: [0, 0, 1],
  killY: -7,
  sky: '#B5D9F7',
  platforms: [
    { at: [0, 0, -2], w: 9, d: 10 },
    { at: [0, 0, -15], w: 5, d: 16, h: 3 },
    { at: [0, 1.4, -26], w: 3, d: 2.6, h: 3, look: 'stone' },
    { at: [0, 2.8, -29.4], w: 3, d: 2.6, h: 4, look: 'stone' },
    { at: [0, 4.2, -32.8], w: 3, d: 2.6, h: 5, look: 'stone' },
    { at: [0, 4.2, -40], w: 8, d: 10, h: 6 },
    { at: [-3, 4.2, -48], w: 3, d: 3, h: 0.6, look: 'wood', move: { to: [3, 4.2, -48], period: 5 } },
    { at: [0, 4.2, -53], w: 8, d: 5, h: 6 },
    { at: [0, 4.2, -58], w: 3, d: 3, h: 0.6, look: 'wood', move: { to: [0, 7.5, -58], period: 5 } },
    { at: [0, 7.5, -64], w: 7, d: 8, h: 9 },
    { at: [-4.5, 10.9, -69.5], w: 3, d: 3, h: 1.2, look: 'stone' },
    { at: [0, 7.5, -73], w: 2.6, d: 10, h: 0.5, look: 'wood' },
    { at: [0, 7.5, -83], w: 10, d: 10, h: 9 },
  ],
  bolts: [
    ...line([0, B, 0], [0, B, -5], 3),
    ...line([1.5, B, -9], [1.5, B, -21], 6),
    ...line([0, 1.4 + B, -26], [0, 4.2 + B, -32.8], 3),
    ...ring([0, 4.2 + B, -40], 2.4, 8),
    ...line([-3, 4.2 + B, -48], [3, 4.2 + B, -48], 4),
    ...line([0, 5.4, -58], [0, 8.6, -58], 3),
    ...line([-2.5, 8.6, -66], [-4.5, 11.5, -69.5], 3),
    ...line([0, 7.5 + B, -69], [0, 7.5 + B, -77], 5),
    ...line([3, 7.5 + B, -80], [3, 7.5 + B, -86], 4),
  ],
  tinkerbots: [
    { id: 'clockmaker', colour: PURPLE, tool: 'hammer', at: [-1.6, 0, -21] },
    { id: 'painter2', colour: BLUE, tool: 'brush', at: [2.8, 4.2, -37] },
    { id: 'gardener2', colour: ORANGE, tool: 'can', at: [-2.8, 7.5, -82] },
  ],
  gear: [-4.5, 12, -69.5],
  checkpoints: [[2.6, 4.2, -36.5], [2.4, 7.5, -61]],
  enemies: [
    { type: 'grumble', at: [-1.8, 0, -12], to: [1.8, 0, -12] },
    { type: 'grumble', at: [1.8, 0, -18], to: [-1.8, 0, -18] },
    { type: 'gloopy', at: [-3, 4.2, -42.5], to: [3, 4.2, -42.5] },
    { type: 'grumble', at: [-3, 4.2, -53], to: [3, 4.2, -53] },
    { type: 'buzzbee', at: [0, 8.8, -64], radius: 1.8 },
    { type: 'gloopy', at: [-3, 7.5, -84], to: [3, 7.5, -84] },
  ],
  mushrooms: [[-2.5, 7.5, -66]],
  finish: [0, 7.5, -86.5],
  signs: [{ at: [-3, 0, -5], kind: 'spin' }, { at: [3.2, 4.2, -44], kind: 'pound' }],
  deco: {
    windmills: [[-11, -2, -30, 1.1], [12, -1, -55, -0.6]],
    trees: [[-3.6, 0, 1.4], [3.6, 0, -1, 1.2], [-3.2, 4.2, -36.5, 0.9], [3.4, 7.5, -87.5, 1.2], [-3.6, 7.5, -87]],
    flowers: [[1.5, 0, 0], [-1, 0, -3.5], [2.6, 4.2, -44], [-2, 4.2, -37.5], [2, 7.5, -80], [-2.6, 7.5, -79]],
    bushes: [[3.5, 0, -5.5], [-2.4, 0, -8], [3.3, 4.2, -36]],
  },
};

// ---------------------------------------------------------------- Hub

export const HUB: LevelDef = {
  id: 'hub',
  name: "Bolt's Workshop",
  intro: 'Step on a door to start a level!',
  start: [0, 0, 11],
  killY: -6,
  sky: '#AEE0FF',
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

export const LEVELS = [LEVEL_1, LEVEL_2, LEVEL_3, BOSS_1, LEVEL_4, LEVEL_5, LEVEL_6];
/** Door number inside its world (1, 2, 3). */
export const doorNumber = (l: LevelDef) => LEVELS.filter((x) => !x.boss && x.id.split('-')[0] === l.id.split('-')[0]).indexOf(l) + 1;
export const levelById = (id: string) => LEVELS.find((l) => l.id === id);
