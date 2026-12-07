/** Shared shape and material helpers for the village. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toyMaterial } from '../core/engine';

const geoCache = new Map<string, THREE.BufferGeometry>();
function cached<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  let g = geoCache.get(key) as T | undefined;
  if (!g) { g = make(); geoCache.set(key, g); }
  return g;
}

export const rbox = (w: number, h: number, d: number, r = 0.15, seg = 3) =>
  cached(`rb${w},${h},${d},${r},${seg}`, () => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01)));
export const sphere = (r: number, w = 20, h = 14) => cached(`sp${r},${w},${h}`, () => new THREE.SphereGeometry(r, w, h));
export const cyl = (rt: number, rb: number, h: number, s = 20) => cached(`cy${rt},${rb},${h},${s}`, () => new THREE.CylinderGeometry(rt, rb, h, s));
export const cone = (r: number, h: number, s = 20) => cached(`co${r},${h},${s}`, () => new THREE.ConeGeometry(r, h, s));

const matCache = new Map<string, THREE.MeshStandardMaterial>();
export function mat(colour: string, rough = 0.45, emissive?: string): THREE.MeshStandardMaterial {
  const key = `${colour}|${rough}|${emissive ?? ''}`;
  let m = matCache.get(key);
  if (!m) { m = toyMaterial(colour, { rough, emissive }); matCache.set(key, m); }
  return m;
}

/** A mesh that casts and receives shadows, placed at x,y,z. */
export function put(parent: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, cast = true): THREE.Mesh {
  const me = new THREE.Mesh(geo, m);
  me.position.set(x, y, z);
  me.castShadow = cast;
  me.receiveShadow = true;
  parent.add(me);
  return me;
}

/** Freeze matrices of things that never move (saves work every frame). */
export function freeze(o: THREE.Object3D): void {
  o.updateMatrixWorld(true);
  o.traverse((c) => { c.matrixAutoUpdate = false; });
}
