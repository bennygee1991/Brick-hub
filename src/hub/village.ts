/**
 * Brick Town: the village home screen. The child's animal walks the high
 * street (thumb stick, or tap a building to walk there), every building is a
 * door into a game, things the games unlock appear with a sparkle, shop
 * decorations stand on real spots, and day and night follow the UK clock.
 */
import * as THREE from 'three';
import { pickRay } from '../core/bake';
import { sfx, startAmbient, tune } from '../core/audio';
import { setMusic } from '../core/music';
import { buildAvatar, profileAvatar, type Avatar } from '../core/avatar3d';
import { lookOf, MOODS, unpackLook } from '../core/look';
import { LOOK_ICONS, MOOD_ICONS } from '../app/dressingRoom';
import { peersInScene } from '../core/peers3d';
import { joinPlace, leavePlace, onEvent, onRoster, others, placeName, sendEvent, sendPos, type Peer } from '../core/together';
import { batterySaver, createStage, graphicsFancy } from '../core/engine';
import { input } from '../core/input';
import { getSave, requirePlayer } from '../core/state';
import { town } from '../core/town';
import type { AnimalId, GameId, Profile, ShopItem } from '../core/types';
import { child as familyChild, progressFor } from '../family/family';
import { BUILDINGS, houseOf, SPOTS, type BuildingDef } from '../town/buildings';
import { DECO_SPOTS, moveItem, placePrizes, placeUnplaced } from '../town/shop';
import { UNLOCKS, type Unlock } from '../town/unlocks';
import { button, h, htmlEl, toast } from '../ui/dom';
import { touchControls } from '../ui/touchControls';
import { topbar } from '../ui/topbar';
import { buildingModel, type BuildingModel } from './buildings3d';
import { daylight } from './daynight';
import { SEASON_LOOK, townSeason, weatherDim, weatherFx } from './seasons';
import { makeVisitors, type Visitors } from './visitors';
import { gardenPlot, type GardenPlot } from './gardenPlot';
import { shopModel, unlockModel, type Decor } from './decor3d';
import { bush, fountain, lampPost, sparkleBurst, streetProp, tree, TREE_LOOKS, type StreetProp, type TreeKind } from './props';
import { signSprite, sideBanner, BUILDING_ICONS } from './signs';
import { avatarIcon } from '../ui/avatarIcon';
import { PADLOCK } from '../family/art';
import { cyl, freeze, mat, mergeStatic, put, rbox, sphere } from './toy';

export interface VillageOpts {
  /** Pop out of this building's door (coming back from its game). */
  returnFrom?: string;
  onEnterGame(game: GameId, building: string): void;
  /** Look round the other child's house (nothing can be moved). */
  onVisit?(owner: Profile, building: string): void;
  onPlayer(): void;
  onGrownups(): void;
  onShop(done: (bought: ShopItem | null) => void): void;
  /** The Outfit Shop (clothes for your character). */
  onOutfits?(): void;
  /** Change your character's look. */
  onLook?(): void;
  /** A child's garden (theirs to tend, or someone else's to visit). */
  onGarden?(owner: string, building: string): void;
  onTownHall(): void;
  onSoon(b: BuildingDef): void;
  /** When today's time is used up, show the rest card instead of entering. */
  canPlay(): boolean;
  onTimeUp(): void;
  /** Brick Town Station (the train to Homework Hub). */
  onStation?(): void;
  /** True when games need a train ticket and there isn't one. */
  needsTicket?(): boolean;
  onNeedTicket?(b: BuildingDef): void;
  /** Building to guide the child to (where they were when the ticket ran out). */
  suggest?: string;
}

interface Obstacle { kind: 'box' | 'circle'; x: number; z: number; hx: number; hz: number; r: number }
interface Placed { def: BuildingDef; model: BuildingModel; door: THREE.Vector3; inside: boolean }

const WORLD = { minX: -38, maxX: 38, minZ: -30, maxZ: 38 };
const RIVER = { z0: 16.6, z1: 19.6, bridge: 2.2 };
const POND = { x: -12, z: -20.5, r: 3.4 };

// ---------------------------------------------------------------- road graph for tap-to-walk
type Node = { x: number; z: number; n: number[] };
function roadGraph(placed: Placed[]): Node[] {
  const nodes: Node[] = [];
  const add = (x: number, z: number) => { nodes.push({ x, z, n: [] }); return nodes.length - 1; };
  const link = (a: number, b: number) => { nodes[a].n.push(b); nodes[b].n.push(a); };
  const street: Record<number, number> = {};
  for (const x of [-34, -27, -18, -9, 9, 18, 27, 34]) street[x] = add(x, 0);
  const ring = [add(5, 0), add(0, -5), add(-5, 0), add(0, 5)];
  [[0, 1], [1, 2], [2, 3], [3, 0]].forEach(([a, b]) => link(ring[a], ring[b]));
  const xs = [-34, -27, -18, -9];
  for (let i = 0; i < xs.length - 1; i++) link(street[xs[i]], street[xs[i + 1]]);
  link(street[-9], ring[2]); link(ring[0], street[9]);
  const xe = [9, 18, 27, 34];
  for (let i = 0; i < xe.length - 1; i++) link(street[xe[i]], street[xe[i + 1]]);
  const bn = add(0, 14.5), bs = add(0, 22.5);
  link(ring[3], bn); link(bn, bs);
  const bank: Record<number, number> = { 0: bs };
  for (const x of [-30, -24, -12, 12, 24, 30]) bank[x] = add(x, 22.5);
  const bx = [-30, -24, -12, 0, 12, 24, 30];
  for (let i = 0; i < bx.length - 1; i++) link(bank[bx[i]], bank[bx[i + 1]]);
  for (const p of placed) {
    const d = add(p.door.x, p.door.z);
    (p as any).node = d;
    if (p.def.id === 'townhall') link(d, ring[1]);
    else if (p.def.z > 20) link(d, bank[p.def.x] ?? bs);
    else link(d, street[p.def.x] ?? ring[1]);
  }
  return nodes;
}

function shortest(nodes: Node[], from: number, to: number): number[] {
  const dist = nodes.map(() => Infinity), prev = nodes.map(() => -1), done = nodes.map(() => false);
  dist[from] = 0;
  for (;;) {
    let u = -1;
    for (let i = 0; i < nodes.length; i++) if (!done[i] && (u < 0 || dist[i] < dist[u])) u = i;
    if (u < 0 || dist[u] === Infinity) break;
    if (u === to) break;
    done[u] = true;
    for (const v of nodes[u].n) {
      const d = dist[u] + Math.hypot(nodes[u].x - nodes[v].x, nodes[u].z - nodes[v].z);
      if (d < dist[v]) { dist[v] = d; prev[v] = u; }
    }
  }
  const path: number[] = [];
  for (let u = to; u >= 0; u = prev[u]) path.unshift(u);
  return path[0] === from ? path : [to];
}

// ---------------------------------------------------------------- the village

export function village(root: HTMLElement, o: VillageOpts): () => void {
  const player = requirePlayer();
  placeUnplaced(player);
  if (player.child) placePrizes(player, progressFor(player.child).arcade?.prizes);
  const save = getSave();
  const screen = h('div', { class: 'screen' });
  root.replaceChildren(screen);

  const stage = createStage(screen, { sky: '#AEE0FF', fov: 38 });
  const { scene, camera, sun, renderer } = stage;
  const fancy = graphicsFancy();
  sun.shadow.camera.left = -30; sun.shadow.camera.right = 30;
  sun.shadow.camera.top = 30; sun.shadow.camera.bottom = -30;
  sun.shadow.camera.far = 80;
  sun.shadow.camera.updateProjectionMatrix();
  scene.fog = new THREE.Fog('#AEE0FF', 60, 140);
  const anims: ((dt: number, t: number) => void)[] = [];
  const obstacles: Obstacle[] = [];
  const statics = new THREE.Group();
  scene.add(statics);
  // The season and the weather, from the real date
  const { season, weather } = townSeason();

  /** Hundreds of little flowers on the grass (two instanced meshes, so cheap to draw). */
  function wildflowers() {
    const spots: [number, number][] = [];
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const clear = (x: number, z: number) => {
      if (Math.abs(z) < 3.4 || Math.hypot(x, z) < 9.4) return false;
      if (Math.abs(x) < 2.6 && z > -13.5 && z < 17) return false;
      if (z > 20.4 && z < 24.6) return false;
      if (z > RIVER.z0 - 0.8 && z < RIVER.z1 + 0.8) return false;
      if (Math.hypot(x - POND.x, z - POND.z) < POND.r + 1) return false;
      for (const b of BUILDINGS) if (Math.abs(x - b.x) < 4.4 && Math.abs(z - b.z) < 4.6) return false;
      return true;
    };
    const want = Math.round(680 * SEASON_LOOK[season].flowers);
    if (!want) return;
    for (let i = 0; i < 3200 && spots.length < want; i++) {
      const x = (rnd() - 0.5) * 92, z = -36 + rnd() * 80;
      if (clear(x, z)) spots.push([x, z]);
    }
    const petals = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 10, 6), mat('#FFFFFF', 0.5), spots.length);
    const middles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 8, 5), mat('#FFC93C', 0.4), spots.length);
    const colours = (SEASON_LOOK[season].flowerColours ?? ['#FF7AA8', '#FFFFFF', '#C9A7FF', '#FFD84D', '#7FC8FF', '#FF9F5A']).map((c) => new THREE.Color(c));
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
    spots.forEach(([x, z], i) => {
      const k = 0.7 + rnd() * 0.6;
      m.compose(new THREE.Vector3(x, 0.09, z), q, sc.set(k, 0.35 * k, k));
      petals.setMatrixAt(i, m);
      petals.setColorAt(i, colours[i % colours.length]);
      m.compose(new THREE.Vector3(x, 0.14, z), q, sc.set(k, 0.6 * k, k));
      middles.setMatrixAt(i, m);
    });
    petals.receiveShadow = middles.receiveShadow = true;
    scene.add(petals, middles);
  }

  // ---------------------------------------------------------------- ground, roads, river, pond, hills
  const grass = mat(SEASON_LOOK[season].grass, 0.85);
  const table = new THREE.Mesh(rbox(96, 3, 86, 1.2, 4), grass);
  table.position.set(0, -1.5, 5);
  table.receiveShadow = true;
  statics.add(table);
  put(statics, rbox(96.4, 2.4, 86.4, 1.2, 4), mat('#C98F5E', 0.9), 0, -2.0, 5, false);
  const paving = mat('#F8E2BE', 0.8);
  put(statics, rbox(70, 0.08, 5.2, 0.04, 1), paving, 0, 0.02, 0, false);
  put(statics, cyl(8.2, 8.2, 0.1, 64), mat('#F6DDB4', 0.8), 0, 0.03, 0, false);
  // A sunburst of coloured paving in the square
  const rays = ['#FFC8A8', '#FFE7A0', '#BFE8C8', '#C9DDFF', '#F6C6E6'];
  for (let i = 0; i < 20; i++) {
    const a0 = (i / 20) * Math.PI * 2;
    const ray = put(statics, new THREE.CylinderGeometry(7.2, 7.2, 0.1, 6, 1, false, a0, (Math.PI * 2) / 20 * 0.92), mat(rays[i % rays.length], 0.8), 0, 0.05, 0, false);
    ray.castShadow = false;
  }
  put(statics, cyl(3.1, 3.1, 0.1, 48), mat('#FFF1D8', 0.8), 0, 0.07, 0, false);
  put(statics, rbox(3.6, 0.08, 7, 0.04, 1), paving, 0, 0.02, -9.5, false);
  put(statics, rbox(3.6, 0.08, 8.6, 0.04, 1), paving, 0, 0.02, 12, false);
  put(statics, rbox(64, 0.08, 3.4, 0.04, 1), paving, 0, 0.02, 22.5, false);
  // Cobble dots on the square
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; put(statics, cyl(0.25, 0.25, 0.04, 10), mat('#E0CBA0', 0.8), Math.cos(a) * 7.4, 0.08, Math.sin(a) * 7.4, false); }
  // River with banks and a wooden bridge
  const water = new THREE.MeshStandardMaterial({ color: '#5FB8EA', roughness: 0.12, metalness: 0 });
  const river = new THREE.Mesh(rbox(82, 0.3, RIVER.z1 - RIVER.z0, 0.1, 1), water);
  river.position.set(0, -0.12, (RIVER.z0 + RIVER.z1) / 2);
  river.receiveShadow = true;
  scene.add(river);
  for (const z of [RIVER.z0 - 0.15, RIVER.z1 + 0.15]) put(statics, rbox(80, 0.3, 0.4, 0.15, 2), mat('#B9AE9A', 0.8), 0, 0.02, z, false);
  put(statics, rbox(4.4, 0.3, 5.4, 0.1, 2), mat('#D9A066', 0.6), 0, 0.2, 18.1);
  for (const x of [-2.1, 2.1]) {
    put(statics, rbox(0.2, 0.7, 5.4, 0.06, 2), mat('#A86B3C', 0.6), x, 0.6, 18.1);
    for (let k = 0; k < 4; k++) put(statics, rbox(0.25, 1, 0.25, 0.06, 2), mat('#A86B3C', 0.6), x, 0.5, 15.8 + k * 1.55);
  }
  for (let i = 0; i < 6; i++) { const pl = put(statics, rbox(4.3, 0.04, 0.06, 0.02, 1), mat('#A86B3C', 0.7), 0, 0.36, 15.8 + i * 0.9, false); pl.castShadow = false; }
  // Duck pond with ducks
  put(statics, new THREE.TorusGeometry(POND.r, 0.35, 12, 48), mat('#B9AE9A', 0.8), POND.x, 0.05, POND.z).rotation.x = Math.PI / 2;
  const pondWater = put(scene, cyl(POND.r, POND.r, 0.1, 48), water, POND.x, 0.0, POND.z, false);
  pondWater.receiveShadow = true;
  for (let i = 0; i < 3; i++) {
    const duck = new THREE.Group();
    put(duck, sphere(0.32), mat(i === 2 ? '#FFD84D' : '#FFFFFF', 0.4), 0, 0.2, 0).scale.set(1, 0.7, 1.35);
    put(duck, sphere(0.2), mat(i === 2 ? '#FFD84D' : '#FFFFFF', 0.4), 0, 0.5, 0.3);
    put(duck, rbox(0.14, 0.06, 0.18, 0.03), mat('#F5A524'), 0, 0.47, 0.53);
    for (const s of [-1, 1]) put(duck, sphere(0.035, 6, 5), mat('#23324A'), 0.09 * s, 0.56, 0.44, false);
    duck.scale.setScalar(i === 2 ? 0.7 : 1);
    scene.add(duck);
    const r = 1.4 + i * 0.6, sp = 0.3 + i * 0.12, off = i * 2;
    anims.push((_dt, t) => {
      const a = t * sp + off;
      duck.position.set(POND.x + Math.cos(a) * r, 0.02 + Math.sin(t * 3 + i) * 0.03, POND.z + Math.sin(a) * r);
      duck.rotation.y = -a + Math.PI;
    });
  }
  obstacles.push({ kind: 'circle', x: POND.x, z: POND.z, hx: 0, hz: 0, r: POND.r + 0.5 });
  // Hills behind the village ("a village on a hill")
  const hillMats = (SEASON_LOOK[season].hills ?? ['#86C95E', '#6FBF73', '#A3D65C']).map((c) => mat(c, 0.9));
  for (const [i, [x, z, r, hgt]] of ([[-16, -33, 9, 0.4], [14, -34, 10, 0.4], [-32, -30, 8, 0.5], [32, -30, 8, 0.45], [0, -38, 12, 0.35]] as const).entries()) {
    const hill = put(statics, new THREE.SphereGeometry(r, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), hillMats[i % 3], x, -0.1, z);
    hill.scale.y = hgt;
  }
  // Fountain in the square
  const f = fountain();
  f.scale.setScalar(1.4);
  scene.add(f);
  obstacles.push({ kind: 'circle', x: 0, z: 0, hx: 0, hz: 0, r: 2.2 });
  // Trees, bushes and flowers round the edges
  const trees: [number, number, number][] = [[-36, -24, 1.4], [-30, -18, 1.1], [-22, -22, 1.3], [-6, -27, 1.2], [6, -27, 1.4], [22, -23, 1.2], [30, -18, 1.3], [36, -24, 1.1],
    [-36, 6, 1.2], [36, 6, 1.3], [-36, 14, 1.1], [36, 13, 1.2], [-35, 26, 1.3], [35, 26, 1.1], [-30, 35, 1.2], [-18, 35, 1.3], [0, 36, 1.1], [18, 35, 1.2], [30, 35, 1.4],
    [-4, -21, 0.9], [4, -21.5, 1], [-22, -14, 0.8], [22, -14, 0.9], [-4.5, 12, 0.8], [4.5, 12.5, 0.85]];
  const kinds: TreeKind[] = ['round', 'tall', 'round', 'pine'];
  trees.forEach(([x, z, s], i) => { const [leaf, fruit] = TREE_LOOKS[i % TREE_LOOKS.length]; const t = tree(s, leaf, fruit, kinds[i % kinds.length]); t.position.set(x, 0, z); t.rotation.y = x * 2.3 + z; statics.add(t); obstacles.push({ kind: 'circle', x, z, hx: 0, hz: 0, r: 0.45 * s }); });
  // The wider town edge: a ring of pines and tall trees round the table
  for (let i = 0; i < 34; i++) {
    const side = i % 4, k = Math.floor(i / 4) / 8;
    const [x, z] = side === 0 ? [-44 + (i % 3) * 1.5, -36 + k * 82] : side === 1 ? [44 - (i % 3) * 1.5, -36 + k * 82] : side === 2 ? [-40 + k * 80, -37 + (i % 3)] : [-40 + k * 80, 45 - (i % 3)];
    const t = tree(1 + ((i * 7) % 5) * 0.12, TREE_LOOKS[i % 2 ? 0 : 4][0], undefined, i % 3 ? 'pine' : 'tall');
    t.position.set(x, 0, z); t.rotation.y = i * 1.7;
    statics.add(t);
  }
  ([[-13.5, -5], [13.5, -5.2], [-4, 6.5], [4, 6.5], [-31, -6], [31, -6], [-22, 14], [22, 14], [-8, 14.2], [8, 14.2]] as [number, number][]).forEach(([x, z], i) => { const b = bush('#5DB143', ['#FFB4C8', '#FFD84D', '#C9A7FF', '#FF8A5C', '#FFFFFF'][i % 5]); b.position.set(x, 0, z); statics.add(b); });
  wildflowers();

  // ---------------------------------------------------------------- street lamps (lit at night)
  const bulbMat = new THREE.MeshStandardMaterial({ color: '#FFF3C4', emissive: '#FFC861', emissiveIntensity: 0, roughness: 0.3 });
  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d')!; const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,220,140,0.9)'); g.addColorStop(1, 'rgba(255,220,140,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const glowMat = new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending });
  const lampSpots: [number, number][] = [];
  for (const x of [-31, -22.5, -13.5, 13.5, 22.5, 31]) { lampSpots.push([x, -3.1]); lampSpots.push([x + 2, 3.1]); }
  lampSpots.push([-1.8, -8], [1.8, -8], [-2.6, 14.6], [2.6, 14.6], [-6, 21], [6, 21], [-18, 21], [18, 21]);
  for (const [x, z] of lampSpots) {
    const made = lampPost(bulbMat);
    if (made) { made.position.set(x, 0, z); statics.add(made); } else {
      put(statics, cyl(0.07, 0.1, 2.6, 10), mat('#2F3B52', 0.4), x, 1.3, z);
      put(statics, rbox(0.4, 0.1, 0.4, 0.04), mat('#2F3B52', 0.4), x, 2.62, z);
      put(statics, sphere(0.2, 14, 10), bulbMat, x, 2.85, z, false);
    }
    const glow = new THREE.Sprite(glowMat);
    glow.position.set(x, made ? 2.64 : 2.85, z);
    glow.scale.setScalar(2.4);
    scene.add(glow);
    obstacles.push({ kind: 'circle', x, z, hx: 0, hz: 0, r: 0.25 });
  }

  // Benches round the square and by the pond, bins and planters along the high street (Blender-made only)
  const face = (x: number, z: number, tx: number, tz: number) => Math.atan2(tx - x, tz - z);
  const street: [StreetProp, number, number, number, number][] = [
    ['signpost', -2.7, 8.6, 0.3, 0.3], ['hedge', -2.6, -11.6, Math.PI / 2, 0], ['hedge', 2.6, -11.6, Math.PI / 2, 0],
    ['flowerbed', -6.6, -11.4, 0, 1.0], ['flowerbed', 6.6, -11.4, 0, 1.0],
    ['drain', -6.6, 1.9, 0, 0], ['drain', 6.6, -1.9, 0, 0], ['drain', -19, -1.9, 0, 0], ['drain', 19, 1.9, 0, 0], ['drain', -31, 1.9, 0, 0], ['drain', 31, -1.9, 0, 0],
    ['bench', -3.3, -6.5, face(-3.3, -6.5, 0, 0), 0.8], ['bench', 3.3, -6.5, face(3.3, -6.5, 0, 0), 0.8],
    ['bench', -12, -16.4, face(-12, -16.4, POND.x, POND.z), 0.8],
    ['bin', -9.8, 3.3, 0, 0.35], ['bin', 9.8, 3.3, 0, 0.35],
    ['planter', -10, -3.4, 0, 0.6], ['planter', 10, -3.4, 0, 0.6], ['planter', -24.5, -3.4, 0, 0.6], ['planter', 24.5, -3.4, 0, 0.6],
  ];
  for (const [kind, x, z, ry, r] of street) {
    const o = streetProp(kind);
    if (!o) continue;
    o.position.set(x, 0, z);
    o.rotation.y = ry;
    statics.add(o);
    if (r) obstacles.push({ kind: 'circle', x, z, hx: 0, hz: 0, r });
  }
  // Kerbs along the high street (gaps where paths cross), and zebra crossings
  const kerb = mat('#D8CDB8', 0.8);
  for (const z of [-2.7, 2.7]) for (const [a, b] of [[-35, -8.3], [8.3, 35]] as const) put(statics, rbox(b - a, 0.14, 0.22, 0.05, 1), kerb, (a + b) / 2, 0.07, z, false);
  const zebra = mat('#FFFFFF', 0.6);
  for (const cx of [-13.5, 13.5]) for (let k = 0; k < 6; k++) put(statics, rbox(1.4, 0.03, 0.4, 0.02, 1), zebra, cx + 2, 0.075, -2.0 + k * 0.8, false);

  // ---------------------------------------------------------------- buildings
  const placed: Placed[] = [];
  const signs: THREE.Sprite[] = [];
  const windowMats: THREE.MeshStandardMaterial[] = [];
  const pickables: THREE.Object3D[] = [];
  const playerColours = save.players.map((p) => p.colour);
  // Whose side is whose, and who lives in each house
  const sideChild = (key?: string) => familyChild(key);
  const ownerOf = (def: BuildingDef) => (def.owner ? getSave().players.find((p) => p.child === def.owner) : undefined);
  const myHouse = houseOf(player.child)?.id ?? null;
  const faceOf = (key?: string) => { const c = sideChild(key); return c ? avatarIcon(c.animal, c.colour) : undefined; };
  const houseName = (def: BuildingDef) => { const c = sideChild(def.owner); return c ? `${c.displayName}'s House` : def.name; };
  const plots: GardenPlot[] = [];
  for (const def of BUILDINGS) {
    if (def.kind === 'house') { const c = sideChild(def.owner); if (c) def.colour = c.colour; def.name = houseName(def); }
    if (def.kind === 'garden') { const c = sideChild(def.owner); if (c) { def.colour = c.colour; def.name = `${c.displayName}'s Garden`; } }
    const plot = def.kind === 'garden' ? gardenPlot(def.colour, () => (def.owner ? progressFor(def.owner).myGarden ?? null : null)) : null;
    if (plot) {
      plots.push(plot);
      // The Homework Hub's trophies are only fetched for somebody who has begun one
      const kid = sideChild(def.owner), p = kid && progressFor(kid.key);
      if (kid && p && (p.rocket || p.workshop || p.quest)) void import('../homework/trophies').then((t) => { if (!disposed) plot.statues(t.gardenStatues(kid)); });
    }
    const model = plot ?? buildingModel(def.model, def.colour, playerColours);
    model.group.position.set(def.x, 0, def.z);
    if (def.facing === 'north') model.group.rotation.y = Math.PI;
    scene.add(model.group);
    mergeStatic(model.group, true);
    model.group.traverse((c) => (c.userData.building = def.id));
    pickables.push(model.group);
    if (model.anim) anims.push(model.anim);
    windowMats.push(...model.windows);
    const [hx, hz] = model.half;
    obstacles.push({ kind: 'box', x: def.x, z: def.z, hx, hz, r: 0 });
    const dz = def.facing === 'south' ? 1 : -1;
    const door = new THREE.Vector3(def.x, 0, def.z + dz * (hz + 0.55));
    placed.push({ def, model, door, inside: false });
    // Picture sign
    const face = faceOf(def.side);
    const icon = def.kind === 'house' ? (faceOf(def.owner) ?? 'cottage') : def.id === 'townhall' ? 'townhall' : def.kind === 'soon' ? def.id : def.model === 'crooked_tower' ? 'tower' : def.model;
    const sign = signSprite(icon, def.name, def.colour, def.kind === 'soon' || (def.kind === 'game' && !def.built), face && def.kind !== 'house' ? { svg: face, colour: sideChild(def.side)!.colour } : undefined);
    const signY: Record<string, number> = { garden: 3.4, townhall: 12.6, crooked_tower: 12.4, workshop: 8, burrow: 5.8, launchpad: 7.4, cottage: 6.8 };
    // A garden's sign stands at the back, so it does not hide the plants
    sign.position.set(def.x, signY[def.model] ?? 6.8, def.z + dz * (def.kind === 'garden' ? -2.4 : 1.2));
    sign.userData.building = def.id;
    scene.add(sign);
    signs.push(sign);
    pickables.push(sign);
  }

  // Banners over the high street where each child's side starts
  for (const [key, x] of [['ezra', -13.5], ['ebony', 13.5]] as const) {
    const c = sideChild(key);
    if (!c) continue;
    const b = sideBanner(avatarIcon(c.animal, c.colour), c.displayName, c.colour, x < 0);
    b.position.set(x, 4.2, 1.6);
    b.userData.side = key;
    scene.add(b);
    signs.push(b); // fades like the signs when it would hide you
  }

  // ---------------------------------------------------------------- ticket padlocks over game doors
  const lockTex = (() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const img = new Image();
    img.onload = () => { const x = cv.getContext('2d')!; x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(64, 64, 60, 0, Math.PI * 2); x.fill(); x.drawImage(img, 16, 12, 96, 96); tex.needsUpdate = true; };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(PADLOCK.replace('class="icon padlock"', 'width="96" height="96"'))}`;
    return tex;
  })();
  const lockMat = new THREE.SpriteMaterial({ map: lockTex, transparent: true, depthWrite: false });
  const locks: THREE.Sprite[] = [];
  for (const p of placed) {
    if ((p.def.kind !== 'game' && p.def.kind !== 'house') || !p.def.built) continue;
    const l = new THREE.Sprite(lockMat);
    l.scale.setScalar(1.3);
    l.position.set(p.door.x, 2.6, p.door.z);
    l.userData.building = p.def.id;
    l.visible = false;
    scene.add(l); locks.push(l);
  }
  const updateLocks = () => { const on = !!o.needsTicket?.(); locks.forEach((l) => (l.visible = on)); };
  updateLocks();
  const lockTimer = window.setInterval(updateLocks, 3000);

  // ---------------------------------------------------------------- unlocks
  const unlockObjs = new Map<string, THREE.Object3D>();
  /** Planet moons: faint by day, bright at night. */
  const skyMats: THREE.Material[] = [];
  /** Things that only shine at night (the tower's lighthouse beam), with their full brightness. */
  const nightMats: [THREE.Material, number][] = [];
  function spawnUnlock(u: Unlock): THREE.Object3D | null {
    const d = unlockModel(u.spawn, player);
    if (!d) return null;
    if (u.spot === 'workshop_roof') {
      placed.find((p) => p.def.id === 'workshop')?.model.group.add(d.obj);
    } else if (u.spot === 'launch_pad') {
      const pad = placed.find((p) => p.def.id === 'launchpad')?.model.group;
      if (!pad) return null;
      const old = pad.getObjectByName('pad_rocket');
      if (old) old.visible = false;
      d.obj.position.set(0.8, 0.4, -0.4);
      pad.add(d.obj);
    } else if (u.spot === 'crooked_tower' || u.spot === 'burrow' || u.spot === 'quarry' || u.spot === 'cottage') {
      // Belongs to the building itself (glow, a model in the yard, its windows)
      const id = u.spot === 'crooked_tower' ? 'tower' : u.spot === 'cottage' ? (myHouse ?? 'house_ezra') : u.spot;
      placed.find((p) => p.def.id === id)?.model.group.add(d.obj);
      const nm = d.obj.userData.nightMats as [THREE.Material, number][] | undefined;
      if (nm) nightMats.push(...nm);
    } else if (u.spot === 'fountain') {
      // Sits in the fountain bowl, which is already in the way
      scene.add(d.obj);
    } else if (u.spot === 'sky') {
      const at = SPOTS.sky;
      d.obj.position.set(at[0], at[1], at[2]);
      scene.add(d.obj);
      const mats = d.obj.userData.skyMats as THREE.Material[] | undefined;
      if (mats) skyMats.push(...mats);
    } else {
      const at = SPOTS[u.spot];
      if (!at) return null;
      d.obj.position.set(at[0], at[1], at[2]);
      if (at[2] < -2 && at[2] > -8) d.obj.rotation.y = 0; else if (at[2] > 2) d.obj.rotation.y = Math.PI;
      scene.add(d.obj);
      if (at[1] === 0 && !['roads', 'village_edge', 'high_street'].includes(u.spot)) obstacles.push({ kind: 'circle', x: at[0], z: at[2], hx: 0, hz: 0, r: u.spawn === 'bouncy_castle' ? 2.2 : 0.9 });
    }
    d.obj.traverse((c) => (c.userData.unlock = u.id));
    pickables.push(d.obj);
    if (d.anim) anims.push(d.anim);
    unlockObjs.set(u.id, d.obj);
    return d.obj;
  }
  for (const id of player.town.unlocked) { const u = UNLOCKS.find((x) => x.id === id); if (u) spawnUnlock(u); }
  // The other child's house shows their own window colours and window boxes
  for (const p of placed) {
    const owner = p.def.kind === 'house' ? ownerOf(p.def) : undefined;
    if (!owner || owner.id === player.id) continue;
    for (const u of UNLOCKS) {
      if (u.spot !== 'cottage' || !owner.town.unlocked.includes(u.id)) continue;
      const d = unlockModel(u.spawn, owner);
      if (!d) continue;
      p.model.group.add(d.obj);
      if (d.anim) anims.push(d.anim);
    }
  }

  // ---------------------------------------------------------------- shop decorations
  const decoObjs = new Map<ShopItem, { decor: Decor; obstacle: Obstacle }>();
  const decoRadius: Record<string, number> = { tree: 0.5, flowers: 1.05, bench: 0.9, balloons: 0.4, fountain: 0.95, snowman: 0.65, rainbow: 0.5, carousel: 2, bigwheel: 1.2, castle: 1.9, 'sweet-bench': 0.95, 'penny-statue': 0.8, 'duck-pond': 1.3, 'bulb-arch': 0.5 };
  function placeDeco(item: ShopItem) {
    const spot = item.spot && DECO_SPOTS[item.spot];
    if (!spot) return;
    const d = shopModel(item.id);
    d.obj.position.set(spot[0], 0, spot[1]);
    d.obj.rotation.y = spot[1] > 1 && spot[1] < 15 ? Math.PI : 0;
    d.obj.traverse((c) => { c.userData.deco = item; c.castShadow = true; });
    scene.add(d.obj);
    if (d.anim) anims.push(d.anim);
    const obstacle: Obstacle = { kind: 'circle', x: spot[0], z: spot[1], hx: 0, hz: 0, r: decoRadius[item.id] ?? 0.8 };
    obstacles.push(obstacle);
    decoObjs.set(item, { decor: d, obstacle });
    pickables.push(d.obj);
  }
  player.shop.forEach(placeDeco);

  mergeStatic(statics);
  freeze(statics);

  // ---------------------------------------------------------------- avatar
  const av = profileAvatar(player);
  scene.add(av.group);
  /** Your own special move (the others in town see it too). */
  const myMove = () => { if (av.moving) return; sfx('whoosh'); av.move(); sendEvent('emote', { m: lookOf(player).mood }); };
  const pos = new THREE.Vector3(0, 0, 4.5);
  let facing = Math.PI;
  const back = o.returnFrom ? placed.find((p) => p.def.id === o.returnFrom) : undefined;
  if (back) {
    // A door facing away from the camera: step further out, so the building does not hide you
    pos.copy(back.door).add(new THREE.Vector3(0, 0, back.def.facing === 'south' ? 1.2 : -4.2));
    facing = back.def.facing === 'south' ? 0 : Math.PI;
    back.inside = true;
    back.model.door.rotation.y = -1.6;
  }
  av.group.position.copy(pos);

  // ---------------------------------------------------------------- playing together
  // The family's other tablets: each child walks round town as their own animal
  joinPlace('village', player);
  const peerAvatars = new Map<string, Avatar>();
  const peers = peersInScene(scene, {
    tagY: 2.35,
    build: (p) => {
      const a = buildAvatar(p.animal as AnimalId, p.colour, unpackLook(p.look), p.name);
      peerAvatars.set(p.sid, a);
      return { group: a.group, update: (dt, t, s) => { a.speed = s; a.update(dt, t); }, dispose: () => peerAvatars.delete(p.sid) };
    },
    onArrive: (p) => { sfx('pop'); toast(screen, `${p.name} is in Brick Town!`, 'helper', 2600); },
  });

  // Their special moves
  const offEmote = onEvent((e) => { if (e.k === 'emote') peerAvatars.get(e.from)?.move(); });

  // Where the others are playing, so they can go and join in
  const where = h('div', { class: 'together-chips', 'aria-live': 'polite' });
  screen.append(where);
  const GAME_DOOR: Record<string, string> = { turbo: 'garage', comet: 'launchpad' };
  const drawWhere = (list: Peer[]) => {
    where.replaceChildren(...list.filter((q) => q.place && q.place !== 'village').map((q) => {
      const game = q.place!.split(':')[0];
      const door = placed.find((pl) => pl.def.id === GAME_DOOR[game]);
      return h('button', { class: 'together-chip', type: 'button', 'aria-label': `${q.name} is playing ${placeName(q.place)}${door ? '. Go there' : ''}`,
        onclick: () => { sfx('tap'); if (door) walkTo(0, 0, door); } },
        h('span', { class: 'face', html: avatarIcon(q.animal as AnimalId, q.colour) }),
        h('span', { class: 'who' }, h('b', {}, q.name), h('small', {}, placeName(q.place))),
        h('span', { class: 'live', 'aria-hidden': 'true' }));
    }));
  };
  const offWhere = onRoster(drawWhere);
  drawWhere(others());

  // ---------------------------------------------------------------- camera
  let zoom = 1.75;
  const camTarget = new THREE.Vector3().copy(pos);
  const vel = new THREE.Vector3();
  const camOffset = new THREE.Vector3(0, 13, 15.5);
  camera.position.copy(pos).add(camOffset.clone().multiplyScalar(back ? 0.45 : 1));
  camera.lookAt(pos);
  let focus: THREE.Vector3 | null = null;
  let cinematic: { from: THREE.Vector3; to: THREE.Vector3; look: THREE.Vector3; t: number; dur: number } | null = null;

  // ---------------------------------------------------------------- path following
  const graph = roadGraph(placed);
  let path: THREE.Vector3[] = [];
  let pathTarget: Placed | null = null;
  function nearestNode(x: number, z: number) {
    let best = 0, bd = Infinity;
    graph.forEach((n, i) => { const d = Math.hypot(n.x - x, n.z - z); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  const side = (z: number) => (z > (RIVER.z0 + RIVER.z1) / 2 ? 1 : 0);
  function walkTo(x: number, z: number, target: Placed | null = null) {
    pathTarget = target;
    const goal = target ? target.door.clone() : new THREE.Vector3(x, 0, z);
    if (!target && side(z) === side(pos.z) && Math.hypot(x - pos.x, z - pos.z) < 14) { path = [goal]; return; }
    const a = nearestNode(pos.x, pos.z), b = target ? (target as any).node as number : nearestNode(x, z);
    path = shortest(graph, a, b).map((i) => new THREE.Vector3(graph[i].x, 0, graph[i].z));
    // Skip the first node if it is behind us
    if (path.length > 1 && path[0].distanceTo(pos) < 2.5) path.shift();
    path.push(goal);
    // Tap marker
    marker.position.set(goal.x, 0.06, goal.z); marker.visible = true; markerT = 0;
  }
  const marker = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.6, 32), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.8, depthWrite: false }));
  marker.rotation.x = -Math.PI / 2;
  marker.visible = false;
  scene.add(marker);
  let markerT = 0;

  // ---------------------------------------------------------------- collisions
  function collide(p: THREE.Vector3) {
    const R = 0.45;
    p.x = Math.min(WORLD.maxX - 1, Math.max(WORLD.minX + 1, p.x));
    p.z = Math.min(WORLD.maxZ - 1.5, Math.max(WORLD.minZ + 1, p.z));
    // River: only the bridge crosses it
    if (p.z > RIVER.z0 - R && p.z < RIVER.z1 + R && Math.abs(p.x) > RIVER.bridge - R) {
      p.z = Math.abs(p.z - (RIVER.z0 - R)) < Math.abs(p.z - (RIVER.z1 + R)) ? RIVER.z0 - R : RIVER.z1 + R;
    }
    if (p.z > RIVER.z0 - 1 && p.z < RIVER.z1 + 1 && Math.abs(p.x) < RIVER.bridge + 0.4) p.x = Math.max(-RIVER.bridge + R, Math.min(RIVER.bridge - R, p.x));
    for (const ob of obstacles) {
      if (ob.kind === 'circle') {
        const dx = p.x - ob.x, dz = p.z - ob.z, d = Math.hypot(dx, dz), min = ob.r + R;
        if (d < min && d > 1e-5) { p.x = ob.x + (dx / d) * min; p.z = ob.z + (dz / d) * min; }
      } else {
        const dx = p.x - ob.x, dz = p.z - ob.z;
        const ox = ob.hx + R - Math.abs(dx), oz = ob.hz + R - Math.abs(dz);
        if (ox > 0 && oz > 0) { if (ox < oz) p.x += Math.sign(dx) * ox; else p.z += Math.sign(dz) * oz; }
      }
    }
  }

  // ---------------------------------------------------------------- day and night
  const hourParam = new URLSearchParams(location.search).get('hour');
  const greySky = new THREE.Color('#A9B4C2');
  const daySky = new THREE.Color('#AEE0FF'), duskSky = new THREE.Color('#F7B58A'), nightSky = new THREE.Color('#1B2A4A');
  const hemi = scene.children.find((c) => (c as THREE.HemisphereLight).isHemisphereLight) as THREE.HemisphereLight;
  const stars = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 600 }, (_, i) => (i % 3 === 1 ? 30 + Math.random() * 40 : (Math.random() - 0.5) * 220) + (i % 3 === 2 ? -60 : 0)), 3)),
    new THREE.PointsMaterial({ color: '#FFFFFF', size: 0.6, transparent: true, opacity: 0 }),
  );
  scene.add(stars);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(3, 24, 16), new THREE.MeshBasicMaterial({ color: '#FFF6D5', transparent: true, opacity: 0 }));
  moon.position.set(-30, 40, -70);
  scene.add(moon);
  let isNight = false;
  const ambient = startAmbient();
  function applyDaylight() {
    const d = daylight(new Date(), hourParam ? Number(hourParam) : undefined);
    const sky = new THREE.Color().copy(nightSky).lerp(d < 0.5 ? duskSky : daySky, d < 0.5 ? d * 2 * 0.8 : 1).lerp(daySky, Math.max(0, (d - 0.5) * 2));
    // Rain and snow: a greyer sky and softer sun
    const dim = weatherDim(weather);
    if (dim < 1) sky.lerp(greySky, (1 - dim) * 1.6 * d);
    (scene.background as THREE.Color).copy(sky);
    (scene.fog as THREE.Fog).color.copy(sky);
    sun.intensity = (0.12 + d * 2.3) * dim;
    hemi.intensity = 0.22 + d * 0.98;
    hemi.color.set(d < 0.3 ? '#6F86C9' : '#DDF1FF');
    hemi.groundColor.set(d < 0.3 ? '#2B3A5C' : '#B8E0A0');
    scene.environmentIntensity = 0.06 + d * 0.44;
    sun.color.set(d < 0.2 ? '#9FB4FF' : d < 0.6 ? '#FFD2A8' : '#FFF1D6');
    const night = 1 - d;
    windowMats.forEach((m) => (m.emissiveIntensity = night * 1.4));
    bulbMat.emissiveIntensity = night * 2.2;
    glowMat.opacity = night * 0.85;
    (stars.material as THREE.PointsMaterial).opacity = Math.max(0, night - 0.3) * 1.2;
    (moon.material as THREE.MeshBasicMaterial).opacity = Math.max(0, night - 0.2);
    skyMats.forEach((m) => (m.opacity = 0.45 + night * 0.55));
    nightMats.forEach(([m, full]) => (m.opacity = Math.max(0, night - 0.25) / 0.75 * full));
    isNight = d < 0.4;
    ambient.setNight(isNight);
    setMusic(isNight ? 'night' : 'village');
  }
  applyDaylight();
  const dayTimer = window.setInterval(applyDaylight, 30000);
  // The gardens' plants keep growing while you are in town
  const plotTimer = window.setInterval(() => plots.forEach((p) => p.refresh()), 4000);
  // Falling snow, rain, blossom or leaves round the camera
  const fx = weatherFx(weather, batterySaver());
  if (fx.object) scene.add(fx.object);

  // ---------------------------------------------------------------- visitors from the games
  let visitors: Visitors | null = null;
  void makeVisitors(scene, batterySaver()).then((v) => { if (disposed) v.dispose(); else { visitors = v; for (const x of v.list) pickables.push(x.group); } }).catch(() => { /* the town works without them */ });

  // ---------------------------------------------------------------- finding the games
  // The next game to try glows: a bouncing star over its door and a trail of
  // golden dots from the child to it. A big Play button walks you there.
  // Your own side first, then your house, then the other side
  const sideRank = (p: Placed) => (p.def.side && p.def.side === player.child ? 0 : p.def.id === myHouse ? 1 : 2);
  const gameDoors = placed
    .filter((p) => (p.def.kind === 'game' || (p.def.kind === 'house' && (p.def.id === myHouse || (!myHouse && !ownerOf(p.def))))) && p.def.built && p.def.game)
    .sort((a, b) => sideRank(a) - sideRank(b));
  const played = (g: GameId) => !!player.games[g] || !!player.town.stats[g];
  const stationDoor = placed.find((p) => p.def.kind === 'station') ?? null;
  const suggested = (o.needsTicket?.() ? stationDoor : null)
    ?? (o.suggest ? gameDoors.find((p) => p.def.id === o.suggest) : undefined)
    ?? gameDoors.find((p) => !played(p.def.game!)) ?? null;
  const beacon = new THREE.Group();
  {
    const gold = new THREE.MeshStandardMaterial({ color: '#FFC93C', emissive: '#FFB020', emissiveIntensity: 0.6, roughness: 0.3 });
    const star = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.42 : 1; i ? star.lineTo(Math.cos(a) * r, Math.sin(a) * r) : star.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const sg = new THREE.ExtrudeGeometry(star, { depth: 0.25, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 });
    sg.center();
    const starMesh = new THREE.Mesh(sg, gold); starMesh.name = 'star'; beacon.add(starMesh);
    const arrow = put(beacon, new THREE.ConeGeometry(0.45, 0.8, 4), gold, 0, -1.3, 0); arrow.rotation.x = Math.PI;
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.5, 40), new THREE.MeshBasicMaterial({ color: '#FFE680', transparent: true, opacity: 0.7, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.name = 'ring'; beacon.add(ring);
  }
  beacon.visible = !!suggested;
  if (suggested) { beacon.position.set(suggested.door.x, 0, suggested.door.z); scene.add(beacon); }
  const trailMat = new THREE.MeshBasicMaterial({ color: '#FFB020', transparent: true, opacity: 0.95, depthWrite: false });
  const trailEdge = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.9, depthWrite: false });
  const trailDots: THREE.Mesh[] = [];
  const dotGeo = new THREE.CircleGeometry(0.26, 16); dotGeo.rotateX(-Math.PI / 2);
  const edgeGeo = new THREE.CircleGeometry(0.36, 16); edgeGeo.rotateX(-Math.PI / 2); edgeGeo.translate(0, -0.01, 0);
  for (let i = 0; i < 60; i++) { const d = new THREE.Mesh(dotGeo, trailMat); d.add(new THREE.Mesh(edgeGeo, trailEdge)); d.position.y = 0.05; d.visible = false; scene.add(d); trailDots.push(d); }
  let trailRoute: THREE.Vector3[] = [];
  let trailT = 0;
  function routeTo(target: Placed): THREE.Vector3[] {
    const a = nearestNode(pos.x, pos.z), b = (target as any).node as number;
    const r = [pos.clone(), ...shortest(graph, a, b).map((i) => new THREE.Vector3(graph[i].x, 0, graph[i].z)), target.door.clone()];
    if (r.length > 2 && r[1].distanceTo(r[0]) < 2.5 && r[2].distanceTo(r[0]) < r[1].distanceTo(r[2]) + 1) r.splice(1, 1);
    return r;
  }
  function updateGuide(dt: number, t: number) {
    if (!suggested || leaving) { trailDots.forEach((d) => (d.visible = false)); beacon.visible = false; return; }
    beacon.visible = true;
    const star = beacon.getObjectByName('star')!;
    star.position.y = 5.3 + Math.abs(Math.sin(t * 2.6)) * 0.6;
    star.rotation.y = t * 1.6;
    beacon.children[1].position.y = star.position.y - 1.3;
    const ring = beacon.getObjectByName('ring')!;
    ring.scale.setScalar(1 + Math.sin(t * 3) * 0.12);
    // Re-plan the trail now and then, and lay dots along it
    trailT -= dt;
    if (trailT <= 0) { trailRoute = routeTo(suggested); trailT = 0.4; }
    const near = suggested.door.distanceTo(pos) < 3.5;
    let used = 0;
    if (!near && trailRoute.length > 1) {
      const step = 1.3, shift = (t * 1.6) % step;
      let carry = shift;
      for (let i = 0; i < trailRoute.length - 1 && used < trailDots.length; i++) {
        const a = trailRoute[i], b = trailRoute[i + 1], len = a.distanceTo(b);
        for (let d = carry; d < len && used < trailDots.length; d += step) {
          const dot = trailDots[used++];
          dot.position.set(a.x + (b.x - a.x) * (d / len), 0.16, a.z + (b.z - a.z) * (d / len));
          // Fade the first dots in so they don't sit under the child's feet
          dot.scale.setScalar(Math.min(1, dot.position.distanceTo(pos) / 2) * (1 + 0.25 * Math.sin(t * 6 - used * 0.5)));
          dot.visible = true;
        }
        carry = (carry - len) % step; if (carry < 0) carry += step;
      }
    }
    for (let i = used; i < trailDots.length; i++) trailDots[i].visible = false;
  }

  // ---------------------------------------------------------------- HUD
  const tb = topbar({ player, onPlayer: () => { dispose(); o.onPlayer(); } });
  const zoomIn = button({ icon: 'plus', aria: 'Zoom in', colour: 'white', round: true, onClick: () => (zoom = Math.max(0.55, zoom - 0.35)) });
  const zoomOut = button({ label: '−', aria: 'Zoom out to see the whole town', colour: 'white', round: true, onClick: () => (zoom = Math.min(2.8, zoom + 0.35)) });
  zoomOut.style.fontSize = '40px';
  const zoomBox = h('div', { class: 'above-touch', style: 'right:16px;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:12px' }, zoomIn, zoomOut);
  const grown = button({ icon: 'grownups', aria: 'Grown-ups', colour: 'white', round: true, onClick: o.onGrownups });
  const decorate = button({ icon: 'paint', aria: 'Move my things', colour: 'white', round: true, onClick: () => setDecorating(!decorating) });
  const lookBtn = h('button', { class: 'btn white round village-look', type: 'button', 'aria-label': 'My look', html: LOOK_ICONS.hanger });
  lookBtn.addEventListener('click', () => { sfx('tap'); if (leaving || !o.onLook) return; dispose(); o.onLook(); });
  const mood = MOODS.find((m) => m.id === lookOf(player).mood)!;
  const moveBtn = h('button', { class: 'btn white round village-look', type: 'button', 'aria-label': `My move: ${mood.move}`, html: MOOD_ICONS[mood.id] });
  moveBtn.addEventListener('click', myMove);
  const leftDock = h('div', { class: 'above-touch', style: 'left:16px;bottom:22px;display:flex;gap:12px' }, grown, ...(o.onLook ? [lookBtn] : []), moveBtn, decorate);
  if (player.shop.length === 0) decorate.style.display = 'none';
  // Big Play button: walks to the next game, or offers every game once all are tried
  const picOf = (def: BuildingDef) => (def.kind === 'house' ? faceOf(def.owner) : undefined) ?? BUILDING_ICONS[def.model === 'crooked_tower' ? 'tower' : def.model] ?? BUILDING_ICONS.townhall;
  const playPic = (p: Placed) => htmlEl(picOf(p.def));
  const play = h('button', { class: 'btn green round big village-play', type: 'button', 'aria-label': suggested ? `Play ${suggested.def.name}` : 'Play a game' });
  play.append(suggested ? playPic(suggested) : htmlEl(BUILDING_ICONS.townhall), h('span', { class: 'go' }));
  if (!suggested) play.replaceChildren(htmlEl(`<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><path d="M20 12l34 20-34 20z" fill="#fff"/></svg>`));
  let picker: HTMLElement | null = null;
  play.addEventListener('click', () => {
    sfx('tap');
    if (leaving) return;
    if (suggested) { walkTo(0, 0, suggested); return; }
    if (picker) { picker.remove(); picker = null; return; }
    picker = h('div', { class: 'village-picker above-touch', role: 'dialog', 'aria-label': 'Pick a game' });
    for (const g of gameDoors) {
      const b = h('button', { class: 'village-pick', type: 'button', 'aria-label': g.def.name }, playPic(g), h('b', {}, g.def.name));
      b.addEventListener('click', () => { sfx('tap'); picker?.remove(); picker = null; walkTo(0, 0, g); });
      picker.append(b);
    }
    screen.append(picker);
  });
  const playDock = h('div', { class: 'above-touch village-play-dock' }, play);
  screen.append(tb.el, zoomBox, leftDock, playDock);
  const offTouch = touchControls(screen, [], { onTap: (e) => tapAt(e) });

  // ---------------------------------------------------------------- doors
  let leaving = false;
  function enter(p: Placed) {
    if (leaving) return;
    path = []; pathTarget = null;
    const def = p.def;
    if (def.kind === 'shop') { sfx('pop'); o.onShop((item) => { if (item) { placeDeco(item); decorate.style.display = ''; const s = DECO_SPOTS[item.spot!]; reveal(new THREE.Vector3(s[0], 0, s[1]), `Your new ${item.id === 'bigwheel' ? 'big wheel' : item.id}!`); } }); return; }
    if (def.kind === 'townhall') { sfx('pop'); o.onTownHall(); return; }
    if (def.kind === 'garden') { sfx('pop'); tune(def.tune, { step: 0.1 }); if (o.onGarden && def.owner) { dispose(); o.onGarden(def.owner, def.id); } return; }
    if (def.kind === 'outfits') { sfx('pop'); tune(def.tune, { step: 0.1 }); if (o.onOutfits) { dispose(); o.onOutfits(); } return; }
    if (def.kind === 'station') { sfx('pop'); tune(def.tune, { step: 0.12 }); o.onStation?.(); return; }
    if (def.kind === 'soon' || !def.built || !def.game) { sfx('pop'); o.onSoon(def); return; }
    // A house: your own opens Dream House; the other child's is look-only
    let visit: Profile | null = null;
    if (def.kind === 'house') {
      const owner = ownerOf(def);
      if (owner && owner.id !== player.id) visit = owner;
      else if (!owner && myHouse) { sfx('pop'); toast(screen, 'Nobody has moved in yet!', 'home', 2200); return; }
      if (visit && !o.onVisit) return;
    }
    if (o.needsTicket?.()) { sfx('oops'); o.onNeedTicket?.(def); return; }
    if (!o.canPlay()) { o.onTimeUp(); return; }
    // Door swings, the camera flies in, then the game loads
    leaving = true;
    sfx('whoosh');
    tune(def.tune, { step: 0.1 });
    const into = new THREE.Vector3(def.x, 0, def.z);
    cinematic = { from: camera.position.clone(), to: p.door.clone().add(new THREE.Vector3(0, 1.6, def.facing === 'south' ? 2.6 : -2.6)), look: p.door.clone().setY(1.2), t: 0, dur: 0.9 };
    const t0 = performance.now();
    anims.push(() => {
      const k = Math.min(1, (performance.now() - t0) / 700);
      if (p.model.door.userData.roller) p.model.door.userData.roller.position.y = k * 2.4;
      else p.model.door.rotation.y = -k * 1.6;
      av.group.position.lerp(into, 0.04);
      av.group.scale.setScalar(Math.max(0.01, 1 - k * 0.6));
    });
    setTimeout(() => {
      const cover = h('div', { style: `position:absolute;inset:0;z-index:50;background:${def.colour};display:grid;place-items:center;animation:fade .35s` });
      const pic = h('div', { html: picOf(def), style: 'width:180px;height:180px;animation:wobble .8s infinite' });
      cover.append(h('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:16px' }, pic, h('div', { style: 'color:#fff;font-size:40px;font-weight:700;text-shadow:0 3px 0 rgba(0,0,0,.15)' }, def.name)));
      screen.append(cover);
      setTimeout(() => { dispose(); if (visit) o.onVisit!(visit, def.id); else o.onEnterGame(def.game!, def.id); }, 450);
    }, 950);
  }

  // ---------------------------------------------------------------- taps and drags
  const ray = pickRay();
  const ndc = new THREE.Vector2();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const pointers = new Map<number, { x: number; y: number; sx: number; sy: number }>();
  let pinchStart = 0, pinchZoom = 1;
  let dragging: { item: ShopItem; obj: THREE.Object3D } | null = null;
  let decorating = false;
  const spotRings: THREE.Mesh[] = [];
  const ringMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.7, depthWrite: false });
  for (const [, [x, z]] of Object.entries(DECO_SPOTS)) {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.05, 32), ringMat);
    r.rotation.x = -Math.PI / 2; r.position.set(x, 0.07, z); r.visible = false;
    scene.add(r); spotRings.push(r);
  }
  function setDecorating(on: boolean) {
    decorating = on;
    decorate.replaceChildren(...button({ icon: on ? 'tick' : 'paint', aria: '' }).childNodes);
    decorate.classList.toggle('green', on); decorate.classList.toggle('white', !on);
    spotRings.forEach((r) => (r.visible = on));
    if (on) toast(screen, 'Drag your things to a new spot!', 'paint', 2200);
  }

  function pick(ev: PointerEvent): THREE.Intersection | null {
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.set(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.intersectObjects(pickables, true)[0] ?? null;
  }
  function groundPoint(ev: PointerEvent): THREE.Vector3 | null {
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.set(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const p = new THREE.Vector3();
    return ray.ray.intersectPlane(groundPlane, p) ? p : null;
  }
  const canvas = renderer.domElement;
  canvas.addEventListener('pointerdown', (ev) => {
    pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, sx: ev.clientX, sy: ev.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchStart = Math.hypot(a.x - b.x, a.y - b.y); pinchZoom = zoom;
      dragging = null;
    } else if (decorating) {
      const hit = pick(ev);
      const item = hit?.object.userData.deco as ShopItem | undefined;
      if (item) { const d = decoObjs.get(item); if (d) { dragging = { item, obj: d.decor.obj }; canvas.setPointerCapture(ev.pointerId); sfx('pop'); } }
    }
  });
  canvas.addEventListener('pointermove', (ev) => {
    const p = pointers.get(ev.pointerId);
    if (!p) return;
    p.x = ev.clientX; p.y = ev.clientY;
    if (pointers.size === 2 && pinchStart > 0) {
      const [a, b] = [...pointers.values()];
      zoom = Math.min(2.8, Math.max(0.55, pinchZoom * (pinchStart / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)))));
    } else if (dragging) {
      const g = groundPoint(ev);
      if (g) dragging.obj.position.set(g.x, 0.4, g.z);
    }
  });
  const up = (ev: PointerEvent) => {
    const p = pointers.get(ev.pointerId);
    pointers.delete(ev.pointerId);
    if (pointers.size < 2) pinchStart = 0;
    if (!p) return;
    if (dragging) {
      // Snap to the nearest free spot
      const { item, obj } = dragging;
      dragging = null;
      let best: string | null = null, bd = Infinity;
      for (const [id, [x, z]] of Object.entries(DECO_SPOTS)) {
        if (player.shop.some((s) => s !== item && s.spot === id)) continue;
        const d = Math.hypot(x - obj.position.x, z - obj.position.z);
        if (d < bd) { bd = d; best = id; }
      }
      if (best && moveItem(player, item, best)) {
        const [x, z] = DECO_SPOTS[best];
        obj.position.set(x, 0, z);
        const ob = decoObjs.get(item)!.obstacle; ob.x = x; ob.z = z;
        sfx('land');
        effects.push(sparkleBurst(scene, new THREE.Vector3(x, 0.8, z)));
      }
      return;
    }
    if (Math.hypot(p.x - p.sx, p.y - p.sy) > 12) return; // a drag, not a tap
    tapAt(ev);
  };
  function tapAt(ev: PointerEvent) {
    if (leaving || cinematic) return;
    const hit = pick(ev);
    for (let x: THREE.Object3D | null = hit?.object ?? null; x; x = x.parent) if (x === av.group) { myMove(); return; }
    const guest = visitors?.find(hit?.object ?? null);
    if (guest) { sfx('pop'); guest.greet(); toast(screen, `${guest.name}: ${guest.line}`, 'helper', 4200); return; }
    const bid = hit?.object.userData.building as string | undefined;
    const uid = hit?.object.userData.unlock as string | undefined;
    if (bid) { const pl = placed.find((x) => x.def.id === bid)!; sfx('tap'); walkTo(0, 0, pl); return; }
    if (uid) { const u = UNLOCKS.find((x) => x.id === uid); if (u) { sfx('sparkle'); toast(screen, u.label, 'star', 2200); effects.push(sparkleBurst(scene, hit!.point.clone())); } return; }
    const g = groundPoint(ev);
    if (g) walkTo(g.x, g.z);
  }
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', (ev) => { pointers.delete(ev.pointerId); dragging = null; });
  const onWheel = (ev: WheelEvent) => { ev.preventDefault(); zoom = Math.min(2.8, Math.max(0.55, zoom + ev.deltaY * 0.002)); };
  canvas.addEventListener('wheel', onWheel, { passive: false });

  // ---------------------------------------------------------------- reveals
  const effects: ((dt: number) => boolean)[] = [];
  function reveal(at: THREE.Vector3, label: string, obj?: THREE.Object3D | null) {
    focus = at.clone();
    if (obj) { obj.scale.setScalar(0.01); const t0 = performance.now(); anims.push(() => { const k = Math.min(1, (performance.now() - t0) / 700); obj.scale.setScalar(Math.max(0.01, k < 1 ? k + Math.sin(k * Math.PI) * 0.3 : 1)); }); }
    effects.push(sparkleBurst(scene, at.clone().setY(at.y + 1.5)));
    sfx('sparkle');
    toast(screen, `Look what's new! ${label}`, 'star', 2600);
    setTimeout(() => { if (focus && focus.equals(at)) focus = null; }, 2400);
  }
  town.checkUnlocks(player);
  const pending = town.pending(player);
  if (pending.length) {
    pending.forEach((u, i) => {
      setTimeout(() => {
        const obj = spawnUnlock(u);
        applyDaylight(); // night-only glows start at the right brightness
        const spot = SPOTS[u.spot] ?? [0, 0, 0];
        const at = u.spot === 'workshop_roof' ? new THREE.Vector3(-18, 4, -9) : u.spot === 'crooked_tower' ? new THREE.Vector3(-27, 9, -9) : new THREE.Vector3(...spot);
        reveal(at, u.label, obj);
      }, 1200 + i * 2800);
    });
    town.markRevealed(pending.map((u) => u.id), player);
  }
  if (suggested) setTimeout(() => {
    if (disposed || leaving) return;
    toast(screen, `Follow the gold dots to ${suggested.def.name}!`, 'star', 4500);
    // Brand new to town: the camera glides over to show where the first game is, then comes back
    if (!gameDoors.some((g) => played(g.def.game!))) {
      const at = suggested.door.clone();
      focus = at;
      setTimeout(() => { if (focus === at) focus = null; }, 2400);
    }
  }, pending.length ? 1200 + pending.length * 2800 : 1000);

  // ---------------------------------------------------------------- frame
  let nearTune: string | null = null;
  stage.onFrame((dt, t) => {
    input.update();
    updateGuide(dt, t);
    for (const a of anims) a(dt, t);
    for (let i = effects.length - 1; i >= 0; i--) if (!effects[i](dt)) effects.splice(i, 1);
    const jet = f.getObjectByName('jet');
    if (jet) jet.scale.setScalar(1 + Math.sin(t * 6) * 0.15);
    water.color.setHSL(0.56, 0.75, 0.62 + Math.sin(t * 0.8) * 0.02);
    if (marker.visible) { markerT += dt; marker.scale.setScalar(1 + markerT); (marker.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.8 - markerT); if (markerT > 0.8) marker.visible = false; }

    if (!leaving) {
      // Stick or keys steer and cancel the tap path
      let mx = input.move.x, mz = -input.move.y;
      if (Math.hypot(mx, mz) > 0.1) { path = []; pathTarget = null; }
      else if (path.length) {
        const next = path[0];
        const dx = next.x - pos.x, dz = next.z - pos.z, d = Math.hypot(dx, dz);
        if (d < 0.35) { path.shift(); if (!path.length && pathTarget) enter(pathTarget); mx = mz = 0; }
        else { mx = dx / d; mz = dz / d; }
      }
      // Ease up to speed and glide to a stop, so walking feels smooth
      const speed = 6.5;
      const mag = Math.min(1, Math.hypot(mx, mz));
      const wantVx = mag > 0.05 ? (mx / Math.hypot(mx, mz)) * mag * speed : 0;
      const wantVz = mag > 0.05 ? (mz / Math.hypot(mx, mz)) * mag * speed : 0;
      const k = Math.min(1, dt * (mag > 0.05 ? 10 : 14));
      vel.x += (wantVx - vel.x) * k; vel.z += (wantVz - vel.z) * k;
      const moving = Math.hypot(vel.x, vel.z) > 0.4;
      pos.x += vel.x * dt; pos.z += vel.z * dt;
      if (mag > 0.05) facing = Math.atan2(mx, mz);
      collide(pos);
      av.group.position.copy(pos);
      av.group.position.y = 0;
      av.speed = moving ? 1 : 0;
      let dr = facing - av.group.rotation.y;
      dr = Math.atan2(Math.sin(dr), Math.cos(dr));
      av.group.rotation.y += dr * Math.min(1, dt * 10);

      // Walking into a door
      for (const p of placed) {
        const d = Math.hypot(p.door.x - pos.x, p.door.z - pos.z);
        if (!p.inside && d < 0.9 && (pathTarget === null || pathTarget === p)) { p.inside = true; enter(p); }
        else if (p.inside && d > 2.2) {
          p.inside = false;
          if (p.model.door.rotation.y !== 0) { const t0 = performance.now(); const pd = p.model.door; anims.push(() => { pd.rotation.y = Math.min(0, -1.6 + ((performance.now() - t0) / 500) * 1.6); }); }
        }
      }
      // Each building hums its tune when you walk close
      let closest: Placed | null = null, cd = 5;
      for (const p of placed) { const d = Math.hypot(p.door.x - pos.x, p.door.z - pos.z); if (d < cd) { cd = d; closest = p; } }
      if (closest && closest.def.id !== nearTune) { nearTune = closest.def.id; tune(closest.def.tune, { volume: 0.06, step: 0.12 }); }
      else if (!closest) nearTune = null;
    }
    av.update(dt, t);
    peers.update(dt, t);
    visitors?.update(dt, t, pos, isNight);
    sendPos({ x: pos.x, z: pos.z, h: av.group.rotation.y, s: av.speed });
    ambient.setFountain(Math.max(0, 1 - Math.hypot(pos.x, pos.z) / 14));

    // Camera
    if (cinematic) {
      cinematic.t += dt / cinematic.dur;
      const k = Math.min(1, cinematic.t);
      const e = k * k * (3 - 2 * k);
      camera.position.lerpVectors(cinematic.from, cinematic.to, e);
      camera.lookAt(cinematic.look);
    } else {
      // Always follow the child, looking a little ahead of where they walk
      const want = focus ? focus.clone() : pos.clone().add(new THREE.Vector3(vel.x * 0.35, 0, vel.z * 0.35));
      camTarget.lerp(want, Math.min(1, dt * (focus ? 2.5 : 6)));
      const offset = camOffset.clone().multiplyScalar(zoom);
      camera.position.lerp(camTarget.clone().add(offset), Math.min(1, dt * 6));
      camera.lookAt(camTarget.x, camTarget.y + 0.8, camTarget.z);
    }
    // Signs right in front of the camera fade out so they never block the view,
    // and so does one between the camera and you (by a door that faces away)
    for (const sg of signs) {
      const d = sg.position.distanceTo(camera.position);
      const m = sg.material as THREE.SpriteMaterial;
      const dz = sg.position.z - pos.z;
      const hides = Math.abs(sg.position.x - pos.x) < 4.5 && dz > 0 && dz < 7;
      m.opacity = Math.min(hides ? 0.25 : 1, Math.max(0, (d - 11) / 5));
      sg.visible = m.opacity > 0.02;
    }
    fx.update(dt, t, camTarget);
    sun.position.set(camTarget.x + 18, 30, camTarget.z + 14);
    sun.target.position.copy(camTarget);
    sun.target.updateMatrixWorld();
  });
  if (!fancy) renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1));
  stage.start();

  // Test hook for automated checks (only with ?test in the address)
  if (location.search.includes('test')) {
    (window as any).__village = {
      walkToBuilding: (id: string) => { const pl = placed.find((x) => x.def.id === id); if (pl) walkTo(0, 0, pl); },
      teleport: (x: number, z: number) => { pos.set(x, 0, z); path = []; },
      state: () => ({ x: pos.x, z: pos.z, path: path.length, unlocks: [...unlockObjs.keys()], decos: player.shop.length, night: isNight }),
      peers: () => peers.list().map((p) => ({ name: p.peer.name, x: p.x, z: p.z })),
      setZoom: (z: number) => (zoom = z),
      scene,
    };
  }

  let disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    peers.dispose();
    offWhere();
    offEmote();
    visitors?.dispose(); fx.dispose();
    leavePlace('village');
    clearInterval(dayTimer); clearInterval(plotTimer);
    clearInterval(lockTimer);
    ambient.stop();
    offTouch(); tb.dispose(); stage.dispose();
    canvas.removeEventListener('wheel', onWheel);
  }
  return dispose;
}
