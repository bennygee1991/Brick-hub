/**
 * The trims on a level's platforms: turf hanging over the edges, earth
 * underneath, screws in the planks, and cog teeth on the ones that move. Blender pieces only: without them, the platforms
 * in world.ts are plain.
 */
import * as THREE from 'three';
import { painted, shape } from './art';
import type { PlatformDef } from './levels/types';

interface Spot { at: THREE.Vector3; turn: number; size: THREE.Vector3; colour?: string }
const spot = (x: number, y: number, z: number, turn = 0, size = new THREE.Vector3(1, 1, 1), colour?: string): Spot => ({ at: new THREE.Vector3(x, y, z), turn, size, colour });

/** One long edge, in pieces about 1 long. `out` is how far it sits from the middle. */
function edge(list: Spot[], len: number, out: number, turn: number, y: number, colour?: string) {
  const n = Math.max(1, Math.round(len));
  for (let i = 0; i < n; i++) {
    const along = (i + 0.5) * (len / n) - len / 2;
    list.push(spot(Math.cos(turn) * along + Math.sin(turn) * out, y, -Math.sin(turn) * along + Math.cos(turn) * out, turn, new THREE.Vector3(len / n, 1, 1), colour));
  }
}
function ringOf(list: Spot[], r: number, y: number, colour?: string) {
  const n = Math.max(8, Math.round(Math.PI * 2 * r));
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; list.push(spot(Math.sin(a) * r, y, Math.cos(a) * r, a, new THREE.Vector3((Math.PI * 2 * r) / n, 1, 1), colour)); }
}

/** Many copies of one small model, drawn in one go. */
function many(name: string, spots: Spot[], roughness: number): THREE.InstancedMesh | null {
  const geo = spots.length ? shape(name) : null;
  if (!geo) return null;
  const m = new THREE.InstancedMesh(geo, painted(roughness), spots.length), o = new THREE.Object3D(), c = new THREE.Color();
  spots.forEach((s, i) => { o.position.copy(s.at); o.rotation.y = s.turn; o.scale.copy(s.size); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(s.colour ?? '#FFFFFF')); });
  m.receiveShadow = true;
  m.computeBoundingSphere();
  return m;
}

/** A screw head in each corner of a plank or stone slab. */
const corners = (p: PlatformDef): Spot[] => (p.round || p.w < 1.6 || (p.look !== 'wood' && p.look !== 'stone') ? [] : [-1, 1].flatMap((a) => [-1, 1].map((b) => spot(a * (p.w / 2 - 0.28), 0.01, b * ((p.d ?? p.w) / 2 - 0.28), a * 0.7 + b * 0.3))));

/** For all the platforms that stay still. `lip` and `earth` are the world's colours. */
export function trims(platforms: readonly PlatformDef[], lip: string, earth: string): THREE.Object3D[] {
  const lips: Spot[] = [], under: Spot[] = [], screws: Spot[] = [];
  for (const p of platforms) {
    if (p.move) continue;
    const [x, y, z] = p.at, d = p.d ?? p.w, h = p.h ?? 1.2, from = lips.length, place = (s: Spot) => { s.at.x += x; s.at.y += y; s.at.z += z; return s; };
    screws.push(...corners(p).map(place));
    if ((p.look ?? 'grass') !== 'grass' || p.w < 2) continue;
    if (p.round) { ringOf(lips, p.w / 2 + 0.02, -0.1, lip); under.push(spot(x, y - h + 0.02, z, 0, new THREE.Vector3(p.w * 0.41, Math.min(2.6, p.w * 0.35), p.w * 0.41), earth)); }
    else {
      for (const [len, out, turn] of [[p.w, d / 2, 0], [p.w, d / 2, Math.PI], [d, p.w / 2, Math.PI / 2], [d, p.w / 2, -Math.PI / 2]]) edge(lips, len - 0.24, out - 0.02, turn, -0.12, lip);
    }
    lips.slice(from).forEach(place);
  }
  return [many('grass_lip', lips, 0.65), many('underside', under, 0.8), many('screw', screws, 0.3)].filter((m) => !!m);
}

/** Cog teeth under the edge of a platform that moves, and its screws, to ride along with it. */
export function riding(p: PlatformDef): THREE.Object3D[] {
  if (['cloud', 'bee', 'daisy', 'comb'].includes(p.look ?? '')) return [];
  const list: Spot[] = [], d = p.d ?? p.w;
  if (p.round) ringOf(list, p.w / 2 - 0.02, -0.3);
  else for (const [len, out, turn] of [[p.w, d / 2, 0], [p.w, d / 2, Math.PI], [d, p.w / 2, Math.PI / 2], [d, p.w / 2, -Math.PI / 2]]) edge(list, len - 0.2, out - 0.04, turn, -0.3);
  return [many('tooth_trim', list, 0.4), many('screw', corners(p), 0.3)].filter((m) => !!m);
}
