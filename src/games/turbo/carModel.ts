/**
 * Turbo Town cars, version 2: chunky toy cars with soft, rounded bodies,
 * glassy cabins, round lights and big wheels. Six bodies, a second colour
 * with six patterns, and every garage part shows on the car. Cars face +z.
 *
 * Each body is drawn as a side profile (x forward, y up) and pushed out
 * across the car's width, with the wheel arches cut out of it. Patterns that
 * follow the body (racing stripes) reuse the same profile, a hair bigger.
 */
import * as THREE from 'three';
import { buildAvatar } from '../../core/avatar3d';
import { cone, cyl, mat, put, rbox, sphere } from '../../hub/toy';
import { partner, type Body, type CarConfig, type Sticker } from './car';
import { character, type Driver } from './models';

// ---------------------------------------------------------------- materials

const glass = new THREE.MeshPhysicalMaterial({ color: '#AEE2FA', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.34, clearcoat: 1, depthWrite: false });
const paintCache = new Map<string, THREE.MeshPhysicalMaterial>();
export function paint(colour: string): THREE.MeshPhysicalMaterial {
  let m = paintCache.get(colour);
  if (!m) { m = new THREE.MeshPhysicalMaterial({ color: colour, roughness: 0.26, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08 }); paintCache.set(colour, m); }
  return m;
}
const chrome = new THREE.MeshStandardMaterial({ color: '#E8EDF3', roughness: 0.12, metalness: 0.95 });
const trim = mat('#1F2430', 0.4);
const dark = mat('#2A2F3D', 0.6);
const headlight = mat('#FFF8DA', 0.1, '#FFE9A0');
const taillight = mat('#FF4D4D', 0.2, '#B3121A');
const decalMat = (c: string, offset = -2) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: offset, polygonOffsetUnits: offset });

// ---------------------------------------------------------------- body specs

interface Cabin { ch: number; rakeF: number; rakeR: number; cw: number; crown: number; bPillar?: boolean }
interface Spec {
  L: number; W: number;
  /** Bottom of the body. */
  y0: number;
  wr: number; ww: number;
  /** Wheel centres along the car. */
  zf: number; zr: number;
  /** Wheels stand outside the body (buggy, truck, formula). */
  outside?: boolean;
  /** Top line: nose top, bonnet at the windscreen, rear deck, tail top. */
  hn: number; hb: number; xw: number; xr: number; hd: number; ht: number;
  /** How round the nose and tail corners are. */
  nr: number; tr: number;
  cabin?: Cabin;
}

export const SPECS: Record<Body, Spec> = {
  racer: { L: 3.4, W: 1.84, y0: 0.24, wr: 0.38, ww: 0.36, zf: 1.12, zr: -1.08, hn: 0.86, hb: 0.92, xw: 0.32, xr: -0.95, hd: 0.94, ht: 0.88, nr: 0.32, tr: 0.22, cabin: { ch: 0.5, rakeF: 0.78, rakeR: 0.75, cw: 1.42, crown: 0.06 } },
  muscle: { L: 3.6, W: 1.96, y0: 0.28, wr: 0.43, ww: 0.42, zf: 1.2, zr: -1.15, hn: 0.98, hb: 1.02, xw: 0.22, xr: -0.92, hd: 1.02, ht: 0.98, nr: 0.16, tr: 0.14, cabin: { ch: 0.52, rakeF: 0.5, rakeR: 0.38, cw: 1.52, crown: 0.04, bPillar: true } },
  bubble: { L: 2.6, W: 1.68, y0: 0.24, wr: 0.38, ww: 0.36, zf: 0.8, zr: -0.8, hn: 0.86, hb: 0.92, xw: 0.52, xr: -0.92, hd: 0.92, ht: 0.86, nr: 0.38, tr: 0.36, cabin: { ch: 0.72, rakeF: 0.52, rakeR: 0.42, cw: 1.44, crown: 0.2 } },
  truck: { L: 3.3, W: 1.62, y0: 0.98, wr: 0.78, ww: 0.62, zf: 1.12, zr: -1.12, outside: true, hn: 1.58, hb: 1.68, xw: 0.6, xr: -0.28, hd: 1.68, ht: 1.6, nr: 0.2, tr: 0.12, cabin: { ch: 0.6, rakeF: 0.32, rakeR: 0.06, cw: 1.44, crown: 0.04 } },
  buggy: { L: 2.8, W: 1.34, y0: 0.5, wr: 0.56, ww: 0.5, zf: 0.95, zr: -0.95, outside: true, hn: 0.84, hb: 1.0, xw: 0.3, xr: -0.8, hd: 0.98, ht: 1.02, nr: 0.26, tr: 0.2 },
  formula: { L: 3.6, W: 0.8, y0: 0.2, wr: 0.44, ww: 0.5, zf: 1.22, zr: -1.16, outside: true, hn: 0.42, hb: 0.7, xw: -0.05, xr: -0.78, hd: 0.76, ht: 0.74, nr: 0.16, tr: 0.18 },
};

/** Height of the body's top line at x (straight lines between the key points). */
function topAt(s: Spec, x: number): number {
  const pts: [number, number][] = [[s.L / 2, s.hn], [s.xw, s.hb], [s.xr, s.hd], [-s.L / 2, s.ht]];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    if (x <= ax && x >= bx) return ay + ((by - ay) * (ax - x)) / (ax - bx || 1);
  }
  return x > s.L / 2 ? s.hn : s.ht;
}

const BS = 0.04; // bevel in the profile plane
const BT = 0.15; // rounding where the sides meet the top

/** Wheel arch radius in the profile, so the opening clears the tyre and stays under the top line. */
export function archRadius(s: Spec, x: number): number {
  return Math.min(s.wr + 0.12, topAt(s, x) - s.wr - 0.08) + BS;
}

/** The side profile of the lower body, with arches. `grow` pushes it out (for stripes). */
function lowerProfile(s: Spec): THREE.Shape {
  const { L, y0 } = s;
  const sh = new THREE.Shape();
  sh.moveTo(-L / 2 + 0.12, y0);
  if (!s.outside) {
    for (const zc of [s.zr, s.zf]) {
      const ra = archRadius(s, zc);
      sh.lineTo(zc - ra, y0);
      sh.lineTo(zc - ra, s.wr);
      sh.absarc(zc, s.wr, ra, Math.PI, 0, true);
      sh.lineTo(zc + ra, y0);
    }
  }
  sh.lineTo(L / 2 - 0.14, y0);
  sh.quadraticCurveTo(L / 2, y0, L / 2, y0 + 0.14);
  sh.lineTo(L / 2, s.hn - s.nr);
  sh.quadraticCurveTo(L / 2, s.hn, L / 2 - s.nr, s.hn);
  // Bonnet: a soft crown up to the windscreen
  sh.quadraticCurveTo((L / 2 - s.nr + s.xw) / 2, (s.hn + s.hb) / 2 + 0.05, s.xw, s.hb);
  sh.lineTo(s.xr, s.hd);
  sh.lineTo(-L / 2 + s.tr, s.ht);
  sh.quadraticCurveTo(-L / 2, s.ht, -L / 2, s.ht - s.tr);
  sh.lineTo(-L / 2, y0 + 0.12);
  sh.quadraticCurveTo(-L / 2, y0, -L / 2 + 0.12, y0);
  return sh;
}

/** Pushes a side profile across a width, centred, with rounded side edges. Outer faces at ±width/2. */
function extrude(sh: THREE.Shape, width: number, bs = BS, bt = BT, curve = 14): THREE.BufferGeometry {
  const t = Math.min(bt, width / 2 - 0.01);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.01, width - t * 2), bevelEnabled: true, bevelSize: bs, bevelThickness: t, bevelSegments: 4, curveSegments: curve });
  geo.translate(0, 0, -(width - t * 2) / 2);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/** Points along the cabin roof curve (side view). */
function roofCurve(s: Spec, c: Cabin): THREE.Vector2[] {
  const yTop = s.hb + c.ch;
  const f = new THREE.Vector2(s.xw - c.rakeF, yTop), r = new THREE.Vector2(s.xr + c.rakeR, Math.max(s.hd, s.hb) + c.ch);
  const ctrl = new THREE.Vector2((f.x + r.x) / 2, (f.y + r.y) / 2 + c.crown * 2);
  return new THREE.QuadraticBezierCurve(f, ctrl, r).getPoints(12);
}

// ---------------------------------------------------------------- stickers and patterns

function stickerShape(s: Sticker | 'flame'): THREE.Shape | null {
  const sh = new THREE.Shape();
  switch (s) {
    case 'star': for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.16 : 0.36, a = (i / 10) * Math.PI * 2 + Math.PI / 2; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return sh;
    case 'heart': sh.moveTo(0, -0.3); sh.bezierCurveTo(-0.45, 0, -0.3, 0.38, 0, 0.16); sh.bezierCurveTo(0.3, 0.38, 0.45, 0, 0, -0.3); return sh;
    case 'bolt': sh.moveTo(0.08, 0.4); sh.lineTo(-0.22, -0.02); sh.lineTo(-0.02, -0.02); sh.lineTo(-0.1, -0.4); sh.lineTo(0.22, 0.06); sh.lineTo(0.02, 0.06); sh.closePath(); return sh;
    case 'flame': sh.moveTo(-0.4, -0.15); sh.quadraticCurveTo(-0.1, 0.05, 0.1, -0.02); sh.quadraticCurveTo(0.25, 0.25, 0.42, 0.1); sh.quadraticCurveTo(0.3, -0.12, 0.42, -0.25); sh.quadraticCurveTo(0, -0.18, -0.4, -0.15); return sh;
    case 'paw': sh.absarc(0, -0.08, 0.2, 0, Math.PI * 2, false); return sh;
    case 'flower': for (let i = 0; i <= 60; i++) { const a = (i / 60) * Math.PI * 2, r = 0.22 + Math.abs(Math.sin(a * 2.5)) * 0.14; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(r, 0); } return sh;
    default: return null;
  }
}
const STICKER_COLOUR: Record<Sticker, string> = { none: '#fff', star: '#FFC93C', flame: '#FF8A3D', bolt: '#FFC93C', heart: '#F2729B', paw: '#1F2430', flower: '#F2729B' };

/** A flat decal on the +x (face 1) or -x (face -1) side. */
function decal(parent: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, at: THREE.Vector3, face: 1 | -1, scale: number): THREE.Mesh {
  const d = new THREE.Mesh(geo, m);
  d.position.copy(at);
  d.scale.setScalar(scale);
  d.rotation.y = face * Math.PI / 2;
  parent.add(d);
  return d;
}

function numberTexture(n: number, ring: string): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d')!;
  x.fillStyle = '#FBFBF8'; x.beginPath(); x.arc(64, 64, 60, 0, Math.PI * 2); x.fill();
  x.lineWidth = 9; x.strokeStyle = ring; x.stroke();
  x.fillStyle = '#1F2430';
  x.font = '700 70px Fredoka, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(String(n), 64, 70);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function checkTexture(a: string, b: string): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const x = c.getContext('2d')!;
  for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? a : b; x.fillRect(i * 32, j * 32, 32, 32); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------------------------------------------------------------- the car

export interface CarModel {
  group: THREE.Group;
  /** Tilts and bobs with the driving. */
  body: THREE.Group;
  wheels: THREE.Object3D[];
  steer: THREE.Object3D[];
  flames: THREE.Object3D[];
  driver: THREE.Object3D;
  /** Police light on the roof (Cop Chase). */
  siren: THREE.Group;
  /** Top of the car, for things that ride on the roof. */
  roof: THREE.Vector3;
  update(dt: number, speed: number, steer: number, nitro: boolean, t: number, lean?: number): void;
}

/** A round tyre with a soft shoulder, axle along x. */
export function tyreGeo(r: number, w: number): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const s = Math.min(0.14, w * 0.32);
  pts.push(new THREE.Vector2(r * 0.62, -w / 2));
  for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + (i / 6) * (Math.PI / 2); pts.push(new THREE.Vector2(r - s + Math.cos(a) * s, -w / 2 + s + Math.sin(a) * s)); }
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * (Math.PI / 2); pts.push(new THREE.Vector2(r - s + Math.cos(a) * s, w / 2 - s + Math.sin(a) * s)); }
  pts.push(new THREE.Vector2(r * 0.62, w / 2));
  const g = new THREE.LatheGeometry(pts, 32);
  g.rotateZ(Math.PI / 2);
  return g;
}

/** A capsule bar from a to b. */
function bar(parent: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material): THREE.Mesh {
  const len = a.distanceTo(b);
  const geo = new THREE.CapsuleGeometry(r, Math.max(0.001, len), 4, 10);
  const mesh = new THREE.Mesh(geo, m);
  mesh.castShadow = true;
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  parent.add(mesh);
  return mesh;
}

/** Profile point (x forward, y up) at side offset `side` → car space (z forward). */
const P = (x: number, y: number, side = 0) => new THREE.Vector3(side, y, x);

export function buildCar(cfg: CarConfig, driver: Driver): CarModel {
  const s = SPECS[cfg.body] ?? SPECS.racer;
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);
  const c1 = cfg.colour, c2 = cfg.colour2 ?? partner(c1);
  const pattern = cfg.pattern ?? 'none';
  const p1 = paint(c1), p2 = paint(c2);
  const { L, W, y0 } = s;
  const kind = cfg.body;

  // ---- lower body
  const prof = lowerProfile(s);
  put(body, extrude(prof, W), p1, 0, 0, 0);
  // Racing stripes: the same profile, a little proud of the paint
  if (pattern === 'stripes') for (const sx of kind === 'formula' ? [0] : [-1, 1]) {
    const stripe = put(body, extrude(prof, kind === 'formula' ? 0.22 : 0.2, BS + 0.014, 0.02, 14), p2, sx * 0.19, 0, 0, false);
    stripe.renderOrder = 1;
  }
  // Dark under-tray
  put(body, rbox(W - 0.24, 0.08, L - 0.4, 0.03), dark, 0, y0 + 0.02, 0, false);

  const side = W / 2 + 0.006; // just off the flat sides
  const belt = Math.min(s.hb, s.hd);

  // ---- cabin (glass greenhouse, painted roof and pillars)
  let roofTop = belt + 0.3, roofZ = (s.xw + s.xr) / 2;
  const cab = s.cabin;
  if (cab) {
    const roof = roofCurve(s, cab);
    const gl = new THREE.Shape();
    gl.moveTo(s.xw + 0.08, s.hb - 0.04);
    roof.forEach((p) => gl.lineTo(p.x, p.y - 0.02));
    gl.lineTo(s.xr - 0.06, s.hd - 0.04);
    gl.closePath();
    const gm = new THREE.Mesh(extrude(gl, cab.cw, 0.02, 0.12, 12), glass);
    gm.renderOrder = 2;
    body.add(gm);
    // Roof cap
    const cap = new THREE.Shape();
    roof.forEach((p, i) => (i ? cap.lineTo(p.x, p.y + 0.02) : cap.moveTo(p.x, p.y + 0.02)));
    for (let i = roof.length - 1; i >= 0; i--) cap.lineTo(roof[i].x, roof[i].y - 0.07);
    cap.closePath();
    const roofPaint = pattern === 'twotone' ? p2 : p1;
    put(body, extrude(cap, cab.cw + 0.06, 0.02, 0.08, 12), roofPaint, 0, 0, 0);
    if (pattern === 'stripes') for (const sx of [-1, 1]) put(body, extrude(cap, 0.2, 0.034, 0.02, 12), p2, sx * 0.19, 0, 0, false);
    // Pillars
    const f = roof[0], r = roof[roof.length - 1];
    for (const sx of [-1, 1]) {
      const x = (cab.cw / 2 - 0.02) * sx;
      bar(body, P(s.xw + 0.06, s.hb, x), P(f.x, f.y - 0.02, x), 0.055, roofPaint);
      bar(body, P(s.xr - 0.02, s.hd, x), P(r.x, r.y - 0.02, x), 0.08, roofPaint);
      if (cab.bPillar) { const m = roof[Math.floor(roof.length * 0.55)]; bar(body, P(m.x - 0.05, belt, x), P(m.x, m.y - 0.03, x), 0.05, roofPaint); }
      // Mirror
      const mz = s.xw - 0.05;
      bar(body, P(mz, s.hb + 0.06, (cab.cw / 2) * sx), P(mz, s.hb + 0.1, (cab.cw / 2 + 0.16) * sx), 0.025, trim);
      put(body, rbox(0.1, 0.13, 0.16, 0.05), roofPaint, (cab.cw / 2 + 0.2) * sx, s.hb + 0.14, mz, false);
    }
    const mid = roof[6];
    roofTop = mid.y + 0.02; roofZ = mid.x;
  }

  // ---- open cars: seats, roll cage, cockpit
  if (kind === 'buggy') {
    put(body, rbox(W - 0.34, 0.34, 1.2, 0.12), trim, 0, s.hb + 0.08, (s.xw + s.xr) / 2 - 0.05);
    put(body, rbox(0.9, 0.6, 0.18, 0.08), mat('#2B2F45', 0.6), 0, s.hb + 0.35, s.xr + 0.05);
    const hoopY = s.hb + 0.95;
    for (const z of [s.xr - 0.05, s.xw - 0.05]) {
      for (const sx of [-1, 1]) bar(body, P(z, s.hd - 0.02, (W / 2 - 0.12) * sx), P(z + (z > 0 ? -0.15 : 0.1), hoopY, (W / 2 - 0.22) * sx), 0.05, chrome);
      bar(body, P(z + (z > 0 ? -0.15 : 0.1), hoopY, -(W / 2 - 0.22)), P(z + (z > 0 ? -0.15 : 0.1), hoopY, W / 2 - 0.22), 0.05, chrome);
    }
    for (const sx of [-1, 1]) bar(body, P(s.xr + 0.1, hoopY, (W / 2 - 0.22) * sx), P(s.xw - 0.2, hoopY, (W / 2 - 0.22) * sx), 0.045, chrome);
    // Spare tyre on the back
    const spare = put(body, tyreGeo(0.34, 0.24), mat('#23262E', 0.75), 0, s.ht - 0.05, -L / 2 - 0.12);
    spare.rotation.y = Math.PI / 2;
    roofTop = hoopY + 0.05; roofZ = (s.xr + s.xw) / 2 - 0.1;
  }
  if (kind === 'formula') {
    put(body, rbox(0.56, 0.12, 0.8, 0.06), trim, 0, s.hb + 0.02, (s.xw + s.xr) / 2);
    // Air box behind the driver and side pods
    put(body, rbox(0.42, 0.42, 0.7, 0.18), p1, 0, s.hd + 0.12, s.xr - 0.3);
    for (const sx of [-1, 1]) put(body, rbox(0.34, 0.32, 1.3, 0.14), pattern === 'twotone' ? p2 : p1, (W / 2 + 0.14) * sx, y0 + 0.22, -0.15);
    // Front wing with end plates
    put(body, rbox(2.0, 0.06, 0.42, 0.03), pattern === 'twotone' ? p2 : trim, 0, 0.2, L / 2 - 0.05);
    for (const sx of [-1, 1]) put(body, rbox(0.05, 0.22, 0.46, 0.02), p1, 1.0 * sx, 0.26, L / 2 - 0.05);
    roofTop = s.hd + 0.4; roofZ = s.xr - 0.3;
  }
  if (kind === 'truck') {
    // Pick-up bed, chassis, springs and axles
    const bedL = s.xr - (-L / 2) - 0.25, bedZ = (s.xr + -L / 2) / 2;
    put(body, rbox(W - 0.3, 0.04, bedL, 0.02), dark, 0, s.ht + 0.02, bedZ, false);
    for (const sx of [-1, 1]) put(body, rbox(0.12, 0.14, bedL + 0.1, 0.05), pattern === 'twotone' ? p2 : p1, (W / 2 - 0.08) * sx, s.ht + 0.08, bedZ);
    put(body, rbox(W - 0.5, 0.3, L - 0.6, 0.08), trim, 0, y0 - 0.12, 0);
    for (const z of [s.zf, s.zr]) {
      bar(g, P(z, s.wr, -(W / 2 + 0.1)), P(z, s.wr, W / 2 + 0.1), 0.07, dark);
      for (const sx of [-1, 1]) {
        bar(g, P(z, s.wr + 0.05, (W / 2 - 0.2) * sx), P(z, y0 + 0.02, (W / 2 - 0.3) * sx), 0.08, mat('#FFC93C', 0.4));
      }
    }
    // Roof lights
    for (const sx of [-0.45, -0.15, 0.15, 0.45]) put(body, cyl(0.08, 0.08, 0.08, 14), headlight, sx, 0, 0, false).position.set(sx, s.hb + (s.cabin?.ch ?? 0.5) + 0.06, s.xw - (s.cabin?.rakeF ?? 0.3) + 0.04);
  }

  // ---- lights, grille and bumpers (not on the formula racer)
  const frontY = Math.min(s.hn - 0.2, y0 + 0.36);
  if (kind !== 'formula') {
    for (const sx of [-1, 1]) {
      const x = (W / 2 - 0.32) * sx;
      const lamp = put(body, cyl(0.13, 0.13, 0.06, 20), headlight, x, frontY + 0.1, L / 2 + 0.03, false); lamp.rotation.x = Math.PI / 2;
      const ring = put(body, new THREE.TorusGeometry(0.135, 0.03, 8, 22), chrome, x, frontY + 0.1, L / 2 + 0.05, false); void ring;
      const tl = put(body, cyl(0.1, 0.1, 0.05, 18), taillight, x, Math.min(s.ht - 0.18, y0 + 0.4), -L / 2 - 0.02, false); tl.rotation.x = Math.PI / 2;
    }
    put(body, rbox(W * 0.36, 0.14, 0.05, 0.05), trim, 0, frontY - 0.04, L / 2 + 0.02, false);
    const bumper = kind === 'truck' || kind === 'buggy' ? chrome : pattern === 'twotone' ? p2 : trim;
    bar(body, P(L / 2 + 0.04, y0 + 0.08, -(W / 2 - 0.16)), P(L / 2 + 0.04, y0 + 0.08, W / 2 - 0.16), 0.075, bumper);
    bar(body, P(-L / 2 - 0.04, y0 + 0.08, -(W / 2 - 0.16)), P(-L / 2 - 0.04, y0 + 0.08, W / 2 - 0.16), 0.075, bumper);
    // Sills between the wheels
    if (!s.outside) for (const sx of [-1, 1]) {
      const z0 = s.zr + archRadius(s, s.zr), z1 = s.zf - archRadius(s, s.zf);
      put(body, rbox(0.06, pattern === 'twotone' ? 0.24 : 0.1, z1 - z0, 0.03), pattern === 'twotone' ? p2 : trim, side * sx, y0 + (pattern === 'twotone' ? 0.12 : 0.05), (z0 + z1) / 2, false);
      put(body, rbox(0.04, 0.04, 0.16, 0.02), chrome, (side + 0.01) * sx, belt - 0.16, s.xw - 0.25, false);
    }
  }

  // ---- patterns on the sides and bonnet
  const doorZ = s.outside ? (s.xw + s.xr) / 2 : (s.zr + archRadius(s, s.zr) + s.zf - archRadius(s, s.zf)) / 2;
  const doorY = (y0 + belt) / 2 + 0.04;
  const bonnetZ = (L / 2 - s.nr + s.xw) / 2;
  const bonnetY = topAt(s, bonnetZ) + 0.05 + BS + 0.012;
  const bonnetTilt = Math.atan2(s.hb - s.hn, (L / 2 - s.nr) - s.xw);
  const sideW = kind === 'formula' ? W / 2 + 0.006 : side;
  if (pattern === 'flames' || pattern === 'spots' || pattern === 'checks') {
    const pm = decalMat(c2, -2);
    for (const sx of [-1, 1] as const) {
      if (pattern === 'flames') {
        const fl = stickerShape('flame')!;
        const geo = new THREE.ShapeGeometry(fl, 8);
        for (const [dz, dy, k] of [[0.55, 0.12, 1.25], [0.35, -0.1, 1.0], [0.75, -0.02, 0.8]] as const) {
          const m = decal(body, geo, pm, new THREE.Vector3((sideW + 0.002) * sx, doorY + dy, Math.min(L / 2 - 0.5, s.zf - 0.2) - dz + 0.4), sx, k * (kind === 'bubble' ? 0.8 : 1));
          m.scale.x *= -1 * sx;
        }
      } else if (pattern === 'spots') {
        for (const [dz, dy, r] of [[-0.5, 0.1, 0.13], [0, -0.06, 0.17], [0.45, 0.12, 0.11], [0.2, 0.2, 0.08], [-0.25, -0.1, 0.09]] as const) {
          decal(body, new THREE.CircleGeometry(r, 20), pm, new THREE.Vector3((sideW + 0.002) * sx, doorY + dy, doorZ + dz * (s.outside ? 0.6 : 1)), sx, 1);
        }
      } else if (!s.outside) {
        const z0 = s.zr + archRadius(s, s.zr) + 0.05, z1 = s.zf - archRadius(s, s.zf) - 0.05;
        const ck = new THREE.MeshStandardMaterial({ map: checkTexture(c2, c1 === '#FBFBF8' ? '#1F2430' : '#FBFBF8'), roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
        decal(body, new THREE.PlaneGeometry(z1 - z0, 0.2), ck, new THREE.Vector3((sideW + 0.002) * sx, y0 + 0.32, (z0 + z1) / 2), sx, 1);
      }
    }
    if (pattern === 'checks') {
      const ck = new THREE.MeshStandardMaterial({ map: checkTexture(c2, c1 === '#FBFBF8' ? '#1F2430' : '#FBFBF8'), roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      if (s.outside) for (const sx of [-1, 1] as const) decal(body, new THREE.PlaneGeometry(1.0, 0.2), ck, new THREE.Vector3((sideW + 0.002) * sx, doorY - 0.06, doorZ), sx, 1);
      // A chequered band across the bonnet
      const band = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(W - 0.3, 1.2), 0.22), ck);
      band.position.set(0, bonnetY - 0.005, bonnetZ + 0.25);
      band.rotation.set(-Math.PI / 2 + bonnetTilt, 0, 0);
      body.add(band);
    }
  }

  // ---- sticker on the bonnet, number on the doors and the roof
  const stick = stickerShape(cfg.sticker);
  if (stick) {
    const sc = STICKER_COLOUR[cfg.sticker] === c1 ? '#FBFBF8' : STICKER_COLOUR[cfg.sticker];
    const m = new THREE.Mesh(new THREE.ShapeGeometry(stick, 8), decalMat(sc, -4));
    m.position.set(kind === 'formula' ? 0 : 0, bonnetY, bonnetZ - (kind === 'formula' ? 0.2 : 0.05));
    m.rotation.set(-Math.PI / 2 + bonnetTilt, 0, 0);
    m.scale.setScalar(kind === 'formula' ? 0.6 : kind === 'bubble' ? 0.8 : 1.05);
    body.add(m);
    if (cfg.sticker === 'paw') for (const [px, py] of [[-0.2, 0.18], [-0.07, 0.27], [0.07, 0.27], [0.2, 0.18]]) {
      const toe = new THREE.Mesh(new THREE.CircleGeometry(0.08, 12), m.material as THREE.Material);
      toe.position.set(px, py, 0);
      m.add(toe);
    }
  }
  const numTex = numberTexture(cfg.number, c1 === '#FBFBF8' ? '#1F2430' : c1);
  const numMat = new THREE.MeshStandardMaterial({ map: numTex, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const rr = kind === 'formula' ? 0.2 : kind === 'bubble' ? 0.24 : 0.28;
  for (const sx of [-1, 1] as const) {
    const n = new THREE.Mesh(new THREE.CircleGeometry(rr, 28), numMat);
    const nz = kind === 'formula' ? s.xr - 0.3 : doorZ;
    const nx = kind === 'formula' ? 0.213 : sideW + 0.004;
    n.position.set(nx * sx, kind === 'formula' ? s.hd + 0.12 : doorY, nz);
    n.rotation.y = sx * Math.PI / 2;
    body.add(n);
  }
  if (cab) {
    const n = new THREE.Mesh(new THREE.CircleGeometry(0.26, 28), numMat);
    n.rotation.x = -Math.PI / 2;
    n.position.set(0, roofTop + 0.012, roofZ);
    body.add(n);
  }

  // ---- spoiler (the formula racer always has a wing)
  const spoiler = kind === 'formula' && cfg.spoiler === 'none' ? 'small' : cfg.spoiler;
  if (spoiler !== 'none') {
    const sz = -L / 2 + (kind === 'formula' ? 0.12 : 0.3);
    const deck = kind === 'truck' ? s.ht + 0.15 : topAt(s, sz) + BS;
    const [w, hgt, dep] = spoiler === 'small' ? [W * 0.9, kind === 'formula' ? 0.45 : 0.04, 0.3] : spoiler === 'big' ? [W * 0.96, kind === 'formula' ? 0.6 : 0.3, 0.4] : [W * 1.04, kind === 'formula' ? 0.75 : 0.52, 0.5];
    const ww = kind === 'formula' ? 1.5 : w;
    const sy = deck + hgt;
    if (hgt > 0.05) for (const sx of [-1, 1]) bar(body, P(sz, deck - 0.05, (ww / 2 - 0.3) * sx), P(sz - 0.05, sy, (ww / 2 - 0.3) * sx), 0.04, trim);
    put(body, rbox(ww, 0.07, dep, 0.035), spoiler === 'wing' || kind === 'formula' ? (pattern === 'twotone' ? p2 : trim) : p1, 0, sy + 0.03, sz - 0.05);
    if (spoiler === 'wing' || kind === 'formula') for (const sx of [-1, 1]) put(body, rbox(0.05, 0.3, dep + 0.08, 0.02), p1, (ww / 2) * sx, sy + 0.05, sz - 0.05);
  }

  // ---- engine: exhausts, intakes, blower
  const flames: THREE.Object3D[] = [];
  const pipes = cfg.engine === 'rocket' ? [-0.32, 0.32] : cfg.engine === 'turbo' ? [-0.22, 0.22] : [0.45];
  const pipeY = kind === 'truck' ? y0 + 0.05 : kind === 'formula' ? s.hd + 0.05 : y0 + 0.1;
  const pipeZ = -L / 2 - 0.08;
  const flameMat = new THREE.MeshBasicMaterial({ color: '#FFB347', transparent: true, opacity: 0.85 });
  for (const x of kind === 'formula' ? [0] : pipes) {
    const r = cfg.engine === 'rocket' ? 0.11 : 0.08;
    const pipe = put(body, cyl(r, r + 0.02, 0.32, 14), chrome, x, pipeY, pipeZ, false); pipe.rotation.x = Math.PI / 2;
    put(body, cyl(r * 0.7, r * 0.7, 0.33, 12), dark, x, pipeY, pipeZ, false).rotation.x = Math.PI / 2;
    const fl = new THREE.Mesh(cone(r + 0.05, 0.7, 10), flameMat);
    fl.rotation.x = -Math.PI / 2;
    fl.position.set(x, pipeY, pipeZ - 0.48);
    fl.visible = false;
    body.add(fl);
    if (cfg.engine !== 'zippy') flames.push(fl);
  }
  if (kind !== 'formula') {
    const ez = bonnetZ + 0.15, ey = topAt(s, ez) + BS + 0.03;
    if (cfg.engine === 'rocket') {
      put(body, rbox(0.44, 0.22, 0.52, 0.08), chrome, 0, ey + 0.08, ez);
      put(body, rbox(0.34, 0.12, 0.2, 0.05), trim, 0, ey + 0.24, ez + 0.08);
      for (const sx of [-1, 1]) put(body, cyl(0.07, 0.07, 0.14, 12), chrome, 0.12 * sx, ey + 0.3, ez - 0.08);
    } else if (cfg.engine === 'turbo') {
      const scoop = put(body, rbox(0.5, 0.12, 0.6, 0.05), pattern === 'twotone' ? p2 : p1, 0, ey + 0.02, ez);
      scoop.rotation.x = bonnetTilt;
      put(body, rbox(0.4, 0.07, 0.05, 0.02), trim, 0, ey + 0.05, ez + 0.3);
    } else {
      // Zippy: an electric bolt badge
      const m = new THREE.Mesh(new THREE.ShapeGeometry(stickerShape('bolt')!, 4), decalMat('#8AC926', -4));
      m.position.set(0, bonnetY + 0.002, bonnetZ + 0.42);
      m.rotation.set(-Math.PI / 2 + bonnetTilt, 0, 0);
      m.scale.setScalar(0.35);
      if (!stick) body.add(m);
    }
  }

  // ---- wheels
  const wheels: THREE.Object3D[] = [];
  const steer: THREE.Object3D[] = [];
  const tyre = mat(cfg.wheels === 'snow' ? '#2F3A52' : '#23262E', 0.78);
  const rimM = cfg.wheels === 'snow' ? mat('#DFE9F1', 0.3) : cfg.wheels === 'mud' ? mat('#FFC93C', 0.4) : chrome;
  const tg = tyreGeo(s.wr, s.ww);
  const wx = s.outside ? W / 2 + s.ww / 2 + (kind === 'formula' ? 0.32 : 0.04) : W / 2 - s.ww / 2 + 0.05;
  for (const sz of [1, -1]) for (const sx of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(wx * sx, s.wr, sz === 1 ? s.zf : s.zr);
    g.add(pivot);
    const w = new THREE.Group();
    pivot.add(w);
    put(w, tg, tyre, 0, 0, 0);
    const out = (s.ww / 2 - 0.03) * sx;
    const rim = put(w, cyl(s.wr * 0.62, s.wr * 0.62, 0.05, 24), rimM, out, 0, 0, false); rim.rotation.z = Math.PI / 2;
    const dish = put(w, cyl(s.wr * 0.52, s.wr * 0.52, 0.06, 24), dark, out + 0.006 * sx, 0, 0, false); dish.rotation.z = Math.PI / 2;
    const back = put(w, cyl(s.wr * 0.64, s.wr * 0.64, 0.04, 24), dark, -out, 0, 0, false); back.rotation.z = Math.PI / 2;
    const spokes = cfg.wheels === 'mud' ? 4 : 6;
    for (let i = 0; i < spokes; i++) {
      const sp = put(w, rbox(0.05, s.wr * 1.0, cfg.wheels === 'mud' ? 0.16 : 0.08, 0.02), rimM, out + 0.03 * sx, 0, 0, false);
      sp.rotation.x = (i / spokes) * Math.PI;
    }
    const cap = put(w, cyl(s.wr * 0.18, s.wr * 0.18, 0.1, 14), cfg.wheels === 'road' ? (pattern === 'none' ? p1 : p2) : chrome, out + 0.04 * sx, 0, 0, false); cap.rotation.z = Math.PI / 2;
    if (cfg.wheels === 'mud') {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        for (const sd of [-1, 1]) {
          const lug = put(w, rbox(s.ww * 0.4, 0.06, 0.11, 0.02), tyre, sd * s.ww * 0.24, Math.cos(a + sd * 0.1) * (s.wr + 0.01), Math.sin(a + sd * 0.1) * (s.wr + 0.01), false);
          lug.rotation.x = a + sd * 0.1;
        }
      }
    } else if (cfg.wheels === 'snow') {
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        put(w, sphere(0.035, 6, 5), mat('#DFE9F1', 0.3), ((i % 2) - 0.5) * s.ww * 0.5, Math.cos(a) * s.wr, Math.sin(a) * s.wr, false);
      }
    } else {
      // A white letter stripe round the tyre wall
      const ring = put(w, new THREE.TorusGeometry(s.wr * 0.8, 0.018, 6, 32), mat('#FBFBF8', 0.4), out + 0.012 * sx, 0, 0, false);
      ring.rotation.y = Math.PI / 2;
    }
    // Formula and buggy: suspension arms to the body
    if (s.outside && kind !== 'truck') {
      bar(g, P(sz === 1 ? s.zf : s.zr, s.wr + 0.04, (wx - s.ww / 2) * sx), P((sz === 1 ? s.zf : s.zr) - 0.05, y0 + 0.2, (W / 2 - 0.1) * sx), 0.035, dark);
    }
    // Truck mud flaps over the wheels
    if (kind === 'truck') {
      const guard = new THREE.Mesh(new THREE.TorusGeometry(s.wr + 0.08, 0.07, 6, 18, Math.PI * 0.7), pattern === 'twotone' ? p2 : p1);
      guard.scale.set(1, 1, (s.ww + 0.12) / 0.14);
      guard.rotation.set(0, Math.PI / 2, Math.PI * 0.15);
      guard.position.copy(pivot.position);
      guard.castShadow = true;
      body.add(guard);
    }
    wheels.push(w);
    if (sz === 1) steer.push(pivot);
  }

  // ---- driver
  let drv: THREE.Object3D;
  if ('animal' in driver) {
    const av = buildAvatar(driver.animal, driver.colour);
    av.group.scale.setScalar(kind === 'formula' ? 0.46 : 0.5);
    drv = av.group;
  } else {
    drv = character(driver.character);
    drv.scale.setScalar(kind === 'formula' ? 0.52 : 0.6);
  }
  const seatZ = kind === 'formula' ? (s.xw + s.xr) / 2 + 0.05 : kind === 'buggy' ? (s.xw + s.xr) / 2 : (s.xw + s.xr) / 2 + 0.02;
  const seatY = kind === 'formula' ? s.hb - 0.38 : kind === 'buggy' ? s.hb - 0.1 : belt - 0.48;
  drv.position.set(0, seatY, seatZ);
  body.add(drv);

  // ---- police light (hidden unless on a Cop Chase)
  const siren = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: '#E8443A', emissive: '#E8443A', emissiveIntensity: 0.4, roughness: 0.3 });
  const blue = new THREE.MeshStandardMaterial({ color: '#3A86FF', emissive: '#3A86FF', emissiveIntensity: 0.4, roughness: 0.3 });
  put(siren, rbox(0.8, 0.08, 0.3, 0.04), dark, 0, 0, 0, false);
  put(siren, rbox(0.34, 0.2, 0.28, 0.08), red, -0.2, 0.12, 0, false);
  put(siren, rbox(0.34, 0.2, 0.28, 0.08), blue, 0.2, 0.12, 0, false);
  siren.position.set(0, roofTop + 0.04, roofZ);
  siren.visible = false;
  body.add(siren);

  let spin = 0;
  return {
    group: g, body, wheels, steer, flames, driver: drv, siren, roof: new THREE.Vector3(0, roofTop, roofZ),
    update(dt, speed, st, nitro, t, lean = 0) {
      spin += (speed / s.wr) * dt;
      for (const w of wheels) w.rotation.x = spin;
      for (const p of steer) p.rotation.y = -st * 0.45;
      body.rotation.z = THREE.MathUtils.lerp(body.rotation.z, lean * 0.08, Math.min(1, dt * 8));
      body.position.y = Math.sin(t * 18) * 0.012 * Math.min(1, Math.abs(speed) / 10);
      for (const f of flames) { f.visible = nitro; f.scale.set(1, 1 + Math.sin(t * 40) * 0.25, 1); }
      if (siren.visible) { const on = Math.sin(t * 12) > 0; red.emissiveIntensity = on ? 2 : 0.2; blue.emissiveIntensity = on ? 0.2 : 2; }
      // Wave now and then
      const arm = drv.children[0]?.children?.find((c) => c.position.x > 0.4);
      if (arm) arm.position.y = 0.66 + Math.max(0, Math.sin(t * 1.3)) * 0.25;
    },
  };
}
