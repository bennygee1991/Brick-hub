/**
 * The Blender versions of the children's animals (art/blender/shared/avatars.py), taken apart so that
 * avatar3d.ts can put each part exactly where its code-made one goes. An animal without a file, or one still on
 * its way, is made in code as before.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { loadSome, cloneModel, modelReady } from './models';
import { ANIMALS } from './animals';
import type { AnimalId } from './types';

/** What a piece is painted with: the child's main colour, their second colour, or its own colours. */
export type Fur = 'main' | 'second' | 'own';
export interface PartPiece { geometry: THREE.BufferGeometry; fur: Fur }
export type AnimalParts = Record<string, PartPiece[]>;

const AREA = 'shared', modelName = (id: AnimalId) => `player_${id}`;
/** Which animals have been made. */
export const MADE: ReadonlySet<AnimalId> = new Set<AnimalId>(ANIMALS.map((a) => a.id));

/** Fetch the animals a screen is about to show. Never waits long, and never fails. */
export const loadAnimals = (ids: Iterable<AnimalId>, ms = 4000): Promise<void> => {
  const names = [...new Set(ids)].filter((id) => MADE.has(id)).map(modelName);
  return names.length ? loadSome(AREA, names, ms) : Promise.resolve();
};

const kept = new Map<AnimalId, AnimalParts>();

/** The parts of an animal by name (body, belly, head, ear_l...), each measured from its own pivot. */
export function animalParts(id: AnimalId): AnimalParts | null {
  if (!MADE.has(id) || !modelReady(AREA, modelName(id))) return null;
  let parts = kept.get(id);
  if (parts) return parts;
  const root = cloneModel(AREA, modelName(id), { lod: false });
  if (!root) return null;
  root.updateMatrixWorld(true);
  parts = {};
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    // A part made of two materials is a group with a mesh for each
    let top: THREE.Object3D = m;
    while (!PIVOT[top.name] && top.parent) top = top.parent;
    const at = PIVOT[top.name];
    if (!at) return;
    const g = m.geometry.clone();
    // Small files keep places as whole numbers: back to ordinary ones before moving them
    for (const n of ['position', 'normal', 'color']) {
      const a = g.getAttribute(n);
      if (!a) continue;
      const f = new Float32Array(a.count * 3);
      for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); }
      g.setAttribute(n, new THREE.BufferAttribute(f, 3));
    }
    for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(n)) g.deleteAttribute(n);
    g.applyMatrix4(m.matrixWorld).translate(-at[0], -at[1], -at[2]);
    if (!g.index) g.setIndex([...Array(g.getAttribute('position').count).keys()]);
    const name = (m.material as THREE.Material).name;
    (parts![top.name] ??= []).push({ geometry: g, fur: name === 'accent' ? 'main' : name === 'accent2' ? 'second' : 'own' });
  });
  kept.set(id, parts);
  return parts;
}

const joined = new Map<string, PartPiece[]>();
/** Several parts as one, in a single piece for each colour, so a whole head is only two or three to draw. */
export function animalPiece(id: AnimalId, ...names: string[]): PartPiece[] {
  const parts = animalParts(id), key = `${id}:${names}`;
  if (!parts) return [];
  let out = joined.get(key);
  if (!out) {
    const all = names.flatMap((n) => parts[n] ?? []);
    out = (['main', 'second', 'own'] as Fur[]).flatMap((fur) => {
      const same = all.filter((q) => q.fur === fur).map((q) => q.geometry);
      return same.length ? [{ fur, geometry: same.length > 1 ? mergeGeometries(same) : same[0] }] : [];
    });
    joined.set(key, out);
  }
  return out;
}

/** Where avatar3d.ts turns each part. The body and belly are measured from the ground. */
const HEAD: [number, number, number] = [0, 1.42, 0];
const side = (s: 1 | -1) => ({ arm: [0.4 * s, 0.86, 0.04], foot: [0.19 * s, 0.3, 0.05] }) as Record<'arm' | 'foot', [number, number, number]>;
const PIVOT: Record<string, [number, number, number]> = {
  body: [0, 0, 0], belly: [0, 0, 0], ruff: [0, 0, 0], marks: [0, 0, 0], back: [0, 0, 0], skirt: [0, 0, 0], head: HEAD, lock: HEAD, ear_l: HEAD, ear_r: HEAD, tail: [0, 0.5, -0.32],
  arm_l: side(-1).arm, hand_l: side(-1).arm, leg_l: side(-1).foot, toes_l: side(-1).foot, sole_l: side(-1).foot,
  arm_r: side(1).arm, hand_r: side(1).arm, leg_r: side(1).foot, toes_r: side(1).foot, sole_r: side(1).foot,
};
