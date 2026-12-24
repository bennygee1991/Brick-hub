/**
 * Dream House, re-skinned. A cut-away toy room the child decorates by
 * dragging furniture from the tray: move it, turn it, recolour it, drop it
 * in the toy box, or undo it. Six rooms, wall paints and floors. "Show the town" saves it,
 * and the house's windows in town take on the rooms' colours.
 *
 * Visiting the other child's house opens it look-only (ctx.viewOnly): the
 * rooms can be walked through, but nothing can be moved and nothing is saved.
 */
import * as THREE from 'three';
import { pickRay } from '../../core/bake';
import { sfx, tune } from '../../core/audio';
import { createStage, type Stage } from '../../core/engine';
import type { GameContext, GameModule } from '../../core/game';
import { addScore } from '../../core/rewards';
import { speak } from '../../core/speak';
import { PAL } from '../../core/palette';
import { commit } from '../../core/state';
import { town } from '../../core/town';
import type { Profile } from '../../core/types';
import { mat, put, rbox } from '../../hub/toy';
import { button, confetti, h, htmlEl, iconEl, toast } from '../../ui/dom';
import { avatarIcon } from '../../ui/avatarIcon';
import { starPop } from '../../ui/celebrate';
import type { IconName } from '../../ui/icons';
import { COLOURS, FLOOR_ICON, FLOORS, item, ITEMS, type ItemDef, PAINT_ICON, PAINTS, ROOM_ICONS, ROOM_THINGS, ROOMS, ROTATE_ICON, UNDO_ICON, RX, RZ, WALL_H } from './catalog';
import { addItem, clampItem, freeSpot, loadDream, MAX_ITEMS, removeItem, rotateItem, showTown, storeDream, type DreamSave, type Placed } from './house';
import { HOLD, trayGesture } from './gesture';
import { history, type History } from './history';
import { line, type LineId } from './lines';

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
  ui: { tabs: HTMLElement; tray: HTMLElement; sel: HTMLElement; box: HTMLElement; undo: HTMLButtonElement; popup: HTMLElement | null; count: HTMLElement };
  shell: Shell;
  highlight: THREE.Mesh; offs: (() => void)[]; t: number;
  /** Someone else's house: look, don't touch. */
  view: boolean;
}

let S: Session | null = null;

// ---------------------------------------------------------------- pictures of the furniture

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
    const g = def.build(COLOURS[def.colour]);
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
  const white = (rough: number) => mat(PAL.white, rough);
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
  const r = s.save.rooms[s.room];
  s.roomGroup.clear();
  s.objs.clear();
  s.leaving = [];
  dressShell(s.shell, r.wall, r.floor, s.room % 3);
  for (const it of r.items) addObj(s, it);
  s.roomGroup.add(s.shell.group, s.highlight);
  s.ui.count.textContent = `${r.items.length}`;
}

function addObj(s: Session, it: Placed): THREE.Object3D {
  const def = item(it.k)!;
  const o = def.build(COLOURS[it.c] ?? COLOURS[def.colour]);
  o.traverse((c) => (c.userData.placed = it));
  s.roomGroup.add(o);
  s.objs.set(it, o);
  poseObj(s, it);
  return o;
}

function poseObj(s: Session, it: Placed) {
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

function persist(s: Session) { if (s.view) return; storeDream(s.profile, s.save); commit(); }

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
  let hinted = 0;
  const down = (e: PointerEvent) => {
    if (s.view) {
      // Someone else's: admire it. It wiggles and sparkles, with a kind word now and then
      const it = pickItem(s, e.clientX, e.clientY), o = it && s.objs.get(it);
      if (!o) return;
      o.userData.wiggle = 0;
      sfx('sparkle');
      const r = s.root.getBoundingClientRect();
      starPop(s.root, e.clientX - r.left, e.clientY - r.top);
      if (performance.now() - hinted > 6000) { hinted = performance.now(); say(s, 'visitTap', 'star', s.profile.name); }
      return;
    }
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
    if (s.view) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); goRoom(s, (s.room + (e.key === 'ArrowLeft' ? ROOMS.length - 1 : 1)) % ROOMS.length); }
      return;
    }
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
  const done = h('button', { class: 'btn green dream-done', type: 'button', 'aria-label': 'Show the town' }, iconEl('tick'));
  done.addEventListener('click', () => { sfx('tap'); finish(s); });
  const count = h('span', {}, '0');
  if (s.view) {
    // Whose house this is: their face and name, and no tools
    const face = htmlEl(avatarIcon(s.profile.animal, s.profile.colour));
    const who = h('div', { class: 'dream-visit', role: 'status' }, face, h('b', {}, `${s.profile.name}'s House`));
    s.root.append(h('div', { class: 'topbar dream-bar' }, home, tabs, h('div', { class: 'spacer' }), who));
  } else s.root.append(h('div', { class: 'topbar dream-bar' }, home, tabs, h('div', { class: 'spacer' }), undo, paint, floor, done));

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
  s.ui = { tabs, tray, sel, box, undo, popup: null, count };
}

// ---------------------------------------------------------------- finish

function finish(s: Session) {
  if (s.view) return;
  closePopup(s);
  if (!s.save.rooms.some((r) => r.items.length)) { sfx('pop'); say(s, 'empty', 'plus'); return; }
  select(s, null);
  const res = showTown(s.save);
  persist(s);
  town.report({ game: 'dream', event: 'room_done', data: { walls: s.save.rooms.map((r) => r.wall), items: res.items } }, s.profile);
  if (res.allRooms) town.report({ game: 'dream', event: 'all_rooms' }, s.profile);
  s.paused = true;
  confetti(s.root, 60);
  tune([0, 4, 7, 12, 7, 12, 16], { step: 0.09, volume: 0.08 });
  addScore({ game: 'dream', board: 'dream-rooms', value: s.save.rooms.filter((r) => r.items.length >= 4).length, lowerIsBetter: false, assist: s.ctx.assist }, s.profile);
  s.ctx.finish({
    coins: res.coins, stars: res.stars, headline: 'What a lovely home!',
    score: { board: 'dream-items', value: res.items, lowerIsBetter: false, label: `${res.items} things` },
  }, { againLabel: 'Keep decorating', onAgain: () => { s.paused = false; } });
}

// ---------------------------------------------------------------- camera and frame

function placeCamera(s: Session) {
  const cam = s.stage.camera;
  const a = cam.aspect || 1.6;
  const k = Math.max(1, 1.45 / a);
  cam.position.set(4.2 * k, 6.4 * k, 10.2 * k);
  cam.lookAt(0.3, 0.9 - (k - 1) * 0.8, 0);
}

function frame(s: Session, dt: number, t: number) {
  s.t = t;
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
    if (o.userData.wiggle !== undefined) {
      o.userData.wiggle += dt / 0.4;
      const w = Math.min(1, o.userData.wiggle);
      o.rotation.z = Math.sin(w * Math.PI * 4) * 0.12 * (1 - w);
      if (w >= 1) { o.rotation.z = 0; delete o.userData.wiggle; }
    }
  }
  for (const l of s.leaving) { l.t += dt * 4; l.o.scale.setScalar(Math.max(0.01, 1 - l.t)); if (l.t >= 1) l.o.removeFromParent(); }
  s.leaving = s.leaving.filter((l) => l.t < 1);
}

// ---------------------------------------------------------------- module

const game: GameModule = {
  start(container, profile, ctx) {
    const root = h('div', { class: 'dream-root' });
    container.append(root);
    const stage = createStage(root, { sky: PAL.cream, fov: 36 });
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
    const s: Session = {
      root, profile, ctx, stage, save: loadDream(profile), room: 0, roomGroup, objs: new Map(), selected: null, drag: null, pending: null, paused: false, undo: history(), leaving: [],
      ui: null as unknown as Session['ui'], shell: makeShell(), highlight, offs: [], t: 0, view,
    };
    S = s;
    buildUi(s);
    bindPointer(s);
    // Visitors start in the first room with something in it
    goRoom(s, view ? Math.max(0, s.save.rooms.findIndex((r) => r.items.length)) : 0);
    placeCamera(s);
    stage.onFrame((dt, t) => frame(s, dt, t));
    stage.start();
    if (!view) makeThumbs(() => S === s, (id, src) => s.ui.tray.querySelector(`[data-k="${id}"]`)?.replaceChildren(h('img', { src, alt: '', draggable: 'false' })));
    if (view) say(s, s.save.rooms.some((r) => r.items.length) ? 'visitWelcome' : 'visitEmpty', 'home', profile.name, 2600);
    else if (!s.save.shown) say(s, 'welcome', 'home', '', 2600);

    (window as unknown as { __dream?: unknown }).__dream = {
      get state() { return { view: s.view, room: s.room, items: s.save.rooms.map((r) => r.items.length), selected: s.selected?.k ?? null, walls: s.save.rooms.map((r) => r.wall) }; },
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
      memory: () => s.stage.renderer.info.memory.textures,
    };
  },
  stop() {
    const s = S;
    if (!s) return;
    endPending(s);
    persist(s);
    s.offs.forEach((f) => f());
    s.stage.dispose();
    s.root.remove();
    S = null;
    delete (window as unknown as { __dream?: unknown }).__dream;
  },
};

export default game;
