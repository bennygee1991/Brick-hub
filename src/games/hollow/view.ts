/**
 * The hillside in 3D: a cut-away doll's-house ant farm. Solid earth is clay
 * blocks (instanced), dug rooms show a back wall (warm lamplight near the top,
 * cool blue in the caves), with ladders in shafts, plans, farms, stores,
 * furniture, finds, Pebblings, Gobblegrubs and visitors on top.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bits, isCalm } from '../../core/calm';
import { batterySaver } from '../../core/saver';
import { mat, put, rbox, sphere } from '../../hub/toy';
import {
  blockShape, bubbleSprite, buildingModel, dockModel, driftwood, ghostOf, glowStone, gobblegrub, hazel, itemModel, frontDoor, oldGranite, PAL, pebblingModel, plantModel, pointer, findShelf, lumenModel, raft, shapeOf, sharedPaint, storeRack, toasty, warmPipe,
  type GrubModel, type PebblingModel,
} from './models';
import { createHerd } from './herd';
import { FEEL_ICON, WISH_ICON } from './hud';
import { deepest, feeling, lumenGlow, hazelHere, isNight, readyStores, seasonOf, TEMPLATES, warmPipes, wideOf, type HollowState, type TemplateId } from './sim';
import { PAL as PAL2 } from '../../core/palette';
import { floorOf, H, idx, inside, PLACES, SOLID, standing, W, type Cell } from './world';

export const wx = (x: number) => x - W / 2 + 0.5;
export const wy = (y: number) => -y;
/** The floor a thing stands on in cell row y. */
export const floorY = (y: number) => -y - 0.5;
const FRONT = 0.45;
const DEPTH = 1.7;

const blend = (a: string, b: string, k: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;
const BLOCK_COL: Partial<Record<Cell, string>> = { grass: '#7BAE4E', soil: '#8C5A3C', rock: '#8E8577', crystal: '#7E7488', glow: '#5FA8C8', cap: PAL2.pink, warmrock: PAL2.terracotta, vein: PAL2.butter, bedrock: PAL2.navy, lumen: PAL2.butter };
const WALL = ['#C9A27A', '#5E5A86', '#3B3F5E', blend(PAL2.mint, PAL2.lilac, 0.5), PAL2.peach, blend(PAL2.plum, PAL2.lilac, 0.3)];
/** Rock is warm near the top, cool blue in the caves, deep blue by the lake. */
const ROCK = ['#9A9184', '#8C8BA6', '#6F7893', blend(PAL2.lilac, PAL2.slate, 0.6), PAL2.brick, blend(PAL2.lilac, PAL2.navy, 0.5)];
/** Earth: brown at the top, pinky in the Mushroom Forest, brick by the Warm Rocks. */
const EARTH = BLOCK_COL.soil!;
const SOIL = [EARTH, EARTH, EARTH, blend(PAL2.wood, PAL2.pink, 0.3), PAL2.brick, blend(PAL2.lilac, PAL2.navy, 0.5)];

export interface View {
  group: THREE.Group;
  sync(s: HollowState, dt: number, t: number): void;
  rebuild(s: HollowState): void;
  /** Which rows the camera can see: only those are drawn. */
  look(top: number, bottom: number): void;
  cursor(x: number, y: number, tool: string, template: TemplateId | null, ok: boolean, wide?: number): void;
  hideCursor(): void;
  /** Chalk marks where Old Granite suggests, and an arrow over the first. An empty list wipes them off. */
  chalk(cells: [number, number][]): void;
  /** A freshly dug block crumbles: six little cubes in its colour. */
  puff(x: number, y: number, was: Cell): void;
  /** A Pebbling finished a job they love. */
  proud(id: number): void;
  /** Everybody dances in a wave (and the Glow Stone beats along), until it's null again. */
  dance(on: { glow: boolean; caps?: boolean } | null): void;
  /** The bouncy cap here squashes and springs back. */
  boing(x: number, y: number): void;
  /** Toasty has a big yawn. */
  yawn(): void;
  /** Lumen sways and hums. */
  hum(): void;
  /** A faint twinkle over this cell. */
  twinkle(x: number, y: number): void;
  /** This Pebbling jumps for joy. */
  jump(id: number): void;
  /** Something came down the river. */
  float(what: 'raft' | 'driftwood'): void;
  pebAt(id: number): THREE.Vector3 | null;
  daylight(s: HollowState, sky: THREE.Color, hemi: THREE.HemisphereLight, sun: THREE.DirectionalLight): void;
  dispose(): void;
}

/** One cell of ladder: two rails and three rungs. */
function ladderGeo(): THREE.BufferGeometry {
  const c = new THREE.Color(), pos: number[] = [], nor: number[] = [], hue: number[] = [];
  const bar = (w: number, h: number, x: number, y: number, colour: string) => {
    const g = new THREE.BoxGeometry(w, h, 0.06).translate(x, y, 0).toNonIndexed(), { position: P, normal: N } = g.attributes;
    c.set(colour);
    for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); hue.push(c.r, c.g, c.b); }
    g.dispose();
  };
  for (const x of [-0.25, 0.25]) bar(0.07, 1, x, 0, PAL2.wood);
  for (const y of [-0.3, 0, 0.3]) bar(0.5, 0.06, 0, y, PAL2.oak);
  const g = new THREE.BufferGeometry();
  for (const [k, v] of [['position', pos], ['normal', nor], ['color', hue]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3));
  return g;
}

/** A block without its back, which is always against the hill: there are up to a thousand of them. */
function faceOnly(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g.clone(), n = out.attributes.normal, keep: number[] = [];
  for (let i = 0; i < n.count; i += 3) if (Math.max(n.getZ(i), n.getZ(i + 1), n.getZ(i + 2)) > -0.05) keep.push(i, i + 1, i + 2);
  const slim = new THREE.BufferGeometry();
  for (const k of ['position', 'normal'] as const) {
    const from = out.attributes[k];
    slim.setAttribute(k, new THREE.Float32BufferAttribute(keep.flatMap((i) => [from.getX(i), from.getY(i), from.getZ(i) - (k === 'position' && from.getZ(i) < 0 ? 0.3 : 0)]), 3)); // the sides reach the wall behind
  }
  return slim;
}

/** Three plain shards, for when the Blender ones aren't there. */
function shardGeo(): THREE.BufferGeometry {
  return mergeGeometries([0, 1, 2].map((k) => new THREE.OctahedronGeometry(0.13 + k * 0.03, 0).scale(0.8, 1.6, 0.8).rotateZ((k - 1) * 0.4).translate((k - 1) * 0.25, ((k * 37) % 5) * 0.06 - 0.1, 0)))!;
}

export function createView(scene: THREE.Scene): View {
  const group = new THREE.Group();
  scene.add(group);

  // ------------------------------------------------ blocks (instanced, one mesh per kind)
  const blockGeo = faceOnly(rbox(0.99, 0.99, DEPTH, 0.12, 1));
  const blocks = new Map<Cell, THREE.InstancedMesh>();
  // The Blender blocks: one shape each, coloured here, and their own-coloured bits (warm cracks, crystals, the earth under grass) drawn beside them
  const ART: Partial<Record<Cell, string>> = { grass: 'block_grass', soil: 'block_soil', rock: 'block_rock', crystal: 'block_rock', cap: 'block_cap', warmrock: 'block_warm', vein: 'block_vein', bedrock: 'block_bedrock' };
  const clay = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }), shining = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, emissive: PAL2.orange, emissiveIntensity: 0.5 });
  const shine = new Map<Cell, THREE.InstancedMesh>(), painted = new Set<Cell>();
  for (const k of Object.keys(BLOCK_COL) as Cell[]) {
    const art = ART[k] ? blockShape(ART[k]!, BLOCK_COL[k]!) : null;
    const m = new THREE.InstancedMesh(art?.solid ?? blockGeo, art ? clay : new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92, emissive: k === 'glow' ? '#4CC9F0' : '#000000', emissiveIntensity: k === 'glow' ? 0.6 : 0 }), W * H);
    m.receiveShadow = true; m.castShadow = false;
    m.count = 0;
    group.add(m);
    blocks.set(k, m);
    m.frustumCulled = false; // only the rows in view are ever in it
    if (art) painted.add(k);
    for (const [geo, mt] of [[art?.glow, shining], [art?.under, clay]] as const) if (geo) { const s = new THREE.InstancedMesh(geo, mt, W * H); s.instanceMatrix = m.instanceMatrix; s.receiveShadow = true; s.count = 0; s.frustumCulled = false; group.add(s); shine.set(k, s); }
  }
  const wallGeo = new THREE.BoxGeometry(1.0, 1.0, 0.3);
  const wallArt = WALL.map((_, i) => shapeOf(`wall_${i}`)?.[0]), wallsMade = wallArt.every(Boolean), wallMat = new THREE.MeshStandardMaterial({ vertexColors: wallsMade, roughness: 1 });
  /** The back walls, one mesh for each floor's own pattern. */
  const walls = WALL.map((_, i) => {
    const m = new THREE.InstancedMesh(wallArt[i] && wallsMade ? wallArt[i]! : wallGeo, wallMat, W * (H / 2));
    m.receiveShadow = true; m.frustumCulled = false; m.count = 0; group.add(m);
    return m;
  });
  const wall = (fl: number, c: THREE.Color) => { const m = walls[fl], n = m.count++; m.setColorAt(n, c); m.setMatrixAt(n, dummy.matrix); };
  const DOTS = 700;
  const spots = new THREE.InstancedMesh(sphere(1, 10, 6), new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.8 }), DOTS);
  const glints = new THREE.InstancedMesh(sphere(1, 8, 5), new THREE.MeshBasicMaterial({ color: '#FFFFFF' }), DOTS);
  for (const m of [spots, glints]) { m.count = 0; m.frustumCulled = false; group.add(m); }
  const waterMat = new THREE.MeshStandardMaterial({ color: '#3AA6D8', transparent: true, opacity: 0.82, roughness: 0.08, emissive: '#16709A', emissiveIntensity: 0.4 });
  // Only the top and front of each cube of water: the sides between them showed through as dark stripes
  const waterGeo = new THREE.BoxGeometry(1.0, 0.86, DEPTH), wi = [...waterGeo.index!.array];
  waterGeo.setIndex([...wi.slice(12, 18), ...wi.slice(24, 30)]); waterGeo.clearGroups();
  const water = new THREE.InstancedMesh(waterGeo, waterMat, W * H);
  water.frustumCulled = false;
  group.add(water);

  // Fixed things around the hill
  const outside = new THREE.Group();
  group.add(outside);
  // A long grass bank in the distance and the hill behind
  put(outside, new THREE.BoxGeometry(60, 1, 30), mat('#8FC860', 0.95), 0, -2.0, -16, false);
  const hill = put(outside, sphere(14, 32, 16), mat('#86BE58', 0.95), 4, -9, -14, false);
  hill.scale.set(1.6, 0.8, 0.6);
  // Earth sides and bottom so the cut-away looks like a slice
  const sideWall = (x: number, fromRow: number) => {
    const top = wy(fromRow) + 0.5, bottom = wy(H - 1) - 0.5;
    put(outside, new THREE.BoxGeometry(1, top - bottom, DEPTH), mat('#6B4A33', 0.95), wx(x), (top + bottom) / 2, FRONT - DEPTH / 2, false);
  };
  sideWall(-1, 2);
  sideWall(W, 2);
  put(outside, new THREE.BoxGeometry(W + 2, 1, DEPTH), mat('#4A3A44', 0.95), 0, wy(H), FRONT - DEPTH / 2, false);
  // Deep earth all around below the grass, so no sky shows under the hill
  put(outside, new THREE.BoxGeometry(120, 40, 1), mat('#3A2A30', 1), 0, wy(H) - 19.5, FRONT - DEPTH / 2, false);
  for (const side of [-1, 1]) put(outside, new THREE.BoxGeometry(40, H - 1.5, 1), mat('#6B4A33', 1), side * (W / 2 + 21), wy(2) + 0.5 - (H - 1.5) / 2, FRONT - DEPTH - 0.4, false);
  for (let i = 0; i < 6; i++) {
    const tr = new THREE.Group();
    put(tr, new THREE.CylinderGeometry(0.12, 0.16, 1.2, 8), mat(PAL.woodDark, 0.9), 0, 0.6, 0);
    put(tr, sphere(0.65, 14, 10), mat(i % 2 ? '#5DB143' : '#7BAE4E', 0.9), 0, 1.5, 0);
    tr.position.set(wx(13 + i * 2.6), floorY(1), -1.6 - (i % 3) * 0.8);
    tr.scale.setScalar(0.9 + (i % 3) * 0.25);
    outside.add(tr);
  }
  const granite = oldGranite();
  granite.position.set(wx(7), floorY(1), 0);
  outside.add(granite);
  const glow = glowStone();
  glow.position.set(wx(23.5), floorY(18), -0.2);
  glow.scale.setScalar(1.15);
  group.add(glow);
  const glowLight = new THREE.PointLight('#7FDBFF', 6, 9, 1.4);
  glowLight.position.set(wx(23), wy(16.5), 1.2);
  group.add(glowLight);
  // Glowworms on the lake cavern ceiling
  const wormPos: number[] = [];
  for (let i = 0; i < 70; i++) wormPos.push(wx(5 + Math.random() * 19.5), wy(15) + 0.3 + Math.random() * 0.15, -1.1 + Math.random() * 1.4);
  const wormGeo = new THREE.BufferGeometry();
  wormGeo.setAttribute('position', new THREE.Float32BufferAttribute(wormPos, 3));
  const worms = new THREE.Points(wormGeo, new THREE.PointsMaterial({ color: '#B5F5A8', size: 0.12, transparent: true, opacity: 0.95 }));
  group.add(worms);
  // A soft cave glow so the deep floors are lit even at night
  const caveLight = new THREE.PointLight('#9BB8FF', 5, 16, 1.2);
  caveLight.position.set(0, wy(11), 4);
  group.add(caveLight);
  const lakeLight = new THREE.PointLight('#7FDBFF', 4, 16, 1.2);
  lakeLight.position.set(wx(10), wy(16.5), 4);
  group.add(lakeLight);
  // Toasty, asleep in his pocket, with a warm glow round him
  const toastyM = toasty();
  toastyM.position.set(wx(PLACES.toasty[0]), floorY(PLACES.toasty[1]), -0.35);
  group.add(toastyM);
  let yawnT = 0;
  // Lumen: glows a little more with each good thing, and wakes when everyone sings
  const lumenM = lumenModel();
  lumenM.position.set(wx(PLACES.lumen[0] + 0.5), floorY(PLACES.lumen[3]), -0.5);
  group.add(lumenM);
  const halo = document.createElement('canvas'); halo.width = halo.height = 64;
  const hc = halo.getContext('2d');
  if (hc) { const gr = hc.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); hc.fillStyle = gr; hc.fillRect(0, 0, 64, 64); }
  const haloM = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(halo), color: PAL2.butter, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  haloM.position.copy(lumenM.position).add(new THREE.Vector3(0, 1.1, -0.3)); haloM.scale.setScalar(9);
  group.add(haloM);
  /** 0 asleep, 1 awake; how long since the song; and a hum when tapped. */
  let awake = -1, sungT = 0, humT = 0;
  // A twinkle over a buried treasure
  const twinkleM = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), new THREE.MeshBasicMaterial({ color: PAL2.yellow, transparent: true, depthTest: false }));
  twinkleM.renderOrder = 7; twinkleM.visible = false; group.add(twinkleM);
  let twinkleT = 9;
  // The dock
  const dock = dockModel();
  dock.position.set(wx(3), floorY(1) + 0.02, 0);
  outside.add(dock);
  // The round front door in the bank: it swings open when somebody comes home
  const doorM = frontDoor();
  if (doorM) { doorM.position.set(wx(9), floorY(1), -1.25); doorM.scale.setScalar(0.8); outside.add(doorM); }
  let doorT = 9, homes = -1;
  const raftM = raft();
  raftM.visible = false;
  group.add(raftM);
  const hazelM = hazel();
  hazelM.position.set(wx(5), floorY(1), 0.1);
  hazelM.visible = false;
  outside.add(hazelM);

  // Weather
  const rainGeo = new THREE.BufferGeometry();
  const rainN = 260;
  const rainArr = new Float32Array(rainN * 3);
  for (let i = 0; i < rainN; i++) { rainArr[i * 3] = (Math.random() - 0.5) * (W + 8); rainArr[i * 3 + 1] = Math.random() * 8 - 0.5; rainArr[i * 3 + 2] = Math.random() * 2 - 0.2; }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainArr, 3));
  const rainMat = new THREE.PointsMaterial({ color: '#BFE6FF', size: 0.09, transparent: true, opacity: 0.8 });
  const rain = new THREE.Points(rainGeo, rainMat);
  rain.visible = false;
  group.add(rain);

  // ------------------------------------------------ dynamic layers
  // Dark earth behind everything, so no sky shows through where four round corners meet
  const earth = new THREE.Mesh(new THREE.PlaneGeometry(W, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(PAL2.wood).lerp(new THREE.Color(PAL2.navy), 0.6) }));
  group.add(earth);
  // One rung-and-rails shape, drawn as often as it's needed
  const ladders = new THREE.InstancedMesh(shapeOf('ladder')?.[0] ?? ladderGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), W * H);
  ladders.frustumCulled = false; ladders.receiveShadow = true; ladders.count = 0; group.add(ladders);
  // Three shards on each crystal block, as one shape
  const shardArt = shapeOf('shards')?.[0];
  const crystals = new THREE.InstancedMesh(shardArt ?? shardGeo(), shardArt ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, emissive: PAL2.purple, emissiveIntensity: 0.25 }) : mat('#C9A7FF', 0.15, '#8E5BD0'), W * H);
  crystals.frustumCulled = false; crystals.count = 0; group.add(crystals);
  const marks = new THREE.Group(); group.add(marks);
  const sites = new THREE.Group(); group.add(sites);
  const farms = new THREE.Group(); group.add(farms);
  const stores = new THREE.Group(); group.add(stores);
  const items = new THREE.Group(); group.add(items);
  const snow = new THREE.Group(); group.add(snow);
  // Pebblings and Gobblegrubs
  const folk = new THREE.Group(); group.add(folk);
  const herd = createHerd(scene, [sites, farms, stores, items, folk], sharedPaint);

  const markMat = new THREE.MeshBasicMaterial({ color: '#F2C14E', transparent: true, opacity: 0.45, depthWrite: false });
  const markEdge = new THREE.LineBasicMaterial({ color: '#FFF3C4' });
  const markGeo = new THREE.PlaneGeometry(0.92, 0.92);
  const markEdges = new THREE.EdgesGeometry(markGeo);
  const tidyMat = new THREE.MeshBasicMaterial({ color: '#E6A0C4', transparent: true, opacity: 0.35, depthWrite: false });

  const cursorG = new THREE.Group();
  const cursorMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.28, depthWrite: false });
  const cursorLine = new THREE.LineBasicMaterial({ color: '#FFFFFF' });
  const cursorBox = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), cursorMat);
  const cursorEdge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1, 1)), cursorLine);
  cursorG.add(cursorBox, cursorEdge);
  cursorG.position.z = FRONT + 0.05;
  cursorG.renderOrder = 5;
  cursorG.visible = false;
  group.add(cursorG);

  // Chalk marks: white dashes on the front of the hill
  const chalkG = new THREE.Group(); group.add(chalkG);
  const chalkMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.85, depthTest: false, depthWrite: false });
  const chalkFill = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.16, depthWrite: false, depthTest: false });
  // Three fat dashes along each side, as one shape
  const dash: number[] = [];
  for (let side = 0; side < 4; side++) for (let k = -1; k <= 1; k++) {
    const box = [[k * 0.27 - 0.09, 0.39], [k * 0.27 + 0.09, 0.39], [k * 0.27 + 0.09, 0.45], [k * 0.27 - 0.09, 0.45]].map(([x, y]) => { const a = (side * Math.PI) / 2; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), 0]; });
    for (const i of [0, 1, 2, 0, 2, 3]) dash.push(...box[i]);
  }
  const chalkGeo = new THREE.BufferGeometry();
  chalkGeo.setAttribute('position', new THREE.Float32BufferAttribute(dash, 3));
  const chalkBox = new THREE.PlaneGeometry(0.84, 0.84);
  const arrow = pointer(); arrow.scale.setScalar(1.7); arrow.visible = false; group.add(arrow);
  let arrowAt: THREE.Vector3 | null = null;

  // Crumbs from digging: one small pool, used round and round
  const CRUMBS = 36;
  const crumbs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.17, 0.17, 0.17), new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.95 }), CRUMBS);
  crumbs.frustumCulled = false;
  const crumb = Array.from({ length: CRUMBS }, () => ({ t: 9, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }));
  let crumbAt = 0, crumbsOn = false;
  crumbs.visible = false;
  group.add(crumbs);
  /** Squash in, a touch too big, then settle. `k` runs 0 to 1. */
  const popIn = (k: number, from: number, over: number) => (k >= 1 ? 1 : k < 0.6 ? from + (over - from) * (k / 0.6) : over + (1 - over) * ((k - 0.6) / 0.4));
  const markAt = new Map<number, THREE.Object3D>(), markAge = new Map<number, number>();
  let warm = false, dancing: { glow: boolean; caps?: boolean; t: number } | null = null;

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  let gridKey = '', rowTop = 0, rowEnd = H;

  function rebuildGrid(s: HollowState) {
    const counts = new Map<Cell, number>();
    for (const m of blocks.values()) m.count = 0;
    for (const m of walls) m.count = 0;
    let wa = 0, dn = 0, gn = 0;
    // Nothing is drawn far below the lowest floor that's open: it can't be seen
    const low = Math.min(H, deepest(s) + 7), top = Math.min(rowTop, low), end = Math.min(low, rowEnd);
    /** Small things on the front of a block: spots on caps, warm cracks, glints of glow. */
    const dot = (m: THREE.InstancedMesh, n: number, x: number, y: number, w: number, h: number, turn: number, c: string) => {
      dummy.position.set(x, y, FRONT + 0.01); dummy.rotation.set(0, 0, turn); dummy.scale.set(w, h, 0.25); dummy.updateMatrix(); dummy.rotation.set(0, 0, 0);
      m.setMatrixAt(n, dummy.matrix); m.setColorAt(n, col.set(c));
    };
    for (let y = top; y < end; y++) for (let x = 0; x < W; x++) {
      const c = s.grid[idx(x, y)];
      const fl = floorOf(y);
      if (c === 'water' || c === 'river') {
        dummy.position.set(wx(x), wy(y) - 0.07, FRONT - DEPTH / 2); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        water.setMatrixAt(wa++, dummy.matrix);
        if (c === 'water') { dummy.position.set(wx(x), wy(y), FRONT - DEPTH - 0.1); dummy.updateMatrix(); wall(2, col.set(WALL[2])); }
        continue;
      }
      const m = blocks.get(c);
      if (m) {
        if (c === 'glow') { // the Glow Stone model stands here
          dummy.position.set(wx(x), wy(y), FRONT - DEPTH - 0.1); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); wall(fl, col.set(WALL[fl])); continue;
        }
        if (c === 'lumen') { dummy.position.set(wx(x), wy(y), FRONT - DEPTH - 0.1); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); wall(5, col.set(WALL[5])); continue; }
        const n = counts.get(c) ?? 0;
        counts.set(c, n + 1);
        dummy.position.set(wx(x), wy(y), FRONT - DEPTH / 2); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        m.setMatrixAt(n, dummy.matrix);
        // Clay shades: a gentle wobble, deeper is darker
        const h = ((x * 73856093) ^ (y * 19349663)) >>> 0;
        const k = 0.9 + ((h % 100) / 100) * 0.16 - (c === 'soil' ? (y > 20 ? y - 20 : y) * 0.012 : 0);
        col.set(c === 'rock' ? ROCK[fl] : c === 'soil' ? SOIL[fl] : BLOCK_COL[c]!).multiplyScalar(k);
        if (c === 'grass' && seasonOf(s) === 2) col.lerp(new THREE.Color('#C99A3D'), 0.45);
        m.setColorAt(n, col);
        if (dn < DOTS - 3 && c === 'cap' && !painted.has(c)) for (const [dx, dy, r] of [[-0.2, 0.18, 0.13], [0.22, 0.02, 0.1], [-0.12, -0.24, 0.09]]) dot(spots, dn++, wx(x) + dx, wy(y) + dy, r, r, 0, PAL2.cream);
        if (gn < DOTS - 3 && c === 'warmrock' && !painted.has(c)) {
          // One zigzag crack, turned over on every other block
          const flip = h % 2 ? 1 : -1, zig = [[-0.3, 0.24], [-0.1, 0.02], [0.08, 0.12], [0.26, -0.22]];
          for (let k = 0; k < 3; k++) { const [ax, ay] = zig[k], [bx, by] = zig[k + 1]; dot(glints, gn++, wx(x) + ((ax + bx) / 2) * flip, wy(y) + (ay + by) / 2, Math.hypot(bx - ax, by - ay) / 2 + 0.03, 0.03, Math.atan2(by - ay, (bx - ax) * flip), PAL2.orange); }
        }
        if (gn < DOTS - 3 && c === 'vein' && !painted.has(c)) for (const [dx, dy, r] of [[-0.2, 0.16, 0.12], [0.18, 0.04, 0.15], [-0.05, -0.22, 0.1]]) dot(glints, gn++, wx(x) + dx, wy(y) + dy, r, r * 0.7, 0.5, PAL2.yellow);
        continue;
      }
      // Dug and outside cells: dug ones get a back wall
      if (c === 'open' || c === 'bridge' || (c === 'air' && y >= 3)) {
        dummy.position.set(wx(x), wy(y), FRONT - DEPTH - 0.1); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        const h = ((x * 7919) ^ (y * 104729)) >>> 0;
        col.set(WALL[fl]).multiplyScalar(0.92 + (h % 10) / 60);
        wall(fl, col);
      }
    }
    for (const [m, n] of [[spots, dn], [glints, gn]] as const) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    for (const [c, m] of blocks) { m.count = counts.get(c) ?? 0; m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    for (const m of walls) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    for (const [c, m] of shine) { m.count = blocks.get(c)!.count; m.visible = m.count > 0; }
    water.count = wa; water.instanceMatrix.needsUpdate = true;

    // Ladders up and down shafts; crystals poking out of their rock
    let ln = 0;
    const tall = low - 3;
    earth.scale.y = tall; earth.position.set(0, wy(3) + 0.45 - tall / 2, FRONT - DEPTH - 0.32);
    toastyM.visible = low > PLACES.toasty[1];
    lumenM.visible = haloM.visible = low > PLACES.lumen[3];
    for (let y = top; y < Math.min(H - 1, end); y++) for (let x = 0; x < W; x++) {
      const c = s.grid[idx(x, y)], below = s.grid[idx(x, y + 1)];
      const side = (dx: number) => !inside(x + dx, y) || SOLID.has(s.grid[idx(x + dx, y)]);
      if (c === 'open' && below === 'open' && !standing(s.grid, x, y) && (side(-1) || side(1))) {
        dummy.position.set(wx(x), wy(y) - 0.5, -0.65); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        ladders.setMatrixAt(ln++, dummy.matrix);
      }
    }
    ladders.count = ln; ladders.instanceMatrix.needsUpdate = true;
    let cn = 0;
    for (let y = top; y < end; y++) for (let x = 0; x < W; x++) {
      if (s.grid[idx(x, y)] !== 'crystal') continue;
      dummy.position.set(wx(x), wy(y), FRONT + 0.02); dummy.scale.set(1, 1, 1); dummy.rotation.z = ((x * 7 + y * 3) % 3 - 1) * 0.12; dummy.updateMatrix(); dummy.rotation.z = 0;
      crystals.setMatrixAt(cn++, dummy.matrix);
    }
    crystals.count = cn; crystals.instanceMatrix.needsUpdate = true;
  }

  const siteObjs = new Map<number, { obj: THREE.Object3D; built: boolean; age: number }>();
  const itemObjs = new Map<number, THREE.Object3D>();
  const pebObjs = new Map<number, { m: PebblingModel; bubble: THREE.Sprite | null; feel: string; mood: string; climbing: boolean; act: 'squash' | 'hop' | 'tada' | null; actT: number }>();
  const grubObjs = new Map<number, GrubModel>();
  const feelSprites = new Map<string, THREE.Sprite>();
  const spriteFor = (k: string) => { let s = feelSprites.get(k); if (!s) { s = bubbleSprite(k.startsWith('wish:') ? WISH_ICON[k.slice(5)] : FEEL_ICON[k as keyof typeof FEEL_ICON], k.startsWith('wish:') ? 1 : 0.8); feelSprites.set(k, s); } return s.clone(); };
  /** Seconds since each cap last went boing. */
  const boings = new Map<number, number>();
  let pipesKey = '';
  /** Which ways each pipe joins on (1 left, 2 right, 4 up, 8 down), and 16 when it's warm. */
  const pipeLook = new Map<number, number>();
  let marksKey = '', farmsKey = '', storesKey = '';
  let raftT = -1, driftT = -1;
  const driftM = driftwood();
  driftM.visible = false;
  group.add(driftM);

  function rebuildMarks(s: HollowState) {
    marks.clear();
    markAt.clear();
    for (const i of markAge.keys()) if (!s.marks.has(i)) markAge.delete(i);
    for (const i of s.marks) {
      const x = i % W, y = (i / W) | 0;
      const m = new THREE.Mesh(markGeo, markMat);
      m.position.set(wx(x), wy(y), FRONT + 0.03);
      m.add(new THREE.LineSegments(markEdges, markEdge));
      marks.add(m);
      markAt.set(i, m);
      if (!markAge.has(i)) markAge.set(i, warm ? 0 : 1);
    }
    for (const i of s.tidy) {
      const x = i % W, y = (i / W) | 0;
      const m = new THREE.Mesh(markGeo, tidyMat);
      m.position.set(wx(x), wy(y), FRONT + 0.03);
      marks.add(m);
    }
  }

  function rebuildFarms(s: HollowState) {
    farms.clear();
    for (const [i, f] of s.farms) {
      const x = i % W, y = (i / W) | 0;
      const p = plantModel(f.kind, f.stage, Math.round(f.grow * 4) / 4);
      p.position.set(wx(x), floorY(y), -0.15);
      farms.add(p);
    }
  }

  function rebuildStores(s: HollowState) {
    stores.clear();
    const ready = new Set(readyStores(s));
    const piles: ('food' | 'wood' | 'stone' | 'gem')[] = [];
    const per = (n: number) => Math.min(6, Math.ceil(n / 3));
    for (const k of ['food', 'wood', 'stone', 'gem'] as const) for (let j = 0; j < per(s.inv[k]); j++) piles.push(k);
    let pi = 0;
    for (const i of s.stores) {
      const x = i % W, y = (i / W) | 0;
      const r = storeRack();
      r.position.set(wx(x), floorY(y), -0.1);
      if (!ready.has(i)) r.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.material = markMat; } });
      stores.add(r);
      if (!ready.has(i)) continue;
      // Show some of what's stored, on the floor and the shelf
      for (let j = 0; j < 4 && pi < piles.length; j++, pi++) {
        const it = itemModel(piles[pi]);
        it.position.set(wx(x) - 0.3 + (j % 2) * 0.55, floorY(y) + (j >= 2 ? 0.58 : 0.06), j >= 2 ? -0.3 : 0.05);
        it.scale.setScalar(0.9);
        stores.add(it);
      }
    }
  }

  return {
    group,
    look(top, bottom) {
      // In steps of three rows, so that the hill isn't laid out again at every nudge
      rowTop = Math.max(0, Math.floor((top - 1) / 3) * 3); rowEnd = Math.min(H, Math.ceil((bottom + 1) / 3) * 3);
    },
    rebuild(s) { warm = false; gridKey = ''; marksKey = ''; farmsKey = ''; storesKey = ''; this.sync(s, 0, 0); },
    sync(s, dt, t) {
      const gk = s.grid.join('') + seasonOf(s) + rowTop + '-' + rowEnd;
      if (gk !== gridKey) { gridKey = gk; rebuildGrid(s); }
      const mk = [...s.marks].join(',') + '|' + [...s.tidy].join(',');
      if (mk !== marksKey) { marksKey = mk; rebuildMarks(s); }
      for (const [i, m] of markAt) { const a = markAge.get(i)!; if (a < 0.2) { markAge.set(i, a + dt); m.scale.setScalar(popIn((a + dt) / 0.18, 0.8, 1.05)); } }
      const fk = [...s.farms].map(([i, f]) => `${i}:${f.kind}${f.stage}${Math.round(f.grow * 4)}`).join(',');
      if (fk !== farmsKey) { farmsKey = fk; rebuildFarms(s); }
      const sk = [...s.stores].join(',') + JSON.stringify(s.inv) + readyStores(s).length;
      if (sk !== storesKey) { storesKey = sk; rebuildStores(s); }

      // Buildings and their plans
      const seen = new Set<number>();
      // Pipes are made again whenever they join up differently
      const pk = s.buildings.filter((b) => b.kind === 'pipe' || b.kind === 'pool').map((b) => `${b.id}${b.built}`).join();
      if (pk !== pipesKey) {
        pipesKey = pk;
        const hot = new Set(warmPipes(s));
        const at = new Set(s.buildings.filter((b) => b.kind === 'pipe' || b.kind === 'pool').flatMap((b) => Array.from({ length: wideOf(b.kind) }, (_, k) => idx(b.x + k, b.y))));
        for (const b of s.buildings) if (b.kind === 'pipe') {
          const o = siteObjs.get(b.id);
          if (o) { sites.remove(o.obj); siteObjs.delete(b.id); }
          pipeLook.set(b.id, [[1, -1, 0], [2, 1, 0], [4, 0, -1], [8, 0, 1]].reduce((n, [bit, dx, dy]) => n | (inside(b.x + dx, b.y + dy) && at.has(idx(b.x + dx, b.y + dy)) ? bit : 0), hot.has(b) ? 16 : 0));
        }
      }
      for (const b of s.buildings) {
        seen.add(b.id);
        let o = siteObjs.get(b.id);
        if (o && (o.built !== b.built || (b.kind === 'findshelf' && o.obj.userData.n !== s.found.length))) { sites.remove(o.obj); o = undefined; }
        if (!o) {
          const look = pipeLook.get(b.id) ?? 0;
          const real = b.kind === 'pipe' ? warmPipe(look & 15, look > 15) : b.kind === 'findshelf' ? findShelf(s.found.length) : buildingModel(b.kind);
          const obj = b.built ? real : ghostOf(real);
          obj.position.set(wx(b.x), b.kind === 'bridge' ? wy(b.y) + 0.45 : floorY(b.y), b.kind === 'bridge' ? -0.4 : -0.1);
          if (b.kind === 'door') obj.position.z = 0.1;
          sites.add(obj);
          o = { obj, built: b.built, age: warm && b.kind !== 'pipe' ? 0 : 1 };
          obj.userData.n = s.found.length;
          siteObjs.set(b.id, o);
        }
        if (o.age < 0.4) { o.age += dt; o.obj.scale.setScalar(popIn(o.age / 0.35, b.built ? 0.6 : 0.8, b.built ? 1.12 : 1.05)); }
        else if (!b.built && s.pebblings.some((p) => p.task?.kind === 'build' && p.task.target === b.id && !p.path.length)) {
          // A little jolt with each knock of the hammer
          const k = Math.max(0, 1 - (t % 0.5) / 0.2);
          o.obj.scale.set(1 + k * 0.07, 1 - k * 0.1, 1);
        } else o.obj.scale.setScalar(1);
      }
      for (const [id, o] of siteObjs) if (!seen.has(id)) { sites.remove(o.obj); siteObjs.delete(id); }

      // Loose finds
      const seenI = new Set<number>();
      for (const it of s.items) {
        seenI.add(it.id);
        let o = itemObjs.get(it.id);
        if (!o) {
          o = itemModel(it.kind);
          const n = s.items.filter((q) => q.x === it.x && q.y === it.y && q.id < it.id).length;
          o.position.set(wx(it.x) - 0.25 + (n % 4) * 0.17, floorY(it.y) + Math.floor(n / 4) * 0.12, 0.15 - (n % 2) * 0.2);
          items.add(o);
          itemObjs.set(it.id, o);
          o.userData.restY = o.position.y;
          o.userData.hop = warm && it.kind !== 'mess' ? 0 : 1;
        }
        // Hops out of the hole in a little arc
        if (o.userData.hop < 1) {
          const k = o.userData.hop = Math.min(1, o.userData.hop + dt / 0.4);
          o.position.y = o.userData.restY + Math.sin(k * Math.PI) * 0.45;
          o.rotation.z = (1 - k) * 2.5;
        }
        const spin = o.userData.spin as THREE.Object3D | undefined;
        if (spin) spin.rotation.y += dt * 2;
      }
      for (const [id, o] of itemObjs) if (!seenI.has(id)) { items.remove(o); itemObjs.delete(id); }

      // Pebblings
      const seenP = new Set<number>();
      const press = new Map<number, number>();
      // A wish shows as a thought, a few seconds at a time
      const wishing = (id: number) => { const w = s.wishes.find((q) => q.who === id); return w && (t + id * 2.3) % 9 < 5 ? `wish:${w.id}` : ''; };
      for (const p of s.pebblings) {
        seenP.add(p.id);
        let o = pebObjs.get(p.id);
        if (!o) {
          const m = pebblingModel(p.hat, 1.1);
          m.group.userData.pid = p.id;
          folk.add(m.group);
          o = { m, bubble: null, feel: '', mood: '', climbing: false, act: null, actT: 0 };
          pebObjs.set(p.id, o);
          m.group.position.set(wx(p.x), floorY(p.y), 0.05);
        }
        const g = o.m.group;
        const tx = wx(p.x), ty = floorY(p.y);
        const dx = tx - g.position.x, dy = ty - g.position.y;
        g.position.set(tx, ty, 0.05 + (p.id % 3) * 0.08);
        const walking = p.path.length > 0;
        const working = !walking && !!p.task && ['dig', 'build', 'plant', 'harvest', 'tidy', 'eat', 'play'].includes(p.task.kind);
        const f = feeling(p);
        // Little moments: a squash off the ladder, a hop when they cheer up, a "tada" for a favourite job
        const climbing = Math.abs(dy) > 0.001;
        if (dt > 0) {
          if (o.climbing && !climbing && !o.act) { o.act = 'squash'; o.actT = 0; }
          if (f === 'happy' && o.mood && o.mood !== 'happy' && !p.asleep) { o.act = 'hop'; o.actT = 0; }
          o.climbing = climbing; o.mood = f;
        }
        const long = o.act === 'squash' ? 0.25 : o.act === 'hop' ? 0.5 : 0.6;
        if (o.act && (o.actT += dt) >= long) o.act = null;
        const k = o.act ? o.actT / long : 1;
        const beat = dancing ? Math.max(0, Math.sin((dancing.t - p.id * 0.12) * 7.4)) : 0;
        o.m.update(dt, t, { walking: walking && !dancing, working, asleep: p.asleep, feeling: dancing ? 'happy' : f, face: dx < -0.001 ? -1 : 1, cheer: !!dancing || o.act === 'tada' });
        const doing = !walking ? p.task?.kind : undefined;
        const squash = o.act === 'squash' ? Math.sin(k * Math.PI) * 0.22 : 0;
        g.scale.set(1.1 * (1 + squash * 0.6), 1.1 * (1 - squash), 1.1);
        g.position.y += o.act === 'hop' ? Math.sin(k * Math.PI) * 0.35 : o.act === 'tada' ? Math.sin(Math.min(1, k * 2) * Math.PI) * 0.12 : beat * (isCalm() ? 0.08 : 0.3);
        // Up off the cap with a spin, or sat in the warm water
        g.rotation.z = 0;
        if (doing === 'bounce' && !dancing) {
          const j = (t * 1.1 + p.id * 0.37) % 1, up = Math.sin(j * Math.PI);
          g.position.y += 0.68 + up * (isCalm() ? 0.3 : 1.2);
          if (!isCalm()) g.rotation.z = -Math.min(1, Math.max(0, (j - 0.15) / 0.7)) * Math.PI * 2;
          if (j < 0.12 || j > 0.9) press.set(p.task!.target, 0.8);
        }
        if (doing === 'bathe') { g.position.y += 0.08 + Math.sin(t * 3 + p.id) * 0.03; g.position.z = 0.1; }
        // The carried thing
        const want = p.carry ?? '';
        if (o.m.carry.userData.k !== want) {
          o.m.carry.clear();
          o.m.carry.userData.k = want;
          if (p.carry) o.m.carry.add(itemModel(p.carry));
        }
        // A feeling bubble when it isn't a happy one, a music note when singing
        const fk = dancing ? 'sing' : p.asleep ? 'sleepy' : f !== 'happy' ? f : p.sing > 0 ? 'sing' : wishing(p.id);
        if (fk !== o.feel) {
          if (o.bubble) g.remove(o.bubble);
          o.bubble = fk ? spriteFor(fk) : null;
          if (o.bubble) { o.bubble.position.set(0, 1.15, 0); g.add(o.bubble); }
          o.feel = fk;
        }
        if (o.bubble) o.bubble.position.y = 1.15 + Math.sin(t * 3 + p.id) * 0.05;
      }
      for (const [id, o] of pebObjs) if (!seenP.has(id)) { folk.remove(o.m.group); pebObjs.delete(id); }

      // Bouncy caps squash and spring back; in a wave at a party. Steam curls up from the pool
      for (const b of s.buildings) {
        const o = siteObjs.get(b.id);
        if (!o || !b.built) continue;
        const cap = o.obj.userData.cap as THREE.Object3D | undefined, steam = o.obj.userData.steam as THREE.Mesh[] | undefined;
        if (cap) {
          let b0 = boings.get(b.id);
          if (b0 !== undefined) { b0 += dt; if (b0 > 0.9) { boings.delete(b.id); b0 = undefined; } else boings.set(b.id, b0); }
          let k = b0 !== undefined ? 1 - Math.sin(Math.min(1, b0 / 0.9) * Math.PI * 3) * 0.2 * (1 - b0 / 0.9) : 1;
          k = Math.min(k, press.get(b.id) ?? 1);
          if (dancing?.caps) k = 1 - Math.max(0, Math.sin(dancing.t * 6 - b.x * 0.6)) * (isCalm() ? 0.08 : 0.2);
          cap.scale.set(1 + (1 - k) * 0.5, k, 1 + (1 - k) * 0.5);
        }
        steam?.forEach((m, i) => { const j = (t * 0.25 + i * 0.27) % 1; m.position.y = 0.3 + j * 0.7; (m.material as THREE.MeshBasicMaterial).opacity = Math.sin(j * Math.PI) * 0.45; });
      }
      // Toasty breathes slowly, and yawns when he's tapped
      if (toastyM.visible) {
        yawnT = Math.max(0, yawnT - dt);
        const wide = yawnT > 0.2 && yawnT < 1.8;
        toastyM.userData.yawn.visible = wide; toastyM.userData.mouth.visible = !wide;
        toastyM.userData.body.scale.y = 1 + Math.sin(t * 1.4) * 0.03 + (wide ? 0.06 : 0);
      }

      if (awake < 0) awake = s.flags.sung ? 1 : 0;
      if (s.flags.sung) { sungT += dt; if (dancing || sungT > 4) awake = Math.min(1, awake + dt / 1.2); }
      // The whole hill keeps a soft golden glow once Lumen is awake
      if (wallMat.emissiveIntensity !== awake * 0.15) { wallMat.emissive.set(PAL2.butter); wallMat.emissiveIntensity = awake * 0.15; }
      if (lumenM.visible) {
        humT = Math.max(0, humT - dt);
        const lit = lumenGlow(s) / 5, up = awake > 0.5, { shell, heart, shut, wide, face } = lumenM.userData, beat2 = dancing?.glow ? Math.max(0, Math.sin(dancing.t * 3.7)) * 0.4 : 0;
        (shell as THREE.MeshStandardMaterial).emissiveIntensity = 0.06 + lit * 0.3 + awake * 0.25 + beat2 + Math.sin(t * 1.2) * 0.03;
        (heart.material as THREE.MeshBasicMaterial).opacity = 0.15 + lit * 0.5;
        (haloM.material as THREE.SpriteMaterial).opacity = lit * 0.35 + awake * 0.2 + beat2 * 0.4;
        for (const o of shut) o.visible = !up;
        for (const o of wide) o.visible = up;
        face.rotation.z = humT ? Math.sin(t * 6) * 0.12 : 0;
        lumenM.scale.y = 1 + Math.sin(t * (up ? 2 : 1.1)) * 0.012 + (humT ? Math.abs(Math.sin(t * 6)) * 0.03 : 0);
      }
      if (twinkleT < 1.4) {
        twinkleT += dt;
        const k = Math.sin(Math.min(1, twinkleT / 1.4) * Math.PI);
        twinkleM.visible = twinkleT < 1.4; twinkleM.scale.set(k, k * 1.6, k); twinkleM.rotation.y = twinkleT * 4; (twinkleM.material as THREE.MeshBasicMaterial).opacity = k;
      }

      // Gobblegrubs
      const seenG = new Set<number>();
      for (const gr of s.grubs) {
        seenG.add(gr.id);
        let m = grubObjs.get(gr.id);
        if (!m) { m = gobblegrub(); m.group.scale.setScalar(1.3); m.group.userData.grub = gr.id; folk.add(m.group); grubObjs.set(gr.id, m); m.group.position.set(wx(gr.x), floorY(gr.y), 0.2); }
        const nx = wx(gr.x);
        const dir = nx - m.group.position.x;
        m.group.position.set(nx, floorY(gr.y), 0.2);
        if (Math.abs(dir) > 0.001) m.group.rotation.y = dir > 0 ? 0 : Math.PI;
        m.update(dt, t, gr.state === 'munch', gr.state === 'out');
      }
      for (const [id, m] of grubObjs) if (!seenG.has(id)) { folk.remove(m.group); grubObjs.delete(id); }

      // Visitors and the world
      hazelM.visible = hazelHere(s);
      hazelM.position.y = floorY(1) + Math.abs(Math.sin(t * 2)) * 0.03;
      if (hazelM.visible && hazelM.userData.paw) { hazelM.userData.paw.rotation.z = Math.max(0, Math.sin(t * 1.3)) * (0.5 + Math.sin(t * 9) * 0.3); hazelM.userData.head.rotation.z = Math.sin(t * 1.7) * 0.05; }
      if (doorM) {
        if (homes >= 0 && s.pebblings.length > homes) doorT = 0;
        homes = s.pebblings.length;
        doorT += dt;
        // Open with a little bounce, wait, and shut again
        const k = doorT < 0.6 ? Math.sin((doorT / 0.6) * Math.PI * 0.62) : doorT < 2.6 ? 0.93 : Math.max(0, 0.93 - (doorT - 2.6) * 1.6);
        doorM.userData.door.rotation.y = -1.6 * k;
      }
      const gp = granite.userData.peb as PebblingModel;
      gp.update(dt, t, { walking: false, working: false, asleep: false, feeling: 'happy', face: 1 });
      if (raftT >= 0) {
        raftT += dt;
        raftM.visible = true;
        const k = Math.min(1, raftT / 3);
        raftM.position.set(wx(-3 + k * 4.5), wy(1) - 0.45 + Math.sin(t * 3) * 0.03, 0);
        if (raftT > 9) { raftT = -1; raftM.visible = false; }
      }
      if (driftT >= 0) {
        driftT += dt;
        const k = Math.min(1, driftT / 4);
        driftM.visible = driftT < 6;
        driftM.position.set(wx(-3 + k * 5), wy(1) - 0.38 + Math.sin(t * 2.5) * 0.05, 0.1);
        driftM.rotation.z = Math.sin(t * 1.8) * 0.08;
        if (driftT > 6) driftT = -1;
      }
      if (dancing) dancing.t += dt;
      const beatG = dancing?.glow ? Math.max(0, Math.sin(dancing.t * 3.7)) : 0;
      glow.scale.setScalar(1.15 + beatG * 0.12);
      if (crumbsOn) {
        crumbsOn = false;
        crumb.forEach((c, i) => {
          c.t += dt;
          const live = c.t < 0.5;
          if (live) { crumbsOn = true; c.vy -= 9 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; }
          dummy.position.set(c.x, c.y, c.z); dummy.rotation.set(c.t * 6, c.t * 7, 0); dummy.scale.setScalar(live ? 1 - c.t * 1.2 : 0); dummy.updateMatrix();
          crumbs.setMatrixAt(i, dummy.matrix);
        });
        dummy.rotation.set(0, 0, 0);
        crumbs.instanceMatrix.needsUpdate = true;
        crumbs.visible = crumbsOn;
      }
      const spinG = glow.userData.spin as THREE.Object3D;
      spinG.rotation.y += dt * 0.4;
      glowLight.intensity = (s.flags.lake ? 6 : 2.5) + beatG * 8 + Math.sin(t * 2) * 0.8;
      (worms.material as THREE.PointsMaterial).opacity = 0.7 + Math.sin(t * 1.7) * 0.25;
      waterMat.emissiveIntensity = 0.3 + Math.sin(t * 1.3) * 0.08;
      if (arrowAt) { arrow.position.copy(arrowAt); arrow.position.y += Math.abs(Math.sin(t * 3.4)) * 0.28; arrow.rotation.y = t * 1.5; chalkFill.opacity = 0.14 + Math.sin(t * 3.4) * 0.07; }
      // Weather
      const raining = s.time < s.rainUntil;
      const snowy = seasonOf(s) === 3;
      rain.visible = raining || snowy;
      if (rain.visible) {
        rainMat.color.set(snowy ? '#FFFFFF' : '#BFE6FF');
        rainMat.size = snowy ? 0.16 : 0.09;
        const a = rainGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < rainN; i++) {
          let y = a.getY(i) - dt * (snowy ? 1.2 : 9);
          if (y < floorY(1)) y += 8;
          a.setY(i, y);
          if (snowy) a.setX(i, a.getX(i) + Math.sin(t + i) * dt * 0.3);
        }
        a.needsUpdate = true;
      }
      if (snow.userData.on !== snowy) {
        snow.userData.on = snowy;
        snow.clear();
        if (snowy) for (let x = 3; x < W; x++) if (s.grid[idx(x, 2)] === 'grass') put(snow, rbox(1.0, 0.12, DEPTH, 0.05), mat('#FFFFFF', 0.9), wx(x), wy(2) + 0.53, FRONT - DEPTH / 2, false);
      }
      warm = true;
      herd.gather(wy(rowEnd), wy(rowTop));
    },
    cursor(x, y, tool, template, ok, wide = 1) {
      cursorG.visible = true;
      const t = template ? TEMPLATES.find((q) => q.id === template)! : null;
      const w = t?.w ?? wide, hh = t?.h ?? 1;
      cursorG.position.set(wx(x) + (w - 1) / 2, wy(y) + (hh - 1) / 2, FRONT + 0.05);
      cursorG.scale.set(w, hh, 1);
      const c = !ok ? '#E5484D' : tool === 'pending' ? '#86CC63' : tool === 'dig' ? '#F2C14E' : tool === 'tidy' ? '#E6A0C4' : tool === 'farm' ? '#7BAE4E' : '#FFFFFF';
      cursorMat.color.set(c);
      cursorMat.opacity = tool === 'pending' ? 0.55 : 0.28;
      cursorLine.color.set(c);
    },
    hideCursor() { cursorG.visible = false; },
    chalk(cells) {
      chalkG.clear();
      cells.forEach(([x, y]) => {
        const l = new THREE.Mesh(chalkGeo, chalkMat);
        l.position.set(wx(x), wy(y), FRONT + 0.06);
        l.renderOrder = 6;
        const f = new THREE.Mesh(chalkBox, chalkFill);
        f.position.copy(l.position);
        f.renderOrder = 6;
        chalkG.add(f, l);
      });
      arrow.visible = cells.length > 0;
      arrowAt = cells.length ? new THREE.Vector3(wx(cells[0][0]), wy(cells[0][1]) + 0.95, FRONT + 0.4) : null;
    },
    puff(x, y, was) {
      if (batterySaver() && crumbsOn) return; // one puff at a time when saving power
      const n = bits(6);
      col.set(was === 'rock' ? ROCK[floorOf(y)] : was === 'soil' ? SOIL[floorOf(y)] : was === 'water' ? PAL2.sky : BLOCK_COL[was] ?? BLOCK_COL.soil!).multiplyScalar(1.15);
      for (let i = 0; i < n; i++, crumbAt = (crumbAt + 1) % CRUMBS) {
        const a = (i / n) * Math.PI * 2;
        Object.assign(crumb[crumbAt], { t: 0, x: wx(x) + Math.cos(a) * 0.25, y: wy(y) + Math.sin(a) * 0.2, z: FRONT + 0.1, vx: Math.cos(a) * 1.7, vy: 1.6 + Math.sin(a) * 1.4, vz: 0.6 });
        crumbs.setColorAt(crumbAt, col);
      }
      if (crumbs.instanceColor) crumbs.instanceColor.needsUpdate = true;
      crumbsOn = true;
    },
    boing(x, y) { for (const [id, o] of siteObjs) if (o.obj.userData.cap && Math.abs(o.obj.position.x - wx(x)) < 0.1 && Math.abs(o.obj.position.y - floorY(y)) < 0.1) boings.set(id, 0); },
    yawn() { yawnT = 2; },
    hum() { humT = 2.5; },
    twinkle(x, y) { twinkleM.position.set(wx(x) + 0.18, wy(y) + 0.2, FRONT + 0.1); twinkleT = 0; },
    jump(id) { const o = pebObjs.get(id); if (o) { o.act = 'hop'; o.actT = 0; } },
    proud(id) { const o = pebObjs.get(id); if (o) { o.act = 'tada'; o.actT = 0; } },
    dance(on) { dancing = on ? { ...on, t: 0 } : null; },
    float(what) { if (what === 'raft') raftT = 0; else driftT = 0; },
    pebAt(id) { const o = pebObjs.get(id); return o ? o.m.group.position.clone() : null; },
    daylight(s, sky, hemi, sun) {
      const day = (s.time % 150) / 150;
      // Gentle dusk and dawn, a starry blue night
      const night = isNight(s) ? 1 : day > 0.62 ? (day - 0.62) / 0.1 : day < 0.05 ? 1 - day / 0.05 : 0;
      const k = Math.min(1, Math.max(0, night));
      const season = seasonOf(s);
      sky.set(['#BFE6FF', '#A8DCFF', '#F5D7A8', '#DDE8F2'][season]).lerp(new THREE.Color('#1E2550'), k * 0.85);
      hemi.intensity = 1.15 - k * 0.55;
      sun.intensity = 2.3 - k * 1.8;
      sun.color.set(k > 0.5 ? '#AFC4FF' : '#FFF1D6');
    },
    dispose() { herd.drop(); scene.remove(group); feelSprites.forEach((s) => s.material.map?.dispose()); },
  };
}

/** World point to a cell. */
export function cellAt(p: THREE.Vector3): [number, number] {
  return [Math.floor(p.x + W / 2), Math.round(-p.y)];
}
export const GLOW_AT = PLACES.glowVisit;
