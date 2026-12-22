/**
 * Pebble Hollow's little world ticking along: Pebblings choose jobs, eat,
 * nap and play; farms grow; seasons turn; Hazel visits; Gobblegrubs sneak
 * in for snacks; new friends arrive by raft. No 3D here, so it can be run
 * and tested without a screen. Nobody ever gets hurt, leaves or dies.
 */
import { hideTreasures, treasure, TREASURES } from './finds';
import { wish, wishDone, WISHES } from './wishes';
import {
  canStep, DIGGABLE, digSpots, distances, decodeGrid, encodeGrid, FLOORS, floorOf, H, idx, inside, makeGrid, OLD_H, pathFrom, PLACES, rng, SOLID, standing, UNDER_BEDROCK, W, walkMap, type Cell,
} from './world';

// ---------------------------------------------------------------- the rules

export type Res = 'stone' | 'wood' | 'food' | 'gem';
export const RES: Res[] = ['food', 'wood', 'stone', 'gem'];

export type BuildingKind = 'bed' | 'lamp' | 'table' | 'rug' | 'door' | 'kitchen' | 'stove' | 'toybox' | 'broom' | 'bridge' | 'shroomlamp' | 'pool' | 'pipe' | 'crystallamp' | 'findshelf' | Decor;
/** Left behind by the parties. Not in the Build picker, and nothing hanging gets in the way. */
export type Decor = 'bunting' | 'lanterns' | 'feast' | 'cap';
/** `wide` is how many cells it covers, to the right; `floor` is the floor it opens with; `only` if it can go nowhere else. */
export interface BuildingInfo { id: BuildingKind; name: string; says: string; cost: Partial<Record<Res, number>>; wide?: number; floor?: number; only?: boolean }
export const BUILDINGS: BuildingInfo[] = [
  { id: 'bed', name: 'Bed', says: 'A cosy bed. Spare beds bring new friends!', cost: { wood: 2 } },
  { id: 'lamp', name: 'Lamp', says: 'Warm light. Farms grow faster near it', cost: { stone: 1 } },
  { id: 'table', name: 'Snack table', says: 'Snacks taste better at a table', cost: { wood: 2 } },
  { id: 'rug', name: 'Rug', says: 'Makes a room cosy', cost: { wood: 1 } },
  { id: 'door', name: 'Door', says: 'Keeps Gobblegrubs out', cost: { wood: 2 } },
  { id: 'kitchen', name: 'Kitchen', says: 'Cooked snacks fill you up for longer', cost: { stone: 3 } },
  { id: 'stove', name: 'Warm stove', says: 'Keeps everyone cosy in winter', cost: { stone: 3 } },
  { id: 'toybox', name: 'Toy box', says: 'Playtime! No more bored faces', cost: { wood: 2 } },
  { id: 'broom', name: 'Broom cupboard', says: 'Pebblings shoo Gobblegrubs by themselves', cost: { wood: 1 } },
  { id: 'bridge', name: 'Bridge', says: 'Planks across the water', cost: { wood: 1 } },
  { id: 'shroomlamp', name: 'Mushroom lamp', says: 'A pink glow. Farms love it too', cost: { stone: 1, food: 1 }, floor: 3 },
  { id: 'pool', name: 'Warm pool', says: 'Splish, splash! Only by the Warm Rocks', cost: { stone: 4 }, wide: 2, floor: 4, only: true },
  { id: 'pipe', name: 'Warm pipe', says: 'Carries warmth up from the pool', cost: { stone: 1 }, floor: 4 },
  { id: 'crystallamp', name: 'Crystal lamp', says: 'Three in a row make a glow path', cost: { stone: 2, gem: 1 }, floor: 5 },
  { id: 'findshelf', name: 'Finds shelf', says: 'Shows off your buried treasures', cost: { wood: 2 } },
];
export const DECOR: BuildingInfo[] = [
  { id: 'cap', name: 'Bouncy cap', says: 'Tap it. Boing!', cost: {} },
  { id: 'bunting', name: 'Bunting', says: 'From our Housewarming party', cost: {} },
  { id: 'lanterns', name: 'Lanterns', says: 'From one of our parties', cost: {} },
  { id: 'feast', name: 'Feast table', says: 'From the Harvest Festival', cost: {} },
];
/** On the wall or overhead: other things can stand in front. */
const HANGS: ReadonlySet<BuildingKind> = new Set(['bunting', 'lanterns', 'pipe']);
const INFO = new Map([...BUILDINGS, ...DECOR].map((b) => [b.id, b]));
export const building = (k: BuildingKind) => INFO.get(k)!;
/** What the Build picker shows: things that belong to a floor wait until it's found. */
export const buildable = (s: HollowState) => BUILDINGS.filter((b) => b.id === 'findshelf' ? s.found.length > 0 : !b.floor || floorOpen(s, b.floor));
/** Has this floor been found? */
export const floorOpen = (s: HollowState, f: number): boolean => [true, s.flags.caves, s.flags.lake, s.flags.mushrooms, s.flags.warm, s.flags.deep][f];
/** The lowest row worth looking at: the floor below the last one opens to view when its bedrock goes. */
export const deepest = (s: HollowState): number => { let f = 2; while (f < 5 && s.grid[idx(0, FLOORS[f + 1].top)] !== 'bedrock') f++; return FLOORS[f].bottom; };

export type TemplateId = 'bedroom' | 'kitchen' | 'pantry' | 'farm' | 'playroom' | 'warm';
export interface Template { id: TemplateId; name: string; w: number; h: number; build: [BuildingKind, number][]; store?: number[]; farm?: number[] }
/** Room templates: stamp a whole room. Built along the floor row, left to right. */
export const TEMPLATES: Template[] = [
  { id: 'bedroom', name: 'Bedroom', w: 4, h: 2, build: [['bed', 0], ['bed', 1], ['lamp', 3]] },
  { id: 'kitchen', name: 'Kitchen', w: 4, h: 2, build: [['kitchen', 0], ['table', 2], ['lamp', 3]] },
  { id: 'pantry', name: 'Pantry', w: 3, h: 1, build: [], store: [0, 1, 2] },
  { id: 'farm', name: 'Mushroom farm', w: 4, h: 1, build: [['lamp', 3]], farm: [0, 1, 2] },
  { id: 'playroom', name: 'Playroom', w: 3, h: 2, build: [['toybox', 0], ['rug', 1], ['lamp', 2]] },
  { id: 'warm', name: 'Warm room', w: 3, h: 2, build: [['stove', 0], ['rug', 1], ['bed', 2]] },
];

export type IdeaId = 'shovels' | 'pillows' | 'glowshrooms' | 'rafts' | 'socks' | 'barrows' | 'springs' | 'spores' | 'towels' | 'pipes2';
export const IDEAS: { id: IdeaId; name: string; says: string; cost: number; floor?: number }[] = [
  { id: 'shovels', name: 'Sharp shovels', says: 'Dig faster', cost: 2 },
  { id: 'pillows', name: 'Comfy pillows', says: 'Naps are quicker and cosier', cost: 2 },
  { id: 'barrows', name: 'Wheelbarrows', says: 'Everyone walks faster', cost: 3 },
  { id: 'glowshrooms', name: 'Glowshrooms', says: 'Mushrooms grow faster', cost: 3 },
  { id: 'socks', name: 'Warm socks', says: 'Stay cosy in winter', cost: 2 },
  { id: 'rafts', name: 'Bigger rafts', says: 'New friends arrive sooner', cost: 4 },
  // The second ring of the tree
  { id: 'springs', name: 'Bouncier caps', says: 'Boinging is even more fun', cost: 3, floor: 3 },
  { id: 'spores', name: 'Super spores', says: 'Giant mushrooms grow faster', cost: 3, floor: 3 },
  { id: 'towels', name: 'Fluffy towels', says: 'Baths cheer everyone up for longer', cost: 3, floor: 4 },
  { id: 'pipes2', name: 'Toasty pipes', says: 'Warm pipes reach further', cost: 3, floor: 4 },
];
export const ideasOpen = (s: HollowState) => IDEAS.filter((i) => !i.floor || floorOpen(s, i.floor));

export const TRADES: { give: Partial<Record<Res, number>>; get: Partial<Record<Res, number>> }[] = [
  { give: { gem: 1 }, get: { wood: 5 } },
  { give: { stone: 5 }, get: { food: 4 } },
  { give: { food: 4 }, get: { wood: 3 } },
  { give: { stone: 6 }, get: { gem: 1 } },
];

export type Feeling = 'happy' | 'hungry' | 'sleepy' | 'bored' | 'cold';
export type Job = 'dig' | 'build' | 'farm';
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'] as const;
/** One day is 2.5 minutes; a season is 3 days. */
export const DAY = 150;
export const SEASON_DAYS = 3;
/** Seconds for a sapling to become a tree, in any season. */
export const TREE_TIME = 120;
/** Seconds for a giant mushroom to grow. */
export const GIANT_TIME = 90;
/** Seconds before mud dries up by itself for a Little Keeper. */
export const MUD_DRIES = 30;

const NAMES = ['Pip', 'Clover', 'Tumble', 'Fern', 'Button', 'Juniper', 'Sprout', 'Cobble', 'Dot', 'Marble', 'Bean', 'Twig', 'Poppy', 'Rolo', 'Hazelnut', 'Moss', 'Sorrel', 'Biscuit'];
const HATS = ['#7BAE4E', '#E8A33D', '#E6A0C4', '#6C9BD2', '#C9A86A', '#B48CF2', '#F2729B', '#4CC9F0', '#E5484D'];

/** Little Keeper (Easy) has fewer tools and nothing to look after; Hollow Keeper has it all. */
export type Mode = 'little' | 'keeper';

type GoalTool = 'dig' | 'store' | 'farm' | 'build' | 'room' | 'look';
export interface Goal {
  id: string; text: string; tool: GoalTool; need: number; have(s: HollowState): number;
  /** When how many depends on the Hollow. */
  needs?(s: HollowState): number;
  /** How a Little Keeper hears it, where that's different. */
  little?: Partial<Pick<Goal, 'text' | 'tool' | 'need' | 'have'>>;
}
/**
 * Old Granite's goals. The first 10 teach the game one step at a time and end
 * in the Harvest Festival; the next 5 grow the Hollow and end in a Glow Party;
 * then each deeper floor has 5 of its own.
 */
export const GOALS: Goal[] = [
  { id: 'dig', text: 'Dig a home! Paint 6 tunnels with the shovel.', tool: 'dig', need: 6, have: (s) => s.stats.dug,
    little: { text: 'Dig a home! Tap the shovel, then the chalk.' } },
  { id: 'store', text: 'Paint a bigger store, and keep 6 stones in it.', tool: 'store', need: 6, have: (s) => s.inv.stone,
    // Stores look after themselves, so this one is just for watching
    little: { text: 'Watch the Pebblings fill the store!', tool: 'look', have: (s) => Math.min(6, Math.floor(s.goalT)) } },
  { id: 'farm', text: 'Plant 3 farm patches. Berries grow outside, mushrooms underground.', tool: 'farm', need: 3, have: (s) => [...s.farms.values()].filter((f) => f.stage > 0).length,
    little: { text: 'Plant some snacks! Tap Farm, then the chalk.' } },
  { id: 'harvest', text: 'Harvest 6 snacks.', tool: 'farm', need: 6, have: (s) => s.stats.harvested,
    little: { text: 'Plant more, and pick 6 snacks!' } },
  { id: 'beds', text: 'Build 3 cosy beds.', tool: 'build', need: 3, have: (s) => s.buildings.filter((b) => b.kind === 'bed' && b.built).length,
    little: { text: 'Everyone needs a bed! Tap Build, then a bed.' } },
  { id: 'room', text: 'Stamp a whole room with a template.', tool: 'room', need: 1, have: (s) => s.stats.stamped,
    little: { text: 'Make a whole bedroom! Tap Rooms, then the chalk.' } },
  { id: 'friend', text: 'A spare bed brings a new friend by raft. Welcome a 4th Pebbling!', tool: 'build', need: 4, have: (s) => s.pebblings.length,
    little: { text: 'A spare bed brings a new friend. Watch the river!' } },
  { id: 'caves', text: 'Dig down to the Crystal Caves and find a gem.', tool: 'dig', need: 1, have: (s) => (s.flags.caves ? Math.min(1, s.stats.gems) : 0),
    little: { text: 'Dig down to the sparkly caves! Find a gem.' } },
  { id: 'grubs', text: 'Gobblegrubs! Tap them to shoo them away, then build a door.', tool: 'build', need: 3, have: (s) => Math.min(2, s.stats.shooed) + (s.buildings.some((b) => b.kind === 'door' && b.built) ? 1 : 0),
    little: { text: 'Gobblegrubs! Tap them to shoo them. Then build a door.' } },
  { id: 'lake', text: 'Find Glowworm Lake and build a bridge to the Glow Stone.', tool: 'build', need: 1, have: (s) => (s.flags.crossed ? 1 : 0),
    little: { text: 'Find Glowworm Lake, and build a bridge across!' } },
  // After the Harvest Festival
  { id: 'kitchen', text: 'Stamp a Kitchen room. Cooked snacks fill everyone up for longer!', tool: 'room', need: 1, have: (s) => builtOf(s, 'kitchen').length,
    little: { text: 'Make a kitchen! Tap Rooms, then the chalk.' } },
  { id: 'stove', text: 'Winter gets chilly! Build a warm stove so nobody gets cold.', tool: 'build', need: 1, have: (s) => builtOf(s, 'stove').length,
    little: { text: 'Build a warm stove, to keep everyone cosy.' } },
  { id: 'gems', text: 'Dig out 5 gems. Look for the purple crystals in the caves.', tool: 'dig', need: 5, have: (s) => s.stats.gems,
    little: { text: 'Dig out 5 sparkly gems!' } },
  { id: 'play', text: 'Bored faces? Stamp a Playroom with a toy box.', tool: 'room', need: 1, have: (s) => builtOf(s, 'toybox').length,
    little: { text: 'Make a playroom, with a toy box!' } },
  { id: 'six', text: 'Build more beds, and welcome 6 Pebblings for the Glow Party!', tool: 'build', need: 6, have: (s) => s.pebblings.length,
    little: { text: 'Build more beds, and welcome 6 Pebblings!' } },
  // The Mushroom Forest
  { id: 'forest', text: 'Something is going boing, down below! Dig to the Mushroom Forest.', tool: 'dig', need: 1, have: (s) => (s.flags.mushrooms ? 1 : 0),
    little: { text: 'What goes boing, down below? Tap the shovel, then the chalk.' } },
  { id: 'giants', text: 'Plant 3 giant mushrooms in the Forest. They grow into bouncy caps!', tool: 'farm', need: 3, have: (s) => [...s.farms.values()].filter((f) => f.kind === 'giant' && f.stage > 0).length + builtOf(s, 'cap').length,
    little: { text: 'Plant 3 giant mushrooms! Tap Farm, then the chalk.' } },
  { id: 'boing', text: 'Watch for a bouncy cap, then tap it with Look. Boing! Do it 3 times.', tool: 'look', need: 3, have: (s) => s.stats.boings,
    little: { text: 'Wait for a bouncy cap, then tap it. Boing!' } },
  { id: 'lamps', text: 'Build 3 mushroom lamps, for a pink, glowy path.', tool: 'build', need: 3, have: (s) => builtOf(s, 'shroomlamp').length,
    little: { text: 'Build 3 pink mushroom lamps!' } },
  { id: 'eight', text: 'More beds, more friends! Welcome 8 Pebblings for Bounce Day.', tool: 'build', need: 8, have: (s) => s.pebblings.length,
    little: { text: 'Build more beds, and welcome 8 Pebblings!' } },
  // The Warm Rocks
  { id: 'warm', text: 'Someone is snoring under the Forest. Dig down to the Warm Rocks, and meet Toasty!', tool: 'dig', need: 1, have: (s) => (s.flags.toasty ? 1 : 0),
    little: { text: 'Who is snoring, down below? Dig down and see!' } },
  { id: 'pool', text: 'Build a warm pool by the Warm Rocks. It is two squares wide.', tool: 'build', need: 1, have: (s) => builtOf(s, 'pool').length,
    little: { text: 'Build a warm pool for splashing!' } },
  { id: 'pipes', text: 'Lay 3 warm pipes, joined on to the pool. They keep winter away!', tool: 'build', need: 3, have: (s) => warmPipes(s).length,
    little: { text: 'Build 3 warm pipes, up from the pool.' } },
  { id: 'cosy3', text: 'Make 3 rooms cosy, with 3 different things side by side in each.', tool: 'build', need: 3, have: (s) => cosyRooms(s).filter((r) => r.kinds.size >= 3).length,
    little: { text: 'Make 3 rooms really cosy!' } },
  { id: 'baths', text: 'Bath time! Everyone wants a splash in the pool.', tool: 'look', need: 1, needs: (s) => s.pebblings.length, have: (s) => s.pebblings.filter((p) => p.bathed).length,
    little: { text: 'Bath time! Watch everyone have a splash.' } },
  // The Deep Glow
  { id: 'deep', text: 'Shh. Someone very big is asleep, right at the bottom. Dig down to the Deep Glow, and find Lumen.', tool: 'dig', need: 1, have: (s) => (s.flags.deep ? 1 : 0),
    little: { text: 'Who is asleep, right at the bottom? Dig down and see!' } },
  { id: 'paths', text: 'Light 3 glow paths for Lumen. Three crystal lamps in a row make a path!', tool: 'build', need: 9, have: (s) => Math.min(9, glowPaths(s) * 3 + Math.min(2, builtOf(s, 'crystallamp').length % 3)),
    little: { text: 'Build crystal lamps, all in a row. They light the way!' } },
  { id: 'treasures5', text: 'Lumen loves old treasures. Find 5 of them, down in the three deep floors. Look for a twinkle!', tool: 'dig', need: 5, have: (s) => s.found.filter((id) => treasure(id).floor >= 3).length,
    little: { text: 'Dig up 5 buried treasures. Follow the chalk!' } },
  { id: 'happyhill', text: 'Lumen can feel when the whole hill is happy. Can everyone be happy at the same time?', tool: 'look', need: 1, needs: (s) => s.pebblings.length, have: (s) => s.pebblings.filter((p) => feeling(p) === 'happy').length,
    little: { text: 'Can everyone be happy, all at once?' } },
  { id: 'sing', text: 'It is time! Press the big Sing button, and we will sing to Lumen all together.', tool: 'look', need: 1, have: (s) => (s.flags.sung ? 1 : 0),
    little: { text: 'Press the big Sing button. Let us sing to Lumen!' } },
];
/** The goal to do now, in the words and rules for this play style. */
export function goalNow(s: HollowState): Goal | undefined {
  const g = GOALS[s.goal];
  if (!g) return undefined;
  const now = s.mode === 'little' && g.little ? { ...g, ...g.little } : g;
  return now.needs ? { ...now, need: now.needs(s) } : now;
}
/** The goal that ends in the Harvest Festival. */
export const FESTIVAL_GOAL = 10;
/** The goal that ends in the Glow Party. */
export const GLOW_GOAL = 15;

/** Goals come in chapters, and each chapter ends with a party. `friends` is how many Pebblings to hope for by then. */
export interface Chapter { id: string; name: string; floor: number; first: number; last: number; party: string; friends: number; coins: number }
export const CHAPTERS: Chapter[] = [
  { id: 'home', name: 'A Home in the Hill', floor: 0, first: 0, last: 6, party: 'Housewarming', friends: 4, coins: 15 },
  { id: 'caves', name: 'Sparkles Below', floor: 1, first: 7, last: 9, party: 'Harvest Festival', friends: 5, coins: 20 },
  { id: 'cosy', name: 'The Cosy Hollow', floor: 2, first: 10, last: 14, party: 'Glow Party', friends: 6, coins: 20 },
  { id: 'forest', name: 'Boing!', floor: 3, first: 15, last: 19, party: 'Bounce Day', friends: 8, coins: 25 },
  { id: 'warm', name: 'Toasty Toes', floor: 4, first: 20, last: 24, party: 'Splash Day', friends: 9, coins: 25 },
  { id: 'deep', name: 'Wake the Glow', floor: 5, first: 25, last: 29, party: 'The Deep Glow Party', friends: 10, coins: 40 },
];
/** Digs out the "not yet" layer above each deep floor whose chapter has begun. Safe to call again. */
export function openDeep(s: HollowState) {
  CHAPTERS.forEach((c) => {
    if (c.floor < 3 || s.goal < c.first) return;
    const f = FLOORS[c.floor];
    for (let x = 0; x < W; x++) if (s.grid[idx(x, f.top)] === 'bedrock') { s.grid[idx(x, f.top)] = UNDER_BEDROCK[f.id]!; s.dirty = true; }
  });
}
/** Which chapter a goal belongs to (past the end counts as the last). */
export const chapterOf = (goal: number): number => { const i = CHAPTERS.findIndex((c) => goal <= c.last); return i < 0 ? CHAPTERS.length - 1 : i; };
/** Has every goal in this chapter been done? */
export const chapterDone = (s: { goal: number }, chapter: number): boolean => s.goal > CHAPTERS[chapter].last;
/** One star for finishing, one if everyone is happy, one if the Hollow has grown enough. */
export const chapterStarsNow = (s: HollowState, chapter: number): number => 1 + (s.pebblings.every((p) => feeling(p) === 'happy') ? 1 : 0) + (s.pebblings.length >= CHAPTERS[chapter].friends ? 1 : 0);

/** Where each chapter's party is held. */
export const PARTY_AT: [number, number][] = [[9, 3], [14, 1], [21, 18], [7, 24], [19, 30], [13, 38]];
/** Hangs the bunting, sets the table: things that stay after the party. Safe to call again. */
export function partyThings(s: HollowState, chapter: number) {
  const has = (k: Decor, x: number, y: number) => s.buildings.some((b) => b.kind === k && b.x === x && b.y === y);
  const put = (k: Decor, x: number, y: number) => { if (!has(k, x, y)) s.buildings.push({ id: s.nextId++, kind: k, x, y, built: true, paid: true, progress: 1 }); };
  if (chapter === 0) put('bunting', 9, 3);
  if (chapter === 1 && !s.buildings.some((b) => b.kind === 'feast')) {
    // On the grass, in a gap between the farm patches
    const free = [14, 13, 15, 12, 16, 11, 17, 18, 19, 20, 21].find((x) => s.grid[idx(x, 1)] === 'air' && s.grid[idx(x, 2)] === 'grass' && !s.farms.has(idx(x, 1)) && !buildingAt(s, x, 1));
    if (free) put('feast', free, 1);
    put('lanterns', 14, 0);
  }
  if (chapter === 2) { put('lanterns', 19, 15); put('lanterns', 22, 15); }
  if (chapter === 3) put('lanterns', 7, 23);
  if (chapter === 4) put('lanterns', 19, 29);
  if (chapter === 5) { put('lanterns', 10, 36); put('lanterns', 17, 36); }
}

/** Walks everyone quickly to the party. True once they are all there. `now` brings anyone still on the way straight in. */
export function gather(s: HollowState, chapter: number, dt: number, now = false): boolean {
  const [px, py] = PARTY_AT[chapter];
  const spots = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6].map((dx) => [px + dx, py] as [number, number]).filter(([x, y]) => inside(x, y) && standing(s.grid, x, y) && !SOLID.has(s.grid[idx(x, y)]));
  let there = true;
  s.pebblings.forEach((p, i) => {
    p.asleep = false;
    if (p.task) { releaseAll(s, p.id); p.task = null; p.path = []; if (p.carry && p.carry !== 'mess') { s.inv[p.carry]++; } p.carry = null; }
    const [sx, ty] = spots[i % Math.max(1, spots.length)] ?? cell(p);
    // A second row squeezes in between the first
    const tx = i >= spots.length && spots.length ? sx - 0.45 : sx;
    if (!p.path.length && (Math.round(p.x) !== sx || Math.round(p.y) !== ty)) p.path = pathFrom(s.grid, s.walk, distances(s.grid, s.walk, ...cell(p)), sx, ty)?.slice(1) ?? [];
    else if (!p.path.length) { p.x = tx; p.y = ty; }
    let go = 8 * dt;
    while (p.path.length && go > 0) {
      const [nx, ny] = p.path[0], d = Math.hypot(nx - p.x, ny - p.y);
      if (d <= go) { p.x = nx; p.y = ny; p.path.shift(); go -= d; } else { p.x += ((nx - p.x) / d) * go; p.y += ((ny - p.y) / d) * go; go = 0; }
    }
    if (now) { p.path = []; p.x = tx; p.y = ty; }
    if (Math.abs(p.x - tx) + Math.abs(p.y - ty) > 0.01) there = false;
  });
  return there;
}

// ---------------------------------------------------------------- the state

export interface Pebbling {
  id: number; name: string; hat: string; fav: Job; snack: 'berries' | 'mushrooms';
  x: number; y: number; path: [number, number][]; task: Task | null;
  hunger: number; sleep: number; fun: number; cold: number;
  /** Has been in the warm pool. `boingT` is when they last bounced, and `tired` how many hard jobs since a bath (neither is saved). */
  bathed: boolean; boingT: number; tired: number;
  carry: Res | 'mess' | null; bed: number; asleep: boolean; sing: number; face: number;
}
/** A tree gives wood, not snacks, and grows back from a sapling every time. A giant mushroom gives snacks once, then stays as a bouncy cap. */
export type FarmKind = 'berries' | 'mushrooms' | 'tree' | 'giant';
const FARM_KINDS: FarmKind[] = ['berries', 'mushrooms', 'tree', 'giant'];
/** What the child picks to plant. */
export type Crop = 'snacks' | 'tree' | 'giant';
export interface Farm { kind: FarmKind; stage: 0 | 1 | 2; grow: number }
export interface Building { id: number; kind: BuildingKind; x: number; y: number; built: boolean; paid: boolean; progress: number }
/** `t` is how long some mud has been there (a Little Keeper's dries up by itself). */
export interface Item { id: number; kind: Res | 'mess'; x: number; y: number; t?: number }
export interface Grub { id: number; x: number; y: number; path: [number, number][]; state: 'in' | 'munch' | 'out'; t: number; munched: number }

export type TaskKind = 'dig' | 'build' | 'fetch' | 'plant' | 'harvest' | 'haul' | 'deliver' | 'tidy' | 'eat' | 'sleep' | 'play' | 'warm' | 'wander' | 'shoo' | 'bounce' | 'bathe';
export interface Task { kind: TaskKind; tx: number; ty: number; work: number; target: number }

export interface SimEvent { type: string; x?: number; y?: number; text?: string; n?: number }

export interface HollowState {
  seed: number;
  /** Set from the player's difficulty every time the Hollow opens. */
  mode: Mode;
  /** Seconds since this goal began (not saved). */
  goalT: number;
  grid: Cell[];
  marks: Set<number>;
  stores: Set<number>;
  tidy: Set<number>;
  farms: Map<number, Farm>;
  buildings: Building[];
  items: Item[];
  pebblings: Pebbling[];
  grubs: Grub[];
  inv: Record<Res, number>;
  time: number;
  nextId: number;
  goal: number;
  stats: { dug: number; harvested: number; gems: number; stamped: number; shooed: number; arrived: number; stoneStored: number; boings: number; paths: number };
  flags: { caves: boolean; lake: boolean; crossed: boolean; festival: boolean; party: boolean; mushrooms: boolean; warm: boolean; toasty: boolean; deep: boolean; sung: boolean };
  /** Where each treasure still lies hidden, and the ones found, in order. */
  treasureAt: Map<number, string>; found: string[];
  /** Today's wishes, the day they were last topped up, and a sticker for each kind granted. */
  wishes: { who: number; id: string; made: string }[]; wishDay: string; stickers: string[];
  ideas: IdeaId[];
  /** The best stars for each finished chapter (0 for one still to come). */
  chapterStars: number[];
  raftT: number; grubT: number; hazelUntil: number; season: number; rainUntil: number; day: number;
  /** Not saved: what happened this tick, for the screen. */
  events: SimEvent[];
  walk: Uint8Array;
  dirty: boolean;
  assignT: number;
  r: () => number;
}

function pebbling(s: HollowState, name: string, x: number, y: number, fav: Job, hat?: string): Pebbling {
  return {
    id: s.nextId++, name, hat: hat ?? HATS[s.pebblings.length % HATS.length], fav, snack: s.r() < 0.5 ? 'berries' : 'mushrooms',
    x, y, path: [], task: null, hunger: 0.1, sleep: 0.1, fun: 0.1, cold: 0, bathed: false, boingT: -99, tired: 0, carry: null, bed: -1, asleep: false, sing: 0, face: 0,
  };
}

export function newHollow(seed = (Math.random() * 2 ** 31) >>> 0, mode: Mode = 'keeper'): HollowState {
  const s: HollowState = {
    seed, mode, goalT: 0, grid: makeGrid(seed), marks: new Set(), stores: new Set([idx(10, 3), idx(11, 3)]), tidy: new Set(), farms: new Map(),
    buildings: [], items: [], pebblings: [], grubs: [], inv: { food: 8, wood: 6, stone: 2, gem: 0 },
    time: DAY * 0.05, nextId: 1, goal: 0,
    stats: { dug: 0, harvested: 0, gems: 0, stamped: 0, shooed: 0, arrived: 0, stoneStored: 0, boings: 0, paths: 0 },
    flags: { caves: false, lake: false, crossed: false, festival: false, party: false, mushrooms: false, warm: false, toasty: false, deep: false, sung: false }, treasureAt: new Map(), found: [], wishes: [], wishDay: '', stickers: [], ideas: [], chapterStars: CHAPTERS.map(() => 0),
    raftT: 20, grubT: 60, hazelUntil: 0, season: 0, rainUntil: 0, day: 0,
    events: [], walk: new Uint8Array(0), dirty: true, assignT: 0, r: rng(seed ^ 0x5eed),
  };
  s.pebblings.push(pebbling(s, 'Flint', 8, 3, 'dig', '#7BAE4E'));
  s.pebblings.push(pebbling(s, 'Mossy', 9, 3, 'farm', '#E6A0C4'));
  s.pebblings.push(pebbling(s, 'Nugget', 10, 3, 'build', '#C9A86A'));
  s.pebblings[1].snack = 'berries';
  s.treasureAt = hideTreasures(seed, s.grid);
  refresh(s);
  return s;
}

export function refresh(s: HollowState) {
  if (!s.dirty) return;
  s.walk = walkMap(s.grid);
  s.dirty = false;
}
/** Nobody is ever left stuck: anyone who can't stand where they are is home again in the first room. */
function helpHome(s: HollowState) {
  for (const p of s.pebblings) {
    if (s.walk[idx(...cell(p))]) continue;
    const near = [PLACES.door, [PLACES.door[0], 3], [8, 3], [10, 3]].find(([x, y]) => s.walk[idx(x, y)]) ?? PLACES.dock;
    p.x = near[0]; p.y = near[1]; p.path = []; p.task = null;
    releaseAll(s, p.id);
  }
}

// ---------------------------------------------------------------- saving

export interface HollowSave {
  /** 1 was the hill of three floors, 21 rows tall; 2 has six. */
  v: 1 | 2; seed: number; mode?: Mode; grid: string; marks: number[]; stores: number[]; tidy: number[]; farms: [number, Farm][];
  buildings: Building[]; items: Item[]; pebblings: (Pick<Pebbling, 'id' | 'name' | 'hat' | 'fav' | 'snack' | 'x' | 'y' | 'hunger' | 'sleep' | 'fun' | 'cold'> & { bathed?: boolean })[];
  inv: Record<Res, number>; time: number; nextId: number; goal: number; stats: HollowState['stats']; flags: HollowState['flags']; ideas: IdeaId[];
  raftT: number; grubT: number; hazelUntil: number; season: number; day: number; chapterStars?: number[];
  treasureAt?: [number, string][]; found?: string[]; wishes?: HollowState['wishes']; wishDay?: string; stickers?: string[];
}

export function saveHollow(s: HollowState): HollowSave {
  return {
    v: 2, seed: s.seed, mode: s.mode, grid: encodeGrid(s.grid), marks: [...s.marks], stores: [...s.stores], tidy: [...s.tidy], farms: [...s.farms.entries()],
    buildings: s.buildings.map((b) => ({ ...b })), items: s.items.map((i) => ({ ...i })),
    pebblings: s.pebblings.map((p) => ({ id: p.id, name: p.name, hat: p.hat, fav: p.fav, snack: p.snack, x: Math.round(p.x), y: Math.round(p.y), hunger: p.hunger, sleep: p.sleep, fun: p.fun, cold: p.cold, ...(p.bathed ? { bathed: true } : {}) })),
    inv: { ...s.inv }, time: s.time, nextId: s.nextId, goal: s.goal, stats: { ...s.stats }, flags: { ...s.flags }, ideas: [...s.ideas],
    raftT: s.raftT, grubT: s.grubT, hazelUntil: s.hazelUntil, season: s.season, day: s.day, chapterStars: [...s.chapterStars],
    treasureAt: [...s.treasureAt], found: [...s.found], wishes: s.wishes.map((w) => ({ ...w })), wishDay: s.wishDay, stickers: [...s.stickers],
  };
}

/** Loads a save, mending anything broken; a missing or broken hill starts fresh. The play style comes from the player's difficulty. */
export function loadHollow(raw: unknown, mode?: Mode): HollowState {
  const d = raw as Partial<HollowSave> | null;
  const style: Mode = mode ?? (d?.mode === 'little' ? 'little' : 'keeper');
  if (!d || (d.v !== 1 && d.v !== 2) || typeof d.seed !== 'number') return newHollow(undefined, style);
  // An older hill keeps every cell, and the deep floors are added underneath
  const top = d.v === 1 ? decodeGrid(d.grid ?? '', OLD_H) : null;
  const grid = top ? [...top, ...makeGrid(d.seed).slice(OLD_H * W)] : decodeGrid(d.grid ?? '');
  if (!grid) return newHollow(d.seed, style);
  const s = newHollow(d.seed, style);
  const okCell = (i: unknown): i is number => typeof i === 'number' && i >= 0 && i < W * H;
  const num = (v: unknown, def = 0) => (typeof v === 'number' && isFinite(v) ? v : def);
  s.grid = grid;
  s.marks = new Set((d.marks ?? []).filter(okCell));
  s.stores = new Set((d.stores ?? []).filter(okCell));
  s.tidy = new Set((d.tidy ?? []).filter(okCell));
  s.farms = new Map((d.farms ?? []).filter(([i, f]) => okCell(i) && f && FARM_KINDS.includes(f.kind)));
  s.buildings = (d.buildings ?? []).filter((b) => b && INFO.has(b.kind) && inside(b.x, b.y)).map((b) => ({ ...b, progress: num(b.progress) }));
  s.items = (d.items ?? []).filter((i) => i && inside(i.x, i.y));
  // Older saves kept broom marks on clean floor for ever
  for (const i of [...s.tidy]) if (!messAt(s, i % W, (i / W) | 0)) s.tidy.delete(i);
  for (const k of RES) s.inv[k] = Math.max(0, Math.floor(num(d.inv?.[k], s.inv[k])));
  s.time = num(d.time, s.time); s.nextId = Math.max(num(d.nextId, 1), 1); s.goal = Math.min(GOALS.length, Math.max(0, Math.floor(num(d.goal))));
  s.stats = { ...s.stats, ...(d.stats ?? {}) };
  s.flags = { ...s.flags, ...(d.flags ?? {}) };
  s.ideas = (d.ideas ?? []).filter((i) => IDEAS.some((x) => x.id === i));
  // Chapters finished before stars were kept get one each, and their party things
  s.chapterStars = CHAPTERS.map((c, i) => Math.max(s.goal > c.last ? 1 : 0, Math.min(3, Math.floor(num(d.chapterStars?.[i])))));
  CHAPTERS.forEach((c, i) => { if (s.goal > c.last) partyThings(s, i); });
  openDeep(s);
  s.raftT = num(d.raftT, 20); s.grubT = num(d.grubT, 60); s.hazelUntil = num(d.hazelUntil); s.season = num(d.season); s.day = num(d.day);
  const peb = (d.pebblings ?? []).filter((p) => p && typeof p.name === 'string' && inside(p.x, p.y));
  if (peb.length) {
    s.pebblings = peb.map((p) => ({
      ...pebbling(s, p.name, p.x, p.y, p.fav === 'dig' || p.fav === 'build' || p.fav === 'farm' ? p.fav : 'dig', p.hat),
      id: p.id, snack: p.snack === 'mushrooms' ? 'mushrooms' : 'berries', hunger: num(p.hunger), sleep: num(p.sleep), fun: num(p.fun), cold: num(p.cold), bathed: !!p.bathed,
    }));
  }
  for (const p of s.pebblings) p.id = Math.max(p.id, 1);
  s.nextId = Math.max(s.nextId, ...s.pebblings.map((p) => p.id + 1), ...s.buildings.map((b) => b.id + 1), ...s.items.map((i) => i.id + 1));
  // Treasures: hidden afresh (never where it's already dug) for any the save doesn't know about
  s.found = [...new Set(d.found ?? [])].filter((id) => TREASURES.some((t) => t.id === id));
  const kept = (d.treasureAt ?? []).filter(([i, id]) => okCell(i) && DIGGABLE.has(s.grid[i]) && TREASURES.some((t) => t.id === id) && !s.found.includes(id));
  s.treasureAt = hideTreasures(s.seed, s.grid, [...s.found, ...kept.map(([, id]) => id)]);
  for (const [i, id] of kept) s.treasureAt.set(i, id);
  s.stickers = [...new Set(d.stickers ?? [])].filter((id) => WISHES.some((w) => w.id === id));
  s.wishes = (d.wishes ?? []).filter((w) => w && wish(w.id) && s.pebblings.some((p) => p.id === w.who));
  s.wishDay = typeof d.wishDay === 'string' ? d.wishDay : '';
  s.dirty = true;
  refresh(s);
  // Anyone stuck somewhere they can't stand goes back to the first room
  for (const p of s.pebblings) if (!s.walk[idx(p.x, p.y)]) { p.x = 9; p.y = 3; }
  return s;
}

// ---------------------------------------------------------------- helpers

export const isNight = (s: HollowState) => (s.time % DAY) / DAY > 0.72;
export const seasonOf = (s: HollowState) => Math.floor(s.time / (DAY * SEASON_DAYS)) % 4;
export const winter = (s: HollowState) => seasonOf(s) === 3;
export const has = (s: HollowState, id: IdeaId) => s.ideas.includes(id);
const cell = (p: { x: number; y: number }) => [Math.round(p.x), Math.round(p.y)] as [number, number];

export function feeling(p: Pebbling): Feeling {
  if (p.hunger > 0.7) return 'hungry';
  if (p.sleep > 0.75) return 'sleepy';
  if (p.cold > 0.6) return 'cold';
  if (p.fun > 0.75) return 'bored';
  return 'happy';
}

export function canAfford(s: HollowState, cost: Partial<Record<Res, number>>): boolean {
  return (Object.entries(cost) as [Res, number][]).every(([k, n]) => s.inv[k] >= n);
}
function pay(s: HollowState, cost: Partial<Record<Res, number>>) { for (const [k, n] of Object.entries(cost) as [Res, number][]) s.inv[k] -= n; }
function give(s: HollowState, got: Partial<Record<Res, number>>) { for (const [k, n] of Object.entries(got) as [Res, number][]) s.inv[k] += n; }

export const wideOf = (k: BuildingKind) => building(k).wide ?? 1;
/** What stands on this cell. A wide thing is on all of its cells. */
export const buildingAt = (s: HollowState, x: number, y: number) => s.buildings.find((b) => b.y === y && x >= b.x && x < b.x + wideOf(b.kind) && !HANGS.has(b.kind));
const pipeAt = (s: HollowState, x: number, y: number) => s.buildings.find((b) => b.kind === 'pipe' && b.x === x && b.y === y);
export const builtOf = (s: HollowState, k: BuildingKind) => s.buildings.filter((b) => b.built && b.kind === k);
/** Store cells that are dug out and ready. */
export const readyStores = (s: HollowState) => [...s.stores].filter((i) => standing(s.grid, i % W, (i / W) | 0) && s.grid[i] !== 'air');
export const STORE_PER_CELL = 20;
/** Room for more finds. A Little Keeper never has to think about it. */
export const storeRoom = (s: HollowState) => (s.mode === 'little' ? 999 : readyStores(s).length * STORE_PER_CELL - (s.inv.food + s.inv.wood + s.inv.stone + s.inv.gem));
const flat = (s: HollowState, x: number, y: number) => standing(s.grid, x, y) && s.grid[idx(x, y)] === 'open' && !(x === PLACES.toasty[0] && y === PLACES.toasty[1]);

/** Pipes joined on to a pool, however long the way round. */
export function warmPipes(s: HollowState): Building[] {
  const pipes = builtOf(s, 'pipe'), warm: Building[] = [];
  const edge = builtOf(s, 'pool').flatMap((b) => [[b.x, b.y], [b.x + 1, b.y]]);
  while (edge.length) {
    const [x, y] = edge.pop()!;
    for (const p of pipes) if (Math.abs(p.x - x) + Math.abs(p.y - y) <= 1 && !warm.includes(p)) { warm.push(p); edge.push([p.x, p.y]); }
  }
  return warm;
}
/** Kept cosy by a stove on this floor, or by a warm pipe close by. */
function warmPlace(s: HollowState, x: number, y: number, pipes: Building[]): boolean {
  const near = has(s, 'pipes2') ? 3 : 2;
  return builtOf(s, 'stove').some((b) => Math.abs(b.x - x) + Math.abs(b.y - y) <= 6 && floorOf(b.y) === floorOf(Math.round(y)))
    || pipes.some((b) => Math.abs(b.x - x) <= near && Math.abs(b.y - y) <= near);
}

/** Lots of three crystal lamps, side by side. Six in a row are two paths. */
export function glowPaths(s: HollowState): number {
  const on = new Set(builtOf(s, 'crystallamp').map((b) => idx(b.x, b.y)));
  let n = 0;
  for (let y = 0; y < H; y++) for (let x = 0, run = 0; x < W; x++) { run = on.has(idx(x, y)) ? run + 1 : 0; if (run === 3) { n++; run = 0; } }
  return n;
}
/** How brightly Lumen glows in its sleep, 0 to 5. */
export const lumenGlow = (s: HollowState): number => (s.flags.sung ? 5 : Math.min(3, glowPaths(s)) + (s.goal > 27 ? 1 : 0) + (s.goal > 28 ? 1 : 0));
/** The big Sing button. */
export function sing(s: HollowState): boolean {
  if (goalNow(s)?.id !== 'sing' || s.flags.sung) return false;
  s.flags.sung = true;
  return true;
}

const COSY: ReadonlySet<BuildingKind> = new Set(['bed', 'lamp', 'table', 'rug', 'kitchen', 'stove', 'toybox', 'shroomlamp', 'crystallamp', 'findshelf']);
export interface CosyRoom { y: number; from: number; to: number; kinds: Set<BuildingKind> }
/** Furniture standing close together along one floor makes a room. */
export function cosyRooms(s: HollowState): CosyRoom[] {
  const rooms: CosyRoom[] = [];
  for (const b of s.buildings.filter((q) => q.built && COSY.has(q.kind)).sort((a, q) => a.y - q.y || a.x - q.x)) {
    const r = rooms[rooms.length - 1];
    const joined = r && r.y === b.y && b.x - r.to <= 2 && r.kinds.size < 3 && !SOLID.has(s.grid[idx(b.x - 1, b.y)]);
    if (joined) { r.to = b.x; r.kinds.add(b.kind); } else rooms.push({ y: b.y, from: b.x, to: b.x, kinds: new Set([b.kind]) });
  }
  return rooms;
}

// ---------------------------------------------------------------- what the child paints

/** Something sits on top of this cell (furniture, a store or a farm), so digging it would leave it hanging. */
export function holdsUp(s: HollowState, x: number, y: number): boolean {
  if (!inside(x, y - 1)) return false;
  const above = idx(x, y - 1);
  return !!buildingAt(s, x, y - 1) || s.stores.has(above) || s.farms.has(above);
}

export function paintDig(s: HollowState, x: number, y: number, on: boolean): boolean {
  if (!inside(x, y) || !DIGGABLE.has(s.grid[idx(x, y)])) return false;
  if (on && holdsUp(s, x, y) && !s.marks.has(idx(x, y - 1))) return false;
  if (on) s.marks.add(idx(x, y)); else s.marks.delete(idx(x, y));
  return true;
}

export function paintStore(s: HollowState, x: number, y: number, on: boolean): boolean {
  if (!inside(x, y)) return false;
  const i = idx(x, y);
  if (!on) return s.stores.delete(i);
  if (!flat(s, x, y) || buildingAt(s, x, y) || s.farms.has(i)) return false;
  s.stores.add(i);
  return true;
}

/** Snacks (berries outside, mushrooms underground), or acorns, which only grow outside. */
export function paintFarm(s: HollowState, x: number, y: number, on: boolean, crop: Crop = 'snacks'): boolean {
  if (!inside(x, y)) return false;
  const i = idx(x, y);
  if (!on) return s.farms.delete(i);
  if (s.farms.has(i) || buildingAt(s, x, y) || s.stores.has(i) || !standing(s.grid, x, y)) return false;
  const c = s.grid[i];
  if (c === 'air' && crop !== 'giant' && s.grid[idx(x, y + 1)] === 'grass') { s.farms.set(i, { kind: crop === 'tree' ? 'tree' : 'berries', stage: 0, grow: 0 }); return true; }
  if (c === 'open' && crop === 'giant' && floorOf(y) === 3) { s.farms.set(i, { kind: 'giant', stage: 0, grow: 0 }); return true; }
  if (c === 'air' || crop === 'giant') return false;
  if (c === 'open' && crop === 'snacks') { s.farms.set(i, { kind: 'mushrooms', stage: 0, grow: 0 }); return true; }
  return false;
}

/** Is there any soil left that a Pebbling could stand beside and dig? Soil hides roots. */
export function soilInReach(s: HollowState): boolean {
  refresh(s);
  const [x, y] = PLACES.door;
  const d = distances(s.grid, s.walk, x, y);
  return s.grid.some((c, i) => c === 'soil' && digSpots(s.grid, s.walk, i % W, (i / W) | 0).some(([sx, sy]) => d[idx(sx, sy)] >= 0));
}

/** Where a building can go (template sites may wait for digging first). */
export function canPlace(s: HollowState, kind: BuildingKind, x: number, y: number, planned = false): boolean {
  if (!inside(x, y)) return false;
  // Pipes run along the back wall, behind everything
  if (kind === 'pipe') return s.grid[idx(x, y)] === 'open' && !pipeAt(s, x, y);
  const { only, floor } = building(kind);
  if (only && floorOf(y) !== floor) return false;
  for (let k = wideOf(kind) - 1; k > 0; k--) if (!canPlaceAt(s, kind, x + k, y, planned)) return false;
  return canPlaceAt(s, kind, x, y, planned);
}
function canPlaceAt(s: HollowState, kind: BuildingKind, x: number, y: number, planned: boolean): boolean {
  if (!inside(x, y) || buildingAt(s, x, y)) return false;
  const i = idx(x, y);
  if (kind === 'bridge') return s.grid[i] === 'water' && y === PLACES.lakeRow;
  if (s.farms.has(i) || s.stores.has(i)) return false;
  // Its floor is about to be dug away
  if (y < H - 1 && s.marks.has(idx(x, y + 1))) return false;
  if (planned) return DIGGABLE.has(s.grid[i]) || flat(s, x, y);
  return flat(s, x, y);
}

export function placeBuilding(s: HollowState, kind: BuildingKind, x: number, y: number, planned = false): Building | null {
  if (!canPlace(s, kind, x, y, planned)) return null;
  const b: Building = { id: s.nextId++, kind, x, y, built: false, paid: false, progress: 0 };
  s.buildings.push(b);
  if (DIGGABLE.has(s.grid[idx(x, y)])) s.marks.add(idx(x, y));
  return b;
}

const messAt = (s: HollowState, x: number, y: number) => s.items.some((i) => i.kind === 'mess' && i.x === x && i.y === y);

/** The broom: sweeps away plans at a cell, and asks Pebblings to clean up mess there. */
export function paintTidy(s: HollowState, x: number, y: number): string | null {
  if (!inside(x, y)) return null;
  const i = idx(x, y);
  const here = buildingAt(s, x, y), pipe = pipeAt(s, x, y);
  const site = here && !here.built ? here : pipe && !pipe.built ? pipe : undefined;
  if (site) { if (site.paid) give(s, building(site.kind).cost); s.buildings.splice(s.buildings.indexOf(site), 1); release(s, 'build', site.id); return 'site'; }
  if (s.marks.delete(i)) { release(s, 'dig', i); return 'dig'; }
  if (s.farms.has(i) && s.farms.get(i)!.stage === 0) { s.farms.delete(i); return 'farm'; }
  if (!messAt(s, x, y)) return null;
  s.tidy.add(i);
  return 'tidy';
}

export function canStamp(s: HollowState, id: TemplateId, x: number, y: number): boolean {
  const t = TEMPLATES.find((q) => q.id === id)!;
  for (let dy = 0; dy < t.h; dy++) for (let dx = 0; dx < t.w; dx++) {
    const cx = x + dx, cy = y - dy;
    if (!inside(cx, cy) || cy < 3) return false;
    const c = s.grid[idx(cx, cy)];
    if (!(DIGGABLE.has(c) || c === 'open')) return false;
    if (dy === t.h - 1 && DIGGABLE.has(c) && holdsUp(s, cx, cy)) return false;
    if (dy === 0 && inside(cx, cy + 1) && s.marks.has(idx(cx, cy + 1))) return false;
  }
  return true;
}

/** Stamps a whole room: x, y is the bottom-left cell (the floor row). */
export function stamp(s: HollowState, id: TemplateId, x: number, y: number): boolean {
  if (!canStamp(s, id, x, y)) return false;
  const t = TEMPLATES.find((q) => q.id === id)!;
  for (let dy = 0; dy < t.h; dy++) for (let dx = 0; dx < t.w; dx++) paintDig(s, x + dx, y - dy, true);
  for (const [k, dx] of t.build) placeBuilding(s, k, x + dx, y, true);
  for (const dx of t.store ?? []) s.stores.add(idx(x + dx, y));
  for (const dx of t.farm ?? []) if (!buildingAt(s, x + dx, y)) s.farms.set(idx(x + dx, y), { kind: 'mushrooms', stage: 0, grow: 0 });
  s.stats.stamped++;
  s.events.push({ type: 'stamp', x, y, text: t.name });
  return true;
}

export function buyIdea(s: HollowState, id: IdeaId): boolean {
  const idea = IDEAS.find((i) => i.id === id)!;
  if (has(s, id) || s.inv.gem < idea.cost) return false;
  s.inv.gem -= idea.cost;
  s.ideas.push(id);
  return true;
}

export const hazelHere = (s: HollowState) => s.time < s.hazelUntil;
export function trade(s: HollowState, i: number): boolean {
  const t = TRADES[i];
  if (!t || !hazelHere(s) || !canAfford(s, t.give)) return false;
  pay(s, t.give); give(s, t.get);
  return true;
}

/** Tap a bouncy cap: boing! Anyone close by has a go. */
export function boing(s: HollowState, x: number, y: number): boolean {
  const b = buildingAt(s, x, y);
  if (b?.kind !== 'cap' || !b.built) return false;
  s.stats.boings++;
  s.events.push({ type: 'boing', x: b.x, y: b.y });
  for (const p of s.pebblings) {
    if (p.asleep || Math.abs(p.x - b.x) + Math.abs(p.y - b.y) > 2.5 || (p.task && !['wander', 'play', 'bounce'].includes(p.task.kind))) continue;
    if (Math.round(p.y) === b.y) setTask(s, p, 'bounce', b.x, b.y, b.id);
  }
  return true;
}
/** Tap Toasty, or walk up to him. */
export function meetToasty(s: HollowState) {
  if (s.flags.toasty || !s.flags.warm) return;
  s.flags.toasty = true;
  s.events.push({ type: 'toasty', x: PLACES.toasty[0], y: PLACES.toasty[1] });
}

/** Tap a Gobblegrub: off it scuttles, empty-handed. */
export function shooAt(s: HollowState, x: number, y: number, reach = 1.2): boolean {
  const g = s.grubs.find((q) => q.state !== 'out' && Math.hypot(q.x - x, q.y - y) <= reach);
  if (!g) return false;
  shoo(s, g);
  return true;
}
function shoo(s: HollowState, g: Grub) {
  if (g.state === 'out') return;
  g.state = 'out';
  g.path = [];
  s.stats.shooed++;
  s.events.push({ type: 'shoo', x: g.x, y: g.y });
}

// ---------------------------------------------------------------- jobs

const claims = new WeakMap<HollowState, Map<string, number>>();
function claimMap(s: HollowState) { let m = claims.get(s); if (!m) { m = new Map(); claims.set(s, m); } return m; }
const claimed = (s: HollowState, kind: string, id: number) => claimMap(s).has(`${kind}:${id}`);
function claim(s: HollowState, kind: string, id: number, pid: number) { claimMap(s).set(`${kind}:${id}`, pid); }
function release(s: HollowState, kind: string, id: number) { claimMap(s).delete(`${kind}:${id}`); }
function releaseAll(s: HollowState, pid: number) { const m = claimMap(s); for (const [k, v] of [...m]) if (v === pid && !k.startsWith('bed:')) m.delete(k); }

function speedOf(s: HollowState, p: Pebbling) {
  return (feeling(p) === 'happy' ? 1.15 : p.hunger > 0.9 ? 0.75 : 1) * (has(s, 'barrows') ? 1.25 : 1);
}

function workTime(s: HollowState, p: Pebbling, kind: TaskKind, target: number): number {
  const fav = (kind === 'dig' && p.fav === 'dig') || (kind === 'build' && p.fav === 'build') || ((kind === 'plant' || kind === 'harvest') && p.fav === 'farm');
  const happy = feeling(p) === 'happy' ? 0.8 : 1;
  let base = 1;
  switch (kind) {
    case 'dig': { const c = s.grid[target]; base = c === 'soil' || c === 'grass' || c === 'cap' ? (floorOf((target / W) | 0) === 3 ? 1.8 : 2.4) : 4.2; if (has(s, 'shovels')) base *= 0.65; break; }
    case 'build': base = 3.4; break;
    case 'plant': case 'harvest': base = 1.6; break;
    case 'tidy': base = 1.2; break;
    case 'eat': base = 2; break;
    case 'play': base = 3; break;
    case 'warm': base = 2.5; break;
    case 'bounce': return 2;
    case 'bathe': return 4;
    case 'haul': case 'deliver': case 'fetch': base = 0.3; break;
    default: base = 0.2;
  }
  return base * happy * (fav ? 0.7 : 1);
}

function setTask(s: HollowState, p: Pebbling, kind: TaskKind, tx: number, ty: number, target: number, d?: Int16Array): boolean {
  const dist = d ?? distances(s.grid, s.walk, ...cell(p));
  const path = pathFrom(s.grid, s.walk, dist, tx, ty);
  if (!path) return false;
  p.path = path.slice(1);
  p.task = { kind, tx, ty, work: workTime(s, p, kind, target), target };
  return true;
}

function nearestStore(s: HollowState, d: Int16Array): number | null {
  let best: number | null = null, bd = 1e9;
  for (const i of readyStores(s)) if (d[i] >= 0 && d[i] < bd) { bd = d[i]; best = i; }
  return best;
}

/** Pick the best thing for an idle Pebbling to do: feelings first, then a job (favourites first, then nearest). */
function choose(s: HollowState, p: Pebbling) {
  const [px, py] = cell(p);
  const d = distances(s.grid, s.walk, px, py);
  const night = isNight(s);
  // Bedtime
  if ((night && p.sleep > 0.3) || p.sleep > 0.8) {
    let bed = s.buildings.find((b) => b.id === p.bed && b.built);
    if (!bed) {
      bed = builtOf(s, 'bed').find((b) => !claimed(s, 'bed', b.id) && d[idx(b.x, b.y)] >= 0);
      if (bed) { p.bed = bed.id; claim(s, 'bed', bed.id, p.id); }
    }
    if (bed && setTask(s, p, 'sleep', bed.x, bed.y, bed.id, d)) return;
    p.task = { kind: 'sleep', tx: px, ty: py, work: 0, target: -1 }; p.path = [];
    return;
  }
  // Snack time
  if (p.hunger > 0.65 && s.inv.food > 0) {
    const tables = builtOf(s, 'table').filter((b) => d[idx(b.x, b.y)] >= 0).sort((a, b) => d[idx(a.x, a.y)] - d[idx(b.x, b.y)]);
    const at = tables[0] ? idx(tables[0].x, tables[0].y) : nearestStore(s, d);
    if (at !== null && at !== undefined && setTask(s, p, 'eat', at % W, (at / W) | 0, tables[0] ? 1 : 0, d)) return;
    // No table or store to go to: a snack from the pocket
    if (s.mode === 'little' && setTask(s, p, 'eat', px, py, 0, d)) return;
  }
  if (p.hunger > 0.65 && s.inv.food <= 0) {
    const snack = s.items.filter((it) => it.kind === 'food' && !claimed(s, 'item', it.id) && d[idx(it.x, it.y)] >= 0).sort((a, b) => d[idx(a.x, a.y)] - d[idx(b.x, b.y)])[0];
    if (snack && setTask(s, p, 'eat', snack.x, snack.y, -2 - snack.id, d)) { claim(s, 'item', snack.id, p.id); return; }
  }
  // Bath time: when bored, after hard work, or because it's everyone's turn
  if (p.fun > 0.5 || p.tired >= 6 || (goalNow(s)?.id === 'baths' && !p.bathed)) {
    const pool = builtOf(s, 'pool').find((b) => d[idx(b.x, b.y)] >= 0);
    if (pool && setTask(s, p, 'bathe', pool.x + (p.id % 2), pool.y, pool.id, d)) return;
  }
  // Too chilly
  if (p.cold > 0.6) {
    const stove = builtOf(s, 'stove').filter((b) => d[idx(b.x, b.y)] >= 0).sort((a, b) => d[idx(a.x, a.y)] - d[idx(b.x, b.y)])[0];
    if (stove && setTask(s, p, 'warm', stove.x, stove.y, stove.id, d)) return;
  }
  // Playtime
  if (p.fun > 0.75) {
    const toy = builtOf(s, 'toybox').filter((b) => d[idx(b.x, b.y)] >= 0).sort((a, b) => d[idx(a.x, a.y)] - d[idx(b.x, b.y)])[0];
    if (toy && setTask(s, p, 'play', toy.x, toy.y, toy.id, d)) return;
    if (wander(s, p, d, 'play')) return;
  }
  // Someone always wants to go and see the Glow Stone once it can be reached
  const [gx, gy] = PLACES.glowVisit;
  if (!s.flags.crossed && s.flags.lake && d[idx(gx, gy)] >= 0 && !s.pebblings.some((q) => q.task?.kind === 'wander' && q.task.tx === gx && q.task.ty === gy)) {
    if (setTask(s, p, 'wander', gx, gy, -1, d)) return;
  }
  const [tx, ty] = PLACES.toasty;
  if (s.flags.warm && !s.flags.toasty && d[idx(tx - 1, ty)] >= 0 && !s.pebblings.some((q) => q.task?.kind === 'wander' && q.task.tx === tx - 1 && q.task.ty === ty)) {
    if (setTask(s, p, 'wander', tx - 1, ty, -1, d)) return;
  }
  // Work
  let best: { kind: TaskKind; x: number; y: number; target: number; score: number } | null = null;
  const consider = (kind: TaskKind, x: number, y: number, target: number, fav: boolean, bonus = 0) => {
    const dd = d[idx(x, y)];
    if (dd < 0) return;
    const score = dd - (fav ? 8 : 0) - bonus;
    if (!best || score < best.score) best = { kind, x, y, target, score };
  };
  for (const g of s.grubs) {
    if (g.state === 'out' || !builtOf(s, 'broom').length || claimed(s, 'shoo', g.id)) continue;
    const [gx, gy] = cell(g);
    consider('shoo', gx, gy, g.id, false, 20);
  }
  // What the child asked for comes before tidying up and picking snacks, however far away it is
  for (const i of s.marks) {
    if (claimed(s, 'dig', i)) continue;
    const x = i % W, y = (i / W) | 0;
    for (const [sx, sy] of digSpots(s.grid, s.walk, x, y)) consider('dig', sx, sy, i, p.fav === 'dig', 12);
  }
  for (const b of s.buildings) {
    if (b.built || claimed(s, 'build', b.id)) continue;
    const ready = b.kind === 'bridge' ? s.grid[idx(b.x, b.y)] === 'water' : b.kind === 'pipe' ? true : flat(s, b.x, b.y);
    if (!ready || (!b.paid && !canAfford(s, building(b.kind).cost))) continue;
    if (b.kind === 'bridge') { for (const [sx, sy] of digSpots(s.grid, s.walk, b.x, b.y)) consider('build', sx, sy, b.id, p.fav === 'build', 24); }
    else consider('build', b.x, b.y, b.id, p.fav === 'build', 24);
  }
  const loose = (k: Res) => s.items.filter((it) => it.kind === k).length;
  const looseFood = loose('food'), looseWood = loose('wood');
  for (const [i, f] of s.farms) {
    if (claimed(s, 'farm', i) || f.stage === 1) continue;
    const x = i % W, y = (i / W) | 0;
    if (!standing(s.grid, x, y)) continue;
    if (f.stage === 0 && f.kind === 'berries' && winter(s)) continue;
    // Trees wait, full grown, until wood is wanted
    if (f.stage === 2 && f.kind === 'giant') { /* always worth picking: it leaves a bouncy cap */ } else if (f.stage === 2 && f.kind === 'tree') { if (looseWood > 4 || s.inv.wood >= 24) continue; } else if (f.stage === 2 && (looseFood > 4 || s.inv.food >= 6 * s.pebblings.length + 6)) continue;
    consider(f.stage === 0 ? 'plant' : 'harvest', x, y, i, p.fav === 'farm', f.stage === 2 ? 3 : 0);
  }
  const room = storeRoom(s);
  for (const it of s.items) {
    if (claimed(s, 'item', it.id)) continue;
    if (it.kind === 'mess') { if (s.tidy.has(idx(it.x, it.y))) consider('tidy', it.x, it.y, it.id, false, 2); continue; }
    if (room > 0) consider('haul', it.x, it.y, it.id, false);
  }
  if (best) {
    const b = best as { kind: TaskKind; x: number; y: number; target: number };
    if (setTask(s, p, b.kind, b.x, b.y, b.target, d)) {
      claim(s, b.kind === 'dig' ? 'dig' : b.kind === 'build' ? 'build' : b.kind === 'plant' || b.kind === 'harvest' ? 'farm' : b.kind === 'shoo' ? 'shoo' : 'item', b.target, p.id);
      // Builders fetch the materials from the store first
      if (b.kind === 'build') {
        const site = s.buildings.find((q) => q.id === b.target)!;
        if (!site.paid) {
          pay(s, building(site.kind).cost); site.paid = true;
          const st = nearestStore(s, d);
          if (st !== null) { setTask(s, p, 'fetch', st % W, (st / W) | 0, site.id, d); p.carry = building(site.kind).cost.stone ? 'stone' : 'wood'; }
        }
      }
      return;
    }
  }
  // A bounce, now and then, for the fun of it
  if (feeling(p) === 'happy' && s.time - p.boingT > 30) {
    const cap = builtOf(s, 'cap').filter((b) => d[idx(b.x, b.y)] >= 0 && d[idx(b.x, b.y)] < 25).sort((a, b) => d[idx(a.x, a.y)] - d[idx(b.x, b.y)])[0];
    if (cap && setTask(s, p, 'bounce', cap.x, cap.y, cap.id, d)) { p.boingT = s.time; return; }
  }
  // Nothing to do: a little stroll now and then
  if (s.r() < 0.15) wander(s, p, d, 'wander');
}

function wander(s: HollowState, p: Pebbling, d: Int16Array, kind: 'wander' | 'play'): boolean {
  const [px, py] = cell(p);
  for (let k = 0; k < 12; k++) {
    const x = px + Math.floor(s.r() * 9) - 4, y = py + Math.floor(s.r() * 3) - 1;
    if (inside(x, y) && d[idx(x, y)] > 0 && standing(s.grid, x, y) && s.grid[idx(x, y)] !== 'air') return setTask(s, p, kind === 'play' ? 'play' : 'wander', x, y, -1, d);
  }
  return false;
}

function dropItem(s: HollowState, kind: Res | 'mess', x: number, y: number) {
  // Items rest on the nearest floor below
  let yy = y;
  while (yy < H - 1 && !standing(s.grid, x, yy) && s.grid[idx(x, yy + 1)] !== 'water') yy++;
  s.items.push({ id: s.nextId++, kind, x, y: yy });
}

function store(s: HollowState, kind: Res, x: number, y: number) {
  s.events.push({ type: 'stored', x, y, text: kind });
  s.inv[kind] += 1;
  if (kind === 'stone') s.stats.stoneStored++;
}

function complete(s: HollowState, p: Pebbling) {
  const t = p.task!;
  p.task = null;
  if ((t.kind === 'dig' && p.fav === 'dig') || (t.kind === 'build' && p.fav === 'build') || (t.kind === 'harvest' && p.fav === 'farm')) s.events.push({ type: 'proud', n: p.id });
  if (t.kind === 'dig' || t.kind === 'build') p.tired++;
  if (t.kind === 'eat' || t.kind === 'play' || t.kind === 'bounce' || t.kind === 'bathe' || t.kind === 'tidy') wishDone(s, `do:${t.kind}`, p);
  switch (t.kind) {
    case 'dig': {
      release(s, 'dig', t.target);
      if (!s.marks.has(t.target)) break;
      const c = s.grid[t.target];
      if (!DIGGABLE.has(c)) { s.marks.delete(t.target); break; }
      const x = t.target % W, y = (t.target / W) | 0;
      s.grid[t.target] = 'open';
      s.marks.delete(t.target);
      s.dirty = true;
      refresh(s);
      s.stats.dug++;
      const r = s.r();
      const got: Res | null = c === 'crystal' || c === 'vein' ? 'gem' : c === 'rock' || c === 'warmrock' ? 'stone' : c === 'cap' ? 'food' : r < 0.45 ? 'stone' : r < 0.9 ? 'wood' : null;
      if (got) dropItem(s, got, x, y);
      if (got === 'gem') { s.stats.gems++; s.events.push({ type: 'gem', x, y }); }
      s.events.push({ type: 'dug', x, y, text: c });
      const find = s.treasureAt.get(t.target);
      if (find) {
        s.treasureAt.delete(t.target);
        s.found.push(find);
        s.events.push({ type: 'treasure', x, y, text: find });
        wishDone(s, 'treasure');
      }
      if (got === 'gem') wishDone(s, 'gem');
      wishDone(s, 'do:dig', p);
      reveal(s, y);
      break;
    }
    case 'fetch': {
      const site = s.buildings.find((b) => b.id === t.target);
      if (!site || site.built) { p.carry = null; release(s, 'build', t.target); break; }
      const ok = site.kind === 'bridge'
        ? digSpots(s.grid, s.walk, site.x, site.y).some(([sx, sy]) => setTask(s, p, 'build', sx, sy, site.id))
        : setTask(s, p, 'build', site.x, site.y, site.id);
      if (!ok) { p.carry = null; release(s, 'build', site.id); }
      break;
    }
    case 'build': {
      release(s, 'build', t.target);
      p.carry = null;
      const b = s.buildings.find((q) => q.id === t.target);
      if (!b || b.built) break;
      b.built = true; b.progress = 1;
      if (b.kind === 'bridge') { s.grid[idx(b.x, b.y)] = 'bridge'; s.dirty = true; refresh(s); }
      s.events.push({ type: 'built', x: b.x, y: b.y, text: b.kind });
      if (b.kind === 'crystallamp' && s.stats.paths < glowPaths(s)) { s.stats.paths = glowPaths(s); s.events.push({ type: 'path', x: b.x, y: b.y }); }
      wishDone(s, `build:${b.kind}`, p);
      break;
    }
    case 'plant': {
      release(s, 'farm', t.target);
      const f = s.farms.get(t.target);
      if (f && f.stage === 0) { f.stage = 1; f.grow = 0; s.events.push({ type: 'plant', x: t.tx, y: t.ty }); wishDone(s, 'do:plant', p); }
      break;
    }
    case 'harvest': {
      release(s, 'farm', t.target);
      const f = s.farms.get(t.target);
      if (f && f.stage === 2) {
        f.grow = 0;
        wishDone(s, f.kind === 'tree' ? 'tree' : 'do:harvest', p);
        if (f.kind === 'giant') {
          s.farms.delete(t.target);
          for (let k = 0; k < 3; k++) dropItem(s, 'food', t.tx, t.ty);
          s.stats.harvested += 3;
          s.buildings.push({ id: s.nextId++, kind: 'cap', x: t.tx, y: t.ty, built: true, paid: true, progress: 1 });
          s.events.push({ type: 'grown', x: t.tx, y: t.ty });
        } else if (f.kind === 'tree') {
          f.stage = 1;
          for (let k = 0; k < 3; k++) dropItem(s, 'wood', t.tx, t.ty);
        } else {
          f.stage = 0;
          for (let k = 0; k < 2; k++) dropItem(s, 'food', t.tx, t.ty);
          s.stats.harvested += 2;
        }
        s.events.push({ type: 'harvest', x: t.tx, y: t.ty, text: f.kind });
      }
      break;
    }
    case 'haul': {
      const it = s.items.find((q) => q.id === t.target);
      if (!it) { release(s, 'item', t.target); break; }
      if (s.mode === 'little') {
        // Straight into the store
        s.items.splice(s.items.indexOf(it), 1);
        release(s, 'item', t.target);
        if (it.kind !== 'mess') store(s, it.kind, it.x, it.y);
        break;
      }
      const d = distances(s.grid, s.walk, ...cell(p));
      const st = nearestStore(s, d);
      if (st === null || storeRoom(s) <= 0) { release(s, 'item', t.target); break; }
      s.items.splice(s.items.indexOf(it), 1);
      p.carry = it.kind;
      if (!setTask(s, p, 'deliver', st % W, (st / W) | 0, -1, d)) { dropItem(s, it.kind, ...cell(p)); p.carry = null; }
      release(s, 'item', t.target);
      break;
    }
    case 'deliver': {
      if (p.carry && p.carry !== 'mess') store(s, p.carry, t.tx, t.ty);
      p.carry = null;
      break;
    }
    case 'tidy': {
      release(s, 'item', t.target);
      const it = s.items.find((q) => q.id === t.target);
      if (it) { s.items.splice(s.items.indexOf(it), 1); s.events.push({ type: 'tidy', x: it.x, y: it.y }); }
      if (!s.items.some((q) => q.kind === 'mess' && q.x === t.tx && q.y === t.ty)) s.tidy.delete(idx(t.tx, t.ty));
      break;
    }
    case 'eat':
      if (t.target <= -2) {
        const it = s.items.find((q) => q.id === -2 - t.target);
        release(s, 'item', -2 - t.target);
        if (it) { s.items.splice(s.items.indexOf(it), 1); p.hunger = 0; s.events.push({ type: 'eat', x: t.tx, y: t.ty }); }
      } else if (s.inv.food > 0) {
        s.inv.food -= 1;
        p.hunger = builtOf(s, 'kitchen').length ? -0.4 : 0;
        if (t.target === 1) p.fun = Math.max(0, p.fun - 0.3);
        s.events.push({ type: 'eat', x: t.tx, y: t.ty });
      }
      break;
    case 'play': p.fun = 0; p.sing = 3; break;
    case 'warm': p.cold = 0; break;
    case 'bounce':
      p.fun = Math.max(has(s, 'springs') ? -0.3 : 0, p.fun - 0.4); p.sing = 2; p.boingT = s.time;
      break;
    case 'bathe':
      p.fun = has(s, 'towels') ? -0.4 : 0; p.cold = 0; p.sing = 3; p.tired = 0; p.bathed = true;
      s.events.push({ type: 'splash', x: t.tx, y: t.ty, n: p.id });
      break;
    case 'shoo': {
      release(s, 'shoo', t.target);
      const g = s.grubs.find((q) => q.id === t.target);
      if (g && Math.hypot(g.x - p.x, g.y - p.y) < 2.2) shoo(s, g);
      break;
    }
    default: break;
  }
}

// ---------------------------------------------------------------- the tick

export function step(s: HollowState, dt: number) {
  refresh(s);
  s.time += dt;
  s.goalT += dt;
  const night = isNight(s);
  const season = seasonOf(s);
  const day = Math.floor(s.time / DAY);
  if (day !== s.day) {
    s.day = day;
    s.events.push({ type: 'morning', n: day });
    // The river brings a little wood every morning, so building never has to stop
    if (s.items.filter((i) => i.kind === 'wood').length < 6) {
      for (let k = 0; k < 2; k++) dropItem(s, 'wood', PLACES.dock[0], PLACES.dock[1]);
      s.events.push({ type: 'driftwood', x: PLACES.dock[0], y: PLACES.dock[1] });
    }
    if ((season === 0 || season === 2) && s.r() < 0.4) { s.rainUntil = s.time + 40; s.events.push({ type: 'rain' }); }
  }
  if (season !== s.season) {
    s.season = season;
    s.hazelUntil = s.time + DAY;
    s.events.push({ type: 'season', n: season, text: SEASONS[season] });
    s.events.push({ type: 'hazel' });
  }
  // Rain makes muddy puddles just inside the doorways
  if (s.time < s.rainUntil && s.r() < dt / 9) {
    const spots: number[] = [];
    for (let x = 0; x < W; x++) for (let y = 2; y <= 4; y++) if (s.grid[idx(x, y)] === 'open' && standing(s.grid, x, y)) spots.push(idx(x, y));
    if (spots.length && s.items.filter((i) => i.kind === 'mess').length < 8) { const i = spots[Math.floor(s.r() * spots.length)]; dropItem(s, 'mess', i % W, (i / W) | 0); }
  }

  if (s.mode === 'little') {
    // Mud dries up by itself, and gems turn into ideas by themselves
    for (const it of s.items) if (it.kind === 'mess') it.t = (it.t ?? 0) + dt;
    for (const it of s.items.filter((i) => i.kind === 'mess' && i.t! >= MUD_DRIES)) { s.items.splice(s.items.indexOf(it), 1); s.events.push({ type: 'tidy', x: it.x, y: it.y }); }
    const idea = goalNow(s)?.id === 'paths' ? undefined : ideasOpen(s).filter((i) => !has(s, i.id)).sort((a, b) => a.cost - b.cost)[0];
    if (idea && s.inv.gem >= idea.cost && buyIdea(s, idea.id)) s.events.push({ type: 'idea', text: idea.id });
  }

  // Farms grow (lamps help; berries sleep through winter)
  const lamps = s.buildings.filter((b) => b.built && (b.kind === 'lamp' || b.kind === 'shroomlamp'));
  for (const [i, f] of s.farms) {
    if (f.stage !== 1) continue;
    if (f.kind === 'berries' && winter(s)) continue;
    if (f.kind === 'tree') {
      f.grow = Math.min(1, f.grow + dt / TREE_TIME);
      if (f.grow >= 1) f.stage = 2;
      continue;
    }
    if (f.kind === 'giant') {
      f.grow = Math.min(1, f.grow + (dt / GIANT_TIME) * (has(s, 'spores') ? 1.6 : 1));
      if (f.grow >= 1) f.stage = 2;
      continue;
    }
    const x = i % W, y = (i / W) | 0;
    const lamp = lamps.some((b) => Math.abs(b.x - x) + Math.abs(b.y - y) <= 3);
    const rate = (1 / 45) * (lamp ? 1.3 : 1) * (f.kind === 'mushrooms' && has(s, 'glowshrooms') ? 1.6 : 1);
    f.grow += dt * rate;
    if (f.grow >= 1) { f.stage = 2; f.grow = 1; }
  }

  // Pebblings
  const pipes = s.mode === 'keeper' && winter(s) ? warmPipes(s) : [];
  for (const p of s.pebblings) {
    const asleepNow = p.task?.kind === 'sleep' && p.path.length === 0 && Math.hypot(p.x - p.task.tx, p.y - p.task.ty) < 0.1;
    p.asleep = asleepNow;
    if (!asleepNow) p.sleep += dt / 170;
    p.hunger += dt / 120;
    p.fun += dt / 140;
    const nearMess = s.items.some((i) => i.kind === 'mess' && Math.abs(i.x - p.x) + Math.abs(i.y - p.y) <= 2);
    if (nearMess) p.fun += dt / 200;
    if (s.mode === 'little') p.cold = 0;
    else if (winter(s)) {
      const warm = warmPlace(s, p.x, p.y, pipes);
      p.cold = warm ? Math.max(0, p.cold - dt / 15) : p.cold + dt / (has(s, 'socks') ? 120 : 60);
    } else p.cold = Math.max(0, p.cold - dt / 20);
    // Leaning on Toasty is lovely and warm
    if (s.flags.warm && Math.abs(p.x - PLACES.toasty[0]) + Math.abs(p.y - PLACES.toasty[1]) <= 1.5) { p.cold = 0; p.fun = Math.max(0, p.fun - dt * 0.2); meetToasty(s); }
    p.sing = Math.max(0, p.sing - dt);
    if (feeling(p) === 'happy' && s.r() < dt / 40) p.sing = 2.5;
    p.face = Math.max(0, p.face - dt);
    // Moving
    if (p.path.length) {
      const [nx, ny] = p.path[0];
      const [cx, cy] = cell(p);
      if ((nx !== cx || ny !== cy) && !canStep(s.grid, s.walk, cx, cy, nx, ny)) { p.path = []; releaseAll(s, p.id); p.task = null; if (p.carry) { dropItem(s, p.carry, cx, cy); p.carry = null; } continue; }
      const sp = 2.6 * speedOf(s, p) * dt;
      const dx = nx - p.x, dy = ny - p.y, dd = Math.hypot(dx, dy);
      if (dd <= sp) { p.x = nx; p.y = ny; p.path.shift(); } else { p.x += (dx / dd) * sp; p.y += (dy / dd) * sp; }
      continue;
    }
    if (!p.task) continue;
    // Working
    if (p.task.kind === 'sleep') {
      const inBed = p.task.target >= 0;
      p.sleep -= dt / (inBed ? 12 : 25) * (has(s, 'pillows') ? 1.5 : 1);
      if (p.sleep <= 0.02 && (!night || p.sleep < -0.2)) { p.sleep = 0; p.task = null; wishDone(s, 'do:sleep', p); }
      continue;
    }
    if (p.task.kind === 'shoo') {
      const g = s.grubs.find((q) => q.id === p.task!.target);
      if (!g || g.state === 'out') { release(s, 'shoo', p.task.target); p.task = null; continue; }
      if (Math.hypot(g.x - p.x, g.y - p.y) < 2.2) { complete(s, p); continue; }
      const [gx, gy] = cell(g);
      if (!setTask(s, p, 'shoo', gx, gy, g.id)) { release(s, 'shoo', g.id); p.task = null; }
      continue;
    }
    p.task.work -= dt;
    if (p.task.work <= 0) complete(s, p);
  }

  // New jobs for idle Pebblings, a few times a second
  s.assignT -= dt;
  if (s.assignT <= 0) {
    s.assignT = 0.4;
    helpHome(s);
    for (const p of s.pebblings) if (!p.task && !p.path.length) choose(s, p);
  }

  updateGrubs(s, dt);
  updateRaft(s, dt);
  checkFloors(s);
  checkGoals(s);
}

function updateRaft(s: HollowState, dt: number) {
  s.raftT -= dt;
  const beds = builtOf(s, 'bed').length;
  if (s.raftT > 0 || beds <= s.pebblings.length || s.pebblings.length >= 20) return;
  s.raftT = has(s, 'rafts') ? 25 : 40;
  const used = new Set(s.pebblings.map((p) => p.name));
  const name = NAMES.find((n) => !used.has(n)) ?? `Pebble ${s.pebblings.length + 1}`;
  const favs: Job[] = ['dig', 'build', 'farm'];
  const p = pebbling(s, name, PLACES.dock[0], PLACES.dock[1], favs[Math.floor(s.r() * 3)]);
  s.pebblings.push(p);
  s.stats.arrived++;
  dropItem(s, 'wood', PLACES.dock[0] + 1, PLACES.dock[1]);
  dropItem(s, 'food', PLACES.dock[0] + 1, PLACES.dock[1]);
  s.events.push({ type: 'arrived', text: name, n: s.pebblings.length });
  wishDone(s, 'friend');
}

/** For a Little Keeper, Gobblegrubs only pop in to say hello, except in their own goal. */
const wavesOnly = (s: HollowState) => s.mode === 'little' && s.goal !== 8;

function updateGrubs(s: HollowState, dt: number) {
  const doors = (x: number, y: number) => s.buildings.some((b) => b.kind === 'door' && b.built && b.x === x && b.y === y);
  const grubTime = s.goal === 8 || (s.goal > 8 && s.day >= 4);
  s.grubT -= dt;
  if (grubTime && s.grubT <= 0 && s.grubs.length < 2) {
    s.grubT = s.goal === 8 ? 25 : 110;
    const sx = W - 1, sy = 1;
    const d = distances(s.grid, s.walk, sx, sy, doors);
    const st = readyStores(s).find((i) => d[i] >= 0);
    if (st !== undefined) {
      s.grubs.push({ id: s.nextId++, x: sx, y: sy, path: pathFrom(s.grid, s.walk, d, st % W, (st / W) | 0)!.slice(1), state: 'in', t: 0, munched: 0 });
      s.events.push({ type: 'grub', text: wavesOnly(s) ? 'wave' : '' });
    } else if (readyStores(s).length) {
      // Keeping one out with a door counts too, or a door built first would leave none to shoo
      if (s.goal === 8) s.stats.shooed++;
      s.events.push({ type: 'grubBlocked' });
    }
  }
  for (const g of [...s.grubs]) {
    const sp = (g.state === 'out' ? 3.2 : 1.5) * dt;
    if (g.state === 'out' && !g.path.length) {
      const d = distances(s.grid, s.walk, Math.round(g.x), Math.round(g.y));
      g.path = pathFrom(s.grid, s.walk, d, W - 1, 1)?.slice(1) ?? [];
      if (!g.path.length) { s.grubs.splice(s.grubs.indexOf(g), 1); continue; }
    }
    if (g.path.length) {
      const [nx, ny] = g.path[0];
      const dx = nx - g.x, dy = ny - g.y, dd = Math.hypot(dx, dy);
      if (dd <= sp) { g.x = nx; g.y = ny; g.path.shift(); } else { g.x += (dx / dd) * sp; g.y += (dy / dd) * sp; }
      if (!g.path.length && g.state === 'in') { g.state = 'munch'; g.t = 0; }
      if (!g.path.length && g.state === 'out' && Math.round(g.x) === W - 1 && Math.round(g.y) === 1) s.grubs.splice(s.grubs.indexOf(g), 1);
      continue;
    }
    if (g.state === 'munch') {
      g.t += dt;
      if (wavesOnly(s)) { if (g.t > 3) { g.state = 'out'; g.path = []; } continue; }
      if (g.t > 5) {
        g.t = 0;
        if (s.inv.food > 0) { s.inv.food--; g.munched++; s.events.push({ type: 'munch', x: g.x, y: g.y }); dropItem(s, 'mess', Math.round(g.x), Math.round(g.y)); }
        if (g.munched >= (s.mode === 'little' ? 1 : 3) || s.inv.food <= 0) { g.state = 'out'; g.path = []; }
      }
    }
  }
}

/** Digging into a new floor opens it up. */
function reveal(s: HollowState, y: number) {
  if (!s.flags.caves && y >= 8) { s.flags.caves = true; s.events.push({ type: 'floor', text: 'caves' }); }
  if (!s.flags.lake && y >= 14) { s.flags.lake = true; s.events.push({ type: 'floor', text: 'lake' }); }
  for (const f of ['mushrooms', 'warm', 'deep'] as const) if (!s.flags[f] && y >= FLOORS.find((q) => q.id === f)!.top) { s.flags[f] = true; s.events.push({ type: 'floor', text: f }); }
}

function checkFloors(s: HollowState) {
  for (const p of s.pebblings) {
    const y = Math.round(p.y), x = Math.round(p.x);
    reveal(s, y);
    if (!s.flags.crossed && y >= 14 && x >= PLACES.farShore) { s.flags.crossed = true; s.events.push({ type: 'crossed' }); }
  }
}

function checkGoals(s: HollowState) {
  // One goal at a time, so each gets its own cheer
  const g = goalNow(s);
  if (g && g.have(s) >= g.need) {
    s.events.push({ type: 'goal', n: s.goal });
    s.inv.food += 3;
    const ch = CHAPTERS.findIndex((c) => c.last === s.goal);
    s.goal++;
    s.goalT = 0;
    if (ch >= 0) {
      s.chapterStars[ch] = Math.max(s.chapterStars[ch], chapterStarsNow(s, ch));
      s.events.push({ type: 'chapter', n: ch });
    }
    openDeep(s);
    if (s.goal === FESTIVAL_GOAL && !s.flags.festival) { s.flags.festival = true; s.events.push({ type: 'festival' }); }
    if (s.goal === GLOW_GOAL && !s.flags.party) { s.flags.party = true; s.events.push({ type: 'party' }); }
  }
}

/** Run the world forward quickly (used by tests and when the Hollow was left alone). */
export function fastForward(s: HollowState, seconds: number, dt = 0.1) {
  for (let t = 0; t < seconds; t += dt) step(s, dt);
  s.events = [];
}
