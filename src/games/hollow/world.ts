/**
 * Pebble Hollow's world: a cut-away hillside grid, six floors deep, and the
 * rules for where Pebblings can walk and dig. No 3D in here; it is tested.
 *
 * Rows go downwards: rows 0 to 1 are outside (sky, the river and the dock),
 * row 2 is the grass, then Topsoil, the Crystal Caves, Glowworm Lake, the
 * Mushroom Forest, the Warm Rocks and the Deep Glow. A row of bedrock shuts off
 * each of the last three until the chapter before it is finished.
 */

export const W = 28;
export const H = 39;
/** How deep the hill was before the last three floors (saves from then are this tall). */
export const OLD_H = 21;

export type Cell =
  | 'air' // outside, above the grass
  | 'grass' | 'soil' | 'rock' | 'crystal' | 'glow' // solid
  | 'cap' | 'warmrock' | 'vein' | 'lumen' // solid: the Mushroom Forest, the Warm Rocks and the Deep Glow
  | 'bedrock' // solid, and not to be dug until its chapter
  | 'open' // dug out
  | 'water' | 'river' // can't walk or dig
  | 'bridge'; // planks over the lake

export const SOLID: ReadonlySet<Cell> = new Set(['grass', 'soil', 'rock', 'crystal', 'glow', 'cap', 'warmrock', 'vein', 'lumen', 'bedrock']);
export const DIGGABLE: ReadonlySet<Cell> = new Set(['grass', 'soil', 'rock', 'crystal', 'cap', 'warmrock', 'vein']);

export type FloorId = 'topsoil' | 'caves' | 'lake' | 'mushrooms' | 'warm' | 'deep';
export const FLOORS: { id: FloorId; name: string; top: number; bottom: number; colour: string }[] = [
  { id: 'topsoil', name: 'Topsoil', top: 0, bottom: 7, colour: '#7BAE4E' },
  { id: 'caves', name: 'Crystal Caves', top: 8, bottom: 13, colour: '#B48CF2' },
  { id: 'lake', name: 'Glowworm Lake', top: 14, bottom: 20, colour: '#4CC9F0' },
  { id: 'mushrooms', name: 'Mushroom Forest', top: 21, bottom: 26, colour: '#F2729B' },
  { id: 'warm', name: 'Warm Rocks', top: 27, bottom: 32, colour: '#F5A524' },
  { id: 'deep', name: 'Deep Glow', top: 33, bottom: 38, colour: '#FFF1A8' },
];
export const floorOf = (y: number): number => { let f = 0; while (f < FLOORS.length - 1 && y >= FLOORS[f + 1].top) f++; return f; };

/** Where things are in the hand-made parts of the hill. */
export const PLACES = {
  dock: [4, 1] as [number, number],
  door: [9, 2] as [number, number],
  /** The far shore of Glowworm Lake, where the Glow Stone sits. */
  farShore: 20,
  /** Where Pebblings stand to admire the Glow Stone. */
  glowVisit: [22, 18] as [number, number],
  lakeRow: 17,
  lake: [11, 17] as [number, number],
  /** Hollow places already there, waiting to be found: left, right, top and floor. */
  glade: [4, 11, 23, 24] as [number, number, number, number],
  pocket: [17, 23, 29, 30] as [number, number, number, number],
  chamber: [9, 18, 35, 38] as [number, number, number, number],
  /** Where Toasty naps. */
  toasty: [22, 30] as [number, number],
  /** Lumen, asleep in the middle of the chamber. */
  lumen: [13, 14, 37, 38] as [number, number, number, number],
};

export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const idx = (x: number, y: number) => y * W + x;
export const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H;

/** The starting hill: a little first room, rock and roots in the soil, crystal veins, a cave pocket and the lake cavern. */
export function makeGrid(seed: number): Cell[] {
  const r = rng(seed);
  const g: Cell[] = new Array(W * H).fill('soil');
  // The first 21 rows must stay just as they were, so children's hills never change
  for (let y = 0; y < OLD_H; y++) for (let x = 0; x < W; x++) {
    const i = idx(x, y);
    if (y <= 1) g[i] = 'air';
    else if (y === 2) g[i] = 'grass';
    else if (y <= 7) g[i] = r() < 0.16 + (y - 3) * 0.04 ? 'rock' : 'soil';
    else g[i] = r() < 0.12 ? 'soil' : 'rock';
  }
  // The river and its bank on the left
  for (let x = 0; x <= 2; x++) { g[idx(x, 1)] = 'river'; g[idx(x, 2)] = 'river'; }
  // Crystal veins in the caves, a few in the lake floor
  for (let v = 0; v < 6; v++) {
    let x = 2 + Math.floor(r() * (W - 4)), y = 8 + Math.floor(r() * 6);
    for (let k = 0; k < 3 + Math.floor(r() * 3); k++) {
      if (inside(x, y) && y >= 8 && y <= 13) g[idx(x, y)] = 'crystal';
      x += Math.floor(r() * 3) - 1; y += Math.floor(r() * 3) - 1;
    }
  }
  for (let k = 0; k < 4; k++) g[idx(2 + Math.floor(r() * (W - 4)), 19 + Math.floor(r() * 2))] = 'crystal';
  // A cave pocket waiting to be found
  for (let y = 10; y <= 11; y++) for (let x = 15; x <= 19; x++) g[idx(x, y)] = 'open';
  // Glowworm Lake: a long cavern, water in the middle, the Glow Stone on the far shore
  for (let y = 15; y <= 18; y++) for (let x = 5; x <= 24; x++) g[idx(x, y)] = 'open';
  for (let y = 17; y <= 18; y++) for (let x = PLACES.lake[0]; x <= PLACES.lake[1]; x++) g[idx(x, y)] = 'water';
  g[idx(23, 18)] = 'glow'; g[idx(24, 18)] = 'glow'; g[idx(24, 17)] = 'glow';
  // The first room: the front door and a short tunnel
  g[idx(PLACES.door[0], 2)] = 'open';
  for (let x = 7; x <= 11; x++) g[idx(x, 3)] = 'open';
  g[idx(7, 4)] = 'soil'; g[idx(11, 4)] = 'soil';
  for (let x = 6; x <= 12; x++) if (g[idx(x, 4)] === 'rock') g[idx(x, 4)] = 'soil';
  deepRows(g, rng(seed ^ 0xdee9));
  return g;
}

/** The last three floors, from their own dice. */
function deepRows(g: Cell[], r: () => number) {
  for (let y = OLD_H; y < H; y++) for (let x = 0; x < W; x++) {
    const f = floorOf(y);
    g[idx(x, y)] = y === FLOORS[f].top ? 'bedrock' : f === 3 ? 'soil' : f === 4 ? (r() < 0.45 ? 'warmrock' : 'soil') : 'rock';
  }
  // Clusters of mushroom caps, and wandering veins of glow
  const vein = (kind: Cell, f: number, n: number, long: number) => {
    for (let v = 0; v < n; v++) {
      let x = 1 + Math.floor(r() * (W - 2)), y = FLOORS[f].top + 1 + Math.floor(r() * 5);
      for (let k = 0; k < long; k++) {
        if (inside(x, y) && y > FLOORS[f].top && y <= FLOORS[f].bottom) g[idx(x, y)] = kind;
        if (r() < 0.5) x += r() < 0.5 ? 1 : -1; else y += r() < 0.5 ? 1 : -1;
      }
    }
  };
  vein('cap', 3, 7, 4);
  vein('vein', 5, 7, 5);
  for (const [a, b, top, floor] of [PLACES.glade, PLACES.pocket, PLACES.chamber]) {
    for (let y = top; y <= floor; y++) for (let x = a; x <= b; x++) g[idx(x, y)] = 'open';
  }
  const [a, b, top, floor] = PLACES.lumen;
  for (let y = top; y <= floor; y++) for (let x = a; x <= b; x++) g[idx(x, y)] = 'lumen';
}

/** What a floor's bedrock turns into when its chapter begins. */
export const UNDER_BEDROCK: Partial<Record<FloorId, Cell>> = { mushrooms: 'soil', warm: 'soil', deep: 'rock' };

const openLike = (c: Cell) => c === 'open' || c === 'air' || c === 'bridge';

/** Standing on something: solid ground, or a bridge plank underfoot. */
export function standing(g: Cell[], x: number, y: number): boolean {
  if (!inside(x, y)) return false;
  const c = g[idx(x, y)];
  if (c === 'bridge') return true;
  if (!openLike(c)) return false;
  if (y === H - 1) return true;
  const below = g[idx(x, y + 1)];
  return SOLID.has(below) || below === 'bridge';
}

/**
 * Walkable cells. Pebblings climb up and down dug shafts, but only if the shaft
 * reaches the ground or the water (a ladder hangs down to it). They can't cross
 * the lake that way, or float in the sky.
 */
export function walkMap(g: Cell[]): Uint8Array {
  const w = new Uint8Array(W * H);
  for (let x = 0; x < W; x++) {
    let supported = true;
    for (let y = H - 1; y >= 0; y--) {
      const c = g[idx(x, y)];
      if (c === 'bridge') { w[idx(x, y)] = 1; supported = true; continue; }
      if (!openLike(c)) { supported = SOLID.has(c) || c === 'water'; continue; }
      if (c === 'air') {
        // Outside you walk on the grass, or step down into a doorway
        const below = y < H - 1 ? idx(x, y + 1) : -1;
        w[idx(x, y)] = standing(g, x, y) || (below >= 0 && g[below] === 'open' && w[below]) ? 1 : 0;
        supported = false;
        continue;
      }
      w[idx(x, y)] = supported ? 1 : 0;
    }
  }
  return w;
}

/** Can a Pebbling step from a to b? Up and down a shaft, or sideways along a floor. */
export function canStep(g: Cell[], walk: Uint8Array, ax: number, ay: number, bx: number, by: number, blocked?: (x: number, y: number) => boolean): boolean {
  if (!inside(bx, by) || !walk[idx(bx, by)]) return false;
  if (blocked?.(bx, by)) return false;
  if (ax !== bx && ay !== by) return false;
  if (ay !== by) return g[idx(ax, ay)] !== 'air' || g[idx(bx, by)] !== 'air';
  return standing(g, ax, ay) || standing(g, bx, by);
}

const N4: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** Distances (in steps) from a cell to every cell it can reach; -1 where it can't. */
export function distances(g: Cell[], walk: Uint8Array, sx: number, sy: number, blocked?: (x: number, y: number) => boolean): Int16Array {
  const d = new Int16Array(W * H).fill(-1);
  if (!inside(sx, sy) || !walk[idx(sx, sy)]) return d;
  const q = new Int32Array(W * H);
  let head = 0, tail = 0;
  d[idx(sx, sy)] = 0; q[tail++] = idx(sx, sy);
  while (head < tail) {
    const i = q[head++], x = i % W, y = (i / W) | 0;
    for (const [dx, dy] of N4) {
      const nx = x + dx, ny = y + dy;
      if (!inside(nx, ny)) continue;
      const j = idx(nx, ny);
      if (d[j] >= 0 || !canStep(g, walk, x, y, nx, ny, blocked)) continue;
      d[j] = d[i] + 1; q[tail++] = j;
    }
  }
  return d;
}

/** Walk back from a target along a distance map to make a path. Every step has to be one that could really be taken:
 *  in a tall room two cells can be next to each other with nothing to stand on between them. */
export function pathFrom(g: Cell[], walk: Uint8Array, d: Int16Array, tx: number, ty: number): [number, number][] | null {
  if (d[idx(tx, ty)] < 0) return null;
  const path: [number, number][] = [[tx, ty]];
  let x = tx, y = ty;
  while (d[idx(x, y)] > 0) {
    let moved = false;
    for (const [dx, dy] of N4) {
      const nx = x + dx, ny = y + dy;
      if (inside(nx, ny) && d[idx(nx, ny)] === d[idx(x, y)] - 1 && canStep(g, walk, nx, ny, x, y)) { x = nx; y = ny; path.push([x, y]); moved = true; break; }
    }
    if (!moved) return null;
  }
  path.reverse();
  return path;
}

/** Cells next to a solid cell that a digger could stand on. */
export function digSpots(_g: Cell[], walk: Uint8Array, x: number, y: number): [number, number][] {
  const out: [number, number][] = [];
  for (const [dx, dy] of N4) { const nx = x + dx, ny = y + dy; if (inside(nx, ny) && walk[idx(nx, ny)]) out.push([nx, ny]); }
  return out;
}

export function encodeGrid(g: Cell[]): string {
  const map: Record<Cell, string> = { air: 'a', grass: 'g', soil: 's', rock: 'r', crystal: 'c', glow: 'l', open: 'o', water: 'w', river: 'v', bridge: 'b', cap: 'p', warmrock: 'h', vein: 'e', lumen: 'u', bedrock: 'k' };
  return g.map((c) => map[c]).join('');
}

export function decodeGrid(s: string, rows = H): Cell[] | null {
  const map: Record<string, Cell> = { a: 'air', g: 'grass', s: 'soil', r: 'rock', c: 'crystal', l: 'glow', o: 'open', w: 'water', v: 'river', b: 'bridge', p: 'cap', h: 'warmrock', e: 'vein', u: 'lumen', k: 'bedrock' };
  if (typeof s !== 'string' || s.length !== W * rows) return null;
  const out: Cell[] = [];
  for (const ch of s) { const c = map[ch]; if (!c) return null; out.push(c); }
  return out;
}
