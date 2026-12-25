/**
 * Block Builder's world: a side-on slice of hillside, one block deep. Pure
 * data and rules (no Three.js), so it can be tested on its own.
 *
 * Cells are (x, y) with y going up; row 0 is the bouncy base nobody can dig.
 */

import { BLOCK_COLOURS } from './colours';

export const W = 64;
export const H = 32;

export const B = {
  Air: 0, Grass: 1, Dirt: 2, Stone: 3, Base: 4, Wood: 5, Leaves: 6, Sand: 7, Water: 8, Gem: 9,
  Brick: 10, Glass: 11, Plank: 12, Tnt: 13, Lamp: 14, Flower: 15, Red: 16, Yellow: 17, Blue: 18, Green: 19,
  /** Stairs go up to the right (Stairs) or to the left (StairsL): the way the child was facing. */
  Ladder: 20, Stairs: 21, StairsL: 22,
} as const;
export type B = (typeof B)[keyof typeof B];
export const BLOCK_COUNT = 23;

export interface BlockDef { name: string; colour: string; solid: boolean; dig: boolean }
export type Biome = 'meadow';

const def = (name: string, solid = true, dig = true) => ({ name, solid, dig });
export const BLOCKS: BlockDef[] = [
  def('Air', false, false),
  def('Grass'),
  def('Soil'),
  def('Stone'),
  def('Bouncy base', true, false),
  def('Wood'),
  def('Leaves'),
  def('Sand'),
  def('Water', false),
  def('Gem'),
  def('Bricks'),
  def('Glass'),
  def('Planks'),
  def('TNT'),
  def('Lamp'),
  def('Flower', false),
  def('Red brick'),
  def('Yellow brick'),
  def('Blue brick'),
  def('Green brick'),
  def('Ladder', false),
  def('Stairs'),
  def('Stairs'),
].map((d, i) => ({ ...d, colour: BLOCK_COLOURS[i] }));

/** What the child can build with, in hotbar order. Unlimited: it is a sandbox. */
export const PALETTE: B[] = [B.Red, B.Yellow, B.Blue, B.Green, B.Brick, B.Plank, B.Glass, B.Lamp, B.Flower, B.Ladder, B.Stairs, B.Dirt, B.Stone, B.Sand, B.Tnt];

export const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H;
export const idx = (x: number, y: number) => y * W + x;

export interface World {
  seed: number;
  cells: Uint8Array;
  /** 1 where the child put the block (what the quarry copy is made from). */
  placed: Uint8Array;
  biome: Biome;
  /** How much further water here can spread sideways: the pond is WET, and a spread cell one less than where it came from. Not saved. */
  wet: Uint8Array;
  /** 1 where water was scooped out, so it stays out until something is built and dug there again. Not saved. */
  dry: Uint8Array;
}
/** The furthest a flood gets from the pond, in blocks sideways. */
export const WET = 6;

export function get(w: World, x: number, y: number): B {
  if (x < 0 || x >= W) return B.Base;
  if (y < 0) return B.Base;
  if (y >= H) return B.Air;
  return w.cells[idx(x, y)] as B;
}
export const solidAt = (w: World, x: number, y: number) => BLOCKS[get(w, x, y)].solid;

export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Height of the grass at column x. */
export function surface(seed: number, x: number): number {
  const s = (seed % 1000) / 100;
  return Math.round(17 + 2.6 * Math.sin(x * 0.13 + s) + 1.6 * Math.sin(x * 0.31 + s * 2.1));
}

/** Where the child starts: near the middle, on the grass. */
export const START_X = Math.floor(W / 2);

export function makeWorld(seed = 7, biome: Biome = 'meadow'): World {
  const r = rng(seed);
  const cells = new Uint8Array(W * H);
  const tops: number[] = [];
  for (let x = 0; x < W; x++) {
    const s = surface(seed, x);
    tops.push(s);
    for (let y = 0; y < H; y++) {
      let b: number = B.Air;
      if (y === 0) b = B.Base;
      else if (y < s - 3) b = y < s - 5 && r() < 0.045 ? B.Gem : B.Stone;
      else if (y < s) b = B.Dirt;
      else if (y === s) b = B.Grass;
      cells[idx(x, y)] = b;
    }
  }
  // A pond in the lowest dip away from the start
  let low = 6;
  for (let x = 6; x < W - 6; x++) if (Math.abs(x - START_X) > 8 && tops[x] < tops[low]) low = x;
  const level = tops[low] + 1;
  for (let x = Math.max(1, low - 6); x < Math.min(W - 1, low + 7); x++) {
    // Scoop a bowl and fill it
    const depth = Math.max(0, 3 - Math.floor(Math.abs(x - low) / 2));
    for (let d = 0; d < depth; d++) cells[idx(x, tops[x] - d)] = B.Air;
    const floor = tops[x] - depth;
    if (depth > 0) cells[idx(x, floor)] = B.Sand;
    for (let y = floor + 1; y <= level - 1; y++) if (cells[idx(x, y)] === B.Air) cells[idx(x, y)] = B.Water;
    if (depth > 0) tops[x] = -1; // no trees in the pond
  }
  // Two winding tunnels to find
  for (let t = 0; t < 2; t++) {
    let x = 8 + Math.floor(r() * (W - 16)), y = 5 + Math.floor(r() * 6);
    for (let i = 0; i < 26; i++) {
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1]]) {
        const cx = x + dx, cy = y + dy;
        if (inside(cx, cy) && cy > 1 && cells[idx(cx, cy)] !== B.Water && cy < tops[cx] - 2) cells[idx(cx, cy)] = B.Air;
      }
      x += r() < 0.5 ? 1 : -1; y += r() < 0.3 ? (r() < 0.5 ? 1 : -1) : 0;
      x = Math.max(2, Math.min(W - 3, x)); y = Math.max(2, Math.min(12, y));
    }
  }
  // Trees and flowers, never right where the child starts
  for (let x = 3; x < W - 3; x++) {
    if (tops[x] < 0 || Math.abs(x - START_X) < 3) continue;
    const top = tops[x];
    if (r() < 0.12 && tops[x - 1] >= 0 && tops[x + 1] >= 0) {
      const tall = 3 + Math.floor(r() * 2);
      for (let i = 1; i <= tall; i++) cells[idx(x, top + i)] = B.Wood;
      for (let dx = -2; dx <= 2; dx++) for (let dy = -1; dy <= 2; dy++) {
        if (Math.abs(dx) + Math.abs(dy) > 3) continue;
        const cx = x + dx, cy = top + tall + dy;
        if (inside(cx, cy) && cells[idx(cx, cy)] === B.Air) cells[idx(cx, cy)] = B.Leaves;
      }
      x += 3;
    } else if (r() < 0.18 && cells[idx(x, top + 1)] === B.Air) {
      cells[idx(x, top + 1)] = B.Flower;
    }
  }
  return openWorld(seed, cells, new Uint8Array(W * H), biome, cells);
}

/**
 * A world from its saved blocks. Water in the pond is a source; other water is as strong as its way from
 * the pond allows. A hole that water could have run into and hasn't was scooped, so it stays dry.
 */
export function openWorld(seed: number, cells: Uint8Array, placed: Uint8Array, biome: Biome = 'meadow', pond?: Uint8Array): World {
  const w: World = { seed, biome, cells, placed, wet: new Uint8Array(W * H), dry: new Uint8Array(W * H) };
  const src = pond ?? makeWorld(seed, biome).cells;
  let now: number[] = [];
  for (let i = 0; i < cells.length; i++) if (cells[i] === B.Water && src[i] === B.Water) { w.wet[i] = WET; now.push(i); }
  while (now.length) {
    const next: number[] = [];
    for (const i of now) for (const [d, less] of [[-1, 1], [1, 1], [-W, 0]]) {
      const x = i % W, j = i + d, v = w.wet[i] - less;
      if (j < W || (d === -1 && x === 0) || (d === 1 && x === W - 1)) continue;
      if (cells[j] === B.Water && w.wet[j] < v) { w.wet[j] = v; next.push(j); }
    }
    now = next;
  }
  if (!pond) for (const [x, y] of flows(w)) w.dry[idx(x, y)] = 1;
  return w;
}

/** The first standing spot at column x, from the sky down. */
export function groundAt(w: World, x: number): number {
  for (let y = H - 1; y > 0; y--) if (solidAt(w, x, y)) return y + 1;
  return 1;
}

// ---------------------------------------------------------------- rules

export type Change = { x: number; y: number; from: B; to: B };

export function canDig(w: World, x: number, y: number): boolean {
  return inside(x, y) && BLOCKS[get(w, x, y)].dig;
}

/** Digs a block out, or scoops water up. Water beside a hole runs in on the next tick, so it can be blocked in time. */
export function dig(w: World, x: number, y: number): Change | null {
  if (!canDig(w, x, y)) return null;
  const i = idx(x, y), from = get(w, x, y);
  w.cells[i] = B.Air; w.placed[i] = 0; w.wet[i] = 0;
  w.dry[i] = from === B.Water ? 1 : 0;
  return { x, y, from, to: B.Air };
}

/** Player box in cells: feet at (px, py), width 0.7, height 1.6. */
export function overlapsBox(x: number, y: number, px: number, py: number): boolean {
  return x + 1 > px - 0.35 && x < px + 0.35 && y + 1 > py && y < py + 1.6;
}

export function canPlace(w: World, x: number, y: number, kind: B, player?: { x: number; y: number }): boolean {
  if (!inside(x, y) || y === 0) return false;
  const here = get(w, x, y);
  if (here !== B.Air && here !== B.Water && here !== B.Flower) return false;
  if (kind === B.Flower && !solidAt(w, x, y - 1)) return false;
  if (player && BLOCKS[kind].solid && overlapsBox(x, y, player.x, player.y)) return false;
  return true;
}

export function place(w: World, x: number, y: number, kind: B, player?: { x: number; y: number }): Change | null {
  if (!canPlace(w, x, y, kind, player)) return null;
  const from = get(w, x, y);
  w.cells[idx(x, y)] = kind;
  w.placed[idx(x, y)] = 1; w.wet[idx(x, y)] = 0;
  return { x, y, from, to: kind };
}

export const BLAST_R = 2.6;

/** TNT goes "boom": everything diggable nearby pops. Returns what popped and any TNT it set off. */
export function blast(w: World, cx: number, cy: number, r = BLAST_R): { popped: Change[]; chain: [number, number][] } {
  const popped: Change[] = [];
  const chain: [number, number][] = [];
  const R = Math.ceil(r);
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    if (dx * dx + dy * dy > r * r) continue;
    const x = cx + dx, y = cy + dy;
    if (!inside(x, y)) continue;
    const b = get(w, x, y);
    if (b === B.Tnt && (dx || dy)) { chain.push([x, y]); continue; }
    if (!BLOCKS[b].dig && !(dx === 0 && dy === 0)) continue;
    if (b === B.Water || b === B.Air) continue;
    w.cells[idx(x, y)] = B.Air;
    w.placed[idx(x, y)] = 0;
    popped.push({ x, y, from: b, to: B.Air });
  }
  return { popped, chain };
}

/** Sand and gravel-like blocks fall; returns the moves made this tick. */
export function settleSand(w: World): Change[] {
  const out: Change[] = [];
  for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) {
    if (get(w, x, y) !== B.Sand) continue;
    const below = get(w, x, y - 1);
    if (below === B.Air || below === B.Water) {
      w.cells[idx(x, y - 1)] = B.Sand; w.placed[idx(x, y - 1)] = w.placed[idx(x, y)];
      w.cells[idx(x, y)] = below; w.placed[idx(x, y)] = 0;
      w.wet[idx(x, y)] = w.wet[idx(x, y - 1)]; w.wet[idx(x, y - 1)] = 0;
      out.push({ x, y, from: B.Sand, to: below }, { x, y: y - 1, from: below, to: B.Sand });
    }
  }
  return out;
}

/** Where water would run to next, and how strong it would be there. It always falls; it spreads sideways until it is weak. */
function flows(w: World): [number, number, number][] {
  const out: [number, number, number][] = [];
  const free = (x: number, y: number) => inside(x, y) && y > 0 && get(w, x, y) === B.Air && !w.dry[idx(x, y)];
  for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) {
    if (get(w, x, y) !== B.Water) continue;
    const v = w.wet[idx(x, y)], under = get(w, x, y - 1);
    if (under === B.Air) { if (free(x, y - 1)) out.push([x, y - 1, v]); }
    else if (v > 0 && (solidAt(w, x, y - 1) || under === B.Water)) {
      for (const dx of [-1, 1]) if (free(x + dx, y) && (solidAt(w, x + dx, y - 1) || get(w, x + dx, y - 1) === B.Water || free(x + dx, y - 1))) out.push([x + dx, y, v - 1]);
    }
  }
  return out;
}

/** Water runs one step on, down into holes and sideways, but never more than WET blocks from the pond. */
export function flowWater(w: World): Change[] {
  const out: Change[] = [];
  for (const [x, y, v] of flows(w)) {
    const i = idx(x, y);
    if (w.cells[i] === B.Water) { w.wet[i] = Math.max(w.wet[i], v); continue; }
    w.cells[i] = B.Water; w.wet[i] = v;
    out.push({ x, y, from: B.Air, to: B.Water });
  }
  return out;
}

// ---------------------------------------------------------------- build snapshot (for the quarry)

export interface Snapshot { w: number; h: number; cells: string }

export const SNAP_MAX_W = 14;
export const SNAP_MAX_H = 12;

/** The child's own blocks, cropped to a small window round the biggest heap of them. */
export function snapshot(wd: World): Snapshot | null {
  const pts: [number, number][] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (wd.placed[idx(x, y)] && wd.cells[idx(x, y)] !== B.Air) pts.push([x, y]);
  if (pts.length < 3) return null;
  // Centre on the densest column window
  let bestX = pts[0][0], bestN = -1;
  for (let x0 = 0; x0 < W; x0++) {
    const n = pts.filter(([x]) => x >= x0 && x < x0 + SNAP_MAX_W).length;
    if (n > bestN) { bestN = n; bestX = x0; }
  }
  const inWin = pts.filter(([x]) => x >= bestX && x < bestX + SNAP_MAX_W);
  let minX = Math.min(...inWin.map((p) => p[0])), maxX = Math.max(...inWin.map((p) => p[0]));
  let minY = Math.min(...inWin.map((p) => p[1]));
  let maxY = Math.max(...inWin.map((p) => p[1]));
  if (maxY - minY + 1 > SNAP_MAX_H) maxY = minY + SNAP_MAX_H - 1;
  if (maxX - minX + 1 > SNAP_MAX_W) maxX = minX + SNAP_MAX_W - 1;
  const w = maxX - minX + 1, h = maxY - minY + 1;
  let cells = '';
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const cx = minX + x, cy = minY + y;
    cells += wd.placed[idx(cx, cy)] ? String.fromCharCode(65 + wd.cells[idx(cx, cy)]) : '.';
  }
  return { w, h, cells };
}

export const placedCount = (w: World) => { let n = 0; for (let i = 0; i < w.placed.length; i++) if (w.placed[i] && w.cells[i] !== B.Air) n++; return n; };

// ---------------------------------------------------------------- saving

/** Run-length text: "A3B12..." style, small enough for localStorage. */
export function encode(a: Uint8Array): string {
  let out = '';
  for (let i = 0; i < a.length;) {
    let j = i;
    while (j < a.length && a[j] === a[i] && j - i < 999) j++;
    out += String.fromCharCode(65 + a[i]) + (j - i > 1 ? String(j - i) : '');
    i = j;
  }
  return out;
}

export function decode(s: string, len: number): Uint8Array | null {
  const a = new Uint8Array(len);
  let i = 0;
  const re = /([A-Z])(\d*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    const v = m[1].charCodeAt(0) - 65, n = m[2] ? Number(m[2]) : 1;
    if (v >= BLOCK_COUNT || i + n > len) return null;
    a.fill(v, i, i + n);
    i += n;
  }
  return i === len ? a : null;
}
