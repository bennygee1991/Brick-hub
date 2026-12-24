/**
 * The valley's Blender scenery (art/blender/clickety-valley: buildings, line, goals, nature),
 * made ready to stand on the table. Everything that never moves is poured into a few
 * big meshes, one for each kind of paint in each part of the valley, so only the part
 * in view is drawn. Trees and signals are single shapes to repeat; doors, sails and
 * gates come back as pieces of their own. No file, no piece: the caller builds it in code.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cloneModel, modelReady, preloadArea, sharedMaterial } from '../../../core/models';
import { PAL } from '../../../core/palette';
import { ART_SCALE } from './trainArt';

/** Its own set of files: the Engine Shed opens without waiting for the valley. */
const AREA = 'clickety-valley';
export const loadValleyArt = () => preloadArea(AREA);

/** The parts that are not simply poured in with the rest of their model. */
const PARTS = /^(clock_hour|clock_minute|vane|sails|water_wheel|crane_arm|gate_[LR]|lamp_[LR]|lamp_red|lamp_green|lamp|arm|sleeper|mid|ramp|star|face|side|leg|block|crayons|teacup|book|part_\d+|duck_\d+)$/;
/** Paints that keep their fine pattern; every other kind shares one plain paint. */
const PATTERNED = ['brick', 'tile', 'plank'] as const;
type Coat = (typeof PATTERNED)[number] | 'paint' | 'glass' | 'glow';

interface Part { at: THREE.Vector3; coats: Map<Coat, THREE.BufferGeometry> }
export type Shape = Map<string, Part>;

/** True once a building's file has arrived (they all load together). */
export const sceneryReady = () => modelReady(AREA, 'junction_station');

const numbers = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined, size: number, count: number, fill: number) => {
  const out = new Float32Array(count * size).fill(fill);
  if (a) for (let i = 0; i < count; i++) for (let k = 0; k < Math.min(size, a.itemSize); k++) out[i * size + k] = a.getComponent(i, k);
  return new THREE.BufferAttribute(out, size);
};

function piece(m: THREE.Mesh, to: THREE.Matrix4): THREE.BufferGeometry {
  const src = m.geometry, n = src.attributes.position.count;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', numbers(src.attributes.position, 3, n, 0));
  g.setAttribute('normal', numbers(src.attributes.normal, 3, n, 0));
  g.setAttribute('uv', numbers(src.attributes.uv, 2, n, 0));
  const c = numbers(src.attributes.color, 3, n, 1);
  // Glass carries its colour in the material, not in the paint
  if ((m.material as THREE.Material).name === 'glass') { const k = new THREE.Color(PAL.glass); for (let i = 0; i < n; i++) c.setXYZ(i, k.r, k.g, k.b); }
  g.setAttribute('color', c);
  g.setIndex(src.index ? Array.from(src.index.array as ArrayLike<number>) : Array.from({ length: n }, (_, i) => i));
  return g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(to, m.matrixWorld));
}

const shapes = new Map<string, Shape>();
/** A model at game size, sorted into its parts ('' is the part that stands still) and their paints. `far`: its simpler shape. */
export function shapeOf(file: string, far = false): Shape | null {
  const key0 = far ? `${file}|far` : file;
  const have = shapes.get(key0);
  if (have) return have;
  let src = modelReady(AREA, file) ? cloneModel(AREA, file, { lod: far }) : null;
  if (!src) return null;
  if (far) { const l = src as THREE.LOD; if (!l.isLOD || !l.levels[1]) return shapeOf(file); src = l.levels[1].object; src.removeFromParent(); }
  src.scale.setScalar(ART_SCALE);
  src.updateMatrixWorld(true);
  const lists = new Map<string, { at: THREE.Vector3; coats: Map<Coat, THREE.BufferGeometry[]> }>();
  src.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || Array.isArray(m.material)) return;
    let owner: THREE.Object3D | null = m;
    while (owner && !PARTS.test(owner.name)) owner = owner.parent;
    const key = owner?.name ?? '';
    let part = lists.get(key);
    if (!part) lists.set(key, part = { at: owner?.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3(), coats: new Map() });
    const kind = m.material.name;
    const coat: Coat = kind === 'glass' || kind === 'glow' ? kind : (PATTERNED as readonly string[]).includes(kind) ? kind as Coat : 'paint';
    const list = part.coats.get(coat) ?? [];
    list.push(piece(m, new THREE.Matrix4().makeTranslation(-part.at.x, -part.at.y, -part.at.z)));
    part.coats.set(coat, list);
  });
  const out: Shape = new Map([...lists].map(([k, p]) => [k, { at: p.at, coats: new Map([...p.coats].map(([c, g]) => [c, mergeGeometries(g)!])) }]));
  shapes.set(key0, out);
  return out;
}

const single = new Map<string, THREE.BufferGeometry>();
/** One part of a model (or all of it that stands still) as one shape in the plain paint, for repeating or turning. */
export function onePiece(file: string, part = ''): THREE.BufferGeometry | null {
  const key = `${file}|${part}`;
  const have = single.get(key);
  if (have) return have;
  const p = shapeOf(file)?.get(part);
  if (!p) return null;
  const g = mergeGeometries([...p.coats.values()])!;
  g.deleteAttribute('uv');
  single.set(key, g);
  return g;
}

let coats: Record<Coat, THREE.MeshStandardMaterial> | null = null;
/** The paints. Windows and rings are marked as glowing: the valley lights them at night. */
export function paints(): Record<Coat, THREE.MeshStandardMaterial> {
  if (!coats) {
    const patterned = (name: string, roughness: number) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness, map: sharedMaterial(name)?.map ?? null });
    coats = {
      paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }),
      brick: patterned('brick', 0.75), tile: patterned('tile', 0.6), plank: patterned('plank', 0.65),
      glass: new THREE.MeshStandardMaterial({ color: PAL.glass, emissive: PAL.butter, emissiveIntensity: 0, roughness: 0.15 }),
      glow: new THREE.MeshStandardMaterial({ color: PAL.lilac, emissive: PAL.lilac, emissiveIntensity: 0.35, roughness: 0.4 }),
    };
    coats.glass.userData.glows = coats.glow.userData.glows = true;
  }
  return coats;
}

/** Further off than this (in cells) a patch of the valley is drawn with its simpler shapes. */
const FAR = 11;
interface Patch { near: Map<Coat, THREE.BufferGeometry[]>; far: Map<Coat, THREE.BufferGeometry[]>; at: THREE.Vector3 }

/** Pours still pieces together, patch by patch. `cell` is how big each patch of the valley is (0: all in one). */
export class Pour {
  private patches = new Map<string, Patch>();
  constructor(private cell = 11) {}
  private into(coats: Map<Coat, THREE.BufferGeometry[]>, p: Part | undefined, m: THREE.Matrix4) {
    if (!p) return;
    const to = m.clone().multiply(new THREE.Matrix4().makeTranslation(p.at.x, p.at.y, p.at.z));
    for (const [coat, geo] of p.coats) {
      const g = geo.clone().applyMatrix4(to);
      // Mirrored pieces would be inside out
      if (to.determinant() < 0) { const i = g.index!; for (let k = 0; k < i.count; k += 3) { const a = i.getX(k); i.setX(k, i.getX(k + 1)); i.setX(k + 1, a); } }
      (coats.get(coat) ?? coats.set(coat, []).get(coat)!).push(g);
    }
  }
  add(file: string, part: string, m: THREE.Matrix4): void {
    const s = shapeOf(file);
    if (!s?.has(part)) return;
    const at = new THREE.Vector3().setFromMatrixPosition(m), c = this.cell;
    const key = c ? `${Math.floor(at.x / c)},${Math.floor(at.z / c)}` : '';
    let p = this.patches.get(key);
    if (!p) this.patches.set(key, p = { near: new Map(), far: new Map(), at: c ? new THREE.Vector3((Math.floor(at.x / c) + 0.5) * c, 0, (Math.floor(at.z / c) + 0.5) * c) : new THREE.Vector3() });
    this.into(p.near, s.get(part), m);
    if (c) this.into(p.far, shapeOf(file, true)?.get(part), m);
  }
  /** Everything in the model that stands still. False if its file isn't here. */
  still(file: string, m: THREE.Matrix4): boolean {
    if (!shapeOf(file)) return false;
    this.add(file, '', m);
    return true;
  }
  finish(into: THREE.Object3D): void {
    const mats = paints();
    const build = (list: Map<Coat, THREE.BufferGeometry[]>, at: THREE.Vector3) => {
      const g = new THREE.Group();
      for (const [coat, geos] of list) {
        const mesh = new THREE.Mesh(mergeGeometries(geos)!.translate(-at.x, -at.y, -at.z), mats[coat]);
        geos.forEach((x) => x.dispose());
        mesh.castShadow = mesh.receiveShadow = coat !== 'glass' && coat !== 'glow';
        // Already poured together: the tidying up of the code-made pieces leaves these alone
        mesh.userData.keep = true;
        g.add(mesh);
      }
      return g;
    };
    for (const p of this.patches.values()) {
      const near = build(p.near, p.at);
      // Nothing here needs baking again
      near.userData.live = true;
      if (!this.cell) { into.add(near); continue; }
      const lod = new THREE.LOD();
      lod.position.copy(p.at);
      lod.userData.live = true;
      lod.addLevel(near, 0);
      lod.addLevel(build(p.far, p.at), FAR);
      into.add(lod);
    }
    this.patches.clear();
  }
}

/** A part that moves: one mesh in the plain paint, turning about its own middle. */
export function moving(file: string, part: string, m: THREE.Matrix4): { holder: THREE.Group; mesh: THREE.Mesh } | null {
  const geo = onePiece(file, part), p = shapeOf(file)?.get(part);
  if (!geo || !p) return null;
  const holder = new THREE.Group();
  m.clone().multiply(new THREE.Matrix4().makeTranslation(p.at.x, p.at.y, p.at.z)).decompose(holder.position, holder.quaternion, holder.scale);
  const mesh = new THREE.Mesh(geo, paints().paint);
  mesh.castShadow = true;
  mesh.userData.shared = mesh.userData.keep = true;
  holder.add(mesh);
  return { holder, mesh };
}
