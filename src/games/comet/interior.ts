/**
 * Inside Comet Central: a round concourse under a glass dome. You drive a
 * hover-cart between the bays round the wall: the Docking Bay (back to your
 * ship), the Hangar (your ships on turntables), Mission Control, the Courier
 * Office, and four shutters that open in later stages. Skye stands at the
 * info desk in the middle and other pilots wander about.
 *
 * This file only builds and moves things; index.ts decides what each bay does.
 */
import * as THREE from 'three';
import { buildAvatar, type Avatar } from '../../core/avatar3d';
import type { AnimalId } from '../../core/types';
import { cyl, mat, mergeStatic, put, rbox, sphere } from '../../hub/toy';
import { alienRacer, eyes, owl, penguin } from './models';
import { bloomling } from './regions';
import { glow } from './system';

export type BayId = 'dock' | 'hangar' | 'mission' | 'office' | 'showroom' | 'cargo' | 'race' | 'shop';

export interface Bay {
  id: BayId;
  name: string;
  /** Angle round the hall: 0 is +z, where the docking mouth is. */
  a: number;
  /** Opens in a later stage. */
  closed: boolean;
  colour: string;
  /** The glowing pad in front of the bay. */
  x: number;
  z: number;
}

const svg = (b: string) => `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" width="128" height="128">${b}</svg>`;
export const BAY_ICONS: Record<BayId, string> = {
  dock: svg('<path d="M32 4c9 8 12 19 11 31H21C20 23 23 12 32 4z" fill="#E8443A"/><circle cx="32" cy="20" r="5" fill="#BFEFFF"/><path d="M21 35l-8 10 9-3M43 35l8 10-9-3" fill="#FFB84D"/><path d="M8 58h48" stroke="#5EE0C8" stroke-width="5" stroke-linecap="round"/><path d="M14 50h36" stroke="#5EE0C8" stroke-width="3" stroke-dasharray="4 4"/>'),
  hangar: svg('<ellipse cx="32" cy="50" rx="26" ry="8" fill="#94A3B8"/><ellipse cx="32" cy="48" rx="26" ry="8" fill="#E2E8F0"/><path d="M32 8c7 6 9 15 8 24H24c-1-9 1-18 8-24z" fill="#3A86FF"/><circle cx="32" cy="20" r="4" fill="#BFEFFF"/><path d="M24 32l-6 8 7-2M40 32l6 8-7-2" fill="#FFB84D"/><path d="M8 46a26 8 0 0 0 10 8" stroke="#FFC93C" stroke-width="3" fill="none"/>'),
  mission: svg('<rect x="6" y="10" width="52" height="38" rx="5" fill="#2B2F45"/><rect x="11" y="15" width="42" height="28" rx="3" fill="#1E4FA8"/><circle cx="21" cy="25" r="4" fill="#FF8FAB"/><circle cx="43" cy="34" r="4" fill="#6CC56B"/><path d="M24 27l16 6" stroke="#FFE680" stroke-width="2.5" stroke-dasharray="3 3"/><rect x="24" y="48" width="16" height="6" fill="#94A3B8"/><rect x="16" y="54" width="32" height="5" rx="2" fill="#94A3B8"/>'),
  office: svg('<rect x="10" y="8" width="44" height="50" rx="6" fill="#FFF8EC" stroke="#3A86FF" stroke-width="4"/><circle cx="32" cy="26" r="9" fill="#FFB84D"/><path d="M18 50q14-16 28 0" fill="#FFB84D"/><path d="M32 4l3 6h6l-5 4 2 6-6-4-6 4 2-6-5-4h6z" fill="#FFC93C"/>'),
  showroom: svg('<path d="M32 8c8 7 11 17 10 28H22C21 25 24 15 32 8z" fill="#F2729B"/><circle cx="32" cy="22" r="5" fill="#BFEFFF"/><path d="M22 36l-8 9 9-2M42 36l8 9-9-2" fill="#B48CF2"/><path d="M10 12l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM52 30l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#FFE680"/><rect x="8" y="52" width="48" height="6" rx="3" fill="#94A3B8"/>'),
  cargo: svg('<rect x="6" y="28" width="24" height="24" rx="3" fill="#D9A066"/><rect x="34" y="28" width="24" height="24" rx="3" fill="#D9A066"/><rect x="20" y="6" width="24" height="22" rx="3" fill="#D9A066"/><path d="M18 28v24M46 28v24M32 6v22" stroke="#8A5A32" stroke-width="3"/>'),
  race: svg('<circle cx="20" cy="32" r="13" fill="none" stroke="#FFB84D" stroke-width="5"/><circle cx="44" cy="32" r="13" fill="none" stroke="#5EE0C8" stroke-width="5"/><path d="M28 54V40M28 40h14l-4 5 4 5H28" fill="#FFF" stroke="#2B2F45" stroke-width="3"/>'),
  shop: svg('<path d="M14 30a18 18 0 0 1 36 0v10H14z" fill="#3A86FF"/><path d="M18 30a14 12 0 0 1 28 0z" fill="#BFEFFF"/><rect x="10" y="38" width="44" height="8" rx="3" fill="#FFC93C"/><path d="M22 46l-4 12M42 46l4 12" stroke="#94A3B8" stroke-width="4"/>'),
};

const BAYS: Omit<Bay, 'x' | 'z'>[] = [
  { id: 'dock', name: 'Docking Bay', a: 0, closed: false, colour: '#5EE0C8' },
  { id: 'hangar', name: 'Hangar', a: Math.PI / 4, closed: false, colour: '#F2729B' },
  { id: 'mission', name: 'Mission Control', a: Math.PI / 2, closed: false, colour: '#3A86FF' },
  { id: 'office', name: 'Courier Office', a: (3 * Math.PI) / 4, closed: false, colour: '#FFB84D' },
  { id: 'showroom', name: 'Showroom', a: Math.PI, closed: false, colour: '#B48CF2' },
  { id: 'cargo', name: 'Cargo Terminal', a: (5 * Math.PI) / 4, closed: false, colour: '#D9A066' },
  { id: 'race', name: 'Race Desk', a: (3 * Math.PI) / 2, closed: true, colour: '#6CC56B' },
  { id: 'shop', name: 'Pilot Shop', a: (7 * Math.PI) / 4, closed: true, colour: '#FF8FAB' },
];

export const HALL_R = 30;
const WALL_H = 10;
const PAD_R = HALL_R - 7;
const PAD_SIZE = 2.6;
const CART_R = 1.4;
const DESK_R = 5.2;
const PLANTER_R = 15;

/** A picture sign: the picture first, then the words. */
function sign(name: string, icon: string, colour: string, closed: boolean): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 160;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const draw = (img?: HTMLImageElement) => {
    if (!g) return;
    g.clearRect(0, 0, 512, 160);
    g.fillStyle = closed ? '#5B6B99' : colour;
    g.beginPath(); g.roundRect(4, 4, 504, 152, 34); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.92)';
    g.beginPath(); g.roundRect(14, 14, 132, 132, 26); g.fill();
    if (img) g.drawImage(img, 20, 20, 120, 120);
    g.fillStyle = '#FFFFFF';
    g.font = `bold ${name.length > 12 ? 40 : 48}px system-ui, sans-serif`;
    g.textBaseline = 'middle';
    g.fillText(name, 162, closed ? 62 : 80);
    if (closed) { g.font = 'bold 32px system-ui, sans-serif'; g.fillStyle = '#FFE680'; g.fillText('Opening soon', 162, 112); }
    tex.needsUpdate = true;
  };
  draw();
  const img = new Image();
  img.onload = () => draw(img);
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(icon);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  m.name = 'sign';
  return m;
}

/** A floor texture: soft tiles with a light ring pattern. */
function floorTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  if (g) {
  g.fillStyle = '#DDE5F2'; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = '#C3CEE2'; g.lineWidth = 4;
  for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(7, 7);
  return t;
}

/** Skye, the dockmaster: a round purple friend with a headset. */
function skye(): THREE.Group {
  const g = new THREE.Group();
  const b = put(g, sphere(0.75, 20, 16), mat('#7C5CFF', 0.5), 0, 0.85, 0); b.scale.set(1, 1.05, 0.95);
  put(g, sphere(0.5, 16, 12), mat('#B9A8FF', 0.5), 0, 0.65, 0.4, false).scale.set(1, 0.8, 0.5);
  eyes(g, 1.05, 0.66, 0.24, 0.17);
  put(g, new THREE.TorusGeometry(0.17, 0.04, 6, 12, Math.PI), mat('#1B1B24'), 0, 0.78, 0.72, false).rotation.z = Math.PI;
  // Headset
  const band = put(g, new THREE.TorusGeometry(0.8, 0.06, 6, 24, Math.PI), mat('#2B2F45'), 0, 0.9, 0, false);
  band.rotation.y = Math.PI / 2;
  for (const s of [-1, 1]) put(g, rbox(0.18, 0.36, 0.3, 0.08), mat('#2B2F45'), 0.78 * s, 0.9, 0, false);
  const mic = put(g, cyl(0.03, 0.03, 0.5, 6), mat('#2B2F45'), -0.62, 0.62, 0.4, false); mic.rotation.set(0.9, 0, 0.6);
  put(g, sphere(0.07, 8, 6), mat('#FF5A5F', 0.3, '#FF5A5F'), -0.48, 0.5, 0.62, false);
  return g;
}

function cartModel(animal: AnimalId, colour: string, trim: string): { group: THREE.Group; avatar: Avatar; under: THREE.Mesh } {
  const g = new THREE.Group();
  put(g, rbox(1.7, 0.45, 2.5, 0.2), mat(colour, 0.35), 0, 0.55, 0);
  put(g, rbox(1.76, 0.14, 2.56, 0.06), mat(trim, 0.35), 0, 0.42, 0, false);
  // Seat back and a little windscreen
  put(g, rbox(1.3, 0.7, 0.22, 0.08), mat(trim, 0.4), 0, 1.0, -0.75);
  const screen = put(g, rbox(1.3, 0.45, 0.06, 0.03), new THREE.MeshStandardMaterial({ color: '#BFEFFF', transparent: true, opacity: 0.55, roughness: 0.1 }), 0, 1.0, 1.05, false);
  screen.rotation.x = -0.4;
  for (const s of [-1, 1]) put(g, sphere(0.12, 8, 6), mat('#FFF3B0', 0.2, '#FFE680'), 0.55 * s, 0.6, 1.26, false);
  const under = put(g, new THREE.TorusGeometry(0.75, 0.1, 6, 24), new THREE.MeshBasicMaterial({ color: '#5EE0C8', transparent: true, opacity: 0.8 }), 0, 0.22, 0, false);
  under.rotation.x = Math.PI / 2;
  under.scale.set(1, 1.4, 1);
  const avatar = buildAvatar(animal, colour);
  avatar.group.scale.setScalar(0.72);
  avatar.group.position.set(0, 0.62, -0.15);
  g.add(avatar.group);
  return { group: g, avatar, under };
}

interface Walker { g: THREE.Group; x: number; z: number; h: number; tx: number; tz: number; wait: number; face: string; lines: string[]; said: number; hover: boolean }

const WALKERS: { make: () => THREE.Group; face: string; hover?: boolean; lines: string[] }[] = [
  { make: () => bloomling('#FFB84D'), face: 'bloomling', lines: ['Hello! I came all the way from Planet Bloom to buy a new watering can.', 'Have you seen the dome? You can see the whole galaxy!'] },
  { make: () => bloomling('#F2729B'), face: 'bloomling', lines: ['My ship is called the Petal Hopper. It goes boing!', 'Hello, Captain! I love your hover-cart.'] },
  { make: () => penguin(), face: 'penguin', lines: ['Brr, it is nice and cool in here. Penguins like that!', 'I am waiting for the space bus. It is always late!'] },
  { make: () => owl('#8E6BBF'), face: 'owl', lines: ['Hoo! The Courier Office has a card with all your stars on it.', 'Hoo hoo! Mission Control has new jobs every day.'] },
  { make: () => { const z = alienRacer('zip'); z.scale.setScalar(0.55); return z; }, face: 'zipzap', hover: true, lines: ['Zip here! The Race Desk opens soon. Get ready to race!', 'Zoom zoom! Want to race? Soon, soon!'] },
];

export interface Interior {
  group: THREE.Group;
  bays: Bay[];
  cart: { x: number; z: number; h: number; v: number };
  /** Moves the cart and the pilots. Returns the bay whose pad the cart just rolled onto. */
  update(dt: number, t: number, c: { turn: number; throttle: number; boost: boolean } | null): BayId | null;
  /** The chase camera behind the cart. */
  chase(cam: THREE.PerspectiveCamera, dt: number, snap?: boolean): void;
  /** The camera looks into the Hangar at the turntables. */
  hangarCam(cam: THREE.PerspectiveCamera, wide: boolean): void;
  /** Puts a copy of your ship on the middle turntable. */
  setShip(model: THREE.Group): void;
  /** Your other ships on the side turntables (up to two). */
  setFleet(models: THREE.Group[]): void;
  /** The camera looks into the Showroom at the big turntable. */
  showroomCam(cam: THREE.PerspectiveCamera, wide: boolean): void;
  /** The ship on the Showroom turntable. */
  setShowroomShip(model: THREE.Group | null): void;
  /** Turns the Showroom turntable by hand (it turns by itself again after a moment). */
  spinShowroom(by: number): void;
  /** Puts the cart on a bay's pad, facing the middle of the hall. */
  placeAt(id: BayId): void;
  /** A pilot nearby wants to say hello (face, line), or null. */
  chat(t: number): [string, string] | null;
  dispose(): void;
}

export function buildInterior(pilot: { animal: AnimalId; colour: string }, trim: string): Interior {
  const group = new THREE.Group();
  const solid = new THREE.Group();
  group.add(solid);
  const disposables: { dispose(): void }[] = [];

  // Floor with glowing lanes from the middle to each bay
  const fTex = floorTexture(); disposables.push(fTex);
  const floor = put(solid, new THREE.CircleGeometry(HALL_R + 0.6, 72), new THREE.MeshStandardMaterial({ map: fTex, roughness: 0.55 }), 0, 0, 0, false);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.userData.keep = true;
  const ringMat = mat('#3A86FF', 0.3, '#1E4FA8');
  const ring1 = put(solid, new THREE.RingGeometry(DESK_R + 2.2, DESK_R + 2.8, 64), ringMat, 0, 0.02, 0, false); ring1.rotation.x = -Math.PI / 2;
  const ring2 = put(solid, new THREE.RingGeometry(HALL_R - 2.2, HALL_R - 1.6, 96), mat('#7C5CFF', 0.3, '#3B2A99'), 0, 0.02, 0, false); ring2.rotation.x = -Math.PI / 2;

  // The wall: 24 panels, with the Hangar's big window cut out
  const wallMat = mat('#F4F6FB', 0.5);
  const wallTrim = mat('#2B3358', 0.4);
  const SEG = 24;
  const segW = 2 * HALL_R * Math.tan(Math.PI / SEG) + 0.1;
  // Windows into the Hangar (a = π/4) and the Showroom (a = π)
  const hangarK = [2, 3, 4, 11, 12, 13];
  for (let k = 0; k < SEG; k++) {
    const frame = new THREE.Group();
    frame.rotation.y = (k / SEG) * Math.PI * 2;
    solid.add(frame);
    if (hangarK.includes(k)) {
      // A low glass rail instead of a wall: the Hangar is behind it
      put(frame, rbox(segW, 1.0, 0.4, 0.1), wallTrim, 0, 0.5, HALL_R + 0.3, false);
      put(frame, rbox(segW, 0.8, 0.6, 0.1), wallMat, 0, WALL_H - 0.4, HALL_R + 0.3, false);
      continue;
    }
    put(frame, rbox(segW, WALL_H, 0.8, 0.05), wallMat, 0, WALL_H / 2, HALL_R + 0.4, false);
    put(frame, rbox(segW, 0.6, 1.0, 0.05), wallTrim, 0, 0.3, HALL_R + 0.3, false);
    put(frame, rbox(segW, 0.4, 1.0, 0.05), ringMat, 0, WALL_H - 0.2, HALL_R + 0.3, false);
  }

  // The glass dome: you can see the nebula through it
  const domeMat = new THREE.MeshStandardMaterial({ color: '#BFEFFF', transparent: true, opacity: 0.12, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(HALL_R + 0.8, 48, 12, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
  dome.position.y = WALL_H; dome.scale.y = 0.42;
  group.add(dome);
  disposables.push(dome.geometry, domeMat);
  for (let i = 0; i < 4; i++) {
    const rib = put(solid, new THREE.TorusGeometry(HALL_R + 0.7, 0.22, 6, 48, Math.PI), wallTrim, 0, WALL_H, 0, false);
    rib.rotation.y = (i / 4) * Math.PI;
    rib.scale.y = 0.42;
  }

  // The bays round the wall
  const bays: Bay[] = BAYS.map((b) => ({ ...b, x: Math.sin(b.a) * PAD_R, z: Math.cos(b.a) * PAD_R }));
  const pads: THREE.Mesh[] = [];
  for (const b of bays) {
    const f = new THREE.Group();
    f.rotation.y = b.a;
    solid.add(f);
    const col = b.closed ? '#5B6B99' : b.colour;
    if (b.id !== 'hangar' && b.id !== 'showroom') {
      // Door frame, and either a glowing doorway or a striped shutter
      put(f, rbox(5.4, 6.2, 0.4, 0.2), mat(col, 0.35, col), 0, 3.1, HALL_R - 0.1, false);
      if (b.closed) {
        put(f, rbox(4.4, 5.4, 0.3, 0.05), mat('#94A3B8', 0.5), 0, 2.7, HALL_R - 0.25, false);
        for (let i = 0; i < 6; i++) put(f, rbox(4.4, 0.14, 0.34, 0.03), mat('#64748B', 0.5), 0, 0.6 + i * 0.85, HALL_R - 0.28, false);
        put(f, rbox(4.6, 0.5, 0.38, 0.05), mat('#FFC93C', 0.4), 0, 0.3, HALL_R - 0.3, false);
      } else {
        put(f, rbox(4.4, 5.4, 0.3, 0.05), new THREE.MeshBasicMaterial({ color: new THREE.Color(b.colour).lerp(new THREE.Color('#FFFFFF'), 0.55) }), 0, 2.7, HALL_R - 0.25, false);
      }
    }
    const s = sign(b.name, BAY_ICONS[b.id], b.colour, b.closed);
    const win = b.id === 'hangar' || b.id === 'showroom';
    s.position.set(0, win ? WALL_H - 1.6 : 7.5, HALL_R - (win ? 0.6 : 0.35));
    s.rotation.y = Math.PI;
    f.add(s);
    disposables.push(s.geometry, s.material as THREE.MeshBasicMaterial, (s.material as THREE.MeshBasicMaterial).map!);
    // The pad on the floor
    const pad = new THREE.Mesh(new THREE.RingGeometry(PAD_SIZE - 0.5, PAD_SIZE, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9 }));
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(b.x, 0.04, b.z);
    group.add(pad); pads.push(pad);
    disposables.push(pad.geometry, pad.material as THREE.Material);
    const disc = put(solid, new THREE.CircleGeometry(PAD_SIZE - 0.5, 40), mat(col, 0.4, b.closed ? '#2B3358' : col), b.x, 0.03, b.z, false);
    disc.rotation.x = -Math.PI / 2;
    (disc.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.25;
    // A dotted lane from the middle to the pad
    for (let d = DESK_R + 3.6; d < PAD_R - PAD_SIZE - 0.3; d += 1.3) {
      const dot = put(solid, new THREE.CircleGeometry(0.22, 10), mat(col, 0.4, col), Math.sin(b.a) * d, 0.03, Math.cos(b.a) * d, false);
      dot.rotation.x = -Math.PI / 2;
    }
  }

  // The Hangar room behind its window, with three turntables
  const hangarBay = bays.find((b) => b.id === 'hangar')!;
  const room = new THREE.Group();
  room.rotation.y = hangarBay.a;
  group.add(room);
  const roomFloor = put(room, new THREE.PlaneGeometry(28, 16), mat('#7D8BB5', 0.6), 0, 0, HALL_R + 8, false);
  roomFloor.rotation.x = -Math.PI / 2; roomFloor.receiveShadow = true;
  put(room, rbox(28, WALL_H, 0.6, 0.05), mat('#C8D3E6', 0.6), 0, WALL_H / 2, HALL_R + 16, false);
  put(room, rbox(28, 0.5, 0.7, 0.05), mat('#F2729B', 0.4, '#A8325A'), 0, 3, HALL_R + 15.8, false);
  for (const s of [-1, 1]) put(room, rbox(0.6, WALL_H, 16, 0.05), mat('#C8D3E6', 0.6), 14 * s, WALL_H / 2, HALL_R + 8, false);
  put(room, rbox(28, 0.6, 16, 0.05), mat('#2B3358', 0.6), 0, WALL_H, HALL_R + 8, false);
  for (let i = 0; i < 5; i++) put(room, rbox(3, 0.2, 0.6, 0.05), mat('#FFE3A8', 0.3, '#FFC56B'), -10 + i * 5, WALL_H - 0.3, HALL_R + 8, false);
  const tables: THREE.Group[] = [];
  const sides: { empty: THREE.Group; spin: THREE.Group }[] = [];
  for (let i = -1; i <= 1; i++) {
    const tt = new THREE.Group();
    tt.position.set(i * 8.5, 0, HALL_R + 8);
    room.add(tt);
    put(tt, cyl(3, 3.2, 0.5, 40), mat('#94A3B8', 0.4), 0, 0.25, 0, false);
    const top = put(tt, cyl(2.9, 2.9, 0.08, 40), mat(i === 0 ? '#E2E8F0' : '#64748B', 0.3), 0, 0.52, 0, false);
    top.receiveShadow = true;
    const edge = put(tt, new THREE.TorusGeometry(3.05, 0.08, 6, 48), mat(i === 0 ? '#F2729B' : '#5B6B99', 0.3, i === 0 ? '#F2729B' : '#2B3358'), 0, 0.5, 0, false);
    edge.rotation.x = Math.PI / 2;
    if (i !== 0) {
      // Room for another ship: a dotted outline that glows faintly
      const empty = new THREE.Group();
      empty.userData.live = true;
      const out = new THREE.Mesh(new THREE.RingGeometry(1.6, 1.75, 6), new THREE.MeshBasicMaterial({ color: '#B48CF2', transparent: true, opacity: 0.6 }));
      out.rotation.x = -Math.PI / 2; out.position.y = 0.6;
      empty.add(out); disposables.push(out.geometry, out.material as THREE.Material);
      const gl = glow('#B48CF2', 5, 0.35); gl.position.y = 1.5; empty.add(gl);
      tt.add(empty);
      const sp = new THREE.Group(); sp.position.y = 1.5; tt.add(sp);
      sides.push({ empty, spin: sp });
    }
    tables.push(tt);
  }
  const spinner = new THREE.Group();
  spinner.position.y = 1.5;
  tables[1].add(spinner);
  const hLight = new THREE.PointLight('#FFE3A8', 40, 22, 1.6);
  hLight.position.set(0, WALL_H - 1.5, HALL_R + 6);
  room.add(hLight);

  // The Showroom behind its window: one big turntable under a spotlight, with ships on show along the back
  const showBay = bays.find((b) => b.id === 'showroom')!;
  const show = new THREE.Group();
  show.rotation.y = showBay.a;
  group.add(show);
  const showFloor = put(show, new THREE.PlaneGeometry(28, 16), mat('#3B2A66', 0.35), 0, 0, HALL_R + 8, false);
  showFloor.rotation.x = -Math.PI / 2; showFloor.receiveShadow = true;
  put(show, rbox(28, WALL_H, 0.6, 0.05), mat('#2B2152', 0.6), 0, WALL_H / 2, HALL_R + 16, false);
  const stripeCols = ['#E8443A', '#FFB84D', '#FFC93C', '#7BC74D', '#5EE0C8', '#3A86FF', '#B48CF2'];
  stripeCols.forEach((c, i) => put(show, rbox(2.6, 0.4, 0.7, 0.05), mat(c, 0.3, c), -11.7 + i * 3.9, 7.2, HALL_R + 15.6, false));
  for (const s of [-1, 1]) put(show, rbox(0.6, WALL_H, 16, 0.05), mat('#2B2152', 0.6), 14 * s, WALL_H / 2, HALL_R + 8, false);
  put(show, rbox(28, 0.6, 16, 0.05), mat('#1B1640', 0.6), 0, WALL_H, HALL_R + 8, false);
  const bigTable = new THREE.Group();
  bigTable.position.set(0, 0, HALL_R + 8);
  show.add(bigTable);
  put(bigTable, cyl(4.4, 4.7, 0.6, 56), mat('#E2E8F0', 0.3), 0, 0.3, 0, false);
  const bigEdge = put(bigTable, new THREE.TorusGeometry(4.5, 0.12, 8, 64), mat('#B48CF2', 0.3, '#B48CF2'), 0, 0.6, 0, false);
  bigEdge.rotation.x = Math.PI / 2;
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; put(bigTable, sphere(0.12, 8, 6), mat('#FFE680', 0.3, '#FFE680'), Math.cos(a) * 4.5, 0.75, Math.sin(a) * 4.5, false); }
  const showSpin = new THREE.Group();
  showSpin.position.y = 2.2;
  bigTable.add(showSpin);
  // Podiums with ship shapes along the back wall
  for (const x of [-10, -5.5, 5.5, 10]) {
    put(show, cyl(1.1, 1.3, 0.8, 24), mat('#5B4A99', 0.4), x, 0.4, HALL_R + 13.5, false);
    const sil = put(show, new THREE.SphereGeometry(0.7, 16, 10), mat('#B48CF2', 0.3, '#7C5CFF'), x, 1.6, HALL_R + 13.5, false);
    sil.scale.set(0.7, 0.7, 1.6);
  }
  const spot = new THREE.SpotLight('#FFF3E0', 160, 26, 0.55, 0.5, 1.4);
  spot.position.set(0, WALL_H - 0.5, HALL_R + 4);
  spot.target = bigTable;
  show.add(spot);
  const sLight = new THREE.PointLight('#D9C8FF', 30, 22, 1.6);
  sLight.position.set(0, WALL_H - 2, HALL_R + 10);
  show.add(sLight);
  let showHold = 0;

  // Info desk with Skye, and the hologram of the galaxy above it
  put(solid, cyl(DESK_R, DESK_R + 0.3, 1.3, 48), mat('#F4F6FB', 0.4), 0, 0.65, 0, false);
  put(solid, cyl(DESK_R + 0.2, DESK_R + 0.2, 0.18, 48), mat('#7C5CFF', 0.3, '#3B2A99'), 0, 1.35, 0, false);
  put(solid, cyl(1.6, 1.8, 0.4, 24), mat('#2B3358', 0.4), 0, 0.2, 0, false);
  const sky = skye();
  sky.scale.setScalar(1.5);
  sky.position.set(0, 0.4, 2.2);
  group.add(sky);
  const holo = new THREE.Group();
  holo.position.y = 6.2;
  group.add(holo);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.2, 4.4, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#5EE0C8', transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.y = -2.4;
  holo.add(beam); disposables.push(beam.geometry, beam.material as THREE.Material);
  const mini = new THREE.Group();
  holo.add(mini);
  const miniCols = ['#FF8FAB', '#D7DEE8', '#6CC56B', '#5EE0C8', '#FFB84D', '#E8443A', '#B48CF2'];
  miniCols.forEach((c, i) => {
    const a = (i / miniCols.length) * Math.PI * 2;
    const r = i < 3 ? 1.6 : 2.8;
    put(mini, sphere(i === 1 ? 0.45 : 0.32, 12, 8), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: i < 3 ? 0.95 : 0.45 }), Math.cos(a) * r, Math.sin(i) * 0.3, Math.sin(a) * r, false);
  });
  mini.add(glow('#BFEFFF', 6, 0.45));

  // Planters between the bays
  const planters: { x: number; z: number }[] = [];
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    const x = Math.sin(a) * PLANTER_R, z = Math.cos(a) * PLANTER_R;
    planters.push({ x, z });
    put(solid, cyl(1.3, 1.1, 1.1, 20), mat('#FFF8EC', 0.5), x, 0.55, z, false);
    put(solid, cyl(1.15, 1.15, 0.1, 20), mat('#7A5230', 0.9), x, 1.1, z, false);
    const leaf = mat(['#5DB143', '#6CC56B', '#3F8F4F'][i % 3], 0.5);
    for (let k = 0; k < 3; k++) put(solid, sphere(0.6 + k * 0.08, 12, 8), leaf, x + Math.cos(k * 2.1) * 0.45, 1.6 + k * 0.35, z + Math.sin(k * 2.1) * 0.45, false);
    put(solid, sphere(0.18, 8, 6), mat(['#F2729B', '#FFC93C', '#B48CF2'][i % 3], 0.4), x + 0.3, 2.5, z, false);
  }

  // Soft lights round the hall
  const hemi = new THREE.HemisphereLight('#FFFFFF', '#8E9BC0', 0.9);
  group.add(hemi);
  const centreLight = new THREE.PointLight('#FFF3E0', 60, 45, 1.4);
  centreLight.position.set(0, WALL_H + 2, 0);
  group.add(centreLight);

  mergeStatic(solid);

  // The cart
  const cartM = cartModel(pilot.animal, pilot.colour, trim);
  group.add(cartM.group);
  cartM.group.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  const cart = { x: 0, z: PAD_R - 4, h: Math.PI, v: 0 };
  let turnRate = 0;
  let onPad: BayId | null = null;
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();

  // The pilots walking about
  const walkers: Walker[] = WALKERS.map((w, i) => {
    const g = w.make();
    g.scale.multiplyScalar(1.5);
    const a = (i / WALKERS.length) * Math.PI * 2 + 0.3;
    const x = Math.sin(a) * 20, z = Math.cos(a) * 20;
    g.position.set(x, 0, z);
    group.add(g);
    return { g, x, z, h: a, tx: x, tz: z, wait: Math.random() * 2, face: w.face, lines: w.lines, said: -99, hover: !!w.hover };
  });
  const pickSpot = (w: Walker) => {
    for (let k = 0; k < 10; k++) {
      const a = Math.random() * Math.PI * 2, r = DESK_R + 4 + Math.random() * (PAD_R - DESK_R - 7);
      const x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (planters.every((p) => Math.hypot(p.x - x, p.z - z) > 3)) { w.tx = x; w.tz = z; return; }
    }
  };
  let lastChat = -99;

  const solids = [{ x: 0, z: 0, r: DESK_R + 0.3 }, ...planters.map((p) => ({ ...p, r: 1.35 }))];

  /** From inside the hall, looking through a window; on wide screens the ship sits left of the panel. */
  function roomCam(cam: THREE.PerspectiveCamera, a: number, wide: boolean, y: number, lookY: number, fov: number, wideSide = -4.5, d = HALL_R - 2) {
    const fx = Math.sin(a), fz = Math.cos(a), sx = Math.cos(a), sz = -Math.sin(a);
    // Looking outwards, screen-right is the room's -x: aim there so the ship sits left of the panel
    const side = wide ? wideSide : 0;
    // Squarer screens (tablets) see less from side to side: step back into the hall
    d -= Math.max(0, 2.1 - cam.aspect) * 7;
    cam.position.set(fx * d + sx * side * 0.4, y, fz * d + sz * side * 0.4);
    const tx = fx * (HALL_R + 8), tz = fz * (HALL_R + 8);
    cam.lookAt(tx + sx * side, lookY, tz + sz * side);
    if (Math.abs(cam.fov - fov) > 0.1) { cam.fov = fov; cam.updateProjectionMatrix(); }
  }

  return {
    group, bays, cart,
    update(dt, t, c) {
      // Cart: the stick turns, Go drives, Brake reverses, and it stops on its own
      if (c) {
        const top = c.boost ? 13 : 8.5;
        if (c.throttle > 0.1) cart.v = Math.min(top * c.throttle, cart.v + 14 * dt);
        else if (c.throttle < -0.1) cart.v = Math.max(-4, cart.v - 16 * dt);
        else cart.v *= Math.max(0, 1 - dt * 3.5);
        if (cart.v > top) cart.v += (top - cart.v) * Math.min(1, dt * 3);
        turnRate += (-c.turn * 2.4 - turnRate) * Math.min(1, dt * 8);
        cart.h += turnRate * dt * (cart.v < -0.1 ? -1 : 1) * Math.min(1, 0.35 + Math.abs(cart.v) / 6);
      } else { cart.v *= Math.max(0, 1 - dt * 6); turnRate = 0; }
      cart.x += Math.sin(cart.h) * cart.v * dt;
      cart.z += Math.cos(cart.h) * cart.v * dt;
      // Bump softly off the wall, the desk and the planters
      const r = Math.hypot(cart.x, cart.z), maxR = HALL_R - 1.8;
      if (r > maxR) { cart.x *= maxR / r; cart.z *= maxR / r; cart.v *= 0.4; }
      for (const s of solids) {
        const dx = cart.x - s.x, dz = cart.z - s.z, d = Math.hypot(dx, dz), min = s.r + CART_R;
        if (d < min && d > 0.001) { cart.x = s.x + (dx / d) * min; cart.z = s.z + (dz / d) * min; cart.v *= 0.4; }
      }
      cartM.group.position.set(cart.x, Math.sin(t * 3) * 0.06, cart.z);
      cartM.group.rotation.set(0, cart.h, -turnRate * 0.06 * Math.min(1, Math.abs(cart.v) / 5));
      (cartM.under.material as THREE.MeshBasicMaterial).opacity = 0.5 + Math.sin(t * 6) * 0.2 + Math.min(0.3, Math.abs(cart.v) / 30);
      cartM.avatar.speed = 0;
      cartM.avatar.update(dt, t);
      // Pads glow and pulse
      pads.forEach((p, i) => { const s = 1 + Math.sin(t * 3 + i) * 0.06; p.scale.set(s, s, 1); });
      // Hologram and turntables
      mini.rotation.y += dt * 0.4;
      spinner.rotation.y += dt * 0.5;
      for (const sd of sides) sd.spin.rotation.y -= dt * 0.35;
      if (showHold > 0) showHold -= dt; else showSpin.rotation.y += dt * 0.45;
      sky.rotation.y = Math.atan2(cart.x - sky.position.x, cart.z - sky.position.z) * 0.5;
      sky.position.y = 0.4 + Math.sin(t * 2) * 0.05;
      // Pilots
      for (const w of walkers) {
        const near = Math.hypot(w.x - cart.x, w.z - cart.z) < 5;
        if (near) {
          w.h += Math.atan2(Math.sin(Math.atan2(cart.x - w.x, cart.z - w.z) - w.h), Math.cos(Math.atan2(cart.x - w.x, cart.z - w.z) - w.h)) * Math.min(1, dt * 5);
        } else if (w.wait > 0) w.wait -= dt;
        else {
          const dx = w.tx - w.x, dz = w.tz - w.z, d = Math.hypot(dx, dz);
          if (d < 0.4) { w.wait = 1.5 + Math.random() * 3; pickSpot(w); }
          else {
            const want = Math.atan2(dx, dz);
            w.h += Math.atan2(Math.sin(want - w.h), Math.cos(want - w.h)) * Math.min(1, dt * 4);
            w.x += Math.sin(w.h) * 1.7 * dt; w.z += Math.cos(w.h) * 1.7 * dt;
          }
        }
        const walking = !near && w.wait <= 0;
        w.g.position.set(w.x, (w.hover ? 1.6 + Math.sin(t * 2 + w.x) * 0.2 : 0) + (walking && !w.hover ? Math.abs(Math.sin(t * 9 + w.z)) * 0.12 : 0), w.z);
        w.g.rotation.y = w.h;
      }
      // Rolling onto a pad (you have to roll off and back on to use it again)
      let hit: BayId | null = null;
      let here: BayId | null = null;
      for (const b of bays) if (Math.hypot(b.x - cart.x, b.z - cart.z) < PAD_SIZE - 0.2) here = b.id;
      if (here && here !== onPad) hit = here;
      if (!here) {
        if (onPad) { const b = bays.find((x) => x.id === onPad)!; if (Math.hypot(b.x - cart.x, b.z - cart.z) > PAD_SIZE + 1.2) onPad = null; }
      } else onPad = here;
      return hit;
    },
    chase(cam, dt, snap = false) {
      const fx = Math.sin(cart.h), fz = Math.cos(cart.h);
      const want = new THREE.Vector3(cart.x - fx * 7.5, 4.6, cart.z - fz * 7.5);
      // Keep the camera inside the hall
      const r = Math.hypot(want.x, want.z), maxR = HALL_R - 0.8;
      if (r > maxR) { want.x *= maxR / r; want.z *= maxR / r; }
      const look = new THREE.Vector3(cart.x + fx * 6, 1.2, cart.z + fz * 6);
      camPos.lerp(want, snap ? 1 : Math.min(1, dt * 4));
      camLook.lerp(look, snap ? 1 : Math.min(1, dt * 6));
      cam.position.copy(camPos);
      cam.lookAt(camLook);
      if (Math.abs(cam.fov - 62) > 0.1) { cam.fov = 62; cam.updateProjectionMatrix(); }
    },
    hangarCam(cam, wide) { roomCam(cam, hangarBay.a, wide, 4.2, 1.2, 50); },
    showroomCam(cam, wide) { roomCam(cam, showBay.a, wide, 5.4, 1.6, 50, -5.5, HALL_R - 4); },
    setFleet(models) {
      sides.forEach((sd, k) => {
        sd.spin.clear();
        const m = models[k];
        sd.empty.visible = !m;
        if (m) { m.scale.setScalar(1.5); sd.spin.add(m); }
      });
    },
    setShowroomShip(model) {
      showSpin.clear();
      if (model) { model.scale.setScalar(1.35); showSpin.add(model); }
    },
    spinShowroom(by) { showSpin.rotation.y += by; showHold = 2.5; },
    setShip(model) {
      spinner.clear();
      model.scale.setScalar(1.5);
      spinner.add(model);
    },
    placeAt(id) {
      const b = bays.find((x) => x.id === id)!;
      cart.x = b.x; cart.z = b.z; cart.h = b.a + Math.PI; cart.v = 0;
      onPad = id;
      cartM.group.position.set(cart.x, 0, cart.z);
      cartM.group.rotation.set(0, cart.h, 0);
    },
    chat(t) {
      if (t - lastChat < 9) return null;
      for (const w of walkers) {
        if (Math.hypot(w.x - cart.x, w.z - cart.z) > 4.5 || t - w.said < 25) continue;
        w.said = t; lastChat = t;
        return [w.face, w.lines[Math.floor(Math.random() * w.lines.length)]];
      }
      return null;
    },
    dispose() {
      group.removeFromParent();
      for (const d of disposables) d.dispose();
    },
  };
}
