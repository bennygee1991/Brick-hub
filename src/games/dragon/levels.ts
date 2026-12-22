/**
 * Dragon's Secret: the six worlds, their 18 levels and Ember Mountain.
 * Each level is a list of chunks (see chunks.ts) joined left to right.
 */
import { PAL as CPAL } from '../../core/palette';
import { CHUNKS } from './chunks';
import { ROWS, T, type Grid } from './physics';

export type Theme = 'meadow' | 'sands' | 'frost' | 'jungle' | 'caves' | 'sky' | 'castle' | 'peak';
export type BossId = 'bristle' | 'pinchy' | 'brrr' | 'croak' | 'spore' | 'bluster';
export type EnemyKind = 'walker' | 'hopper' | 'flyer' | 'bubbler' | 'prickly';

export interface WorldDef {
  n: number;
  name: string;
  theme: Theme;
  /** Main colour, used on the map and the HUD. */
  colour: string;
  boss: BossId;
  bossName: string;
  /** Enemy and boss speed for this world (1 = World 1). */
  pace: number;
  ice?: boolean;
  intro: string;
}

export const WORLDS: WorldDef[] = [
  { n: 1, name: 'Greenwhistle Meadows', theme: 'meadow', colour: CPAL.green, boss: 'bristle', bossName: 'Sir Bristle', pace: 1, intro: 'Rolling hills and friendly bugs. A good place to start an adventure!' },
  { n: 2, name: 'Sunsplash Sands', theme: 'sands', colour: CPAL.orange, boss: 'pinchy', bossName: 'Queen Pinchy', pace: 1.08, intro: 'Hot sand, brambles and bubbling cacti. Mind your step!' },
  { n: 3, name: 'Frostberry Peaks', theme: 'frost', colour: CPAL.sky, boss: 'brrr', bossName: 'Big Brrr', pace: 1.14, ice: true, intro: 'Everything is slippy here. Start stopping early!' },
  { n: 4, name: 'Tangleroot Jungle', theme: 'jungle', colour: CPAL.leaf, boss: 'croak', bossName: 'Captain Croak', pace: 1.2, intro: 'Lily pads over deep water. Hop carefully!' },
  { n: 5, name: 'Glowcap Caverns', theme: 'caves', colour: CPAL.purple, boss: 'spore', bossName: 'Professor Spore', pace: 1.26, intro: 'Glowing mushrooms light the way through the dark caves.' },
  { n: 6, name: 'Cloudtop Kingdom', theme: 'sky', colour: CPAL.pink, boss: 'bluster', bossName: 'Baron Bluster', pace: 1.32, intro: 'High in the sky, on clouds and sliding ledges. Don\'t look down!' },
];

export interface LevelDef {
  id: string;
  world: number;
  /** 1, 2 or 3 (the castle), 4 for the bonus level. 0 for Ember Mountain. */
  n: number;
  name: string;
  chunks: string[];
  /** What the Clue Stones say, in order along the level. */
  clues: string[];
  castle?: boolean;
  /** A bonus level: opens once the world's castle is beaten, never needed to go on. */
  bonus?: boolean;
  intro: string;
}

const L = (id: string, world: number, n: number, name: string, chunks: string[], clues: string[], intro: string, castle = false): LevelDef => ({ id, world, n, name, chunks, clues, intro, castle });
const BONUS = (world: number, name: string, chunks: string[], clues: string[], intro: string): LevelDef => ({ id: `${world}-4`, world, n: 4, name, chunks, clues, intro, bonus: true });

/** The first level's signpost: how to play, not a clue. */
const SIGN = 'Hold right to run, and press Jump to jump. Jump on bugs to pop them into flowers!';

export const LEVELS: LevelDef[] = [
  // World 1: learning everything
  L('1-1', 1, 1, 'Hello, Meadow', ['start_sign', 'flat_gems', 'crates', 'terrace', 'gap3', 'flag', 'ledges_s', 'walkers', 'scale_crate_k', 'hopper_hill', 'spring_up', 'goal'],
    ['Hop on top of the gold crate. Something shiny floats above!'],
    'Run, jump, and find 3 Dragon Scales!'),
  L('1-2', 1, 2, 'Treetop Trail', ['start', 'tree_tops_k', 'gap3', 'sec_wall_k', 'bridge_gap', 'flag', 'ledges_h', 'hopper_hill', 'acorn_crate_k', 'scale_crate', 'walkers', 'goal'],
    ['The tallest tree has a secret on top!', 'That wall looks wobbly. Some walls are only pretend!', 'Jump here and there! Some crates are invisible until you bump them.'],
    'Some walls are only pretend...'),
  L('1-3', 1, 3, "Sir Bristle's Castle", ['castle_door', 'castle_thorns', 'flag', 'castle_lift', 'arena'], [], 'Sir Bristle guards the first Dragon Coin!', true),
  BONUS(1, 'Bumblebee Bluff', ['start', 'gem_arch', 'crates', 'spring_garden_k', 'walkers', 'flag', 'crate_stairs', 'hopper_hill', 'zigzag', 'goal'], ['Boing! The second spring goes up to something shiny.'], 'A bonus level! Springs, stairs and zigzag ledges.'),
  // World 2
  L('2-1', 2, 1, 'Dune Hop', ['start', 'brambles', 'terrace', 'sec_sky_k', 'bubblers', 'flag', 'pillars', 'crumble_bridge', 'ledges_s', 'scale_crate', 'goal'],
    ['Birds always look up here. Bounce up and see why!'],
    'Brambles and bubbling cacti!'),
  L('2-2', 2, 2, 'Crumbly Canyon', ['start', 'crumble_bridge', 'slider', 'prickly_run', 'flag', 'lift', 'bramble_steps', 'acorn_crate', 'crumble_stairs_k', 'ledges_h', 'spring_up', 'goal'],
    ['Hurry up the crumbly steps! A scale waits at the top.'],
    'Keep moving on the crumbly stones! Jump over prickly bugs.'),
  L('2-3', 2, 3, "Queen Pinchy's Castle", ['castle_door', 'castle_goo', 'flag', 'castle_thorns', 'castle_lift', 'arena'], [], 'Queen Pinchy guards the second Dragon Coin!', true),
  BONUS(2, 'Cactus Climb', ['start', 'brambles', 'lift_tower_k', 'bubblers', 'flag', 'crate_stairs', 'crumble_bridge', 'gem_arch', 'slide_chain', 'goal'], ['Ride the lift. A scale sits on top of the tower!'], 'A bonus level! Ride the lift up the sandstone tower.'),
  // World 3 (slippy)
  L('3-1', 3, 1, 'Slippy Slopes', ['start', 'flat_gems', 'gap3', 'stairs_down_k', 'flag', 'pillars', 'bubblers', 'scale_crate', 'two_sliders', 'goal'],
    ['Climb the icy steps. Something shiny floats above the highest one.'],
    'Ice! Let go early to stop.'),
  L('3-2', 3, 2, 'Icicle Ridge', ['start', 'thorn_ceiling', 'sec_ledge_k', 'gap4_flyers', 'flag', 'crumble_stairs', 'lift', 'prickly_run', 'acorn_crate', 'ledges_s', 'spring_up', 'goal'],
    ['Climb the high wall. One bit of it is only pretend!'],
    'Flappy birds and crumbly ice.'),
  L('3-3', 3, 3, "Big Brrr's Castle", ['castle_door', 'castle_thorns', 'castle_goo', 'flag', 'castle_lift', 'castle_goo', 'arena'], [], 'Big Brrr guards the third Dragon Coin!', true),
  BONUS(3, 'Snowball Slide', ['start', 'flat_gems', 'zigzag_k', 'gem_arch', 'flag', 'slide_chain', 'stairs_down', 'crate_stairs', 'goal'], ['Zig, zag, zig! A scale floats over the middle ledge.'], 'A bonus level! Slippy ledges and sliding ice.'),
  // World 4 (water)
  L('4-1', 4, 1, 'Lily Pad Lake', ['start', 'lilies', 'sec_wall_k', 'lily_slider', 'flag', 'vine_climb', 'lilies', 'scale_crate', 'two_sliders', 'goal'],
    ['Another wobbly wall! What is hiding inside?'],
    'Hop across the lily pads!'),
  L('4-2', 4, 2, 'Vine Tangle', ['start', 'vine_climb_k', 'gap4_flyers', 'lily_slider', 'flag', 'bubblers', 'bramble_steps', 'acorn_crate', 'stairs_down', 'lilies', 'spring_up', 'goal'],
    ['Climb the vines right to the top. Something glitters there!'],
    'Bubbles and buzzers in the vines.'),
  L('4-3', 4, 3, "Captain Croak's Castle", ['castle_door', 'castle_goo', 'castle_lift', 'flag', 'castle_thorns', 'castle_goo', 'arena'], [], 'Captain Croak guards the fourth Dragon Coin!', true),
  BONUS(4, 'Froggy Falls', ['start', 'lilies', 'spring_garden_k', 'lily_slider', 'flag', 'vine_climb', 'gem_arch', 'zigzag', 'goal'], ['Find the second spring and bounce. Look up high!'], 'A bonus level! Bounce over the falls.'),
  // World 5 (caves)
  L('5-1', 5, 1, 'Glowcap Tunnels', ['start', 'low_cave', 'cave_drop', 'cave_lift', 'flag', 'low_cave', 'crumble_stairs_k', 'scale_crate', 'pillars', 'ledges_s', 'goal'],
    ['Quick feet! The crumbly steps lead up to a scale.'],
    'Follow the glowing mushrooms.'),
  L('5-2', 5, 2, 'Echo Chasm', ['start', 'cave_drop', 'sec_ledge_k', 'gap4_flyers', 'flag', 'cave_lift', 'thorn_ceiling', 'acorn_crate', 'two_sliders', 'stairs_down', 'spring_up', 'goal'],
    ['A wobbly wall hides high above the cave floor.'],
    'A deep, echoing chasm.'),
  L('5-3', 5, 3, "Professor Spore's Castle", ['castle_door', 'castle_goo', 'castle_thorns', 'flag', 'castle_lift', 'castle_goo', 'castle_thorns', 'arena'], [], 'Professor Spore guards the fifth Dragon Coin!', true),
  BONUS(5, 'Crystal Climb', ['start', 'low_cave', 'lift_tower_k', 'cave_drop', 'flag', 'crate_stairs', 'cave_lift', 'slide_chain', 'goal'], ['Stay on the lift. A scale shines on top of the tower!'], 'A bonus level! Up the glowing tower.'),
  // World 6 (sky)
  L('6-1', 6, 1, 'Cloud Steps', ['start', 'cloud_hops', 'sec_sky_k', 'cloud_flyers', 'flag', 'sky_slider', 'cloud_spring', 'scale_crate', 'cloud_hops', 'goal'],
    ['Even in the sky, there is something higher up!'],
    'Hop from cloud to cloud!'),
  L('6-2', 6, 2, 'Windy Way', ['start', 'cloud_flyers', 'two_sliders', 'cloud_hops', 'flag', 'crumble_stairs', 'sky_slider', 'acorn_crate', 'cloud_spring_k', 'gap4_flyers', 'ledges_s', 'goal_high'],
    ['Bounce high! A scale floats over the longest cloud.'],
    'The highest, windiest path of all.'),
  L('6-3', 6, 3, "Baron Bluster's Castle", ['castle_door', 'castle_goo', 'castle_lift', 'castle_thorns', 'flag', 'castle_goo', 'castle_lift', 'castle_thorns', 'arena'], [], 'Baron Bluster guards the last Dragon Coin!', true),
  BONUS(6, 'Rainbow Run', ['start', 'cloud_hops', 'spring_garden_k', 'cloud_flyers', 'flag', 'slide_chain', 'sky_slider', 'zigzag', 'goal_high'], ['Two springs! Only one bounces up to the scale.'], 'A bonus level! The longest run in the sky.'),
  // The mountain
  L('peak', 7, 0, 'Ember Mountain', ['start', 'peak_steps', 'crumble_stairs', 'bramble_steps', 'flag', 'two_sliders', 'pillars', 'cloud_flyers', 'flag', 'thorn_ceiling', 'sky_slider', 'scale_crate', 'stairs_down_k', 'ledges_s', 'peak'],
    ['Nearly there! Look above the tallest step for a scale.'],
    'Climb Ember Mountain and open the Dragon\'s door!'),
];

export const levelById = (id: string) => LEVELS.find((l) => l.id === id);
export const worldLevels = (n: number) => LEVELS.filter((l) => l.world === n);
export const PEAK = 'peak';

/** The castle a bonus level hangs from. */
export const castleOf = (def: LevelDef) => LEVELS.findIndex((l) => l.world === def.world && l.castle);
/** The next level to stand on, on the way from one to another. */
export function stepTowards(at: number, to: number): number {
  if (LEVELS[at].bonus) return castleOf(LEVELS[at]);
  const goal = LEVELS[to].bonus ? castleOf(LEVELS[to]) : to;
  if (at === goal) return to;
  let i = at;
  do i += goal > at ? 1 : -1; while (LEVELS[i].bonus);
  return i;
}

// ---------------------------------------------------------------- building a level

export interface Spawn { kind: string; x: number; y: number }

export interface LevelData {
  def: LevelDef;
  theme: Theme;
  grid: Grid;
  start: { x: number; y: number };
  exit: { x: number; y: number } | null;
  door: { x: number; y: number } | null;
  flags: { x: number; y: number }[];
  clues: { x: number; y: number; text: string; sign?: boolean }[];
  gems: { x: number; y: number }[];
  /** The 3 Dragon Scales, in order along the level. */
  scales: { x: number; y: number }[];
  shard: { x: number; y: number } | null;
  acorns: { x: number; y: number }[];
  springs: { x: number; y: number }[];
  enemies: { kind: EnemyKind; x: number; y: number }[];
  platforms: { x: number; y: number; axis: 'h' | 'v'; range: number }[];
  boss: { x: number; y: number; id: BossId } | null;
  arena: { x0: number; x1: number; gate: number } | null;
}

const TILE: Record<string, T> = {
  '#': T.Ground, '=': T.Brick, '-': T.OneWay, '?': T.Prize, '!': T.PrizeCap, '^': T.Thorn, '%': T.Fake, '~': T.Water, c: T.Crumble, H: T.Hidden,
  '@': T.Fake, $: T.Fake,
};
const ENEMY: Record<string, EnemyKind> = { w: 'walker', h: 'hopper', f: 'flyer', b: 'bubbler', x: 'prickly' };

export const PLATFORM_RANGE = 6;
export const LIFT_RANGE = 4;

export function buildLevel(def: LevelDef): LevelData {
  const rows: string[] = Array.from({ length: ROWS }, () => '');
  for (const id of def.chunks) {
    const c = CHUNKS[id];
    if (!c) throw new Error(`No chunk called ${id}`);
    for (let r = 0; r < ROWS; r++) rows[r] += c.rows[r];
  }
  const w = rows[0].length;
  const grid: Grid = { w, h: ROWS, t: new Uint8Array(w * ROWS) };
  const world = WORLDS[def.world - 1];
  const theme: Theme = def.castle ? 'castle' : def.world === 7 ? 'peak' : world.theme;
  const d: LevelData = {
    def, theme, grid, start: { x: 1, y: 11 }, exit: null, door: null, flags: [], clues: [], gems: [], scales: [], shard: null,
    acorns: [], springs: [], enemies: [], platforms: [], boss: null, arena: null,
  };
  let clue = 0;
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < w; x++) {
    const ch = rows[y][x];
    const t = TILE[ch];
    if (t !== undefined) grid.t[y * w + x] = t;
    switch (ch) {
      case 'P': d.start = { x, y }; break;
      case 'E': d.exit = { x, y }; break;
      case 'D': d.door = { x, y }; break;
      case 'F': d.flags.push({ x, y }); break;
      case 'i': d.clues.push({ x, y, text: SIGN, sign: true }); break;
      case 'k': d.clues.push({ x, y, text: def.clues[clue++] ?? 'Keep going, explorer!' }); break;
      case 'o': case '$': d.gems.push({ x, y }); break;
      case 's': if (d.scales.length < 3) d.scales.push({ x, y }); else d.gems.push({ x, y }); break;
      case '*': case '@': d.shard = { x, y }; break;
      case 'L': d.acorns.push({ x, y }); break;
      case 'T': d.springs.push({ x, y }); break;
      case 'm': d.platforms.push({ x, y, axis: 'h', range: PLATFORM_RANGE }); break;
      case 'v': d.platforms.push({ x, y, axis: 'v', range: LIFT_RANGE }); break;
      case 'B': d.boss = { x, y, id: world?.boss ?? 'bristle' }; break;
      case '>': d.arena = { x0: x, x1: w - 1, gate: x }; break;
      default: if (ENEMY[ch]) d.enemies.push({ kind: ENEMY[ch], x, y });
    }
  }
  // Ice worlds keep their bugs but the castles are not slippy
  return d;
}

/** Where each level sits in the order: a level opens when the one before is done. */
export const ORDER = LEVELS.map((l) => l.id);
