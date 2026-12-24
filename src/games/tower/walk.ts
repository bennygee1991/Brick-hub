/**
 * Tumbledown Tower: walking to where a finger tapped. Finds a way round the
 * furniture, and through an open door if that is what was tapped.
 */
import * as THREE from 'three';
import { pickRay } from '../../core/bake';
import { sfx } from '../../core/audio';
import { blocked, ROOM, type BuiltRoom } from './room';
import type { Dir } from './rules';
import { WICK_R, clone, type Session } from './session';

const CELL = 0.4, PAD = WICK_R + 0.06;
const NX = Math.floor((ROOM.hw * 2 - PAD * 2) / CELL) + 1, NZ = Math.floor((ROOM.hd * 2 - PAD * 2) / CELL) + 1;
const X0 = -((NX - 1) * CELL) / 2, Z0 = -((NZ - 1) * CELL) / 2;
export interface Spot2 { x: number; z: number }

/** Whether Wick can stand here: not in or right up against furniture. */
export function roomFor(x: number, z: number, room: Pick<BuiltRoom, 'solids'>, r = PAD): boolean {
  for (const s of room.solids) {
    if (s.kind === 'circle') { if (Math.hypot(x - s.x, z - s.z) < s.r + r) return false; }
    else if (Math.hypot(Math.max(0, Math.abs(x - s.x) - s.hx), Math.max(0, Math.abs(z - s.z) - s.hz)) < r) return false;
  }
  return true;
}
/** Nothing in the way of a straight line (for walking, or `r` small for a puff). */
export function clearLine(a: Spot2, b: Spot2, room: Pick<BuiltRoom, 'solids'>, r = PAD - 0.03): boolean {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.2);
  for (let k = 1; k < n; k++) if (!roomFor(a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n, room, r)) return false;
  return true;
}
/** The corners to walk by, ending at `to` or as near to it as there is room to stand. */
export function wayTo(from: Spot2, to: Spot2, room: Pick<BuiltRoom, 'solids'>): Spot2[] {
  const cell = (p: Spot2) => [Math.max(0, Math.min(NX - 1, Math.round((p.x - X0) / CELL))), Math.max(0, Math.min(NZ - 1, Math.round((p.z - Z0) / CELL)))];
  const at = (i: number): Spot2 => ({ x: X0 + (i % NX) * CELL, z: Z0 + Math.floor(i / NX) * CELL });
  const free = new Uint8Array(NX * NZ);
  for (let i = 0; i < free.length; i++) { const p = at(i); free[i] = roomFor(p.x, p.z, room) ? 1 : 0; }
  const [sx, sz] = cell(from), start = sx + sz * NX;
  const prev = new Int32Array(NX * NZ).fill(-2);
  prev[start] = -1;
  const q = [start];
  let best = start, bestD = Infinity;
  for (let k = 0; k < q.length; k++) {
    const i = q[k], p = at(i), d = Math.hypot(p.x - to.x, p.z - to.z);
    if (d < bestD - 1e-6) { bestD = d; best = i; }
    const cx = i % NX, cz = Math.floor(i / NX);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const ax = cx + dx, az = cz + dz, n = ax + az * NX;
      if (ax < 0 || az < 0 || ax >= NX || az >= NZ || prev[n] !== -2 || !free[n]) continue;
      if (dx && dz && (!free[cx + dx + cz * NX] || !free[cx + az * NX])) continue;
      prev[n] = i; q.push(n);
    }
  }
  const cells: Spot2[] = [];
  for (let i = best; i >= 0; i = prev[i]) cells.unshift(at(i));
  if (roomFor(to.x, to.z, room) && bestD < CELL) cells.push({ ...to });
  const out: Spot2[] = [];
  let here = from, k = 0;
  while (k < cells.length) {
    let far = k;
    for (let j = cells.length - 1; j > k; j--) if (clearLine(here, cells[j], room)) { far = j; break; }
    out.push(cells[far]); here = cells[far]; k = far + 1;
  }
  return out;
}

const OUT: Record<Dir, Spot2> = { n: { x: 0, z: -ROOM.hd - 1.5 }, s: { x: 0, z: ROOM.hd + 1.5 }, e: { x: ROOM.hw + 1.5, z: 0 }, w: { x: -ROOM.hw - 1.5, z: 0 } };
/** The door at a tapped spot (the doorway, or the wall and floor just by it), if there is one. */
export function doorNear(p: Spot2, doors: Partial<Record<Dir, unknown>>): Dir | null {
  const wide = ROOM.door + 0.5;
  if (p.z < -ROOM.hd + 0.5 && Math.abs(p.x) < wide && doors.n !== undefined) return 'n';
  if (p.z > ROOM.hd - 0.5 && Math.abs(p.x) < wide && doors.s !== undefined) return 's';
  if (p.x > ROOM.hw - 0.5 && Math.abs(p.z) < wide && doors.e !== undefined) return 'e';
  if (p.x < -ROOM.hw + 0.5 && Math.abs(p.z) < wide && doors.w !== undefined) return 'w';
  return null;
}

/** Sends Wick to a spot, or through a door there if the doors are open. */
export function walkTo(s: Session, p: Spot2, show = false): void {
  if (!s.room) return;
  const open = s.run ? s.run.cleared.has(s.run.roomId) : true;
  const d = open ? doorNear(p, s.room.doors) : null;
  const inside = d ? s.room.doorAt(d) : { x: Math.max(-ROOM.hw + 0.6, Math.min(ROOM.hw - 0.6, p.x)), z: Math.max(-ROOM.hd + 0.6, Math.min(ROOM.hd - 0.6, p.z)) };
  s.walk = wayTo(s.pos, inside, s.room);
  if (d) s.walk.push({ x: OUT[d].x ? inside.x : 0, z: OUT[d].z ? inside.z : 0 }, OUT[d]);
  s.walkT = 0;
  if (!show) return;
  // A ring where the finger went
  const end = d ? inside : s.walk[s.walk.length - 1] ?? inside;
  const ring = clone('tap', () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.52, 28), new THREE.MeshBasicMaterial({ color: '#FFD84D', transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; return m; });
  ring.position.set(end.x, 0.07, end.z);
  s.world.add(ring);
  let k = 0;
  s.effects.push((dt) => { k += dt * 2; ring.scale.setScalar(1.25 - k * 0.5); ring.visible = k < 1; if (k >= 1) { s.world.remove(ring); return false; } return true; });
}

/** Which way to push the stick to carry on along the walk. Gives up if something is in the way for a second. */
export function stepWalk(s: Session, dt: number): { x: number; z: number } | null {
  if (!s.walk?.length) return null;
  let to = s.walk[0], d = Math.hypot(to.x - s.pos.x, to.z - s.pos.z);
  while (d < (s.walk.length > 1 ? 0.3 : 0.18)) { s.walk.shift(); if (!s.walk.length) { s.walk = null; return null; } to = s.walk[0]; d = Math.hypot(to.x - s.pos.x, to.z - s.pos.z); s.walkT = 0; }
  if (Math.hypot(s.vel.x, s.vel.z) < 1) { s.walkT += dt; if (s.walkT > 1) { s.walk = null; return null; } }
  const slow = s.walk.length === 1 ? Math.min(1, 0.35 + d) : 1;
  return { x: ((to.x - s.pos.x) / d) * slow, z: ((to.z - s.pos.z) / d) * slow };
}

const ray = pickRay(), ndc = new THREE.Vector2(), flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
/** A tap on the picture: walk there. The wall round a door counts as the door. */
export function tapWalk(s: Session, e: { clientX: number; clientY: number }): void {
  if (s.state !== 'room' && s.state !== 'camp') return;
  const r = s.stage.renderer.domElement.getBoundingClientRect(), p = new THREE.Vector3();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, s.stage.camera);
  if (!ray.ray.intersectPlane(flat, p)) return;
  sfx('tap');
  walkTo(s, p, true);
}
/** Whether a puff would get from here to there. */
export const canPuff = (s: Session, to: Spot2) => clearLine(s.pos, to, s.room!, 0.3) && !blocked(to.x, to.z, s.room!).hit;
