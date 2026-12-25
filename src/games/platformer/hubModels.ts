/**
 * Simple shapes for Workshop Island: doors, World Gates, Gear Doors, stalls and paths. All of
 * it stands still and shares a few paints, so the engine can draw it in one go. Each is a Blender
 * model (art/blender/bolt/island.py), or a simple shape here if that hasn't loaded.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mesh } from '../../core/engine';
import { PAL } from '../../core/palette';
import { piece, whole } from './art';
import { goldenGear, mat } from './models';

export const box = (w: number, h: number, d: number, r = 0.1) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, h / 3, w / 3, d / 3));
/** Keeps a big round shape round: the engine gives shapes fewer sides for their size, and these are looked down on. */
const smooth = <T extends THREE.BufferGeometry>(g: T): T => { (g as { parameters?: unknown }).parameters = undefined; return g; };
export const drum = (r: number, h: number, seg = 32) => { const g = new THREE.CylinderGeometry(r, r, h, seg); return r > 0.4 ? smooth(g) : g; };
export const at = <T extends THREE.Object3D>(m: T, x: number, y: number, z: number): T => { m.position.set(x, y, z); return m; };
export const paint = (c: string) => mat(c, 0.4);
/** Lies flat on the ground. */
const flat = <T extends THREE.Object3D>(m: T): T => { m.rotation.x = -Math.PI / 2; return m; };
const noShadow = <T extends THREE.Mesh>(m: T): T => { m.castShadow = false; return m; };

// ---------------------------------------------------------------- pictures

/** Every picture on the island's signs is on one sheet, so all the signs are drawn together. */
type Draw = (x: CanvasRenderingContext2D) => void;
const dot = (x: CanvasRenderingContext2D, cx: number, cy: number, r: number, c: string) => { x.fillStyle = c; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
const slab = (x: CanvasRenderingContext2D, a: number, b: number, w: number, h: number, r: number, c: string) => { x.fillStyle = c; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
const digit = (n: string, c: string): Draw => (x) => { x.fillStyle = c; x.font = '700 100px Fredoka, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 64, 70); };
const cog = (x: CanvasRenderingContext2D, c: string, r = 34) => { for (let i = 0; i < 8; i++) { x.save(); x.translate(64, 64); x.rotate((i * Math.PI) / 4); slab(x, -8, -r - 14, 16, 22, 4, c); x.restore(); } dot(x, 64, 64, r, c); dot(x, 64, 64, r * 0.38, PAL.white); };
const gloop = (c: string, eye: string): Draw => (x) => {
  x.fillStyle = c; x.beginPath(); x.ellipse(64, 78, 46, 42, 0, Math.PI, 0); x.lineTo(114, 104); x.quadraticCurveTo(64, 122, 14, 104); x.closePath(); x.fill();
  slab(x, 42, 24, 44, 16, 4, PAL.yellow); for (const k of [46, 64, 82]) dot(x, k, 22, 6, PAL.yellow);
  for (const k of [48, 80]) { dot(x, k, 66, 13, PAL.white); dot(x, k, 68, 6, eye); }
  x.strokeStyle = eye; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.arc(64, 82, 13, 0.3, Math.PI - 0.3); x.stroke();
};
const blower = (c: string, tin: string, warm: string): Draw => (x) => {
  slab(x, 20, 50, 60, 56, 10, c); slab(x, 14, 98, 72, 12, 5, tin); slab(x, 28, 40, 44, 14, 7, tin); slab(x, 54, 16, 12, 28, 4, tin);
  x.fillStyle = warm; x.beginPath(); x.moveTo(78, 70); x.lineTo(102, 54); x.lineTo(102, 98); x.lineTo(78, 84); x.closePath(); x.fill();
  for (const k of [34, 50, 66]) dot(x, k, 78, 6, warm);
  x.strokeStyle = c; x.lineWidth = 5; for (const [a, b, r] of [[106, 34, 13], [84, 22, 8]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.stroke(); }
};
const PICS = {
  1: digit('1', PAL.blue), 2: digit('2', PAL.blue), 3: digit('3', PAL.blue),
  shut1: digit('1', PAL.steel), shut2: digit('2', PAL.steel), shut3: digit('3', PAL.steel),
  gloop: gloop(PAL.purple, PAL.ink), shutgloop: gloop(PAL.steel, PAL.slate),
  blower: blower(PAL.purple, PAL.steel, PAL.orange), shutblower: blower(PAL.steel, PAL.slate, PAL.silver),
  w1: (x) => { for (let i = 0; i < 8; i++) { x.save(); x.translate(64, 64); x.rotate((i * Math.PI) / 4); slab(x, -6, -56, 12, 20, 6, PAL.orange); x.restore(); } dot(x, 64, 64, 30, PAL.yellow); },
  w2: (x) => { for (const [a, b, r] of [[40, 74, 24], [66, 58, 30], [92, 76, 22]]) dot(x, a, b, r, PAL.sky); slab(x, 24, 76, 86, 24, 12, PAL.sky); for (const k of [48, 66, 84]) dot(x, k, 82, 8, PAL.purple); },
  w3: (x) => { slab(x, 34, 40, 60, 66, 20, PAL.orange); slab(x, 30, 28, 68, 16, 8, PAL.wood); slab(x, 34, 62, 60, 22, 0, PAL.yellow); dot(x, 64, 73, 9, PAL.ink); },
  w4: (x) => cog(x, PAL.steel),
  w5: (x) => { slab(x, 34, 50, 60, 56, 4, PAL.peach); for (const k of [30, 56, 82]) slab(x, k, 34, 18, 26, 4, PAL.pink); slab(x, 54, 76, 20, 30, 10, PAL.plum); },
  lock: (x) => { x.strokeStyle = PAL.steel; x.lineWidth = 13; x.beginPath(); x.arc(64, 50, 22, Math.PI, 0); x.lineTo(86, 66); x.moveTo(42, 50); x.lineTo(42, 66); x.stroke(); slab(x, 26, 58, 76, 54, 14, PAL.orange); for (const k of [50, 78]) dot(x, k, 78, 6, PAL.ink); x.strokeStyle = PAL.ink; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.arc(64, 86, 11, 0.3, Math.PI - 0.3); x.stroke(); },
  build: (x) => { x.save(); x.translate(64, 64); x.rotate(0.7); slab(x, -8, -26, 16, 78, 7, PAL.wood); slab(x, -32, -46, 64, 26, 7, PAL.steel); x.restore(); },
  bench: (x) => { cog(x, PAL.teal, 30); },
  paint: (x) => { slab(x, 34, 52, 60, 56, 8, PAL.pink); slab(x, 28, 42, 72, 16, 8, PAL.silver); slab(x, 42, 58, 14, 32, 7, PAL.yellow); slab(x, 66, 58, 14, 22, 7, PAL.blue); },
  book: (x) => { slab(x, 18, 32, 46, 66, 6, PAL.blue); slab(x, 64, 32, 46, 66, 6, PAL.blue); slab(x, 23, 28, 39, 64, 4, PAL.cream); slab(x, 66, 28, 39, 64, 4, PAL.cream); slab(x, 30, 44, 24, 22, 7, PAL.red); for (const k of [42, 56, 70]) slab(x, 73, k, 25, 6, 3, PAL.silver); },
} satisfies Record<string, Draw>;
export type Pic = keyof typeof PICS;
const NAMES = Object.keys(PICS) as Pic[], ACROSS = 8;
let sheet: THREE.MeshStandardMaterial | null = null;
function signs(): THREE.MeshStandardMaterial {
  if (sheet) return sheet;
  const c = document.createElement('canvas');
  const down = Math.ceil(NAMES.length / ACROSS);
  c.width = ACROSS * 128; c.height = down * 128;
  const x = c.getContext('2d');
  if (x) {
    x.fillStyle = PAL.white; x.fillRect(0, 0, c.width, c.height);
    NAMES.forEach((n, i) => { x.save(); x.translate((i % ACROSS) * 128, Math.floor(i / ACROSS) * 128); x.beginPath(); x.rect(0, 0, 128, 128); x.clip(); (PICS[n] as Draw)(x); x.restore(); });
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return (sheet = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
}
/** A round or square picture facing the camera. */
export function picture(name: string, size: number, round = true): THREE.Mesh {
  const i = Math.max(0, NAMES.indexOf(name as Pic)), rows = Math.ceil(NAMES.length / ACROSS);
  const g = round ? new THREE.CircleGeometry(size / 2, 32) : new THREE.PlaneGeometry(size, size);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, ((i % ACROSS) + uv.getX(k)) / ACROSS, 1 - (Math.floor(i / ACROSS) + 1 - uv.getY(k)) / rows);
  return new THREE.Mesh(g, signs());
}
/** A picture on a round badge. */
function badge(name: string, r: number, colour: string): THREE.Group {
  const g = new THREE.Group();
  const back = mesh(drum(r, 0.14, 24), paint(colour)); back.rotation.x = Math.PI / 2;
  g.add(back, at(picture(name, r * 1.76), 0, 0, 0.08));
  return g;
}

// ---------------------------------------------------------------- the island

/** A coloured path along the ground, with a pale edge. */
export function path(from: number[], to: number[], colour: string, w = 2.6): THREE.Group {
  const g = new THREE.Group();
  const len = Math.hypot(to[0] - from[0], to[2] - from[2]);
  const edge = noShadow(mesh(box(w + 0.5, 0.08, len + 0.6, 0.04), paint(PAL.cream)));
  const top = noShadow(mesh(box(w, 0.08, len + 0.3, 0.04), paint(colour)));
  g.add(edge, at(top, 0, 0.03, 0));
  // Studs down each side, like a toy track
  for (let d = 0.8; d < len; d += 1.6) for (const s of [-1, 1]) g.add(at(noShadow(mesh(drum(0.16, 0.1, 14), paint(PAL.cream))), s * (w / 2 - 0.3), 0.08, d - len / 2));
  g.position.set((from[0] + to[0]) / 2, 0.02, (from[2] + to[2]) / 2);
  g.rotation.y = Math.atan2(to[0] - from[0], to[2] - from[2]);
  return g;
}
/** The round middle that every path starts from. */
export function plaza(r: number): THREE.Group {
  const g = new THREE.Group();
  g.add(noShadow(mesh(drum(r + 0.3, 0.1, 48), paint(PAL.stone))), at(noShadow(mesh(drum(r, 0.1, 48), paint(PAL.cream))), 0, 0.03, 0));
  const ring = flat(new THREE.Mesh(new THREE.RingGeometry(r * 0.62, r * 0.7, 48), paint(PAL.yellow)));
  g.add(at(ring, 0, 0.09, 0));
  return g;
}

const star = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.1 : 0.22; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(0, r); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false }); })();

/** A door to a level: a round pad, an arch in the world's colour, its number (or the boss's face) and the stars won. */
export function levelPad(o: { pic: string; colour: string; open: boolean; done: boolean; /** All three badges won: a gold frame. */ gold?: boolean; stars: number | null; big: boolean }): { group: THREE.Group; ring: THREE.Mesh; badge: THREE.Group } {
  const group = new THREE.Group(), k = o.big ? 1.35 : 1, frame = o.gold ? PAL.yellow : o.open ? o.colour : PAL.steel;
  const made = piece('level_pad', { accent: frame, accent2: o.open ? PAL.cream : PAL.silver, far: !o.open });
  if (made) made.group.scale.setScalar(k);
  const ring = made?.mesh('ring', 'accent') ?? mesh(smooth(new THREE.TorusGeometry(1.1 * k, 0.1 * k, 6, 32)), paint(PAL.blue));
  ring.material = paint(o.open ? (o.done ? PAL.yellow : PAL.blue) : PAL.steel);
  if (!made) ring.rotation.x = Math.PI / 2;
  const arch = mesh(smooth(new THREE.TorusGeometry(1.15 * k, 0.16 * k, 8, 20, Math.PI)), paint(frame));
  if (o.gold) for (let i = 0; i < 7; i++) { const a = (i / 6) * Math.PI; group.add(at(mesh(new THREE.SphereGeometry(0.13, 12, 9), paint(PAL.orange)), Math.cos(a) * 1.15 * k, 0.2 + Math.sin(a) * 1.15 * k, (-0.9 + 0.14) * k)); }
  const b = badge(o.pic, 0.46 * k * (o.big ? 1.3 : 1), o.open ? o.colour : PAL.silver);
  if (made) group.add(made.group);
  else group.add(at(mesh(smooth(new THREE.CylinderGeometry(1.25 * k, 1.35 * k, 0.22, 32)), paint(o.open ? PAL.cream : PAL.silver)), 0, 0.11, 0), at(ring, 0, 0.24, 0), at(arch, 0, 0.2, -0.9 * k));
  group.add(at(b, 0, (o.big ? 1.75 : 1.65) * k, -0.85 * k));
  if (o.stars !== null) for (let i = 0; i < 3; i++) group.add(at(mesh(star, paint(i < o.stars ? PAL.yellow : PAL.silver)), (i - 1) * 0.5, 2.5, -0.95));
  return { group, ring, badge: b };
}

/** The gate at the end of a world's path: a sign with its picture, or a padlock and the boss to beat. */
export function worldGate(o: { colour: string; pic: string; state: 'open' | 'locked' | 'building'; beat?: string }): THREE.Group {
  const g = new THREE.Group(), shut = o.state !== 'open', made = whole('gate_posts', { accent: o.colour, accent2: shut ? PAL.silver : PAL.cream, far: true });
  if (made) {
    g.add(made, at(badge(o.pic, 0.72, o.colour), 0, 3.95, 0.12));
    if (o.state === 'locked') { g.add(whole('gate_doors')!, at(badge('lock', 0.5, PAL.navy), 0, 0.95, 0.14)); if (o.beat) g.add(at(badge(o.beat, 0.55, PAL.navy), 0, 2.35, 0.14)); }
    if (o.state === 'building') g.add(whole('gate_barrier')!, at(badge('build', 0.5, PAL.navy), 0, 2.35, 0.14));
    return g;
  }
  for (const s of [-1, 1]) g.add(at(mesh(drum(0.24, 2.5, 18), paint(shut ? PAL.silver : PAL.cream)), s * 1.6, 1.25, 0), at(mesh(drum(0.38, 0.3, 18), paint(PAL.navy)), s * 1.6, 0.15, 0));
  g.add(at(mesh(smooth(new THREE.TorusGeometry(1.6, 0.26, 8, 24, Math.PI)), paint(o.colour)), 0, 2.45, 0), at(badge(o.pic, 0.72, o.colour), 0, 3.95, 0.12));
  if (o.state === 'locked') {
    // Two half doors, the padlock, and who has to be beaten first
    for (const s of [-1, 1]) g.add(at(mesh(box(1.4, 2.1, 0.16), paint(PAL.oak)), s * 0.71, 1.15, -0.05));
    g.add(at(badge('lock', 0.5, PAL.navy), 0, 0.95, 0.14));
    if (o.beat) g.add(at(badge(o.beat, 0.55, PAL.navy), 0, 2.35, 0.14));
  } else if (o.state === 'building') {
    for (const y of [0.7, 1.35]) g.add(at(mesh(box(3, 0.3, 0.14), paint(PAL.yellow)), 0, y, 0.05));
    for (const x of [-1, 0, 1]) for (const y of [0.7, 1.35]) g.add(at(mesh(box(0.34, 0.31, 0.16, 0.02), paint(PAL.navy)), x, y, 0.05));
    g.add(at(badge('build', 0.5, PAL.navy), 0, 2.2, 0.14));
  }
  return g;
}

/** The Gear Door: a round metal door with a place for each of the world's three Golden Gears. */
export function gearDoor(found: number, open = false): THREE.Group {
  const g = new THREE.Group(), made = piece('gear_door', { far: true });
  g.add(made?.part('step') ?? at(mesh(box(2.5, 0.24, 1.4), paint(PAL.navy)), 0, 0.12, 0));
  const door = made?.part('door') ?? mesh(drum(1.2, 0.3, 36), paint(PAL.steel)); if (!made) door.rotation.x = Math.PI / 2;
  const rim = made?.part('rim') ?? mesh(new THREE.TorusGeometry(1.22, 0.16, 10, 36), paint(PAL.slate));
  if (open) {
    // Rolled to one side, with a bright rainbow way in
    const way = new THREE.Group();
    [PAL.red, PAL.orange, PAL.yellow, PAL.green, PAL.sky].forEach((c, i) => { const d = mesh(drum(1.18 - i * 0.2, 0.05, 36), paint(c)); d.rotation.x = Math.PI / 2; way.add(at(d, 0, 1.5, -0.08 + i * 0.03)); });
    const rolled = new THREE.Group();
    rolled.add(at(door, 0, 0, 0));
    for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + 0.7 + (i / 3) * Math.PI * 2, gear = goldenGear(); gear.children[1].removeFromParent(); gear.scale.setScalar(0.72); rolled.add(at(gear, Math.cos(a) * 0.56, Math.sin(a) * 0.56, 0.24)); }
    g.add(way, at(rim, 0, 1.5, 0.08), at(rolled, 1.75, 1.45, -0.42));
    return g;
  }
  g.add(at(door, 0, 1.5, 0), at(rim, 0, 1.5, 0.08));
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + (i / 3) * Math.PI * 2, x = Math.cos(a) * 0.56, y = 1.5 + Math.sin(a) * 0.56;
    const hole = mesh(drum(0.4, 0.06, 24), paint(PAL.navy)); hole.rotation.x = Math.PI / 2;
    if (!made) g.add(at(hole, x, y, 0.16));
    if (i < found) { const gear = goldenGear(); gear.children[1].removeFromParent(); gear.scale.setScalar(0.72); g.add(at(gear, x, y, 0.24)); }
  }
  return g;
}

/** A market stall with a striped roof and its picture on top. The Bot Book has a stand instead. */
export function stall(kind: 'bench' | 'paint' | 'book'): THREE.Group {
  const g = new THREE.Group(), made = whole({ bench: 'gadget_bench', paint: 'paint_hat_stall', book: 'botbook_stand' }[kind]);
  if (made) {
    g.add(made);
    if (kind === 'book') { const page = picture('book', 1.15, false); page.rotation.x = -0.35; g.add(at(page, 0, 1.35 + Math.sin(0.35) * 0.075, Math.cos(0.35) * 0.075)); }
    else g.add(at(badge(kind, 0.62, kind === 'bench' ? PAL.teal : PAL.pink), 0, 3.05, 0.5));
    return g;
  }
  if (kind === 'book') {
    g.add(at(mesh(drum(0.14, 1, 14), paint(PAL.wood)), 0, 0.5, 0), at(mesh(drum(0.5, 0.14, 20), paint(PAL.wood)), 0, 0.07, 0));
    const top = new THREE.Group();
    top.add(mesh(box(1.7, 1.2, 0.14), paint(PAL.wood)), at(picture('book', 1.25, false), 0, 0, 0.08));
    top.rotation.x = -0.35;
    g.add(at(top, 0, 1.35, 0));
    return g;
  }
  const a = kind === 'bench' ? PAL.teal : PAL.pink;
  g.add(at(mesh(box(3, 0.9, 1.1), paint(PAL.oak)), 0, 0.45, 0), at(mesh(box(3.2, 0.16, 1.3), paint(PAL.wood)), 0, 0.95, 0));
  for (const x of [-1.45, 1.45]) g.add(at(mesh(drum(0.09, 2.3, 12), paint(PAL.cream)), x, 1.15, -0.45));
  for (let i = 0; i < 6; i++) { const s = mesh(box(0.56, 0.12, 1.7, 0.05), paint(i % 2 ? PAL.cream : a)); s.rotation.x = 0.32; g.add(at(s, -1.4 + i * 0.56, 2.35, 0)); }
  g.add(at(badge(kind, 0.62, a), 0, 3.05, 0.5));
  if (kind === 'bench') { const w = mesh(box(0.8, 0.14, 0.24), paint(PAL.steel)); w.rotation.y = 0.5; g.add(at(w, -0.8, 1.1, 0), at(mesh(drum(0.22, 0.4, 16), paint(PAL.red)), 0.8, 1.2, 0)); }
  else [PAL.red, PAL.blue, PAL.yellow].forEach((c, i) => g.add(at(mesh(drum(0.24, 0.4, 16), paint(c)), -0.8 + i * 0.8, 1.2, 0)));
  return g;
}

/** The big gold arrow over the next thing to do. */
export function goldArrow(): THREE.Group {
  const g = new THREE.Group(), gold = mat(PAL.yellow, 0.3, PAL.orange), made = whole('gold_arrow');
  if (made) { g.add(made); g.userData.anchor = true; return g; }
  const head = mesh(new THREE.ConeGeometry(0.5, 0.8, 20), gold); head.rotation.x = Math.PI;
  g.add(head, at(mesh(drum(0.2, 0.7, 14), gold), 0, 0.7, 0));
  g.userData.anchor = true;
  return g;
}
