/**
 * One tower room: a doll's-house box seen from above with the front wall cut
 * low, a themed floor and walls, furniture from a hand-made layout, and up to
 * four doors. Also the room's simple 2D collision.
 */
import * as THREE from 'three';
import { freeOwn, mat, put, rbox } from '../../hub/toy';
import * as art from './art';
import { glowSprite, prop, type PropKind } from './models';
import { sfx } from '../../core/audio';
import { PAL } from '../../core/palette';
import type { Dir, FloorId } from './rules';

/** A shade part way between two palette colours. */
const soft = (a: string, b: string, k: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;

export const ROOM = { hw: 9.6, hd: 6.2, wall: 3.2, door: 1.5 };

export type Theme = FloorId | 'camp' | 'top';

export interface Solid { kind: 'box' | 'circle'; x: number; z: number; hx: number; hz: number; r: number }

export interface BuiltRoom {
  group: THREE.Group;
  solids: Solid[];
  doors: Partial<Record<Dir, boolean>>;
  /** Where a door is (just inside the room). */
  doorAt(d: Dir): THREE.Vector3;
  setOpen(open: boolean): void;
  /** Gold glow on the door that leads on (assist). */
  setHint(d: Dir | null): void;
  /** How warm it is, 0 to 1: the wall candles light when the room is clear. */
  warm(): number;
  update(dt: number, t: number): void;
  /** Gives back the memory of everything made just for this room. */
  dispose(): void;
  extras: Record<string, THREE.Object3D>;
}

// ---------------------------------------------------------------- textures

const texCache = new Map<string, THREE.Texture>();
function canvasTex(key: string, w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, repeat: [number, number]): THREE.Texture {
  // One picture per kind of floor and wall, kept for the next room (each always repeats the same amount)
  let t = texCache.get(key);
  if (!t) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d')!);
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
    t.userData.shared = true;
    texCache.set(key, t);
  }
  return t;
}

type Pen = CanvasRenderingContext2D;
const shade = 'rgba(35, 50, 74, .16)';
/** Long boards with their ends staggered. */
const boards = (a: string, b: string) => (x: Pen) => {
  for (let i = 0; i < 8; i++) {
    x.fillStyle = i % 2 ? a : b; x.fillRect(0, i * 32, 256, 32);
    x.fillStyle = shade; x.fillRect(0, i * 32 + 30, 256, 2);
    x.fillRect(((i * 97) % 200) + 20, i * 32, 2, 32);
  }
};
/** A five-pointed star. */
const star = (x: Pen, px: number, py: number, big: number) => { x.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, r = k % 2 ? big * 0.42 : big; x.lineTo(px + Math.cos(a) * r, py + Math.sin(a) * r); } x.fill(); };

/** Floors: flagstones, honey boards, mossy terracotta tiles, brown boards and roof tiles (colours from the pack's floor table). */
function floorTex(theme: Theme): THREE.Texture {
  if (theme === 'cellar' || theme === 'camp') {
    return canvasTex('flag', 256, 256, (x) => {
      x.fillStyle = PAL.stone; x.fillRect(0, 0, 256, 256);
      const cols = [PAL.sand, soft(PAL.peach, PAL.sand, 0.45), PAL.sand, soft(PAL.stone, PAL.sand, 0.55)];
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
        x.fillStyle = cols[(r * 3 + c) % 4];
        const o = r % 2 ? 32 : 0;
        x.beginPath(); x.roundRect(((c * 64 + o) % 256) + 3, r * 64 + 3, 58, 58, 12); x.fill();
        if (o) { x.beginPath(); x.roundRect(-29, r * 64 + 3, 58, 58, 12); x.fill(); }
      }
    }, [5, 3.2]);
  }
  if (theme === 'greenhouse') {
    return canvasTex('terracotta', 128, 128, (x) => {
      x.fillStyle = PAL.grass; x.fillRect(0, 0, 128, 128);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { x.fillStyle = (r + c) % 2 ? PAL.brick : soft(PAL.brick, PAL.peach, 0.3); x.beginPath(); x.roundRect(c * 32 + 2, r * 32 + 2, 28, 28, 5); x.fill(); }
    }, [6, 4]);
  }
  if (theme === 'top') {
    return canvasTex('roof', 128, 128, (x) => {
      x.fillStyle = PAL.plum; x.fillRect(0, 0, 128, 128);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { x.fillStyle = soft(PAL.plum, PAL.purple, (r + c) % 2 ? 0.5 : 0.25); x.beginPath(); x.arc(c * 32 + (r % 2) * 16 + 16, r * 32 + 32, 18, Math.PI, 0); x.fill(); }
    }, [6, 4]);
  }
  if (theme === 'library') return canvasTex('planksL', 256, 256, boards(PAL.oak, soft(PAL.oak, PAL.wood, 0.25)), [3, 2.2]);
  return canvasTex('planksC', 256, 256, boards(PAL.wood, soft(PAL.wood, PAL.oak, 0.25)), [3, 2.2]);
}

/** Walls: brick, striped paper with stars, glass panes in white frames, and the Clock Loft's golden boards. */
function wallTex(theme: Theme): THREE.Texture {
  if (theme === 'cellar' || theme === 'camp') {
    return canvasTex('brick', 256, 128, (x) => {
      x.fillStyle = PAL.brick_dark; x.fillRect(0, 0, 256, 128);
      const cols = [PAL.brick, soft(PAL.brick, PAL.peach, 0.25), soft(PAL.brick, PAL.brick_dark, 0.35)];
      for (let r = 0; r < 4; r++) for (let c = -1; c < 5; c++) { x.fillStyle = cols[(r + c + 3) % 3]; x.beginPath(); x.roundRect(c * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28, 8); x.fill(); }
    }, [5, 1.6]);
  }
  if (theme === 'library') {
    return canvasTex('paper', 128, 128, (x) => {
      x.fillStyle = PAL.blue; x.fillRect(0, 0, 128, 128);
      x.fillStyle = soft(PAL.blue, PAL.sky, 0.55); for (let i = 0; i < 4; i++) x.fillRect(i * 32, 0, 16, 128);
      x.fillStyle = PAL.butter;
      for (const [px, py] of [[24, 30], [88, 80], [56, 110], [104, 20]]) star(x, px, py, 6);
    }, [8, 2]);
  }
  if (theme === 'greenhouse') {
    return canvasTex('glass', 128, 128, (x) => {
      x.fillStyle = PAL.white; x.fillRect(0, 0, 128, 128);
      for (let c = 0; c < 2; c++) for (let r = 0; r < 2; r++) {
        const g = x.createLinearGradient(0, r * 64, 0, r * 64 + 60);
        g.addColorStop(0, PAL.glass); g.addColorStop(1, PAL.mint);
        x.fillStyle = g; x.fillRect(c * 64 + 4, r * 64 + 4, 56, 56);
        x.fillStyle = PAL.leaf; x.globalAlpha = 0.5;
        for (let k = 0; k < 3; k++) { x.beginPath(); x.ellipse(c * 64 + 14 + k * 16, r * 64 + 50 - (k % 2) * 10, 9, 4, -0.6 + k * 0.5, 0, Math.PI * 2); x.fill(); }
        x.fillStyle = PAL.white; x.fillRect(c * 64 + 10, r * 64 + 8, 4, 30);
        x.globalAlpha = 1;
      }
    }, [8, 1.6]);
  }
  if (theme === 'top') return canvasTex('night', 64, 64, (x) => { x.fillStyle = PAL.night; x.fillRect(0, 0, 64, 64); }, [1, 1]);
  return canvasTex('loftwall', 128, 128, (x) => {
    for (let i = 0; i < 8; i++) { x.fillStyle = soft(PAL.oak, PAL.orange, i % 2 ? 0.3 : 0.15); x.fillRect(i * 16, 0, 16, 128); x.fillStyle = shade; x.fillRect(i * 16 + 14, 0, 2, 128); }
  }, [8, 1.5]);
}

let nightSky: THREE.Texture | null = null;
/** What is behind every room: night at the top, fading to plum. Never black. */
export function skyBehind(): THREE.Texture {
  if (nightSky) return nightSky;
  const c = document.createElement('canvas'); c.width = 4; c.height = 128;
  const x = c.getContext('2d')!, g = x.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, PAL.night); g.addColorStop(1, PAL.plum);
  x.fillStyle = g; x.fillRect(0, 0, 4, 128);
  nightSky = new THREE.CanvasTexture(c);
  nightSky.colorSpace = THREE.SRGBColorSpace;
  return nightSky;
}

// ---------------------------------------------------------------- layouts

type Place = [PropKind, number, number, number?];
/** Eight hand-made furniture layouts for each floor. Paths from each door to the middle stay clear. */
const LAYOUTS: Record<Exclude<FloorId, 'attic' | 'roof'>, Place[][]> = {
  cellar: [
    [['barrel', -7.6, -4.6], ['barrel', -6.3, -4.9], ['jar', -8.2, -3.2], ['crate', 7.4, 4.2], ['sack', 6, 4.6], ['rug', 0, 0.5]],
    [['crate', -4.2, -2.6], ['crate', 4.2, 2.6], ['barrel', -4.2, 2.6], ['barrel', 4.2, -2.6], ['jar', 7.8, -4.8], ['jar', -7.8, 4.8]],
    [['barrel', -7.8, 4.6], ['barrel', 7.8, 4.6], ['barrel', -7.8, -4.6], ['barrel', 7.8, -4.6], ['sack', 0, -4.8], ['rug', 0, 0.8]],
    [['crate', -2.8, -1], ['crate', -2.8, 0.15], ['jar', 3.6, 3.6], ['jar', 4.4, 3.2], ['sack', 6.8, -3.8], ['barrel', -7.2, 4.4]],
    [['barrel', -5.5, 0], ['barrel', 5.5, 0], ['jar', -8.3, -5], ['jar', -7.6, -5.2], ['crate', 7.8, -4.6], ['lamp', -8.4, 4.8]],
    [['sack', -6.5, -3.5], ['sack', -5.4, -4.2], ['crate', 6.2, -3.2], ['barrel', 3.2, 3.8], ['barrel', -3.2, 3.8], ['rug', 0, 0]],
    [['crate', 0, -4.8], ['crate', -1.2, -4.8], ['barrel', -6.6, 2.4], ['jar', 6.4, 2.8], ['jar', 7, 3.4], ['lamp', 8.4, -4.6]],
    [['barrel', -3.6, -1.6], ['sack', 3.6, 1.6], ['crate', -7.6, -4.6], ['crate', 7.6, 4.6], ['jar', 0, 4.6], ['rug', 0, 0.2]],
  ],
  library: [
    [['shelf', -6, -5.6], ['shelf', 6, -5.6], ['books', -3.6, 2.4], ['books', 4.4, -1.6], ['rug', 0, 0.6], ['globe', 7.6, 4.2]],
    [['shelf', -6.4, -5.6], ['ladder', -3.9, -5.5], ['books', 0, 0], ['books', -5.6, 3.2], ['books', 5.6, 3.2], ['lamp', 8.4, -4.6]],
    [['globe', -4.6, -2.4], ['globe', 4.6, 2.4], ['shelf', 6.4, -5.6], ['books', -7.8, 4.6], ['rug', 0, 0.2]],
    [['books', -3, -3], ['books', 3, -3], ['books', -3, 3], ['books', 3, 3], ['shelf', 0, -5.6], ['lamp', -8.4, 4.6]],
    [['shelf', -6, -5.6], ['ladder', 6, -5.5], ['globe', -7.6, 4], ['books', 2.6, 1.2], ['rug', -1.5, 0.4]],
    [['books', -6, 0], ['books', 6, 0], ['shelf', -5, -5.6], ['shelf', 5, -5.6], ['lamp', 8.4, 4.6]],
    [['shelf', 0, -5.6], ['ladder', 2.6, -5.5], ['globe', -6.6, 2.6], ['books', 6.4, 2.6], ['books', -3.4, -1.2], ['rug', 1, 1]],
    [['globe', 0, -4.6], ['books', -5.2, -3.4], ['books', 5.2, -3.4], ['books', -5.2, 3.4], ['books', 5.2, 3.4], ['lamp', -8.4, -4.6]],
  ],
  greenhouse: [
    [['bench', -6.2, -5.2], ['plant', 7.6, -4.6], ['flowerpot', -3.4, 2.6], ['flowerpot', 3.8, -1.8], ['can', 7.4, 4.4], ['rug', 0, 0.6]],
    [['plant', -4.4, -2.4], ['plant', 4.4, 2.4], ['flowerpot', -7.8, 4.6], ['flowerpot', 7.8, -4.8], ['bench', 5.8, -5.2]],
    [['bench', -5.6, -5.2], ['bench', 5.6, -5.2], ['plant', -3.4, 2.4], ['can', -7.6, 4.4], ['lamp', 8.4, 4.6]],
    [['flowerpot', -3, -3], ['flowerpot', 3, -3], ['flowerpot', -3, 3], ['flowerpot', 3, 3], ['plant', -7.6, -4.6], ['plant', 7.6, 4.4]],
    [['plant', -6.5, 0], ['plant', 6.5, 0], ['bench', 0, -5.2], ['can', -2.4, 3.6], ['rug', 0, 0.4]],
    [['bench', -6, -5.2], ['flowerpot', -2.2, -0.6], ['flowerpot', -1.4, -1.2], ['plant', 4.8, 2.6], ['sack', 7.8, -4.6], ['lamp', -8.4, 4.6]],
    [['plant', -3.6, -3.4], ['plant', 3.6, 3.4], ['flowerpot', 7.6, -4.8], ['flowerpot', -7.6, 4.8], ['can', 0, -5]],
    [['bench', 6, -5.2], ['plant', -6.8, -4.4], ['flowerpot', 0, 2.8], ['sack', -7.8, 4.4], ['rug', 1, -0.4]],
  ],
  loft: [
    [['gearbig', -6.5, -5.4], ['cog', 4.4, 2.4], ['clock', 7.8, -5.2], ['bell', 0, -5.6], ['crate', -7.6, 4.4]],
    [['cog', -4, -1.5], ['cog', 4, 1.5], ['clock', -7.8, -5.2], ['gearbig', 6.4, -5.4], ['lamp', 8.4, 4.6]],
    [['clock', -4.6, -5.2], ['clock', 4.6, -5.2], ['crate', -3, 2.8], ['crate', 3, -0.8], ['cog', -6.5, 3.6]],
    [['gearbig', 0, -5.4], ['crate', -6.8, -1.5], ['crate', 6.8, 1.5], ['cog', 0, 2.6], ['lamp', -8.4, 4.6]],
    [['bell', -6, -5.6], ['bell', 6, -5.6], ['cog', -3.2, 0.5], ['cog', 3.2, 0.5], ['clock', 0, -5.2]],
    [['gearbig', -7, -5.4], ['gearbig', 7, -5.4], ['crate', -2.5, 3.2], ['crate', 2.5, 3.2], ['rug', 0, -0.6]],
    [['clock', 0, -5.2], ['cog', -5.6, -1.4], ['cog', 5.6, 1.4], ['bell', -6.4, -5.6], ['crate', 7.4, -4.4], ['lamp', -8.4, 4.6]],
    [['gearbig', 4, -5.4], ['clock', -6, -5.2], ['cog', -2.8, 2.4], ['crate', 6.6, 3], ['crate', -7.4, 0.6]],
  ],
};

const SOLID: Partial<Record<PropKind, { r?: number; hx?: number; hz?: number }>> = {
  barrel: { r: 0.68 }, jar: { r: 0.36 }, crate: { hx: 0.6, hz: 0.6 }, sack: { r: 0.55 }, shelf: { hx: 1.25, hz: 0.38 },
  books: { r: 0.5 }, globe: { r: 0.48 }, gearbig: { hx: 1.5, hz: 0.45 }, clock: { hx: 0.55, hz: 0.38 }, bell: { hx: 0.85, hz: 0.2 },
  lamp: { r: 0.32 }, plant: { r: 0.62 }, flowerpot: { r: 0.42 }, bench: { hx: 1.4, hz: 0.45 }, can: { r: 0.35 }, chest: { hx: 0.7, hz: 0.48 }, kettle: { hx: 0.75, hz: 0.55 }, anvil: { hx: 0.65, hz: 0.3 }, pedestal: { r: 0.72 },
};

// ---------------------------------------------------------------- building

export function buildRoom(theme: Theme, layout: number | Place[], mirror: boolean, doors: Partial<Record<Dir, boolean>>): BuiltRoom {
  const g = new THREE.Group();
  const { hw, hd, wall, door } = ROOM;
  const solids: Solid[] = [];
  const extras: Record<string, THREE.Object3D> = {};
  const updates: ((dt: number, t: number) => void)[] = [];

  // The whole room from Blender, or the same built here: a floor slab with a thick base, like a doll's-house room
  const shell = theme === 'top' ? null : art.shell(theme, doors);
  if (shell) g.add(shell);
  if (!shell) {
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex(theme), roughness: 0.85 });
  const fl = put(g, new THREE.BoxGeometry(hw * 2 + 0.8, 0.5, hd * 2 + 0.8), floorMat, 0, -0.25, 0, false);
  fl.receiveShadow = true;
  put(g, rbox(hw * 2 + 1.4, 0.9, hd * 2 + 1.4, 0.3), mat(theme === 'top' ? '#5B3FA8' : '#A86B3C', 0.7), 0, -0.75, 0, false);
  }

  const wallMat = shell ? null : new THREE.MeshStandardMaterial({ map: wallTex(theme), roughness: 0.9 });
  const trim = mat(theme === 'library' ? '#2F3B52' : theme === 'loft' ? '#A86B3C' : theme === 'greenhouse' ? '#FFF8EC' : '#A86B3C', 0.6);
  const wallPiece = (x: number, z: number, w: number, h: number, d: number) => {
    const m = put(g, new THREE.BoxGeometry(w, h, d), wallMat!, x, h / 2, z, false);
    m.receiveShadow = true;
    put(g, rbox(w + 0.1, 0.22, d + 0.12, 0.06), trim, x, h + 0.05, z, false);
    return m;
  };
  if (shell) { /* its walls came with it */ } else if (theme !== 'top') {
    // Back wall (north) with a door gap
    const backH = wall;
    if (doors.n) { const seg = hw - door; wallPiece(-hw + seg / 2 - 0.2, -hd - 0.3, seg + 0.4, backH, 0.6); wallPiece(hw - seg / 2 + 0.2, -hd - 0.3, seg + 0.4, backH, 0.6); wallPiece(0, -hd - 0.3, door * 2, 0.8, 0.6).position.y = backH - 0.4; }
    else wallPiece(0, -hd - 0.3, hw * 2 + 1.2, backH, 0.6);
    // Side walls step down towards the front so we can see in
    for (const s of [-1, 1] as const) {
      const d: Dir = s < 0 ? 'w' : 'e';
      const x = s * (hw + 0.3);
      const h = 1.6;
      if (doors[d]) { const seg = hd - door; wallPiece(x, -hd + seg / 2, 0.6, h, seg); wallPiece(x, hd - seg / 2, 0.6, h, seg); }
      else wallPiece(x, 0, 0.6, h, hd * 2);
    }
    // Low front skirting
    if (doors.s) { const seg = hw - door; wallPiece(-hw + seg / 2, hd + 0.3, seg, 0.45, 0.6); wallPiece(hw - seg / 2, hd + 0.3, seg, 0.45, 0.6); }
    else wallPiece(0, hd + 0.3, hw * 2, 0.45, 0.6);
  } else {
    // The roof top: a low parapet and the night sky
    for (const [x, z, w, d] of [[0, -hd - 0.3, hw * 2 + 1.2, 0.6], [0, hd + 0.3, hw * 2 + 1.2, 0.6], [-hw - 0.3, 0, 0.6, hd * 2], [hw + 0.3, 0, 0.6, hd * 2]] as const) put(g, rbox(w, 0.7, d, 0.1), mat('#5B3FA8', 0.7), x, 0.35, z, false);
  }

  // Doors: a warm archway, closed by Shuffle's glowing paper screen until the room is clear
  const screens: ((shut: number) => void)[] = [];
  const hints: Partial<Record<Dir, THREE.Object3D>> = {};
  const screenMat = new THREE.MeshStandardMaterial({ color: '#FFF1A8', emissive: '#F5A524', emissiveIntensity: 0.6, transparent: true, opacity: 0.85, roughness: 0.9 });
  const doorPos = (d: Dir): [number, number, number] => d === 'n' ? [0, -hd - 0.3, 0] : d === 's' ? [0, hd + 0.3, Math.PI] : d === 'e' ? [hw + 0.3, 0, -Math.PI / 2] : [-hw - 0.3, 0, Math.PI / 2];
  for (const d of Object.keys(doors) as Dir[]) {
    if (!doors[d]) continue;
    const [x, z, ry] = doorPos(d);
    const arch = new THREE.Group(); arch.position.set(x, 0, z); arch.rotation.y = ry; g.add(arch);
    const h = d === 'n' ? wall - 0.8 : d === 's' ? 0.45 : 1.6;
    if (!shell) for (const s of [-1, 1]) put(arch, rbox(0.3, h + 0.3, 0.75, 0.08), trim, s * (door + 0.05), (h + 0.3) / 2, 0);
    // Dark doorway with a warm glow beyond
    if (d === 'n' && !shell) put(arch, new THREE.PlaneGeometry(door * 2, h), new THREE.MeshBasicMaterial({ color: '#2B2F6B' }), 0, h / 2, -0.25, false);
    const paper = art.paperDoor(door * 2, Math.max(1.2, h));
    if (paper) { arch.add(paper.group); screens.push((k) => paper.fold(k)); }
    else {
    const scr = put(arch, rbox(door * 2, Math.max(1.2, h), 0.1, 0.04), screenMat, 0, Math.max(1.2, h) / 2, 0, false);
    for (let i = -2; i <= 2; i++) put(scr, rbox(0.04, Math.max(1.2, h), 0.12, 0.01), mat('#D9A066', 0.6), i * door * 0.4, 0, 0, false);
    screens.push((k) => {
      const step = Math.ceil(k * 4 - 1e-6) / 4;
      scr.scale.x = Math.max(0.02, step);
      scr.position.x = -(1 - step) * door;
      scr.rotation.y = step > 0 && step < 1 ? (step * 4) % 2 ? 0.12 : -0.12 : 0;
      scr.visible = step > 0;
    });
    }
    // Assist hint: a gold arrow on the floor pointing out of the door
    const hint = new THREE.Group();
    const sh = new THREE.Shape(); sh.moveTo(0, 0.9); sh.lineTo(0.8, 0); sh.lineTo(0.35, 0); sh.lineTo(0.35, -0.7); sh.lineTo(-0.35, -0.7); sh.lineTo(-0.35, 0); sh.lineTo(-0.8, 0); sh.closePath();
    const hg = new THREE.ShapeGeometry(sh); hg.rotateX(-Math.PI / 2);
    const hm = new THREE.Mesh(hg, new THREE.MeshBasicMaterial({ color: '#FFD84D', transparent: true, opacity: 0.85, depthWrite: false }));
    hm.rotation.y = Math.PI; hm.position.y = 0.06;
    hint.add(hm);
    const ip = insideOf(d); hint.position.set(ip.x, 0, ip.z); hint.rotation.y = ry; hint.visible = false;
    g.add(hint);
    hints[d] = hint;
  }
  // Walls as solids (door gaps are handled by the bounds check)
  function insideOf(d: Dir) {
    return d === 'n' ? new THREE.Vector3(0, 0, -hd + 0.9) : d === 's' ? new THREE.Vector3(0, 0, hd - 0.9) : d === 'e' ? new THREE.Vector3(hw - 0.9, 0, 0) : new THREE.Vector3(-hw + 0.9, 0, 0);
  }

  // Furniture
  const places: Place[] = Array.isArray(layout) ? layout : theme === 'cellar' || theme === 'library' || theme === 'greenhouse' || theme === 'loft' ? LAYOUTS[theme][layout % LAYOUTS[theme].length] : [];
  // Never let furniture stand in an open doorway (the hand-made layouts don't know which doors a room has)
  const inDoorway = (x: number, z: number) =>
    (doors.n && Math.abs(x) < door + 1.4 && z < -hd + 2.4) || (doors.s && Math.abs(x) < door + 1.4 && z > hd - 2.4) ||
    (doors.w && Math.abs(z) < door + 1.4 && x < -hw + 2.4) || (doors.e && Math.abs(z) < door + 1.4 && x > hw - 2.4);
  for (const [kind, px, pz, rot] of places) {
    const x = mirror ? -px : px;
    if (kind !== 'rug' && inDoorway(x, pz)) continue;
    const p = prop(kind, theme);
    p.position.set(x, 0, pz);
    if (rot) p.rotation.y = rot;
    p.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    g.add(p);
    const spin = p.getObjectByName('spin');
    if (spin) updates.push((dt) => (spin.rotation[spin.userData.flat ? 'y' : 'z'] += dt * 0.4));
    const hand = p.getObjectByName('hand');
    if (hand) updates.push((_dt, t) => (hand.rotation.z = -t));
    const s = SOLID[kind];
    if (s) solids.push(s.r ? { kind: 'circle', x, z: pz, hx: 0, hz: 0, r: s.r } : { kind: 'box', x, z: pz, hx: rot ? s.hz! : s.hx!, hz: rot ? s.hx! : s.hz!, r: 0 });
    extras[kind] = p;
  }

  // Wall candles, unlit until the room is clear, for warm pools of light
  let warm = 1;
  if (theme !== 'top') {
    for (const x of [-hw * 0.55, hw * 0.55]) {
      const sconce = new THREE.Group(); sconce.position.set(x, 2.2, -hd + 0.05); g.add(sconce);
      const candle = art.sconce();
      if (candle) { sconce.add(candle.group); updates.push((_dt, t) => candle.light(warm * (1 + Math.sin(t * 11 + x) * 0.07))); }
      else {
        put(sconce, rbox(0.3, 0.08, 0.3, 0.03), mat('#2F3B52', 0.5), 0, 0, 0.12, false);
        put(sconce, rbox(0.14, 0.32, 0.14, 0.05), mat('#FFF8EC', 0.5), 0, 0.2, 0.12, false);
      }
      const fl2 = glowSprite('#F5A524', 1.8, 0.75); fl2.position.set(0, 0.5, 0.15); sconce.add(fl2);
      const pool = glowSprite('#F5A524', 7, 0); pool.position.set(0, 0.2, 0.3); sconce.add(pool);
      updates.push((_dt, t) => { fl2.material.opacity = warm * (0.65 + Math.sin(t * 9 + x) * 0.12); pool.material.opacity = warm * 0.32; });
    }
  }

  let open = false, first = true;
  // How far shut each paper screen is: it folds up like a fan, in four flicks
  let shut = 1;
  return {
    group: g, solids, doors, extras,
    doorAt: (d) => insideOf(d),
    setOpen(o) {
      if (first) { shut = o ? 0 : 1; warm = o ? 1 : 0; } else if (o && !open && screens.length) sfx('rustle');
      open = o; first = false;
    },
    warm: () => warm,
    dispose() { freeOwn(g); },
    setHint(d) { for (const k of Object.keys(hints) as Dir[]) hints[k]!.visible = k === d; },
    update(dt, t) {
      for (const u of updates) u(dt, t);
      shut = open ? Math.max(0, shut - dt * 3) : Math.min(1, shut + dt * 3);
      warm = open ? Math.min(1, warm + dt * 1.2) : Math.max(0, warm - dt);
      for (const s of screens) s(shut);
      screenMat.emissiveIntensity = 0.5 + Math.sin(t * 3) * 0.15;
      for (const h of Object.values(hints)) if (h?.visible) h.children[0].position.z = Math.sin(t * 5) * 0.2;
    },
  };
}

/**
 * Keeps a circle inside the room and out of furniture. Returns the door it
 * walked out of, if the doors are open and it went through one.
 */
export function collideRoom(p: THREE.Vector3, r: number, room: BuiltRoom, open: boolean): Dir | null {
  const { hw, hd, door } = ROOM;
  for (const s of room.solids) {
    if (s.kind === 'circle') {
      const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), min = r + s.r;
      if (d < min && d > 1e-5) { p.x = s.x + (dx / d) * min; p.z = s.z + (dz / d) * min; }
    } else {
      const cx = Math.max(s.x - s.hx, Math.min(p.x, s.x + s.hx)), cz = Math.max(s.z - s.hz, Math.min(p.z, s.z + s.hz));
      const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
      if (d < r) {
        if (d > 1e-5) { p.x = cx + (dx / d) * r; p.z = cz + (dz / d) * r; }
        else { // inside the box: push out the short way
          const ox = s.hx - Math.abs(p.x - s.x), oz = s.hz - Math.abs(p.z - s.z);
          if (ox < oz) p.x = s.x + Math.sign(p.x - s.x || 1) * (s.hx + r); else p.z = s.z + Math.sign(p.z - s.z || 1) * (s.hz + r);
        }
      }
    }
  }
  const inGapX = Math.abs(p.x) < door - r * 0.6, inGapZ = Math.abs(p.z) < door - r * 0.6;
  if (p.z < -hd + r) { if (open && room.doors.n && inGapX) { if (p.z < -hd - 0.6) return 'n'; } else p.z = -hd + r; }
  if (p.z > hd - r) { if (open && room.doors.s && inGapX) { if (p.z > hd + 0.6) return 's'; } else p.z = hd - r; }
  if (p.x < -hw + r) { if (open && room.doors.w && inGapZ) { if (p.x < -hw - 0.6) return 'w'; } else p.x = -hw + r; }
  if (p.x > hw - r) { if (open && room.doors.e && inGapZ) { if (p.x > hw + 0.6) return 'e'; } else p.x = hw - r; }
  return null;
}

/** True if a point is inside furniture or outside the room (for puffs and bubbles). */
export function blocked(x: number, z: number, room: BuiltRoom): { hit: boolean; nx: number; nz: number } {
  const { hw, hd } = ROOM;
  if (x < -hw) return { hit: true, nx: 1, nz: 0 };
  if (x > hw) return { hit: true, nx: -1, nz: 0 };
  if (z < -hd) return { hit: true, nx: 0, nz: 1 };
  if (z > hd) return { hit: true, nx: 0, nz: -1 };
  for (const s of room.solids) {
    if (s.kind === 'circle') { const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz); if (d < s.r) return { hit: true, nx: dx / (d || 1), nz: dz / (d || 1) }; }
    else if (Math.abs(x - s.x) < s.hx && Math.abs(z - s.z) < s.hz) { const ox = s.hx - Math.abs(x - s.x), oz = s.hz - Math.abs(z - s.z); return ox < oz ? { hit: true, nx: Math.sign(x - s.x), nz: 0 } : { hit: true, nx: 0, nz: Math.sign(z - s.z) }; }
  }
  return { hit: false, nx: 0, nz: 0 };
}
