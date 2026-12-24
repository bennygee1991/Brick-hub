/**
 * Low-poly toy trains: engines and cars, built from simple rounded shapes in
 * the Brick Town style. Real details children notice (spinning wheels and
 * rods, a tall chimney, a brass dome and bell, lamps), and never a face.
 *
 * Every model faces +x, sits with its rails at y = 0, and is about as long
 * as its data says. Track gauge is 0.3.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cyl, mat, mergeStatic, put, rbox, sphere } from '../../../hub/toy';
import { PAL } from '../../../core/palette';
import type { CarSpec, TrainSpec } from '../data/schema';
import { carArt, engineArt } from './trainArt';

export interface Model {
  root: THREE.Group;
  /** Turned by distance travelled. */
  wheels: THREE.Object3D[];
  wheelRadius: number;
  /** Connecting rods that go round with the wheels. */
  rods: THREE.Object3D[];
  /** Where steam comes out (engines with chimneys). */
  chimney?: THREE.Object3D;
  /** Lamps and windows that glow at night. */
  glows: THREE.MeshStandardMaterial[];
  /** The driver's seat, for the cab view. */
  cab?: THREE.Object3D;
  /** Crates or sacks in an open wagon, a five frame: show 0 to 5 of them. */
  load?: THREE.InstancedMesh;
  /** Made from a Blender file. */
  art?: boolean;
  /** Doors that slide open at a stop, and roof fans that spin (the Blender models). */
  doors?: THREE.Object3D[];
  fans?: THREE.Object3D[];
  /** The brass plates on the cab sides. */
  plates?: { at: THREE.Vector3; side: number }[];
}

/** The child's own touches from the Engine Shed: a stripe, a number board and bright lamps. */
export interface Dress {
  stripe?: string | null;
  /** The brass plate: a name, or the engine's number when it has none. */
  name?: string | null; number?: number;
  lamp?: 'round' | 'square' | 'star'; cap?: 'plain' | 'tall' | 'crown';
  /** 0 clean to 3 very dusty. */
  dust?: number;
}

/** A number board for the cab side: a big number a child can read, drawn once per number. */
const numberMats = new Map<number, THREE.MeshStandardMaterial>();
function numberMat(n: number): THREE.MeshStandardMaterial | null {
  if (numberMats.has(n)) return numberMats.get(n)!;
  const c = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  const g = c?.getContext('2d');
  if (!c || !g) return null;
  c.width = 128; c.height = 96;
  g.fillStyle = '#23324A'; g.beginPath(); g.roundRect(4, 4, 120, 88, 18); g.fill();
  g.strokeStyle = '#FFD84D'; g.lineWidth = 6; g.stroke();
  g.fillStyle = '#FFFFFF'; g.font = '700 64px Fredoka, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(n), 64, 52);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 });
  numberMats.set(n, m);
  return m;
}

/** Stripe, number boards on both cab sides, and bigger brighter lamps. */
function dress(m: Model, d: Dress | undefined, o: { L: number; stripeY: number; stripeX: number; stripeLen: number; width: number; cabX: number; cabY: number; lampX: number; lampY: number }) {
  if (!d) return;
  if (d.stripe) put(m.root, rbox(o.stripeLen, 0.045, o.width, 0.01, 1), mat(d.stripe, 0.4), o.stripeX, o.stripeY, 0, false);
  const nm = plateMat(d);
  if (nm) for (const side of [-1, 1]) {
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.12), nm);
    plate.name = 'number';
    plate.position.set(o.cabX, o.cabY, side * 0.226);
    if (side < 0) plate.rotation.y = Math.PI;
    m.root.add(plate);
  }
  if (d.lamp && d.lamp !== 'round') {
    const lamp = new THREE.MeshStandardMaterial({ color: '#FFD84D', emissive: '#FFD84D', emissiveIntensity: 0.7, roughness: 0.25 });
    m.glows.push(lamp);
    for (const side of [-1, 1]) {
      const lp = put(m.root, cyl(0.05, 0.05, 0.05, 14), lamp, o.lampX, o.lampY, side * 0.12, false);
      lp.rotation.z = Math.PI / 2;
      put(m.root, cyl(0.06, 0.06, 0.03, 14), mat(BRASS, 0.25), o.lampX - 0.02, o.lampY, side * 0.12, false).rotation.z = Math.PI / 2;
    }
  }
}

/** Colours for what a wagon carries. */
export const LOAD_COLOUR: Record<string, string> = { bricks: '#B5523B', flour: '#FFF4DC', stone: '#94A3B8', apples: '#E5484D', crates: '#D9A066' };

const BLACK = '#2F3B52';
const BRASS = '#FFD84D';
const GLASS = '#BFE6FF';

function lampMat() {
  // Its own material so it can glow at night.
  return new THREE.MeshStandardMaterial({ color: '#FFD84D', emissive: '#FFD84D', emissiveIntensity: 0.15, roughness: 0.3 });
}
function windowMat() {
  return new THREE.MeshStandardMaterial({ color: GLASS, emissive: '#FFF1A8', emissiveIntensity: 0, roughness: 0.15 });
}

/** A whole wheel in one mesh: black tyre, brass centre, black spokes (coloured by vertex). */
const wheelGeos = new Map<number, THREE.BufferGeometry>();
const wheelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 });
function wheelGeo(r: number) {
  if (!wheelGeos.has(r)) {
    const tint = (g: THREE.BufferGeometry, c: string) => {
      const flat = g.toNonIndexed();
      const col = new THREE.Color(c).convertSRGBToLinear();
      const a = new Float32Array(flat.attributes.position.count * 3);
      for (let i = 0; i < a.length; i += 3) { a[i] = col.r; a[i + 1] = col.g; a[i + 2] = col.b; }
      flat.setAttribute('color', new THREE.BufferAttribute(a, 3));
      return flat;
    };
    const parts = [
      tint(new THREE.CylinderGeometry(r, r, 0.05, 16).rotateX(Math.PI / 2), BLACK),
      tint(new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.056, 12).rotateX(Math.PI / 2), '#FFD84D'),
    ];
    for (let i = 0; i < 3; i++) parts.push(tint(new THREE.BoxGeometry(r * 1.3, 0.025, 0.062).rotateZ((i * Math.PI) / 3), BLACK));
    wheelGeos.set(r, mergeGeometries(parts)!);
  }
  return wheelGeos.get(r)!;
}

function wheelSet(m: Model, x: number, r: number, gauge = 0.3) {
  for (const side of [-1, 1]) {
    const w = new THREE.Group();
    w.position.set(x, r, side * (gauge / 2 + 0.03));
    // Tyre and spokes in one mesh, a brass wheel centre in another: you can see them turn.
    put(w, wheelGeo(r), wheelMat);
    m.wheels.push(w);
    m.root.add(w);
  }
}

function base(m: Model, length: number) {
  put(m.root, rbox(length, 0.06, 0.4, 0.02, 1), mat(BLACK, 0.55), 0, 0.17, 0);
  // Buffers at both ends.
  for (const end of [-1, 1]) for (const side of [-1, 1]) {
    const b = put(m.root, cyl(0.03, 0.03, 0.06, 8), mat('#94A3B8', 0.4), end * (length / 2 + 0.02), 0.2, side * 0.12);
    b.rotation.z = Math.PI / 2;
  }
}

/** A tank engine like the Little Tank Engine: tall chimney, brass dome and bell, cab at the back. */
function tankEngine(spec: TrainSpec, d?: Dress): Model {
  const m: Model = { root: new THREE.Group(), wheels: [], wheelRadius: 0.11, rods: [], glows: [] };
  const L = spec.length;
  const paint = mat(spec.colour, 0.35);
  const dark = mat(new THREE.Color(spec.colour).multiplyScalar(0.65).getStyle(), 0.4);
  base(m, L);
  wheelSet(m, L * 0.22, 0.11);
  wheelSet(m, -L * 0.05, 0.11);
  wheelSet(m, -L * 0.34, 0.08);
  // Rods joining the big wheels.
  for (const side of [-1, 1]) {
    const rod = put(m.root, rbox(L * 0.3, 0.025, 0.02, 0.008, 1), mat('#CBD5E1', 0.3), L * 0.085, 0.11, side * 0.21);
    m.rods.push(rod);
  }
  // Boiler and side tanks.
  const boiler = put(m.root, cyl(0.16, 0.16, L * 0.58, 18), paint, L * 0.12, 0.38, 0);
  boiler.rotation.z = Math.PI / 2;
  put(m.root, rbox(L * 0.5, 0.2, 0.42, 0.05, 2), paint, L * 0.1, 0.3, 0);
  put(m.root, rbox(L * 0.5, 0.04, 0.43, 0.02, 1), dark, L * 0.1, 0.21, 0);
  // Smokebox front.
  const smoke = put(m.root, cyl(0.165, 0.165, 0.08, 18), mat('#2F3B52', 0.45), L * 0.43, 0.38, 0);
  smoke.rotation.z = Math.PI / 2;
  // Tall chimney.
  put(m.root, cyl(0.055, 0.045, 0.24, 12), mat('#2F3B52', 0.45), L * 0.36, 0.62, 0);
  put(m.root, cyl(0.07, 0.07, 0.04, 12), mat('#66768D', 0.4), L * 0.36, 0.74, 0);
  m.chimney = new THREE.Object3D();
  m.chimney.position.set(L * 0.36, 0.78, 0);
  m.root.add(m.chimney);
  // Brass dome and bell.
  put(m.root, sphere(0.075, 14, 10), mat(BRASS, 0.25), L * 0.12, 0.54, 0);
  put(m.root, cyl(0.03, 0.05, 0.06, 10), mat(BRASS, 0.25), L * -0.05, 0.56, 0);
  // Cab with round windows and a roof.
  put(m.root, rbox(L * 0.32, 0.42, 0.44, 0.04, 2), paint, -L * 0.3, 0.43, 0);
  put(m.root, rbox(L * 0.38, 0.05, 0.5, 0.025, 1), dark, -L * 0.3, 0.665, 0);
  const win = windowMat();
  m.glows.push(win);
  for (const side of [-1, 1]) {
    const w = put(m.root, cyl(0.07, 0.07, 0.02, 14), win, -L * 0.3, 0.5, side * 0.225, false);
    w.rotation.x = Math.PI / 2;
  }
  put(m.root, rbox(0.02, 0.12, 0.3, 0.01, 1), win, -L * 0.14, 0.53, 0, false);
  // Front lamp.
  const lamp = lampMat();
  m.glows.push(lamp);
  const lp = put(m.root, cyl(0.045, 0.045, 0.04, 12), lamp, L * 0.48, 0.3, 0, false);
  lp.rotation.z = Math.PI / 2;
  m.cab = new THREE.Object3D();
  // The driver looks out of the side of the cab front, past the boiler.
  m.cab.position.set(-L * 0.2, 0.8, 0.17);
  m.root.add(m.cab);
  dress(m, d, { L, stripeY: 0.33, stripeX: L * 0.1, stripeLen: L * 0.5, width: 0.43, cabX: -L * 0.3, cabY: 0.34, lampX: L * 0.48, lampY: 0.24 });
  return m;
}

/** A diesel like the Yard Shunter: a long bonnet, a cab, and black and yellow stripes. */
function diesel(spec: TrainSpec, d?: Dress): Model {
  const m: Model = { root: new THREE.Group(), wheels: [], wheelRadius: 0.08, rods: [], glows: [] };
  const L = spec.length;
  const paint = mat(spec.colour, 0.35);
  base(m, L);
  wheelSet(m, L * 0.28, 0.08);
  wheelSet(m, -L * 0.28, 0.08);
  put(m.root, rbox(L * 0.62, 0.26, 0.36, 0.05, 2), paint, L * 0.15, 0.33, 0);
  put(m.root, rbox(L * 0.34, 0.46, 0.44, 0.05, 2), paint, -L * 0.3, 0.43, 0);
  put(m.root, rbox(L * 0.38, 0.05, 0.48, 0.02, 1), mat(BLACK, 0.5), -L * 0.3, 0.68, 0);
  // Stripes on the front (a pattern of its own, not any railway's).
  for (let i = 0; i < 3; i++) {
    put(m.root, rbox(0.02, 0.06, 0.34, 0.005, 1), mat(i % 2 ? '#FFD84D' : BLACK, 0.4), L * 0.465, 0.24 + i * 0.065, 0, false);
  }
  put(m.root, cyl(0.03, 0.03, 0.08, 8), mat('#66768D', 0.4), L * 0.3, 0.5, 0);
  const win = windowMat();
  m.glows.push(win);
  for (const side of [-1, 1]) put(m.root, rbox(0.16, 0.13, 0.02, 0.02, 1), win, -L * 0.3, 0.53, side * 0.225, false);
  put(m.root, rbox(0.02, 0.13, 0.3, 0.01, 1), win, -L * 0.125, 0.53, 0, false);
  const lamp = lampMat();
  m.glows.push(lamp);
  const lp = put(m.root, cyl(0.04, 0.04, 0.03, 12), lamp, L * 0.47, 0.42, 0, false);
  lp.rotation.z = Math.PI / 2;
  m.cab = new THREE.Object3D();
  m.cab.position.set(-L * 0.2, 0.74, 0.1);
  m.root.add(m.cab);
  if (d?.stripe) put(m.root, rbox(L * 0.62, 0.045, 0.37, 0.01, 1), mat(d.stripe, 0.4), L * 0.15, 0.36, 0, false);
  dress(m, d, { L, stripeY: 0.36, stripeX: -L * 0.3, stripeLen: L * 0.34, width: 0.445, cabX: -L * 0.3, cabY: 0.36, lampX: L * 0.47, lampY: 0.3 });
  return m;
}

/** A tender engine: a longer boiler, and a coal tender behind it. */
function tenderEngine(spec: TrainSpec, d?: Dress): Model {
  const m = tankEngine({ ...spec, length: spec.length * 0.7 }, d);
  m.root.children.forEach((c) => { c.position.x += spec.length * 0.15; });
  const tender = new THREE.Group();
  tender.position.x = -spec.length * 0.33;
  put(tender, rbox(spec.length * 0.3, 0.3, 0.42, 0.04, 2), mat(spec.colour, 0.35), 0, 0.36, 0);
  put(tender, rbox(spec.length * 0.26, 0.06, 0.36, 0.03, 1), mat('#2F3B52', 0.8), 0, 0.53, 0);
  if (d?.stripe) put(tender, rbox(spec.length * 0.3, 0.045, 0.43, 0.01, 1), mat(d.stripe, 0.4), 0, 0.36, 0, false);
  m.root.add(tender);
  wheelSet(m, -spec.length * 0.28, 0.08);
  wheelSet(m, -spec.length * 0.4, 0.08);
  return m;
}

const plates = new Map<string, THREE.MeshStandardMaterial | null>();
/** A brass plate with the engine's name on it, or its number. */
export function plateMat(d: Dress): THREE.MeshStandardMaterial | null {
  if (!d.name) return d.number ? numberMat(d.number) : null;
  const have = plates.get(d.name);
  if (have !== undefined) return have;
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96;
  const c = cv.getContext('2d');
  if (!c) return null;
  c.fillStyle = BRASS; c.fillRect(0, 0, 256, 96);
  c.strokeStyle = PAL.orange; c.lineWidth = 8; c.strokeRect(6, 6, 244, 84);
  c.fillStyle = PAL.ink; c.textAlign = 'center'; c.textBaseline = 'middle';
  let size = 64;
  do { c.font = `700 ${size}px Fredoka, system-ui, sans-serif`; size -= 4; } while (size > 24 && c.measureText(d.name).width > 218);
  c.fillText(d.name, 128, 51);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 });
  plates.set(d.name, m);
  return m;
}

/** A new top for the chimney: taller, or a crown. */
function chimneyCap(m: Model, cap: Dress['cap']) {
  if (!m.chimney || !cap || cap === 'plain') return;
  const at = m.chimney.position;
  const g = new THREE.Group(); g.name = 'cap';
  if (cap === 'tall') {
    put(g, cyl(0.055, 0.055, 0.13, 14), mat(PAL.navy, 0.4), at.x, at.y + 0.05, at.z);
    put(g, cyl(0.078, 0.07, 0.035, 14), mat(PAL.navy, 0.4), at.x, at.y + 0.125, at.z);
    m.chimney.position.y += 0.15;
  } else {
    const ring = cyl(0.082, 0.07, 0.05, 14);
    put(g, ring, mat(PAL.yellow, 0.3), at.x, at.y + 0.01, at.z);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      put(g, cyl(0.004, 0.022, 0.055, 6), mat(PAL.yellow, 0.3), at.x + Math.cos(a) * 0.066, at.y + 0.055, at.z + Math.sin(a) * 0.066, false);
      if (i % 2 === 0) put(g, sphere(0.012, 6, 5), mat(PAL.red, 0.3), at.x + Math.cos(a) * 0.066, at.y + 0.088, at.z + Math.sin(a) * 0.066, false);
    }
    m.chimney.position.y += 0.04;
  }
  mergeStatic(g, true);
  m.root.add(g);
}

/** The child's own touches on a Blender engine: its plates and its chimney top. */
function finish(m: Model, d?: Dress) {
  chimneyCap(m, d?.cap);
  const nm = d ? plateMat(d) : null;
  if (nm) for (const p of m.plates ?? []) {
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.08), nm);
    plate.name = 'number';
    plate.position.set(p.at.x, p.at.y, p.at.z + p.side * 0.012);
    if (p.side < 0) plate.rotation.y = Math.PI;
    m.root.add(plate);
  }
}

/** Bake the parts that never move into a few meshes (wheels and rods keep moving). */
function bake(m: Model): Model {
  for (const r of m.rods) r.userData.keep = true;
  mergeStatic(m.root, true);
  return m;
}

export function engineModel(spec: TrainSpec, d?: Dress): Model {
  const art = engineArt(spec, d);
  if (art) { finish(art, d); return art; }
  if (spec.kind === 'diesel' || spec.kind === 'electric' || spec.kind === 'tube') return bake(diesel(spec, d));
  if (spec.kind === 'tender') return bake(tenderEngine(spec, d));
  return bake(tankEngine(spec, d));
}

const COACH = { body: '#E5484D', band: '#FFF8EC', roof: '#66768D' };

export function carModel(car: CarSpec): Model {
  return carArt(car) ?? bake(buildCar(car));
}

function buildCar(car: CarSpec): Model {
  const m: Model = { root: new THREE.Group(), wheels: [], wheelRadius: 0.07, rods: [], glows: [] };
  const L = car.length;
  base(m, L);
  wheelSet(m, L * 0.3, 0.07);
  wheelSet(m, -L * 0.3, 0.07);
  if (car.load === 'people') {
    put(m.root, rbox(L, 0.34, 0.44, 0.05, 2), mat(COACH.body, 0.4), 0, 0.38, 0);
    put(m.root, rbox(L * 1.0, 0.09, 0.445, 0.02, 1), mat(COACH.band, 0.4), 0, 0.46, 0);
    put(m.root, rbox(L * 1.02, 0.06, 0.46, 0.03, 2), mat(COACH.roof, 0.5), 0, 0.575, 0);
    const win = windowMat();
    m.glows.push(win);
    // Windows along both sides, in fives: a ten frame of seats.
    const n = car.holds >= 20 ? 5 : 4;
    for (const side of [-1, 1]) for (let i = 0; i < n; i++) {
      put(m.root, rbox(L / (n + 1.6), 0.1, 0.02, 0.02, 1), win, -L / 2 + (L * (i + 0.8)) / (n + 0.6), 0.47, side * 0.223, false);
    }
  } else if (car.load === 'none') {
    // Guard's van: a little brown hut with a lamp on the back.
    put(m.root, rbox(L, 0.36, 0.42, 0.05, 2), mat('#B5523B', 0.5), 0, 0.39, 0);
    put(m.root, rbox(L * 1.05, 0.05, 0.46, 0.02, 1), mat('#66768D', 0.5), 0, 0.59, 0);
    const lamp = new THREE.MeshStandardMaterial({ color: '#E5484D', emissive: '#E5484D', emissiveIntensity: 0.3 });
    m.glows.push(lamp);
    put(m.root, sphere(0.035, 10, 8), lamp, -L / 2 - 0.02, 0.33, 0.1, false);
  } else {
    // Open wagons and hoppers.
    const c = car.load === 'stone' ? '#94A3B8' : car.load === 'milk' ? '#CBD5E1' : '#A86B3C';
    put(m.root, rbox(L, 0.2, 0.42, 0.03, 2), mat(c, 0.55), 0, 0.3, 0);
    put(m.root, rbox(L * 0.9, 0.02, 0.36, 0.01, 1), mat('#B5523B', 0.8), 0, 0.395, 0);
    if (car.holds === 5) {
      // Five loads in a row: a five frame you can count from the chase camera.
      const load = new THREE.InstancedMesh(rbox(0.1, 0.1, 0.26, 0.02, 1), new THREE.MeshStandardMaterial({ color: '#D9A066', roughness: 0.7 }), 5);
      const mtx = new THREE.Matrix4();
      for (let i = 0; i < 5; i++) load.setMatrixAt(i, mtx.makeTranslation(-L * 0.4 + (i + 0.5) * (L * 0.8) / 5, 0.45, 0));
      load.count = 0;
      load.castShadow = true;
      m.root.add(load);
      m.load = load;
    }
  }
  return m;
}
