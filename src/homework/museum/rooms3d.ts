/**
 * What the 3D museum is made of: the round atrium, a gallery room, the
 * exhibit cases, the doors, and Curio. All built in code from the shared toy
 * shapes, so the museum always works. world3d.ts walks the child round them.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { DOOR_PICS } from './doorPics';
import { GALLERIES, type GalleryId } from '../../discovery/exhibits';
import type { DiscoveryPack } from '../../discovery/types';
import { signSprite } from '../../hub/signs';
import { cone, cyl, mat, mergeStatic, put, rbox, sphere } from '../../hub/toy';
import type { Block } from '../walk';
import { cloneModel, loadSome, modelReady, named } from '../../core/models';
import { exhibitModel, joinAlike, loadExhibitModel } from './toys3d';

export const ATRIUM_R = 9;
export const ROOM_W = 14, ROOM_D = 8;
const INK = '#23324A', OAK = '#D9A066', CREAM = '#FFF8EC', TEAL = '#2EC4B6', SILVER = '#CBD5E1', GOLD = '#FFD84D';

/** A drawing as a flat picture for a toy to wear. The shape is there at once, and the picture a moment later. */
export function svgMaterial(svg: string, w: number, hgt: number, opts: { cut?: boolean } = {}): THREE.MeshBasicMaterial {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = hgt;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const m = new THREE.MeshBasicMaterial({ map: tex, side: opts.cut ? THREE.DoubleSide : THREE.FrontSide, ...(opts.cut ? { alphaTest: 0.5 } : {}), toneMapped: false });
  const img = new Image();
  img.onload = () => { cv.getContext('2d')?.drawImage(img, 0, 0, w, hgt); tex.needsUpdate = true; };
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace('<svg ', `<svg width="${w}" height="${hgt}" `))}`;
  return m;
}

/** A small name plate that always faces the camera. */
export function plate(text: string, colour: string, size = 1): THREE.Sprite {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 112;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const c = cv.getContext('2d');
  const draw = () => {
    if (!c) return;
    c.clearRect(0, 0, 512, 112);
    let px = 60;
    do { c.font = `700 ${px}px Fredoka, ui-rounded, sans-serif`; px -= 3; } while (c.measureText(text).width > 430 && px > 24);
    const w = Math.min(500, c.measureText(text).width + 60);
    c.fillStyle = '#FFFFFF'; c.strokeStyle = colour; c.lineWidth = 9;
    c.beginPath(); c.roundRect(256 - w / 2, 10, w, 92, 40); c.fill(); c.stroke();
    c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 256, 60);
    tex.needsUpdate = true;
  };
  draw();
  void document.fonts?.ready.then(draw);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  s.scale.set(3.2 * size, 0.7 * size, 1);
  s.renderOrder = 6;
  return s;
}

/** An arched doorway in its gallery's colour, facing +z. */
export function doorway(colour: string, scale = 1): THREE.Group {
  const g = new THREE.Group(), m = mat(colour, 0.35);
  for (const s of [-1, 1]) {
    put(g, rbox(0.5, 2.5, 0.6, 0.12, 2), m, s * 1.25, 1.25, 0);
    put(g, cyl(0.2, 0.2, 0.16, 16), m, s * 1.25, 2.58, 0.05);
  }
  const arch = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.25, 10, 28, Math.PI), m);
  arch.position.y = 2.5; arch.castShadow = true; g.add(arch);
  // The glow of the room beyond
  put(g, rbox(2.1, 2.5, 0.08, 0.02, 1), mat('#FFF1A8', 0.8, '#FFF1A8'), 0, 1.25, -0.22, false);
  const top = new THREE.Mesh(new THREE.CircleGeometry(1.1, 24, 0, Math.PI), mat('#FFF1A8', 0.8, '#FFF1A8'));
  top.position.set(0, 2.48, -0.18); g.add(top);
  put(g, rbox(2.4, 0.05, 0.9, 0.02, 1), m, 0, 0.05, 0.6, false);
  g.scale.setScalar(scale);
  return g;
}

// ---------------------------------------------------------------- Curio
export interface Curio3D {
  group: THREE.Group;
  /** Talking: his beak goes, and he bobs. */
  talk: boolean;
  cheer(): void;
  wave(): void;
  /** Up goes the magnifying glass, and what a big eye there is behind it. */
  look(): void;
  /** His cap blows off, and settles again. */
  capOff(): void;
  /** Something has bumped him. */
  bonk(): void;
  /** Round and round, like a spinning top. */
  twirl(): void;
  update(dt: number, t: number, calm: boolean): void;
}
export function curio3d(): Curio3D {
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);
  const teal = mat(TEAL, 0.5), dark = mat('#1E9E92', 0.5), ink = mat(INK, 0.25), white = mat('#FFFFFF', 0.25), orange = mat('#F5A524', 0.4);
  put(body, sphere(0.62, 28, 20), teal, 0, 0.78, 0).scale.set(1, 1.12, 0.92);
  put(body, sphere(0.5, 24, 16), mat('#9EE6C9', 0.6), 0, 0.66, 0.2).scale.set(0.95, 0.95, 0.85);
  for (const s of [-1, 1]) {
    put(body, sphere(0.23, 20, 14), white, s * 0.22, 1.06, 0.46);
    put(body, sphere(0.12, 16, 12), ink, s * 0.2, 1.06, 0.63);
    put(body, sphere(0.035, 8, 6), white, s * 0.2 + 0.04, 1.11, 0.74, false);
    put(body, cone(0.13, 0.26, 12), teal, s * 0.36, 1.42, 0.05).rotation.z = -s * 0.4;
    for (const d of [-0.09, 0.09]) put(group, sphere(0.09, 10, 8), orange, s * 0.22 + d, 0.07, 0.18).scale.z = 1.5;
  }
  const beak = new THREE.Group();
  beak.position.set(0, 0.94, 0.66); body.add(beak);
  put(beak, cone(0.1, 0.2, 12), orange, 0, 0, 0).rotation.x = Math.PI / 2 + 0.3;
  const wings = [-1, 1].map((s) => {
    const p = new THREE.Group();
    p.position.set(s * 0.56, 1.0, 0);
    put(p, sphere(0.3, 18, 12), dark, s * 0.05, -0.28, 0).scale.set(0.35, 1.15, 0.8);
    body.add(p);
    return p;
  });
  // His magnifying glass
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 8, 24), mat(GOLD, 0.3));
  ring.position.set(0.12, -0.66, 0.2); wings[1].add(ring);
  put(wings[1], cyl(0.03, 0.03, 0.24, 8), mat('#A86B3C', 0.6), 0.12, -0.43, 0.2);
  // And his cap
  const cap = new THREE.Group();
  cap.position.set(0, 1.42, 0.06);
  const navy = mat('#2F3B52', 0.55);
  put(cap, sphere(0.42, 20, 12), navy, 0, 0, 0).scale.y = 0.55;
  put(cap, cyl(0.3, 0.34, 0.05, 20), navy, 0, -0.03, 0.3).scale.z = 0.8;
  put(cap, sphere(0.07, 10, 8), mat(GOLD, 0.3), 0, 0.08, 0.4);
  body.add(cap);
  for (const g of [cap, ...wings]) mergeStatic(g);
  mergeStatic(body, true); mergeStatic(group, true);
  // The eye behind the glass
  const big = new THREE.Group();
  big.position.set(0.22, 1.06, 0.72); big.visible = false;
  put(big, sphere(0.36, 22, 16), white, 0, 0, 0, false).scale.z = 0.5; put(big, sphere(0.2, 16, 12), ink, 0, 0, 0.12, false).scale.z = 0.5; put(big, sphere(0.06, 8, 6), white, 0.07, 0.08, 0.2, false);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.05, 8, 28), mat(GOLD, 0.3)); rim.position.z = 0.1; big.add(rim); body.add(big);
  // The Blender Curio, once he has arrived: the same parts on the same hinges
  const dress = () => {
    const model = cloneModel('museum', 'curio', { lod: false });
    if (!model) return false;
    joinAlike(model);
    const part = (n: string) => named(model, n)[0];
    if (!['body', 'beak', 'wing_l', 'wing_r', 'cap'].every(part)) return false;
    const own = (o: THREE.Object3D) => { for (const x of [...o.children]) if (![body, beak, cap, big, ...wings].includes(x as THREE.Group)) { x.removeFromParent(); (x as THREE.Mesh).geometry?.dispose(); } };
    for (const o of [group, body, beak, cap, ...wings]) own(o);
    for (const [to, n] of [[beak, 'beak'], [wings[0], 'wing_l'], [wings[1], 'wing_r'], [cap, 'cap'], [body, 'body']] as const) {
      const p = part(n);
      // The body is one mesh; the others are hinges with a mesh inside
      if (n === 'body') to.add(p); else to.add(...p.children);
    }
    beak.position.set(0, 0.9, 0.6);
    fewShadows(group, 0.5);
    cap.traverse((o) => { o.castShadow = false; });
    return true;
  };
  fewShadows(group, 0.5);
  if (!dress()) void loadSome('museum', ['curio'], 60_000).then(dress);
  let lookT = 0, waveT = 0;
  let cheerT = 0, capT = 0, bonkT = 0, twirlT = 0, jaw = 0;
  const c: Curio3D = {
    group, talk: false,
    cheer: () => { cheerT = 1.4; }, capOff: () => { capT = 2.6; }, bonk: () => { bonkT = 0.9; }, twirl: () => { twirlT = 2.2; }, wave: () => { waveT = 1.6; }, look: () => { lookT = 1.8; },
    update(dt, t, calm) {
      cheerT = Math.max(0, cheerT - dt); capT = Math.max(0, capT - dt); bonkT = Math.max(0, bonkT - dt); twirlT = Math.max(0, twirlT - dt);
      lookT = Math.max(0, lookT - dt); waveT = Math.max(0, waveT - dt);
      big.visible = lookT > 0; if (lookT) big.scale.setScalar(Math.min(1, (1.8 - lookT) * 5, lookT * 5) || 0.01);
      const k = calm ? 0.3 : 1;
      body.position.y = Math.sin(t * 2) * 0.02 * k + (cheerT ? Math.abs(Math.sin(cheerT * 9)) * 0.3 * k : 0);
      body.rotation.z = c.talk ? Math.sin(t * 5) * 0.05 * k : 0;
      body.scale.y = 1 - (bonkT ? Math.sin((bonkT / 0.9) * Math.PI) * 0.2 * k : 0);
      // It starts fast and slows down; calm is only a small turn there and back
      const tw = twirlT / 2.2; body.rotation.y = calm ? Math.sin(tw * Math.PI) * 0.5 : -tw * tw * Math.PI * 6;
      jaw += ((c.talk ? 1 + Math.sin(t * 16) * 0.35 : 1) - jaw) * Math.min(1, dt * 14);
      beak.scale.set(jaw, 1, jaw);
      const up = cheerT ? 1.9 : waveT ? 1.7 + Math.sin(waveT * 12) * 0.4 * k : c.talk ? 0.5 + Math.sin(t * 6) * 0.2 * k : 0.1;
      wings[0].rotation.z += (-up - wings[0].rotation.z) * Math.min(1, dt * 9);
      wings[1].rotation.z += ((cheerT ? 1.9 : 0.12) - wings[1].rotation.z) * Math.min(1, dt * 9);
      // Up it goes, round it spins, and down it comes
      const f = capT / 2.6;
      cap.position.set(Math.sin(f * Math.PI * 2) * 1.3 * k, 1.42 + Math.sin(f * Math.PI) * 1.5 * k, 0.06);
      cap.rotation.y = f * Math.PI * 8 * k;
    },
  };
  return c;
}

// ---------------------------------------------------------------- the pieces made in Blender
/** Everything a room is made of (art/blender/museum/rooms.py). Each one still has its drawing in code, for when a file is missing. */
export const PIECES = ['hall_floor', 'hall_wall', 'hall_arch', 'hall_column', 'hall_desk', 'hall_stairs', 'globe', 'case', 'gallery_room', 'mystery_crate', 'crate_dock', 'big_plants', 'big_animals', 'big_body', 'big_space', 'big_science', 'big_earth', 'big_past'];
/** Are they all here? Until then a room is drawn in code. */
export const piecesReady = (): boolean => PIECES.every((n) => modelReady('museum', n));
/** One piece, or one named part of it, with the parts the museum colours in `colour`. Null if the file isn't there. */
export function piece(name: string, colour = CREAM, only?: string): THREE.Group | null {
  const src = cloneModel('museum', name, { lod: false });
  if (!src) return null;
  const from = only ? named(src, only)[0] : src;
  if (!from) return null;
  src.updateMatrixWorld(true);
  const g = new THREE.Group(), dye = new Map<THREE.Material, THREE.MeshStandardMaterial>();
  from.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const x = m.material as THREE.MeshStandardMaterial;
    m.geometry.userData.shared = true;
    if (!dye.has(x)) { const c = x.clone(); c.color.set(x.name.startsWith('accent') ? colour : '#FFFFFF'); dye.set(x, c); }
    const one = new THREE.Mesh(m.geometry, dye.get(x));
    one.applyMatrix4(m.matrixWorld);
    one.userData.made = true; one.castShadow = x.name !== 'glow'; one.receiveShadow = true;
    g.add(one);
  });
  return g;
}
/** Puts a piece somewhere in a room, or says it can't. */
function place(to: THREE.Object3D, name: string, x: number, y: number, z: number, o: { ry?: number; k?: number; colour?: string; shadow?: boolean } = {}): boolean {
  const p = piece(name, o.colour);
  if (!p) return false;
  p.position.set(x, y, z); p.rotation.y = o.ry ?? 0; p.scale.setScalar(o.k ?? 1);
  if (o.shadow === false) p.traverse((m) => { m.castShadow = false; });
  to.add(p);
  return true;
}
/** One part as a single plain shape, for things that change colour. */
function shapeOf(name: string, part: string): THREE.BufferGeometry | null {
  const p = piece(name, '#FFFFFF', part);
  if (!p) return null;
  paintTogether(p);
  return (p.children[0] as THREE.Mesh | undefined)?.geometry ?? null;
}
/** A mystery crate with its tape and its question mark. `colour` hints at which gallery it is for. */
export function crate3d(colour: string): THREE.Group {
  const g = piece('mystery_crate', colour) ?? new THREE.Group();
  if (!g.children.length) {
    put(g, rbox(1.15, 1, 1, 0.08, 2), mat('#D9A066', 0.8), 0, 0.55, 0);
    for (const y of [0.15, 0.95]) put(g, rbox(1.22, 0.16, 1.07, 0.04, 1), mat(colour, 0.5), 0, y, 0);
    paintTogether(g);
    const q = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), svgMaterial('<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="30" fill="#FFF8EC"/><path d="M22 24c0-14 21-14 21 0 0 9-11 9-11 17" fill="none" stroke="#23324A" stroke-width="7" stroke-linecap="round"/><circle cx="32" cy="52" r="4.5" fill="#23324A"/></svg>', 128, 128, { cut: true }));
    q.position.set(0, 0.56, 0.52); g.add(q);
  } else paintTogether(g);
  return g;
}

// ---------------------------------------------------------------- an exhibit in its case
/** Never drawn, but a tap finds it: for things whose own shapes have been joined to the room. */
function tapBox(w: number, hgt: number, d: number): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, hgt, d), new THREE.MeshBasicMaterial({ visible: false }));
  m.userData.keep = true;
  return m;
}
/** Only the big parts of something throw a shadow. The small ones are lost in it anyway, and each costs a drawing. */
export function fewShadows(root: THREE.Object3D, least: number): void {
  root.updateMatrixWorld(true);
  const s = new THREE.Vector3();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.castShadow) return;
    if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
    m.matrixWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), s);
    if (m.geometry.boundingSphere!.radius * Math.max(s.x, s.y, s.z) < least) m.castShadow = false;
  });
}

const PAINT = [0.35, 0.7, 0.3].map((roughness, k) => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness: 0, ...(k === 2 ? { emissive: '#FFF1A8', emissiveIntensity: 0.8 } : {}) });
  m.userData.shared = true;
  return m;
});
/**
 * Joins the plain, still things under `root` into one or two shapes, with their
 * colours painted on, however many colours there are. Pictures, glass and glowing
 * things stay as they are, and so does anything named or marked `keep`.
 */
export function paintTogether(root: THREE.Object3D): void {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), all = new Map<string, THREE.Mesh[]>();
  root.traverse((o) => {
    const m = o as THREE.Mesh, x = m.material as THREE.MeshStandardMaterial;
    const made = !!m.userData.made;
    if (!m.isMesh || m.userData.keep || !x.isMeshStandardMaterial || (!made && (m.name || x.map || x.transparent || x.vertexColors || x.side !== THREE.FrontSide || x.emissive.getHex()))) return;
    const key = `${made && x.name === 'glow' ? 2 : x.roughness < 0.55 ? 0 : 1}${m.castShadow ? 'c' : ''}`;
    all.set(key, [...(all.get(key) ?? []), m]);
  });
  for (const [key, list] of all) {
    const geos = list.map((m) => {
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(), c = (m.material as THREE.MeshStandardMaterial).color, own = m.userData.made ? g.attributes.color : null;
      // Blender's files are packed tightly, in whole numbers: open them out before anything is moved
      if (own) for (const k of ['position', 'normal']) {
        const q = g.attributes[k], f = new Float32Array(q.count * 3);
        for (let i = 0; i < q.count; i++) { f[i * 3] = q.getX(i); f[i * 3 + 1] = q.getY(i); f[i * 3 + 2] = q.getZ(i); }
        g.setAttribute(k, new THREE.BufferAttribute(f, 3));
      }
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      const n = g.attributes.position.count, paint = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { c.toArray(paint, i * 3); if (own) { paint[i * 3] *= own.getX(i); paint[i * 3 + 1] *= own.getY(i); paint[i * 3 + 2] *= own.getZ(i); } }
      g.setAttribute('color', new THREE.BufferAttribute(paint, 3)); g.clearGroups();
      return g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    });
    const joined = mergeGeometries(geos, false);
    geos.forEach((g) => g.dispose());
    if (!joined) continue;
    for (const m of list) { m.removeFromParent(); if (!m.geometry.userData.shared) m.geometry.dispose(); }
    const one = new THREE.Mesh(joined, PAINT[Number(key[0])]);
    one.castShadow = key.endsWith('c'); one.receiveShadow = true; root.add(one);
  }
}

export interface CaseState { done: boolean[]; gold: boolean; fresh: boolean }
export interface Case3D {
  pack: DiscoveryPack;
  group: THREE.Group;
  /** The wooden plinth. A room with several cases joins these together. */
  base: THREE.Group;
  /** Where to stand to look at it. */
  stand: THREE.Vector3;
  /** The glass goes up and the toy hops out. */
  wake(): void;
  /** A silly turn from a toy that is awake. Not more than one every two seconds. */
  play(): boolean;
  setState(s: CaseState): void;
  update(dt: number, t: number, calm: boolean): void;
}
const segment = new THREE.TorusGeometry(0.34, 0.055, 6, 10, (Math.PI / 3) * 0.78);
segment.userData.shared = true;

export function exhibitCase(p: DiscoveryPack, colour: string): Case3D {
  const group = new THREE.Group();
  group.userData.pack = p.id;
  const still = new THREE.Group();
  group.add(still);
  const base = piece('case');
  if (base) {
    // The rim and the lid change colour and move, so only the plinth is still
    const moving = new Set(['rim', 'lid']), src = cloneModel('museum', 'case', { lod: false })!;
    let k = 0; const all = [...base.children];
    src.traverse((o) => { if (!(o as THREE.Mesh).isMesh) return; const m = all[k++]; for (let p: THREE.Object3D | null = o; p; p = p.parent) if (moving.has(p.name)) { m.removeFromParent(); return; } });
    still.add(base);
  } else {
    put(still, rbox(1.7, 0.95, 1.5, 0.1, 2), mat(OAK, 0.7), 0, 0.48, 0);
    put(still, rbox(1.85, 0.14, 1.65, 0.05, 1), mat('#A86B3C', 0.7), 0, 0.07, 0);
    put(still, cyl(0.42, 0.46, 0.08, 24), mat('#FFFFFF', 0.5), 0, 1.06, 0, false);
  }
  const feel = tapBox(1.85, 1.1, 1.65);
  feel.position.y = 0.55; group.add(feel);
  const rim = put(group, rbox(1.84, 0.12, 1.64, 0.05, 1), mat(colour, 0.4), 0, 0.97, 0, false);
  const glass = new THREE.Mesh(rbox(1.6, 1.55, 1.4, 0.08, 1), new THREE.MeshStandardMaterial({ color: '#BFE6FF', transparent: true, opacity: 0.2, roughness: 0.05, depthWrite: false }));
  glass.position.set(0, 1.8, 0); glass.renderOrder = 4; group.add(glass);
  const lid = put(glass, rbox(1.7, 0.1, 1.5, 0.04, 1), mat(colour, 0.4), 0, 0.8, 0, false);
  const rimShape = shapeOf('case', 'rim'), lidShape = shapeOf('case', 'lid');
  if (rimShape && lidShape) { rim.geometry = rimShape; rim.position.set(0, 0, 0); lid.geometry = lidShape; lid.position.set(0, -1.8, 0); }
  // Its toy: a picture until the real one arrives (or for good, if there isn't one)
  const toy = new THREE.Group();
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.25), svgMaterial(p.icon, 256, 256, { cut: true }));
  board.position.y = 0.62; toy.add(board);
  toy.position.set(0, 1.1, 0); group.add(toy);
  let live = exhibitModel(p.id);
  const swap = () => { if (live) { board.removeFromParent(); toy.add(live.group); } };
  swap();
  if (!live) void loadExhibitModel(p.id).then(() => { live = exhibitModel(p.id); swap(); });
  const name = plate(p.title, colour, 0.72);
  name.position.set(0, 2.95, 0); group.add(name);
  // The six stages, as a ring on the front
  const dial = new THREE.Group();
  dial.position.set(0, 0.48, base ? 0.79 : 0.78); group.add(dial);
  // New: a lilac bow
  const bow = new THREE.Group();
  for (const s of [-1, 1]) { const l = put(bow, sphere(0.2, 14, 10), mat('#C9A7FF', 0.4), s * 0.19, 0, 0); l.scale.set(1, 0.7, 0.4); l.rotation.z = s * 0.35; }
  put(bow, sphere(0.09, 10, 8), mat('#8B5CF6', 0.4), 0, 0, 0.05);
  paintTogether(bow); bow.children.forEach((x) => { x.castShadow = false; }); bow.position.set(0, 2.68, 0.72); group.add(bow);
  // Gold: a few slow sparkles
  const stars = new THREE.Group();
  for (let k = 0; k < 5; k++) put(stars, sphere(0.045, 6, 5), mat(GOLD, 0.2, GOLD), Math.cos(k * 1.26) * 1.0, 1.3 + (k % 3) * 0.4, Math.sin(k * 1.26) * 0.9, false);
  mergeStatic(stars); group.add(stars);
  let open = 0, hop = 0, jig = 0, lastJig = -9, now = 0;
  const moves = ['spin', 'squash', 'wobble', 'jump'] as const, move = moves[[...p.id].reduce((n, x) => n + x.charCodeAt(0), 0) % moves.length];
  return {
    pack: p, group, base: still, stand: new THREE.Vector3(),
    wake() { open = 1; hop = 1; },
    play() { if (now - lastJig < 2) return false; lastJig = now; jig = 1; return true; },
    setState(st) {
      dial.children.forEach((x) => (x as THREE.Mesh).geometry.dispose());
      dial.clear();
      st.done.forEach((on, k) => { const m = new THREE.Mesh(segment, mat(on ? TEAL : SILVER, 0.4)); m.rotation.z = Math.PI / 2 - ((k + 0.9) / 6) * Math.PI * 2; dial.add(m); });
      paintTogether(dial);
      rim.material = lid.material = mat(st.gold ? GOLD : colour, st.gold ? 0.25 : 0.4);
      stars.visible = st.gold; bow.visible = st.fresh;
    },
    update(dt, t, calm) {
      now = t;
      open = Math.max(0, open - dt / 3.2); hop = Math.max(0, hop - dt / 1.1); jig = Math.max(0, jig - dt / 0.9);
      // Up quickly with a little too much spring, a wait, and gently down again
      const up = open > 0.89 ? 1 - ((open - 0.89) / 0.11) ** 2 : open > 0.2 ? 1 + Math.sin((0.89 - open) * 30) * 0.05 * Math.max(0, open - 0.6) : open / 0.2;
      glass.position.y = 1.8 + up * 1.15; name.position.y = 2.95 + up * 1.15;
      const k = Math.sin(jig * Math.PI);
      toy.position.y = 1.1 + Math.sin(hop * Math.PI) * 0.55 + (calm ? 0 : Math.sin(t * 1.6 + group.position.x) * 0.025) + (move === 'jump' ? k * 0.4 : 0);
      toy.rotation.y = calm ? 0 : hop * Math.PI * 2 + (move === 'spin' ? jig * Math.PI * 4 : Math.sin(t * 0.8 + group.position.x) * 0.12);
      toy.rotation.z = move === 'wobble' ? Math.sin(jig * 20) * 0.35 * k : 0;
      toy.scale.set(1 + (move === 'squash' ? k * 0.35 : 0), 1 - (move === 'squash' ? k * 0.35 : 0), 1);
      live?.update(t + group.position.x, jig, calm);
      if (stars.visible && !calm) stars.rotation.y = t * 0.25;
    },
  };
}

// ---------------------------------------------------------------- the atrium
export interface DoorSpot { id: string; at: THREE.Vector3; back: THREE.Vector3; group: THREE.Object3D }
export interface Room3D { group: THREE.Group; doors: DoorSpot[]; blocks: Block[]; update(dt: number, t: number, calm: boolean): void }

const TAU = Math.PI * 2;
export function atrium(o: { galleries: GalleryId[]; arrivals: boolean; young: boolean; mine: string }): Room3D & { globe: THREE.Group } {
  const group = new THREE.Group(), still = new THREE.Group();
  group.add(still);
  const R = ATRIUM_R + 0.6;
  if (!place(still, 'hall_floor', 0, 0, 0, { shadow: false })) {
  put(still, cyl(R + 0.5, R + 0.5, 0.3, 64), mat('#A86B3C', 0.8), 0, -0.2, 0);
  put(still, cyl(R, R, 0.1, 64), mat(OAK, 0.75), 0, -0.02, 0);
  // Rings laid into the floor, and a star of colour under the globe
  [[7.4, CREAM], [7.1, '#D9C9A8'], [3.2, TEAL], [2.95, CREAM]].forEach(([r, c], k) => put(still, cyl(r as number, r as number, 0.02, 56), mat(c as string, 0.7), 0, 0.035 + k * 0.016, 0, false));
  }
  // The wall goes round the back; the front is open, like a toy that folds out
  if (!place(still, 'hall_wall', 0, 0, 0, { shadow: false })) {
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 5.2, 60, 1, true, Math.PI - 2.15, 4.3), new THREE.MeshStandardMaterial({ color: CREAM, side: THREE.DoubleSide, roughness: 0.9 }));
  wall.position.y = 2.6; wall.receiveShadow = true; group.add(wall);
  const band = (y: number, hgt: number, c: string) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.06, R - 0.06, hgt, 60, 1, true, Math.PI - 2.15, 4.3), new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.6 })); m.position.y = y; group.add(m); };
  band(0.2, 0.4, TEAL); band(5.05, 0.35, OAK);
  // The glass roof, seen from inside
  const dome = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 10, Math.PI * 0.82, Math.PI * 1.36, 0.45, Math.PI / 2 - 0.45), new THREE.MeshStandardMaterial({ color: '#BFE6FF', side: THREE.BackSide, roughness: 0.2, transparent: true, opacity: 0.55 }));
  dome.scale.y = 0.55; dome.position.y = 5.2; group.add(dome);
  }

  const doors: DoorSpot[] = [];
  const list = [...o.galleries.map((id) => { const g = GALLERIES.find((x) => x.id === id)!; return { id: id as string, name: o.young ? g.young : g.older, colour: g.colour, icon: DOOR_PICS[id] }; }), ...(o.arrivals ? [{ id: 'new', name: 'New Arrivals', colour: '#C9A7FF', icon: DOOR_PICS.new }] : [])];
  const span = Math.min(3.7, 0.66 * Math.max(1, list.length - 1));
  list.forEach((d, k) => {
    const a = list.length > 1 ? -span / 2 + (span * k) / (list.length - 1) : 0;
    const dir = new THREE.Vector3(Math.sin(a), 0, -Math.cos(a));
    // The doors never move, so they are drawn as part of the hall
    const arch = piece('hall_arch', d.colour) ?? doorway(d.colour), g = new THREE.Group(), feel = tapBox(3, 4, 0.8);
    arch.position.copy(dir).multiplyScalar(R - 0.35); arch.rotation.y = -a; if (d.id === 'new') arch.scale.setScalar(0.8); still.add(arch);
    feel.position.y = 2; g.add(feel);
    g.position.copy(arch.position); g.rotation.y = -a;
    g.userData.door = d.id;
    const sign = signSprite(d.icon, d.name, d.colour);
    sign.position.copy(dir).multiplyScalar(R - 1.25).setY(4.45); sign.scale.set(1.95, 1.72, 1); sign.userData.door = d.id;
    group.add(g, sign);
    doors.push({ id: d.id, group: g, at: dir.clone().multiplyScalar(ATRIUM_R - 0.75), back: dir.clone().multiplyScalar(ATRIUM_R - 2.4) });
    // A chunky column between the doors, with a stud on top
    if (k < list.length - 1) {
      const b = a + span / (list.length - 1) / 2, x = Math.sin(b) * (R - 0.4), z = -Math.cos(b) * (R - 0.4);
      if (!place(still, 'hall_column', x, 0, z, { shadow: false })) { put(still, cyl(0.32, 0.36, 4.4, 18), mat('#FFFFFF', 0.6), x, 2.2, z); put(still, cyl(0.46, 0.46, 0.25, 18), mat(OAK, 0.7), x, 0.12, z); put(still, cyl(0.46, 0.4, 0.25, 18), mat(OAK, 0.7), x, 4.45, z); put(still, cyl(0.2, 0.2, 0.16, 14), mat(OAK, 0.7), x, 4.65, z); }
    }
  });

  // The big globe on its turntable
  const ball = piece('globe', CREAM, 'ball'), stand = ball && piece('globe');
  if (!stand) { put(still, cyl(1.5, 1.65, 0.35, 36), mat('#A86B3C', 0.7), 0, 0.2, 0); put(still, cyl(1.15, 1.25, 0.2, 32), mat(GOLD, 0.35), 0, 0.46, 0); }
  const globe = new THREE.Group();
  globe.position.y = 1.95; globe.rotation.z = 0.35; globe.userData.globe = true;
  if (ball && stand) {
    // The stand is the whole model without the ball
    const n = ball.children.length, same = new Set(ball.children.map((x) => (x as THREE.Mesh).geometry));
    for (const x of [...stand.children]) if (same.has((x as THREE.Mesh).geometry)) x.removeFromParent();
    still.add(stand);
    ball.position.y = -1.95; if (n) globe.add(ball);
  } else {
  put(globe, sphere(1.15, 36, 24), mat('#3BA7E8', 0.35), 0, 0, 0);
  for (const [la, lo, s] of [[0.5, 0.2, 0.62], [-0.2, 0.5, 0.5], [0.75, 1.5, 0.7], [0.2, 2.1, 0.45], [-0.45, 2.7, 0.42], [0.55, 3.7, 0.55], [-0.15, 4.2, 0.5], [-0.6, 4.6, 0.3], [0.9, 5.2, 0.4]]) {
    const v = new THREE.Vector3(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo));
    const m = put(globe, sphere(s, 14, 10), mat('#86CC63', 0.6), v.x * 0.99, v.y * 0.99, v.z * 0.99, false);
    m.scale.set(1, 1, 0.36); m.lookAt(v.clone().multiplyScalar(3));
  }
  for (const s of [-1, 1]) put(globe, sphere(0.4, 14, 10), mat('#FFFFFF', 0.5), 0, s * 1.03, 0, false).scale.y = 0.35;
  }
  paintTogether(globe); group.add(globe);

  // Curio's desk
  if (!place(still, 'hall_desk', -5.3, 0, 3.3)) { put(still, rbox(2.3, 1.0, 0.9, 0.12, 2), mat(OAK, 0.7), -5.3, 0.5, 3.3); put(still, rbox(2.5, 0.12, 1.1, 0.05, 1), mat(TEAL, 0.45), -5.3, 1.06, 3.3);
  put(still, sphere(0.16, 14, 10), mat(GOLD, 0.3), -4.7, 1.2, 3.4); put(still, rbox(0.6, 0.08, 0.42, 0.03, 1), mat('#1E9E92', 0.5), -5.7, 1.16, 3.4); }
  // Up to My Museum
  const stairs = new THREE.Group();
  stairs.position.set(6.1, 0, 3.6); stairs.rotation.y = -Math.PI / 2 - 0.5; stairs.userData.door = 'mine';
  if (!place(stairs, 'hall_stairs', 0, 0, 0)) {
  for (let k = 0; k < 4; k++) put(stairs, rbox(2.2, 0.32 * (k + 1), 0.55, 0.05, 1), mat(k % 2 ? CREAM : GOLD, 0.6), 0, 0.16 * (k + 1), -k * 0.52);
  for (const s of [-1, 1]) { put(stairs, cyl(0.07, 0.07, 1.4, 10), mat('#A86B3C', 0.6), s * 1.1, 0.7, 0.1); put(stairs, sphere(0.13, 12, 8), mat(GOLD, 0.3), s * 1.1, 1.45, 0.1); }
  }
  paintTogether(stairs); group.add(stairs);
  const mineSign = signSprite(o.mine, 'My Museum', GOLD);
  mineSign.position.set(6.9, 3, 3.2); mineSign.scale.set(1.8, 1.6, 1); mineSign.userData.door = 'mine'; group.add(mineSign);
  doors.push({ id: 'mine', group: stairs, at: new THREE.Vector3(5.2, 0, 3.3), back: new THREE.Vector3(3.9, 0, 2.9) });
  paintTogether(still);
  return {
    group, globe, doors,
    blocks: [{ x0: -1.5, x1: 1.5, z0: -1.5, z1: 1.5 }, { x0: -6.6, x1: -4.1, z0: 2.7, z1: 3.9 }, { x0: 5.6, x1: 9, z0: 2, z1: 5 }],
    update(dt, _t, calm) { if (!calm) globe.rotation.y = (globe.rotation.y + dt * 0.22) % TAU; },
  };
}

// ---------------------------------------------------------------- a gallery
export function gallery(id: string, o: { title: string; colour: string; packs: DiscoveryPack[]; home: string }): Room3D & { cases: Case3D[]; toy: THREE.Object3D | null } {
  const group = new THREE.Group(), still = new THREE.Group();
  group.add(still);
  const W = ROOM_W, D = ROOM_D;
  const made = place(still, 'gallery_room', 0, 0, 0, { colour: o.colour, shadow: false });
  if (!made) { put(still, rbox(W + 0.8, 0.3, D + 0.8, 0.1, 1), mat('#A86B3C', 0.8), 0, -0.2, 0);
  for (let k = 0; k < 8; k++) put(still, rbox(W, 0.06, D / 8 - 0.03, 0.02, 1), mat(k % 2 ? OAK : '#D9C9A8', 0.8), 0, 0, -D / 2 + (k + 0.5) * (D / 8), false); }
  // A big painted backdrop, and the low side walls of a room that folds open
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, 4.6), svgMaterial(backdrop(id), 1024, 336));
  back.position.set(0, 2.3, -D / 2 - 0.05); group.add(back);
  const edge = mat(o.colour, 0.5);
  if (!made) { put(still, rbox(W + 0.6, 0.3, 0.4, 0.08, 1), edge, 0, 4.7, -D / 2 - 0.1);
  for (const s of [-1, 1]) { put(still, rbox(0.4, 4.7, 0.4, 0.1, 1), edge, s * (W / 2 + 0.1), 2.35, -D / 2 - 0.1); put(still, rbox(0.3, 1.1, D - 0.4, 0.1, 1), mat(CREAM, 0.8), s * (W / 2 + 0.1), 0.55, 0); put(still, rbox(0.42, 0.16, D - 0.3, 0.06, 1), edge, s * (W / 2 + 0.1), 1.14, 0); } }

  const blocks: Block[] = [], cases: Case3D[] = [];
  const back5 = o.packs.slice(0, 5), right = o.packs.slice(5);
  const stand = (p: DiscoveryPack, x: number, z: number, ry: number) => {
    const c = exhibitCase(p, o.colour);
    c.group.position.set(x, 0, z); c.group.rotation.y = ry; c.group.userData.pack = p.id;
    c.stand.set(x + Math.sin(ry) * 1.75, 0, z + Math.cos(ry) * 1.75);
    blocks.push({ x0: x - 0.95, x1: x + 0.95, z0: z - 0.9, z1: z + 0.9 });
    group.add(c.group); cases.push(c);
    c.base.position.copy(c.group.position); c.base.rotation.copy(c.group.rotation); still.add(c.base);
  };
  const gap = Math.min(3, 11 / Math.max(1, back5.length));
  back5.forEach((p, k) => stand(p, (k - (back5.length - 1) / 2) * gap + (right.length ? -0.5 : 0.4), -D / 2 + 1.25, 0));
  right.forEach((p, k) => stand(p, W / 2 - 1.2, -0.2 + k * 2.6, -Math.PI / 2));

  // The way back to the atrium
  const door = piece('hall_arch', TEAL) ?? doorway(TEAL);
  paintTogether(door); door.scale.setScalar(0.85); door.position.set(-W / 2 + 0.2, 0, 1.6); door.rotation.y = Math.PI / 2; door.userData.door = 'atrium'; group.add(door);
  const sign = signSprite(o.home, 'Way back', TEAL);
  sign.position.set(-W / 2 + 0.5, 4.1, 1.6); sign.scale.set(1.5, 1.32, 1); sign.userData.door = 'atrium'; group.add(sign);

  const toy = roomToy(id, group, still, blocks);
  paintTogether(still);
  return {
    group, cases, toy, blocks,
    doors: [{ id: 'atrium', group: door, at: new THREE.Vector3(-W / 2 + 0.95, 0, 1.6), back: new THREE.Vector3(-W / 2 + 2.4, 0, 1.6) }],
    update(dt, t, calm) { for (const c of cases) c.update(dt, t, calm); if (toy && !calm) toy.rotation.y = t * 0.3; },
  };
}

/** One big toy for each room, off to the side of the floor. Returned if it turns. */
function roomToy(id: string, group: THREE.Group, still: THREE.Group, blocks: Block[]): THREE.Object3D | null {
  const x = 5.4, z = 2.3;
  if (id === 'space') {
    const own = piece('big_space');
    if (own) { paintTogether(own); own.traverse((m) => { m.castShadow = false; }); own.position.set(0, 5.1, -0.6); own.scale.setScalar(0.78); group.add(own); return own; }
    const m = new THREE.Group();
    m.position.set(0, 5.1, -0.6); m.scale.setScalar(0.78);
    put(m, sphere(0.45, 20, 14), mat(GOLD, 0.4, '#F5A524'), 0, 0, 0, false);
    for (const [r, s, c, ring] of [[1.4, 0.18, '#94A3B8', 0], [2.1, 0.24, '#3BA7E8', 0], [2.9, 0.22, '#D9774B', 0], [3.8, 0.36, '#D9C9A8', 1]] as const) {
      const a = r * 2.3, g = new THREE.Group();
      g.position.set(Math.cos(a) * r, -0.1 - r * 0.08, Math.sin(a) * r * 0.6);
      put(g, sphere(s, 18, 12), mat(c, 0.5), 0, 0, 0, false);
      if (ring) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.06, 6, 28), mat(OAK, 0.5)); h.rotation.x = 1.3; g.add(h); }
      m.add(g);
    }
    mergeStatic(m); group.add(m);
    return m;
  }
  if (place(still, `big_${id}`, x, 0.03, z)) { /* made in Blender */ }
  else if (id === 'plants') for (const [dx, s, c] of [[0, 1, '#F2729B'], [-1, 0.75, GOLD], [0.9, 0.7, '#C9A7FF']] as const) {
    put(still, cyl(0.42 * s, 0.32 * s, 0.6 * s, 18), mat('#D9774B', 0.7), x + dx, 0.3 * s, z); put(still, cyl(0.06, 0.07, 1.2 * s, 8), mat('#5DB143', 0.6), x + dx, 1.1 * s, z);
    for (let k = 0; k < 6; k++) put(still, sphere(0.2 * s, 12, 8), mat(c, 0.5), x + dx + Math.cos(k * 1.05) * 0.26 * s, 1.75 * s + Math.sin(k * 1.05) * 0.26 * s, z); put(still, sphere(0.17 * s, 12, 8), mat('#A86B3C', 0.6), x + dx, 1.75 * s, z + 0.12);
  }
  else if (id === 'animals') { for (let k = 0; k < 4; k++) put(still, sphere(0.62 - k * 0.1, 18, 12), mat(k % 2 ? '#5DB143' : '#7BC74D', 0.7), x + 0.3 + (k % 2 ? 0.22 : -0.22), 1.35 + k * 0.32, z + 0.3); put(still, cyl(0.2, 0.28, 1.3, 14), mat('#A86B3C', 0.8), x + 0.3, 0.65, z + 0.3); }
  else if (id === 'body') {
    // A big friendly toy hand to give a high five
    const c = mat('#FFC2A1', 0.55); put(still, rbox(1.1, 1.0, 0.45, 0.25, 3), c, x, 1.35, z); put(still, cyl(0.36, 0.42, 0.9, 16), mat('#F2729B', 0.5), x, 0.45, z);
    for (let k = 0; k < 4; k++) put(still, rbox(0.23, 0.85 - Math.abs(k - 1.5) * 0.12, 0.36, 0.11, 3), c, x - 0.41 + k * 0.275, 2.15, z);
    put(still, rbox(0.6, 0.25, 0.36, 0.12, 3), c, x + 0.72, 1.45, z).rotation.z = 0.6;
  } else if (id === 'science') {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.24, 12, 28, Math.PI), mat('#E5484D', 0.35)); r.rotation.z = Math.PI; r.position.set(x, 1.15, z); r.castShadow = true; still.add(r);
    for (const s of [-1, 1]) { put(still, cyl(0.24, 0.24, 0.6, 16), mat('#E5484D', 0.35), x + s * 0.62, 1.45, z); put(still, cyl(0.25, 0.25, 0.35, 16), mat(SILVER, 0.3), x + s * 0.62, 1.9, z); }
    put(still, cyl(0.6, 0.7, 0.3, 20), mat(OAK, 0.7), x, 0.15, z);
  } else if (id === 'earth') {
    put(still, rbox(2.4, 0.4, 1.7, 0.1, 1), mat('#A86B3C', 0.8), x, 0.2, z); put(still, rbox(2.1, 0.1, 1.4, 0.04, 1), mat('#D9C9A8', 0.95), x, 0.42, z);
    const sh = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.12, 10, 24), mat('#B9AE9A', 0.7)); sh.rotation.x = -1.1; sh.position.set(x - 0.4, 0.55, z); still.add(sh); put(still, sphere(0.16, 12, 8), mat('#B9AE9A', 0.7), x - 0.4, 0.55, z);
    put(still, cyl(0.04, 0.04, 0.9, 8), mat(OAK, 0.6), x + 0.6, 0.75, z).rotation.z = -0.6;
  } else if (id === 'past') {
    // A big wooden spinning top, resting on its side on a rug
    const t = new THREE.Group(); t.position.set(x, 0.86, z); t.rotation.z = -1.05;
    put(t, cyl(0.95, 0.12, 1.1, 28), mat(OAK, 0.55), 0, -0.45, 0); put(t, cyl(0.5, 0.97, 0.35, 28), mat('#E5484D', 0.45), 0, 0.27, 0); put(t, cyl(0.12, 0.12, 0.7, 12), mat('#A86B3C', 0.7), 0, 0.75, 0); put(t, sphere(0.18, 14, 10), mat(GOLD, 0.4), 0, 1.12, 0); put(t, cyl(0.84, 0.76, 0.1, 28), mat(CREAM, 0.6), 0, -0.06, 0);
    still.add(t); put(still, cyl(1.5, 1.5, 0.05, 32), mat('#D9774B', 0.9), x, 0.06, z, false); put(still, cyl(1.2, 1.2, 0.05, 32), mat(CREAM, 0.9), x, 0.08, z, false);
  } else return null;
  blocks.push({ x0: x - 1.2, x1: x + 1.2, z0: z - 0.75, z1: z + 0.75 });
  return null;
}

const svg = (b: string, vb = '0 0 64 64') => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
/** The painted wall at the back of each gallery: a wide, simple picture with nothing to read. */
function backdrop(id: string): string {
  const W = 512, H = 168;
  const hills = (c: string, y: number, a: number, w: number) => `<path d="M0 ${H}V${y}${Array.from({ length: Math.ceil(W / w) }, (_, k) => `q${w / 2} ${k % 2 ? a : -a} ${w} 0`).join('')}V${H}z" fill="${c}"/>`;
  const cloud = (x: number, y: number, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff"><circle r="12"/><circle cx="14" cy="-6" r="14"/><circle cx="30" r="11"/><rect x="-6" y="0" width="42" height="11" rx="5"/></g>`;
  const tree = (x: number, y: number, s = 1, c = '#5DB143') => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-4 0h8v30h-8z" fill="#A86B3C"/><circle cy="-10" r="20" fill="${c}"/><circle cx="-13" cy="0" r="12" fill="${c}"/><circle cx="13" cy="0" r="12" fill="${c}"/></g>`;
  const pic: Record<string, string> = {
    plants: `<rect width="${W}" height="${H}" fill="#BFE6FF"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => `<path d="M${k * 64} 0v120" stroke="#fff" stroke-width="5"/>`).join('')}<path d="M0 42h${W}" stroke="#fff" stroke-width="5"/>${cloud(80, 26)}${cloud(330, 22, 0.8)}${hills('#9EE6C9', 112, 16, 70)}${hills('#86CC63', 130, 12, 52)}${[20, 60, 120, 190, 250, 310, 380, 440, 490].map((x, k) => `<path d="M${x} 150v-32" stroke="#5DB143" stroke-width="4"/><circle cx="${x}" cy="${112 - (k % 3) * 6}" r="9" fill="${['#F2729B', '#FFD84D', '#C9A7FF', '#FFFFFF'][k % 4]}"/><circle cx="${x}" cy="${112 - (k % 3) * 6}" r="3.5" fill="#F5A524"/>`).join('')}`,
    animals: `<rect width="${W}" height="${H}" fill="#FFF1A8"/><circle cx="110" cy="50" r="24" fill="#F5A524"/>${hills('#D9A066', 104, 10, 90)}${hills('#FFD84D', 124, 8, 60)}<path d="M176 0H342V${H}H176z" fill="#9EE6C9"/>${tree(200, 86, 1.3)}${tree(262, 70, 1.6, '#7BC74D')}${tree(318, 88, 1.3)}<path d="M176 130h166v38H176z" fill="#86CC63"/><path d="M342 0h170v${H}H342z" fill="#3BA7E8"/><path d="M342 26q14-12 28 0t28 0 28 0 28 0 28 0 30 0V0H342z" fill="#BFE6FF"/><path d="M342 146q80-20 170 0v22H342z" fill="#D9C9A8"/><path d="M372 150c-14-30 12-40 0-66M388 150c10-22-8-34 4-52M478 152c-12-26 10-36 0-60" fill="none" stroke="#5DB143" stroke-width="7" stroke-linecap="round"/><g fill="#F5A524"><path d="M420 70c10-12 26-12 34 0l10-8v16l-10-8c-8 12-24 12-34 0z"/></g>${[430, 446, 404].map((x, k) => `<circle cx="${x}" cy="${48 - k * 9}" r="${4 + k}" fill="none" stroke="#fff" stroke-width="2"/>`).join('')}`,
    body: `<rect width="${W}" height="${H}" fill="#FFF8EC"/><path d="M0 118h${W}v50H0z" fill="#FFC2A1"/><path d="M0 118h${W}" stroke="#F2729B" stroke-width="6"/>${[0, 1, 2, 3, 4, 5, 6].map((k) => `<g transform="translate(${40 + k * 72} 60)"><path d="M0 24C-34 2-20-26 0-10 20-26 34 2 0 24z" fill="${['#F2729B', '#C9A7FF', '#9EE6C9', '#FFD84D'][k % 4]}" opacity=".8"/></g>`).join('')}<path d="M0 88h120l10-18 14 38 12-28 8 8h90l10-18 14 38 12-28 8 8h214" fill="none" stroke="#E5484D" stroke-width="4" stroke-linejoin="round" opacity=".65"/>`,
    space: `<defs><linearGradient id="n" x2="0" y2="1"><stop stop-color="#2B2F6B"/><stop offset="1" stop-color="#8B5CF6"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#n)"/>${Array.from({ length: 70 }, (_, k) => `<circle cx="${(k * 97) % W}" cy="${(k * 53) % H}" r="${1 + (k % 3) * 0.7}" fill="${k % 5 ? '#fff' : '#FFD84D'}"/>`).join('')}<circle cx="70" cy="48" r="26" fill="#FFF1A8"/><circle cx="62" cy="42" r="5" fill="#D9C9A8"/><circle cx="80" cy="58" r="7" fill="#D9C9A8"/><circle cx="430" cy="60" r="22" fill="#D9A066"/><ellipse cx="430" cy="60" rx="42" ry="9" fill="none" stroke="#FFC2A1" stroke-width="5"/><path d="M0 168q128-46 256-24t256-8v32z" fill="#C9A7FF"/>`,
    science: `<rect width="${W}" height="${H}" fill="#BFE6FF"/>${Array.from({ length: 16 * 5 }, (_, k) => `<circle cx="${16 + (k % 16) * 32}" cy="${16 + Math.floor(k / 16) * 24}" r="2.5" fill="#7DD3FC"/>`).join('')}<path d="M0 128h${W}v40H0z" fill="#D9A066"/><g stroke="${INK}" stroke-width="3" stroke-linejoin="round"><path d="M60 40h20M64 42v20L46 96c-2 5 0 8 5 8h38c5 0 7-3 5-8L76 62V42" fill="#fff"/><path d="M55 82h30l8 16c1 3 0 5-3 5H50c-3 0-4-2-3-5z" fill="#F2729B" stroke="none"/><circle cx="250" cy="66" r="26" fill="#FFD84D"/>${[0, 1, 2, 3, 4, 5, 6, 7].map((k) => `<path d="M${250 + Math.cos(k * 0.785) * 26} ${66 + Math.sin(k * 0.785) * 26}l${Math.cos(k * 0.785) * 9} ${Math.sin(k * 0.785) * 9}" stroke="#F5A524" stroke-width="9"/>`).join('')}<circle cx="250" cy="66" r="10" fill="#fff"/><path d="M400 34a26 26 0 0 1 52 0v38h-16V36a10 10 0 0 0-20 0v36h-16z" fill="#E5484D"/><path d="M400 60h16v12h-16zM436 60h16v12h-16z" fill="#CBD5E1"/></g>`,
    earth: `<rect width="${W}" height="${H}" fill="#BFE6FF"/><g fill="none" stroke-width="8">${['#E5484D', '#F5A524', '#FFD84D', '#7BC74D', '#3BA7E8', '#8B5CF6'].map((c, k) => `<path d="M${270 + k * 8} 120a${96 - k * 8} ${92 - k * 8} 0 0 1 ${192 - k * 16} 0" stroke="${c}"/>`).join('')}</g>${cloud(270, 104, 1.1)}${cloud(436, 104, 1.1)}<circle cx="60" cy="36" r="20" fill="#FFD84D"/>${cloud(150, 34)}<path d="M0 128l60-52 44 34 52-60 70 78z" fill="#B9AE9A"/><path d="M156 50l-22 26 14 6 10-8 12 8 6-10z" fill="#fff"/><path d="M0 122q130-14 256 0t256 0v14H0z" fill="#86CC63"/><path d="M0 134h${W}v12H0z" fill="#A86B3C"/><path d="M0 146h${W}v10H0z" fill="#D9A066"/><path d="M0 156h${W}v12H0z" fill="#D9774B"/>`,
    past: `<rect width="${W}" height="${H}" fill="#FFF4DC"/>${Array.from({ length: 16 }, (_, k) => `<path d="M${k * 32 + 8} 0v${H}" stroke="#D9C9A8" stroke-width="7"/>`).join('')}<path d="M0 142h${W}v26H0z" fill="#A86B3C"/>${[60, 216, 372].map((x, k) => `<g stroke="${INK}" stroke-width="3" stroke-linejoin="round"><path d="M${x} 36h84v106h-84z" fill="#D9A066"/><path d="M${x + 6} 64h72v40h-72z" fill="#BFE6FF"/><path d="M${x + 6} 110h72v26h-72z" fill="#D9774B"/><path d="M${x - 8} 28h100l-8 24H${x}z" fill="${['#D9774B', '#5DB143', '#3BA7E8'][k]}"/></g><path d="M${x + 14} 30l-3 20M${x + 42} 30v20M${x + 70} 30l3 20" stroke="#FFF8EC" stroke-width="8"/>${k === 0 ? `<path d="M${x + 24} 76q18-9 36 0-4 14-18 24-14-10-18-24z" fill="#F5A524"/><path d="M${x + 42} 66v8" stroke="#A86B3C" stroke-width="4"/>` : k === 1 ? `<circle cx="${x + 42}" cy="86" r="13" fill="#E5484D"/><path d="M${x + 30} 82q12 8 24 0" stroke="#fff" stroke-width="4" fill="none"/>` : `<path d="M${x + 20} 100h14v-14h-14zM${x + 36} 100h14v-14h-14zM${x + 28} 84h14v-14h-14z" fill="#FFD84D" stroke="${INK}" stroke-width="2"/>`}`).join('')}`,
  };
  return svg(pic[id] ?? `<rect width="${W}" height="${H}" fill="#C9A7FF"/>${Array.from({ length: 40 }, (_, k) => `<circle cx="${(k * 97) % W}" cy="${(k * 53) % H}" r="4" fill="#FFF1A8"/>`).join('')}`, `0 0 ${W} ${H}`).replace('<svg ', '<svg preserveAspectRatio="none" ');
}
