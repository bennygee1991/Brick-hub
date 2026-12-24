/**
 * French Town: a sunny town square to walk round (thumb stick, arrow keys, or
 * tap where to go). Walk up to a door, or tap a building, to go in: the
 * school, the bakery, the house, the station, the market stalls and the park.
 * Lucie, the guide, says hello and explains each place. Each place's job
 * gives a stamp in the child's passport.
 */
import * as THREE from 'three';
import { pickRay } from '../../core/bake';
import { isCalm } from '../../core/calm';
import { sfx, tune } from '../../core/audio';
import { buildAvatar, profileAvatar } from '../../core/avatar3d';
import { createStage } from '../../core/engine';
import { cloneModel, loadSome, recolour } from '../../core/models';
import { input } from '../../core/input';
import { batterySaver } from '../../core/saver';
import { getSave } from '../../core/state';
import { signSprite } from '../../hub/signs';
import { cone, cyl, mat, mergeStatic, put, rbox, sphere } from '../../hub/toy';
import { progressFor, settingsFor, touchProgress, type Child, type Ticket } from '../../family/family';
import { button, h, htmlEl, toast } from '../../ui/dom';
import { touchControls } from '../../ui/touchControls';
import { hush, loadFrenchClips, readyClips, speak } from '../speech';
import * as A from './art';
import { countRound } from '../practice';
import { levelFor } from '../learning';
import { openCarnet } from './carnet';
import { errandsFor, tickErrand } from './errands';
import { listePanel, postcard } from './liste';
import { dressPictures, readyScene } from './scenes';
import { openPassport } from './passport';
import { CARNET_ICON, openPlace } from './place';
import { STAMPS_IN_ALL, frenchOf, hasStamp, stampCount } from './save';
import { TOWN_LINES, placeLines } from './lines';
import { thenFr } from './say';
import { PLACES, type Place, type PlaceId } from './words';

interface Spot { id: PlaceId; door: THREE.Vector3; stand: THREE.Vector3; group: THREE.Object3D; sign: THREE.Sprite; near: boolean }
interface Block { x0: number; x1: number; z0: number; z1: number }

/** What the square is made of (art/blender/french). Any that does not load is built in code below. */
const MODELS = ['place_base', 'fontaine', 'lampadaire', 'banc', 'bac_fleurs', 'table_parasol', 'guirlande', 'train', 'ecole', 'boulangerie', 'maison', 'gare', 'marche_stalls', 'parc'];

const BOUNDS = { x0: -13.2, x1: 13.2, z0: -6.2, z1: 4.4 };

export function openFrenchTown(parent: HTMLElement, o: { child: Child; rng?: () => number; onClose(sum: { ticket: Ticket | null }): void }): () => void {
  const c = o.child;
  const young = c.track === 'rocket';
  const rng = o.rng ?? Math.random;
  let ticket: Ticket | null = null;
  void loadFrenchClips().then(() => readyClips(TOWN_LINES));
  /** Places whose French has been fetched, on the way to the door. */
  const heardOf = new Set<PlaceId>();
  const fetchFor = (id: PlaceId) => { if (!heardOf.has(id)) { heardOf.add(id); readyClips(placeLines(id)); readyScene(PLACES.find((p) => p.id === id)!); } };
  const root = h('div', { class: `ft${young ? ' young' : ''}`, role: 'dialog', 'aria-label': 'French Town', tabindex: '-1' });
  parent.append(root);
  const stage3 = createStage(root, { sky: '#BFE6FF', fov: 42, rest: () => busy() });
  function busy() { return !!root.querySelector('.hw-round, .ft-passport, .ft-carnet, .ft-post'); }
  const { scene, camera, sun } = stage3;
  scene.fog = new THREE.Fog('#D6EEFF', 30, 70);
  sun.position.set(-6, 14, 10);
  sun.shadow.camera.left = -18; sun.shadow.camera.right = 18; sun.shadow.camera.top = 16; sun.shadow.camera.bottom = -16;

  // ---------------------------------------------------------------- the square
  const world = new THREE.Group();
  scene.add(world);
  /** Stands a finished model in `g`. False if it is not here, and the code-made one is needed. */
  const stand = (g: THREE.Object3D, name: string, x = 0, z = 0, ry = 0, y = 0): THREE.Object3D | null => {
    const m = cloneModel('french', name, { lod: false });
    if (m) { m.position.set(x, y, z); m.rotation.y = ry; g.add(m); }
    return m;
  };
  const spray = new THREE.Group();
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; const d = put(spray, sphere(0.09, 8, 6), mat('#BFE6FF', 0.1, '#7DD3FC'), Math.cos(a) * 0.7, 1.9, Math.sin(a) * 0.7, false); d.userData.a = a; }
  scene.add(spray);
  const TUBS = [[-3, 4.9, '#E5484D'], [3, 4.9, '#F2729B'], [-11.5, 4.9, '#FFD84D'], [11.5, 4.9, '#8B5CF6']] as const;
  function ground() {
    put(world, rbox(60, 0.4, 40, 0.1, 1), mat('#86CC63', 0.95), 0, -0.2, -6, false);
    // Cobbles: a warm stone square with a pattern of slabs
    put(world, rbox(28, 0.06, 15, 0.03, 1), mat('#D9C9A8', 0.9), 0, 0.02, 0.2, false);
    for (let x = -13; x <= 13; x += 1.3) for (let z = -6.3; z <= 6.6; z += 1.3) {
      if ((Math.round(x * 3) + Math.round(z * 3)) % 4 === 0) put(world, rbox(1.2, 0.02, 1.2, 0.02, 1), mat('#D9C9A8', 0.9), x, 0.06, z, false);
    }
    // Rooftops and trees beyond
    for (let x = -26; x <= 26; x += 3.4) {
      const hgt = 4 + Math.abs(Math.sin(x)) * 3;
      put(world, rbox(3.2, hgt, 3, 0.1, 1), mat(['#FFF8EC', '#C9A7FF', '#9EE6C9', '#FFC2A1'][Math.abs(Math.round(x)) % 4], 0.85), x, hgt / 2, -15, false);
      put(world, cone(2.4, 1.6, 4), mat('#66768D', 0.7), x, hgt + 0.8, -15, false).rotation.y = Math.PI / 4;
    }
    for (const [x, z] of [[-17, -2], [-18, 4], [17, -3], [18, 3.5], [-15, -9], [15, -9]]) {
      put(world, cyl(0.25, 0.35, 2.2, 10), mat('#A86B3C', 0.85), x, 1.1, z);
      put(world, sphere(1.5, 16, 12), mat('#5DB143', 0.85), x, 3, z);
    }
  }
  // A fountain in the middle
  function fountain() {
    put(world, cyl(2.0, 2.2, 0.6, 32), mat('#D9C9A8', 0.7), 0, 0.3, 0);
    put(world, cyl(1.75, 1.75, 0.08, 32), mat('#7DD3FC', 0.1, '#3BA7E8'), 0, 0.58, 0, false);
    put(world, cyl(0.25, 0.35, 1.3, 16), mat('#D9C9A8', 0.7), 0, 1.2, 0);
    put(world, cyl(0.8, 0.5, 0.2, 24), mat('#D9C9A8', 0.7), 0, 1.85, 0);
    put(world, sphere(0.25, 14, 10), mat('#D9C9A8', 0.7), 0, 2.1, 0);
  }
  // Lamp posts and flower tubs
  function street() {
    for (const [x, z] of [[-5.5, 3.6], [5.5, 3.6], [-6, -3.8], [6, -3.8]]) {
      put(world, cyl(0.07, 0.1, 3, 10), mat('#23324A', 0.4), x, 1.5, z);
      put(world, sphere(0.25, 14, 10), mat('#FFF1A8', 0.2, '#FFF1A8'), x, 3.1, z, false);
      put(world, cone(0.3, 0.25, 6), mat('#23324A', 0.4), x, 3.4, z);
    }
    const tub = (x: number, z: number, col: string) => {
      put(world, cyl(0.45, 0.35, 0.5, 16), mat('#D9774B', 0.7), x, 0.25, z);
      for (let k = 0; k < 6; k++) { const a = k * 1.05; put(world, sphere(0.13, 8, 6), mat(k % 2 ? col : '#5DB143', 0.6), x + Math.cos(a) * 0.22, 0.6 + (k % 2) * 0.08, z + Math.sin(a) * 0.22); }
    };
    for (const [x, z, col] of TUBS) tub(x, z, col);
    // A café terrace (just for looking at): round tables and parasols
    for (const [x, z, col] of [[-6.4, 1.6, '#E5484D'], [-4.4, 2.6, '#3B5BDB']] as const) {
      put(world, cyl(0.45, 0.45, 0.05, 20), mat('#FFFFFF', 0.4), x, 0.75, z);
      put(world, cyl(0.04, 0.06, 0.75, 8), mat('#23324A', 0.4), x, 0.38, z);
      put(world, cyl(0.03, 0.03, 1.4, 8), mat('#FFFFFF', 0.4), x, 1.45, z);
      put(world, cone(1.0, 0.45, 12), mat(col, 0.5), x, 2.2, z);
      for (const s of [-1, 1]) { put(world, rbox(0.35, 0.05, 0.35, 0.02, 1), mat('#23324A', 0.4), x + s * 0.7, 0.45, z); put(world, rbox(0.05, 0.4, 0.35, 0.02, 1), mat('#23324A', 0.4), x + s * 0.88, 0.67, z); }
    }
    // Bunting across the square (red, white and blue)
    const flags = ['#3B5BDB', '#FFFFFF', '#E5484D'];
    for (let k = 0; k < 22; k++) {
      const t = k / 21, x = -10 + t * 20, y = 4.6 - Math.sin(t * Math.PI) * 0.8;
      const f = put(world, cone(0.16, 0.34, 3), mat(flags[k % 3], 0.6), x, y, -4.2, false);
      f.rotation.x = Math.PI;
    }
  }

  // ---------------------------------------------------------------- buildings
  const spots: Spot[] = [];
  const blocks: Block[] = [{ x0: -2.3, x1: 2.3, z0: -2.3, z1: 2.3 }];
  const placeOf = (id: PlaceId) => PLACES.find((p) => p.id === id)!;

  /** What to put in each place's group once the models have come, or not. */
  const later: (() => void)[] = [];
  const DEEP = 3.2;
  function building(id: PlaceId, x: number, z: number, w: number, hgt: number, wall: string, shutter: string, awning: string, more?: (g: THREE.Group) => void) {
    const p = placeOf(id), d = DEEP;
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.userData.place = id;
    scene.add(g);
    later.push(() => { if (!stand(g, id)) { townhouse(g, w, hgt, wall, shutter, awning); more?.(g); mergeStatic(g); } });
    const sign = signSprite(p.sign.replace('<svg ', '<svg width="200" height="200" '), p.name, p.colour);
    sign.position.set(x, hgt + 1.25, z + d / 2 + 0.75);
    sign.scale.set(1.9, 1.7, 1);
    sign.userData.place = id;
    scene.add(sign);
    blocks.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
    spots.push({ id, door: new THREE.Vector3(x, 0, z + d / 2 + 0.7), stand: new THREE.Vector3(x, 0, z + d / 2 + 1.5), group: g, sign, near: false });
    return g;
  }
  /** A French town house: pastel walls, a slate mansard roof, shutters, flower boxes and a striped awning. */
  function townhouse(g: THREE.Group, w: number, hgt: number, wall: string, shutter: string, awning: string) {
    const d = DEEP;
    put(g, rbox(w, hgt, d, 0.08, 2), mat(wall, 0.8), 0, hgt / 2, 0);
    put(g, rbox(w + 0.2, 0.25, d + 0.2, 0.05, 1), mat('#FFFFFF', 0.6), 0, hgt + 0.1, 0);
    // Mansard roof: a slanted slate block, then a flat top
    const roof = new THREE.Shape();
    roof.moveTo(-w / 2 - 0.1, 0); roof.lineTo(w / 2 + 0.1, 0); roof.lineTo(w / 2 - 0.5, 1.5); roof.lineTo(-w / 2 + 0.5, 1.5); roof.closePath();
    const rg = new THREE.ExtrudeGeometry(roof, { depth: d, bevelEnabled: false });
    rg.translate(0, 0, -d / 2);
    const rm = new THREE.Mesh(rg, mat('#66768D', 0.6));
    rm.position.y = hgt + 0.22; rm.castShadow = true; g.add(rm);
    put(g, rbox(0.5, 1.1, 0.5, 0.05, 1), mat('#D9774B', 0.7), w / 2 - 0.9, hgt + 1.8, -0.6);
    // Dormer windows in the roof
    for (const dx of [-w / 4, w / 4]) { put(g, rbox(0.8, 0.8, 0.5, 0.06, 1), mat('#FFFFFF', 0.5), dx, hgt + 0.95, d / 2 - 0.45); put(g, rbox(0.55, 0.55, 0.52, 0.04, 1), mat('#BFE6FF', 0.15, '#3BA7E8'), dx, hgt + 0.92, d / 2 - 0.44, false); }
    // Upstairs windows with shutters and flower boxes
    const cols = Math.max(2, Math.round(w / 2.4));
    for (let k = 0; k < cols; k++) {
      const wx = -w / 2 + (w / cols) * (k + 0.5);
      put(g, rbox(0.9, 1.2, 0.1, 0.04, 1), mat('#BFE6FF', 0.15, '#3BA7E8'), wx, hgt - 1.3, d / 2 + 0.02, false);
      put(g, rbox(0.08, 1.2, 0.12, 0.02, 1), mat('#FFFFFF', 0.5), wx, hgt - 1.3, d / 2 + 0.05, false);
      for (const s of [-1, 1]) put(g, rbox(0.42, 1.25, 0.08, 0.03, 1), mat(shutter, 0.6), wx + s * 0.68, hgt - 1.3, d / 2 + 0.05);
      put(g, rbox(1.0, 0.22, 0.3, 0.05, 1), mat('#D9774B', 0.7), wx, hgt - 1.95, d / 2 + 0.15);
      for (let f = 0; f < 4; f++) put(g, sphere(0.11, 8, 6), mat(f % 2 ? '#E5484D' : '#F2729B', 0.6), wx - 0.36 + f * 0.24, hgt - 1.78, d / 2 + 0.2);
    }
    // The door (arched) and the shop window
    put(g, rbox(1.3, 2.1, 0.12, 0.05, 1), mat(shutter, 0.5), 0, 1.05, d / 2 + 0.04);
    put(g, cyl(0.65, 0.65, 0.12, 20, ), mat(shutter, 0.5), 0, 2.1, d / 2 + 0.04).rotation.x = Math.PI / 2;
    put(g, sphere(0.07, 8, 6), mat('#FFD84D', 0.3), 0.4, 1.05, d / 2 + 0.14);
    // Striped awning over the door and windows
    const aw = Math.min(w - 0.4, 4.4), stripes = 8;
    for (let k = 0; k < stripes; k++) {
      const s = put(g, rbox(aw / stripes, 0.06, 1.0, 0.02, 1), mat(k % 2 ? '#FFFFFF' : awning, 0.6), -aw / 2 + (aw / stripes) * (k + 0.5), 2.85, d / 2 + 0.45);
      s.rotation.x = 0.35;
    }
  }
  building('boulangerie', -9.5, -7.8, 5.2, 4.2, '#FFF1A8', '#2EC4B6', '#F5A524');
  building('ecole', -2.8, -8.0, 6.2, 5.0, '#FFC2A1', '#3B5BDB', '#E5484D', (school) => {
    // The school's flag and clock
    put(school, cyl(0.05, 0.05, 2.4, 8), mat('#FFFFFF', 0.4), 2.6, 6.9, 1.2);
    ['#3B5BDB', '#FFFFFF', '#E5484D'].forEach((col, k) => put(school, rbox(0.4, 0.75, 0.04, 0.01, 1), mat(col, 0.6), 2.85 + k * 0.4, 7.7, 1.2));
    put(school, cyl(0.45, 0.45, 0.1, 24), mat('#FFFFFF', 0.4), 0, 4.3, 1.66).rotation.x = Math.PI / 2;
    put(school, rbox(0.05, 0.35, 0.03, 0.01, 1), mat('#23324A', 0.4), 0, 4.42, 1.73, false);
    put(school, rbox(0.25, 0.05, 0.03, 0.01, 1), mat('#23324A', 0.4), 0.1, 4.3, 1.73, false);
  });
  building('maison', 3.8, -7.8, 4.6, 4.0, '#C9A7FF', '#8B5CF6', '#F2729B');
  const station = building('gare', 10.2, -7.9, 5.4, 4.4, '#BFE6FF', '#23324A', '#3B5BDB', platform);
  // A platform and a train beside the station (a train with no face)
  later.push(() => { stand(station, 'train', 6.4, -0.6); });
  function platform(station: THREE.Group) {
    put(station, rbox(3.2, 0.3, 5, 0.05, 1), mat('#D9C9A8', 0.8), 4.3, 0.15, -0.6);
    const train = new THREE.Group();
    train.position.set(6.4, 0, -0.6);
    put(train, rbox(1.5, 1.6, 4.0, 0.25, 2), mat('#3B5BDB', 0.4), 0, 1.2, 0);
    for (const dz of [-1.2, 0, 1.2]) put(train, rbox(1.52, 0.6, 0.7, 0.08, 1), mat('#BFE6FF', 0.15, '#7DD3FC'), 0, 1.5, dz, false);
    put(train, rbox(1.6, 0.25, 4.1, 0.08, 1), mat('#E5484D', 0.4), 0, 0.45, 0);
    for (const dz of [-1.4, 1.4]) for (const s of [-1, 1]) put(train, cyl(0.3, 0.3, 0.15, 14), mat('#23324A', 0.4), s * 0.75, 0.3, dz).rotation.z = Math.PI / 2;
    station.add(train);
  }
  blocks.push({ x0: 12.4, x1: 18, z0: -11, z1: -5.4 });

  // Market stalls on the left of the square
  const market = new THREE.Group();
  market.position.set(-11.2, 0, 0.6);
  market.userData.place = 'marche';
  later.push(() => { if (!stand(market, 'marche_stalls', 0, 0, Math.PI / 2)) stalls(); });
  function stalls() {
    const fruitCols = ['#E5484D', '#FFD84D', '#F5A524', '#86CC63', '#E5484D', '#E5484D'];
    for (let k = 0; k < 2; k++) {
      const sz = -1.3 + k * 2.6;
      put(market, rbox(1.4, 0.9, 2.2, 0.06, 1), mat('#A86B3C', 0.7), 0, 0.45, sz);
      for (const [dx, dz] of [[-0.6, -1.0], [-0.6, 1.0], [0.6, -1.0], [0.6, 1.0]]) put(market, cyl(0.05, 0.05, 2.3, 8), mat('#FFFFFF', 0.4), dx, 1.15, sz + dz);
      for (let s = 0; s < 6; s++) { const st = put(market, rbox(1.6, 0.06, 0.4, 0.02, 1), mat(s % 2 ? '#FFFFFF' : (k ? '#5DB143' : '#E5484D'), 0.6), 0, 2.35 - Math.abs(s - 2.5) * 0.05, sz - 1.0 + s * 0.4); st.rotation.z = 0.25; }
      for (let f = 0; f < 3; f++) {
        put(market, rbox(1.1, 0.22, 0.6, 0.04, 1), mat('#D9A066', 0.8), 0.1, 0.98, sz - 0.7 + f * 0.7);
        for (let n = 0; n < 6; n++) put(market, sphere(0.1, 10, 8), mat(fruitCols[(f + k * 3) % fruitCols.length], 0.4), -0.3 + (n % 3) * 0.3, 1.16, sz - 0.85 + f * 0.7 + Math.floor(n / 3) * 0.28);
      }
    }
    mergeStatic(market);
  }
  scene.add(market);
  const mSign = signSprite(A.SIGN.marche.replace('<svg ', '<svg width="200" height="200" '), placeOf('marche').name, placeOf('marche').colour);
  mSign.position.set(-11.2, 3.4, 0.6); mSign.scale.set(1.9, 1.7, 1); mSign.userData.place = 'marche'; scene.add(mSign);
  blocks.push({ x0: -12, x1: -10.4, z0: -2.0, z1: 3.2 });
  spots.push({ id: 'marche', door: new THREE.Vector3(-9.6, 0, 0.6), stand: new THREE.Vector3(-8.8, 0, 0.6), group: market, sign: mSign, near: false });

  // The park on the right: a green gate, trees, a pond with ducks
  const park = new THREE.Group();
  park.position.set(11.4, 0, 0.8);
  park.userData.place = 'parc';
  later.push(() => { if (!stand(park, 'parc', 0, 0, -Math.PI / 2)) garden(); });
  function garden() {
    for (const dz of [-1.2, 1.2]) put(park, rbox(0.25, 2.6, 0.25, 0.05, 1), mat('#5DB143', 0.5), 0, 1.3, dz);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.1, 8, 24, Math.PI), mat('#5DB143', 0.5));
    arch.position.set(0, 2.6, 0); arch.rotation.y = Math.PI / 2; park.add(arch);
    for (let dz = -3.6; dz <= 3.6; dz += 0.4) if (Math.abs(dz) > 1.3) put(park, rbox(0.06, 0.9, 0.06, 0.02, 1), mat('#5DB143', 0.5), 0, 0.45, dz);
    put(park, rbox(0.06, 0.06, 7.4, 0.02, 1), mat('#5DB143', 0.5), 0, 0.85, 0);
    put(park, rbox(5, 0.04, 8, 0.02, 1), mat('#7BC74D', 0.95), 2.6, 0.02, 0, false);
    put(park, cyl(1.3, 1.3, 0.05, 28), mat('#7DD3FC', 0.1, '#3BA7E8'), 2.6, 0.05, 1.8, false);
    for (const [dx, dz] of [[2.2, 1.5], [3.0, 2.2]]) { put(park, sphere(0.16, 10, 8), mat('#FFD84D', 0.4), dx, 0.18, dz); put(park, sphere(0.1, 8, 6), mat('#FFD84D', 0.4), dx - 0.15, 0.32, dz); }
    for (const [dx, dz] of [[2.4, -2.4], [4.2, -0.4], [4, 3.2]]) { put(park, cyl(0.18, 0.25, 1.8, 10), mat('#A86B3C', 0.85), dx, 0.9, dz); put(park, sphere(1.1, 16, 12), mat('#5DB143', 0.85), dx, 2.5, dz); }
    mergeStatic(park);
  }
  scene.add(park);
  const pSign = signSprite(A.SIGN.parc.replace('<svg ', '<svg width="200" height="200" '), placeOf('parc').name, placeOf('parc').colour);
  pSign.position.set(11.4, 3.9, 0.8); pSign.scale.set(1.9, 1.7, 1); pSign.userData.place = 'parc'; scene.add(pSign);
  blocks.push({ x0: 11.2, x1: 20, z0: -3.2, z1: -0.4 }, { x0: 11.2, x1: 20, z0: 2.0, z1: 5 });
  spots.push({ id: 'parc', door: new THREE.Vector3(10.6, 0, 0.8), stand: new THREE.Vector3(9.8, 0, 0.8), group: park, sign: pSign, near: false });
  /** Puts the town up once its models are here (or are not coming), under a cover that then fades. */
  const cover = h('div', { class: 'ft-cover', 'aria-hidden': 'true' }, htmlEl(A.SIGN.ecole));
  root.append(cover);
  let up = false;
  const raise = () => {
    if (up || !root.isConnected) return;
    up = true;
    if (!stand(world, 'place_base')) ground();
    if (!stand(world, 'fontaine')) fountain();
    if (cloneModel('french', 'lampadaire', { lod: false }) && cloneModel('french', 'bac_fleurs', { lod: false }) && cloneModel('french', 'table_parasol', { lod: false }) && cloneModel('french', 'guirlande', { lod: false })) {
      for (const [x, z] of [[-5.5, 3.6], [5.5, 3.6], [-6, -3.8], [6, -3.8]]) stand(world, 'lampadaire', x, z);
      for (const [x, z] of TUBS) stand(world, 'bac_fleurs', x, z);
      for (const [x, z] of [[-4.7, -5.7], [-1, -5.7], [2.3, -5.6], [5.4, -5.6], [7.8, -5.6]]) stand(world, 'bac_fleurs', x, z);
      for (const [x, z, col, ry] of [[-6.4, 1.6, '#E5484D', 0.3], [-4.4, 2.6, '#3B5BDB', -0.4]] as const) recolour(stand(world, 'table_parasol', x, z, ry)!, 'accent', col);
      for (const [x, z, ry] of [[4.6, 2.9, 0.25], [7.4, -2.2, -0.6]] as const) recolour(stand(world, 'banc', x, z, ry)!, 'accent', '#D9A066');
      // Bunting from the school across the square, in lengths that follow the sag of the cord
      const hang = (t: number) => new THREE.Vector3(-10 + t * 20, 4.7 - Math.sin(t * Math.PI) * 0.9, -4.2);
      const N = 11;
      for (let k = 0; k < N; k++) { const a = hang(k / N), b = hang((k + 1) / N), m = stand(world, 'guirlande', (a.x + b.x) / 2, a.z, 0, (a.y + b.y) / 2 + 0.05)!; m.rotation.z = Math.atan2(b.y - a.y, b.x - a.x); }
    } else street();
    if (!cloneModel('french', 'place_base', { lod: false })) mergeStatic(world);
    for (const f of later) f();
    requestAnimationFrame(() => { cover.classList.add('off'); setTimeout(() => cover.remove(), 400); });
  };
  dressPictures(root);
  void loadSome('french', MODELS, 5000).then(raise);

  // ---------------------------------------------------------------- the child
  const pl = getSave().players.find((x) => x.child === c.key);
  const av = pl ? profileAvatar(pl) : buildAvatar(c.animal, c.colour);
  scene.add(av.group);
  const pos = new THREE.Vector3(0, 0, 3.6);
  const vel = new THREE.Vector3();
  let facing = 0;
  let path: THREE.Vector3[] = [];
  let goal: PlaceId | null = null;
  let inside: (() => void) | null = null;
  const R = 0.42;
  const blocked = (x: number, z: number, pad = R) => x < BOUNDS.x0 || x > BOUNDS.x1 || z < BOUNDS.z0 || z > BOUNDS.z1
    || blocks.some((b) => x > b.x0 - pad && x < b.x1 + pad && z > b.z0 - pad && z < b.z1 + pad);
  const collide = (p: THREE.Vector3) => {
    p.x = Math.max(BOUNDS.x0, Math.min(BOUNDS.x1, p.x)); p.z = Math.max(BOUNDS.z0, Math.min(BOUNDS.z1, p.z));
    for (const b of blocks) {
      if (p.x > b.x0 - R && p.x < b.x1 + R && p.z > b.z0 - R && p.z < b.z1 + R) {
        const dl = p.x - (b.x0 - R), dr = b.x1 + R - p.x, dn = p.z - (b.z0 - R), ds = b.z1 + R - p.z;
        const m = Math.min(dl, dr, dn, ds);
        if (m === dl) p.x = b.x0 - R; else if (m === dr) p.x = b.x1 + R; else if (m === dn) p.z = b.z0 - R; else p.z = b.z1 + R;
      }
    }
  };
  function route(to: THREE.Vector3): THREE.Vector3[] {
    const C = 0.4, nx = Math.ceil((BOUNDS.x1 - BOUNDS.x0) / C) + 1, nz = Math.ceil((BOUNDS.z1 - BOUNDS.z0) / C) + 1;
    const cell = (v: THREE.Vector3) => [Math.max(0, Math.min(nx - 1, Math.round((v.x - BOUNDS.x0) / C))), Math.max(0, Math.min(nz - 1, Math.round((v.z - BOUNDS.z0) / C)))];
    const at = (cx: number, cz: number) => new THREE.Vector3(BOUNDS.x0 + cx * C, 0, BOUNDS.z0 + cz * C);
    const free = (cx: number, cz: number) => cx >= 0 && cz >= 0 && cx < nx && cz < nz && !blocked(BOUNDS.x0 + cx * C, BOUNDS.z0 + cz * C, R + 0.05);
    const [sx, sz] = cell(pos), [gx, gz] = cell(to);
    const prev = new Int32Array(nx * nz).fill(-2);
    const q = [sx + sz * nx]; prev[q[0]] = -1;
    let found = -1;
    for (let qi = 0; qi < q.length; qi++) {
      const cc = q[qi], cx = cc % nx, cz = (cc / nx) | 0;
      if (cx === gx && cz === gz) { found = cc; break; }
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const ax = cx + dx, az = cz + dz, n = ax + az * nx;
        if (ax < 0 || az < 0 || ax >= nx || az >= nz || prev[n] !== -2) continue;
        if (!free(ax, az) && !(ax === gx && az === gz)) continue;
        if (dx && dz && (!free(cx + dx, cz) || !free(cx, cz + dz))) continue;
        prev[n] = cc; q.push(n);
      }
    }
    if (found < 0) return [to.clone()];
    const cells: THREE.Vector3[] = [];
    for (let cc = found; cc >= 0; cc = prev[cc]) cells.unshift(at(cc % nx, (cc / nx) | 0));
    cells[cells.length - 1] = to.clone();
    const clear = (a: THREE.Vector3, b: THREE.Vector3) => { const n = Math.ceil(a.distanceTo(b) / 0.15); for (let k = 1; k < n; k++) { const p = a.clone().lerp(b, k / n); if (blocked(p.x, p.z, R - 0.02)) return false; } return true; };
    const out: THREE.Vector3[] = [];
    let from = pos.clone(), k = 0;
    while (k < cells.length) { let far = k; for (let j = cells.length - 1; j > k; j--) if (clear(from, cells[j])) { far = j; break; } out.push(cells[far]); from = cells[far]; k = far + 1; }
    return out;
  }
  function walkTo(id: PlaceId) {
    if (inside) return;
    const s = spots.find((x) => x.id === id)!;
    path = route(s.door.clone());
    goal = id;
  }

  // ---------------------------------------------------------------- HUD
  const homeBtn = button({ icon: 'back', aria: 'Back to the classroom', colour: 'white', round: true, onClick: () => leave() });
  const sayBtn = button({ icon: 'soundOn', aria: 'What do I do?', colour: 'white', round: true, onClick: () => explain() });
  const passBtn = h('button', { class: 'btn white ft-pass-btn', type: 'button' }, htmlEl(PASSPORT_ICON), h('b', {}, ''));
  passBtn.addEventListener('click', () => { sfx('tap'); passport(); });
  const bookBtn = h('button', { class: 'btn white round ft-book-btn', type: 'button', 'aria-label': 'Mon carnet, my sticker book' }, htmlEl(CARNET_ICON));
  bookBtn.addEventListener('click', () => { sfx('tap'); carnet(); });
  const top = h('div', { class: 'ft-top' }, homeBtn, h('div', { class: 'pill ft-title' }, htmlEl(A.SIGN.ecole), h('span', { lang: 'fr' }, 'La ville')), passBtn, h('div', { class: 'spacer' }), bookBtn, sayBtn);
  const dock = h('div', { class: 'ft-dock', role: 'group', 'aria-label': 'Places' });
  for (const p of PLACES) {
    const b = h('button', { class: 'ft-dock-btn', type: 'button', 'data-place': p.id, 'aria-label': `${p.name}: ${p.en}`, style: `--c:${p.colour}` }, htmlEl(p.sign));
    b.addEventListener('click', () => { sfx('tap'); walkTo(p.id); });
    dock.append(b);
  }
  const bubble = h('div', { class: 'ft-hello', role: 'status' }, h('span', { class: 'ft-lucie-face', html: A.LUCIE }), h('p', {}));
  bubble.addEventListener('click', () => bubble.classList.remove('on'));
  const liste = listePanel(c, { frenchOnly: !young && levelFor(progressFor(c.key), settingsFor(c.key), 'french') >= 4, go: (id) => walkTo(id), onOpen: () => bubble.classList.remove('on') });
  root.append(top, dock, liste.el, bubble);
  const offTouch = touchControls(root, [], { onTap: (e) => tapAt(e) });
  let bubbleT = 0;
  const lucieSays = (text: string, frText = '') => {
    bubble.querySelector('p')!.textContent = text;
    bubble.classList.add('on');
    clearTimeout(bubbleT);
    bubbleT = window.setTimeout(() => bubble.classList.remove('on'), 6500);
    void speak(text); if (frText) void thenFr(frText);
  };
  const drawPass = () => {
    const n = stampCount(c);
    passBtn.querySelector('b')!.textContent = `${n}/${STAMPS_IN_ALL}`;
    passBtn.setAttribute('aria-label', `My passport: ${n} of ${STAMPS_IN_ALL} stamps`);
    for (const s of spots) {
      const got = hasStamp(c, s.id, 'bronze');
      dock.querySelector(`[data-place="${s.id}"]`)?.classList.toggle('stamped', got);
    }
  };
  drawPass();
  function explain() {
    const n = stampCount(c);
    lucieSays(n === 0
      ? (young ? "Bonjour! I'm Lucie. Welcome to French Town! Tap a picture on my list to start." : "Bonjour! I'm Lucie, your guide. Welcome to French Town! Walk up to a door, or tap a building, to go in. Do the jobs on my list, and get a stamp in your passport from each place.")
      : n === STAMPS_IN_ALL ? (young ? 'You have every stamp! Bravo!' : 'Every stamp in your passport! Bravo! Visit any place to practise again.')
        : (young ? 'Tap a picture on my list!' : `You have ${n} stamp${n === 1 ? '' : 's'}. Walk up to a door to visit another place.`), 'Bonjour !');
  }

  const still = () => { path = []; goal = null; vel.set(0, 0, 0); input.reset(); bubble.classList.remove('on'); };
  function passport() { if (busy()) return; still(); openPassport(root, c, () => root.focus()); }
  function carnet() { if (busy()) return; still(); openCarnet(root, c, PLACES[0].id, () => root.focus()); }

  // ---------------------------------------------------------------- going in
  function goIn(id: PlaceId) {
    if (inside) return;
    path = []; goal = null; vel.set(0, 0, 0); input.reset();
    const p = placeOf(id);
    fetchFor(id);
    tune([0, 4, 7], { step: 0.08 });
    bubble.classList.remove('on');
    // An errand for here comes first
    const today = errandsFor(c), k = today.list.findIndex((e, i) => e.place === id && !today.done[i]);
    let last = false;
    liste.close();
    inside = openPlace({ root, child: c, young, rng, ...(k >= 0 ? { errand: today.list[k], onErrand: () => { last = tickErrand(c, k) || last; liste.draw(); } } : {}), onTicket: (t) => { ticket = t; toast(root, 'You earned a train ticket!', 'star', 2400); }, onClose: () => {
      inside = null; drawPass();
      // Step back out of the door
      const s = spots.find((x) => x.id === id)!;
      pos.copy(s.stand); facing = 0;
      root.focus();
      // All three done: Lucie's postcard, and it counts as a round
      if (last) {
        const t = countRound(c); if (t) { ticket = t; toast(root, 'You earned a train ticket!', 'star', 2400); }
        postcard(root, c, () => root.focus());
      }
    } }, p);
  }

  // ---------------------------------------------------------------- taps
  const ray = pickRay();
  const ndc = new THREE.Vector2();
  let taps = 0;
  function tapAt(ev: PointerEvent) {
    if (inside || busy()) return;
    const r = stage3.renderer.domElement.getBoundingClientRect();
    taps++;
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(spots.flatMap((s) => [s.group, s.sign]), true);
    for (const hit of hits) {
      let ob: THREE.Object3D | null = hit.object;
      while (ob && !ob.userData.place) ob = ob.parent;
      if (ob) { sfx('tap'); walkTo(ob.userData.place as PlaceId); return; }
    }
    const p = new THREE.Vector3();
    if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), p)) { path = route(p.setY(0)); goal = null; }
  }
  // The thumb's side of the screen belongs to the stick, which passes its taps to tapAt itself; the canvas
  // hears the rest (and the mouse, when there is no stick). A tap only ever reaches one of them.
  stage3.renderer.domElement.addEventListener('pointerup', (ev) => tapAt(ev));

  const onKey = (e: KeyboardEvent) => {
    if (inside || busy() || e.key !== 'Escape') return;
    e.preventDefault();
    leave();
  };
  window.addEventListener('keydown', onKey);

  // ---------------------------------------------------------------- every frame
  // Ezra's camera follows more gently
  const follow = young || isCalm() ? 2 : 4;
  // Battery saver: the fountain's drops hang still, so the picture only changes when somebody moves
  const saver = batterySaver();
  const camPos = new THREE.Vector3(0, 7.5, 14), camLook = new THREE.Vector3(0, 1.5, 3);
  stage3.onFrame((dt, t) => {
    input.update();
    if (!inside && !busy()) {
      let mx = input.move.x, mz = -input.move.y;
      if (Math.hypot(mx, mz) > 0.1) { path = []; goal = null; }
      else if (path.length) {
        const nx = path[0];
        const dx = nx.x - pos.x, dz = nx.z - pos.z, d = Math.hypot(dx, dz);
        if (d < 0.25) { path.shift(); if (!path.length && goal) { const g = goal; goal = null; spots.find((s) => s.id === g)!.near = true; goIn(g); } mx = mz = 0; }
        else { mx = dx / d; mz = dz / d; }
      }
      const speed = 5;
      const mag = Math.min(1, Math.hypot(mx, mz));
      const k = Math.min(1, dt * (mag > 0.05 ? 10 : 14));
      vel.x += ((mag > 0.05 ? (mx / Math.hypot(mx, mz)) * mag * speed : 0) - vel.x) * k;
      vel.z += ((mag > 0.05 ? (mz / Math.hypot(mx, mz)) * mag * speed : 0) - vel.z) * k;
      pos.x += vel.x * dt; pos.z += vel.z * dt;
      if (mag > 0.05) facing = Math.atan2(mx, mz);
      collide(pos);
      // Walking up to a door goes in
      for (const s of spots) {
        const d = Math.hypot(s.door.x - pos.x, s.door.z - pos.z);
        if (d < 4) fetchFor(s.id);
        if (!s.near && d < 0.75 && !goal) { s.near = true; goIn(s.id); break; }
        if (s.near && d > 1.6) s.near = false;
      }
    } else vel.set(0, 0, 0);
    av.group.position.set(pos.x, 0, pos.z);
    av.speed = Math.hypot(vel.x, vel.z) > 0.4 ? 1 : 0;
    let dr = facing - av.group.rotation.y;
    dr = Math.atan2(Math.sin(dr), Math.cos(dr));
    av.group.rotation.y += dr * Math.min(1, dt * 10);
    av.update(dt, t);
    if (!saver) spray.children.forEach((d, k) => { const a = d.userData.a as number; const ph = (t * 0.9 + k * 0.125) % 1; d.position.set(Math.cos(a) * (0.3 + ph * 1.2), 2.0 + Math.sin(ph * Math.PI) * 0.6 - ph * 1.3, Math.sin(a) * (0.3 + ph * 1.2)); });
    if (!isCalm()) for (const s of spots) s.sign.position.y += (Math.sin(t * 2 + s.door.x) * 0.002);
    // Wide, short screens see less height, so the camera sits higher and further back
    const wide = Math.min(1, Math.max(0, (camera.aspect - 1.4) / 0.8));
    const tx = pos.x * (0.75 - wide * 0.15), tz = Math.max(-2.5, pos.z);
    camPos.lerp(new THREE.Vector3(tx, 8.5 + wide * 2.5, tz + 9.5 + wide * 1.5), Math.min(1, dt * follow));
    camLook.lerp(new THREE.Vector3(tx, 1.8, tz - 5 - wide), Math.min(1, dt * follow));
    camera.position.copy(camPos); camera.lookAt(camLook);
  });
  stage3.start();
  setTimeout(() => { if (root.isConnected && !inside) explain(); }, 500);
  root.focus();

  let closed = false;
  function leave() {
    if (closed) return;
    closed = true;
    inside?.();
    clearTimeout(bubbleT);
    window.removeEventListener('keydown', onKey);
    offTouch(); input.reset(); hush();
    stage3.dispose();
    root.remove();
    o.onClose({ ticket });
  }

  if (location.search.includes('test')) {
    (window as any).__town = {
      state: () => ({ x: pos.x, z: pos.z, inside: !!inside, goal, taps, path: path.length, stamps: PLACES.filter((p) => hasStamp(c, p.id, 'bronze')).map((p) => p.id), count: stampCount(c), saved: JSON.parse(JSON.stringify(frenchOf(c))) }),
      walkTo: (id: PlaceId) => walkTo(id), goIn: (id: PlaceId) => goIn(id), passport, carnet, errands: () => errandsFor(c),
      /** What it takes to draw the square: triangles and draw calls, shadows included. */
      stats: () => { const i = stage3.renderer.info; i.autoReset = false; i.reset(); stage3.renderer.render(scene, camera); const out = { triangles: i.render.triangles, calls: i.render.calls, geometries: i.memory.geometries, textures: i.memory.textures }; i.autoReset = true; return out; },
      /** For pictures: stamps and words as they would be later on. */
      give: (f: (s: ReturnType<typeof frenchOf>) => void) => { f(frenchOf(c)); touchProgress(c.key); drawPass(); },
      resetStamps: () => { frenchOf(c).stamps = {}; for (const k of Object.keys(progressFor(c.key).bests)) if (k.startsWith('ft-')) delete progressFor(c.key).bests[k]; touchProgress(c.key); drawPass(); },
      screenOf: (id: PlaceId) => { const s = spots.find((x) => x.id === id)!; const v = s.door.clone().setY(1.2).project(camera); const r = stage3.renderer.domElement.getBoundingClientRect(); return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height }; },
    };
  }
  return leave;
}

const PASSPORT_ICON = A.svg(`<rect x="12" y="6" width="40" height="52" rx="5" fill="#3B5BDB" stroke="#23324A" stroke-width="3"/><circle cx="32" cy="26" r="9" fill="none" stroke="#FFD84D" stroke-width="3"/><path d="M23 26h18M32 17c-4 5-4 13 0 18M32 17c4 5 4 13 0 18" fill="none" stroke="#FFD84D" stroke-width="2"/><rect x="20" y="42" width="24" height="4" rx="2" fill="#FFD84D"/>`);

export type { Place };
