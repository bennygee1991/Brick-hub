/** Shared shape and material helpers for the village. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { toyMaterial } from '../core/engine';

const geoCache = new Map<string, THREE.BufferGeometry>();
function cached<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  let g = geoCache.get(key) as T | undefined;
  if (!g) { g = make(); g.userData.shared = true; geoCache.set(key, g); }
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
  if (!m) { m = toyMaterial(colour, { rough, emissive }); m.userData.shared = true; matCache.set(key, m); }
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

/** Gives back the graphics memory of a thing that has gone for good: everything but the shared shapes and paints above. */
export function freeOwn(root: THREE.Object3D): void {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    // Every copy of a jointed toy has bones of its own
    (o as THREE.SkinnedMesh).skeleton?.dispose();
    // A sprite's shape belongs to every sprite there is
    if (m.geometry && !(o as THREE.Sprite).isSprite && !m.geometry.userData.shared) m.geometry.dispose();
    for (const x of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) {
      if (x.userData.shared) continue;
      const map = (x as THREE.MeshStandardMaterial).map;
      if (map && !map.userData.shared) map.dispose();
      x.dispose();
    }
  });
}
/** Marks everything a thing is made of as shared, so `freeOwn` on a copy leaves it be. */
export function keepShared<T extends THREE.Object3D>(root: T): T {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) m.geometry.userData.shared = true;
    for (const x of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) x.userData.shared = true;
  });
  return root;
}

/** Freeze matrices of things that never move (saves work every frame). */
export function freeze(o: THREE.Object3D): void {
  o.updateMatrixWorld(true);
  o.traverse((c) => { c.matrixAutoUpdate = false; });
}

/**
 * Bake every plain mesh under `root` into one mesh per material (performance:
 * hundreds of little paving stones, trees and lamp posts become a handful of
 * draw calls). Only for things that never move or change on their own.
 * Returns how many meshes were merged away.
 */
export function mergeStatic(root: THREE.Object3D, shallow = false): number {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map<string, { mat: THREE.Material; cast: boolean; receive: boolean; geos: THREE.BufferGeometry[]; meshes: THREE.Mesh[] }>();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || Array.isArray(m.material) || m.userData.keep || m.name) return;
    // Shallow: only the root's own pieces, so doors, arms and carts that move keep working
    if (shallow && m.parent !== root) return;
    if (m.material.transparent) return;
    const src = m.geometry;
    if (!src.attributes.position || !src.attributes.normal) return;
    let g = src.index ? src.toNonIndexed() : src.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.clearGroups();
    g = g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    const key = `${m.material.uuid}|${m.castShadow}|${m.receiveShadow}`;
    let b = buckets.get(key);
    if (!b) { b = { mat: m.material, cast: m.castShadow, receive: m.receiveShadow, geos: [], meshes: [] }; buckets.set(key, b); }
    b.geos.push(g);
    b.meshes.push(m);
  });
  let gone = 0;
  for (const b of buckets.values()) {
    // A lone mesh saves nothing (and may be one an animation moves): leave it
    if (b.meshes.length < 2) { b.geos.forEach((g) => g.dispose()); continue; }
    const merged = mergeGeometries(b.geos, false);
    b.geos.forEach((g) => g.dispose());
    if (!merged) continue;
    b.meshes.forEach((m) => m.parent?.remove(m));
    gone += b.meshes.length;
    const mesh = new THREE.Mesh(merged, b.mat);
    mesh.castShadow = b.cast; mesh.receiveShadow = b.receive;
    root.add(mesh);
  }
  return gone;
}
