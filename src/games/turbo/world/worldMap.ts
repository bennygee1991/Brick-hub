/**
 * The drivable Turbo Town world, worked out from the town and track data:
 * the town (a paved disc with its ring road, avenues and the fountain
 * square), each place's building with a drive-in door pad, roads out to every
 * circuit, each circuit's fenced compound with a gate where its road arrives,
 * and trees in the countryside between. No Three.js: WorldSense drives on
 * it, townModel.ts draws it.
 * Metres from the town centre; x east, z south.
 */
import type { DriveGround } from '../race/kart';
import type { Spot } from '../race/trackSense';
import { PLACES, ROADS, TOWN_RADIUS, type Place, type PlaceId } from './town';
import { TRACKS, sampleCurve, type TrackDef } from './tracks';

export interface Box { x0: number; z0: number; x1: number; z1: number }
export interface Seg { a: [number, number]; b: [number, number]; w: number }
export interface Circle { x: number; z: number; r: number }
/** Somewhere you drive onto to go in: a shop door, the launch pad, or a circuit gate. */
export interface Pad { kind: 'place' | 'gate'; id: string; name: string; x: number; z: number; w: number; d: number; /** facing, radians (the way in) */ h: number }
export interface Building { place: Place; box: Box; doorX: number; doorZ: number; doorH: number }
export interface Compound { track: TrackDef; box: Box; gate: Pad; road: Seg[] }

/** The paved town disc. */
export const TOWN_PAVED = TOWN_RADIUS + 18;
/** How far the world goes before the hedge round the edge. */
export const WORLD_RADIUS = 680;

const DOOR_DIR: Record<Place['door'], [number, number]> = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
/** Heading that faces direction (dx, dz): the car faces (sin h, cos h). */
const headingOf = (dx: number, dz: number) => Math.atan2(dx, dz);

function mulberry(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function distToSeg(x: number, z: number, s: Seg): number {
  const [ax, az] = s.a, [bx, bz] = s.b;
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
  return Math.hypot(x - (ax + dx * t), z - (az + dz * t));
}
const inBox = (b: Box, x: number, z: number, m = 0) => x >= b.x0 - m && x <= b.x1 + m && z >= b.z0 - m && z <= b.z1 + m;

/**
 * Roads that can't go straight from the ring to their circuit: where they
 * leave the ring, the corners on the way, and the way they head into the gate.
 */
const ROUTES: Record<string, { pts: [number, number][]; dir: [number, number] }> = {
  // Straight down past the Race Club's east side
  sunny: { pts: [[40, -82]], dir: [0, -1] },
  // Out of the north-west corner, down the gap between Jungle Falls and Sunny Speedway
  meadows: { pts: [[-82, -82], [-156, -156]], dir: [0, -1] },
};

/** Where a ray from (ox, oz) first meets a box (slab method), or null. */
function rayIntoBox(dx: number, dz: number, b: Box, ox = 0, oz = 0): number | null {
  let t0 = 0, t1 = Infinity;
  for (const [d, lo, hi] of [[dx, b.x0 - ox, b.x1 - ox], [dz, b.z0 - oz, b.z1 - oz]] as const) {
    if (Math.abs(d) < 1e-9) { if (0 < lo || 0 > hi) return null; continue; }
    let a = lo / d, c = hi / d; if (a > c) [a, c] = [c, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, c);
  }
  return t0 <= t1 ? t0 : null;
}

export interface World {
  buildings: Building[];
  pads: Pad[];
  compounds: Compound[];
  roads: Seg[];
  circles: Circle[];
  trees: Circle[];
  /** The launch pad's rocket. */
  rocket: Circle;
  fountain: Circle;
  practiceCones: Circle[];
  lamps: Circle[];
  /** Show cars on turntables in front of the Showroom. */
  displays: (Circle & { id: string; h: number })[];
}

/** The slalom on the Practice Lot, driven from east to west: start and finish lines (x), the middle line (z) and the cones. */
export const SLALOM = (() => {
  const p = PLACES.find((x) => x.id === 'practice')!;
  return { start: p.x + 17, finish: p.x - 22, z: p.z, cones: [0, 1, 2, 3].map((i): Circle => ({ x: p.x + 9 - i * 9, z: p.z, r: 0.5 })) };
})();

function buildWorld(): World {
  const buildings: Building[] = [];
  const pads: Pad[] = [];
  const circles: Circle[] = [];
  const fountain = { x: 0, z: 0, r: 7 };
  circles.push(fountain);
  let rocket: Circle = { x: 0, z: 0, r: 0 };
  const practiceCones: Circle[] = [];

  for (const p of PLACES) {
    const [ddx, ddz] = DOOR_DIR[p.door];
    if (p.id === 'square') continue;
    if (p.id === 'launchpad') {
      // The rocket stands at the back of the pad; drive onto the front half to blast off
      rocket = { x: p.x - ddx * p.w * 0.22, z: p.z - ddz * p.d * 0.22, r: 4.5 };
      circles.push(rocket);
      pads.push({ kind: 'place', id: p.id, name: p.name, x: p.x + ddx * p.w * 0.18, z: p.z + ddz * p.d * 0.18, w: 14, d: 14, h: headingOf(-ddx, -ddz) });
      continue;
    }
    if (p.id === 'practice') {
      // An open lot with a line of cones to weave past, and its pad to one side of the way in
      practiceCones.push(...SLALOM.cones);
      pads.push({ kind: 'place', id: p.id, name: p.name, x: p.x + p.w / 2 - 7, z: p.z + p.d / 2 - 7, w: 10, d: 10, h: headingOf(-ddx, -ddz) });
      continue;
    }
    // The building fills the back of the lot; the front is a forecourt with the door pad
    const FORE = 12, SIDE = 3, BACK = 2;
    const x0 = p.x - p.w / 2, x1 = p.x + p.w / 2, z0 = p.z - p.d / 2, z1 = p.z + p.d / 2;
    const box: Box = {
      x0: x0 + (ddx < 0 ? FORE : ddx > 0 ? BACK : SIDE), x1: x1 - (ddx > 0 ? FORE : ddx < 0 ? BACK : SIDE),
      z0: z0 + (ddz < 0 ? FORE : ddz > 0 ? BACK : SIDE), z1: z1 - (ddz > 0 ? FORE : ddz < 0 ? BACK : SIDE),
    };
    const faceX = ddx > 0 ? box.x1 : ddx < 0 ? box.x0 : p.x, faceZ = ddz > 0 ? box.z1 : ddz < 0 ? box.z0 : p.z;
    buildings.push({ place: p, box, doorX: faceX, doorZ: faceZ, doorH: headingOf(-ddx, -ddz) });
    pads.push({ kind: 'place', id: p.id, name: p.name, x: faceX + ddx * 4.5, z: faceZ + ddz * 4.5, w: ddx ? 8 : 12, d: ddx ? 12 : 8, h: headingOf(-ddx, -ddz) });
  }

  // Lamp posts along the avenues, on the pavement
  const lamps: Circle[] = [];
  for (const d of [-60, -30, 30, 60]) for (const sd of [-1, 1]) lamps.push({ x: sd * 9.5, z: d, r: 0.35 }, { x: d, z: sd * 9.5, r: 0.35 });
  circles.push(...lamps);
  // Two cars on turntables on the Showroom forecourt, either side of the door
  const displays: World['displays'] = [];
  const show = buildings.find((b) => b.place.id === 'showroom');
  if (show) for (const [dx, id] of [[-12, 'vroom'], [12, 'pocketgp']] as const) {
    const d = { x: show.doorX + dx, z: show.doorZ + 5, r: 2.6, id, h: show.doorH + Math.PI + (dx < 0 ? 0.6 : -0.6) };
    displays.push(d); circles.push(d);
  }

  // Roads out to the circuits, ending at a gate in each compound's fence
  const roads: Seg[] = ROADS.map((r) => ({ ...r }));
  const compounds: Compound[] = [];
  for (const t of TRACKS) {
    if (t.world.gate !== 'road') continue;
    const sm = sampleCurve(t.loop, true, 4);
    const xs = sm.map((p) => p.x + t.world.x), zs = sm.map((p) => p.z + t.world.z);
    const M = t.width / 2 + 16;
    const box: Box = { x0: Math.min(...xs) - M, x1: Math.max(...xs) + M, z0: Math.min(...zs) - M, z1: Math.max(...zs) + M };
    // Aim the road at the nearest part of the circuit, as on the world map, unless it has a set route
    let route = ROUTES[t.id];
    if (!route) {
      let bi = 0, bd = Infinity;
      sm.forEach((p, i) => { const d = (p.x + t.world.x) ** 2 + (p.z + t.world.z) ** 2; if (d < bd) { bd = d; bi = i; } });
      const tx = sm[bi].x + t.world.x, tz = sm[bi].z + t.world.z, tl = Math.hypot(tx, tz);
      const dx = tx / tl, dz = tz / tl;
      // Start on the town's ring road (a square at +-82)
      const ring = 82 / Math.max(Math.abs(dx), Math.abs(dz));
      route = { pts: [[dx * ring, dz * ring]], dir: [dx, dz] };
    }
    const [lx, lz] = route.pts[route.pts.length - 1];
    const [dx, dz] = route.dir;
    const tIn = rayIntoBox(dx, dz, box, lx, lz) ?? 0;
    const end: [number, number] = [lx + dx * tIn, lz + dz * tIn];
    const pts = [...route.pts, end];
    const road: Seg[] = pts.slice(1).map((b, i) => ({ a: pts[i], b, w: 12 }));
    // Round off the corners so cars don't clip them
    for (const p of route.pts.slice(1)) road.push({ a: p, b: p, w: 12 });
    roads.push(...road);
    const gate: Pad = { kind: 'gate', id: t.id, name: t.name, x: end[0] - dx * 5, z: end[1] - dz * 5, w: Math.abs(dx) > 0.7 ? 8 : 12, d: Math.abs(dx) > 0.7 ? 12 : 8, h: headingOf(dx, dz) };
    pads.push(gate);
    compounds.push({ track: t, box, gate, road });
  }

  // Trees in the countryside, clear of roads, the town and the compounds
  const rnd = mulberry(7);
  const trees: Circle[] = [];
  for (let i = 0; i < 2000 && trees.length < 220; i++) {
    const a = rnd() * Math.PI * 2, d = TOWN_PAVED + 20 + rnd() * (WORLD_RADIUS - TOWN_PAVED - 40);
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (roads.some((r) => distToSeg(x, z, r) < r.w / 2 + 7)) continue;
    if (compounds.some((c) => inBox(c.box, x, z, 6))) continue;
    if (trees.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < 49)) continue;
    trees.push({ x, z, r: 0.9 });
  }
  // None on or right beside the Practice Lot
  const lot = PLACES.find((p) => p.id === 'practice')!;
  const clear = trees.filter((t) => Math.abs(t.x - lot.x) > lot.w / 2 + 6 || Math.abs(t.z - lot.z) > lot.d / 2 + 6);
  return { buildings, pads, compounds, roads, circles, trees: clear, rocket, fountain, practiceCones, lamps, displays };
}

export const WORLD = buildWorld();

/** Which pad (door, launch pad or gate) a point is on, if any. */
export function padAt(x: number, z: number): Pad | null {
  for (const p of WORLD.pads) if (Math.abs(x - p.x) <= p.w / 2 && Math.abs(z - p.z) <= p.d / 2) return p;
  return null;
}

/** A friendly name for where a point is, for the HUD. */
export function areaName(x: number, z: number): string {
  for (const p of PLACES) {
    if (p.id === 'square' ? Math.hypot(x, z) < 22 : Math.abs(x - p.x) <= p.w / 2 && Math.abs(z - p.z) <= p.d / 2) return p.name;
  }
  if (Math.hypot(x, z) < TOWN_PAVED) return 'Turbo Town';
  for (const c of WORLD.compounds) if (c.road.some((r) => distToSeg(x, z, r) < 30)) return `Road to ${c.track.name}`;
  return 'The countryside';
}

/** The Practice Lot is tarmac, though it is outside the paved town. */
const LOT = PLACES.find((p) => p.id === 'practice')!;
const onLot = (x: number, z: number) => Math.abs(x - LOT.x) <= LOT.w / 2 && Math.abs(z - LOT.z) <= LOT.d / 2;

/** The town as something to drive on: paved town, roads and grass; buildings, fences, trees and the hedge to bump. */
export class WorldSense implements DriveGround {
  locate(x: number, z: number): Spot {
    const paved = Math.hypot(x, z) < TOWN_PAVED || WORLD.roads.some((r) => distToSeg(x, z, r) <= r.w / 2) || onLot(x, z);
    return { i: 0, lat: 0, along: 0, h: 0, slope: 0, tx: 0, tz: 0, surface: paved ? 'road' : 'runoff' };
  }

  contact(x: number, z: number, r: number): { nx: number; nz: number; over: number } | null {
    let best: { nx: number; nz: number; over: number } | null = null;
    const take = (nx: number, nz: number, over: number) => { if (over > 0 && (!best || over > best.over)) best = { nx, nz, over }; };
    const box = (b: Box) => {
      if (!inBox(b, x, z, r)) return;
      const cx = Math.max(b.x0, Math.min(b.x1, x)), cz = Math.max(b.z0, Math.min(b.z1, z));
      const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
      if (d > 1e-6) { take(dx / d, dz / d, r - d); return; }
      // Centre inside the box: out the nearest side
      const opts: [number, number, number][] = [[-1, 0, x - b.x0], [1, 0, b.x1 - x], [0, -1, z - b.z0], [0, 1, b.z1 - z]];
      const [nx, nz, pen] = opts.sort((a, c) => a[2] - c[2])[0];
      take(nx, nz, pen + r);
    };
    const circ = (c: Circle) => {
      const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz);
      if (d < c.r + r && d > 1e-6) take(dx / d, dz / d, c.r + r - d);
    };
    for (const b of WORLD.buildings) box(b.box);
    for (const c of WORLD.compounds) box(c.box);
    for (const c of WORLD.circles) circ(c);
    for (const c of WORLD.practiceCones) circ(c);
    if (Math.hypot(x, z) > TOWN_PAVED + 10) for (const t of WORLD.trees) if (Math.abs(t.x - x) < 4 && Math.abs(t.z - z) < 4) circ(t);
    const d = Math.hypot(x, z);
    if (d > WORLD_RADIUS - r) take(-x / d, -z / d, d - (WORLD_RADIUS - r));
    return best;
  }

  boostHere(): boolean { return false; }

  /** Back to the town square, facing north up the avenue. */
  rescueAt(): { x: number; z: number; h: number } { return { x: 0, z: 30, h: Math.PI }; }
}

export const placeById = (id: PlaceId) => PLACES.find((p) => p.id === id)!;
