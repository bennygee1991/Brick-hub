/**
 * Blender-made models (public/models/<area>/<name>.glb, built by `npm run models`).
 *
 * One shared GLTFLoader (with the meshopt decoder) and one cache. An area's models
 * are preloaded before its scene is built, so scenes can stay synchronous: they ask
 * `cloneModel(area, name)` and get a ready copy, or `null` if the file did not load
 * (then they build the old code-made version instead).
 *
 * Copies share geometry and materials with the cached original. Materials are also
 * shared across models by name ('toy', 'brick', 'glass'...), so the whole town draws
 * with a handful of materials.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

/** How far away (in units) a model swaps to its simpler far-away version. */
export const LOD_DISTANCE = 34;

let loader: GLTFLoader | null = null;
function gltf(): GLTFLoader {
  if (!loader) {
    loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
  }
  return loader;
}

/**
 * Where the site's public files start. The build uses relative addresses (so it works on
 * any host), and pages live in folders (/bricktown/), so the address comes from this
 * script's own file, which the build puts in assets/ at the top of the site.
 */
const base = (): string => {
  const b = import.meta.env?.BASE_URL ?? '/';
  if (b.startsWith('/')) return b.replace(/\/?$/, '/');
  try { return new URL('../', import.meta.url).href; } catch { return '/'; }
};
const cache = new Map<string, THREE.Object3D>();
/** The named movements that came with a model (see core/animate). */
const clips = new Map<string, THREE.AnimationClip[]>();
/** The only materials that keep the metal shine from their file; everything else is plastic, wood or paper. */
const METALLIC = new Set(['metal', 'tin']);
const pending = new Map<string, Promise<THREE.Object3D | null>>();
const areas = new Map<string, Promise<void>>();
/** Each file's fingerprint, from its models.json: asking for file.glb?v=<hash> keeps the saved copy until the file really changes. */
const hashes = new Map<string, string>();
/** One material per name across every model. */
const shared = new Map<string, THREE.Material>();
/** Turned off by tests (and `?nomodels`) to see the code-made versions. */
let enabled = typeof location === 'undefined' || !/[?&]nomodels\b/.test(location.search);
export function useModels(on: boolean): void { enabled = on; }

function tidy(root: THREE.Object3D): void {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = true;
    m.receiveShadow = true;
    const one = (mat: THREE.Material): THREE.Material => {
      const s = mat as THREE.MeshStandardMaterial;
      const key = `${mat.name}|${s.vertexColors ? 1 : 0}|${s.map ? 1 : 0}`;
      const have = shared.get(key);
      if (have) { if (have !== mat) mat.dispose(); return have; }
      if (!METALLIC.has(mat.name)) s.metalness = 0;
      // Every Blender part is a closed shape: skip drawing the insides (Blender exports two-sided)
      mat.side = THREE.FrontSide;
      if (mat.name === 'glass') { s.emissive = new THREE.Color('#FFC861'); s.emissiveIntensity = 0; }
      if (mat.name === 'glow') { s.emissive = new THREE.Color('#FFB347'); s.emissiveIntensity = 0.6; }
      if (s.map) s.map.anisotropy = 4;
      shared.set(key, mat);
      return mat;
    };
    m.material = Array.isArray(m.material) ? m.material.map(one) : one(m.material);
  });
  // The far-away version's nodes are called door_l1 and so on: give them their plain names
  root.traverse((o) => { o.name = o.name.replace(/_l1(_\d+)?$/, '$1'); });
}

/** Put a loaded file in the cache, ready to copy. */
export function addModel(area: string, name: string, file: { scene: THREE.Object3D; animations: THREE.AnimationClip[] }): THREE.Object3D {
  const root = file.scene;
  tidy(root);
  cache.set(`${area}/${name}`, root);
  if (file.animations.length) clips.set(`${area}/${name}`, file.animations);
  return root;
}

/** A model's named movements ('wave', 'walk'...), or an empty list. Give them to animate(). */
export const clipsOf = (area: string, name: string): THREE.AnimationClip[] => clips.get(`${area}/${name}`) ?? [];

/** Load one model (once). Resolves to null if it cannot be loaded. */
export function loadModel(area: string, name: string): Promise<THREE.Object3D | null> {
  const key = `${area}/${name}`;
  const have = cache.get(key);
  if (have) return Promise.resolve(have);
  let p = pending.get(key);
  if (!p) {
    p = gltf().loadAsync(`${base()}models/${key}.glb${hashes.has(key) ? `?v=${hashes.get(key)}` : ''}`)
      .then((g) => addModel(area, name, g))
      .catch((e) => { console.warn(`Model ${key} did not load, using the built-in one`, e); return null; });
    pending.set(key, p);
  }
  return p;
}

const lists = new Map<string, Promise<string[]>>();
/** The names in an area's models.json (none if it cannot be read), with their fingerprints noted. */
function listOf(area: string): Promise<string[]> {
  let p = lists.get(area);
  if (!p) {
    p = fetch(`${base()}models/${area}/models.json`)
      .then((r) => (r.ok ? r.json() : {}))
      .then((list: Record<string, { hash?: string }>) => Object.entries(list).map(([n, e]) => { if (e.hash) hashes.set(`${area}/${n}`, e.hash); return n; }))
      .catch(() => []);
    lists.set(area, p);
  }
  return p;
}

/** Load some of an area's models, for a game with several places. Resolves like preloadArea. */
export async function loadSome(area: string, names: string[], timeoutMs = 8000): Promise<void> {
  if (!enabled || names.every((n) => cache.has(`${area}/${n}`))) return;
  const all = listOf(area).then((list) => Promise.all(names.filter((n) => list.includes(n)).map((n) => loadModel(area, n))));
  await Promise.race([all, new Promise((res) => setTimeout(res, timeoutMs))]);
}

/**
 * Load every model in an area (listed in its models.json). Resolves when they are all
 * in, or after `timeoutMs` (whatever has not arrived by then is built in code instead).
 */
export function preloadArea(area: string, timeoutMs = 8000): Promise<void> {
  if (!enabled) return Promise.resolve();
  let p = areas.get(area);
  if (!p) {
    const all = listOf(area).then((list) => Promise.all(list.map((n) => loadModel(area, n)))).then(() => undefined);
    p = Promise.race([all, new Promise<void>((res) => setTimeout(res, timeoutMs))]);
    areas.set(area, p);
  }
  return p;
}

export const modelReady = (area: string, name: string): boolean => enabled && cache.has(`${area}/${name}`);

/**
 * A ready copy of a loaded model, or null. If the model has a far-away version it
 * comes back as a THREE.LOD holding both ('lod0' near, 'lod1' far); `lod: false`
 * keeps only the near one (small props, where merging matters more than triangles).
 */
export function cloneModel(area: string, name: string, opts: { lod?: boolean } = {}): THREE.Object3D | null {
  if (!enabled) return null;
  const src = cache.get(`${area}/${name}`);
  if (!src) return null;
  // Skinned models need their own bones: a plain clone would leave every copy sharing one set
  let bendy = false, morphs = false;
  src.traverse((o) => {
    if ((o as THREE.SkinnedMesh).isSkinnedMesh) bendy = true;
    if ((o as THREE.Mesh).geometry?.morphAttributes.position) morphs = true;
  });
  const copy = bendy ? cloneSkinned(src) : src.clone(true);
  const out = pickLevels(copy, name, opts.lod);
  // Something with movements of its own is never merged into the scenery (core/bake)
  if (bendy || morphs || clips.has(`${area}/${name}`)) out.userData.live = true;
  return out;
}

function pickLevels(copy: THREE.Object3D, name: string, wantFar?: boolean): THREE.Object3D {
  const near = copy.getObjectByName('lod0');
  const far = wantFar === false ? undefined : copy.getObjectByName('lod1');
  if (!near) return copy;
  // No far version (or not wanted): a plain group, so the scene merger can merge it
  // with its neighbours (lots of small trees and benches cost one draw, not one each)
  if (!far) {
    near.removeFromParent();
    const g = new THREE.Group();
    g.name = name;
    g.add(near);
    return g;
  }
  const lod = new THREE.LOD();
  lod.name = name;
  near.removeFromParent();
  lod.addLevel(near, 0);
  if (far) { far.removeFromParent(); lod.addLevel(far, LOD_DISTANCE); }
  // Each level shows and hides as a whole: the scene merger (core/bake) may merge the
  // still parts inside a level, but treats the level itself as something that moves
  near.userData.anchor = true;
  if (far) far.userData.anchor = true;
  return lod;
}

/** Every object with this name in a model (one per detail level). */
export function named(root: THREE.Object3D, name: string): THREE.Object3D[] {
  const out: THREE.Object3D[] = [];
  root.traverse((o) => { if (o.name === name) out.push(o); });
  return out;
}

/**
 * Give this copy its own instance of a shared material (so it can be recoloured or lit
 * on its own), and return the new materials.
 */
export function ownMaterial(root: THREE.Object3D, name: string, change?: (m: THREE.MeshStandardMaterial) => void): THREE.MeshStandardMaterial[] {
  const made = new Map<THREE.Material, THREE.MeshStandardMaterial>();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const swap = (mat: THREE.Material): THREE.Material => {
      if (mat.name !== name) return mat;
      let c = made.get(mat);
      if (!c) { c = mat.clone() as THREE.MeshStandardMaterial; change?.(c); made.set(mat, c); }
      return c;
    };
    m.material = Array.isArray(m.material) ? m.material.map(swap) : swap(m.material);
  });
  return [...made.values()];
}

/** The shared material with this name, once any model using it has loaded. */
export function sharedMaterial(name: string): THREE.MeshStandardMaterial | null {
  for (const [k, m] of shared) if (k.startsWith(name + '|')) return m as THREE.MeshStandardMaterial;
  return null;
}

const tinted = new Map<string, THREE.Material>();
/**
 * Paint a model copy's material `name` (usually 'accent') in a colour. Copies painted the
 * same colour share one material, so the scene merger can still draw them together.
 */
export function recolour(root: THREE.Object3D, name: string, colour: THREE.ColorRepresentation): void {
  const hex = new THREE.Color(colour).getHexString();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const swap = (mat: THREE.Material): THREE.Material => {
      if (mat.name !== name) return mat;
      const key = `${mat.uuid}|${hex}`;
      let c = tinted.get(key);
      if (!c) { c = mat.clone(); (c as THREE.MeshStandardMaterial).color.set(colour); tinted.set(key, c); }
      return c;
    };
    m.material = Array.isArray(m.material) ? m.material.map(swap) : swap(m.material);
  });
}

/** Swap every use of material `name` in a model copy for `to` (e.g. one shared night bulb). */
export function swapMaterial(root: THREE.Object3D, name: string, to: THREE.Material): void {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.material = Array.isArray(m.material) ? m.material.map((x) => (x.name === name ? to : x)) : m.material.name === name ? to : m.material;
  });
}
