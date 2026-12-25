/**
 * Dream House furniture, rooms, paints and floors. Every piece is built from
 * rounded toy shapes and has one main colour the child can change.
 */
import * as THREE from 'three';
import type { PlayId } from './play';
import { PAL } from '../../core/palette';
import { cone, cyl, mat, put, rbox, sphere } from '../../hub/toy';

export { nearestPaint, V1_COLOUR_MAP } from '../../core/saveSteps';

/** Wall paints: pink, peach, butter, mint, sky and lilac tints, cream, green, teal and orange tints, mint, lilac. */
export const PAINTS = ['#F8B5C4', '#FFDDC6', '#FFF4CA', '#CEEFDA', '#BEE6F4', '#E4D0F6', PAL.cream, '#BDE09C', '#96DED1', '#FACE88', PAL.mint, PAL.lilac];
/** Furniture colours. Their places in this list are saved, so only ever add to the end. */
export const COLOURS: string[] = [PAL.pink, PAL.red, PAL.orange, PAL.yellow, PAL.green, PAL.teal, PAL.blue, PAL.purple, PAL.white, PAL.wood];
export const FLOORS: { id: string; name: string; a: string; b: string }[] = [
  { id: 'wood', name: 'Wooden floor', a: PAL.oak, b: PAL.wood },
  { id: 'check', name: 'Checked tiles', a: PAL.white, b: '#BEE6F4' },
  { id: 'carpet', name: 'Soft carpet', a: PAL.lilac, b: '#E4D0F6' },
  { id: 'grass', name: 'Grassy carpet', a: PAL.grass, b: PAL.green },
  { id: 'pink', name: 'Pink tiles', a: '#F8B5C4', b: PAL.pink },
  { id: 'stone', name: 'Stone tiles', a: PAL.sand, b: PAL.stone },
];

export interface RoomDef { id: string; name: string; wall: string; floor: string }
export const ROOMS: RoomDef[] = [
  { id: 'bedroom', name: 'Bedroom', wall: '#E4D0F6', floor: 'pink' },
  { id: 'kitchen', name: 'Kitchen', wall: '#FFF4CA', floor: 'check' },
  { id: 'lounge', name: 'Living room', wall: '#CEEFDA', floor: 'wood' },
  { id: 'bathroom', name: 'Bathroom', wall: '#BEE6F4', floor: 'check' },
  { id: 'playroom', name: 'Playroom', wall: '#FFDDC6', floor: 'carpet' },
  { id: 'garden', name: 'Garden room', wall: '#FFF8EC', floor: 'grass' },
];

/** Things that belong in each room come first in the tray there. */
export const ROOM_THINGS: Record<string, string[]> = {
  bedroom: ['bed', 'wardrobe', 'teddy', 'lamp', 'toybox'],
  kitchen: ['fridge', 'oven', 'counter', 'table', 'chair', 'cake'],
  lounge: ['sofa', 'armchair', 'tv', 'bookshelf', 'fishtank', 'rug'],
  bathroom: ['bath', 'basin', 'duck', 'mirror', 'towels'],
  playroom: ['slide', 'tent', 'easel', 'drum', 'blocks', 'horse', 'beanbag'],
  garden: ['tree', 'bench', 'flowerbed', 'birdbath', 'birdhouse', 'plant'],
};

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
  /** Its Blender model in public/models/dream/. `build` makes it instead until that has loaded. */
  model?: string;
  /** What happens when your animal plays with it (play.ts). Without one it does a happy wiggle. */
  play?: PlayId;
  /** What a long press does instead. */
  long?: PlayId;
}

const wood = '#D9A066', white = '#FFFFFF', dark = '#2F3B52', metal = '#CBD5E1';

export const ITEMS: ItemDef[] = [
  { id: 'bed', name: 'Bed', size: [2.2, 3], colour: 6, build: (c) => {
    const g = new THREE.Group();
    put(g, rbox(2.2, 0.5, 3, 0.15), mat(wood, 0.6), 0, 0.35, 0);
    put(g, rbox(2.2, 1.4, 0.25, 0.12), mat(c, 0.4), 0, 0.8, -1.4);
    put(g, rbox(2.0, 0.3, 2.7, 0.15), mat(white, 0.7), 0, 0.72, 0.1);
    put(g, rbox(2.06, 0.32, 1.8, 0.16), mat(c, 0.6), 0, 0.78, 0.55);
    put(g, rbox(0.8, 0.22, 0.5, 0.1), mat(white, 0.7), -0.5, 0.95, -0.95);
    put(g, rbox(0.8, 0.22, 0.5, 0.1), mat(white, 0.7), 0.5, 0.95, -0.95);
    return g;
  } },
  { id: 'wardrobe', name: 'Wardrobe', size: [1.6, 0.8], colour: 9, build: (c) => {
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
  { id: 'teddy', name: 'Teddy bear', size: [0.7, 0.6], colour: 9, build: (c) => {
    const g = new THREE.Group();
    put(g, sphere(0.3), mat(c, 0.8), 0, 0.3, 0).scale.set(1, 1.05, 0.9);
    put(g, sphere(0.24), mat(c, 0.8), 0, 0.78, 0);
    for (const x of [-0.17, 0.17]) put(g, sphere(0.09), mat(c, 0.8), x, 0.98, 0);
    put(g, sphere(0.1), mat('#FFC2A1', 0.8), 0, 0.73, 0.19);
    for (const x of [-0.08, 0.08]) put(g, sphere(0.035, 8, 6), mat(dark, 0.2), x, 0.84, 0.2);
    for (const x of [-0.3, 0.3]) put(g, sphere(0.11), mat(c, 0.8), x, 0.36, 0.1);
    put(g, rbox(0.3, 0.08, 0.06, 0.03), mat('#E5484D', 0.4), 0, 0.58, 0.2);
    return g;
  } },
  { id: 'lamp', name: 'Lamp', size: [0.6, 0.6], colour: 3, build: (c) => {
    const g = new THREE.Group();
    put(g, cyl(0.28, 0.32, 0.12, 20), mat(dark, 0.4), 0, 0.06, 0);
    put(g, cyl(0.04, 0.04, 1.7, 10), mat(metal, 0.3), 0, 0.9, 0);
    put(g, cyl(0.25, 0.42, 0.5, 24), mat(c, 0.5, c), 0, 1.85, 0);
    return g;
  } },
  { id: 'plant', name: 'Plant', size: [0.7, 0.7], colour: 4, build: (c) => {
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
  { id: 'bookshelf', name: 'Bookshelf', size: [1.6, 0.6], colour: 9, build: (c) => {
    const g = new THREE.Group();
    put(g, rbox(1.6, 2.2, 0.6, 0.08), mat(c, 0.6), 0, 1.1, 0);
    const books = ['#E5484D', '#3BA7E8', '#FFD84D', '#7BC74D', '#8B5CF6', '#F2729B'];
    for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) put(g, rbox(0.2, 0.5, 0.4, 0.04), mat(books[(i + row * 2) % 6], 0.5), -0.55 + i * 0.27, 0.45 + row * 0.66, 0.12);
    return g;
  } },
  { id: 'sofa', name: 'Sofa', size: [2.4, 1], colour: 6, build: (c) => {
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
  { id: 'beanbag', name: 'Beanbag', size: [1, 1], colour: 3, build: (c) => {
    const g = new THREE.Group();
    put(g, sphere(0.55, 24, 16), mat(c, 0.8), 0, 0.38, 0).scale.set(1, 0.7, 1);
    put(g, sphere(0.4, 24, 16), mat(c, 0.8), 0, 0.6, -0.25).scale.set(1, 0.9, 0.7);
    return g;
  } },
  { id: 'table', name: 'Table', size: [1.6, 1.2], colour: 9, build: (c) => {
    const g = new THREE.Group();
    put(g, rbox(1.6, 0.14, 1.2, 0.06), mat(c, 0.5), 0, 0.9, 0);
    for (const [x, z] of [[-0.65, -0.45], [0.65, -0.45], [-0.65, 0.45], [0.65, 0.45]]) put(g, cyl(0.06, 0.05, 0.85, 10), mat(c, 0.5), x, 0.43, z);
    put(g, cyl(0.16, 0.12, 0.22, 16), mat(white, 0.3), 0.3, 1.08, 0.1);
    put(g, sphere(0.1), mat('#F2729B', 0.5), 0.3, 1.25, 0.1);
    return g;
  } },
  { id: 'chair', name: 'Chair', size: [0.8, 0.8], colour: 2, build: (c) => {
    const g = new THREE.Group();
    put(g, rbox(0.7, 0.1, 0.7, 0.05), mat(c, 0.5), 0, 0.55, 0);
    put(g, rbox(0.7, 0.7, 0.1, 0.05), mat(c, 0.5), 0, 0.95, -0.3);
    for (const [x, z] of [[-0.28, -0.28], [0.28, -0.28], [-0.28, 0.28], [0.28, 0.28]]) put(g, cyl(0.04, 0.04, 0.52, 8), mat(c, 0.5), x, 0.26, z);
    return g;
  } },
  { id: 'cake', name: 'Cake for tea', size: [0.8, 0.8], colour: 0, build: (c) => {
    const g = new THREE.Group();
    put(g, cyl(0.42, 0.42, 0.06, 24), mat(white, 0.3), 0, 0.03, 0);
    put(g, cyl(0.34, 0.34, 0.3, 24), mat('#FFC2A1', 0.6), 0, 0.2, 0);
    put(g, cyl(0.36, 0.36, 0.08, 24), mat(c, 0.5), 0, 0.37, 0);
    // A strawberry on top
    put(g, sphere(0.1, 14, 10), mat('#E5484D', 0.35), 0, 0.49, 0).scale.set(1, 1.15, 1);
    put(g, cyl(0.02, 0.09, 0.05, 6), mat('#5DB143', 0.5), 0, 0.6, 0);
    return g;
  } },
  { id: 'fridge', name: 'Fridge', size: [1, 0.9], colour: 8, build: (c) => {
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
  { id: 'counter', name: 'Sink', size: [1.6, 0.9], colour: 6, build: (c) => {
    const g = new THREE.Group();
    put(g, rbox(1.6, 1, 0.9, 0.08), mat(c, 0.45), 0, 0.5, 0);
    put(g, rbox(1.66, 0.1, 0.96, 0.04), mat(white, 0.3), 0, 1.04, 0);
    put(g, rbox(0.7, 0.06, 0.5, 0.05), mat('#BFE6FF', 0.1), 0.2, 1.1, 0);
    put(g, cyl(0.04, 0.04, 0.35, 8), mat(metal, 0.2), 0.2, 1.25, -0.32);
    put(g, rbox(0.04, 0.04, 0.2, 0.02), mat(metal, 0.2), 0.2, 1.42, -0.24);
    for (const x of [-0.4, 0.4]) put(g, sphere(0.05, 8, 6), mat('#FFD84D', 0.3), x, 0.75, 0.46);
    return g;
  } },
  { id: 'tv', name: 'Telly', size: [1.6, 0.6], colour: 9, build: (c) => {
    const g = new THREE.Group();
    put(g, rbox(1.6, 0.6, 0.6, 0.08), mat(c, 0.5), 0, 0.3, 0);
    put(g, rbox(1.4, 0.85, 0.1, 0.06), mat(dark, 0.2), 0, 1.1, -0.1);
    put(g, rbox(1.25, 0.7, 0.02, 0.02), mat('#7DD3FC', 0.1, '#3BA7E8'), 0, 1.1, -0.04, false);
    put(g, sphere(0.12), mat('#FFD84D', 0.4), -0.2, 1.1, 0);
    return g;
  } },
  { id: 'fishtank', name: 'Fish tank', size: [1.2, 0.6], colour: 6, build: (c) => {
    const g = new THREE.Group();
    put(g, rbox(1.2, 0.7, 0.6, 0.06), mat(c, 0.5), 0, 0.35, 0);
    const water = new THREE.MeshStandardMaterial({ color: '#7DD3FC', transparent: true, opacity: 0.55, roughness: 0.05 });
    put(g, rbox(1.1, 0.7, 0.5, 0.05), water, 0, 1.06, 0, false);
    put(g, sphere(0.09), mat('#F5A524', 0.3), -0.2, 1.05, 0.05).scale.set(1.4, 1, 0.6);
    put(g, sphere(0.07), mat('#F2729B', 0.3), 0.25, 1.2, 0).scale.set(1.4, 1, 0.6);
    put(g, cone(0.06, 0.3, 8), mat('#5DB143', 0.6), 0.4, 0.85, -0.1);
    return g;
  } },
  { id: 'horse', name: 'Rocking horse', size: [1.4, 0.6], colour: 8, build: (c) => {
    const g = new THREE.Group();
    const rock = put(g, new THREE.TorusGeometry(0.75, 0.06, 8, 30, Math.PI * 0.7), mat('#E5484D', 0.4), 0, 0.82, 0);
    rock.rotation.z = Math.PI + Math.PI * 0.15;
    put(g, rbox(1, 0.4, 0.4, 0.18), mat(c, 0.4), 0, 0.85, 0);
    put(g, rbox(0.3, 0.55, 0.3, 0.12), mat(c, 0.4), 0.45, 1.15, 0).rotation.z = -0.3;
    put(g, rbox(0.45, 0.25, 0.28, 0.1), mat(c, 0.4), 0.6, 1.42, 0);
    put(g, rbox(0.4, 0.12, 0.1, 0.05), mat('#F5A524', 0.5), 0.38, 1.4, 0).rotation.z = -0.6;
    for (const x of [-0.35, 0.35]) put(g, cyl(0.05, 0.05, 0.4, 8), mat(c, 0.4), x, 0.55, 0);
    return g;
  } },
  { id: 'picture', name: 'Picture', size: [1.2, 0.1], wall: true, colour: 6, build: (c) => {
    const g = new THREE.Group();
    put(g, rbox(1.2, 0.9, 0.08, 0.04), mat('#FFD84D', 0.4), 0, 0, 0);
    put(g, rbox(1.0, 0.7, 0.04, 0.02), mat(c, 0.6), 0, 0, 0.03, false);
    put(g, sphere(0.14), mat('#FFF1A8', 0.4), 0.28, 0.16, 0.06, false).scale.z = 0.3;
    put(g, cone(0.32, 0.4, 3), mat('#5DB143', 0.7), -0.15, -0.12, 0.06, false).scale.z = 0.2;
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
  { id: 'lights', name: 'Lantern string', size: [2.2, 0.1], wall: true, colour: 3, build: (c) => {
    // Little round paper lanterns in one colour on a cream cord
    const g = new THREE.Group();
    const pts = Array.from({ length: 11 }, (_, i) => new THREE.Vector3(-1.1 + i * 0.22, -Math.sin((i / 10) * Math.PI) * 0.3, 0));
    put(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.012, 6), mat('#FFF4DC', 0.7), 0, 0, 0, false);
    pts.forEach((p, i) => {
      if (!(i % 2)) return;
      put(g, sphere(0.075, 12, 10), mat(c, 0.6, c), p.x, p.y - 0.1, 0.03, false).scale.set(1, 0.85, 1);
      put(g, cyl(0.03, 0.03, 0.03, 8), mat('#FFF4DC', 0.6), p.x, p.y - 0.03, 0.03, false);
    });
    return g;
  } },
  // Bathroom
  { id: 'bath', name: 'Bath', size: [2.4, 1.2], colour: 8, build: (c) => {
    const g = new THREE.Group();
    put(g, rbox(2.4, 0.9, 1.2, 0.35), mat(c, 0.3), 0, 0.55, 0);
    put(g, rbox(2.1, 0.2, 0.9, 0.2), mat('#7DD3FC', 0.1), 0, 0.92, 0, false);
    for (let i = 0; i < 5; i++) put(g, sphere(0.14 + (i % 2) * 0.05, 10, 8), mat(white, 0.6), -0.7 + i * 0.32, 1.05, -0.1 + (i % 3) * 0.1, false);
    for (const x of [-1, 1]) for (const z of [-0.45, 0.45]) put(g, sphere(0.1, 10, 8), mat('#FFD84D', 0.3), x, 0.1, z);
    put(g, cyl(0.05, 0.05, 0.5, 8), mat(metal, 0.2), -1.05, 1.2, -0.45);
    put(g, cyl(0.05, 0.05, 0.3, 8), mat(metal, 0.2), -0.92, 1.42, -0.45).rotation.z = Math.PI / 2;
    return g;
  } },
  { id: 'duck', name: 'Bath duck', size: [0.6, 0.6], colour: 3, build: (c) => {
    const g = new THREE.Group();
    put(g, sphere(0.3), mat(c, 0.3), 0, 0.28, 0).scale.set(1, 0.8, 1.25);
    put(g, sphere(0.2), mat(c, 0.3), 0, 0.62, 0.15);
    put(g, cone(0.08, 0.18, 10), mat('#F5A524', 0.4), 0, 0.6, 0.38).rotation.x = Math.PI / 2;
    for (const x of [-0.09, 0.09]) put(g, sphere(0.035, 8, 6), mat(dark, 0.2), x, 0.7, 0.3);
    return g;
  } },
  { id: 'basin', name: 'Wash basin', size: [1, 0.7], colour: 8, build: (c) => {
    const g = new THREE.Group();
    put(g, cyl(0.16, 0.22, 0.9, 16), mat(c, 0.3), 0, 0.45, 0);
    put(g, cyl(0.5, 0.35, 0.3, 24), mat(c, 0.3), 0, 1.0, 0);
    put(g, cyl(0.42, 0.42, 0.05, 24), mat('#BFE6FF', 0.1), 0, 1.13, 0, false);
    put(g, cyl(0.04, 0.04, 0.3, 8), mat(metal, 0.2), 0, 1.28, -0.32);
    return g;
  } },
  { id: 'mirror', name: 'Mirror', size: [1, 0.1], wall: true, colour: 2, build: (c) => {
    const g = new THREE.Group();
    put(g, cyl(0.5, 0.5, 0.08, 32), mat(c, 0.4), 0, 0, 0).rotation.x = Math.PI / 2;
    put(g, cyl(0.42, 0.42, 0.05, 32), new THREE.MeshPhysicalMaterial({ color: '#BFE6FF', roughness: 0.05, metalness: 0.6 }), 0, 0, 0.04, false).rotation.x = Math.PI / 2;
    put(g, rbox(0.12, 0.3, 0.02, 0.01), mat(white, 0.2), -0.15, 0.12, 0.07, false).rotation.z = 0.5;
    return g;
  } },
  { id: 'towels', name: 'Towels', size: [1.2, 0.1], wall: true, colour: 0, build: (c) => {
    const g = new THREE.Group();
    put(g, cyl(0.04, 0.04, 1.2, 8), mat(metal, 0.2), 0, 0.3, 0.08).rotation.z = Math.PI / 2;
    put(g, rbox(0.5, 0.8, 0.06, 0.04), mat(c, 0.9), -0.28, -0.05, 0.1);
    put(g, rbox(0.5, 0.65, 0.06, 0.04), mat(white, 0.9), 0.28, 0.02, 0.1);
    for (const y of [-0.3, -0.2]) put(g, rbox(0.5, 0.04, 0.07, 0.01), mat(white, 0.9), -0.28, y, 0.11, false);
    return g;
  } },
  // Playroom
  { id: 'slide', name: 'Slide', size: [1, 2.4], colour: 6, build: (c) => {
    const g = new THREE.Group();
    put(g, rbox(1, 0.12, 1, 0.05), mat('#FFD84D', 0.4), 0, 1.5, -0.8);
    for (const x of [-0.42, 0.42]) for (const z of [-1.25, -0.35]) put(g, cyl(0.06, 0.06, 1.5, 8), mat('#E5484D', 0.4), x, 0.75, z);
    for (let i = 0; i < 4; i++) put(g, rbox(0.84, 0.06, 0.1, 0.02), mat('#E5484D', 0.4), 0, 0.3 + i * 0.32, -1.25);
    const sl = put(g, rbox(0.8, 0.08, 1.9, 0.04), mat(c, 0.3), 0, 0.8, 0.45); sl.rotation.x = 0.68;
    for (const x of [-0.42, 0.42]) { const r = put(g, rbox(0.06, 0.18, 1.9, 0.03), mat(c, 0.3), x, 0.88, 0.45); r.rotation.x = 0.68; }
    return g;
  } },
  { id: 'tent', name: 'Play tent', size: [1.8, 1.6], colour: 2, build: (c) => {
    const g = new THREE.Group();
    const t = put(g, cone(1.0, 1.9, 4), mat(c, 0.7), 0, 0.95, 0); t.rotation.y = Math.PI / 4;
    put(g, cone(0.42, 1.1, 3), mat(dark, 0.8), 0, 0.55, 0.56, false).rotation.y = Math.PI;
    put(g, cyl(0.03, 0.03, 0.4, 6), mat(wood), 0, 2.05, 0);
    put(g, rbox(0.3, 0.18, 0.02, 0.02), mat('#E5484D', 0.4), 0.15, 2.15, 0, false);
    return g;
  } },
  { id: 'easel', name: 'Painting easel', size: [1, 0.8], colour: 4, build: (c) => {
    const g = new THREE.Group();
    for (const x of [-0.35, 0.35]) { const l = put(g, cyl(0.04, 0.04, 1.9, 8), mat(wood, 0.6), x, 0.9, 0); l.rotation.z = x > 0 ? -0.12 : 0.12; }
    put(g, cyl(0.04, 0.04, 1.8, 8), mat(wood, 0.6), 0, 0.85, -0.35).rotation.x = -0.25;
    put(g, rbox(0.9, 0.7, 0.04, 0.02), mat(white, 0.7), 0, 1.25, 0.06);
    put(g, sphere(0.14), mat(c, 0.5), -0.15, 1.3, 0.09, false).scale.z = 0.2;
    put(g, sphere(0.1), mat('#3BA7E8', 0.5), 0.18, 1.4, 0.09, false).scale.z = 0.2;
    put(g, rbox(0.6, 0.06, 0.06, 0.02), mat('#E5484D', 0.5), 0, 1.0, 0.09, false);
    put(g, rbox(0.9, 0.06, 0.18, 0.02), mat(wood, 0.6), 0, 0.88, 0.1);
    return g;
  } },
  { id: 'drum', name: 'Toy drum', size: [0.8, 0.8], colour: 0, build: (c) => {
    const g = new THREE.Group();
    put(g, cyl(0.38, 0.38, 0.5, 24), mat(c, 0.4), 0, 0.25, 0);
    for (const y of [0.04, 0.48]) put(g, cyl(0.4, 0.4, 0.06, 24), mat('#FFD84D', 0.4), 0, y, 0);
    put(g, cyl(0.36, 0.36, 0.02, 24), mat(white, 0.6), 0, 0.52, 0, false);
    for (const x of [-0.12, 0.12]) { const st = put(g, cyl(0.025, 0.025, 0.5, 6), mat(wood), x, 0.6, 0.1, false); st.rotation.set(0.9, 0, x * 4); }
    return g;
  } },
  { id: 'blocks', name: 'Toy bricks', size: [0.9, 0.9], colour: 6, build: (c) => {
    const g = new THREE.Group();
    const cols = [c, '#E5484D', '#FFD84D', '#7BC74D'];
    const at: [number, number, number][] = [[-0.2, 0.15, -0.15], [0.2, 0.15, -0.1], [0, 0.15, 0.22], [0, 0.45, -0.1]];
    at.forEach(([x, y, z], i) => { const b = put(g, rbox(0.3, 0.3, 0.3, 0.05), mat(cols[i], 0.4), x, y, z); b.rotation.y = i * 0.5; put(g, cyl(0.06, 0.06, 0.06, 10), mat(cols[i], 0.4), x, y + 0.18, z); });
    return g;
  } },
  // Garden room
  { id: 'bench', name: 'Garden bench', size: [2, 0.8], colour: 4, build: (c) => {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) put(g, rbox(2, 0.08, 0.2, 0.03), mat(c, 0.6), 0, 0.5, -0.22 + i * 0.22);
    for (let i = 0; i < 2; i++) put(g, rbox(2, 0.2, 0.06, 0.03), mat(c, 0.6), 0, 0.8 + i * 0.28, -0.36);
    for (const x of [-0.85, 0.85]) { put(g, rbox(0.1, 0.5, 0.7, 0.03), mat(dark, 0.5), x, 0.25, 0); put(g, rbox(0.1, 0.7, 0.08, 0.03), mat(dark, 0.5), x, 0.85, -0.36); }
    return g;
  } },
  { id: 'flowerbed', name: 'Flower bed', size: [1.8, 0.8], colour: 0, build: (c) => {
    const g = new THREE.Group();
    put(g, rbox(1.8, 0.35, 0.8, 0.1), mat('#A86B3C', 0.7), 0, 0.17, 0);
    put(g, rbox(1.66, 0.08, 0.66, 0.04), mat('#A86B3C', 0.9), 0, 0.36, 0, false);
    for (let i = 0; i < 6; i++) {
      const x = -0.65 + i * 0.26, z = (i % 2) * 0.2 - 0.1;
      put(g, cyl(0.025, 0.025, 0.4, 6), mat('#5DB143', 0.6), x, 0.56, z, false);
      put(g, sphere(0.11, 12, 10), mat(i % 2 ? c : '#FFD84D', 0.5), x, 0.78, z);
    }
    return g;
  } },
  { id: 'birdbath', name: 'Bird bath', size: [0.9, 0.9], colour: 6, build: (c) => {
    const g = new THREE.Group();
    put(g, cyl(0.3, 0.4, 0.12, 20), mat('#D9C9A8', 0.7), 0, 0.06, 0);
    put(g, cyl(0.1, 0.14, 0.9, 14), mat('#D9C9A8', 0.7), 0, 0.55, 0);
    put(g, cyl(0.45, 0.3, 0.16, 24), mat('#D9C9A8', 0.7), 0, 1.06, 0);
    put(g, cyl(0.38, 0.38, 0.03, 24), mat(c, 0.1), 0, 1.13, 0, false);
    const bird = new THREE.Group(); bird.position.set(0.3, 1.16, 0.1);
    put(bird, sphere(0.1), mat('#E5484D', 0.5), 0, 0.08, 0).scale.set(1, 0.9, 1.3);
    put(bird, sphere(0.07), mat('#E5484D', 0.5), 0, 0.17, 0.08);
    put(bird, cone(0.025, 0.06, 6), mat('#F5A524', 0.4), 0, 0.17, 0.16).rotation.x = Math.PI / 2;
    g.add(bird);
    return g;
  } },
  { id: 'tree', name: 'Little tree', size: [1, 1], colour: 4, build: (c) => {
    const g = new THREE.Group();
    put(g, cyl(0.38, 0.3, 0.45, 18), mat('#D9774B', 0.6), 0, 0.22, 0);
    put(g, cyl(0.07, 0.09, 1.3, 8), mat('#A86B3C', 0.7), 0, 1.0, 0);
    put(g, sphere(0.55, 18, 14), mat(c, 0.6), 0, 1.8, 0);
    for (const [x, y, z] of [[0.35, 1.6, 0.25], [-0.32, 1.7, 0.2], [0.1, 2.15, 0.1]]) put(g, sphere(0.32, 14, 10), mat(c, 0.6), x, y, z);
    for (const [x, y, z] of [[0.3, 1.9, 0.45], [-0.25, 1.55, 0.45]]) put(g, sphere(0.08, 10, 8), mat('#E5484D', 0.4), x, y, z);
    return g;
  } },
  { id: 'birdhouse', name: 'Bird box', size: [0.8, 0.1], wall: true, colour: 6, build: (c) => {
    const g = new THREE.Group();
    put(g, rbox(0.55, 0.6, 0.4, 0.05), mat(c, 0.5), 0, 0, 0.2);
    const roof = put(g, cone(0.5, 0.35, 4), mat('#E5484D', 0.5), 0, 0.45, 0.2); roof.rotation.y = Math.PI / 4;
    put(g, cyl(0.1, 0.1, 0.05, 16), mat(dark, 0.8), 0, 0.05, 0.41, false).rotation.x = Math.PI / 2;
    put(g, cyl(0.025, 0.025, 0.15, 6), mat(wood), 0, -0.15, 0.48).rotation.x = Math.PI / 2;
    return g;
  } },
];

/** Pieces with a Blender model (art/blender/dream/). Add each as it is made. */
export const MODELLED: string[] = [
  'bed', 'wardrobe', 'toybox', 'teddy', 'lamp', 'plant', 'rug', 'bookshelf', 'sofa', 'armchair',
  'beanbag', 'table', 'chair', 'cake', 'fridge', 'oven', 'counter', 'tv', 'fishtank', 'horse',
  'picture', 'clock', 'lights', 'bath', 'duck', 'basin', 'mirror', 'towels', 'slide', 'tent',
  'easel', 'drum', 'blocks', 'bench', 'flowerbed', 'birdbath', 'tree', 'birdhouse',
];
for (const i of ITEMS) if (MODELLED.includes(i.id)) i.model = i.id;

/** What each piece does. */
const PLAYS: Record<string, PlayId> = {
  bed: 'sleep', wardrobe: 'peek', toybox: 'peek', teddy: 'cuddle', lamp: 'glow', plant: 'sway', rug: 'dance', bookshelf: 'read',
  sofa: 'sit', armchair: 'sit', beanbag: 'flump', table: 'wiggle', chair: 'sit', cake: 'yum', fridge: 'fridge', oven: 'cook', counter: 'wash',
  tv: 'watch', fishtank: 'fish', horse: 'rock', picture: 'shine', clock: 'tick', lights: 'glow', bath: 'splash', duck: 'squeak', basin: 'wash',
  mirror: 'shine', towels: 'sway', slide: 'slide', tent: 'peek', easel: 'paint', drum: 'drum', blocks: 'tumble', bench: 'sit', flowerbed: 'sway',
  birdbath: 'bird', tree: 'sway', birdhouse: 'bird',
};
for (const i of ITEMS) { i.play = PLAYS[i.id]; if (i.id === 'bed') i.long = 'bounce'; }

/** The pieces every child has had from the start, so they are always theirs. */
export const V1_ITEMS = ITEMS.map((i) => i.id);
export const item = (id: string) => ITEMS.find((i) => i.id === id);

/** A picture for a button. */
const S = (b: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" class="icon">${b}</svg>`;
/** The same, with an ink line round every shape, as all the icons have. A white gleam goes on last, with no line. */
const I = (b: string, gleam = '') => S(`<g stroke="#23324A" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${b}</g>${gleam && `<path d="${gleam}" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>`}`);
/** Picture for a room tab. */
export const ROOM_ICONS: Record<string, string> = {
  bedroom: I('<path d="M50 44h6v12h-6zM8 48h6v8H8z" fill="#A86B3C"/><rect x="6" y="12" width="9" height="38" rx="4" fill="#D9A066"/><rect x="13" y="24" width="17" height="13" rx="6" fill="#FFFFFF"/><path d="M13 36c0-3 2-5 5-5h32c5 0 8 3 8 8v9H13z" fill="#F2729B"/><path d="M26 31h9v17h-9z" fill="#FFC2A1"/>', 'M43 36h7'),
  kitchen: I('<path d="M24 11c-3-3 3-4 0-7M38 11c-3-3 3-4 0-7" fill="none"/><path d="M14 18h36v7c0 4-3 7-7 7H21c-4 0-7-3-7-7z" fill="#CBD5E1"/><path d="M9 21h5M50 21h5" fill="none"/><rect x="10" y="32" width="44" height="26" rx="5" fill="#2EC4B6"/><rect x="18" y="40" width="28" height="12" rx="3" fill="#FFD84D"/>', 'M20 23v3'),
  lounge: I('<path d="M12 50v8M52 50v8" stroke-width="5"/><path d="M13 34V20c0-5 3-8 8-8h22c5 0 8 3 8 8v14z" fill="#3BA7E8"/><path d="M32 13v20" fill="none"/><rect x="13" y="32" width="38" height="13" rx="4" fill="#7DD3FC"/><path d="M4 34c0-4 3-7 6-7s6 3 6 7v8h32v-8c0-4 3-7 6-7s6 3 6 7v14c0 3-2 5-5 5H9c-3 0-5-2-5-5z" fill="#3BA7E8"/>', 'M20 18h6'),
  bathroom: I('<path d="M16 52l-3 6M48 52l3 6" stroke-width="5"/><path d="M36 30c-5-2-6-8-2-11 1-6 11-7 12 0l6 2-6 3c4 2 5 5 3 7z" fill="#FFD84D"/><circle cx="41" cy="19" r=".8" fill="#23324A"/><circle cx="15" cy="21" r="6" fill="#FFFFFF"/><circle cx="25" cy="13" r="4.5" fill="#FFFFFF"/><path d="M9 32h46v7c0 8-5 14-13 14H22c-8 0-13-6-13-14z" fill="#FFFFFF"/><rect x="4" y="28" width="56" height="7" rx="3.500" fill="#F2729B"/>'),
  playroom: I('<path d="M19 13L11 58M27 13l3 45M14 42h15M17 28h11" fill="none" stroke-width="4"/><path d="M17 10h13c9 0 8 13 14 23 4 8 9 12 17 12v11c-15 0-23-8-28-18-4-9-5-14-9-14h-7z" fill="#E5484D"/><rect x="42" y="8" width="14" height="14" rx="3" fill="#FFD84D"/>', 'M24 15h5'),
  garden: I('<path d="M27 32h10v18H27z" fill="#A86B3C"/><path d="M32 5c9 0 13 6 12 11 7 1 9 8 6 13-2 5-8 6-12 4-4 3-9 3-12 0-4 2-10 1-12-4-3-5-1-12 6-13C19 11 23 5 32 5z" fill="#7BC74D"/><circle cx="25" cy="24" r="3" fill="#E5484D"/><circle cx="39" cy="19" r="3" fill="#E5484D"/><path d="M4 58V52c4-6 9-7 14-6 9-5 19-5 28 0 6-1 11 0 14 6v6z" fill="#5DB143"/><circle cx="14" cy="42" r="4.500" fill="#F2729B"/><circle cx="51" cy="42" r="4.500" fill="#FFD84D"/>', 'M27 12c1-1 3-2 5-2'),
};
export const PAINT_ICON = I('<path d="M50 17h4c3 0 5 2 5 5v5c0 3-2 5-5 5H31v7" fill="none" stroke-width="4"/><rect x="6" y="8" width="44" height="18" rx="6" fill="#F2729B"/><rect x="25" y="38" width="12" height="20" rx="4" fill="#D9A066"/>', 'M13 14h9');
export const FLOOR_ICON = I('<path d="M4 38l28-15 28 15-28 15z" fill="#FFF9EE"/><path d="M18 30.500L32 23l14 7.500L32 38zM18 45.500L32 38l14 7.500L32 53z" fill="#9EE6C9"/><path d="M4 38l14-7.500L32 38l-14 7.500zM32 38l14-7.500L60 38l-14 7.500z" fill="#F2729B"/>');
/** A curved arrow going back, in ink because its button is white. */
export const HOUSE_ICON = '<svg viewBox="0 0 64 64" class="icon" aria-hidden="true"><path d="M8 28 32 8l24 20v28H8z" fill="#F2729B" stroke="#23324A" stroke-width="4" stroke-linejoin="round"/><path d="M15 30h14v10H15zM35 30h14v10H35zM15 43h14v10H15zM35 43h14v10H35z" fill="#FFF9EE" stroke="#23324A" stroke-width="3" stroke-linejoin="round"/></svg>';
export const UNDO_ICON = S(`<path d="M20 24h20a13 13 0 0 1 0 26H26" fill="none" stroke="#23324A" stroke-width="7" stroke-linecap="round"/><path d="M26 10L10 24l16 14z" fill="#23324A" stroke="#23324A" stroke-width="4" stroke-linejoin="round"/>`);
export const ROTATE_ICON = S(`<path d="M48 22A20 20 0 1 0 52 38" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M40 10l14 4-4 14z" fill="#fff"/>`);
