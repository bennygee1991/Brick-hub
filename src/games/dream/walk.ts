/** Walking about a room in Dream House (no Three.js): round the furniture, never through it. */
import { item, RX, RZ } from './catalog';
import { halfSize } from './house';
import type { Placed, Room } from './progress';

/** Units a second, and how wide an animal is. */
export const SPEED = 2.2, BODY = 0.32;
const CELL = 0.25;

export interface Box { x: number; z: number; hx: number; hz: number; it: Placed }
/** Stands in for the piece where a wall or staircase is in the way. */
export const NOTHING: Placed = { k: 'wall', x: 0, z: 0, r: 0, c: 0 };
export interface Spot { x: number; z: number }
/** The floor of a space: how far to its side walls, back and front, and the gaps in the side walls (0.5 either side of `z`). */
export interface Area { hx: number; back: number; front: number; gates: { side: -1 | 1; z: number }[] }
const ROOM: Area = { hx: RX, back: -RZ, front: RZ + 0.3, gates: [] };
let area = ROOM;
/** Everyone walks in one space at a time. Without one, it is a plain room. */
export function walkIn(a: Area | null): void { area = a ?? ROOM; }
/** How far across someone can go, that far forward: further in an archway. */
const across = (side: number, z: number, body: number) => (area.gates.some((g) => g.side === side && Math.abs(z - g.z) < 0.5) ? area.hx + 0.6 : area.hx - body);

/** What stands on the floor. Rugs and things on the wall are no trouble. */
export function boxes(room: Room): Box[] {
  return room.items.filter((it) => { const d = item(it.k); return d && !d.wall && !d.flat && it.on === undefined; }).map((it) => { const [hx, hz] = halfSize(it); return { x: it.x, z: it.z, hx, hz, it }; });
}

/** The way a piece faces: its front, as a step across and forwards. */
export const facing = (r: number): [number, number] => ([[0, 1], [-1, 0], [0, -1], [1, 0]] as [number, number][])[((r % 4) + 4) % 4];

/** Pushes someone standing at `p` out of the furniture and back inside the walls. Returns what they are leaning on, if anything. */
export function pushOut(p: Spot, all: Box[], body = BODY): Box | null {
  let leaning: Box | null = null;
  for (let turn = 0; turn < 3; turn++) {
    for (const b of all) {
      const nx = Math.max(b.x - b.hx, Math.min(b.x + b.hx, p.x)), nz = Math.max(b.z - b.hz, Math.min(b.z + b.hz, p.z));
      const dx = p.x - nx, dz = p.z - nz, d = Math.hypot(dx, dz);
      if (d >= body) continue;
      leaning = b;
      if (d > 1e-6) { p.x = nx + (dx / d) * body; p.z = nz + (dz / d) * body; continue; }
      // Right inside: out by the nearest side
      const out: [number, () => void][] = [
        [p.x - (b.x - b.hx), () => { p.x = b.x - b.hx - body; }], [b.x + b.hx - p.x, () => { p.x = b.x + b.hx + body; }],
        [p.z - (b.z - b.hz), () => { p.z = b.z - b.hz - body; }], [b.z + b.hz - p.z, () => { p.z = b.z + b.hz + body; }],
      ];
      out.sort((u, v) => u[0] - v[0])[0][1]();
    }
    p.z = Math.max(area.back + body, Math.min(area.front, p.z));
    // In an archway its sides are walls
    if (Math.abs(p.x) > area.hx - 0.05) for (const g of area.gates) if (g.side === Math.sign(p.x)) p.z = Math.max(g.z - 0.45, Math.min(g.z + 0.45, p.z));
    p.x = Math.max(-across(-1, p.z, body), Math.min(across(1, p.z, body), p.x));
  }
  return leaning;
}

export const isClear = (x: number, z: number, all: Box[], body = BODY - 0.02): boolean =>
  Math.abs(x) <= across(Math.sign(x), z, body) && z >= area.back + body && z <= area.front &&
  !all.some((b) => Math.hypot(x - Math.max(b.x - b.hx, Math.min(b.x + b.hx, x)), z - Math.max(b.z - b.hz, Math.min(b.z + b.hz, z))) < body);

const NX = Math.round((RX * 2) / CELL) + 1, NZ = Math.round((RZ * 2) / CELL) + 2;
const at = (i: number): Spot => ({ x: -RX + (i % NX) * CELL, z: -RZ + Math.floor(i / NX) * CELL });

/** The way round the furniture from one place to another. If it can't be reached, it goes as near as it can. */
export function path(from: Spot, to: Spot, all: Box[]): Spot[] {
  const straight = (a: Spot, b: Spot) => {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.1);
    for (let i = 1; i <= n; i++) if (!isClear(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, all)) return false;
    return true;
  };
  if (straight(from, to)) return [{ ...to }];
  const open = Array.from({ length: NX * NZ }, (_, i) => { const p = at(i); return isClear(p.x, p.z, all); });
  const near = (p: Spot) => { let best = -1, d = Infinity; for (let i = 0; i < open.length; i++) if (open[i]) { const q = at(i), e = Math.hypot(q.x - p.x, q.z - p.z); if (e < d) { d = e; best = i; } } return best; };
  const start = near(from);
  if (start < 0) return [];
  // Spread out from the start until everywhere that can be reached has been
  const back = new Int32Array(open.length).fill(-1), cost = new Float64Array(open.length).fill(Infinity);
  cost[start] = 0;
  const todo = [start];
  while (todo.length) {
    let k = 0;
    for (let i = 1; i < todo.length; i++) if (cost[todo[i]] < cost[todo[k]]) k = i;
    const c = todo.splice(k, 1)[0], cx = c % NX, cz = Math.floor(c / NX);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const x = cx + dx, z = cz + dz, n = z * NX + x;
      if ((!dx && !dz) || x < 0 || z < 0 || x >= NX || z >= NZ || !open[n]) continue;
      if (dx && dz && (!open[cz * NX + x] || !open[z * NX + cx])) continue;
      const g = cost[c] + (dx && dz ? 1.414 : 1);
      if (g < cost[n] - 1e-9) { if (cost[n] === Infinity) todo.push(n); cost[n] = g; back[n] = c; }
    }
  }
  let goal = start, d = Infinity;
  for (let i = 0; i < open.length; i++) if (cost[i] < Infinity) { const q = at(i), e = Math.hypot(q.x - to.x, q.z - to.z); if (e < d - 1e-9) { d = e; goal = i; } }
  const way: Spot[] = [];
  for (let c = goal; c !== -1 && c !== start; c = back[c]) way.unshift(at(c));
  if (isClear(to.x, to.z, all) && d < CELL) way.push({ ...to });
  // Straighten it: skip any corner that isn't needed
  const out: Spot[] = [];
  let here = from;
  for (let i = 0; i < way.length;) {
    let j = way.length - 1;
    while (j > i && !straight(here, way[j])) j--;
    out.push(way[j]); here = way[j]; i = j + 1;
  }
  return out;
}

/**
 * Where to stand to play with a piece: right in front to climb on, or beside it to do something with it,
 * so that it can still be seen. If that can't be reached, whichever side can.
 */
export function standBy(it: Placed, all: Box[], from: Spot, climb = true): Spot {
  const def = item(it.k)!, [hx, hz] = halfSize(it), gap = BODY + 0.08;
  if (def.wall) return { x: Math.max(-RX + BODY, it.x - (climb ? 0 : hx + 0.2)), z: -RZ + BODY + 0.3 };
  if (def.flat) return { x: it.x, z: it.z };
  const [fx, fz] = facing(it.r);
  const sides: [number, number][] = [[fx, fz], [fz, fx], [-fz, -fx], [-fx, -fz]];
  const spots = sides.map(([x, z]) => ({ x: it.x + x * (hx + gap), z: it.z + z * (hz + gap) }));
  // Beside it near the front, on the left first because the room is seen from the right
  if (!climb) spots.unshift(...[-1, 1].map((s) => ({ x: it.x + (fx ? fx * hx * 0.4 : s * (hx + gap)), z: it.z + (fz ? fz * hz * 0.4 : s * (hz + gap)) })));
  return spots.find((p) => {
    if (!isClear(p.x, p.z, all)) return false;
    const w = path(from, p, all), end = w[w.length - 1] ?? from;
    return Math.hypot(end.x - p.x, end.z - p.z) < 0.3;
  }) ?? spots[0];
}

/** Someone walking: by the stick, or along a path. */
export class Walker {
  x = 0; z = 0;
  /** Which way they look, in turns round the y axis (0 is towards the front). */
  dir = 0;
  way: Spot[] = [];
  /** What they are walking into with the stick, and for how long. */
  leaning: Box | null = null;
  leanFor = 0;
  private stuck = 0;

  put(x: number, z: number, all: Box[]): void { this.x = x; this.z = z; this.way = []; this.leaning = null; this.leanFor = 0; pushOut(this, all); }
  go(to: Spot, all: Box[]): void { this.way = path(this, to, all); this.stuck = 0; }

  /** Moves on by `dt`. Returns how fast it is going (0 to 1). `arrived` is true when a path has just finished. */
  step(dt: number, stick: { x: number; y: number }, all: Box[]): { speed: number; arrived: boolean } {
    const push = Math.min(1, Math.hypot(stick.x, stick.y));
    let dx = 0, dz = 0, speed = 0, arrived = false;
    if (push > 0.12) { this.way = []; dx = stick.x / push; dz = -stick.y / push; speed = push; } else if (this.way.length) {
      const to = this.way[0];
      dx = to.x - this.x; dz = to.z - this.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.06) { this.way.shift(); arrived = !this.way.length; dx = dz = 0; speed = arrived ? 0 : 1; } else { dx /= d; dz /= d; speed = Math.min(1, d / (SPEED * dt)); }
    }
    if (speed && (dx || dz)) {
      const was = { x: this.x, z: this.z }, go = SPEED * speed * dt;
      this.x += dx * go; this.z += dz * go;
      const hit = pushOut(this, all);
      const moved = Math.hypot(this.x - was.x, this.z - was.z);
      if (this.way.length) { this.stuck = moved < go * 0.2 ? this.stuck + dt : 0; if (this.stuck > 0.5) { this.way = []; this.stuck = 0; arrived = true; } }
      // Walking into something: only counts when really pushing at it, not brushing past
      if (hit && push > 0.12 && moved < go * 0.75) { this.leanFor = this.leaning?.it === hit.it ? this.leanFor + dt : dt; this.leaning = hit; } else { this.leaning = null; this.leanFor = 0; }
      const want = Math.atan2(dx, dz);
      let turn = want - this.dir;
      while (turn > Math.PI) turn -= Math.PI * 2;
      while (turn < -Math.PI) turn += Math.PI * 2;
      this.dir += turn * Math.min(1, dt * 12);
    } else { this.leaning = null; this.leanFor = 0; }
    return { speed, arrived };
  }
}
