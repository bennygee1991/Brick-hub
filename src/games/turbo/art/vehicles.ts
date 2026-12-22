/**
 * Turbo Town garage: ten original vehicles in a polished toy-racer style.
 * Bodies are smooth sculpted shells (a curved side outline, extruded and
 * rounded at the edges), with deep tyres, spoked rims, chrome, glass and
 * decals. Every design here is our own; nothing is copied from another game.
 */
import { character } from './characters';
import type { CastId } from '../story/cast';
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Look } from '../../../core/look';
import type { AnimalId } from '../../../core/types';
import { cyl, mat, put, rbox, sphere } from '../../../hub/toy';
import { paint, tyreGeo } from '../carModel';
import { batterySaver } from '../../../core/saver';
import { joinCar } from './joinCar';
import { TT, canvasTex, numberTex, racer } from './kit';

// ---------------------------------------------------------------- materials

const chrome = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.1, metalness: 1 });
const rubber = new THREE.MeshStandardMaterial({ color: '#23324A', roughness: 0.82 });
const dark = new THREE.MeshStandardMaterial({ color: '#23324A', roughness: 0.5 });
const glass = new THREE.MeshPhysicalMaterial({ color: '#BFE6FF', roughness: 0.04, transparent: true, opacity: 0.24, clearcoat: 1, depthWrite: false });
const lampMat = new THREE.MeshStandardMaterial({ color: '#FFF4DC', emissive: '#FFF1A8', emissiveIntensity: 0.9, roughness: 0.1 });
const tailMat = new THREE.MeshStandardMaterial({ color: '#E5484D', emissive: '#E5484D', emissiveIntensity: 0.6, roughness: 0.2 });

// ---------------------------------------------------------------- shape helpers

/** How finely the car being built is shaped: 1 up close, less for cars seen from further away. */
let detail = 1;
const steps = (n: number, least: number) => Math.max(least, Math.round(n * detail));

type P2 = [number, number];

/** A smooth closed outline through the points (Catmull-Rom). */
function outline(pts: P2[], n = steps(120, pts.length * 3)): THREE.Shape {
  const c = new THREE.CatmullRomCurve3(pts.map(([a, b]) => new THREE.Vector3(a, b, 0)), true, 'centripetal');
  return new THREE.Shape(c.getPoints(n).map((p) => new THREE.Vector2(p.x, p.y)));
}

function smooth(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  geo.deleteAttribute('uv'); geo.deleteAttribute('normal');
  const m = mergeVertices(geo, 1e-4);
  m.computeVertexNormals();
  return m;
}

/**
 * A body shell from its side outline: points are [z forward, y up]; width is
 * across the car. Edges are rounded by `round`. Its flat sides sit at x = ±width/2.
 */
function shell(parent: THREE.Object3D, pts: P2[], width: number, m: THREE.Material, round = 0.12, x = 0): THREE.Mesh {
  const r = Math.min(round, width * 0.45);
  const depth = Math.max(0.005, width - 2 * r);
  const geo = new THREE.ExtrudeGeometry(outline(pts), { depth, bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.8, bevelSegments: steps(7, 2), curveSegments: 4 });
  geo.translate(0, 0, -depth / 2);
  geo.rotateY(-Math.PI / 2);
  return put(parent, smooth(geo), m, x, 0, 0);
}

/** A shell from its top-down outline ([x right, z forward]) raised by h from y. */
function slab(parent: THREE.Object3D, pts: P2[], h: number, y: number, m: THREE.Material, round = 0.08): THREE.Mesh {
  const r = Math.min(round, h * 0.45);
  const depth = Math.max(0.005, h - 2 * r);
  const geo = new THREE.ExtrudeGeometry(outline(pts.map(([a, b]) => [a, -b] as P2)), { depth, bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.8, bevelSegments: steps(6, 1), curveSegments: 4 });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, y + r, 0);
  return put(parent, smooth(geo), m);
}

/** A round shape turned on a lathe along z: points are [z, radius]. */
function turned(parent: THREE.Object3D, pts: P2[], m: THREE.Material, seg = 32): THREE.Mesh {
  const sorted = [...pts].sort((a, b) => a[0] - b[0]);
  const geo = new THREE.LatheGeometry(sorted.map(([z, r]) => new THREE.Vector2(Math.max(0.0001, r), z)), steps(seg, 14));
  geo.rotateX(Math.PI / 2);
  return put(parent, geo, m);
}

/** A rounded bar from a to b. */
function bar(parent: THREE.Object3D, a: P3, b: P3, r: number, m: THREE.Material): THREE.Mesh {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const mesh = put(parent, new THREE.CapsuleGeometry(r, Math.max(0.001, A.distanceTo(B)), steps(4, 1), steps(10, 6)), m);
  mesh.position.copy(A).add(B).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  return mesh;
}
type P3 = [number, number, number];

/** Both sides: call f with s = -1 and 1. */
const both = (f: (s: number) => void) => { f(-1); f(1); };

// ---------------------------------------------------------------- decals

function plane(tex: THREE.Texture, w: number, h: number): THREE.Mesh {
  const m = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.3, polygonOffset: true, polygonOffsetFactor: -2 });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}

/** A decal on both flat sides of a shell (x = ±half), mirrored on the left so it points forward on both. */
function sideDecal(parent: THREE.Object3D, tex: THREE.Texture, w: number, h: number, z: number, y: number, half: number, mirror = false): void {
  both((s) => {
    const p = plane(tex, w, h);
    p.position.set(s * (half + 0.004), y, z);
    p.rotation.y = s * Math.PI / 2;
    if (mirror && s < 0) p.scale.x = -1;
    parent.add(p);
  });
}

/** A decal lying on a surface facing up (tilted by `tilt` toward the front). */
function topDecal(parent: THREE.Object3D, tex: THREE.Texture, w: number, h: number, z: number, y: number, tilt = 0): void {
  const p = plane(tex, w, h);
  p.position.set(0, y, z);
  p.rotation.set(-Math.PI / 2 + tilt, 0, 0);
  parent.add(p);
}

const texCache = new Map<string, THREE.CanvasTexture>();
const once = (k: string, f: () => THREE.CanvasTexture) => { let t = texCache.get(k); if (!t) { t = f(); texCache.set(k, t); } return t; };

/** The Brick Hub badge: a little brick with four studs. */
const badgeTex = () => once('badge', () => canvasTex(128, 96, (c) => {
  c.fillStyle = '#FFFFFF'; c.beginPath(); c.roundRect(6, 18, 116, 72, 16); c.fill();
  c.fillStyle = TT.red; c.beginPath(); c.roundRect(14, 26, 100, 56, 10); c.fill();
  for (const x of [34, 58, 82, 106 - 12]) { c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(x, 18, 9, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = '#FFFFFF'; c.font = '800 34px Fredoka, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BH', 64, 56);
}));

/** Flames that start at the left (front) and lick back to the right. */
const flameTex = (outer: string, inner: string) => once(`fl${outer}${inner}`, () => canvasTex(512, 160, (c) => {
  const tongue = (y: number, len: number, th: number, col: string) => {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, y - th);
    c.bezierCurveTo(len * 0.4, y - th * 1.4, len * 0.7, y - th * 0.2, len, y - th * 0.9);
    c.bezierCurveTo(len * 0.75, y + th * 0.1, len * 0.45, y + th * 0.9, 0, y + th); c.closePath(); c.fill();
  };
  const rows: [number, number][] = [[30, 380], [58, 500], [86, 430], [114, 470], [140, 330]];
  for (const [y, l] of rows) tongue(y, l, 24, outer);
  for (const [y, l] of rows) tongue(y, l * 0.7, 12, inner);
}));

/** Racing stripes / chevrons. */
const chevronTex = (col: string) => once(`ch${col}`, () => canvasTex(256, 64, (c) => {
  c.fillStyle = col;
  for (let i = 0; i < 4; i++) { const x = 20 + i * 56; c.beginPath(); c.moveTo(x, 6); c.lineTo(x + 30, 32); c.lineTo(x, 58); c.lineTo(x + 18, 58); c.lineTo(x + 48, 32); c.lineTo(x + 18, 6); c.closePath(); c.fill(); }
}));

const starTex = (col: string) => once(`st${col}`, () => canvasTex(128, 128, (c) => {
  c.fillStyle = col; c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 24 : 58; c.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); }
  c.closePath(); c.fill(); c.lineWidth = 8; c.strokeStyle = '#FFFFFF'; c.stroke();
}));

// ---------------------------------------------------------------- parts

export type TyreKind = 'slick' | 'tread' | 'mud' | 'whitewall';
interface WheelLook { r: number; w: number; tyre: TyreKind; rim: string; spokes?: number; stripe?: string }

/** A wheel: deep tyre (with tread blocks when off-road), dished spoked rim, chrome hub. Axle along x. */
export function wheel(o: WheelLook): THREE.Group {
  const g = new THREE.Group();
  const { r, w } = o;
  put(g, tyreGeo(r, w), rubber);
  if (o.tyre === 'tread' || o.tyre === 'mud') {
    const big = o.tyre === 'mud';
    const n = Math.round((Math.PI * 2 * r) / (big ? 0.2 : 0.14));
    const block = rbox(w * (big ? 0.5 : 0.44), big ? 0.11 : 0.07, big ? 0.13 : 0.08, 0.025, detail < 1 ? 1 : 2);
    const inst = new THREE.InstancedMesh(block, rubber, n * 2);
    const d = new THREE.Object3D();
    for (let i = 0; i < n * 2; i++) {
      const a = ((Math.floor(i / 2) + (i % 2) * 0.5) / n) * Math.PI * 2;
      const side = i % 2 ? 1 : -1;
      d.position.set(side * w * (big ? 0.27 : 0.24), Math.cos(a) * (r - 0.01), Math.sin(a) * (r - 0.01));
      d.rotation.set(a, 0, side * 0.25);
      d.updateMatrix(); inst.setMatrixAt(i, d.matrix);
    }
    inst.castShadow = true; g.add(inst);
  }
  const rimR = r * (o.tyre === 'mud' ? 0.52 : 0.6);
  const rimM = paint(o.rim);
  both((s) => {
    const x = s * (w / 2 - 0.02);
    if (o.tyre === 'whitewall') { const ww = put(g, new THREE.TorusGeometry(r * 0.78, r * 0.09, 8, 36), mat('#FFFFFF', 0.4), x, 0, 0); ww.rotation.y = Math.PI / 2; ww.scale.z = 0.4; }
    if (o.stripe) { const st = put(g, new THREE.TorusGeometry(r * 0.84, r * 0.035, 6, 36), mat(o.stripe, 0.4), x + s * 0.01, 0, 0); st.rotation.y = Math.PI / 2; }
    // Rim lip, dark dish, spokes, hub
    const lip = put(g, new THREE.TorusGeometry(rimR, r * 0.06, 8, 32), rimM, x, 0, 0); lip.rotation.y = Math.PI / 2;
    const dish = put(g, cyl(rimR, rimR, 0.02, 28), dark, x - s * 0.04, 0, 0); dish.rotation.z = Math.PI / 2;
    const n = o.spokes ?? 5;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const sp = put(g, rbox(0.04, rimR * 0.95, r * 0.16, 0.02, 2), rimM, x - s * 0.02, Math.cos(a) * rimR * 0.5, Math.sin(a) * rimR * 0.5);
      sp.rotation.x = -a;
    }
    const hub = put(g, sphere(r * 0.2, 16, 10), chrome, x, 0, 0); hub.scale.x = 0.5;
  });
  const axle = put(g, cyl(rimR * 0.9, rimR * 0.9, w - 0.06, 24), rimM); axle.rotation.z = Math.PI / 2;
  return g;
}

/** A round lamp facing forward (or back with dir = -1). */
function lamp(parent: THREE.Object3D, r: number, x: number, y: number, z: number, dir = 1, m = lampMat): void {
  const ring = put(parent, new THREE.TorusGeometry(r, r * 0.22, 8, 24), chrome, x, y, z); ring.rotation.y = 0;
  const l = put(parent, sphere(r, 16, 10), m, x, y, z - dir * r * 0.35); l.scale.z = 0.6;
}

/** An exhaust pipe: flared chrome tube from a toward b. */
function exhaust(parent: THREE.Object3D, a: P3, b: P3, r: number): void {
  bar(parent, a, b, r, chrome);
  const tip = put(parent, cyl(r * 1.5, r * 1.15, r * 2.2, 16), chrome, ...b);
  tip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize());
  const hole = put(parent, cyl(r * 1.1, r * 1.1, r * 2.3, 14), mat('#23324A', 0.9), ...b);
  hole.quaternion.copy(tip.quaternion);
}

function steeringWheel(parent: THREE.Object3D, y: number, z: number, tilt = -0.9): void {
  const col = put(parent, cyl(0.025, 0.025, 0.36, 8), dark, 0, y - 0.12, z + 0.12); col.rotation.x = tilt;
  const ring = put(parent, new THREE.TorusGeometry(0.15, 0.032, 8, 24), dark, 0, y, z); ring.rotation.x = tilt;
  put(parent, sphere(0.045, 10, 8), paint(TT.red), 0, y, z);
}

function seatShell(parent: THREE.Object3D, z: number, y: number, colour: string, w = 0.55): void {
  const s = shell(parent, [[0.28, 0], [-0.05, 0], [-0.16, 0.1], [-0.2, 0.55], [-0.08, 0.6], [0, 0.18], [0.26, 0.14]], w, mat(colour, 0.5), 0.07);
  s.position.set(0, y, z);
}

/** Seat a helmeted animal driver. */
function seatDriver(parent: THREE.Object3D, d: DriverLook, y: number, z: number, scale = 0.5): THREE.Group {
  const r = d.cast ? character(d.cast) : racer(d.animal, d.suit, d.helmet, d.stripe, d.number, d.own);
  if (d.waves) for (const o of [...r.userData.waves.turns, r.userData.waves.arm] as THREE.Object3D[]) o.userData.anchor = true;
  else delete r.userData.waves;
  r.scale.setScalar(scale); r.position.set(0, y, z);
  parent.add(r);
  return r;
}

/** A clear glass cabin with a painted roof and pillars, so the driver shows. */
function cabin(parent: THREE.Object3D, glassPts: P2[], roofPts: P2[], width: number, m: THREE.Material, a: [P2, P2], c: [P2, P2], pr = 0.045): void {
  shell(parent, glassPts, width, glass, 0.08);
  shell(parent, roofPts, width + 0.04, m, 0.05);
  both((s) => {
    bar(parent, [s * width / 2, a[0][1], a[0][0]], [s * width / 2, a[1][1], a[1][0]], pr, m);
    bar(parent, [s * width / 2, c[0][1], c[0][0]], [s * width / 2, c[1][1], c[1][0]], pr * 1.4, m);
  });
}

// ---------------------------------------------------------------- the ten vehicles

export interface DriverLook { animal: AnimalId; suit: string; helmet: string; stripe: string; number?: number; /** Can wave (its head and arm are kept as separate parts, so only the child's own driver does). */ waves?: boolean; /** A real player's animal: its own fur and face. */ own?: { colour?: string; look?: Partial<Look> }; /** Someone from Cup Week instead of an animal in a helmet. */ cast?: CastId }
/** A car's paint. The helmet matches the car until it has its own colour. */
export interface CarPaint { c1?: string; c2?: string; helmet?: string }
export interface Stats { speed: number; accel: number; handling: number; grip: number; offroad: number; weight: number }
export interface VehicleDef {
  id: string; name: string; kind: 'kart' | 'racer' | 'buggy' | 'truck' | 'car' | 'special';
  blurb: string; price: number; stats: Stats; colours: [string, string]; driver: DriverLook;
  build(c1: string, c2: string, d: DriverLook): THREE.Group;
}

interface Built { g: THREE.Group; wheels: THREE.Group[] }
function addWheel(b: Built, o: WheelLook, x: number, z: number, y = o.r): THREE.Group {
  const wh = wheel(o); wh.position.set(x, y, z); b.g.add(wh); b.wheels.push(wh); return wh;
}
function start(): Built { return { g: new THREE.Group(), wheels: [] }; }
/** (Wheels spin and steer, so each stays its own piece when the car is joined.) */
function finish(b: Built): THREE.Group { for (const w of b.wheels) w.userData.anchor = true; b.g.userData.wheels = b.wheels; return b.g; }

/** 1. Zoomer: the classic sprint kart. Light, quick off the line, turns on a coin. */
function zoomer(c1: string, c2: string, d: DriverLook): THREE.Group {
  const b = start(), g = b.g, p1 = paint(c1), p2 = paint(c2);
  put(g, rbox(1.05, 0.08, 2.05, 0.04), dark, 0, 0.24, -0.05);
  // Nose cone with a centre stripe and number
  shell(g, [[0.22, 0.26], [0.75, 0.27], [1.22, 0.3], [1.36, 0.4], [1.24, 0.52], [0.8, 0.58], [0.36, 0.64], [0.2, 0.48]], 0.92, p1, 0.16);
  shell(g, [[0.26, 0.5], [0.8, 0.585], [1.25, 0.53], [1.28, 0.5], [0.8, 0.55], [0.3, 0.47]], 0.26, p2, 0.05).position.y = 0.09;
  topDecal(g, numberTex(d.number ?? 1), 0.24, 0.24, 1.05, 0.715, 0.25);
  // Side pods with a white flash
  both((s) => {
    slab(g, [[0.42 * s, -0.55], [0.76 * s, -0.45], [0.8 * s, 0.35], [0.5 * s, 0.6], [0.4 * s, 0.1]], 0.22, 0.25, p1, 0.08);
    slab(g, [[0.52 * s, -0.4], [0.74 * s, -0.32], [0.74 * s, 0.25], [0.55 * s, 0.36]], 0.04, 0.47, p2, 0.015);
  });
  sideDecal(g, badgeTex(), 0.24, 0.18, 0.62, 0.42, 0.46);
  // Bumpers
  bar(g, [-0.62, 0.3, 1.42], [0.62, 0.3, 1.42], 0.05, chrome);
  both((s) => bar(g, [0.55 * s, 0.3, 1.42], [0.42 * s, 0.28, 1.1], 0.04, chrome));
  slab(g, [[-0.85, -1.08], [0.85, -1.08], [0.82, -1.3], [-0.82, -1.3]], 0.18, 0.28, p2, 0.08);
  // Seat, engine, upswept twin exhausts
  seatShell(g, -0.32, 0.3, TT.ink);
  put(g, rbox(0.42, 0.34, 0.4, 0.08), chrome, 0.32, 0.5, -0.82);
  put(g, rbox(0.3, 0.16, 0.3, 0.06), dark, 0.32, 0.72, -0.82);
  exhaust(g, [0.12, 0.5, -0.9], [0.08, 0.86, -1.3], 0.05);
  exhaust(g, [0.0, 0.48, -0.9], [-0.06, 0.82, -1.32], 0.05);
  steeringWheel(g, 0.78, 0.28);
  seatDriver(g, d, 0.36, -0.3);
  addWheel(b, { r: 0.28, w: 0.26, tyre: 'slick', rim: c2, spokes: 5 }, 0.74, 0.86);
  addWheel(b, { r: 0.28, w: 0.26, tyre: 'slick', rim: c2, spokes: 5 }, -0.74, 0.86);
  addWheel(b, { r: 0.38, w: 0.42, tyre: 'slick', rim: c2, spokes: 5, stripe: c1 }, 0.84, -0.84);
  addWheel(b, { r: 0.38, w: 0.42, tyre: 'slick', rim: c2, spokes: 5, stripe: c1 }, -0.84, -0.84);
  return finish(b);
}

/** 2. Pocket GP: a chunky little grand-prix racer. Fastest on smooth tarmac, hates mud. */
function pocketGP(c1: string, c2: string, d: DriverLook): THREE.Group {
  const b = start(), g = b.g, p1 = paint(c1), p2 = paint(c2);
  shell(g, [[-1.12, 0.28], [-0.4, 0.24], [0.6, 0.24], [1.42, 0.27], [1.5, 0.36], [1.05, 0.46], [0.45, 0.56], [0.1, 0.66], [-0.5, 0.7], [-1.05, 0.6]], 0.56, p1, 0.18);
  shell(g, [[0.15, 0.62], [0.6, 0.53], [1.2, 0.42], [1.45, 0.35], [1.2, 0.46], [0.6, 0.57], [0.18, 0.66]], 0.2, p2, 0.05).position.y = 0.1;
  // Air box behind the driver
  shell(g, [[-0.78, 0.62], [-0.3, 0.66], [-0.36, 1.04], [-0.55, 1.08], [-0.78, 0.9]], 0.3, p1, 0.1);
  put(g, rbox(0.16, 0.12, 0.06, 0.04), dark, 0, 0.98, -0.32);
  // Side pods
  both((s) => {
    slab(g, [[0.25 * s, -0.75], [0.62 * s, -0.6], [0.66 * s, 0.2], [0.5 * s, 0.4], [0.26 * s, 0.35]], 0.28, 0.22, p1, 0.1);
    slab(g, [[0.36 * s, -0.55], [0.6 * s, -0.45], [0.62 * s, 0.12], [0.42 * s, 0.24]], 0.04, 0.49, p2, 0.015);
  });
  sideDecal(g, chevronTex('#FFFFFF'), 0.6, 0.15, 0.85, 0.37, 0.28, true);
  sideDecal(g, badgeTex(), 0.2, 0.15, -0.6, 0.48, 0.28);
  topDecal(g, numberTex(d.number ?? 7), 0.2, 0.2, 0.75, 0.75, 0.25);
  // Front wing with end plates
  slab(g, [[-0.8, 1.38], [0.8, 1.38], [0.8, 1.62], [0, 1.72], [-0.8, 1.62]], 0.06, 0.13, p2, 0.025);
  slab(g, [[-0.78, 1.28], [0.78, 1.28], [0.78, 1.42], [-0.78, 1.42]], 0.04, 0.24, p1, 0.015);
  both((s) => put(g, rbox(0.05, 0.22, 0.46, 0.02), p1, 0.82 * s, 0.22, 1.48));
  // Rear wing on two pylons
  both((s) => bar(g, [0.12 * s, 0.6, -1.05], [0.12 * s, 0.98, -1.15], 0.03, dark));
  slab(g, [[-0.62, -1.02], [0.62, -1.02], [0.62, -1.38], [-0.62, -1.38]], 0.07, 0.96, p1, 0.03);
  slab(g, [[-0.62, -1.06], [0.62, -1.06], [0.62, -1.26], [-0.62, -1.26]], 0.05, 1.08, p2, 0.02);
  both((s) => put(g, rbox(0.05, 0.36, 0.5, 0.02), p1, 0.65 * s, 1.0, -1.2));
  // Safety halo and mirrors
  const halo = put(g, new THREE.TorusGeometry(0.24, 0.03, 8, 24, Math.PI), dark, 0, 0.7, 0.04); halo.rotation.y = Math.PI / 2; halo.scale.set(1, 0.7, 1.4);
  both((s) => { bar(g, [0.24 * s, 0.6, 0.35], [0.36 * s, 0.7, 0.35], 0.015, dark); put(g, rbox(0.12, 0.07, 0.03, 0.02), p1, 0.38 * s, 0.72, 0.35); });
  seatDriver(g, d, 0.28, -0.16, 0.46);
  for (const [x, z, r, w] of [[0.74, 1.0, 0.34, 0.3], [-0.74, 1.0, 0.34, 0.3], [0.8, -0.86, 0.42, 0.44], [-0.8, -0.86, 0.42, 0.44]] as const) {
    addWheel(b, { r, w, tyre: 'slick', rim: c2, spokes: 6, stripe: TT.yellow }, x, z);
  }
  // Suspension arms
  both((s) => { bar(g, [0.25 * s, 0.32, 1.0], [0.6 * s, 0.34, 1.0], 0.02, dark); bar(g, [0.55 * s, 0.4, -0.86], [0.62 * s, 0.42, -0.86], 0.02, dark); });
  return finish(b);
}

/** 3. Pebble: a round bubble car with a glass dome. Light and nimble; gets pushed about. */
function pebble(c1: string, c2: string, d: DriverLook): THREE.Group {
  const b = start(), g = b.g, p1 = paint(c1), p2 = paint(c2);
  shell(g, [[-1.0, 0.3], [0, 0.24], [1.0, 0.3], [1.14, 0.52], [1.0, 0.76], [0.4, 0.84], [-0.5, 0.86], [-1.02, 0.76], [-1.14, 0.52]], 1.36, p1, 0.3);
  // Bumper band round the middle
  shell(g, [[-1.06, 0.42], [0, 0.4], [1.08, 0.42], [1.2, 0.5], [1.08, 0.58], [0, 0.56], [-1.06, 0.58], [-1.2, 0.5]], 1.44, p2, 0.06);
  // Glass dome and a chrome seal
  const dome = put(g, new THREE.SphereGeometry(0.6, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), glass, 0, 0.84, -0.12); dome.scale.set(1, 0.95, 1.2);
  const seal = put(g, new THREE.TorusGeometry(0.6, 0.035, 8, 40), chrome, 0, 0.85, -0.12); seal.rotation.x = Math.PI / 2; seal.scale.set(1, 1.2, 1);
  seatDriver(g, d, 0.5, -0.18, 0.5);
  // Spots
  for (const [z, y, r] of [[0.55, 0.68, 0.11], [-0.35, 0.7, 0.14], [0.1, 0.72, 0.07], [-0.85, 0.66, 0.08]] as const) both((s) => { const sp = put(g, sphere(r, 16, 10), mat('#FFFFFF', 0.35), s * 0.81, y, z); sp.scale.x = 0.18; });
  sideDecal(g, badgeTex(), 0.22, 0.16, 0.0, 0.42, 0.72);
  // Big round eyes-free headlights, tail lights, antenna with a ball
  both((s) => { lamp(g, 0.12, 0.42 * s, 0.6, 1.16); lamp(g, 0.07, 0.5 * s, 0.6, -1.18, -1, tailMat); });
  bar(g, [0.4, 0.8, -0.85], [0.5, 1.6, -0.95], 0.012, chrome);
  put(g, sphere(0.07, 12, 10), paint(TT.pink), 0.5, 1.62, -0.95);
  for (const [x, z] of [[0.64, 0.7], [-0.64, 0.7], [0.64, -0.7], [-0.64, -0.7]] as const) addWheel(b, { r: 0.27, w: 0.26, tyre: 'whitewall', rim: c2, spokes: 4 }, x, z);
  return finish(b);
}

/** 4. Dust Devil: an open dune buggy with a roll cage. Loves sand, grass and jumps. */
function dustDevil(c1: string, c2: string, d: DriverLook): THREE.Group {
  const b = start(), g = b.g, p1 = paint(c1), p2 = paint(c2);
  shell(g, [[-0.95, 0.5], [0.2, 0.46], [1.05, 0.52], [1.25, 0.66], [1.0, 0.8], [0.35, 0.76], [-0.55, 0.8], [-1.02, 0.86]], 1.0, p1, 0.14);
  shell(g, [[0.4, 0.74], [1.0, 0.77], [1.22, 0.66], [1.18, 0.62], [0.95, 0.72], [0.42, 0.7]], 1.02, p2, 0.04).position.y = 0.08;
  sideDecal(g, starTex(c2), 0.3, 0.3, 0.55, 0.64, 0.5);
  sideDecal(g, badgeTex(), 0.2, 0.15, -0.55, 0.64, 0.5);
  // Bash plate
  shell(g, [[0.9, 0.4], [1.3, 0.48], [1.36, 0.58], [1.0, 0.56]], 0.8, chrome, 0.04);
  // Roll cage
  const cage = paint(TT.ink);
  both((s) => {
    bar(g, [0.42 * s, 0.78, 0.35], [0.36 * s, 1.5, 0.05], 0.04, cage);
    bar(g, [0.42 * s, 0.82, -0.6], [0.36 * s, 1.5, -0.45], 0.04, cage);
    bar(g, [0.36 * s, 1.5, 0.05], [0.36 * s, 1.5, -0.45], 0.04, cage);
    bar(g, [0.42 * s, 0.82, -0.6], [0.2 * s, 0.85, -0.95], 0.035, cage);
  });
  bar(g, [-0.36, 1.5, 0.05], [0.36, 1.5, 0.05], 0.04, cage);
  bar(g, [-0.36, 1.5, -0.45], [0.36, 1.5, -0.45], 0.04, cage);
  // Light bar with four lamps
  put(g, rbox(0.82, 0.1, 0.12, 0.04), dark, 0, 1.58, 0.06);
  for (const x of [-0.3, -0.1, 0.1, 0.3]) lamp(g, 0.05, x, 1.58, 0.14);
  // Rear engine, stacks and spare tyre
  put(g, rbox(0.5, 0.3, 0.36, 0.08), chrome, 0, 0.92, -0.82);
  for (const x of [-0.14, 0.14]) put(g, cyl(0.05, 0.06, 0.16, 12), dark, x, 1.1, -0.82);
  exhaust(g, [0.22, 0.9, -0.95], [0.26, 1.22, -1.1], 0.04);
  const spare = wheel({ r: 0.3, w: 0.22, tyre: 'mud', rim: c2, spokes: 5 }); spare.position.set(0, 0.95, -1.15); spare.rotation.set(0, Math.PI / 2, 0.25); g.add(spare);
  seatShell(g, -0.15, 0.62, TT.ink, 0.5);
  steeringWheel(g, 1.02, 0.36);
  seatDriver(g, d, 0.64, -0.12, 0.5);
  // Long-travel suspension
  for (const [x, z] of [[0.82, 0.86], [-0.82, 0.86], [0.82, -0.86], [-0.82, -0.86]] as const) {
    addWheel(b, { r: 0.48, w: 0.42, tyre: 'mud', rim: c2, spokes: 5 }, x, z);
    const s = Math.sign(x);
    bar(g, [0.4 * s, 0.55, z], [0.62 * s, 0.48, z], 0.03, chrome);
    for (let i = 0; i < 5; i++) put(g, new THREE.TorusGeometry(0.06, 0.015, 6, 14), paint(TT.yellow), 0.48 * s, 0.62 + i * 0.04, z + 0.12).rotation.x = Math.PI / 2;
    bar(g, [0.48 * s, 0.56, z + 0.12], [0.48 * s, 0.84, z + 0.12], 0.02, chrome);
  }
  return finish(b);
}

/** 5. Stomper: a monster truck on giant tyres. Slow to get going, unstoppable once moving. */
function stomper(c1: string, c2: string, d: DriverLook): THREE.Group {
  const b = start(), g = b.g, p1 = paint(c1), p2 = paint(c2);
  const body = new THREE.Group(); body.position.y = 0.0; g.add(body);
  shell(body, [[-1.35, 0.98], [1.35, 0.98], [1.46, 1.2], [1.34, 1.38], [0.58, 1.46], [-1.38, 1.5], [-1.46, 1.2]], 1.36, p1, 0.15);
  cabin(body, [[0.6, 1.4], [0.36, 1.9], [-0.36, 1.94], [-0.52, 1.42]], [[0.4, 1.88], [-0.4, 1.92], [-0.4, 2.0], [0.37, 1.97]], 1.16, p1, [[0.58, 1.44], [0.37, 1.92]], [[-0.5, 1.48], [-0.39, 1.94]]);
  // Lower stripe and flames
  shell(body, [[-1.38, 1.04], [1.38, 1.04], [1.47, 1.14], [-1.47, 1.14]], 1.4, p2, 0.03);
  sideDecal(body, flameTex(c2, TT.yellow), 1.3, 0.4, 0.55, 1.28, 0.7, true);
  sideDecal(body, numberTex(d.number ?? 5), 0.3, 0.3, -0.85, 1.28, 0.7);
  // Grille, lights, bull bar, roof lamps, exhaust stacks
  put(body, rbox(0.9, 0.22, 0.06, 0.04), chrome, 0, 1.2, 1.5);
  both((s) => lamp(body, 0.09, 0.5 * s, 1.24, 1.5));
  bar(body, [-0.62, 1.0, 1.62], [0.62, 1.0, 1.62], 0.05, chrome);
  both((s) => bar(body, [0.45 * s, 0.98, 1.62], [0.45 * s, 1.32, 1.6], 0.04, chrome));
  bar(body, [-0.45, 1.32, 1.6], [0.45, 1.32, 1.6], 0.04, chrome);
  put(body, rbox(0.7, 0.08, 0.12, 0.03), dark, 0, 2.06, 0.15);
  for (const x of [-0.24, -0.08, 0.08, 0.24]) lamp(body, 0.045, x, 2.06, 0.22);
  both((s) => exhaust(body, [0.55 * s, 1.5, -0.55], [0.58 * s, 2.15, -0.6], 0.05));
  both((s) => lamp(body, 0.07, 0.55 * s, 1.24, -1.48, -1, tailMat));
  sideDecal(body, badgeTex(), 0.22, 0.16, 0.0, 1.62, 0.7);
  seatDriver(body, d, 0.98, -0.05, 0.46);
  // Chassis, axles, springs
  put(g, rbox(0.6, 0.18, 2.4, 0.06), dark, 0, 0.82, 0);
  for (const z of [0.95, -0.95]) {
    bar(g, [-0.9, 0.72, z], [0.9, 0.72, z], 0.06, dark);
    both((s) => {
      for (let i = 0; i < 6; i++) put(g, new THREE.TorusGeometry(0.09, 0.02, 6, 14), paint(c2), 0.4 * s, 0.76 + i * 0.045, z).rotation.x = Math.PI / 2;
      bar(g, [0.4 * s, 0.74, z], [0.4 * s, 1.0, z], 0.025, chrome);
    });
  }
  for (const [x, z] of [[0.98, 0.95], [-0.98, 0.95], [0.98, -0.95], [-0.98, -0.95]] as const) addWheel(b, { r: 0.72, w: 0.62, tyre: 'mud', rim: c2, spokes: 6 }, x, z);
  return finish(b);
}

/** 6. Rally Roo: a tough rally hatchback with spotlights. Good everywhere, best at nothing. */
function rallyRoo(c1: string, c2: string, d: DriverLook): THREE.Group {
  const b = start(), g = b.g, p1 = paint(c1), p2 = paint(c2);
  shell(g, [[-1.2, 0.34], [1.24, 0.34], [1.38, 0.54], [1.3, 0.76], [0.56, 0.86], [-1.0, 0.92], [-1.24, 0.86], [-1.3, 0.6]], 1.3, p1, 0.17);
  cabin(g, [[0.6, 0.8], [0.16, 1.28], [-0.86, 1.3], [-1.14, 1.04], [-1.14, 0.84]], [[0.2, 1.27], [-0.9, 1.29], [-0.92, 1.37], [0.14, 1.35]], 1.14, p1, [[0.56, 0.86], [0.17, 1.3]], [[-1.14, 0.9], [-0.9, 1.31]]);
  // Livery: a sweeping band and a top stripe
  shell(g, [[1.32, 0.56], [0.4, 0.62], [-0.4, 0.86], [-1.24, 0.94], [-1.27, 0.78], [-0.4, 0.7], [0.4, 0.48], [1.32, 0.44]], 1.32, p2, 0.03);
  shell(g, [[0.6, 0.86], [1.3, 0.77], [1.3, 0.72], [0.6, 0.83]], 0.34, p2, 0.02).position.y = 0.12;
  // Door roundel and badge
  const roundelTex = numberTex(d.number ?? 6);
  sideDecal(g, roundelTex, 0.34, 0.34, 0.15, 0.7, 0.65);
  sideDecal(g, badgeTex(), 0.2, 0.15, 0.95, 0.56, 0.65);
  // Bonnet light pod
  put(g, rbox(0.9, 0.12, 0.12, 0.04), dark, 0, 0.84, 1.18);
  for (const x of [-0.33, -0.11, 0.11, 0.33]) lamp(g, 0.07, x, 0.86, 1.27);
  both((s) => lamp(g, 0.1, 0.45 * s, 0.6, 1.38));
  both((s) => lamp(g, 0.07, 0.48 * s, 0.86, -1.24, -1, tailMat));
  // Roof scoop, roof spoiler, mud flaps
  shell(g, [[-0.1, 1.3], [0.1, 1.31], [0.0, 1.42], [-0.2, 1.42]], 0.32, p2, 0.05);
  slab(g, [[-0.62, -0.85], [0.62, -0.85], [0.62, -1.1], [-0.62, -1.1]], 0.06, 1.33, p1, 0.025);
  both((s) => { put(g, rbox(0.28, 0.22, 0.03, 0.02), paint(TT.red), 0.62 * s, 0.26, -0.48); put(g, rbox(0.28, 0.22, 0.03, 0.02), paint(TT.red), 0.62 * s, 0.26, -1.25); });
  seatDriver(g, d, 0.42, -0.25, 0.5);
  for (const [x, z] of [[0.7, 0.8], [-0.7, 0.8], [0.7, -0.84], [-0.7, -0.84]] as const) addWheel(b, { r: 0.38, w: 0.32, tyre: 'tread', rim: '#FFFFFF', spokes: 6 }, x, z);
  return finish(b);
}

/** 7. Rumble Rod: a hot rod with a big chrome engine. Huge top speed, wide in the corners. */
function rumbleRod(c1: string, c2: string, d: DriverLook): THREE.Group {
  const b = start(), g = b.g, p1 = paint(c1);
  shell(g, [[0.0, 0.42], [1.38, 0.42], [1.52, 0.56], [1.4, 0.72], [0.15, 0.76]], 0.78, p1, 0.12);
  shell(g, [[-1.32, 0.38], [0.1, 0.38], [0.16, 0.82], [-0.25, 0.94], [-1.2, 0.94], [-1.42, 0.66]], 1.16, p1, 0.16);
  sideDecal(g, flameTex(c2, TT.yellow), 1.15, 0.32, 0.78, 0.58, 0.39, true);
  sideDecal(g, flameTex(c2, TT.yellow), 0.9, 0.3, -0.75, 0.6, 0.58, true);
  // Chrome grille
  for (let i = 0; i < 6; i++) put(g, rbox(0.04, 0.26, 0.04, 0.015), chrome, -0.2 + i * 0.08, 0.57, 1.52);
  shell(g, [[1.47, 0.42], [1.56, 0.42], [1.58, 0.72], [1.46, 0.74]], 0.6, chrome, 0.03);
  // Blower engine poking out of the bonnet, with side pipes
  put(g, rbox(0.46, 0.22, 0.6, 0.06), chrome, 0, 0.84, 0.82);
  put(g, rbox(0.36, 0.2, 0.42, 0.06), paint(TT.ink), 0, 1.02, 0.82);
  put(g, rbox(0.3, 0.14, 0.24, 0.05), chrome, 0, 1.18, 0.9);
  both((s) => { for (let i = 0; i < 4; i++) exhaust(g, [0.36 * s, 0.6, 0.98 - i * 0.16], [0.52 * s, 0.5, 0.94 - i * 0.16], 0.035); });
  both((s) => bar(g, [0.52 * s, 0.38, 0.95], [0.6 * s, 0.38, -0.7], 0.05, chrome));
  both((s) => lamp(g, 0.11, 0.5 * s, 0.66, 1.42));
  both((s) => bar(g, [0.4 * s, 0.6, 1.4], [0.5 * s, 0.66, 1.4], 0.02, chrome));
  // Low windscreen
  const ws = put(g, rbox(0.9, 0.24, 0.03, 0.02), glass, 0, 1.04, 0.1); ws.rotation.x = -0.35;
  sideDecal(g, badgeTex(), 0.2, 0.15, -1.1, 0.78, 0.58);
  seatShell(g, -0.42, 0.62, '#FFF4DC', 0.6);
  steeringWheel(g, 0.98, -0.02);
  seatDriver(g, d, 0.62, -0.4, 0.5);
  // Skinny fronts on a beam axle, huge rear slicks
  bar(g, [-0.66, 0.3, 1.15], [0.66, 0.3, 1.15], 0.035, chrome);
  for (const x of [0.72, -0.72]) addWheel(b, { r: 0.3, w: 0.2, tyre: 'whitewall', rim: '#FFFFFF', spokes: 8 }, x, 1.15);
  for (const x of [0.86, -0.86]) addWheel(b, { r: 0.56, w: 0.56, tyre: 'slick', rim: '#FFFFFF', spokes: 8, stripe: c2 }, x, -0.85);
  return finish(b);
}

/** 8. Comet Jet: a rocket on wheels. Blistering on straights, slides on grass. */
function cometJet(c1: string, c2: string, d: DriverLook): THREE.Group {
  const b = start(), g = b.g, p1 = paint(c1), p2 = paint(c2);
  const body = new THREE.Group(); body.position.y = 0.62; g.add(body);
  const fus = turned(body, [[1.62, 0], [1.5, 0.14], [1.2, 0.3], [0.7, 0.42], [0.1, 0.46], [-0.6, 0.44], [-1.15, 0.36], [-1.3, 0.32]], p1, 40);
  fus.scale.set(1.15, 0.85, 1);
  // Nose band and tail band
  const band = turned(body, [[1.22, 0.3], [1.2, 0.32], [1.0, 0.38], [0.98, 0.36]], p2, 40); band.scale.set(1.16, 0.86, 1);
  const tb = turned(body, [[-0.9, 0.41], [-0.92, 0.42], [-1.12, 0.38], [-1.1, 0.36]], p2, 40); tb.scale.set(1.16, 0.86, 1);
  // Canopy
  const can = put(body, new THREE.SphereGeometry(0.34, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), glass, 0, 0.3, -0.05); can.scale.set(0.9, 0.9, 1.6);
  seatDriver(body, d, -0.1, -0.1, 0.42);
  // Tail fin and side fins
  shell(body, [[-0.7, 0.3], [-1.2, 0.28], [-1.35, 0.95], [-1.15, 0.98]], 0.08, p2, 0.035);
  both((s) => {
    const fin = slab(body, [[0.4 * s, -0.4], [1.0 * s, -1.0], [1.05 * s, -1.25], [0.4 * s, -1.05]], 0.06, -0.06, p2, 0.025);
    fin.rotation.z = s * -0.12;
  });
  // Thruster with a glowing core
  turned(body, [[-1.25, 0.3], [-1.45, 0.34], [-1.5, 0.3], [-1.47, 0.22], [-1.35, 0.2]], chrome, 32);
  const core = put(body, cyl(0.2, 0.2, 0.02, 24), new THREE.MeshStandardMaterial({ color: '#BFE6FF', emissive: '#7DD3FC', emissiveIntensity: 2.2 }), 0, 0, -1.45); core.rotation.x = Math.PI / 2;
  const glow = put(body, new THREE.ConeGeometry(0.22, 0.7, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#7DD3FC', transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }), 0, 0, -1.82); glow.rotation.x = Math.PI / 2;
  sideDecal(body, starTex(c2), 0.24, 0.24, 0.55, 0.04, 0.5);
  sideDecal(body, badgeTex(), 0.2, 0.15, -0.55, 0.04, 0.48);
  topDecal(body, numberTex(d.number ?? 8), 0.24, 0.24, 0.85, 0.36, 0.35);
  both((s) => lamp(body, 0.06, 0.18 * s, 0.05, 1.42));
  // Wheels on struts
  for (const [x, z] of [[0.7, 0.85], [-0.7, 0.85], [0.75, -0.75], [-0.75, -0.75]] as const) {
    addWheel(b, { r: 0.32, w: 0.28, tyre: 'slick', rim: c2, spokes: 3 }, x, z);
    bar(g, [0.3 * Math.sign(x), 0.55, z], [(Math.abs(x) - 0.14) * Math.sign(x), 0.32, z], 0.035, chrome);
  }
  return finish(b);
}

/** 9. Vroom: a sleek sports coupe. Quick and grippy, an all-round favourite. */
function vroom(c1: string, c2: string, d: DriverLook): THREE.Group {
  const b = start(), g = b.g, p1 = paint(c1), p2 = paint(c2);
  shell(g, [[-1.38, 0.3], [1.42, 0.28], [1.56, 0.42], [1.34, 0.6], [0.42, 0.7], [-1.1, 0.76], [-1.38, 0.74], [-1.5, 0.58]], 1.42, p1, 0.2);
  cabin(g, [[0.5, 0.64], [0.0, 1.16], [-0.72, 1.2], [-1.28, 0.8], [-1.1, 0.68]], [[-0.02, 1.15], [-0.74, 1.19], [-0.76, 1.27], [-0.02, 1.23]], 1.18, p1, [[0.44, 0.7], [0.0, 1.18]], [[-1.2, 0.76], [-0.74, 1.2]]);
  for (const x of [-0.16, 0.16]) shell(g, [[1.5, 0.43], [1.32, 0.6], [0.42, 0.705], [0.42, 0.67], [1.32, 0.56], [1.47, 0.4]], 0.14, p2, 0.02, x).position.y = 0.125;
  // Side intakes, skirts, badge
  both((s) => { put(g, rbox(0.06, 0.16, 0.42, 0.04), dark, 0.71 * s, 0.5, -0.38); put(g, rbox(0.05, 0.08, 1.3, 0.03), p2, 0.72 * s, 0.32, 0.05); });
  sideDecal(g, chevronTex(c2), 0.7, 0.17, 0.62, 0.48, 0.71, true);
  sideDecal(g, numberTex(d.number ?? 2), 0.26, 0.26, 0.0, 0.6, 0.71);
  // Lights, splitter, diffuser, wing
  both((s) => { const l = put(g, rbox(0.3, 0.07, 0.08, 0.03), lampMat, 0.48 * s, 0.52, 1.44); l.rotation.y = s * 0.3; });
  both((s) => { const t = put(g, rbox(0.3, 0.06, 0.05, 0.02), tailMat, 0.5 * s, 0.7, -1.46); t.rotation.y = s * -0.2; });
  put(g, rbox(1.3, 0.04, 0.2, 0.02), dark, 0, 0.24, 1.48);
  put(g, rbox(1.1, 0.1, 0.16, 0.03), dark, 0, 0.3, -1.48);
  both((s) => exhaust(g, [0.28 * s, 0.32, -1.38], [0.3 * s, 0.32, -1.56], 0.045));
  both((s) => bar(g, [0.45 * s, 0.82, -1.2], [0.45 * s, 1.02, -1.3], 0.025, dark));
  slab(g, [[-0.72, -1.15], [0.72, -1.15], [0.72, -1.45], [-0.72, -1.45]], 0.06, 1.0, p2, 0.025);
  sideDecal(g, badgeTex(), 0.16, 0.12, 1.1, 0.5, 0.71);
  seatDriver(g, d, 0.36, -0.35, 0.44);
  for (const [x, z] of [[0.72, 0.9], [-0.72, 0.9], [0.74, -0.86], [-0.74, -0.86]] as const) addWheel(b, { r: 0.36, w: 0.34, tyre: 'slick', rim: TT.ink, spokes: 5, stripe: c1 }, x, z);
  return finish(b);
}

/** 10. Brick Digger: built from toy bricks, with a scoop on the front. Heavy and grippy. */
function brickDigger(c1: string, c2: string, d: DriverLook): THREE.Group {
  const b = start(), g = b.g, p1 = paint(c1), p2 = paint(c2);
  const brick = (w: number, h: number, dd: number, x: number, y: number, z: number, m: THREE.Material, studs = true) => {
    put(g, rbox(w, h, dd, 0.05), m, x, y + h / 2, z);
    if (!studs) return;
    const nx = Math.max(1, Math.round(w / 0.26)), nz = Math.max(1, Math.round(dd / 0.26));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) put(g, cyl(0.075, 0.075, 0.07, 16), m, x - w / 2 + (i + 0.5) * (w / nx), y + h + 0.035, z - dd / 2 + (j + 0.5) * (dd / nz));
  };
  brick(1.2, 0.2, 2.3, 0, 0.3, 0, paint(TT.ink), false);
  brick(1.2, 0.36, 0.8, 0, 0.5, 0.65, p1);
  brick(0.26, 0.36, 1.0, 0.47, 0.5, -0.4, p1);
  brick(0.26, 0.36, 1.0, -0.47, 0.5, -0.4, p1);
  brick(1.2, 0.36, 0.5, 0, 0.5, -1.05, p1);
  brick(1.2, 0.26, 0.5, 0, 0.86, -1.05, p2);
  brick(0.52, 0.26, 0.26, 0, 0.86, 0.9, p2);
  // Seat brick and back
  brick(0.52, 0.2, 0.5, 0, 0.5, -0.45, paint(TT.ink), false);
  brick(0.52, 0.5, 0.14, 0, 0.7, -0.72, paint(TT.ink), false);
  // Roll bar with an orange beacon
  const rb = paint(TT.ink);
  both((s) => bar(g, [0.47 * s, 0.86, -0.85], [0.47 * s, 1.55, -0.85], 0.045, rb));
  bar(g, [-0.47, 1.55, -0.85], [0.47, 1.55, -0.85], 0.045, rb);
  put(g, cyl(0.1, 0.1, 0.06, 16), dark, 0, 1.6, -0.85);
  put(g, new THREE.SphereGeometry(0.1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#F5A524', emissive: '#F5A524', emissiveIntensity: 1.2, roughness: 0.2, transparent: true, opacity: 0.9 }), 0, 1.63, -0.85);
  // Front scoop on hydraulic arms
  const scoop = new THREE.Group(); scoop.position.set(0, 0.35, 1.45); g.add(scoop);
  shell(scoop, [[-0.2, 0.0], [0.25, -0.05], [0.42, 0.05], [0.3, 0.12], [0.05, 0.1], [-0.08, 0.5], [-0.22, 0.5]], 1.25, p2, 0.05);
  for (let i = 0; i < 5; i++) { const t = put(scoop, new THREE.ConeGeometry(0.05, 0.14, 4), chrome, -0.48 + i * 0.24, 0.0, 0.47); t.rotation.x = Math.PI / 2; }
  both((s) => { bar(g, [0.5 * s, 0.75, 0.75], [0.5 * s, 0.7, 1.3], 0.05, p2); bar(g, [0.42 * s, 0.95, 0.9], [0.42 * s, 0.75, 1.3], 0.03, chrome); });
  sideDecal(g, badgeTex(), 0.26, 0.2, 0.65, 0.68, 0.6);
  steeringWheel(g, 0.98, 0.2);
  seatDriver(g, d, 0.62, -0.42, 0.5);
  for (const [x, z] of [[0.78, 0.75], [-0.78, 0.75], [0.8, -0.8], [-0.8, -0.8]] as const) addWheel(b, { r: 0.42, w: 0.36, tyre: 'tread', rim: c2, spokes: 4 }, x, z);
  return finish(b);
}

export const VEHICLES: VehicleDef[] = [
  { id: 'zoomer', name: 'Zoomer', kind: 'kart', blurb: 'Quick off the line, turns on a coin.', price: 500, stats: { speed: 3, accel: 5, handling: 5, grip: 4, offroad: 2, weight: 1 }, colours: [TT.red, '#FFFFFF'], driver: { animal: 'fox', suit: TT.orange, helmet: TT.red, stripe: TT.yellow, number: 1 }, build: zoomer },
  { id: 'pocketgp', name: 'Pocket GP', kind: 'racer', blurb: 'Fastest on smooth roads. Hates mud.', price: 900, stats: { speed: 5, accel: 3, handling: 4, grip: 5, offroad: 1, weight: 2 }, colours: [TT.blue, '#FFFFFF'], driver: { animal: 'panda', suit: TT.teal, helmet: TT.blue, stripe: '#FFFFFF', number: 7 }, build: pocketGP },
  { id: 'pebble', name: 'Pebble', kind: 'car', blurb: 'Bouncy and nimble. Gets pushed about.', price: 300, stats: { speed: 2, accel: 4, handling: 4, grip: 3, offroad: 3, weight: 1 }, colours: ['#2EC4B6', '#FFFFFF'], driver: { animal: 'rabbit', suit: TT.pink, helmet: '#FFFFFF', stripe: TT.pink, number: 4 }, build: pebble },
  { id: 'dustdevil', name: 'Dust Devil', kind: 'buggy', blurb: 'Loves sand, grass and big jumps.', price: 600, stats: { speed: 3, accel: 4, handling: 3, grip: 3, offroad: 5, weight: 2 }, colours: [TT.orange, TT.yellow], driver: { animal: 'frog', suit: TT.lime, helmet: TT.purple, stripe: TT.lime, number: 3 }, build: dustDevil },
  { id: 'stomper', name: 'Stomper', kind: 'truck', blurb: 'Slow to start. Nothing stops it.', price: 1500, stats: { speed: 3, accel: 2, handling: 2, grip: 3, offroad: 5, weight: 5 }, colours: [TT.purple, TT.lime], driver: { animal: 'lion', suit: TT.yellow, helmet: TT.lime, stripe: TT.purple, number: 5 }, build: stomper },
  { id: 'rallyroo', name: 'Rally Roo', kind: 'car', blurb: 'Happy on any road, rain or shine.', price: 800, stats: { speed: 3, accel: 3, handling: 4, grip: 4, offroad: 4, weight: 3 }, colours: [TT.yellow, TT.blue], driver: { animal: 'koala', suit: TT.blue, helmet: TT.yellow, stripe: TT.blue, number: 6 }, build: rallyRoo },
  { id: 'rumblerod', name: 'Rumble Rod', kind: 'car', blurb: 'Huge top speed. Wide in the corners.', price: 1800, stats: { speed: 5, accel: 2, handling: 2, grip: 3, offroad: 2, weight: 4 }, colours: ['#E5484D', TT.orange], driver: { animal: 'tiger', suit: TT.ink, helmet: '#FFFFFF', stripe: TT.orange, number: 9 }, build: rumbleRod },
  { id: 'cometjet', name: 'Comet Jet', kind: 'special', blurb: 'A rocket on wheels. Slides on grass.', price: 2000, stats: { speed: 5, accel: 3, handling: 3, grip: 2, offroad: 1, weight: 2 }, colours: [TT.pink, '#FFFFFF'], driver: { animal: 'penguin', suit: TT.blue, helmet: TT.pink, stripe: '#FFFFFF', number: 8 }, build: cometJet },
  { id: 'vroom', name: 'Vroom', kind: 'car', blurb: 'Sleek and grippy. Good at everything.', price: 1200, stats: { speed: 4, accel: 4, handling: 4, grip: 4, offroad: 2, weight: 3 }, colours: [TT.lime, TT.ink], driver: { animal: 'unicorn', suit: TT.purple, helmet: TT.lime, stripe: TT.ink, number: 2 }, build: vroom },
  { id: 'brickdigger', name: 'Brick Digger', kind: 'special', blurb: 'Built from bricks. Heavy and grippy.', price: 1000, stats: { speed: 2, accel: 3, handling: 3, grip: 4, offroad: 4, weight: 5 }, colours: [TT.yellow, TT.orange], driver: { animal: 'robot', suit: TT.teal, helmet: TT.orange, stripe: TT.yellow, number: 10 }, build: brickDigger },
];

/** Build a vehicle by id in its own colours (or the given ones). */
export function buildVehicle(id: string, c1?: string, c2?: string, driver?: DriverLook, fine = 1): THREE.Group {
  const v = VEHICLES.find((x) => x.id === id) ?? VEHICLES[0];
  detail = fine;
  try { return v.build(c1 ?? v.colours[0], c2 ?? v.colours[1], driver ?? v.driver); } finally { detail = 1; }
}

/** How finely to shape your own car, and everyone else's: phones on Battery saver get lighter ones. */
export const FINE = { mine: () => (batterySaver() ? 0.6 : 1), others: () => (batterySaver() ? 0.35 : 0.6) };

/** A car for driving round in: joined into a few pieces (art/joinCar.ts). */
export const roadCar = (id: string, c1?: string, c2?: string, driver?: DriverLook, fine = 1): THREE.Group => joinCar(buildVehicle(id, c1, c2, driver, fine), fine);

/** The child's own animal, dressed for their car: suit and helmet in the car's colour, with its stripe and number. */
export function driverFor(who: { animal: AnimalId; colour?: string; look?: Partial<Look> }, car: string, paint: CarPaint = {}, waves = false): DriverLook {
  const v = VEHICLES.find((x) => x.id === car) ?? VEHICLES[0];
  const c1 = paint.c1 ?? v.colours[0];
  return { animal: who.animal, suit: c1, helmet: paint.helmet ?? c1, stripe: paint.c2 ?? v.colours[1], number: v.driver.number, waves, own: { colour: who.colour, look: who.look } };
}
