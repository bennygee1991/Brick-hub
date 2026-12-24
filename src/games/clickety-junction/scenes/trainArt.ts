/**
 * The Blender engines and cars (art/blender/clickety), made ready to drive.
 *
 * Each file is folded down to as few pieces as can be drawn at once: one painted
 * body (the child's paint is mixed into its colours), one set of windows, the
 * lamps, and only the parts that move on their own (axles, rods, doors, fans).
 * If a file hasn't loaded the code-made model in trainModels.ts is used instead.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cloneModel, modelReady, preloadArea } from '../../../core/models';
import { PAL } from '../../../core/palette';
import type { CarSpec, TrainSpec } from '../data/schema';
import type { Dress, Model } from './trainModels';

export const AREA = 'clickety';
/** The files are made four times bigger than a grid cell (see art/blender/clickety/_rail.py). */
export const ART_SCALE = 0.25;

export const ENGINE_FILE: Record<string, string> = { tank: 'tank_engine', shunter: 'yard_shunter', branch: 'branch_steamer', tender: 'tender_engine', mainline: 'mainline_diesel' };
export const CAR_FILE: Record<string, string> = { coach: 'coach_little', big_coach: 'coach_big', observation: 'observation_car', open: 'wagon_open', hopper: 'hopper', milk: 'milk_tank', logs: 'log_flatbed', mail: 'mail_van', guard: 'guards_van' };
/** The colour each painted car leaves the works in. */
const CAR_PAINT: Record<string, [string, string]> = { coach: [PAL.red, PAL.yellow], big_coach: [PAL.blue, PAL.yellow], observation: [PAL.teal, PAL.yellow], mail: [PAL.red, PAL.yellow] };
export const LOAD_FILE: Record<string, string> = { crates: 'load_crates', bricks: 'load_bricks', flour: 'load_flour', stone: 'load_stone', milk: 'load_milk', apples: 'load_apples', logs: 'load_logs', letters: 'load_letters' };

export const loadTrainArt = () => preloadArea(AREA);
export const artReady = () => modelReady(AREA, 'tank_engine');

const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 });
const glass = new THREE.MeshStandardMaterial({ color: PAL.glass, emissive: PAL.butter, emissiveIntensity: 0, roughness: 0.12 });
const lamps = new THREE.MeshStandardMaterial({ color: PAL.butter, emissive: PAL.yellow, emissiveIntensity: 0.3, roughness: 0.3 });
const tail = new THREE.MeshStandardMaterial({ color: PAL.red, emissive: PAL.red, emissiveIntensity: 0.3, roughness: 0.3 });

/** A plain float copy of an attribute (the files store small whole numbers). */
function floats(a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, size: number, fill = 1): THREE.BufferAttribute {
  const out = new Float32Array(a.count * size);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < size; k++) out[i * size + k] = k < a.itemSize ? a.getComponent(i, k) : fill;
  return new THREE.BufferAttribute(out, size);
}

function piece(m: THREE.Mesh, to: THREE.Matrix4, tint: THREE.Color | null): THREE.BufferGeometry {
  const src = m.geometry;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', floats(src.attributes.position, 3));
  g.setAttribute('normal', floats(src.attributes.normal, 3));
  const col = src.attributes.color ? floats(src.attributes.color, 3) : new THREE.BufferAttribute(new Float32Array(src.attributes.position.count * 3).fill(1), 3);
  if (tint) for (let i = 0; i < col.count; i++) col.setXYZ(i, col.getX(i) * tint.r, col.getY(i) * tint.g, col.getZ(i) * tint.b);
  g.setAttribute('color', col);
  g.setIndex(src.index ? Array.from(src.index.array as ArrayLike<number>) : Array.from({ length: src.attributes.position.count }, (_, i) => i));
  g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(to, m.matrixWorld));
  return g;
}

interface Folded { body: THREE.BufferGeometry | null; glass: THREE.BufferGeometry | null; lamps: { name: string; geo: THREE.BufferGeometry; at: THREE.Vector3 }[]; moving: { name: string; geo: THREE.BufferGeometry; at: THREE.Vector3; r: number }[]; marks: Map<string, THREE.Vector3> }
const folded = new Map<string, Folded>();
const MOVES = /^(wheel_\d+|rod_[LR]|door_[LR]|door_side|fan_\d+|hatch|chute|arm)$/;

function fold(file: string, body: string, trim: string, far = false): Folded | null {
  const key = `${file}|${body}|${trim}`;
  const have = folded.get(key);
  if (have) return have;
  const src = modelReady(AREA, file) ? cloneModel(AREA, file, { lod: far }) : null;
  if (!src) return null;
  src.scale.setScalar(ART_SCALE);
  src.updateMatrixWorld(true);
  const tints: Record<string, THREE.Color> = { accent: new THREE.Color(body), accent2: new THREE.Color(trim) };
  const still: THREE.BufferGeometry[] = [], panes: THREE.BufferGeometry[] = [];
  const groups = new Map<string, { at: THREE.Vector3; geos: THREE.BufferGeometry[]; glow: boolean }>();
  const marks = new Map<string, THREE.Vector3>();
  const id = new THREE.Matrix4();
  src.traverse((o) => {
    if (!(o as THREE.Mesh).isMesh && o.name) marks.set(o.name, o.getWorldPosition(new THREE.Vector3()));
  });
  src.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || Array.isArray(m.material)) return;
    const name = m.material.name;
    let owner: THREE.Object3D | null = m;
    while (owner && !MOVES.test(owner.name) && !/^lamp_/.test(owner.name)) owner = owner.parent;
    if (owner) {
      const at = owner.getWorldPosition(new THREE.Vector3());
      const g = groups.get(owner.name) ?? { at, geos: [], glow: name === 'glow' };
      g.geos.push(piece(m, new THREE.Matrix4().makeTranslation(-at.x, -at.y, -at.z), tints[name] ?? null));
      groups.set(owner.name, g);
    } else if (name === 'glass') panes.push(piece(m, id, null));
    else still.push(piece(m, id, tints[name] ?? null));
  });
  const one = (list: THREE.BufferGeometry[]) => (list.length ? mergeGeometries(list) : null);
  const out: Folded = { body: one(still), glass: one(panes), lamps: [], moving: [], marks };
  for (const [name, g] of groups) {
    const geo = one(g.geos)!;
    geo.computeBoundingBox();
    if (g.glow) out.lamps.push({ name, geo, at: g.at });
    else out.moving.push({ name, geo, at: g.at, r: g.at.y });
  }
  folded.set(key, out);
  return out;
}

function assemble(f: Folded): Model {
  const m: Model = { root: new THREE.Group(), wheels: [], wheelRadius: 0.09, rods: [], glows: [glass, lamps, tail], doors: [], art: true };
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, shadow = true) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = shadow; mesh.receiveShadow = shadow;
    // The shapes are shared by every train like this one
    mesh.userData.shared = true;
    m.root.add(mesh);
    return mesh;
  };
  if (f.body) add(f.body, paint);
  if (f.glass) add(f.glass, glass, false);
  for (const p of f.moving) {
    const mesh = add(p.geo, paint, !p.name.startsWith('wheel'));
    mesh.position.copy(p.at);
    mesh.name = p.name;
    if (p.name.startsWith('wheel')) { mesh.userData.r = p.r; m.wheels.push(mesh); }
    else if (p.name.startsWith('rod')) m.rods.push(mesh);
    else if (p.name.startsWith('door')) m.doors!.push(mesh);
    else if (p.name.startsWith('fan')) (m.fans ??= []).push(mesh);
  }
  if (m.wheels.length) m.wheelRadius = Math.max(...m.wheels.map((w) => w.userData.r as number));
  const at = (n: string) => { const v = f.marks.get(n); if (!v) return undefined; const o = new THREE.Object3D(); o.position.copy(v); m.root.add(o); return o; };
  m.chimney = at('chimney') ?? at('exhaust');
  m.cab = at('cab');
  return m;
}

const shapes = new Map<string, THREE.BufferGeometry>();
/** A square or star lamp, facing the way the engine goes. */
function lampShape(kind: 'square' | 'star'): THREE.BufferGeometry {
  let g = shapes.get(kind);
  if (!g) {
    if (kind === 'square') g = new THREE.BoxGeometry(0.05, 0.1, 0.1);
    else {
      const s = new THREE.Shape();
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.036 : 0.075; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
      g = new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 }).rotateY(Math.PI / 2);
    }
    shapes.set(kind, g);
  }
  return g;
}

/** Dust: a soft brown over the paint, from 0 (clean) to 1. Only looks: a dusty engine is just as good. */
export function setDust(m: Model, k: number) {
  const f = Math.max(0, Math.min(1, k));
  m.root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || Array.isArray(mesh.material) || (mesh.material !== paint && !mesh.material.userData.dusty)) return;
    if (!f) { mesh.material = paint; return; }
    const step = Math.round(f * 12);
    let d = dusty.get(step);
    if (!d) { d = paint.clone(); d.color.lerpColors(new THREE.Color(PAL.white), new THREE.Color(PAL.oak).multiplyScalar(0.72), step / 12 * 0.85); d.roughness = 0.4 + step / 12 * 0.5; d.userData.dusty = true; dusty.set(step, d); }
    mesh.material = d;
  });
}
const dusty = new Map<number, THREE.MeshStandardMaterial>();

const singles = new Map<string, THREE.BufferGeometry>();
/** A whole train or car as one shape in one material: for rows of them standing on the sidings. */
export function standing(what: { spec?: TrainSpec; car?: CarSpec }, d?: Dress): THREE.Mesh | null {
  const file = what.spec ? ENGINE_FILE[what.spec.id] : CAR_FILE[what.car!.id];
  const [body, trim] = what.spec ? [what.spec.colour, d?.stripe ?? PAL.yellow] : CAR_PAINT[what.car!.id] ?? [PAL.red, PAL.yellow];
  const key = `${file}|${body}|${trim}`;
  let g = singles.get(key);
  if (!g) {
    const f = file ? fold(file, body, trim) : null;
    if (!f?.body) return null;
    const tint = (geo: THREE.BufferGeometry, hex: string | null, at?: THREE.Vector3) => {
      const c = geo.clone();
      if (hex) { const col = new THREE.Color(hex), a = c.attributes.color as THREE.BufferAttribute; for (let i = 0; i < a.count; i++) a.setXYZ(i, col.r, col.g, col.b); }
      return at ? c.translate(at.x, at.y, at.z) : c;
    };
    g = mergeGeometries([tint(f.body, null), ...(f.glass ? [tint(f.glass, PAL.glass)] : []), ...f.moving.map((m) => tint(m.geo, null, m.at)), ...f.lamps.map((l) => tint(l.geo, what.spec ? PAL.butter : PAL.red, l.at))])!;
    singles.set(key, g);
  }
  const mesh = new THREE.Mesh(g, paint);
  mesh.castShadow = true;
  mesh.userData.shared = true;
  return mesh;
}

/** An engine from its file in the child's own paint, or null when the file isn't there. */
export function engineArt(spec: TrainSpec, d?: Dress): Model | null {
  const file = ENGINE_FILE[spec.id];
  const f = file ? fold(file, spec.colour, d?.stripe ?? PAL.yellow) : null;
  if (!f) return null;
  const m = assemble(f);
  for (const l of f.lamps) {
    const front = l.name === 'lamp_front' && d?.lamp && d.lamp !== 'round';
    const mesh = new THREE.Mesh(front ? lampShape(d!.lamp as 'square' | 'star') : l.geo, lamps);
    mesh.position.copy(l.at);
    mesh.name = l.name;
    mesh.userData.shared = true;
    m.root.add(mesh);
  }
  if (d?.dust) setDust(m, d.dust / 3);
  m.plates = (['plate_L', 'plate_R'] as const).flatMap((n) => { const p = f.marks.get(n); return p ? [{ at: p.clone(), side: n === 'plate_L' ? -1 : 1 }] : []; });
  return m;
}

export function carArt(car: CarSpec): Model | null {
  const file = CAR_FILE[car.id];
  const [body, trim] = CAR_PAINT[car.id] ?? [PAL.red, PAL.yellow];
  const f = file ? fold(file, body, trim) : null;
  if (!f) return null;
  const m = assemble(f);
  for (const l of f.lamps) { const mesh = new THREE.Mesh(l.geo, tail); mesh.position.copy(l.at); mesh.userData.shared = true; m.root.add(mesh); }
  const slots = [1, 2, 3, 4, 5].map((i) => f.marks.get(`load_${i}`)).filter((v): v is THREE.Vector3 => !!v);
  if (slots.length === 5) {
    const load = new THREE.InstancedMesh(loadGeo('crates') ?? new THREE.BoxGeometry(0.08, 0.1, 0.22).translate(0, 0.05, 0), paint, 5);
    const mtx = new THREE.Matrix4();
    slots.forEach((s, i) => load.setMatrixAt(i, mtx.makeTranslation(s.x, s.y, s.z)));
    load.count = 0;
    load.castShadow = true;
    m.root.add(load);
    m.load = load;
  }
  return m;
}

/** The shape of one load, standing on the wagon floor. */
export function loadGeo(kind: string): THREE.BufferGeometry | null {
  const f = fold(LOAD_FILE[kind] ?? LOAD_FILE.crates, PAL.white, PAL.white);
  return f?.body ?? null;
}
