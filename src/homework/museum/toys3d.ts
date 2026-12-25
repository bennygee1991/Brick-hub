/**
 * The exhibit toys made in Blender (art/blender/museum/toys_*.py), one for each
 * exhibit. A toy's moving parts are found by name, and each name has its own way
 * of moving: a little all the time, and a lot when the toy does something silly.
 */
import * as THREE from 'three';
import { cloneModel, loadSome, named } from '../../core/models';
import { deinterleaveGeometry, mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { keepShared } from '../../hub/toy';

export const MOVES = ['turn', 'sway', 'nod', 'hop', 'swell'] as const;
type Move = (typeof MOVES)[number];
export const toyName = (pack: string): string => `toy_${pack}`;
export const loadExhibitModel = (pack: string): Promise<void> => loadSome('museum', [toyName(pack)], 60_000);

/** Paints that differ only in how much they shine, close enough to be drawn in one go. */
const ALIKE = ['matte', 'toy'];
const joined = new Map<string, THREE.BufferGeometry | null>();
/** The matte and the smooth pieces of each part become one, so a room full of toys is quick to draw. */
export function joinAlike(root: THREE.Object3D): void {
  const parents = new Map<THREE.Object3D, THREE.Mesh[]>();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && m.parent && ALIKE.includes((m.material as THREE.Material).name)) parents.set(m.parent, [...(parents.get(m.parent) ?? []), m]);
  });
  for (const list of parents.values()) {
    if (list.length < 2 || list.some((m) => !m.matrix.equals(list[0].matrix) || !m.position.equals(list[0].position))) continue;
    const key = list.map((m) => m.geometry.uuid).join();
    if (!joined.has(key)) {
      const geos = list.map((m) => { const g = m.geometry.clone(); deinterleaveGeometry(g); return g; });
      const g = mergeGeometries(geos, false);
      geos.forEach((x) => x.dispose());
      if (g) g.userData.shared = true;
      joined.set(key, g);
    }
    const g = joined.get(key);
    if (!g) continue;
    list[0].geometry = g;
    list.slice(1).forEach((m) => m.removeFromParent());
  }
}

export interface ExhibitToy { group: THREE.Group; update(t: number, jig: number, calm: boolean): void }

/** A toy ready to stand in its case, or null if it hasn't loaded. */
export function exhibitModel(pack: string): ExhibitToy | null {
  const model = cloneModel('museum', toyName(pack), { lod: false });
  if (!model) return null;
  joinAlike(model);
  const group = new THREE.Group();
  group.add(keepShared(model));
  group.scale.setScalar(1.14);
  // Inside a case nobody would see its shadow
  group.traverse((o) => { o.castShadow = false; });
  const parts = MOVES.flatMap((move) => named(model, move).map((o) => ({ move, o, y: o.position.y })));
  return {
    group,
    // `jig` goes from 1 to 0 as a silly turn plays out
    update(t, jig, calm) {
      const k = Math.sin(jig * Math.PI) * (calm ? 0.25 : 1), idle = calm ? 0 : 1;
      for (const p of parts) DO[p.move](p.o, p.y, t, jig, k, idle);
    },
  };
}
const DO: Record<Move, (o: THREE.Object3D, y: number, t: number, jig: number, k: number, idle: number) => void> = {
  turn: (o, _y, t, jig, k, idle) => { o.rotation.y = t * 0.25 * idle + (idle ? jig * jig * Math.PI * 4 : k); },
  sway: (o, _y, t, jig, k, idle) => { o.rotation.z = Math.sin(t * 1.3) * 0.05 * idle + Math.sin(jig * 22) * 0.22 * k; },
  nod: (o, _y, t, jig, k, idle) => { o.rotation.x = Math.sin(t * 1.1) * 0.04 * idle + Math.sin(jig * 22) * 0.18 * k; },
  hop: (o, y, t, _jig, k, idle) => { o.position.y = y + Math.abs(Math.sin(t * 1.5)) * 0.02 * idle + k * 0.22; },
  swell: (o, _y, t, _jig, k, idle) => { o.scale.setScalar(1 + Math.sin(t * 1.7) * 0.02 * idle + k * 0.16); },
};
