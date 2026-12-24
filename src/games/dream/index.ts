/**
 * Dream House, re-skinned. A cut-away toy room the child decorates by
 * dragging furniture from the tray: move it, turn it, recolour it, drop it
 * in the toy box, or undo it. Six rooms, wall paints and floors. "Show the town" saves it,
 * and the house's windows in town take on the rooms' colours.
 *
 * The child's own animal lives here. It walks about (walk.ts) and plays with the
 * furniture (play.ts); the big paintbrush opens decorating and the tick closes it.
 *
 * Visiting the other child's house (ctx.viewOnly), the visitor's animal walks and
 * plays, but nothing can be moved and nothing is saved.
 */
import * as THREE from 'three';
import { pickRay } from '../../core/bake';
import { sfx, tune } from '../../core/audio';
import { createStage, type Stage } from '../../core/engine';
import type { GameContext, GameModule } from '../../core/game';
import { addScore } from '../../core/rewards';
import { speak } from '../../core/speak';
import { cloneModel, modelReady, preloadArea, recolour as recolourModel } from '../../core/models';
import { PAL } from '../../core/palette';
import { ukDay } from '../../family/purse';
import { activePlayer, commit } from '../../core/state';
import { profileAvatar, type Avatar } from '../../core/avatar3d';
import { isCalm } from '../../core/calm';
import { input } from '../../core/input';
import { town } from '../../core/town';
import type { Profile } from '../../core/types';
import { mat, put, rbox } from '../../hub/toy';
import { button, confetti, h, htmlEl, iconEl, toast } from '../../ui/dom';
import { avatarIcon } from '../../ui/avatarIcon';
import { touchControls } from '../../ui/touchControls';
import type { IconName } from '../../ui/icons';
import { COLOURS, FLOOR_ICON, FLOORS, item, ITEMS, type ItemDef, PAINT_ICON, PAINTS, ROOM_ICONS, ROOM_THINGS, ROOMS, ROTATE_ICON, UNDO_ICON, RX, RZ, WALL_H } from './catalog';
import { addItem, clampItem, freeSpot, loadDream, MAX_ITEMS, removeItem, rotateItem, showTown, storeDream, type DreamSave, type Placed } from './house';
import { HOLD, trayGesture } from './gesture';
import { history, type History } from './history';
import { line, type LineId } from './lines';
import { batterySaver } from '../../core/saver';
import { Blobs, RoomBake, SHADOW_TALL } from './bake';
import { Fx } from './fx';
import { petBody, type Pet } from './friends';
import { makeGuests, type Guests } from './guests';
import { PETS, type PetKind } from './progress';
import { DOING, Player, type Doing, type PlayId } from './play';
import { BODY, boxes, pushOut, standBy, Walker, type Box } from './walk';

interface Drag { it: Placed | null; k?: string; id: number; sx: number; sy: number; moved: boolean; off: THREE.Vector3; fromTray: boolean; /** The room before this piece was moved has been remembered. */ kept?: boolean }
/** A finger on a tray piece that has not yet said whether it is a tap, a pull or a scroll. */
interface Pending { k: string; id: number; sx: number; sy: number; at: number; tile: HTMLElement; timer: number; mouse: boolean }

interface Session {
  root: HTMLElement; profile: Profile; ctx: GameContext; stage: Stage; save: DreamSave;
  room: number; roomGroup: THREE.Group; objs: Map<Placed, THREE.Object3D>;
  selected: Placed | null; drag: Drag | null; pending: Pending | null; paused: boolean;
  undo: History;
  /** Pieces shrinking into the toy box. */
  leaving: { o: THREE.Object3D; t: number }[];
  ui: { tabs: HTMLElement; tray: HTMLElement; sel: HTMLElement; box: HTMLElement; undo: HTMLButtonElement; brush: HTMLElement; popup: HTMLElement | null; count: HTMLElement };
  shell: Shell;
  highlight: THREE.Mesh; offs: (() => void)[]; t: number;
  /** Someone else's house: look, don't touch. */
  view: boolean;
  /** Decorating (the tray is out), rather than walking about. */
  deco: boolean;
  /** How far the camera stands back: 0 decorating, 1 walking. */
  wide: number;
  /** Pom-Pom and callers; nobody calls at someone else's house. */
  guests: Guests | null;
  pet: (Pet & { x: number; z: number; dir: number; go: boolean }) | null;
  /** The still furniture, merged, and how long since anything last changed or moved. */
  bake: RoomBake; blobs: Blobs | null; still: number; quiet: number; since: number;
  me: Avatar; walker: Walker; player: Player; fx: Fx; boxes: Box[];
  /** The piece being walked to, and the one to play with after this. */
  target: { it: Placed; id: PlayId } | null; next: { it: Placed; id: PlayId } | null;
  /** The stick is still being pushed from walking into something, so it doesn't end the game that started. */
  held: boolean;
  /** Lamps that have been switched on. */
  lit: Set<Placed>; halos: Map<Placed, THREE.Object3D>;
}

let S: Session | null = null;

// ---------------------------------------------------------------- pictures of the furniture

/** The Blender model in the child's colour, or the built-in one if it hasn't loaded. */
function makePiece(def: ItemDef, colour: number): THREE.Object3D {
  const c = COLOURS[colour] ?? COLOURS[def.colour];
  const m = def.model && modelReady('dream', def.model) ? cloneModel('dream', def.model, { lod: false }) : null;
  if (!m) return def.build(c);
  recolourModel(m, 'accent', c);
  return m;
}

/** Made once a page: a second visit has them straight away. */
const THUMBS = new Map<string, string>();
let drawing = false;

/** Draws the furniture pictures a few at a time, so that the room comes first. `done` is told each one. */
function makeThumbs(alive: () => boolean, done: (id: string, src: string) => void) {
  const todo = ITEMS.filter((d) => !THUMBS.has(d.id));
  if (!todo.length || drawing) return;
  let r: THREE.WebGLRenderer;
  try {
    r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  } catch { return; }
  drawing = true;
  r.setSize(120, 120, false);
  r.setPixelRatio(1);
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(PAL.white, PAL.sand, 1.6));
  const sun = new THREE.DirectionalLight(PAL.ivory, 2.2);
  sun.position.set(3, 6, 5);
  scene.add(sun);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
  const draw = (def: ItemDef) => {
    const g = makePiece(def, def.colour);
    scene.add(g);
    const sph = new THREE.Box3().setFromObject(g).getBoundingSphere(new THREE.Sphere());
    const dir = def.wall ? new THREE.Vector3(0, 0, 1) : def.flat ? new THREE.Vector3(0.4, 1.4, 1).normalize() : new THREE.Vector3(0.9, 0.7, 1.4).normalize();
    cam.position.copy(sph.center).addScaledVector(dir, sph.radius / Math.sin((cam.fov * Math.PI) / 360) * 1.05);
    cam.lookAt(sph.center);
    r.render(scene, cam);
    THUMBS.set(def.id, r.domElement.toDataURL('image/png'));
    scene.remove(g);
  };
  const step = () => {
    if (alive()) for (const def of todo.splice(0, 6)) { draw(def); done(def.id, THUMBS.get(def.id)!); }
    if (todo.length && alive()) { requestAnimationFrame(step); return; }
    drawing = false;
    r.dispose();
    r.forceContextLoss();
  };
  requestAnimationFrame(step);
}

// ---------------------------------------------------------------- the room

function floorTexture(a: string, b: string): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  if (g) {
    g.fillStyle = a; g.fillRect(0, 0, 128, 128);
    g.fillStyle = b;
    g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(RX, RZ);
  t.magFilter = THREE.NearestFilter;
  return t;
}

/** Wallpaper: the wall colour with a soft pattern on top and a deeper band along the bottom. */
function wallTexture(colour: string, pattern: number): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  if (g) {
    const base = new THREE.Color(colour);
    const hsl = { h: 0, s: 0, l: 0 }; base.getHSL(hsl);
    const tint = (dl: number, ds = 0) => `#${new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s + ds), Math.max(0, Math.min(1, hsl.l + dl))).getHexString()}`;
    g.fillStyle = colour; g.fillRect(0, 0, 256, 256);
    g.fillStyle = tint(hsl.l > 0.92 ? -0.06 : 0.06);
    if (pattern === 0) {
      // Little stars
      for (let i = 0; i < 8; i++) {
        const x = (i % 4) * 64 + 32 + (Math.floor(i / 4) % 2) * 32, y = Math.floor(i / 4) * 128 + 40;
        g.beginPath();
        for (let k = 0; k < 10; k++) { const r = k % 2 ? 6 : 14, a = (k / 10) * Math.PI * 2 - Math.PI / 2; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
        g.fill();
      }
    } else if (pattern === 1) {
      // Polka dots
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.beginPath(); g.arc(x * 64 + (y % 2) * 32 + 16, y * 64 + 32, 9, 0, Math.PI * 2); g.fill(); }
    } else {
      // Soft stripes
      for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 28, 256);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 1.6);
  return t;
}

/** The walls, floor and window. Made once: painting only swaps the pictures on them. */
interface Shell { group: THREE.Group; floor: THREE.MeshStandardMaterial; wall: THREE.MeshStandardMaterial; band: THREE.MeshStandardMaterial; key: string }

function makeShell(): Shell {
  const g = new THREE.Group();
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, shade = true) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z);
    b.receiveShadow = shade;
    g.add(b);
  };
  const floor = new THREE.MeshStandardMaterial({ roughness: 0.7 }), wall = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  // A deeper band along the bottom of the walls, with a white rail
  const band = new THREE.MeshStandardMaterial({ roughness: 0.8 }), rail = new THREE.MeshStandardMaterial({ color: PAL.white, roughness: 0.5 });
  box(RX * 2, 0.3, RZ * 2, floor, 0, -0.15, 0);
  box(RX * 2 + 0.3, 1.1, 0.04, band, -0.15, 0.55, -RZ + 0.02);
  box(0.04, 1.1, RZ * 2, band, -RX + 0.02, 0.55, 0);
  box(RX * 2 + 0.3, 0.1, 0.1, rail, -0.15, 1.12, -RZ + 0.05, false);
  box(0.1, 0.1, RZ * 2, rail, -RX + 0.05, 1.12, 0, false);
  box(RX * 2 + 0.3, WALL_H, 0.3, wall, -0.15, WALL_H / 2, -RZ - 0.15);
  box(0.3, WALL_H, RZ * 2, wall, -RX - 0.15, WALL_H / 2, 0);
  // Skirting boards and a window with a garden view
  const w5 = mat(PAL.white, 0.5), white = (_rough: number) => w5;
  put(g, rbox(RX * 2, 0.24, 0.08, 0.03), white(0.5), 0, 0.12, -RZ + 0.04, false);
  put(g, rbox(0.08, 0.24, RZ * 2, 0.03), white(0.5), -RX + 0.04, 0.12, 0, false);
  put(g, rbox(0.1, 1.7, 1.9, 0.06), white(0.4), -RX + 0.02, 2.5, -0.2, false);
  put(g, rbox(0.12, 1.4, 1.6, 0.05), mat(PAL.sky, 0.1, PAL.sky), -RX + 0.03, 2.5, -0.2, false);
  put(g, rbox(0.14, 1.4, 0.07, 0.02), white(0.4), -RX + 0.04, 2.5, -0.2, false);
  put(g, rbox(0.14, 0.07, 1.6, 0.02), white(0.4), -RX + 0.04, 2.5, -0.2, false);
  // The base the room sits on, like a dolls' house tray
  put(g, rbox(RX * 2 + 1, 0.5, RZ * 2 + 1, 0.2), mat(PAL.sand, 0.6), -0.2, -0.55, 0.2, false);
  return { group: g, floor, wall, band, key: '' };
}

/** Puts the paint and floor on. The old pictures are thrown away, so painting all day costs nothing. */
function dressShell(sh: Shell, wall: string, floor: string, pattern: number) {
  const key = `${wall}|${floor}|${pattern}`;
  if (sh.key === key) return;
  sh.key = key;
  const f = FLOORS.find((x) => x.id === floor) ?? FLOORS[0];
  sh.floor.map?.dispose(); sh.wall.map?.dispose();
  sh.floor.map = floorTexture(f.a, f.b);
  sh.wall.map = wallTexture(wall, pattern);
  sh.floor.needsUpdate = sh.wall.needsUpdate = true;
  sh.band.color.set(wall).offsetHSL(0, 0.08, -0.1);
}

function buildRoom(s: Session) {
  s.player.stop();
  s.fx.clear();
  s.target = s.next = null;
  s.halos.clear();
  s.bake.clear();
  const r = s.save.rooms[s.room];
  s.roomGroup.clear();
  s.objs.clear();
  s.leaving = [];
  dressShell(s.shell, r.wall, r.floor, s.room % 3);
  for (const it of r.items) addObj(s, it);
  s.roomGroup.add(s.shell.group, s.highlight, s.me.group, s.player.props, s.fx.group, s.bake.group);
  if (s.blobs) s.roomGroup.add(s.blobs.mesh);
  s.bake.build(s.objs);
  s.boxes = boxes(r);
  pushOut(s.walker, s.boxes);
  s.ui.count.textContent = `${r.items.length}`;
}

function addObj(s: Session, it: Placed): THREE.Object3D {
  const def = item(it.k)!;
  const o = makePiece(def, it.c);
  // Merged by the room (bake.ts), not by the engine
  o.userData.live = true;
  o.traverse((c) => (c.userData.placed = it));
  s.roomGroup.add(o);
  s.objs.set(it, o);
  // For the things that pop out of toy boxes and cookers
  o.userData.toy = () => makePiece(item(it.k === 'wardrobe' ? 'teddy' : it.k === 'tent' ? 'duck' : 'horse')!, 8);
  o.userData.bake = () => makePiece(item('cake')!, 0);
  o.userData.lit = s.lit.has(it);
  poseObj(s, it);
  // Small things don't throw a shadow of their own
  if (new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()).y < SHADOW_TALL) o.traverse((c) => (c.castShadow = false));
  return o;
}

function poseObj(s: Session, it: Placed) {
  s.bake.loosen(it);
  const o = s.objs.get(it);
  if (!o) return;
  const def = item(it.k)!;
  if (def.wall) o.position.set(it.x, it.y ?? 2.6, -RZ + 0.06);
  else o.position.set(it.x, def.flat ? 0.005 : 0, it.z);
  o.rotation.y = -it.r * Math.PI / 2;
}

/** Back at rest: feet on the floor and the right size, whatever it was in the middle of. */
function settle(s: Session, it: Placed) {
  const o = s.objs.get(it);
  if (!o) return;
  delete o.userData.pop;
  o.scale.setScalar(1);
  poseObj(s, it);
}

function select(s: Session, it: Placed | null) {
  // The one let go of comes down to rest
  if (s.selected && s.selected !== it) settle(s, s.selected);
  s.selected = it;
  s.ui.sel.hidden = !it;
  s.ui.box.hidden = !it && !s.drag;
  if (it) {
    s.bake.loosen(it);
    const def = item(it.k)!;
    s.ui.sel.querySelector('.rotate')?.toggleAttribute('hidden', !!def.wall);
    s.ui.sel.querySelectorAll('.swatch').forEach((b, i) => b.classList.toggle('on', i === it.c));
  }
}

function recolour(s: Session, it: Placed, c: number) {
  if (it.c === c) return;
  remember(s);
  it.c = c;
  const o = s.objs.get(it);
  s.bake.loosen(it);
  if (o) { s.roomGroup.remove(o); s.objs.delete(it); }
  addObj(s, it);
  select(s, it);
  persist(s);
  sfx('pop');
}

/** Into the toy box. It is only out of the room: the piece stays in the tray, and Undo brings it back. */
function boxIt(s: Session, it: Placed, back = false) {
  if (s.view) return;
  const r = s.save.rooms[s.room];
  s.bake.loosen(it);
  removeItem(r, it);
  const o = s.objs.get(it);
  if (o) { s.objs.delete(it); s.leaving.push({ o, t: 0 }); }
  select(s, null);
  s.ui.count.textContent = `${r.items.length}`;
  persist(s);
  if (back) sfx('whoosh'); else { sfx('pop'); tune([12, 7], { step: 0.09, volume: 0.07 }); }
}

/** Call before every change, so that it can be undone. */
function remember(s: Session) { s.undo.push(s.save, s.room); s.ui.undo.disabled = false; }

function undoLast(s: Session) {
  if (s.view || s.paused || s.drag) return;
  const room = s.undo.undo(s.save);
  s.ui.undo.disabled = !s.undo.size;
  if (room === null) return;
  closePopup(s);
  if (room !== s.room) goRoom(s, room, true); else { select(s, null); buildRoom(s); }
  persist(s);
  tune([7, 4, 0], { step: 0.07, volume: 0.07 });
}

/** Shows a line and says it. */
function say(s: Session, id: LineId, icon: IconName, name = '', ms = 2400) {
  const text = line(id, name);
  toast(s.root, text, icon, ms);
  void speak(text, { key: id });
}

function placeNew(s: Session, k: string, at?: { x: number; z: number; y?: number }): Placed | null {
  if (s.view) return null;
  const r = s.save.rooms[s.room];
  if (r.items.length >= MAX_ITEMS) { sfx('pop'); say(s, 'full', 'home'); return null; }
  const spot = freeSpot(r, k);
  if (at) { spot.x = at.x; spot.z = at.z; if (at.y !== undefined) spot.y = at.y; clampItem(spot); }
  remember(s);
  const it = addItem(r, spot);
  if (!it) { s.undo.drop(); return null; }
  const o = addObj(s, it);
  // A little drop-in bounce
  o.scale.setScalar(0.3);
  o.userData.pop = 0;
  select(s, it);
  s.ui.count.textContent = `${r.items.length}`;
  sfx('pop');
  persist(s);
  return it;
}

function persist(s: Session) { if (s.view) return; storeDream(s.profile, s.save); commit(); s.guests?.changed(); }

// ---------------------------------------------------------------- pointer

const ray = pickRay();
const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const wallPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), RZ - 0.05);

function ndc(s: Session, x: number, y: number) {
  const r = s.stage.renderer.domElement.getBoundingClientRect();
  return new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
}
function hitPlane(s: Session, x: number, y: number, wall: boolean): THREE.Vector3 | null {
  ray.setFromCamera(ndc(s, x, y), s.stage.camera);
  return ray.ray.intersectPlane(wall ? wallPlane : floorPlane, new THREE.Vector3());
}
function pickItem(s: Session, x: number, y: number): Placed | null {
  ray.setFromCamera(ndc(s, x, y), s.stage.camera);
  const hits = ray.intersectObjects([...s.objs.values()], true);
  // Prefer things standing up over rugs underneath them
  const solid = hits.find((h) => !item((h.object.userData.placed as Placed).k)?.flat) ?? hits[0];
  return (solid?.object.userData.placed as Placed | undefined) ?? null;
}
const overEl = (el: HTMLElement, x: number, y: number) => { const r = el.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; };
const overCanvas = (s: Session, x: number, y: number) => document.elementFromPoint(x, y) === s.stage.renderer.domElement;

function moveTo(s: Session, it: Placed, x: number, y: number, off: THREE.Vector3) {
  const def = item(it.k)!;
  const p = hitPlane(s, x, y, !!def.wall);
  if (!p) return;
  p.add(off);
  it.x = p.x;
  if (def.wall) it.y = p.y; else it.z = p.z;
  clampItem(it);
  poseObj(s, it);
}

/** The finger has turned out to be something else, or has gone. */
function endPending(s: Session) { if (s.pending) clearTimeout(s.pending.timer); s.pending = null; }

/** The piece under the finger comes off the tray. */
function pickUp(s: Session) {
  const q = s.pending!;
  endPending(s);
  s.drag = { it: null, k: q.k, id: q.id, sx: q.sx, sy: q.sy, moved: false, off: new THREE.Vector3(), fromTray: true };
  s.ui.box.hidden = false;
}

function bindPointer(s: Session) {
  const el = s.stage.renderer.domElement;
  let press: { id: number; x: number; y: number; at: number } | null = null;
  const down = (e: PointerEvent) => {
    if (!s.deco) { if (!s.paused) press = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now() }; return; }
    if (s.paused || s.drag || s.pending) return;
    closePopup(s);
    const it = pickItem(s, e.clientX, e.clientY);
    if (!it) { select(s, null); return; }
    select(s, it);
    sfx('tap');
    const def = item(it.k)!;
    const p = hitPlane(s, e.clientX, e.clientY, !!def.wall);
    const off = p ? new THREE.Vector3(it.x - p.x, def.wall ? (it.y ?? 2.6) - p.y : 0, def.wall ? 0 : it.z - p.z) : new THREE.Vector3();
    s.drag = { it, id: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false, off, fromTray: false };
    s.ui.box.hidden = false;
  };
  const move = (e: PointerEvent) => {
    const q = s.pending;
    if (q && q.id === e.pointerId) {
      const dx = e.clientX - q.sx, dy = e.clientY - q.sy;
      // A mouse has a wheel for scrolling, so with one any pull picks the piece up
      const g = q.mouse ? (Math.hypot(dx, dy) > 8 ? 'drag' : 'pending') : trayGesture(dx, dy, performance.now() - q.at);
      if (g === 'pending') return;
      if (g === 'scroll') { endPending(s); return; }
      pickUp(s);
    }
    const d = s.drag;
    if (!d || d.id !== e.pointerId) return;
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 8) d.moved = true;
    if (!d.moved) return;
    if (d.fromTray && !d.it) {
      if (!overCanvas(s, e.clientX, e.clientY)) return;
      const def = item(d.k!)!;
      const p = hitPlane(s, e.clientX, e.clientY, !!def.wall);
      d.it = placeNew(s, d.k!, p ? { x: p.x, z: p.z, y: def.wall ? p.y : undefined } : undefined);
      if (!d.it) { s.drag = null; return; }
    }
    s.ui.sel.hidden = true; // out of the way until the piece is put down
    if (d.it) {
      if (!d.fromTray && !d.kept) { remember(s); d.kept = true; }
      moveTo(s, d.it, e.clientX, e.clientY, d.off);
    }
    s.ui.box.classList.toggle('hot', overEl(s.ui.box, e.clientX, e.clientY));
  };
  const up = (e: PointerEvent) => {
    if (press?.id === e.pointerId) {
      const p = press;
      press = null;
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 16) tapAt(s, e.clientX, e.clientY, performance.now() - p.at > 450);
      return;
    }
    const q = s.pending;
    if (q && q.id === e.pointerId) {
      const g = q.mouse ? 'tap' : trayGesture(e.clientX - q.sx, e.clientY - q.sy, performance.now() - q.at, true);
      endPending(s);
      if (g === 'tap') placeNew(s, q.k);
      return;
    }
    const d = s.drag;
    if (!d || d.id !== e.pointerId) return;
    s.drag = null;
    s.ui.box.classList.remove('hot');
    // Held until it came loose, then let go again: it drops in, like a tap
    if (d.fromTray && !d.moved) { placeNew(s, d.k!); return; }
    if (!d.it) { select(s, s.selected); return; }
    const onBox = overEl(s.ui.box, e.clientX, e.clientY);
    // Put straight away again, it was never in the room, so there is nothing to undo
    if (d.fromTray && (onBox || overEl(s.ui.tray, e.clientX, e.clientY))) { boxIt(s, d.it, !onBox); s.undo.drop(); s.ui.undo.disabled = !s.undo.size; return; }
    if (onBox) { if (!d.kept) remember(s); boxIt(s, d.it); return; }
    if (d.moved) { sfx('land'); persist(s); }
    select(s, d.it);
  };
  /** The touch was taken away (the tray scrolled, or a call came in): nothing is placed. */
  const cancel = (e: PointerEvent) => {
    press = null;
    if (s.pending?.id === e.pointerId) { endPending(s); return; }
    const d = s.drag;
    if (!d || d.id !== e.pointerId) return;
    s.drag = null;
    s.ui.box.classList.remove('hot');
    if (d.it && (d.fromTray || d.kept)) {
      // Everything goes back to how it was before the finger went down
      s.undo.undo(s.save);
      s.ui.undo.disabled = !s.undo.size;
      select(s, null); buildRoom(s); persist(s);
    } else select(s, s.selected);
  };
  el.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', cancel);
  s.offs.push(() => {
    el.removeEventListener('pointerdown', down);
    window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', cancel);
  });

  // Keys: arrows move, R turns, C recolours, Delete puts away, N picks the next piece, Ctrl+Z undoes, Escape lets go (or leaves)
  const key = (e: KeyboardEvent) => {
    if (s.paused || s.ui.popup) { if (e.key === 'Escape' && s.ui.popup) closePopup(s); return; }
    const it = s.selected;
    const items = s.save.rooms[s.room].items;
    if (e.key === 'Escape') { e.preventDefault(); if (it) select(s, null); else s.ctx.menu(); return; }
    // Numbers go to the rooms, and B is the paintbrush
    if (/^Digit[1-6]$/.test(e.code)) { goRoom(s, Number(e.code.slice(5)) - 1); return; }
    if (e.code === 'KeyB' && !s.view) { decorate(s, !s.deco); return; }
    if (!s.deco) return;
    if (e.code === 'KeyZ' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); undoLast(s); return; }
    if (e.ctrlKey || e.metaKey) return;
    if (e.code === 'KeyN' && items.length) { const i = it ? items.indexOf(it) : -1; select(s, items[(i + 1) % items.length]); sfx('tap'); return; }
    if (!it) return;
    const def = item(it.k)!;
    const step = 0.25;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const m = moves[e.key];
    if (m) {
      e.preventDefault();
      if (!e.repeat) remember(s);
      it.x += m[0];
      if (def.wall) it.y = (it.y ?? 2.6) - m[1]; else it.z += m[1];
      clampItem(it); poseObj(s, it); persist(s);
    } else if (e.code === 'KeyR') { if (def.wall) return; remember(s); rotateItem(it); poseObj(s, it); persist(s); sfx('tap'); }
    else if (e.code === 'KeyC') recolour(s, it, (it.c + 1) % COLOURS.length);
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remember(s); boxIt(s, it); }
  };
  window.addEventListener('keydown', key);
  s.offs.push(() => window.removeEventListener('keydown', key));
}

// ---------------------------------------------------------------- screen furniture

function closePopup(s: Session) { s.ui.popup?.remove(); s.ui.popup = null; }

function popup(s: Session, label: string, choices: { swatch: string; label: string; on: boolean; pick: () => void; pattern?: string }[]) {
  if (s.ui.popup) { closePopup(s); return; }
  select(s, null);
  const box = h('div', { class: 'dream-popup', role: 'dialog', 'aria-label': label });
  for (const c of choices) {
    const b = h('button', { class: `dream-swatch${c.on ? ' on' : ''}`, type: 'button', 'aria-label': c.label });
    b.style.background = c.pattern ?? c.swatch;
    b.addEventListener('click', () => { c.pick(); closePopup(s); });
    box.append(b);
  }
  s.ui.popup = box;
  s.root.append(box);
  (box.querySelector('.on') as HTMLElement | null ?? box.querySelector('button'))?.focus();
}

/** This room's own things first in the tray, then everything else as usual. */
function orderTray(s: Session) {
  const own = ROOM_THINGS[ROOMS[s.room].id] ?? [];
  const rank = (k: string) => { const i = own.indexOf(k); return i < 0 ? own.length + ITEMS.findIndex((d) => d.id === k) : i; };
  const kids = [...s.ui.tray.children] as HTMLElement[];
  kids.sort((a, b) => rank(a.dataset.k ?? '') - rank(b.dataset.k ?? ''));
  s.ui.tray.append(...kids);
  s.ui.tray.scrollLeft = 0;
}

function goRoom(s: Session, i: number, quiet = false) {
  s.room = i;
  select(s, null);
  closePopup(s);
  s.walker.put(0.4, RZ, []);
  s.walker.dir = 0;
  if (s.pet) { s.pet.x = s.walker.x - 0.9; s.pet.z = s.walker.z; }
  buildRoom(s);
  s.ui.tabs.querySelectorAll('button').forEach((b, j) => { b.classList.toggle('on', j === i); b.setAttribute('aria-pressed', String(j === i)); });
  orderTray(s);
  if (!quiet) tune([0, 4, 7].map((n) => n + i * 2), { step: 0.07, volume: 0.06 });
}

function buildUi(s: Session) {
  const home = button({ icon: 'pause', aria: 'Pause', colour: 'white', round: true, onClick: () => s.ctx.menu() });
  const tabs = h('div', { class: 'dream-tabs', role: 'group', 'aria-label': 'Rooms' });
  ROOMS.forEach((r, i) => {
    const b = h('button', { class: 'dream-tab', type: 'button', 'aria-label': r.name, 'aria-pressed': 'false', html: ROOM_ICONS[r.id] });
    b.addEventListener('click', () => { sfx('tap'); goRoom(s, i); void speak(r.name, { priority: 'chatter' }); });
    tabs.append(b);
  });
  const paint = h('button', { class: 'btn white round', type: 'button', 'aria-label': 'Paint the walls', html: PAINT_ICON });
  paint.addEventListener('click', () => {
    sfx('tap');
    const r = s.save.rooms[s.room];
    popup(s, 'Wall colours', PAINTS.map((c, i) => ({ swatch: c, label: `Paint ${i + 1}`, on: r.wall === c, pick: () => { if (r.wall === c) return; remember(s); r.wall = c; buildRoom(s); select(s, s.selected); persist(s); sfx('sparkle'); } })));
  });
  const floor = h('button', { class: 'btn white round', type: 'button', 'aria-label': 'Change the floor', html: FLOOR_ICON });
  floor.addEventListener('click', () => {
    sfx('tap');
    const r = s.save.rooms[s.room];
    popup(s, 'Floors', FLOORS.map((f) => ({ swatch: f.a, pattern: `repeating-conic-gradient(${f.a} 0 25%, ${f.b} 0 50%) 0 0 / 24px 24px`, label: f.name, on: r.floor === f.id, pick: () => { if (r.floor === f.id) return; remember(s); r.floor = f.id; buildRoom(s); select(s, s.selected); persist(s); sfx('sparkle'); } })));
  });
  const undo = h('button', { class: 'btn white round dream-undo', type: 'button', 'aria-label': 'Undo', html: UNDO_ICON });
  undo.disabled = true;
  undo.addEventListener('click', () => undoLast(s));
  const done = h('button', { class: 'btn green dream-done deco-only', type: 'button', 'aria-label': 'Finished decorating' }, iconEl('tick'));
  done.addEventListener('click', () => { sfx('tap'); decorate(s, false); });
  for (const b of [undo, paint, floor]) b.classList.add('deco-only');
  const show = h('button', { class: 'btn green dream-done walk-only', type: 'button', 'aria-label': 'Show the town' }, iconEl('home'));
  show.addEventListener('click', () => { sfx('tap'); finish(s); });
  const brush = h('button', { class: 'btn round dream-brush walk-only', type: 'button', 'aria-label': 'Decorate' }, iconEl('brush'));
  brush.addEventListener('click', () => { sfx('pop'); decorate(s, true); });
  const count = h('span', {}, '0');
  if (s.view) {
    // Whose house this is: their face and name, and no tools
    const face = htmlEl(avatarIcon(s.profile.animal, s.profile.colour));
    const who = h('div', { class: 'dream-visit', role: 'status' }, face, h('b', {}, `${s.profile.name}'s House`));
    s.root.append(h('div', { class: 'topbar dream-bar' }, home, tabs, h('div', { class: 'spacer' }), who));
  } else s.root.append(h('div', { class: 'topbar dream-bar' }, home, tabs, h('div', { class: 'spacer' }), undo, paint, floor, done, show), brush);

  // The tray of furniture
  const tray = h('div', { class: 'dream-tray', role: 'toolbar', 'aria-label': 'Furniture' });
  for (const def of ITEMS) {
    const pic = THUMBS.get(def.id);
    const t = h('button', { class: 'dream-thing', type: 'button', 'aria-label': `Add ${def.name}`, 'data-k': def.id }, pic ? h('img', { src: pic, alt: '', draggable: 'false' }) : h('span', { class: 'n' }, def.name));
    t.addEventListener('pointerdown', (e) => {
      if (s.paused || s.drag || s.pending || (e.pointerType === 'mouse' && e.button)) return;
      closePopup(s);
      const mouse = e.pointerType === 'mouse';
      if (mouse) e.preventDefault();
      // Held still, the piece comes loose with a little wiggle
      const timer = mouse ? 0 : window.setTimeout(() => { if (s.pending?.id === e.pointerId && !s.paused) { pickUp(s); t.animate?.([{ transform: 'none' }, { transform: 'translateY(-10px) rotate(-5deg)' }, { transform: 'translateY(-8px) rotate(5deg)' }, { transform: 'translateY(-6px)' }], 260); sfx('tap'); } }, HOLD);
      s.pending = { k: def.id, id: e.pointerId, sx: e.clientX, sy: e.clientY, at: performance.now(), tile: t, timer, mouse };
      try { t.releasePointerCapture(e.pointerId); } catch { /* not captured */ }
    });
    // Keyboard (Enter or Space): drop it somewhere sensible
    t.addEventListener('click', (e) => { if ((e as MouseEvent).detail === 0) placeNew(s, def.id); });
    tray.append(t);
  }
  // Once a piece has been picked up, the same finger must not scroll the tray
  tray.addEventListener('touchmove', (e) => { if (s.drag && e.cancelable) e.preventDefault(); }, { passive: false });
  tray.addEventListener('contextmenu', (e) => e.preventDefault());

  // Selected piece: turn, colours, toy box
  const rotate = h('button', { class: 'btn blue round rotate', type: 'button', 'aria-label': 'Turn it', html: ROTATE_ICON });
  rotate.addEventListener('click', () => { if (s.selected) { remember(s); rotateItem(s.selected); poseObj(s, s.selected); persist(s); sfx('tap'); } });
  const swatches = COLOURS.map((c, i) => {
    const b = h('button', { class: 'swatch', type: 'button', 'aria-label': `Colour ${i + 1}` });
    b.style.background = c;
    b.addEventListener('click', () => { if (s.selected) recolour(s, s.selected, i); });
    return b;
  });
  const sel = h('div', { class: 'dream-sel', role: 'toolbar', 'aria-label': 'Change this thing' }, rotate, h('div', { class: 'swatches' }, ...swatches));
  sel.hidden = true;
  const box = h('button', { class: 'dream-box', type: 'button', 'aria-label': 'Put it in the toy box' }, iconEl('toybox'));
  box.hidden = true;
  box.addEventListener('click', () => { if (s.selected) { remember(s); boxIt(s, s.selected); } });
  if (!s.view) s.root.append(sel, box, tray);
  s.ui = { tabs, tray, sel, box, undo, brush, popup: null, count };
}

// ---------------------------------------------------------------- walking and playing

/** How big an animal is beside the furniture. */
const BIG = 0.85;

/** Opens the tray and tools, or puts them away and goes back to walking. */
function decorate(s: Session, on: boolean) {
  if (s.view || s.paused || s.deco === on) return;
  s.player.stop();
  s.target = s.next = null;
  s.walker.way = [];
  endPending(s);
  if (!on && s.drag) return;
  closePopup(s);
  select(s, null);
  s.deco = on;
  s.root.classList.toggle('walk', !on);
  s.ui.brush.classList.remove('look');
  s.boxes = boxes(s.save.rooms[s.room]);
  if (on) { if (!s.save.rooms[s.room].items.length) say(s, 'decorate', 'brush'); } else { pushOut(s.walker, s.boxes); s.me.move(); sfx('sparkle'); }
}

/** A tap while walking: play with the piece there, or walk to that bit of floor. */
function tapAt(s: Session, x: number, y: number, long = false) {
  ray.setFromCamera(ndc(s, x, y), s.stage.camera);
  if (s.guests?.tapped(ray)) return;
  const it = pickItem(s, x, y);
  // A rug is floor too: only its middle starts the dance
  const p = hitPlane(s, x, y, false);
  if (it && (!item(it.k)!.flat || (p && Math.hypot(p.x - it.x, p.z - it.z) < 0.7))) { goPlay(s, it, long); return; }
  if (!p || Math.abs(p.x) > RX + 0.6 || Math.abs(p.z) > RZ + 1) return;
  s.player.stop();
  s.target = s.next = null;
  s.held = false;
  s.walker.go({ x: Math.max(-RX + BODY, Math.min(RX - BODY, p.x)), z: Math.max(-RZ + BODY, Math.min(RZ, p.z)) }, s.boxes);
  s.fx.puff('star', new THREE.Vector3(p.x, 0.1, p.z), 1, { spread: 0.02, up: 0.3, life: 0.6 });
  sfx('tap');
}

/** Walks to a piece and plays with it. While something else is being played with, it waits its turn. */
function goPlay(s: Session, it: Placed, long = false) {
  const def = item(it.k)!, id = (long && def.long) || def.play || 'wiggle';
  sfx('tap');
  if (s.player.busy) { if (s.player.piece !== it) s.next = { it, id }; return; }
  s.target = { it, id };
  const to = standBy(it, s.boxes, s.walker, !!(DOING[id] as Doing).seat || id === 'slide');
  s.walker.go(to, s.boxes);
  if (!s.walker.way.length) begin(s);
}

/** Turns to face the piece, and off it goes. */
function begin(s: Session) {
  const g = s.target;
  s.target = null;
  const o = g && s.objs.get(g.it);
  if (!g || !o) return;
  const w = s.walker, dx = o.position.x - w.x, dz = item(g.it.k)!.wall ? -1 : o.position.z - w.z;
  if (Math.hypot(dx, dz) > 0.1) w.dir = Math.atan2(dx, dz);
  s.bake.loosen(g.it);
  s.player.start(g.id, g.it, o, w);
}

/** The piece on the wall that someone pushing up against it can reach. */
const onWall = (s: Session): Placed | null => (s.walker.z > -RZ + BODY + 0.08 || input.move.y < 0.5 ? null
  : s.save.rooms[s.room].items.find((it) => item(it.k)?.wall && Math.abs(it.x - s.walker.x) < 0.7) ?? null);

/** Puts pieces back in the merged room once they are still, and draws less when nothing is happening. */
function rest(s: Session, dt: number) {
  s.blobs?.set([...s.objs].filter(([it]) => !item(it.k)!.wall && !item(it.k)!.flat).map(([it, o]) => ({ x: o.position.x, z: o.position.z, w: item(it.k)!.size[0], d: item(it.k)!.size[1], turn: o.rotation.y })));
  const moving = !!s.drag || !!s.pending || s.player.busy || s.leaving.length > 0;
  s.still = moving ? 0 : s.still + dt;
  if (s.still > 0.6 && [...s.objs].some(([it, o]) => !s.bake.has(it) && it !== s.selected && o.userData.pop === undefined)) s.bake.build([...s.objs].filter(([it]) => it !== s.selected));
  const busy = moving || s.fx.busy || s.me.speed > 0 || s.me.moving || !!s.target || !!s.guests?.state.party || Math.hypot(input.move.x, input.move.y) > 0.1 || (s.wide > 0.01 && s.wide < 0.99);
  // By the clock: slow frames count short
  const now = performance.now();
  if (busy) s.since = now;
  s.quiet = (now - s.since) / 1000;
  // Just looking: a gentle rate, then almost nothing. Any touch or key wakes it at once
  s.stage.idle(s.quiet > NAP ? 2 : s.quiet > 3 ? 12 : null);
}
/** Seconds of nothing at all before the room holds quite still. */
const NAP = 12;

/** One step of life at home: walking, playing, and the lamps. */
function live(s: Session, dt: number, t: number) {
  input.update();
  const g = s.me.group, w = s.walker, step = s.quiet > NAP ? 0 : Math.min(dt, 0.1);
  s.me.speed = 0;
  if (s.paused) { s.me.update(step, t); s.guests?.update(step, t); s.fx.update(step); return; }
  if (s.deco) {
    // It moves out of the way of whatever is put down
    if (!s.drag) { s.boxes = boxes(s.save.rooms[s.room]); pushOut(w, s.boxes); }
  } else {
    const push = Math.hypot(input.move.x, input.move.y);
    if (push < 0.12) s.held = false;
    if (s.player.busy && push > 0.3 && !s.held) { s.player.stop(); s.next = null; }
    if (!s.player.busy) {
      const { speed, arrived } = w.step(step, s.held ? { x: 0, y: 0 } : input.move, s.boxes);
      s.me.speed = speed;
      if (push > 0.12 && !s.held) s.target = null;
      if (arrived && s.target) begin(s);
      const wall = !s.held && onWall(s);
      wallFor = wall ? wallFor + step : 0;
      const it = w.leanFor > 0.4 ? w.leaning?.it : wallFor > 0.4 ? wall : null;
      if (it && !s.held) { s.held = true; wallFor = 0; w.leaning = null; w.leanFor = 0; s.target = { it, id: item(it.k)!.play ?? 'wiggle' }; begin(s); }
    }
  }
  const was = s.player.busy;
  if (s.player.update(step)) { s.me.speed = 0; } else {
    if (was) { pushOut(w, s.boxes); if (s.next) { const n = s.next; s.next = null; if (s.objs.has(n.it)) { goPlay(s, n.it); if (s.target) (s.target as { id: PlayId }).id = n.id; } } }
    g.position.set(w.x, 0, w.z);
    g.rotation.set(0, w.dir, 0, 'YXZ');
  }
  s.me.update(step, t);
  s.fx.update(step);
  s.guests?.update(step, t);
  if (s.pet) follow(s, s.pet, step, t);
  lamps(s);
}
let wallFor = 0;

/** The pet trots along behind, and sits down when you stop. */
function follow(s: Session, p: NonNullable<Session['pet']>, dt: number, t: number) {
  const dx = s.walker.x - p.x, dz = s.walker.z - p.z, far = Math.hypot(dx, dz);
  p.go = far > (p.go ? 0.95 : 1.4);
  if (p.go) {
    const v = Math.min(3, far * 1.6) * dt;
    p.x += (dx / far) * v; p.z += (dz / far) * v;
    pushOut(p, s.boxes, 0.24);
  }
  const want = Math.atan2(dx, dz);
  let turn = want - p.dir;
  while (turn > Math.PI) turn -= Math.PI * 2;
  while (turn < -Math.PI) turn += Math.PI * 2;
  p.dir += turn * Math.min(1, dt * 8);
  p.group.position.set(p.x, 0, p.z);
  p.group.rotation.y = p.dir;
  p.update(dt, t, p.go);
}
function bringPet(s: Session, kind: PetKind) {
  s.pet?.group.removeFromParent();
  s.pet = { ...petBody(kind), x: s.walker.x - 0.9, z: s.walker.z, dir: 0, go: false };
  s.stage.scene.add(s.pet.group);
}

let haloMat: THREE.SpriteMaterial | null = null;
/** A lamp that is on glows, until you leave the house. */
function lamps(s: Session) {
  for (const [it, o] of s.objs) {
    const on = !!o.userData.lit, have = s.halos.get(it);
    if (on === !!have) continue;
    if (!on) { s.lit.delete(it); have!.removeFromParent(); s.halos.delete(it); continue; }
    s.lit.add(it);
    if (!haloMat) {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const g = c.getContext('2d');
      if (g) { const r = g.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, PAL.butter); r.addColorStop(1, 'transparent'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }
      const map = new THREE.CanvasTexture(c);
      map.colorSpace = THREE.SRGBColorSpace;
      haloMat = new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0.75, blending: THREE.AdditiveBlending });
    }
    const all = new THREE.Group();
    const spots = item(it.k)!.wall ? [-0.75, -0.38, 0, 0.38, 0.75].map((x) => new THREE.Vector3(x, -0.1, 0.25)) : [new THREE.Vector3(0, 1.6, 0.1)];
    for (const v of spots) { const sp = new THREE.Sprite(haloMat); sp.position.copy(v); sp.scale.setScalar(spots.length > 1 ? 0.55 : 2.4); all.add(sp); }
    o.add(all);
    s.halos.set(it, all);
  }
}

// ---------------------------------------------------------------- finish

function finish(s: Session) {
  if (s.view) return;
  closePopup(s);
  if (!s.save.rooms.some((r) => r.items.length)) { sfx('pop'); say(s, 'empty', 'plus'); return; }
  select(s, null);
  const res = showTown(s.save, ukDay(new Date()));
  persist(s);
  town.report({ game: 'dream', event: 'room_done', data: { walls: s.save.rooms.map((r) => r.wall), items: res.items } }, s.profile);
  if (res.allRooms) town.report({ game: 'dream', event: 'all_rooms' }, s.profile);
  s.paused = true;
  confetti(s.root, 60);
  tune([0, 4, 7, 12, 7, 12, 16], { step: 0.09, volume: 0.08 });
  addScore({ game: 'dream', board: 'dream-rooms', value: s.save.rooms.filter((r) => r.items.length >= 4).length, lowerIsBetter: false, assist: s.ctx.assist }, s.profile);
  s.ctx.finish({
    // Stars are for doing what a visitor asked. Decorating is just for fun
    coins: res.coins, headline: res.coins ? 'What a lovely home!' : 'Saved! Your house looks lovely.',
    score: { board: 'dream-items', value: res.items, lowerIsBetter: false, label: `${res.items} things` },
  }, { againLabel: 'Keep decorating', onAgain: () => { s.paused = false; } });
}

// ---------------------------------------------------------------- camera and frame

function placeCamera(s: Session) {
  const cam = s.stage.camera;
  const a = cam.aspect || 1.6;
  const k = Math.max(1, 1.45 / a);
  // Walking there is no tray, so it stands back to show the pictures on the wall below the top bar
  const far = k * (1 + 0.14 * s.wide), up = 0.45 * s.wide;
  cam.position.set(4.2 * far, 6.4 * far, 10.2 * far);
  cam.lookAt(0.3 - 0.25 * s.wide, 0.9 - (k - 1) * 0.8 + up, 0);
}

function frame(s: Session, dt: number, t: number) {
  s.t = t;
  s.wide += ((s.deco ? 0 : 1) - s.wide) * (isCalm() ? 1 : Math.min(1, dt * 5));
  placeCamera(s);
  const it = s.selected;
  const hl = s.highlight;
  hl.visible = !!it;
  if (it) {
    const o = s.objs.get(it);
    const def = item(it.k)!;
    if (def.wall) { hl.position.set(it.x, it.y ?? 2.6, -RZ + 0.02); hl.scale.set(def.size[0] + 0.3, 1.1, 0.05); hl.rotation.set(Math.PI / 2, 0, 0); }
    else { hl.position.set(it.x, 0.02, it.z); const r = it.r % 2; hl.scale.set((r ? def.size[1] : def.size[0]) + 0.2, 1, (r ? def.size[0] : def.size[1]) + 0.2); hl.rotation.set(0, 0, 0); }
    (hl.material as THREE.MeshBasicMaterial).opacity = 0.35 + Math.sin(t * 5) * 0.12;
    if (o && !def.wall && !def.flat) o.position.y = s.drag?.moved ? 0.25 : Math.abs(Math.sin(t * 3)) * 0.04;
  }
  for (const o of s.objs.values()) {
    if (o.userData.pop !== undefined) {
      o.userData.pop += dt * 4;
      const p = Math.min(1, o.userData.pop);
      o.scale.setScalar(p < 1 ? 0.3 + p * 0.7 + Math.sin(p * Math.PI) * 0.25 : 1);
      if (p >= 1) delete o.userData.pop;
    }
  }
  for (const l of s.leaving) { l.t += dt * 4; l.o.scale.setScalar(Math.max(0.01, 1 - l.t)); if (l.t >= 1) l.o.removeFromParent(); }
  s.leaving = s.leaving.filter((l) => l.t < 1);
  live(s, dt, t);
  rest(s, dt);
}

// ---------------------------------------------------------------- module

const game: GameModule = {
  start(container, profile, ctx) {
    const root = h('div', { class: 'dream-root' });
    container.append(root);
    const stage = createStage(root, { sky: PAL.cream, fov: 36, shadows: !batterySaver() });
    stage.scene.fog = null;
    stage.renderer.domElement.setAttribute('role', 'img');
    const view = !!ctx.viewOnly;
    stage.renderer.domElement.setAttribute('aria-label', view ? `${profile.name}'s room` : 'Your room');
    const sh = stage.sun.shadow.camera;
    sh.left = -7; sh.right = 7; sh.top = 7; sh.bottom = -7; sh.updateProjectionMatrix();
    stage.sun.position.set(5, 11, 8);
    // A garden outside the room
    const garden = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshStandardMaterial({ color: PAL.grass, roughness: 1 }));
    garden.rotation.x = -Math.PI / 2; garden.position.y = -0.8; garden.receiveShadow = true;
    stage.scene.add(garden);
    const roomGroup = new THREE.Group();
    stage.scene.add(roomGroup);
    const highlight = new THREE.Mesh(rbox(1, 0.04, 1, 0.02), new THREE.MeshBasicMaterial({ color: PAL.yellow, transparent: true, opacity: 0.4, depthWrite: false }));
    // In someone else's house, the visitor's own animal is the one walking about
    const me = profileAvatar((view && activePlayer()) || profile), fx = new Fx();
    me.group.scale.setScalar(BIG);
    const bake = new RoomBake();
    const s: Session = {
      root, profile, ctx, stage, save: loadDream(profile), room: 0, roomGroup, objs: new Map(), selected: null, drag: null, pending: null, paused: false, undo: history(), leaving: [],
      ui: null as unknown as Session['ui'], shell: makeShell(), highlight, offs: [], t: 0, view,
      bake, blobs: batterySaver() ? new Blobs() : null, still: 0, quiet: 0, since: performance.now(),
      deco: false, wide: 1, guests: null, pet: null, me, walker: new Walker(), player: new Player(fx, me.group, 1.5 * BIG), fx, boxes: [], target: null, next: null, held: false, lit: new Set(), halos: new Map(),
    };
    S = s;
    buildUi(s);
    bindPointer(s);
    const wake = () => { s.quiet = 0; s.since = performance.now(); stage.idle(null); };
    for (const e of ['pointerdown', 'pointermove', 'keydown'] as const) { window.addEventListener(e, wake, true); s.offs.push(() => window.removeEventListener(e, wake, true)); }
    // Visitors start in the first room with something in it
    root.classList.add('walk');
    const pad = touchControls(root, [], { onTap: (e) => { if (!s.paused) tapAt(s, e.clientX, e.clientY); } });
    s.offs.push(() => pad());
    if (!view) {
      s.guests = makeGuests({
        root, scene: stage.scene, save: s.save, fx, easy: s.save.mode === 'helper' || ctx.assist,
        room: () => s.room, goRoom: (i) => goRoom(s, i, true),
        busy: () => s.paused || !!s.drag || !!s.pending || s.player.busy || !!s.ui.popup,
        hold: (on) => { s.paused = on; }, tidy: () => decorate(s, false), persist: () => persist(s),
        piece: (k, c) => makePiece(item(k)!, c ?? item(k)!.colour),
        want: (i) => s.ui.tabs.querySelectorAll('button').forEach((b, j) => b.classList.toggle('want', j === i)),
        finish: (r, again) => {
          s.paused = true;
          s.ctx.finish({ stars: r.stars, coins: r.coins, headline: r.headline }, { againLabel: 'Keep playing', onAgain: () => { s.paused = false; again(); } });
        },
        levels: (ls) => { for (const level of ls) town.report({ game: 'dream', event: 'level', data: { level } }, s.profile); },
        pet: (kind) => { s.save.pet = { kind, name: PETS.find((p) => p.kind === kind)!.name }; bringPet(s, kind); },
      });
    }
    goRoom(s, view ? Math.max(0, s.save.rooms.findIndex((r) => r.items.length)) : 0);
    if (s.save.pet) bringPet(s, s.save.pet.kind);
    // Whoever is calling gives you a moment to come in first
    const ring = () => { if (S === s) { if (s.paused || s.drag || s.deco) ctx.timers.after(1.5, ring); else s.guests?.arrive(); } };
    placeCamera(s);
    stage.onFrame((dt, t) => frame(s, dt, t));
    stage.start();
    const pictures = () => makeThumbs(() => S === s, (id, src) => s.ui.tray.querySelector(`[data-k="${id}"]`)?.replaceChildren(h('img', { src, alt: '', draggable: 'false' })));
    if (!ITEMS.some((d) => d.model)) { if (!view) pictures(); } else {
      // The room is up straight away with built-in furniture, and changes to the models once they are in
      void preloadArea('dream').then(() => {
        if (S !== s) return;
        const swap = () => { if (S !== s) return; if (s.drag) { setTimeout(swap, 200); return; } const it = s.selected, going = s.target; buildRoom(s); s.target = going; if (it) select(s, it); };
        swap();
        if (!view) { pictures(); ctx.timers.after(s.save.rooms.some((r) => r.items.length) ? 1.2 : 4, ring); }
      });
    }
    if (view) say(s, s.save.rooms.some((r) => r.items.length) ? 'visitWelcome' : 'visitEmpty', 'home', profile.name, 2600);
    else if (!s.save.rooms.some((r) => r.items.length)) { say(s, 'welcome', 'brush', '', 3000); s.ui.brush.classList.add('look'); }

    (window as unknown as { __dream?: unknown }).__dream = {
      get state() { return { view: s.view, room: s.room, items: s.save.rooms.map((r) => r.items.length), selected: s.selected?.k ?? null, deco: s.deco, x: s.walker.x, z: s.walker.z, playing: s.player.id, target: s.target?.it.k ?? null, walls: s.save.rooms.map((r) => r.wall) }; },
      add: (k: string, x?: number, z?: number) => placeNew(s, k, x === undefined ? undefined : { x, z: z ?? 0 }),
      room: (i: number) => goRoom(s, i),
      paint: (c: string) => { s.save.rooms[s.room].wall = c; buildRoom(s); persist(s); },
      floor: (f: string) => { s.save.rooms[s.room].floor = f; buildRoom(s); persist(s); },
      select: (i: number) => select(s, s.save.rooms[s.room].items[i] ?? null),
      toScreen: (x: number, y: number, z: number) => {
        const v = new THREE.Vector3(x, y, z).project(s.stage.camera);
        const r = s.stage.renderer.domElement.getBoundingClientRect();
        return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height];
      },
      finish: () => finish(s),
      undo: () => undoLast(s),
      get guests() { return s.guests?.state ?? null; },
      rebake: () => { const t = performance.now(); s.bake.build([...s.objs].filter(([it]) => it !== s.selected)); return performance.now() - t; },
      ready: () => s.guests?.ready(),
      decorate: (on: boolean) => decorate(s, on),
      play: (i: number, long = false) => { const it = s.save.rooms[s.room].items[i]; if (it) goPlay(s, it, long); },
      stand: (x: number, z: number) => s.walker.put(x, z, s.boxes),
      memory: () => s.stage.renderer.info.memory.textures,
    };
  },
  stop() {
    const s = S;
    if (!s) return;
    endPending(s);
    s.player.stop();
    persist(s);
    s.guests?.dispose();
    s.offs.forEach((f) => f());
    s.fx.dispose();
    s.bake.dispose();
    s.blobs?.dispose();
    s.stage.dispose();
    s.root.remove();
    S = null;
    delete (window as unknown as { __dream?: unknown }).__dream;
  },
};

export default game;
