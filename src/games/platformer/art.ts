/**
 * Bolt's Blender models (art/blender/bolt/, public/models/bolt/). Each builder in models.ts,
 * kitModels.ts and hubModels.ts asks here first and makes the simple shape in code if the model
 * isn't in: with `?nomodels`, or before it arrives.
 */
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { plain } from '../../core/bake';
import { cloneModel, modelReady, preloadArea, recolour } from '../../core/models';

const AREA = 'bolt';
/** Before the first scene is built. A slow connection plays with the simple shapes. */
export const loadArt = (): Promise<void> => preloadArea(AREA, 6000);
export const hasModel = (name: string): boolean => modelReady(AREA, name);

export interface Piece {
  group: THREE.Group;
  /** A moving part, with its joint where the script put it. */
  part(name: string): THREE.Object3D;
  /** The first mesh in a part (the one wearing `paint`, if given), to give it a paint of its own. */
  mesh(name: string, paint?: string): THREE.Mesh;
}

/** A copy of a model to move about, or null. `accent` paints its shell, `accent2` its second colour. */
export function piece(name: string, o: { accent?: string; accent2?: string; far?: boolean } = {}): Piece | null {
  const m = cloneModel(AREA, name, { lod: !!o.far });
  if (!m) return null;
  let from: THREE.Object3D = m;
  if ((m as THREE.LOD).isLOD) { const l = (m as THREE.LOD).levels; from = l[l.length - 1].object; }
  if (o.accent) recolour(from, 'accent', o.accent);
  if (o.accent2) recolour(from, 'accent2', o.accent2);
  const group = new THREE.Group();
  group.name = name;
  group.add(...from.children);
  const parts = new Map<string, THREE.Object3D>();
  group.traverse((x) => { if (x.name && !parts.has(x.name)) parts.set(x.name, x); });
  const part = (n: string) => { const p = parts.get(n); if (!p) throw new Error(`${name} has no ${n}`); return p; };
  return { group, part, mesh(n, paint) { let f: THREE.Mesh | undefined; part(n).traverse((x) => { const q = x as THREE.Mesh; if (!f && q.isMesh && (!paint || (q.material as THREE.Material).name === paint)) f = q; }); return f!; } };
}

/** A whole model that nothing moves, or null. */
export const whole = (name: string, o?: Parameters<typeof piece>[1]): THREE.Group | null => piece(name, o)?.group ?? null;

/** A shiny, wobbly-looking paint that keeps the model's soft shading, one for each colour. */
const jellies = new Map<string, THREE.MeshStandardMaterial>();
export function jelly(colour: string): THREE.MeshStandardMaterial {
  let m = jellies.get(colour);
  if (!m) { m = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.14, vertexColors: true }); m.name = 'jelly_paint'; jellies.set(colour, m); }
  return m;
}
/** Every mesh wearing the paint `from` wears `to` instead. */
export function wear(root: THREE.Object3D, from: string, to: THREE.Material): void {
  root.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh && (m.material as THREE.Material).name === from) m.material = to; });
}

/** Moves by itself, so it is never merged into the scenery. */
export const live = <T extends THREE.Object3D>(g: T): T => { g.userData.live = true; return g; };

/** One shape made of a whole model, for drawing many times at once. Its colours are on its corners. */
const shapes = new Map<string, THREE.BufferGeometry>();
export function shape(name: string): THREE.BufferGeometry | null {
  const had = shapes.get(name);
  if (had && hasModel(name)) return had;
  const p = piece(name);
  if (!p) return null;
  p.group.updateMatrixWorld(true);
  const list: THREE.BufferGeometry[] = [];
  p.group.traverse((x) => {
    const m = x as THREE.Mesh;
    if (!m.isMesh) return;
    const from = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, g = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'color'] as const) if (from.attributes[k]) g.setAttribute(k, plain(from.attributes[k] as THREE.BufferAttribute));
    const c = g.attributes.color as THREE.BufferAttribute;
    if (c.itemSize === 4) { const n = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { n[i * 3] = c.getX(i); n[i * 3 + 1] = c.getY(i); n[i * 3 + 2] = c.getZ(i); } g.setAttribute('color', new THREE.BufferAttribute(n, 3)); }
    list.push(g.applyMatrix4(m.matrixWorld));
  });
  const out = mergeVertices(mergeGeometries(list, false));
  shapes.set(name, out);
  return out;
}
/** White, so the colours on a shape's corners (and each copy's own colour) show. */
export const painted = (roughness = 0.4): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ vertexColors: true, roughness });
