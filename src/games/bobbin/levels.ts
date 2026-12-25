/**
 * Bobbin's levels are Tiled maps (`levels/*.tmj`, made in the free Tiled
 * editor, tileset `levels/puddlewick.tsj`). This file knows the list of
 * levels, checks a map with a schema, and turns it into plain level data.
 *
 * A map has:
 * - a tile layer `tiles` (the level itself; tile ids are `B` + 1);
 * - a tile layer `helpers` (extra ledges shown only to players whose
 *   difficulty profile has helpers on);
 * - an object layer `objects` (start, bell, Buttons, Dragon Coins, the Story
 *   Page, spools, baddies, secrets and their clues, doors, power-ups, the
 *   learning bridge, moving platforms, wind gusts and scenery).
 * Map properties: `version`, `name`, `theme`, `intro`.
 */
import { z } from 'zod';
import { BOBBIN_LEVEL_NAMES } from './levelNames';
import { LAST_TILE, type Grid, type Ride } from './physics';
import { COINS_IN, SCENES, worldNo, WORLDS } from './worlds';

export type Theme = 'meadow' | 'burrow' | 'glade' | 'cart' | 'wood' | 'dusk' | 'rooftops' | 'attic' | 'cloudpeak' | 'castle';
export type BaddieKind = 'beetle' | 'puffball' | 'gosling' | 'thistlehog' | 'crow' | 'nightgosling' | 'pigeon' | 'roly' | 'skygosling';
export type NpcKind = 'dozy' | 'thimbleby' | 'owl' | 'countess';
export type ClueKind = 'trail' | 'crack' | 'birds' | 'rabbit' | 'chimes' | 'stone' | 'reflection' | 'wobble' | 'wisp';
export type ItemKind = 'seed' | 'berry' | 'puff';
export type DecoKind = 'windmill' | 'tree' | 'sunflower' | 'fence' | 'flowers' | 'mushroom' | 'lantern' | 'haystack' | 'sign' | 'cottage' | 'honkington' | 'hayPile' | 'reeds' | 'goosegate' | 'trunk' | 'owl' | 'fern' | 'cheer' | 'balloon' | 'tower';

export interface LevelInfo {
  id: string;
  /** Its number in its world (hidden levels have none). */
  n: number;
  name: string;
  /** What this level teaches, for the map card. */
  teaches: string;
  /** Hidden levels open through a secret exit. */
  hidden?: boolean;
  finale?: boolean;
  /** Played as a scene, with no map. */
  scene?: boolean;
}

/** What each level teaches. Its name is in levelNames.ts, and its world and order in worlds.ts. */
const TEACHES: Record<string, string> = {
  '1-1': 'Run, jump and glide', '1-2': 'Windmill sails and Bumblebeetles', '1-3': 'Burrows and the Bounce Bloom', '1-4': 'Puffballs, Sleepy Snails and a bridge',
  '1-g': 'A hidden Button garden', '1-f': 'The runaway hay cart',
  '4-1': 'Bouncy clouds and cloud stairs', '4-2': 'Rainbow slides', '4-3': 'A castle made of pillows', '4-f': 'The great round door',
  '3-1': 'Run up walls and light lanterns', '3-2': 'Washing lines and bouncy socks', '3-3': 'Chimney puffs and weathervanes', '3-g': 'Gran\'s attic of Buttons', '3-4': 'Cogs and clock hands', '3-f': 'A paper boat in the lantern parade',
  '2-1': 'Leaf platforms that drift down', '2-2': 'Glide up on the wind', '2-3': 'Rope bridges at owl-light',
};
/** Levels that are a ride. */
const RIDES = ['1-f', '3-f'];

export const ALL_LEVELS: LevelInfo[] = WORLDS.flatMap((w) => {
  const path = w.levels.filter((id) => !w.hidden.includes(id));
  return w.levels.map((id) => ({
    id, n: w.hidden.includes(id) ? 0 : path.indexOf(id) + 1, name: BOBBIN_LEVEL_NAMES.find(([x]) => x === id)?.[1] ?? id, teaches: TEACHES[id] ?? '',
    hidden: w.hidden.includes(id) || undefined, finale: RIDES.includes(id) || undefined, scene: SCENES.includes(id) || undefined,
  }));
});
const ofWorld = (n: number) => ALL_LEVELS.filter((l) => worldNo(l.id) === n);
export const WORLD1 = ofWorld(1);
/** World 2, Whistlewood: giant trees, drifting leaves and wind gusts. */
export const WORLD2 = ofWorld(2);
/** World 3, Puddlewick Rooftops: washing lines, chimney puffs and a clock tower, at night. */
export const WORLD3 = ofWorld(3);
/** World 4, Cloudpeak, above the clouds. The last of it is the Moonscale Door, which is a scene and not a map. */
export const WORLD4 = ofWorld(4);
export const worldOf = worldNo;
export const levelInfo = (id: string) => ALL_LEVELS.find((l) => l.id === id);

export interface Pt { x: number; y: number }
export interface Rect extends Pt { w: number; h: number }

export interface Clue extends Pt { id: string; kind: ClueKind; text?: string; pic?: string }
export interface Secret extends Rect { id: string; clues: string[] }
export interface BaddieDef extends Pt { kind: BaddieKind; range: number; speed: number }
export interface PlatformDef extends Pt {
  /** `vane` turns like a windmill with two arms; `hand` is one hand of a clock (its speed is turns a minute). */
  kind: 'snail' | 'sail' | 'cart' | 'leaf' | 'vane' | 'hand';
  /** cart: 'boat' or 'leaf' instead of the hay cart. vane: 'fish', 'teapot' or 'boot'. */
  look?: string;
  w: number;
  /** snail and cart: tiles to travel right (snail goes back and forth). leaf: tiles it sinks while ridden. */
  range: number;
  speed: number;
  /** sail: the hub and radius of the windmill, and which of the four sails. */
  cx?: number; cy?: number; r?: number; phase?: number;
}
export interface DoorDef extends Pt { id: string; to?: string; exit?: string; kind: 'burrow' | 'log' | 'chimney' }
export interface BridgeDef extends Pt { w: number }
/** Wind to rise on. A chimney puff blows for `on` seconds of every `period`. */
export interface GustDef extends Rect { period?: number; on?: number }
export interface Deco extends Pt { kind: DecoKind; s: number }

export interface LevelData {
  id: string;
  version: number;
  name: string;
  theme: Theme;
  intro: string;
  grid: Grid;
  /** Helper ledges: [x, y]. */
  helpers: [number, number][];
  start: Pt;
  bell: Pt | null;
  buttons: Pt[];
  coins: (Pt & { i: number })[];
  page: Pt | null;
  spools: Pt[];
  secrets: Secret[];
  clues: Clue[];
  baddies: BaddieDef[];
  platforms: PlatformDef[];
  items: (Pt & { kind: ItemKind })[];
  doors: DoorDef[];
  bridges: BridgeDef[];
  /** Where a Bounce Bloom seed is meant to be planted (for Wisp and the validator). */
  plantSpots: Pt[];
  /** Wind gusts: hold Jump inside one to rise. */
  gusts: GustDef[];
  /** Washing lines and rainbows. */
  rides: Ride[];
  /** Clouds that appear, one by one, when Bobbin lands in the box. */
  stairs: (Rect & { cells: [number, number][] })[];
  /** Friends with something to say. */
  npcs: (Pt & { who: NpcKind; say: string })[];
  lanterns: Pt[];
  deco: Deco[];
}

// ---------------------------------------------------------------- the Tiled schema

const Prop = z.object({ name: z.string(), type: z.string().optional(), value: z.union([z.string(), z.number(), z.boolean()]) });
const Obj = z.object({
  id: z.number(),
  name: z.string().optional().default(''),
  type: z.string().optional(),
  class: z.string().optional(),
  x: z.number(), y: z.number(),
  width: z.number().optional().default(0), height: z.number().optional().default(0),
  properties: z.array(Prop).optional().default([]),
});
const TileLayer = z.object({ type: z.literal('tilelayer'), name: z.string(), width: z.number(), height: z.number(), data: z.array(z.number()) });
const ObjLayer = z.object({ type: z.literal('objectgroup'), name: z.string(), objects: z.array(Obj) });
export const TmjSchema = z.object({
  type: z.literal('map'),
  width: z.number().int().min(10).max(400),
  height: z.number().int().min(8).max(60),
  tilewidth: z.number(), tileheight: z.number(),
  layers: z.array(z.union([TileLayer, ObjLayer])),
  properties: z.array(Prop),
});

const OBJ_TYPES = ['start', 'bell', 'button', 'coin', 'page', 'spool', 'secret', 'clue', 'baddie', 'platform', 'item', 'door', 'bridge', 'plant', 'gust', 'line', 'rainbow', 'stairs', 'npc', 'lantern', 'deco'] as const;
const BADDIES: BaddieKind[] = ['beetle', 'puffball', 'gosling', 'thistlehog', 'crow', 'nightgosling', 'pigeon', 'roly', 'skygosling'];
const NPCS: NpcKind[] = ['dozy', 'thimbleby', 'owl', 'countess'];
const CLUES: ClueKind[] = ['trail', 'crack', 'birds', 'rabbit', 'chimes', 'stone', 'reflection', 'wobble', 'wisp'];
const ITEMS: ItemKind[] = ['seed', 'berry', 'puff'];
const THEMES: Theme[] = ['meadow', 'burrow', 'glade', 'cart', 'wood', 'dusk', 'rooftops', 'attic', 'cloudpeak', 'castle'];

/** Turn a Tiled map into level data. Throws a readable error if the map is not right. */
export function parseLevel(id: string, text: string): LevelData {
  const raw = TmjSchema.parse(JSON.parse(text));
  const props = Object.fromEntries(raw.properties.map((p) => [p.name, p.value]));
  const T = raw.tilewidth;
  const tiles = raw.layers.find((l): l is z.infer<typeof TileLayer> => l.type === 'tilelayer' && l.name === 'tiles');
  if (!tiles) throw new Error(`${id}: no "tiles" layer`);
  if (tiles.data.length !== raw.width * raw.height) throw new Error(`${id}: the tiles layer is the wrong size`);
  const grid: Grid = { w: raw.width, h: raw.height, t: Uint8Array.from(tiles.data.map((g) => Math.max(0, g - 1))) };
  for (const v of grid.t) if (v > LAST_TILE) throw new Error(`${id}: unknown tile ${v + 1}`);
  const helperLayer = raw.layers.find((l): l is z.infer<typeof TileLayer> => l.type === 'tilelayer' && l.name === 'helpers');
  const helpers: [number, number][] = [];
  helperLayer?.data.forEach((g, i) => { if (g) helpers.push([i % raw.width, Math.floor(i / raw.width)]); });
  const objs = raw.layers.filter((l): l is z.infer<typeof ObjLayer> => l.type === 'objectgroup').flatMap((l) => l.objects);

  const d: LevelData = {
    id, version: Number(props.version ?? 1), name: String(props.name ?? id), theme: (THEMES.includes(props.theme as Theme) ? props.theme : 'meadow') as Theme,
    intro: String(props.intro ?? ''), grid, helpers, start: { x: 1, y: 1 }, bell: null, buttons: [], coins: [], page: null, spools: [], secrets: [], clues: [],
    baddies: [], platforms: [], items: [], doors: [], bridges: [], plantSpots: [], gusts: [], rides: [], stairs: [], npcs: [], lanterns: [], deco: [],
  };
  let hasStart = false;
  for (const o of objs) {
    const kind = (o.class || o.type || o.name) as (typeof OBJ_TYPES)[number];
    const p = Object.fromEntries(o.properties.map((q) => [q.name, q.value]));
    const x = Math.floor(o.x / T), y = Math.floor(o.y / T);
    const w = Math.max(1, Math.round(o.width / T)), h = Math.max(1, Math.round(o.height / T));
    const str = (k: string, def = '') => (p[k] === undefined ? def : String(p[k]));
    const num = (k: string, def: number) => (p[k] === undefined ? def : Number(p[k]));
    switch (kind) {
      case 'start': d.start = { x, y }; hasStart = true; break;
      case 'bell': d.bell = { x, y }; break;
      case 'button': d.buttons.push({ x, y }); break;
      case 'coin': d.coins.push({ x, y, i: num('i', d.coins.length) }); break;
      case 'page': d.page = { x, y }; break;
      case 'spool': d.spools.push({ x, y }); break;
      case 'secret': d.secrets.push({ id: o.name || `secret-${o.id}`, x, y, w, h, clues: str('clues').split(',').map((s) => s.trim()).filter(Boolean) }); break;
      case 'clue': {
        const k = str('kind', 'stone') as ClueKind;
        if (!CLUES.includes(k)) throw new Error(`${id}: unknown clue kind ${k}`);
        d.clues.push({ id: o.name || `clue-${o.id}`, kind: k, x, y, text: p.text === undefined ? undefined : String(p.text), pic: p.pic === undefined ? undefined : String(p.pic) });
        break;
      }
      case 'baddie': {
        const k = str('kind', 'beetle') as BaddieKind;
        if (!BADDIES.includes(k)) throw new Error(`${id}: unknown baddie ${k}`);
        d.baddies.push({ kind: k, x, y, range: num('range', 3), speed: num('speed', 1) });
        break;
      }
      case 'platform': {
        const k = str('kind', 'snail') as PlatformDef['kind'];
        d.platforms.push({ kind: k, x, y, w: num('w', 2), range: num('range', 6), speed: num('speed', 1), cx: p.cx === undefined ? undefined : num('cx', 0), cy: p.cy === undefined ? undefined : num('cy', 0), r: p.r === undefined ? undefined : num('r', 4), phase: num('phase', 0), ...(p.look === undefined ? {} : { look: String(p.look) }) });
        break;
      }
      case 'item': {
        const k = str('kind', 'seed') as ItemKind;
        if (!ITEMS.includes(k)) throw new Error(`${id}: unknown item ${k}`);
        d.items.push({ kind: k, x, y });
        break;
      }
      case 'door': d.doors.push({ id: o.name || `door-${o.id}`, x, y, to: p.to === undefined ? undefined : String(p.to), exit: p.exit === undefined ? undefined : String(p.exit), kind: str('kind', 'burrow') as DoorDef['kind'] }); break;
      case 'bridge': d.bridges.push({ x, y, w }); break;
      case 'plant': d.plantSpots.push({ x, y }); break;
      case 'gust': d.gusts.push({ x, y, w, h, ...(num('period', 0) ? { period: num('period', 0), on: num('on', num('period', 0) / 2) } : {}) }); break;
      case 'line': case 'rainbow': {
        const r: Ride = { kind, x: o.x / T, y: o.y / T, x2: num('x2', x), y2: num('y2', y), socks: str('socks').split(',').filter((s) => s.trim()).map(Number) };
        if (Math.abs(r.x2 - r.x) < 2) throw new Error(`${id}: the ${kind} at ${x},${y} is too short`);
        if (kind === 'rainbow' && r.y2 <= r.y) throw new Error(`${id}: the rainbow at ${x},${y} has to run downhill`);
        d.rides.push(r);
        break;
      }
      case 'stairs': d.stairs.push({ x, y, w, h, cells: str('cells').split(';').filter(Boolean).map((c) => c.split(',').map(Number) as [number, number]) }); break;
      case 'npc': {
        const who = str('who') as NpcKind;
        if (!NPCS.includes(who)) throw new Error(`${id}: nobody called ${who}`);
        d.npcs.push({ x, y, who, say: str('say') });
        break;
      }
      case 'lantern': d.lanterns.push({ x, y }); break;
      case 'deco': d.deco.push({ kind: str('kind', 'tree') as DecoKind, x: o.x / T, y: o.y / T, s: num('s', 1) }); break;
      default: throw new Error(`${id}: unknown object "${kind}"`);
    }
  }
  if (!hasStart) throw new Error(`${id}: no start`);
  const clueIds = new Set(d.clues.map((c) => c.id));
  for (const s of d.secrets) for (const c of s.clues) if (!clueIds.has(c)) throw new Error(`${id}: secret ${s.id} points to a missing clue ${c}`);
  for (const door of d.doors) if (door.to && !d.doors.some((o) => o.id === door.to)) throw new Error(`${id}: door ${door.id} leads to a missing door ${door.to}`);
  // Dragon Coins are saved by their number, so the numbers have to be right
  d.coins.sort((a, b) => a.i - b.i);
  if (d.coins.some((c, i) => c.i !== i)) throw new Error(`${id}: Dragon Coins must be numbered 0 to ${d.coins.length - 1}`);
  if (id in COINS_IN && d.coins.length !== COINS_IN[id]) throw new Error(`${id}: worlds.ts says it has ${COINS_IN[id]} Dragon Coins, but the map has ${d.coins.length}`);
  return d;
}

// ---------------------------------------------------------------- loading

const FILES = import.meta.glob('./levels/*.tmj', { query: '?raw', import: 'default' }) as Record<string, () => Promise<string>>;

/** Load and check a level. New map files are picked up the next time a level starts. */
export async function loadLevel(id: string): Promise<LevelData> {
  const f = FILES[`./levels/${id}.tmj`];
  if (!f) throw new Error(`No level ${id}`);
  return parseLevel(id, await f());
}
