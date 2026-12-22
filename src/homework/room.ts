/**
 * The plan of the classroom: four corners with a rug each, where every table
 * stands, how to walk round them, and when standing still opens one. Plain
 * numbers only, so the tests can check it without drawing anything.
 */
import type { Child } from '../family/family';
import { PAL } from '../core/palette';
import { shownTables, type ActivityId } from './activities';

export interface Spot { x: number; z: number }
export interface Corner extends Spot { id: 'maths' | 'words' | 'world' | 'arcade'; colour: string; tables: ActivityId[] }
export interface Place extends Spot { id: ActivityId; corner: Corner['id'] }

export const ROOM = { w: 24, d: 15 };
export const DOOR: Spot = { x: 4.4, z: -ROOM.d / 2 + 0.6 };
/** The sticker cupboard, between the whiteboard and the door. */
export const CUPBOARD: Spot = { x: 2.4, z: -ROOM.d / 2 + 0.6 };
export const RUG = 3.2;
/** A table top, and the child's own width. */
export const TABLE_R = 1.2, BODY_R = 0.42;

/** Front is nearest the camera. Each corner opens towards the middle of the room. */
export const CORNERS: Corner[] = [
  { id: 'maths', x: -7.3, z: 2.7, colour: PAL.purple, tables: ['rocket', 'tables', 'maths3'] },
  { id: 'words', x: 7.3, z: 2.7, colour: PAL.pink, tables: ['spell', 'tricky'] },
  { id: 'world', x: -7.3, z: -2.7, colour: PAL.teal, tables: ['french', 'discover'] },
  { id: 'arcade', x: 7.3, z: -2.7, colour: PAL.plum, tables: ['arcade'] },
];

const ARC = 2.2, APART = 2 * Math.asin(3 / 2 / ARC);

/** Every table the child has, on an arc round its corner's rug, 3 m from the next. */
export function layoutFor(c: Child): Place[] {
  const have = shownTables(c);
  return CORNERS.flatMap((k) => {
    const ids = k.tables.filter((id) => have.includes(id));
    const out = Math.atan2(Math.sign(k.z), Math.sign(k.x));
    // Turning so that the first table is always the one on the left
    const turn = k.z > 0 ? -1 : 1;
    return ids.map((id, i) => {
      const a = out + turn * (i - (ids.length - 1) / 2) * APART;
      return { id, x: k.x + Math.cos(a) * ARC, z: k.z + Math.sin(a) * ARC, corner: k.id };
    });
  });
}

/** Where to stand at a table: on its rug's side. */
export function standAt(t: Place): Spot {
  const k = CORNERS.find((x) => x.id === t.corner)!;
  const d = Math.hypot(k.x - t.x, k.z - t.z);
  return { x: t.x + ((k.x - t.x) / d) * 1.75, z: t.z + ((k.z - t.z) / d) * 1.75 };
}

/** Keeps a spot inside the walls and off the tables. */
export function keepIn(p: Spot, tables: Spot[]): void {
  p.x = Math.max(-ROOM.w / 2 + 0.6, Math.min(ROOM.w / 2 - 0.6, p.x));
  p.z = Math.max(-ROOM.d / 2 + 0.75, Math.min(ROOM.d / 2 - 0.6, p.z));
  for (const t of tables) {
    const dx = p.x - t.x, dz = p.z - t.z, d = Math.hypot(dx, dz), min = TABLE_R + BODY_R;
    if (d < min) { const k = d > 1e-4 ? min / d : 0; p.x = k ? t.x + dx * k : t.x; p.z = k ? t.z + dz * k : t.z + min; }
  }
}

/** How near the straight walk from a to b comes to a table. */
export function passes(a: Spot, b: Spot, t: Spot): number {
  const dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz;
  const k = l ? Math.max(0, Math.min(1, ((t.x - a.x) * dx + (t.z - a.z) * dz) / l)) : 0;
  return Math.hypot(a.x + dx * k - t.x, a.z + dz * k - t.z);
}

/** The shortest way round the tables, never through one. */
export function route(from: Spot, to: Spot, tables: Spot[]): Spot[] {
  const end = { ...to };
  keepIn(end, tables);
  const near = (p: Spot, t: Spot) => Math.hypot(p.x - t.x, p.z - t.z);
  // Starting or stopping right beside a table is fine, so long as the walk gets no closer to it
  const clear = (a: Spot, b: Spot) => tables.every((t) => passes(a, b, t) >= Math.min(TABLE_R + BODY_R, near(a, t), near(b, t)) - 0.02);
  if (clear(from, end)) return [end];
  const nodes: Spot[] = [{ ...from }, end];
  for (const t of tables) for (let i = 0; i < 8; i++) {
    const p = { x: t.x + Math.cos((i * Math.PI) / 4) * 1.85, z: t.z + Math.sin((i * Math.PI) / 4) * 1.85 }, q = { ...p };
    keepIn(q, tables);
    if (Math.hypot(p.x - q.x, p.z - q.z) < 0.01) nodes.push(p);
  }
  const cost = nodes.map((_, i) => (i ? Infinity : 0)), back = nodes.map(() => -1), done = new Set<number>();
  for (;;) {
    let at = -1;
    cost.forEach((c, i) => { if (!done.has(i) && c < Infinity && (at < 0 || c < cost[at])) at = i; });
    if (at < 0 || at === 1) break;
    done.add(at);
    nodes.forEach((n, i) => {
      const c = cost[at] + Math.hypot(n.x - nodes[at].x, n.z - nodes[at].z);
      if (!done.has(i) && c < cost[i] && clear(nodes[at], n)) { cost[i] = c; back[i] = at; }
    });
  }
  const way: Spot[] = [];
  for (let i = 1; i > 0; i = back[i]) way.unshift(nodes[i]);
  return way;
}

/** Stopping next to something for half a second opens it; walking past never does. */
export const WAIT = 0.5;
export interface Dwell { near: boolean; held: number }
export function dwell(d: Dwell, dt: number, now: { dist: number; range: number; speed: number; facing: number }): boolean {
  if (d.near) {
    d.held = 0;
    if (now.dist > 2.6) d.near = false;
    return false;
  }
  if (now.dist > now.range || now.speed >= 0.3 || now.facing <= 0.3) { d.held = 0; return false; }
  d.held += dt;
  if (d.held < WAIT) return false;
  d.near = true; d.held = 0;
  return true;
}
