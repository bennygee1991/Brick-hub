/**
 * Dream House furniture, rooms, paints and floors. Every piece is built from
 * rounded toy shapes and has one main colour the child can change.
 */
import * as THREE from 'three';
import { cone, cyl, mat, put, rbox, sphere } from '../../hub/toy';

export const PAINTS = ['#FFA8C2', '#FFCF8F', '#FFEE94', '#B3EAA0', '#A6DAFF', '#CDBBFF', '#FFFFFF', '#FF9C94'];
export const COLOURS = ['#F2729B', '#FFB020', '#FFD84D', '#7BC74D', '#3BA7E8', '#8B5CF6', '#FFFFFF', '#A86B3C'];
export const FLOORS: { id: string; name: string; a: string; b: string }[] = [
  { id: 'wood', name: 'Wooden floor', a: '#D9A066', b: '#C98F5E' },
  { id: 'check', name: 'Checked tiles', a: '#FFFFFF', b: '#9EC9F0' },
  { id: 'carpet', name: 'Soft carpet', a: '#C9A7FF', b: '#B48CF5' },
  { id: 'grass', name: 'Grassy carpet', a: '#8FD06A', b: '#7FC35A' },
  { id: 'pink', name: 'Pink tiles', a: '#FFD1DC', b: '#FFB4C8' },
  { id: 'stone', name: 'Stone tiles', a: '#D8D2C4', b: '#C5BDAC' },
];

export interface RoomDef { id: string; name: string; wall: string; floor: string }
export const ROOMS: RoomDef[] = [
  { id: 'bedroom', name: 'Bedroom', wall: '#CDBBFF', floor: 'pink' },
  { id: 'kitchen', name: 'Kitchen', wall: '#FFEE94', floor: 'check' },
  { id: 'lounge', name: 'Living room', wall: '#B3EAA0', floor: 'wood' },
];

/** Room size: floor from -RX..RX across and -RZ..RZ deep; the back wall is at z = -RZ. */
export const RX = 4, RZ = 3, WALL_H = 4.2;

export interface ItemDef {
  id: string;
  name: string;
  /** Footprint (across, deep) when facing forward. */
  size: [number, number];
  /** Hangs on the back wall instead of standing on the floor. */
  wall?: boolean;
  /** Lies flat under everything else. */
  flat?: boolean;
  colour: number;
  build(c: string): THREE.Group;
}

const wood = '#C98F5E', white = '#FFFFFF', dark = '#2F3B52', metal = '#CBD5E1';

export const ITEMS: ItemDef[] = [
  { id: 'bed', name: 'Bed', size: [2.2, 3], colour: 4, build: (c) => {
    const g = new THREE.Group();
    put(g, rbox(2.2, 0.5, 3, 0.15), mat(wood, 0.6), 0, 0.35, 0);
    put(g, rbox(2.2, 1.4, 0.25, 0.12), mat(c, 0.4), 0, 0.8, -1.4);
    put(g, rbox(2.0, 0.3, 2.7, 0.15), mat(white, 0.7), 0, 0.72, 0.1);
    put(g, rbox(2.06, 0.32, 1.8, 0.16), mat(c, 0.6), 0, 0.78, 0.55);
    put(g, rbox(0.8, 0.22, 0.5, 0.1), mat(white, 0.7), -0.5, 0.95, -0.95);
    put(g, rbox(0.8, 0.22, 0.5, 0.1), mat(white, 0.7), 0.5, 0.95, -0.95);
    return g;
  } },
  { id: 'wardrobe', name: 'Wardrobe', size: [1.6, 0.8], colour: 7, build: (c) => {
    const g = new THREE.Group();
    put(g, rbox(1.6, 2.6, 0.8, 0.12), mat(c, 0.5), 0, 1.3, 0);
    put(g, rbox(0.04, 2.3, 0.05, 0.02), mat(dark), 0, 1.35, 0.41);
    for (const x of [-0.15, 0.15]) put(g, sphere(0.06, 10, 8), mat('#FFD84D', 0.3), x, 1.4, 0.43);
    return g;
  } },
  { id: 'toybox', name: 'Toy box', size: [1.2, 0.8], colour: 0, build: (c) => {
    const g = new THREE.Group();
    put(g, rbox(1.2, 0.7, 0.8, 0.12), mat(c, 0.4), 0, 0.35, 0);
    put(g, rbox(1.26, 0.12, 0.86, 0.06), mat('#FFD84D', 0.4), 0, 0.74, 0);
    put(g, sphere(0.18), mat('#3BA7E8', 0.3), -0.3, 0.92, 0);
    put(g, rbox(0.3, 0.3, 0.3, 0.06), mat('#7BC74D', 0.4), 0.25, 0.92, 0.05).rotation.y = 0.4;
    return g;
  } },
  { id: 'teddy', name: 'Teddy bear', size: [0.7, 0.6], colour: 7, build: (c) => {
    const g = new THREE.Group();
    put(g, sphere(0.3), mat(c, 0.8), 0, 0.3, 0).scale.set(1, 1.05, 0.9);
    put(g, sphere(0.24), mat(c, 0.8), 0, 0.78, 0);
    for (const x of [-0.17, 0.17]) put(g, sphere(0.09), mat(c, 0.8), x, 0.98, 0);
    put(g, sphere(0.1), mat('#FFE4C4', 0.8), 0, 0.73, 0.19);
    for (const x of [-0.08, 0.08]) put(g, sphere(0.035, 8, 6), mat(dark, 0.2), x, 0.84, 0.2);
    for (const x of [-0.3, 0.3]) put(g, sphere(0.11), mat(c, 0.8), x, 0.36, 0.1);
    put(g, rbox(0.3, 0.08, 0.06, 0.03), mat('#E5484D', 0.4), 0, 0.58, 0.2);
    return g;
  } },
  { id: 'lamp', name: 'Lamp', size: [0.6, 0.6], colour: 2, build: (c) => {
    const g = new THREE.Group();
    put(g, cyl(0.28, 0.32, 0.12, 20), mat(dark, 0.4), 0, 0.06, 0);
    put(g, cyl(0.04, 0.04, 1.7, 10), mat(metal, 0.3), 0, 0.9, 0);
    put(g, cyl(0.25, 0.42, 0.5, 24), mat(c, 0.5, c), 0, 1.85, 0);
    return g;
  } },
  { id: 'plant', name: 'Plant', size: [0.7, 0.7], colour: 3, build: (c) => {
    const g = new THREE.Group();
    put(g, cyl(0.3, 0.22, 0.5, 20), mat('#D9774B', 0.6), 0, 0.25, 0);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      put(g, sphere(0.22), mat(c, 0.6), Math.cos(a) * 0.18, 0.75 + (i % 2) * 0.18, Math.sin(a) * 0.18);
    }
    put(g, sphere(0.25), mat(c, 0.6), 0, 1.05, 0);
    return g;
  } },
  { id: 'rug', name: 'Rug', size: [2.6, 1.8], flat: true, colour: 0, build: (c) => {
    const g = new THREE.Group();
    const r = put(g, cyl(1, 1, 0.04, 40), mat(c, 0.9), 0, 0.02, 0, false); r.scale.set(1.3, 1, 0.9);
    const r2 = put(g, cyl(0.7, 0.7, 0.05, 40), mat(white, 0.9), 0, 0.03, 0, false); r2.scale.set(1.3, 1, 0.9);
    const r3 = put(g, cyl(0.4, 0.4, 0.06, 40), mat(c, 0.9), 0, 0.035, 0, false); r3.scale.set(1.3, 1, 0.9);
    return g;
  } },
  { id: 'bookshelf', name: 'Bookshelf', size: [1.6, 0.6], colour: 7, build: (c) => {
    const g = new THREE.Group();
    put(g, rbox(1.6, 2.2, 0.6, 0.08), mat(c, 0.6), 0, 1.1, 0);
    const books = ['#E5484D', '#3BA7E8', '#FFD84D', '#7BC74D', '#8B5CF6', '#F2729B'];
    for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) put(g, rbox(0.2, 0.5, 0.4, 0.04), mat(books[(i + row * 2) % 6], 0.5), -0.55 + i * 0.27, 0.45 + row * 0.66, 0.12);
    return g;
  } },
  { id: 'sofa', name: 'Sofa', size: [2.4, 1], colour: 4, build: (c) => {
    const g = new THREE.Group();
    put(g, rbox(2.4, 0.5, 1, 0.2), mat(c, 0.7), 0, 0.35, 0);
    put(g, rbox(2.4, 0.9, 0.3, 0.15), mat(c, 0.7), 0, 0.85, -0.38);
    for (const x of [-1.1, 1.1]) put(g, rbox(0.3, 0.7, 1, 0.15), mat(c, 0.7), x, 0.6, 0);
    for (const x of [-0.45, 0.45]) put(g, rbox(0.85, 0.2, 0.75, 0.1), mat(white, 0.8), x, 0.68, 0.08);
    return g;
  } },
  { id: 'armchair', name: 'Armchair', size: [1.2, 1], colour: 0, build: (c) => {
    const g = new THREE.Group();
    put(g, rbox(1.2, 0.5, 1, 0.2), mat(c, 0.7), 0, 0.35, 0);
    put(g, rbox(1.2, 1, 0.3, 0.15), mat(c, 0.7), 0, 0.9, -0.38);
    for (const x of [-0.5, 0.5]) put(g, rbox(0.25, 0.7, 1, 0.12), mat(c, 0.7), x, 0.6, 0);
    return g;
  } },
  { id: 'beanbag', name: 'Beanbag', size: [1, 1], colour: 2, build: (c) => {
    const g = new THREE.Group();
    put(g, sphere(0.55, 24, 16), mat(c, 0.8), 0, 0.38, 0).scale.set(1, 0.7, 1);
    put(g, sphere(0.4, 24, 16), mat(c, 0.8), 0, 0.6, -0.25).scale.set(1, 0.9, 0.7);
    return g;
  } },
  { id: 'table', name: 'Table', size: [1.6, 1.2], colour: 7, build: (c) => {
    const g = new THREE.Group();
    put(g, rbox(1.6, 0.14, 1.2, 0.06), mat(c, 0.5), 0, 0.9, 0);
    for (const [x, z] of [[-0.65, -0.45], [0.65, -0.45], [-0.65, 0.45], [0.65, 0.45]]) put(g, cyl(0.06, 0.05, 0.85, 10), mat(c, 0.5), x, 0.43, z);
    put(g, cyl(0.16, 0.12, 0.22, 16), mat(white, 0.3), 0.3, 1.08, 0.1);
    put(g, sphere(0.1), mat('#F2729B', 0.5), 0.3, 1.25, 0.1);
    return g;
  } },
  { id: 'chair', name: 'Chair', size: [0.8, 0.8], colour: 1, build: (c) => {
    const g = new THREE.Group();
    put(g, rbox(0.7, 0.1, 0.7, 0.05), mat(c, 0.5), 0, 0.55, 0);
    put(g, rbox(0.7, 0.7, 0.1, 0.05), mat(c, 0.5), 0, 0.95, -0.3);
    for (const [x, z] of [[-0.28, -0.28], [0.28, -0.28], [-0.28, 0.28], [0.28, 0.28]]) put(g, cyl(0.04, 0.04, 0.52, 8), mat(c, 0.5), x, 0.26, z);
    return g;
  } },
  { id: 'cake', name: 'Birthday cake', size: [0.8, 0.8], colour: 0, build: (c) => {
    const g = new THREE.Group();
    put(g, cyl(0.42, 0.42, 0.06, 24), mat(white, 0.3), 0, 0.03, 0);
    put(g, cyl(0.34, 0.34, 0.3, 24), mat('#FFE4C4', 0.6), 0, 0.2, 0);
    put(g, cyl(0.36, 0.36, 0.08, 24), mat(c, 0.5), 0, 0.37, 0);
    for (let i = 0; i < 3; i++) { put(g, cyl(0.025, 0.025, 0.2, 8), mat('#FFFFFF', 0.4), -0.12 + i * 0.12, 0.5, 0); put(g, sphere(0.04, 8, 6), mat('#FFB020', 0.3, '#FF8A00'), -0.12 + i * 0.12, 0.63, 0); }
    return g;
  } },
  { id: 'fridge', name: 'Fridge', size: [1, 0.9], colour: 6, build: (c) => {
    const g = new THREE.Group();
    put(g, rbox(1, 2.4, 0.9, 0.15), mat(c, 0.25), 0, 1.2, 0);
    put(g, rbox(0.96, 0.03, 0.05, 0.01), mat(metal), 0, 1.55, 0.45);
    for (const y of [1.9, 1.2]) put(g, rbox(0.06, 0.4, 0.06, 0.03), mat(metal, 0.2), 0.36, y, 0.47);
    put(g, sphere(0.08, 10, 8), mat('#E5484D', 0.3), -0.2, 2.0, 0.46);
    return g;
  } },
  { id: 'oven', name: 'Cooker', size: [1, 0.9], colour: 0, build: (c) => {
    const g = new THREE.Group();
    put(g, rbox(1, 1.1, 0.9, 0.1), mat(c, 0.35), 0, 0.55, 0);
    put(g, rbox(0.7, 0.45, 0.05, 0.05), mat(dark, 0.15), 0, 0.5, 0.45);
    for (const [x, z] of [[-0.22, -0.18], [0.22, -0.18], [-0.22, 0.18], [0.22, 0.18]]) put(g, cyl(0.14, 0.14, 0.04, 16), mat(dark, 0.4), x, 1.12, z);
    put(g, cyl(0.22, 0.2, 0.28, 18), mat(metal, 0.2), 0.22, 1.28, -0.18);
    return g;
  } },
  { id: 'counter', name: 'Sink', size: [1.6, 0.9], colour: 4, build: (c) => {
    const g = new THREE.Group();
    put(g, rbox(1.6, 1, 0.9, 0.08), mat(c, 0.45), 0, 0.5, 0);
    put(g, rbox(1.66, 0.1, 0.96, 0.04), mat(white, 0.3), 0, 1.04, 0);
    put(g, rbox(0.7, 0.06, 0.5, 0.05), mat('#9EC9F0', 0.1), 0.2, 1.1, 0);
    put(g, cyl(0.04, 0.04, 0.35, 8), mat(metal, 0.2), 0.2, 1.25, -0.32);
    put(g, rbox(0.04, 0.04, 0.2, 0.02), mat(metal, 0.2), 0.2, 1.42, -0.24);
    for (const x of [-0.4, 0.4]) put(g, sphere(0.05, 8, 6), mat('#FFD84D', 0.3), x, 0.75, 0.46);
    return g;
  } },
  { id: 'tv', name: 'Telly', size: [1.6, 0.6], colour: 7, build: (c) => {
    const g = new THREE.Group();
    put(g, rbox(1.6, 0.6, 0.6, 0.08), mat(c, 0.5), 0, 0.3, 0);
    put(g, rbox(1.4, 0.85, 0.1, 0.06), mat(dark, 0.2), 0, 1.1, -0.1);
    put(g, rbox(1.25, 0.7, 0.02, 0.02), mat('#7DD3FC', 0.1, '#3B8DE8'), 0, 1.1, -0.04, false);
    put(g, sphere(0.12), mat('#FFD84D', 0.4), -0.2, 1.1, 0);
    return g;
  } },
  { id: 'fishtank', name: 'Fish tank', size: [1.2, 0.6], colour: 4, build: (c) => {
    const g = new THREE.Group();
    put(g, rbox(1.2, 0.7, 0.6, 0.06), mat(c, 0.5), 0, 0.35, 0);
    const water = new THREE.MeshStandardMaterial({ color: '#7DD3FC', transparent: true, opacity: 0.55, roughness: 0.05 });
    put(g, rbox(1.1, 0.7, 0.5, 0.05), water, 0, 1.06, 0, false);
    put(g, sphere(0.09), mat('#FFB020', 0.3), -0.2, 1.05, 0.05).scale.set(1.4, 1, 0.6);
    put(g, sphere(0.07), mat('#F2729B', 0.3), 0.25, 1.2, 0).scale.set(1.4, 1, 0.6);
    put(g, cone(0.06, 0.3, 8), mat('#4FAE3E', 0.6), 0.4, 0.85, -0.1);
    return g;
  } },
  { id: 'horse', name: 'Rocking horse', size: [1.4, 0.6], colour: 6, build: (c) => {
    const g = new THREE.Group();
    const rock = put(g, new THREE.TorusGeometry(0.75, 0.06, 8, 30, Math.PI * 0.7), mat('#E5484D', 0.4), 0, 0.82, 0);
    rock.rotation.z = Math.PI + Math.PI * 0.15;
    put(g, rbox(1, 0.4, 0.4, 0.18), mat(c, 0.4), 0, 0.85, 0);
    put(g, rbox(0.3, 0.55, 0.3, 0.12), mat(c, 0.4), 0.45, 1.15, 0).rotation.z = -0.3;
    put(g, rbox(0.45, 0.25, 0.28, 0.1), mat(c, 0.4), 0.6, 1.42, 0);
    put(g, rbox(0.4, 0.12, 0.1, 0.05), mat('#FFB020', 0.5), 0.38, 1.4, 0).rotation.z = -0.6;
    for (const x of [-0.35, 0.35]) put(g, cyl(0.05, 0.05, 0.4, 8), mat(c, 0.4), x, 0.55, 0);
    return g;
  } },
  { id: 'picture', name: 'Picture', size: [1.2, 0.1], wall: true, colour: 4, build: (c) => {
    const g = new THREE.Group();
    put(g, rbox(1.2, 0.9, 0.08, 0.04), mat('#FFD84D', 0.4), 0, 0, 0);
    put(g, rbox(1.0, 0.7, 0.04, 0.02), mat(c, 0.6), 0, 0, 0.03, false);
    put(g, sphere(0.14), mat('#FFF6C8', 0.4), 0.28, 0.16, 0.06, false).scale.z = 0.3;
    put(g, cone(0.32, 0.4, 3), mat('#4FAE3E', 0.7), -0.15, -0.12, 0.06, false).scale.z = 0.2;
    return g;
  } },
  { id: 'clock', name: 'Clock', size: [0.8, 0.1], wall: true, colour: 0, build: (c) => {
    const g = new THREE.Group();
    put(g, cyl(0.4, 0.4, 0.08, 32), mat(c, 0.4), 0, 0, 0).rotation.x = Math.PI / 2;
    put(g, cyl(0.33, 0.33, 0.04, 32), mat(white, 0.3), 0, 0, 0.04, false).rotation.x = Math.PI / 2;
    put(g, rbox(0.04, 0.24, 0.02, 0.01), mat(dark), 0, 0.1, 0.07, false);
    put(g, rbox(0.18, 0.04, 0.02, 0.01), mat(dark), 0.08, 0, 0.07, false);
    return g;
  } },
  { id: 'lights', name: 'Lantern string', size: [2.2, 0.1], wall: true, colour: 2, build: (c) => {
    // Little round paper lanterns in one colour on a cream cord
    const g = new THREE.Group();
    const pts = Array.from({ length: 11 }, (_, i) => new THREE.Vector3(-1.1 + i * 0.22, -Math.sin((i / 10) * Math.PI) * 0.3, 0));
    put(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.012, 6), mat('#F3E9D2', 0.7), 0, 0, 0, false);
    pts.forEach((p, i) => {
      if (!(i % 2)) return;
      put(g, sphere(0.075, 12, 10), mat(c, 0.6, c), p.x, p.y - 0.1, 0.03, false).scale.set(1, 0.85, 1);
      put(g, cyl(0.03, 0.03, 0.03, 8), mat('#F3E9D2', 0.6), p.x, p.y - 0.03, 0.03, false);
    });
    return g;
  } },
];

export const item = (id: string) => ITEMS.find((i) => i.id === id);

/** Picture for a room tab. */
const S = (b: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" class="icon">${b}</svg>`;
export const ROOM_ICONS: Record<string, string> = {
  bedroom: S(`<rect x="6" y="20" width="10" height="34" rx="3" fill="#C98F5E"/><rect x="10" y="36" width="48" height="12" rx="4" fill="#C98F5E"/><rect x="12" y="30" width="44" height="10" rx="4" fill="#3BA7E8"/><rect x="16" y="26" width="14" height="8" rx="4" fill="#fff"/><rect x="12" y="48" width="4" height="8" fill="#A86B3C"/><rect x="52" y="48" width="4" height="8" fill="#A86B3C"/>`),
  kitchen: S(`<rect x="10" y="30" width="44" height="26" rx="5" fill="#F2729B"/><rect x="16" y="38" width="32" height="12" rx="3" fill="#2F3B52"/><ellipse cx="32" cy="24" rx="16" ry="6" fill="#CBD5E1"/><rect x="16" y="18" width="32" height="8" fill="#CBD5E1"/><path d="M24 12c0-4 4-4 4-8M34 12c0-4 4-4 4-8" stroke="#94A3B8" stroke-width="3" fill="none" stroke-linecap="round"/>`),
  lounge: S(`<rect x="6" y="24" width="52" height="18" rx="6" fill="#3BA7E8"/><rect x="4" y="32" width="10" height="20" rx="4" fill="#2F86C9"/><rect x="50" y="32" width="10" height="20" rx="4" fill="#2F86C9"/><rect x="12" y="36" width="40" height="12" rx="4" fill="#7DC4F2"/><rect x="10" y="52" width="4" height="6" fill="#A86B3C"/><rect x="50" y="52" width="4" height="6" fill="#A86B3C"/>`),
};
export const PAINT_ICON = S(`<rect x="10" y="8" width="40" height="18" rx="6" fill="#F2729B"/><rect x="46" y="14" width="8" height="18" rx="3" fill="#94A3B8"/><path d="M50 32H30v8" stroke="#94A3B8" stroke-width="5" fill="none"/><rect x="25" y="38" width="10" height="20" rx="4" fill="#A86B3C"/>`);
export const FLOOR_ICON = S(`<path d="M4 44L32 30l28 14-28 14z" fill="#D9A066"/><path d="M18 37l28 14M32 30l-14 21M46 37l-14 21" stroke="#B9824A" stroke-width="2.5"/>`);
export const ROTATE_ICON = S(`<path d="M48 22A20 20 0 1 0 52 38" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M40 10l14 4-4 14z" fill="#fff"/>`);
