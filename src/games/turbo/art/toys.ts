/**
 * Turbo Town's Blender models (public/models/turbo/), handed out piece by piece.
 *
 * `toy('kit_trackside', { node: 'cone' })` is a ready copy, or null when the file is not in:
 * then the caller builds the code-made one. Each piece's shapes are unpacked into plain numbers once
 * and shared by every copy, so the scenery merger (trackModel.ts), the car joiner (joinCar.ts) and
 * onePiece.ts can treat them like any shape made in code.
 *
 * Each place loads only what it needs: see artFor* below.
 */
import * as THREE from 'three';
import { cloneModel, loadSome, modelReady } from '../../../core/models';
import { loadCrowd } from './crowd';
import { loadPortraits } from '../story/portraits';

export interface Part { geo: THREE.BufferGeometry; mat: THREE.Material }
export interface PartOptions {
  /** Only this part of the model, with its own pivot as (0, 0, 0). */
  node?: string;
  /** Leave these parts out. */
  skip?: string[];
  /** The simpler, far-away version. */
  far?: boolean;
  /** Bend it all the way into this shape (the helmet's ear pockets). */
  shape?: string;
}

const cache = new Map<string, Part[]>();

/** Packed numbers as plain ones, colours without see-through-ness, and one shape per colour of plastic. */
function unpack(m: THREE.Mesh, at: THREE.Matrix4, shape?: string): THREE.BufferGeometry {
  const src = m.geometry, g = new THREE.BufferGeometry(), hasMap = !!(m.material as THREE.MeshStandardMaterial).map;
  const copy = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, k: number, also?: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => {
    const out = new Float32Array(a.count * k);
    for (let i = 0; i < a.count; i++) for (let j = 0; j < k; j++) out[i * k + j] = a.getComponent(i, j) + (also?.getComponent(i, j) ?? 0);
    return new THREE.BufferAttribute(out, k);
  };
  const bend = shape === undefined ? undefined : m.morphTargetDictionary?.[shape];
  for (const k of ['position', 'normal'] as const) g.setAttribute(k, copy(src.attributes[k], 3, bend === undefined ? undefined : src.morphAttributes[k]?.[bend]));
  if (src.attributes.color) g.setAttribute('color', copy(src.attributes.color, 3));
  if (hasMap && src.attributes.uv) g.setAttribute('uv', copy(src.attributes.uv, 2));
  g.setIndex(src.index ? Array.from(src.index.array) : Array.from({ length: src.attributes.position.count }, (_, i) => i));
  g.applyMatrix4(at);
  g.computeBoundingSphere();
  return g;
}

/** The shapes of a model (or one part of it), or null if it is not loaded. */
export function parts(name: string, o: PartOptions = {}): Part[] | null {
  if (!modelReady('turbo', name)) return null;
  const key = JSON.stringify([name, o.node, o.skip, o.far, o.shape]);
  let out = cache.get(key);
  if (out) return out;
  const c = cloneModel('turbo', name)!;
  const root = (c as THREE.LOD).isLOD ? (c as THREE.LOD).levels[o.far ? 1 : 0]?.object ?? (c as THREE.LOD).levels[0].object : c;
  root.updateMatrixWorld(true);
  const from = o.node ? root.getObjectByName(o.node) : root;
  if (!from) return null;
  const inv = from.matrixWorld.clone().invert(), list: Part[] = [];
  const visit = (x: THREE.Object3D) => {
    if (x !== from && o.skip?.includes(x.name)) return;
    const m = x as THREE.Mesh;
    if (m.isMesh) list.push({ geo: unpack(m, inv.clone().multiply(m.matrixWorld), o.shape), mat: m.material as THREE.Material });
    x.children.forEach(visit);
  };
  visit(from);
  out = list;
  cache.set(key, out);
  return out;
}

/** A ready copy, or null if it is not loaded. */
export function toy(name: string, o: PartOptions = {}): THREE.Group | null {
  const list = parts(name, o);
  if (!list) return null;
  const g = new THREE.Group();
  for (const p of list) {
    const m = new THREE.Mesh(p.geo, p.mat);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  }
  return g;
}

/** Many copies of a piece in one draw, `place` setting each one's position. */
export function many(name: string, o: PartOptions, n: number, place: (i: number, at: THREE.Object3D) => void): THREE.Group | null {
  const list = parts(name, o);
  if (!list) return null;
  const g = new THREE.Group(), at = new THREE.Object3D();
  const meshes = list.map((p) => { const m = new THREE.InstancedMesh(p.geo, p.mat, n); m.receiveShadow = true; g.add(m); return m; });
  for (let i = 0; i < n; i++) { place(i, at); at.updateMatrix(); for (const m of meshes) m.setMatrixAt(i, at.matrix); }
  return g;
}

// ---------------------------------------------------------------- what each place loads

const FRIENDS = ['char_hattie', 'char_dot', 'char_raccoon'];
/** The town, before it opens. */
export const artForTown = (): Promise<unknown> => Promise.all([
  loadSome('turbo', ['bld_doughnuts', 'bld_police', 'prop_stand', 'kit_trackside', 'char_helmet']), loadCrowd(), loadPortraits(),
]);
/** The chase, the party and the pit crew: fetched quietly while you drive about. */
export const artForStory = (): Promise<unknown> => loadSome('turbo', ['car_doughnutvan', 'car_police', 'prop_doughnut', 'prop_turbocup', ...FRIENDS]);
/** A race on a road this wide. */
export const artForRace = (width: number): Promise<unknown> => Promise.all([
  loadSome('turbo', [`prop_startarch_${Math.round(width)}`, 'kit_track', 'kit_trackside', 'prop_stand', 'prop_boostpad', 'char_helmet']), loadCrowd(),
]);
/** The pit crew. Nothing waits for them, so they can take their time to arrive. */
export const artForCrew = (): Promise<unknown> => loadSome('turbo', ['char_raccoon'], 60_000);
