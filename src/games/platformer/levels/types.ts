/**
 * Level data for Bolt's Big Rescue. Positions are [x, y, z]; levels run away
 * from the camera along -z. Platform y is the TOP surface.
 *
 * Bolt's reach (see player constants in world.ts): single jump about 2 high
 * and 4.5 long, double jump about 3.4 high, mushrooms bounce about 4.6.
 */
import type { MoodId } from '../../../core/music';

export type V3 = [number, number, number];

export interface PlatformDef {
  at: V3;
  /** Width (x) and depth (z); for round platforms w is the diameter. */
  w: number;
  d?: number;
  /** How far the platform extends below its top. */
  h?: number;
  round?: boolean;
  look?: 'grass' | 'wood' | 'stone' | 'goo' | 'cloud' | /** A giant flower, a slab of honeycomb, and a bee to ride on (Buzzy Woods). */ 'daisy' | 'comb' | 'bee';
  /** Moving platforms go to `to` and back, `period` seconds per round trip. */
  move?: { to: V3; period: number; phase?: number };
}

export type EnemyDef =
  /** A Gloopy that leaves a trail of honey behind it. */
  | { type: 'sticky'; at: V3; to: V3 }
  | { type: 'gloopy'; at: V3; to: V3 }
  | { type: 'buzzbee'; at: V3; radius: number; speed?: number }
  | { type: 'grumble'; at: V3; to: V3 };

export interface TinkerbotDef { id: string; colour: string; tool: 'brush' | 'hammer' | 'whisk' | 'can'; at: V3 }

/** What a Silly Switch does for the rest of the run. */
export type Prank = 'hats' | 'kazoo' | 'moustaches' | 'sheep';

/** Things in a level that do something. See mechanics.ts. */
export type Piece =
  /** Bounces 1.4 times as high as a mushroom. */
  | { type: 'spring'; at: V3; look?: 'coil' | 'flower' }
  /** Step on it, or Bolt Bonk it (a jump on it is enough on Easy). Sets off everything that listens for its id. */
  | { type: 'button'; at: V3; id: string; mode: 'step' | 'bonk'; /** Pops up again, to practise on. */ again?: boolean }
  /** A wall that sinks into the ground. */
  | { type: 'gate'; at: V3; w: number; h: number; listen: string; look?: 'wood' | 'honey' }
  /** A floor that comes up from below, to `at`, and stays. */
  | { type: 'bridge'; at: V3; w: number; d: number; listen: string; look?: 'deck' | 'rainbow' }
  /** A floor that travels to `to`, once, and stays. */
  | { type: 'lift'; at: V3; to: V3; w: number; d: number; listen: string }
  /** A belt that carries Bolt along (`dir` is x, z). */
  | { type: 'conveyor'; at: V3; w: number; d: number; dir: [number, number]; speed: number }
  /** A turning gear to ride (`speed` in turns a minute). */
  | { type: 'turner'; at: V3; r: number; speed: number }
  /** A plank bridge that dips under Bolt. Straight along x or z, and level. */
  | { type: 'wobble'; from: V3; to: V3; w?: number }
  /** A cloud that fades soon after landing and comes back. On Easy it stays. */
  | { type: 'cloudPuff'; at: V3; w: number }
  /** Sticky: slow walking and little jumps. */
  | { type: 'honey'; at: V3; w: number; d: number }
  /** Wind from `at`, `reach` long and `r` wide. Upwards lifts Bolt; sideways pushes. */
  | { type: 'fan'; at: V3; dir: V3; reach: number; r: number; strength: number }
  /** Jump in, and it floats Bolt from one place to the other. */
  | { type: 'bubble'; from: V3; to: V3; look?: 'bubble' | 'kite' }
  /** A friendly toy that bounces Bolt. */
  | { type: 'animal'; at: V3; kind: 'sheep' | 'duck' }
  /** Bonk it for something silly. */
  | { type: 'silly'; at: V3; id: string; prank: Prank };

export type BossId = 'gloop' | 'blower' | 'buzz';

export interface LevelDef {
  id: string;
  name: string;
  /** Short spoken-style line Pip says at the start. */
  intro: string;
  start: V3;
  killY: number;
  /** Only if it isn't its world's sky. */
  sky?: string;
  platforms: PlatformDef[];
  bolts: V3[];
  tinkerbots: TinkerbotDef[];
  gear?: V3;
  checkpoints: V3[];
  enemies: EnemyDef[];
  mushrooms: V3[];
  finish?: V3;
  /** Finish quicker than this (seconds) for the Speedy badge: about 1.3 times a good run. */
  pipTime?: number;
  signs: { at: V3; kind: 'jump' | 'double' | 'spin' | 'pound' | 'arrow' | 'bubble' | 'kite' | 'fan' | 'cloud' | 'bee'; rot?: number }[];
  deco: {
    trees?: [number, number, number, number?][];
    flowers?: V3[];
    windmills?: [number, number, number, number?][];
    fences?: [number, number, number, number, number?][];
    bushes?: V3[];
  };
  kit?: Piece[];
  /** Little secrets that only a gadget can get to. Never anything a star or a gear needs. */
  gadgetSpots?: { at: V3; gadget: 'brolly' | 'boots' }[];
  boss?: BossId;
  /** Hub only: level doors. */
  pads?: { id: string; at: V3; r?: number }[];
  /** Places where something is said: in the hub, stalls, gates and Gear Doors; in a level, a hint. */
  spots?: { id: string; at: V3; r?: number }[];
  /** Hub only: walking along one of these, the camera draws back to show all of it. */
  paths?: { from: V3; to: V3 }[];
  camera?: { height: number; back: number };
  /** While Bolt is in one of these boxes the camera eases to its place: `side` to the right of him, looking `lookAhead` in front. */
  cameras?: { box: [V3, V3]; height: number; back: number; lookAhead?: number; side?: number }[];
}

/** How a world looks and sounds. */
export interface Theme {
  sky: string;
  fog: string;
  grassTop: string;
  grassSide: string;
  /** A lighter edge round the grass. */
  grassLip?: string;
  music: MoodId;
  light: 'day' | 'golden' | 'indoor';
  /** The sky's colour at the horizon, if it fades into another. */
  horizon?: string;
  hills?: string;
  sea?: string;
  /** What bounces Bolt here (a mushroom if it doesn't say). */
  bouncer?: 'mushroom' | 'cloudberry';
}

export interface WorldDef {
  id: string;
  name: string;
  theme: Theme;
  /** Its levels, in the order they open. */
  levels: LevelDef[];
  boss: LevelDef | null;
  /** The level behind its Gear Door. */
  bonus: LevelDef | null;
  /** Its path across Workshop Island. */
  hubPath: { from: V3; to: V3; colour: string };
}

/** Green grass on warm earth. */
export const MEADOW = { grassTop: '#5DB143', grassLip: '#86CC63', grassSide: '#D9A066' };

/** Bolts float this high above the floor. */
export const B = 0.9;

/** n bolts in a line from a to b. */
export function line(a: V3, b: V3, n: number): V3[] {
  return Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  });
}
/** n bolts in an arc (for jumps) from a to b, `lift` high in the middle. */
export function arc(a: V3, b: V3, n: number, lift: number): V3[] {
  return line(a, b, n).map(([x, y, z], i) => [x, y + Math.sin((i / (n - 1)) * Math.PI) * lift, z]);
}
export function ring(c: V3, r: number, n: number): V3[] {
  return Array.from({ length: n }, (_, i) => [c[0] + Math.cos((i / n) * Math.PI * 2) * r, c[1], c[2] + Math.sin((i / n) * Math.PI * 2) * r]);
}
