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
import type { CarSpec, TrainSpec } from '../data/schema';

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
}

/** Colours for what a wagon carries. */
export const LOAD_COLOUR: Record<string, string> = { bricks: '#B5523B', flour: '#F4EAD2', stone: '#9AA3AD', apples: '#D9483B', crates: '#C89A5A' };

const BLACK = '#2B2B33';
const BRASS = '#D9B24C';
const GLASS = '#BFE6FF';

function lampMat() {
  // Its own material so it can glow at night.
  return new THREE.MeshStandardMaterial({ color: '#FFE27A', emissive: '#FFC93C', emissiveIntensity: 0.15, roughness: 0.3 });
}
function windowMat() {
  return new THREE.MeshStandardMaterial({ color: GLASS, emissive: '#FFD98A', emissiveIntensity: 0, roughness: 0.15 });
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
      tint(new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.056, 12).rotateX(Math.PI / 2), '#C9A24A'),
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
    const b = put(m.root, cyl(0.03, 0.03, 0.06, 8), mat('#888894', 0.4), end * (length / 2 + 0.02), 0.2, side * 0.12);
    b.rotation.z = Math.PI / 2;
  }
}

/** A tank engine like the Little Tank Engine: tall chimney, brass dome and bell, cab at the back. */
function tankEngine(spec: TrainSpec): Model {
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
    const rod = put(m.root, rbox(L * 0.3, 0.025, 0.02, 0.008, 1), mat('#B8B8C4', 0.3), L * 0.085, 0.11, side * 0.21);
    m.rods.push(rod);
  }
  // Boiler and side tanks.
  const boiler = put(m.root, cyl(0.16, 0.16, L * 0.58, 18), paint, L * 0.12, 0.38, 0);
  boiler.rotation.z = Math.PI / 2;
  put(m.root, rbox(L * 0.5, 0.2, 0.42, 0.05, 2), paint, L * 0.1, 0.3, 0);
  put(m.root, rbox(L * 0.5, 0.04, 0.43, 0.02, 1), dark, L * 0.1, 0.21, 0);
  // Smokebox front.
  const smoke = put(m.root, cyl(0.165, 0.165, 0.08, 18), mat('#33333D', 0.45), L * 0.43, 0.38, 0);
  smoke.rotation.z = Math.PI / 2;
  // Tall chimney.
  put(m.root, cyl(0.055, 0.045, 0.24, 12), mat('#33333D', 0.45), L * 0.36, 0.62, 0);
  put(m.root, cyl(0.07, 0.07, 0.04, 12), mat('#44444F', 0.4), L * 0.36, 0.74, 0);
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
  return m;
}

/** A diesel like the Yard Shunter: a long bonnet, a cab, and black and yellow stripes. */
function diesel(spec: TrainSpec): Model {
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
    put(m.root, rbox(0.02, 0.06, 0.34, 0.005, 1), mat(i % 2 ? '#F2C230' : BLACK, 0.4), L * 0.465, 0.24 + i * 0.065, 0, false);
  }
  put(m.root, cyl(0.03, 0.03, 0.08, 8), mat('#55555F', 0.4), L * 0.3, 0.5, 0);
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
  return m;
}

/** A tender engine: a longer boiler, and a coal tender behind it. */
function tenderEngine(spec: TrainSpec): Model {
  const m = tankEngine({ ...spec, length: spec.length * 0.7 });
  m.root.children.forEach((c) => { c.position.x += spec.length * 0.15; });
  const tender = new THREE.Group();
  tender.position.x = -spec.length * 0.33;
  put(tender, rbox(spec.length * 0.3, 0.3, 0.42, 0.04, 2), mat(spec.colour, 0.35), 0, 0.36, 0);
  put(tender, rbox(spec.length * 0.26, 0.06, 0.36, 0.03, 1), mat('#2B2B2B', 0.8), 0, 0.53, 0);
  m.root.add(tender);
  wheelSet(m, -spec.length * 0.28, 0.08);
  wheelSet(m, -spec.length * 0.4, 0.08);
  return m;
}

/** Bake the parts that never move into a few meshes (wheels and rods keep moving). */
function bake(m: Model): Model {
  for (const r of m.rods) r.userData.keep = true;
  mergeStatic(m.root, true);
  return m;
}

export function engineModel(spec: TrainSpec): Model {
  if (spec.kind === 'diesel' || spec.kind === 'electric' || spec.kind === 'tube') return bake(diesel(spec));
  if (spec.kind === 'tender') return bake(tenderEngine(spec));
  return bake(tankEngine(spec));
}

const COACH = { body: '#C8563F', band: '#F4E3C1', roof: '#6E6E78' };

export function carModel(car: CarSpec): Model {
  return bake(buildCar(car));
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
    put(m.root, rbox(L, 0.36, 0.42, 0.05, 2), mat('#7A5C3E', 0.5), 0, 0.39, 0);
    put(m.root, rbox(L * 1.05, 0.05, 0.46, 0.02, 1), mat('#55555F', 0.5), 0, 0.59, 0);
    const lamp = new THREE.MeshStandardMaterial({ color: '#E8443A', emissive: '#E8443A', emissiveIntensity: 0.3 });
    m.glows.push(lamp);
    put(m.root, sphere(0.035, 10, 8), lamp, -L / 2 - 0.02, 0.33, 0.1, false);
  } else {
    // Open wagons and hoppers.
    const c = car.load === 'stone' ? '#8D96A0' : car.load === 'milk' ? '#E8E8EE' : '#8E7A62';
    put(m.root, rbox(L, 0.2, 0.42, 0.03, 2), mat(c, 0.55), 0, 0.3, 0);
    put(m.root, rbox(L * 0.9, 0.02, 0.36, 0.01, 1), mat('#4A3C30', 0.8), 0, 0.395, 0);
    if (car.holds === 5) {
      // Five loads in a row: a five frame you can count from the chase camera.
      const load = new THREE.InstancedMesh(rbox(0.1, 0.1, 0.26, 0.02, 1), new THREE.MeshStandardMaterial({ color: '#C89A5A', roughness: 0.7 }), 5);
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
