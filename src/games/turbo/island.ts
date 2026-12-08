/**
 * Turbo Town island: the town centre (your garage, the police station, Dot's
 * Doughnuts), Sunny Circuit, the Forest Rally, Snowy Peaks, the Stunt Park and
 * Harbour Road, linked by roads. Builds the scene and answers "what surface
 * is here?", "how high is the ground?" and "what did I bump into?".
 */
import * as THREE from 'three';
import { cone, cyl, mat, put, rbox, sphere } from '../../hub/toy';
import type { Surface } from './car';
import { character } from './models';

export type V2 = [number, number];

export const SIZE = 175;
const CELL = 1;
const N = Math.ceil((SIZE * 2 + 10) / CELL);
const OFF = SIZE + 5;
const S = { grass: 0, tarmac: 1, dirt: 2, mud: 3, snow: 4, sea: 5 } as const;
const SURF: Surface[] = ['grass', 'tarmac', 'dirt', 'mud', 'snow', 'grass'];

export interface TrackDef {
  id: TrackId;
  name: string;
  width: number;
  surface: Surface;
  control: V2[];
  laps: number;
}

export type TrackId = 'sunny' | 'forest' | 'snow';
export const TRACK_IDS: TrackId[] = ['sunny', 'forest', 'snow'];
export const TRACKS: Record<TrackId, TrackDef> = {
  sunny: { id: 'sunny', name: 'Sunny Circuit', width: 13, surface: 'tarmac', laps: 3,
    control: [[100, -50], [140, -50], [158, -42], [164, -20], [158, 4], [140, 16], [122, 10], [104, 22], [84, 30], [66, 22], [60, 0], [62, -30], [76, -48]] },
  forest: { id: 'forest', name: 'Forest Rally', width: 11, surface: 'dirt', laps: 2,
    control: [[-70, -62], [-74, -92], [-92, -118], [-118, -138], [-146, -128], [-156, -98], [-146, -70], [-128, -78], [-112, -66], [-96, -48], [-80, -48]] },
  // Icy and twisty, round the snowman village under the mountains
  snow: { id: 'snow', name: 'Snowy Peaks', width: 11, surface: 'snow', laps: 3,
    control: [[-79, 96], [-80, 118], [-94, 134], [-114, 139], [-131, 128], [-141, 112], [-138, 92], [-124, 79], [-106, 76], [-90, 80]] },
};

export interface Track {
  def: TrackDef;
  /** Evenly spaced centre-line points, about 2 units apart, starting at the start line. */
  pts: THREE.Vector2[];
  length: number;
  reversed: boolean;
}

export function makeTrack(def: TrackDef, reversed = false): Track {
  const curve = new THREE.CatmullRomCurve3(def.control.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
  const length = curve.getLength();
  const n = Math.round(length / 2);
  let pts = curve.getSpacedPoints(n).slice(0, n).map((p) => new THREE.Vector2(p.x, p.z));
  if (reversed) pts = [pts[0], ...pts.slice(1).reverse()];
  return { def, pts, length, reversed };
}

export interface EventSpot { id: string; x: number; z: number; colour: string; icon: string; name: string }
/** A wedge (stunt park: up and off the end) or a kicker (a hump you can jump from either way). */
export interface Ramp { x: number; z: number; dir: number; len: number; wid: number; h: number; kind?: 'wedge' | 'kicker'; look?: 'stunt' | 'wood' }

/** Height of a kicker at u (0..1 along it): a curved run-up, steepest at the lip, then a short drop. */
export function kickerHeight(u: number): number {
  if (u <= 0 || u >= 1) return 0;
  return u < 0.72 ? Math.pow(u / 0.72, 1.7) : Math.cos(((u - 0.72) / 0.28) * Math.PI / 2);
}
interface Circle { x: number; z: number; r: number; pin?: Pin }
interface Box { x: number; z: number; hx: number; hz: number }
interface Pin { obj: THREE.Object3D; x: number; z: number; down: number; vx: number; vz: number }

export const TOWN_ROADS = [-45, -15, 15, 45];

export interface Island {
  group: THREE.Group;
  sunny: Track;
  forest: Track;
  snow: Track;
  events: EventSpot[];
  ramps: Ramp[];
  spawn: { x: number; z: number; h: number };
  surfaceAt(x: number, z: number): Surface;
  isRoad(x: number, z: number): boolean;
  heightAt(x: number, z: number): number;
  /** Push a circle out of everything solid. Returns the push (zero if nothing hit). */
  collide(p: { x: number; z: number }, r: number, speed: number): { nx: number; nz: number; hit: boolean; soft: boolean };
  /** Town road crossings for the raccoons, with their neighbours. */
  townNodes: { x: number; z: number; n: number[] }[];
  /** Colour map for the minimap: N x N, one byte per cell. */
  raster: Uint8Array;
  rasterSize: number;
  update(dt: number, t: number): void;
}

// ---------------------------------------------------------------- helpers

function rng(seed: number) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

const insideIsland = (x: number, z: number, pad = 0) => Math.pow(Math.abs(x) / (SIZE - pad), 4) + Math.pow(Math.abs(z) / (SIZE - pad), 4) <= 1;

/** A flat strip along a path. */
function ribbon(points: V2[] | THREE.Vector2[], width: number, closed: boolean, y: number, material: THREE.Material, colours?: (i: number) => THREE.Color): THREE.Mesh {
  const P = points.map((p) => (Array.isArray(p) ? new THREE.Vector2(p[0], p[1]) : p));
  const n = P.length;
  const pos: number[] = [], col: number[] = [], uv: number[] = [], idx: number[] = [];
  let along = 0;
  for (let i = 0; i < n; i++) {
    const a = P[(i - 1 + n) % n], b = P[(i + 1) % n];
    const prev = closed || i > 0 ? a : P[i], next = closed || i < n - 1 ? b : P[i];
    const t = new THREE.Vector2().subVectors(next, prev).normalize();
    const nx = -t.y, nz = t.x;
    if (i > 0) along += P[i].distanceTo(P[i - 1]);
    pos.push(P[i].x + nx * width / 2, y, P[i].y + nz * width / 2, P[i].x - nx * width / 2, y, P[i].y - nz * width / 2);
    uv.push(0, along / width, 1, along / width);
    if (colours) { const c = colours(i); col.push(c.r, c.g, c.b, c.r, c.g, c.b); }
  }
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const a = i * 2, b = ((i + 1) % n) * 2;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (colours) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, material);
  m.receiveShadow = true;
  return m;
}

function distToSeg(px: number, pz: number, ax: number, az: number, bx: number, bz: number) {
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

function kickerMesh(r: Ramp): THREE.Group {
  const g = new THREE.Group();
  const sh = new THREE.Shape();
  const N = 18;
  sh.moveTo(-r.len / 2, 0);
  for (let i = 1; i < N; i++) { const u = i / N; sh.lineTo(-r.len / 2 + u * r.len, kickerHeight(u) * r.h + 0.04); }
  sh.lineTo(r.len / 2, 0);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: r.wid, bevelEnabled: false });
  geo.translate(0, 0, -r.wid / 2); geo.rotateY(-Math.PI / 2);
  const wood = r.look === 'wood';
  const m = new THREE.Mesh(geo, mat(wood ? '#B9824F' : '#FFC93C', 0.6));
  m.castShadow = true; m.receiveShadow = true;
  g.add(m);
  // Stripes across the run-up (planks on the wooden ones) and a lip at the top
  const stripe = mat(wood ? '#8A5A32' : '#E8443A', 0.5);
  for (let i = 1; i <= 4; i++) {
    const u = i * 0.15, y = kickerHeight(u) * r.h + 0.05;
    const slope = (kickerHeight(u + 0.01) - kickerHeight(u - 0.01)) * r.h / (0.02 * r.len);
    const st = new THREE.Mesh(new THREE.BoxGeometry(r.wid + 0.02, 0.05, wood ? 0.12 : 0.5), stripe);
    st.position.set(0, y, -r.len / 2 + u * r.len); st.rotation.x = -Math.atan(slope);
    g.add(st);
  }
  const lip = new THREE.Mesh(new THREE.BoxGeometry(r.wid + 0.1, 0.12, 0.3), mat(wood ? '#6B4A2B' : '#FBFBF8', 0.4));
  lip.position.set(0, r.h + 0.02, -r.len / 2 + 0.72 * r.len);
  g.add(lip);
  g.position.set(r.x, 0, r.z);
  g.rotation.y = r.dir;
  return g;
}

function roadTex(kind: 'tarmac' | 'dirt' | 'ice'): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128;
  const x = c.getContext('2d')!;
  x.fillStyle = kind === 'tarmac' ? '#3A4052' : kind === 'dirt' ? '#B98552' : '#CFE3F1';
  x.fillRect(0, 0, 64, 128);
  const r = rng(kind.length * 99);
  for (let i = 0; i < 260; i++) { x.fillStyle = kind === 'tarmac' ? `rgba(255,255,255,${r() * 0.05})` : kind === 'dirt' ? `rgba(90,55,25,${r() * 0.25})` : `rgba(255,255,255,${r() * 0.5})`; x.fillRect(r() * 64, r() * 128, 2, 2); }
  if (kind === 'tarmac') { x.fillStyle = '#FBFBF8'; x.fillRect(30, 0, 4, 56); }
  if (kind === 'dirt') { x.fillStyle = 'rgba(120,75,35,.35)'; x.fillRect(14, 0, 6, 128); x.fillRect(44, 0, 6, 128); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Instanced copies of a few meshes (trees, crowds) so hundreds cost one draw each. */
function instanced(parent: THREE.Object3D, parts: { geo: THREE.BufferGeometry; mat: THREE.Material; y: number; s?: [number, number, number] }[], spots: { x: number; z: number; s: number; r?: number }[]) {
  for (const p of parts) {
    const im = new THREE.InstancedMesh(p.geo, p.mat, spots.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), v = new THREE.Vector3();
    spots.forEach((s, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.r ?? 0);
      sc.set((p.s?.[0] ?? 1) * s.s, (p.s?.[1] ?? 1) * s.s, (p.s?.[2] ?? 1) * s.s);
      v.set(s.x, p.y * s.s, s.z);
      im.setMatrixAt(i, m.compose(v, q, sc));
    });
    im.castShadow = true; im.receiveShadow = true;
    parent.add(im);
  }
}

// ---------------------------------------------------------------- the island

export function buildIsland(): Island {
  const group = new THREE.Group();
  const raster = new Uint8Array(N * N);
  const circles: Circle[] = [];
  const boxes: Box[] = [];
  const anims: ((dt: number, t: number) => void)[] = [];
  const rand = rng(7);

  // Surface raster: island grass, sea outside, snow in the south-west
  const SNOW = { x: -112, z: 108, r: 58 };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i * CELL - OFF, z = j * CELL - OFF;
    raster[j * N + i] = !insideIsland(x, z) ? S.sea : Math.hypot(x - SNOW.x, z - SNOW.z) < SNOW.r ? S.snow : S.grass;
  }
  const paint = (path: V2[] | THREE.Vector2[], width: number, code: number, closed: boolean) => {
    const P = path.map((p) => (Array.isArray(p) ? p : [p.x, p.y] as V2));
    const segs = closed ? P.length : P.length - 1;
    for (let k = 0; k < segs; k++) {
      const [ax, az] = P[k], [bx, bz] = P[(k + 1) % P.length];
      const x0 = Math.floor((Math.min(ax, bx) - width + OFF) / CELL), x1 = Math.ceil((Math.max(ax, bx) + width + OFF) / CELL);
      const z0 = Math.floor((Math.min(az, bz) - width + OFF) / CELL), z1 = Math.ceil((Math.max(az, bz) + width + OFF) / CELL);
      for (let j = Math.max(0, z0); j <= Math.min(N - 1, z1); j++) for (let i = Math.max(0, x0); i <= Math.min(N - 1, x1); i++) {
        if (raster[j * N + i] === S.sea) continue;
        if (distToSeg(i * CELL - OFF, j * CELL - OFF, ax, az, bx, bz) <= width / 2) raster[j * N + i] = code;
      }
    }
  };

  // ---- base: island slab, sand rim, sea
  const shape = new THREE.Shape();
  for (let i = 0; i <= 128; i++) {
    const a = (i / 128) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const x = Math.sign(c) * Math.pow(Math.abs(c), 0.5) * SIZE, z = Math.sign(s) * Math.pow(Math.abs(s), 0.5) * SIZE;
    i ? shape.lineTo(x, z) : shape.moveTo(x, z);
  }
  const slab = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 3, bevelEnabled: true, bevelSize: 2, bevelThickness: 1, bevelSegments: 3, curveSegments: 4 }), mat('#E9D3A1', 0.9));
  slab.rotation.x = Math.PI / 2; slab.position.y = -1.04; // the bevel rises 1 above the front face
  slab.receiveShadow = true;
  group.add(slab);
  const grassGeo = new THREE.ShapeGeometry(shape, 4); grassGeo.rotateX(Math.PI / 2);
  const grass = new THREE.Mesh(grassGeo, mat('#8AC926', 0.9));
  grass.scale.set(0.985, 1, 0.985); grass.position.y = 0.01; grass.receiveShadow = true;
  (grass.material as THREE.Material).side = THREE.DoubleSide;
  group.add(grass);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ color: '#4CC9F0', roughness: 0.15 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -1.4;
  group.add(sea);
  const snowDisc = new THREE.Mesh(new THREE.CircleGeometry(SNOW.r, 48), new THREE.MeshStandardMaterial({ color: '#F4F8FB', roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -1 }));
  snowDisc.rotation.x = -Math.PI / 2; snowDisc.position.set(SNOW.x, 0.02, SNOW.z); snowDisc.receiveShadow = true;
  group.add(snowDisc);

  const tarmacMat = new THREE.MeshStandardMaterial({ map: roadTex('tarmac'), roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2 });
  const plainTarmac = new THREE.MeshStandardMaterial({ color: '#3A4052', roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2 });
  const dirtMat = new THREE.MeshStandardMaterial({ map: roadTex('dirt'), roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2 });
  const iceMat = new THREE.MeshStandardMaterial({ map: roadTex('ice'), roughness: 0.25, polygonOffset: true, polygonOffsetFactor: -2 });
  const kerbMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -3 });
  const RED = new THREE.Color('#E8443A'), WHITE = new THREE.Color('#FBFBF8');

  // ---- tracks
  const sunny = makeTrack(TRACKS.sunny);
  const forest = makeTrack(TRACKS.forest);
  const snowy = makeTrack(TRACKS.snow);
  paint(sunny.pts, TRACKS.sunny.width + 2.4, S.tarmac, true);
  paint(forest.pts, TRACKS.forest.width, S.dirt, true);
  group.add(ribbon(sunny.pts, TRACKS.sunny.width, true, 0.04, tarmacMat));
  for (const side of [-1, 1]) {
    const off = sunny.pts.map((p, i) => {
      const a = sunny.pts[(i - 1 + sunny.pts.length) % sunny.pts.length], b = sunny.pts[(i + 1) % sunny.pts.length];
      const t = new THREE.Vector2().subVectors(b, a).normalize();
      return new THREE.Vector2(p.x - t.y * side * (TRACKS.sunny.width / 2 + 0.6), p.y + t.x * side * (TRACKS.sunny.width / 2 + 0.6));
    });
    group.add(ribbon(off, 1.2, true, 0.06, kerbMat, (i) => (Math.floor(i / 1) % 2 ? RED : WHITE)));
  }
  group.add(ribbon(forest.pts, TRACKS.forest.width, true, 0.04, dirtMat));
  // Start lines
  const startLine = (tr: Track) => {
    const p = tr.pts[0], q = tr.pts[1];
    const ang = Math.atan2(q.x - p.x, q.y - p.y);
    const c = document.createElement('canvas'); c.width = 128; c.height = 16;
    const x = c.getContext('2d')!;
    for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#1F2430' : '#FBFBF8'; x.fillRect(i * 8, j * 8, 8, 8); }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(tr.def.width, 1.6), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -4 }));
    m.rotation.set(-Math.PI / 2, 0, ang + Math.PI / 2);
    m.position.set(p.x, 0.07, p.y);
    group.add(m);
    // Gantry
    const gan = new THREE.Group();
    for (const s of [-1, 1]) put(gan, rbox(0.6, 6, 0.6, 0.2), mat('#FBFBF8'), (tr.def.width / 2 + 1.2) * s, 3, 0);
    const banner = put(gan, rbox(tr.def.width + 3, 1.4, 0.4, 0.2), mat('#FFFFFF'), 0, 6.2, 0);
    banner.material = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 });
    gan.position.set(p.x, 0, p.y);
    gan.rotation.y = ang + Math.PI / 2;
    group.add(gan);
    for (const s of [-1, 1]) circles.push({ x: p.x + Math.cos(ang) * (tr.def.width / 2 + 1.2) * s * -1, z: p.y + Math.sin(ang) * (tr.def.width / 2 + 1.2) * s, r: 0.6 });
  };
  startLine(sunny); startLine(forest); startLine(snowy);

  // ---- town roads (grid) and links
  const W = 10;
  const townLines: V2[][] = [];
  for (const v of TOWN_ROADS) { townLines.push([[v, -50], [v, 50]]); townLines.push([[-50, v], [50, v]]); }
  const links: { path: V2[]; w: number; kind: 'tarmac' | 'dirt' | 'ice' }[] = [
    { path: [[45, -15], [64, -15]], w: 9, kind: 'tarmac' },
    { path: [[-45, -45], [-58, -55], [-70, -62]], w: 9, kind: 'dirt' },
    { path: [[-45, 45], [-62, 62], [-82, 82], [-92, 94]], w: 9, kind: 'tarmac' },
    { path: [[45, 45], [62, 62], [78, 78]], w: 9, kind: 'tarmac' },
    { path: [[15, -45], [18, -80], [30, -118], [58, -140], [90, -146]], w: 9, kind: 'tarmac' },
  ];
  for (const l of townLines) { paint(l, W, S.tarmac, false); group.add(ribbon(l, W, false, 0.03, tarmacMat)); }
  for (const l of links) { paint(l.path, l.w, l.kind === 'dirt' ? S.dirt : S.tarmac, false); group.add(ribbon(l.path, l.w, false, 0.035, l.kind === 'dirt' ? dirtMat : tarmacMat)); }
  // Pavement squares at crossings hide seams
  for (const x of TOWN_ROADS) for (const z of TOWN_ROADS) put(group, rbox(W, 0.02, W, 0.01, 1), plainTarmac, x, 0.045, z, false).receiveShadow = true;
  // Snowy Peaks ice loop
  paint(snowy.pts, TRACKS.snow.width, S.snow, true);
  group.add(ribbon(snowy.pts, TRACKS.snow.width, true, 0.04, iceMat));
  // Blue and white kerbs
  const BLUE = new THREE.Color('#7DD3FC');
  for (const side of [-1, 1]) {
    const off = snowy.pts.map((p, i) => {
      const a = snowy.pts[(i - 1 + snowy.pts.length) % snowy.pts.length], b = snowy.pts[(i + 1) % snowy.pts.length];
      const t = new THREE.Vector2().subVectors(b, a).normalize();
      return new THREE.Vector2(p.x - t.y * side * (TRACKS.snow.width / 2 + 0.5), p.y + t.x * side * (TRACKS.snow.width / 2 + 0.5));
    });
    group.add(ribbon(off, 1, true, 0.06, kerbMat, (i) => (i % 2 ? BLUE : WHITE)));
  }
  // Stunt Park pad
  const STUNT = { x: 104, z: 104 };
  paint([[STUNT.x - 26, STUNT.z], [STUNT.x + 26, STUNT.z]], 52, S.tarmac, false);
  put(group, rbox(56, 0.06, 56, 0.03, 1), new THREE.MeshStandardMaterial({ color: '#FFC93C', roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }), STUNT.x, 0.03, STUNT.z, false).receiveShadow = true;
  put(group, rbox(52, 0.06, 52, 0.03, 1), new THREE.MeshStandardMaterial({ color: '#4B5266', roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -3 }), STUNT.x, 0.05, STUNT.z, false).receiveShadow = true;

  // ---- mud puddles on the rally
  const puddles: { x: number; z: number; r: number }[] = [];
  for (const k of [14, 40, 66, 92, 118, 150]) {
    const p = forest.pts[k % forest.pts.length];
    if (!p) continue;
    const r = 3.2;
    puddles.push({ x: p.x, z: p.y, r });
    for (let j = Math.floor((p.y - r + OFF) / CELL); j <= Math.ceil((p.y + r + OFF) / CELL); j++) for (let i = Math.floor((p.x - r + OFF) / CELL); i <= Math.ceil((p.x + r + OFF) / CELL); i++) {
      if (Math.hypot(i * CELL - OFF - p.x, j * CELL - OFF - p.y) < r) raster[j * N + i] = S.mud;
    }
    const pd = put(group, new THREE.CircleGeometry(r, 24), new THREE.MeshStandardMaterial({ color: '#6B4A2B', roughness: 0.2, polygonOffset: true, polygonOffsetFactor: -4 }), p.x, 0.06, p.y, false);
    pd.rotation.x = -Math.PI / 2; pd.scale.set(1.2, 0.8, 1);
  }

  // ---------------------------------------------------------------- town buildings
  const DOOR_COLS = ['#E8443A', '#3A86FF', '#FFC93C', '#8B5CF6', '#F2729B', '#2FB37A'];
  let hcSeed = 0;
  const house = (x: number, z: number, w: number, d: number, h: number, wall: string, roof: string, door: 'n' | 's' | 'e' | 'w' = 'n') => {
    const g = new THREE.Group();
    put(g, rbox(w, h, d, 0.4, 3), mat(wall, 0.7), 0, h / 2, 0);
    const r = put(g, cone(Math.max(w, d) * 0.75, h * 0.6, 4), mat(roof, 0.6), 0, h + h * 0.3, 0);
    r.rotation.y = Math.PI / 4; r.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
    const dz = door === 'n' ? -d / 2 : door === 's' ? d / 2 : 0, dx = door === 'e' ? d / 2 : door === 'w' ? -d / 2 : 0;
    const doorCol = DOOR_COLS[(Math.abs(Math.round(x * 7 + z * 3))) % DOOR_COLS.length];
    const dr = put(g, rbox(1.4, 2.2, 0.2, 0.1), mat(doorCol, 0.45), dx * (w / d), 1.1, dz, false);
    if (door === 'e' || door === 'w') { dr.rotation.y = Math.PI / 2; dr.position.set(Math.sign(dx) * w / 2, 1.1, 0); }
    for (const sx of [-1, 1]) {
      const face = door === 's' ? d / 2 : -d / 2;
      const win = put(g, rbox(1.2, 1.1, 0.15, 0.1), mat('#BFE6FF', 0.15), sx * w * 0.3, h * 0.62, face, false);
      const frame = put(g, rbox(1.45, 1.35, 0.1, 0.08), mat('#FFFFFF', 0.5), sx * w * 0.3, h * 0.62, face - Math.sign(face) * 0.03, false);
      const box = put(g, rbox(1.5, 0.35, 0.4, 0.1), mat('#A86B3C', 0.6), sx * w * 0.3, h * 0.62 - 0.75, face + Math.sign(face) * 0.15, false);
      const blooms = put(g, rbox(1.3, 0.25, 0.3, 0.12), mat(DOOR_COLS[(hcSeed++) % DOOR_COLS.length], 0.5), sx * w * 0.3, h * 0.62 - 0.5, face + Math.sign(face) * 0.15, false);
      if (door === 'e' || door === 'w') for (const m of [win, frame, box, blooms]) { m.rotation.y = Math.PI / 2; m.position.set(Math.sign(dx) * (w / 2 + (m === box || m === blooms ? 0.15 : 0)), m.position.y, sx * d * 0.3); }
    }
    g.position.set(x, 0, z);
    group.add(g);
    boxes.push({ x, z, hx: w / 2, hz: d / 2 });
    return g;
  };

  // Your garage: big door, chequered arch, petrol pump
  const garage = house(-30, 30, 16, 14, 6, '#FBFBF8', '#E8443A', 'n');
  const door = put(garage, rbox(7, 4.2, 0.3, 0.1), mat('#94A3B8', 0.4), 0, 2.1, -7.05, false);
  for (let i = 0; i < 6; i++) put(garage, rbox(6.8, 0.06, 0.06, 0.02), mat('#7A8699', 0.4), 0, 0.5 + i * 0.65, -7.22, false);
  door.userData.door = true;
  const arch = new THREE.Group();
  for (let i = 0; i < 14; i++) {
    const a = (i / 13) * Math.PI;
    put(arch, rbox(0.9, 0.9, 0.9, 0.2), mat(i % 2 ? '#1F2430' : '#FBFBF8', 0.4), Math.cos(a) * 6, Math.sin(a) * 6, 0);
  }
  arch.position.set(-30, 0, 20.5);
  group.add(arch);
  circles.push({ x: -36, z: 20.5, r: 0.6 }, { x: -24, z: 20.5, r: 0.6 });
  const pump = new THREE.Group();
  put(pump, rbox(1, 2.2, 0.8, 0.25), mat('#E8443A', 0.4), 0, 1.1, 0);
  put(pump, rbox(0.7, 0.5, 0.1, 0.1), mat('#FBFBF8', 0.3), 0, 1.6, 0.42, false);
  put(pump, sphere(0.3, 14, 10), mat('#FBFBF8', 0.3), 0, 2.4, 0);
  pump.position.set(-19.5, 0, 22);
  group.add(pump);
  circles.push({ x: -19.5, z: 22, r: 0.8 });

  // Police station
  const police = house(30, 30, 16, 14, 6.5, '#DCE7FB', '#1F3A8A', 'n');
  const light = put(police, rbox(1.6, 0.8, 1.6, 0.3), new THREE.MeshStandardMaterial({ color: '#3A86FF', emissive: '#3A86FF', emissiveIntensity: 1, roughness: 0.3 }), 0, 11, 0);
  anims.push((_dt, t) => { (light.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.5 + Math.abs(Math.sin(t * 3)) * 1.5; });
  put(police, rbox(8, 1.4, 0.3, 0.2), mat('#1F3A8A', 0.4), 0, 5.3, -7.1, false);
  put(police, sphere(0.45, 14, 10), mat('#FFC93C', 0.3), 0, 5.3, -7.3, false).scale.set(1, 1, 0.4);
  const hattie = character('hattie');
  hattie.scale.setScalar(1.6);
  hattie.position.set(34, 0, 21.5);
  hattie.rotation.y = Math.PI;
  group.add(hattie);
  anims.push((_dt, t) => { hattie.position.y = Math.abs(Math.sin(t * 2.4)) * 0.15; hattie.rotation.y = Math.PI + Math.sin(t * 0.8) * 0.3; });
  circles.push({ x: 34, z: 21.5, r: 1 });

  // Dot's Doughnuts, with a giant doughnut on the roof
  house(0, -30, 16, 14, 5.5, '#FFE0EC', '#F2729B', 's');
  const giant = new THREE.Group();
  put(giant, new THREE.TorusGeometry(2.4, 1.1, 16, 32), mat('#E8B26A', 0.6), 0, 0, 0);
  put(giant, new THREE.TorusGeometry(2.4, 0.95, 16, 32), mat('#F2729B', 0.35), 0, 0, 0.25);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; put(giant, rbox(0.4, 0.12, 0.12, 0.05), mat(['#FFC93C', '#3A86FF', '#FBFBF8', '#8AC926'][i % 4]), Math.cos(a) * 2.4, Math.sin(a) * 2.4, 1.15, false).rotation.z = a * 3; }
  giant.position.set(0, 12, -30);
  group.add(giant);
  anims.push((dt) => { giant.rotation.y += dt * 0.6; });

  // Houses in the other blocks, and a park in the middle
  const HOUSE_COLS: [string, string][] = [['#FFD3A1', '#E8443A'], ['#BFE3FF', '#3A86FF'], ['#C9F2B0', '#3E9B3A'], ['#E3CCFF', '#8B5CF6'], ['#FFC3D3', '#F2729B'], ['#FFF0A0', '#FF8A3D']];
  let hc = 0;
  for (const [bx, bz] of [[-30, -30], [30, -30], [-30, 0], [30, 0], [0, 30]] as V2[]) {
    for (const [ox, oz] of [[-5, -5], [5, -5], [-5, 5], [5, 5]] as V2[]) {
      const [w, r] = HOUSE_COLS[hc++ % HOUSE_COLS.length];
      house(bx + ox, bz + oz, 7, 6.5, 4 + (hc % 3), w, r, oz < 0 ? 'n' : 's');
    }
  }
  // Park with a fountain
  put(group, cyl(4, 4.3, 0.8, 32), mat('#CFC6B4', 0.8), 0, 0.4, 0);
  put(group, cyl(3.4, 3.4, 0.2, 32), new THREE.MeshStandardMaterial({ color: '#4CC9F0', roughness: 0.1 }), 0, 0.75, 0, false);
  put(group, cyl(0.4, 0.6, 2.5, 16), mat('#CFC6B4', 0.8), 0, 1.4, 0);
  circles.push({ x: 0, z: 0, r: 4.4 });

  // ---------------------------------------------------------------- Sunny Circuit dressing
  const crowdSpots: { x: number; z: number; s: number }[] = [];
  const stand = (x: number, z: number, len: number, rot: number) => {
    const g = new THREE.Group();
    for (let k = 0; k < 4; k++) put(g, rbox(len, 1, 2, 0.2, 2), mat(k % 2 ? '#FBFBF8' : '#3A86FF', 0.6), 0, 0.5 + k, -k * 2);
    put(g, rbox(len + 1, 0.3, 9, 0.1), mat('#E8443A', 0.5), 0, 6, -3);
    for (const sx of [-1, 1]) put(g, rbox(0.4, 6, 0.4, 0.1), mat('#FBFBF8'), sx * len / 2, 3, 1);
    g.position.set(x, 0, z); g.rotation.y = rot;
    group.add(g);
    const c = Math.cos(rot), s = Math.sin(rot);
    for (let k = 0; k < 4; k++) for (let i = 0; i < len / 1.1; i++) {
      const lx = -len / 2 + 0.6 + i * 1.1, lz = -k * 2;
      crowdSpots.push({ x: x + lx * c + lz * s, z: z - lx * s + lz * c, s: 0.8 + rand() * 0.3 });
    }
    boxes.push({ x, z: z - 3 * Math.cos(rot), hx: (Math.abs(c) * len + Math.abs(s) * 9) / 2, hz: (Math.abs(s) * len + Math.abs(c) * 9) / 2 });
  };
  stand(110, -62, 36, 0);
  stand(112, 28, 26, Math.PI);
  const crowdCols = ['#E8443A', '#FFC93C', '#3A86FF', '#8AC926', '#F2729B', '#FBFBF8'];
  for (let c = 0; c < crowdCols.length; c++) {
    const spots = crowdSpots.filter((_, i) => i % crowdCols.length === c);
    const im = new THREE.InstancedMesh(sphere(0.35, 10, 8), mat(crowdCols[c], 0.6), spots.length);
    const m4 = new THREE.Matrix4();
    // Each row of a stand sits one step higher
    const rowY = spots.map((s) => 1.4 + Math.max(0, Math.round(s.z < -50 ? (-62 - s.z) / 2 : s.z > 20 ? (s.z - 28) / 2 : 0)));
    const place = (t: number) => {
      spots.forEach((s, i) => { m4.makeTranslation(s.x, rowY[i] + Math.max(0, Math.sin(t * 6 + i * 1.7)) * 0.25, s.z); im.setMatrixAt(i, m4); });
      im.instanceMatrix.needsUpdate = true;
    };
    place(0);
    group.add(im);
    let acc = 0;
    anims.push((dt, t) => { acc += dt; if (acc > 0.1) { acc = 0; place(t); } });
  }
  // Flags and tyre stacks round the circuit
  const flagCols = ['#E8443A', '#FFC93C', '#3A86FF', '#8AC926'];
  for (let k = 0; k < sunny.pts.length; k += 14) {
    const p = sunny.pts[k], q = sunny.pts[(k + 1) % sunny.pts.length];
    const t = new THREE.Vector2().subVectors(q, p).normalize();
    const side = k % 28 ? 1 : -1;
    const x = p.x - t.y * side * (TRACKS.sunny.width / 2 + 3.5), z = p.y + t.x * side * (TRACKS.sunny.width / 2 + 3.5);
    if (!insideIsland(x, z, 4) || raster[Math.round(z + OFF) * N + Math.round(x + OFF)] !== S.grass) continue;
    const f = new THREE.Group();
    put(f, cyl(0.08, 0.08, 4.5, 8), mat('#FBFBF8'), 0, 2.25, 0);
    const cloth = put(f, rbox(1.6, 1, 0.05, 0.02), mat(flagCols[(k / 14) % 4 | 0], 0.6), 0.8, 3.9, 0, false);
    f.position.set(x, 0, z);
    group.add(f);
    circles.push({ x, z, r: 0.3 });
    anims.push((_dt, tt) => { cloth.rotation.y = Math.sin(tt * 4 + k) * 0.35; });
  }
  for (const k of [6, 30, 52, 78, 104, 130, 160, 190, 220]) {
    const p = sunny.pts[k % sunny.pts.length], q = sunny.pts[(k + 1) % sunny.pts.length];
    if (!p) continue;
    const t = new THREE.Vector2().subVectors(q, p).normalize();
    for (const side of [1, -1]) {
      const x = p.x - t.y * side * (TRACKS.sunny.width / 2 + 2.2), z = p.y + t.x * side * (TRACKS.sunny.width / 2 + 2.2);
      if (raster[Math.round(z + OFF) * N + Math.round(x + OFF)] !== S.grass) continue;
      for (let h = 0; h < 3; h++) put(group, new THREE.TorusGeometry(0.5, 0.28, 8, 16), mat(h % 2 ? '#E8443A' : '#1F2430', 0.7), x, 0.28 + h * 0.5, z).rotation.x = Math.PI / 2;
      circles.push({ x, z, r: 0.8 });
    }
  }

  // ---------------------------------------------------------------- trees
  const near = (x: number, z: number, d: number) => {
    for (let j = -d; j <= d; j += 2) for (let i = -d; i <= d; i += 2) {
      const ix = Math.round(x + i + OFF), iz = Math.round(z + j + OFF);
      if (ix < 0 || iz < 0 || ix >= N || iz >= N) return true;
      const v = raster[iz * N + ix];
      if (v !== S.grass && v !== S.snow) return true;
    }
    return false;
  };
  const roundTrees: { x: number; z: number; s: number; r: number }[] = [];
  const pines: { x: number; z: number; s: number; r: number }[] = [];
  const snowPines: { x: number; z: number; s: number; r: number }[] = [];
  const blocked = (x: number, z: number) => boxes.some((b) => Math.abs(x - b.x) < b.hx + 3 && Math.abs(z - b.z) < b.hz + 3) || circles.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 3);
  for (let i = 0; i < 2600 && pines.length + roundTrees.length + snowPines.length < 700; i++) {
    const x = (rand() * 2 - 1) * (SIZE - 8), z = (rand() * 2 - 1) * (SIZE - 8);
    if (!insideIsland(x, z, 8) || near(x, z, 4) || blocked(x, z)) continue;
    if (snowy.pts.some((p) => Math.hypot(p.x - x, p.y - z) < TRACKS.snow.width / 2 + 3)) continue;
    if (Math.abs(x) < 52 && Math.abs(z) < 52) continue; // town keeps its own trees
    if (x > STUNT.x - 32 && x < STUNT.x + 32 && z > STUNT.z - 32 && z < STUNT.z + 32) continue;
    const inForest = Math.hypot(x + 110, z + 98) < 70;
    const inSnow = Math.hypot(x - SNOW.x, z - SNOW.z) < SNOW.r - 4;
    if (!inForest && !inSnow && rand() < 0.55) continue;
    const s = 0.8 + rand() * 0.7;
    const t = { x, z, s, r: rand() * 6 };
    (inSnow ? snowPines : inForest ? pines : roundTrees).push(t);
    circles.push({ x, z, r: 0.7 * s });
  }
  // Town park trees
  for (const [x, z] of [[-8, -8], [8, -8], [-8, 8], [8, 8], [-9, 0], [9, 0]] as V2[]) { roundTrees.push({ x, z, s: 1, r: x }); circles.push({ x, z, r: 0.7 }); }
  const trunk = mat('#A86B3C', 0.8);
  instanced(group, [{ geo: cyl(0.35, 0.45, 2, 8), mat: trunk, y: 1 }, { geo: sphere(1.9, 14, 10), mat: mat('#6CC04A', 0.75), y: 3.4 }, { geo: sphere(1.3, 12, 8), mat: mat('#7FD35A', 0.75), y: 4.8 }], roundTrees);
  instanced(group, [{ geo: cyl(0.3, 0.4, 1.6, 8), mat: trunk, y: 0.8 }, { geo: cone(2.2, 3.6, 10), mat: mat('#3A7D44', 0.8), y: 2.9 }, { geo: cone(1.6, 2.8, 10), mat: mat('#4A9A53', 0.8), y: 4.6 }], pines);
  instanced(group, [{ geo: cyl(0.3, 0.4, 1.6, 8), mat: trunk, y: 0.8 }, { geo: cone(2.2, 3.6, 10), mat: mat('#3A7D44', 0.8), y: 2.9 }, { geo: cone(1.7, 1.4, 10), mat: mat('#F4F8FB', 0.6), y: 4.2 }], snowPines);

  // ---------------------------------------------------------------- Snowy Peaks: mountains and the snowman village
  for (const [x, z, r, h] of [[-150, 140, 16, 26], [-128, 152, 12, 20], [-158, 108, 12, 18], [-90, 150, 10, 15]] as const) {
    if (!insideIsland(x, z, 6)) continue;
    put(group, cone(r, h, 16), mat('#B9C6D6', 0.8), x, h / 2, z);
    put(group, cone(r * 0.45, h * 0.45, 16), mat('#FBFBF8', 0.6), x, h - h * 0.225 + 0.05, z);
    circles.push({ x, z, r: r * 0.9 });
  }
  const snowman = (x: number, z: number, s: number) => {
    const g = new THREE.Group();
    put(g, sphere(1, 16, 12), mat('#FBFBF8', 0.5), 0, 1, 0);
    put(g, sphere(0.7, 16, 12), mat('#FBFBF8', 0.5), 0, 2.3, 0);
    put(g, cone(0.12, 0.6, 8), mat('#FF8A3D', 0.5), 0, 2.3, 0.85).rotation.x = Math.PI / 2;
    for (const sx of [-1, 1]) put(g, sphere(0.08, 8, 6), mat('#1B1B24'), 0.25 * sx, 2.5, 0.6, false);
    put(g, cyl(0.5, 0.5, 0.6, 14), mat('#1F2430', 0.4), 0, 3.15, 0);
    put(g, rbox(1.3, 0.25, 0.3, 0.1), mat('#E8443A', 0.6), 0, 1.75, 0.4, false);
    g.scale.setScalar(s); g.position.set(x, 0, z); g.rotation.y = Math.atan2(SNOW.x - x, SNOW.z - z);
    group.add(g);
    circles.push({ x, z, r: 1.1 * s });
  };
  for (const [x, z, s] of [[-112, 108, 1.8], [-100, 112, 1], [-122, 102, 1.1], [-108, 98, 0.9], [-118, 116, 0.8]] as const) snowman(x, z, s);
  for (const [x, z] of [[-126, 98], [-96, 124], [-122, 121]] as V2[]) {
    const ig = new THREE.Group();
    put(ig, new THREE.SphereGeometry(3, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#EAF3FA', 0.5), 0, 0, 0);
    put(ig, new THREE.SphereGeometry(1.1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#EAF3FA', 0.5), 0, 0, 2.6);
    ig.position.set(x, 0, z); ig.rotation.y = Math.atan2(SNOW.x - x, SNOW.z - z);
    group.add(ig);
    circles.push({ x, z, r: 3.2 });
  }

  // ---------------------------------------------------------------- Stunt Park: ramps and giant bowling pins
  const ramps: Ramp[] = [
    { x: STUNT.x - 12, z: STUNT.z - 12, dir: Math.PI / 2, len: 9, wid: 7, h: 2.2 },
    { x: STUNT.x + 12, z: STUNT.z + 4, dir: -Math.PI / 2, len: 10, wid: 8, h: 2.8 },
    { x: STUNT.x, z: STUNT.z + 16, dir: Math.PI, len: 8, wid: 7, h: 1.8 },
    { x: STUNT.x - 14, z: STUNT.z + 14, dir: 0, len: 7, wid: 6, h: 1.4 },
  ];
  // Kickers: two on Sunny Circuit, three in the forest, and a few in town
  const onTrack = (tr: Track, f: number, h: number, look: 'stunt' | 'wood') => {
    const n = tr.pts.length, i = Math.floor(n * f);
    const a = tr.pts[(i - 2 + n) % n], b = tr.pts[(i + 2) % n], p = tr.pts[i];
    ramps.push({ x: p.x, z: p.y, dir: Math.atan2(b.x - a.x, b.y - a.y), len: 9, wid: tr.def.width - 1, h, kind: 'kicker', look });
  };
  onTrack(sunny, 0.42, 1.2, 'stunt'); onTrack(sunny, 0.78, 1.0, 'stunt');
  onTrack(forest, 0.3, 1.1, 'wood'); onTrack(forest, 0.55, 1.4, 'wood'); onTrack(forest, 0.86, 1.0, 'wood');
  onTrack(snowy, 0.36, 1.0, 'wood'); onTrack(snowy, 0.7, 1.2, 'wood');
  for (const [x, z, dir] of [[-45, 0, 0], [45, -30, Math.PI], [0, 45, Math.PI / 2], [-30, -45, -Math.PI / 2]] as [number, number, number][]) {
    ramps.push({ x, z, dir, len: 8, wid: 7, h: 1.1, kind: 'kicker', look: 'stunt' });
  }
  for (const r of ramps) {
    if (r.kind === 'kicker') { group.add(kickerMesh(r)); continue; }
    // A wedge rising along `dir`
    const geo = new THREE.BufferGeometry();
    const hw = r.wid / 2, L = r.len;
    const v = [-hw, 0, 0, hw, 0, 0, hw, r.h, L, -hw, r.h, L, -hw, 0, L, hw, 0, L];
    geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    geo.setIndex([0, 2, 1, 0, 3, 2, 4, 3, 0, 1, 2, 5, 3, 4, 5, 3, 5, 2, 0, 1, 5, 0, 5, 4]);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat('#FFC93C', 0.5));
    m.castShadow = true; m.receiveShadow = true;
    const g = new THREE.Group();
    g.add(m);
    for (let i = 0; i < 3; i++) {
      const stripe = put(g, rbox(r.wid * 0.98, 0.05, 0.6, 0.02, 1), mat('#E8443A', 0.5), 0, 0, 0, false);
      const f = (i + 1) / 4; stripe.position.set(0, r.h * f + 0.04, L * f); stripe.rotation.x = -Math.atan2(r.h, L);
    }
    g.position.set(r.x - Math.sin(r.dir) * L / 2, 0, r.z - Math.cos(r.dir) * L / 2);
    g.rotation.y = r.dir;
    group.add(g);
  }
  const pins: Pin[] = [];
  const pinGeo = new THREE.LatheGeometry([[0, 0], [0.55, 0], [0.75, 0.6], [0.6, 1.5], [0.32, 2.1], [0.4, 2.7], [0.3, 3.2], [0, 3.3]].map(([x, y]) => new THREE.Vector2(x, y)), 16);
  for (const [ox, oz] of [[0, 0], [-1.3, 2], [1.3, 2], [-2.6, 4], [0, 4], [2.6, 4]] as V2[]) {
    const pg = new THREE.Group();
    put(pg, pinGeo, mat('#FBFBF8', 0.3), 0, 0, 0);
    put(pg, cyl(0.62, 0.66, 0.22, 16), mat('#E8443A', 0.4), 0, 1.75, 0, false);
    const x = STUNT.x + 4 + ox, z = STUNT.z - 16 + oz;
    pg.position.set(x, 0, z);
    group.add(pg);
    const pin: Pin = { obj: pg, x, z, down: 0, vx: 0, vz: 0 };
    pins.push(pin);
    circles.push({ x, z, r: 0.7, pin });
  }
  anims.push((dt) => {
    for (const p of pins) {
      if (p.down > 0) {
        p.down += dt;
        p.obj.rotation.x = Math.min(Math.PI / 2, p.obj.rotation.x + dt * 5);
        p.obj.position.x += p.vx * dt; p.obj.position.z += p.vz * dt;
        p.vx *= 0.96; p.vz *= 0.96;
        if (p.down > 6) { p.down = 0; p.obj.rotation.set(0, 0, 0); p.obj.position.set(p.x, 0, p.z); }
      }
    }
  });

  // ---------------------------------------------------------------- Harbour: boats, lighthouse, delivery depot
  const boat = (x: number, z: number, col: string, rot: number) => {
    const g = new THREE.Group();
    put(g, rbox(3, 1.2, 7, 0.5), mat(col, 0.4), 0, 0, 0);
    put(g, rbox(2, 1.4, 2.5, 0.3), mat('#FBFBF8', 0.4), 0, 1.2, -0.8);
    put(g, cyl(0.06, 0.06, 4, 6), mat('#A86B3C'), 0, 2.5, 1.5);
    g.position.set(x, -1.1, z); g.rotation.y = rot;
    group.add(g);
    anims.push((_dt, t) => { g.position.y = -1.1 + Math.sin(t * 1.5 + x) * 0.15; g.rotation.z = Math.sin(t * 1.1 + z) * 0.05; });
  };
  boat(40, -185, '#E8443A', 0.3); boat(95, -178, '#3A86FF', -0.4); boat(-20, -190, '#FFC93C', 0.1); boat(190, 30, '#8AC926', 1.4);
  const lh = new THREE.Group();
  for (let i = 0; i < 5; i++) put(lh, cyl(1.5 - i * 0.12, 1.6 - i * 0.12, 2, 16), mat(i % 2 ? '#E8443A' : '#FBFBF8', 0.5), 0, 1 + i * 2, 0);
  put(lh, sphere(1, 16, 12), new THREE.MeshStandardMaterial({ color: '#FFF3B0', emissive: '#FFC93C', emissiveIntensity: 1.2 }), 0, 11, 0);
  lh.position.set(120, 0, -150);
  group.add(lh);
  circles.push({ x: 120, z: -150, r: 1.8 });
  house(68, -128, 14, 10, 5, '#FFE7C2', '#3A86FF', 's');
  for (let i = 0; i < 6; i++) { const cx = 60 + (i % 3) * 2.2, cz = -118 + Math.floor(i / 3) * 2.2; put(group, rbox(1.8, 1.8, 1.8, 0.15), mat(['#C98F5E', '#FFC93C', '#E8443A'][i % 3], 0.7), cx, 0.9, cz); circles.push({ x: cx, z: cz, r: 1.2 }); }

  // ---------------------------------------------------------------- Rally Rhino's hut in the forest
  house(-150, -60, 8, 7, 4, '#C98F5E', '#3A7D44', 'e');
  const rhino = character('rhino');
  rhino.scale.setScalar(1.5); rhino.position.set(-143, 0, -60); rhino.rotation.y = Math.PI / 2;
  group.add(rhino);
  anims.push((_dt, t) => { rhino.position.y = Math.abs(Math.sin(t * 2)) * 0.12; });

  // ---------------------------------------------------------------- lamp posts along the town roads
  for (const v of TOWN_ROADS) for (let k = -40; k <= 40; k += 20) {
    for (const [x, z] of [[v + 6, k + 5], [k + 5, v + 6]] as V2[]) {
      if (TOWN_ROADS.some((r) => Math.abs(r - x) < 6 && Math.abs(r - z) < 6)) continue;
      if (boxes.some((b) => Math.abs(x - b.x) < b.hx + 0.3 && Math.abs(z - b.z) < b.hz + 0.3)) continue;
      put(group, cyl(0.1, 0.12, 4, 8), mat('#2F3B52', 0.4), x, 2, z);
      put(group, sphere(0.35, 12, 10), mat('#FFF3B0', 0.3, '#FFC93C'), x, 4.2, z, false);
      circles.push({ x, z, r: 0.3 });
    }
  }

  // ---------------------------------------------------------------- events
  const events: EventSpot[] = [
    { id: 'garage', x: -30, z: 17.5, colour: '#E8443A', icon: 'garage', name: 'My Garage' },
    { id: 'chase', x: 30, z: 17.5, colour: '#1F3A8A', icon: 'chase', name: 'Cop Chase' },
    { id: 'sunny', x: 96, z: -37, colour: '#8AC926', icon: 'sunny', name: 'Sunny Circuit' },
    { id: 'cup', x: 122, z: -37, colour: '#FFC93C', icon: 'cup', name: 'Turbo Cup' },
    { id: 'forest', x: -62, z: -55, colour: '#3A7D44', icon: 'forest', name: 'Forest Rally' },
    { id: 'soon_stunt', x: 78, z: 78, colour: '#FFC93C', icon: 'stunt', name: 'Stunt Park' },
    { id: 'snow', x: -97, z: 100, colour: '#7DD3FC', icon: 'snow', name: 'Snowy Peaks' },
    { id: 'soon_delivery', x: 68, z: -118, colour: '#4CC9F0', icon: 'delivery', name: 'Deliveries' },
  ];

  // Town crossings for the raccoons
  const townNodes: { x: number; z: number; n: number[] }[] = [];
  for (const z of TOWN_ROADS) for (const x of TOWN_ROADS) townNodes.push({ x, z, n: [] });
  townNodes.forEach((a, i) => townNodes.forEach((b, j) => { if (i !== j && ((a.x === b.x && Math.abs(a.z - b.z) === 30) || (a.z === b.z && Math.abs(a.x - b.x) === 30))) a.n.push(j); }));

  // ---------------------------------------------------------------- queries
  const grid = new Map<number, Circle[]>();
  const gk = (i: number, j: number) => (i + 100) * 1000 + (j + 100);
  for (const c of circles) {
    for (let i = Math.floor((c.x - c.r) / 10); i <= Math.floor((c.x + c.r) / 10); i++) for (let j = Math.floor((c.z - c.r) / 10); j <= Math.floor((c.z + c.r) / 10); j++) {
      const k = gk(i, j); let l = grid.get(k); if (!l) grid.set(k, (l = [])); l.push(c);
    }
  }
  const cellOf = (x: number, z: number) => {
    const i = Math.round((x + OFF) / CELL), j = Math.round((z + OFF) / CELL);
    return i < 0 || j < 0 || i >= N || j >= N ? S.sea : raster[j * N + i];
  };
  const rampH = (x: number, z: number) => {
    let h = 0;
    for (const r of ramps) {
      const dx = x - r.x, dz = z - r.z;
      const f = dx * Math.sin(r.dir) + dz * Math.cos(r.dir), s = dx * Math.cos(r.dir) - dz * Math.sin(r.dir);
      if (Math.abs(s) < r.wid / 2 && f > -r.len / 2 && f < r.len / 2) {
        const u = (f + r.len / 2) / r.len;
        h = Math.max(h, r.kind === 'kicker' ? kickerHeight(u) * r.h : u * r.h);
      }
    }
    return h;
  };

  return {
    group, sunny, forest, snow: snowy, events, ramps,
    spawn: { x: -24, z: 15, h: Math.PI / 2 },
    surfaceAt: (x, z) => SURF[cellOf(x, z)],
    isRoad: (x, z) => { const c = cellOf(x, z); return c === S.tarmac || c === S.dirt || c === S.mud; },
    heightAt: rampH,
    collide(p, r, speed) {
      let hit = false, soft = false, nx = 0, nz = 0;
      // The sea edge: a soft invisible bumper
      if (!insideIsland(p.x, p.z, 3)) {
        let k = 1;
        while (!insideIsland(p.x * k, p.z * k, 3) && k > 0.5) k -= 0.005;
        const ox = p.x, oz = p.z;
        p.x *= k; p.z *= k;
        nx += (p.x - ox); nz += (p.z - oz);
        hit = true; soft = true;
      }
      const i0 = Math.floor((p.x - r) / 10), i1 = Math.floor((p.x + r) / 10), j0 = Math.floor((p.z - r) / 10), j1 = Math.floor((p.z + r) / 10);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        for (const c of grid.get(gk(i, j)) ?? []) {
          if (c.pin && c.pin.down > 0) continue;
          const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), min = c.r + r;
          if (d < min && d > 1e-4) {
            if (c.pin) { c.pin.down = 0.001; c.pin.vx = -dx / d * speed * 0.6; c.pin.vz = -dz / d * speed * 0.6; soft = true; hit = true; continue; }
            p.x = c.x + (dx / d) * min; p.z = c.z + (dz / d) * min;
            nx += dx / d; nz += dz / d; hit = true;
          }
        }
      }
      for (const b of boxes) {
        const dx = p.x - b.x, dz = p.z - b.z;
        const ox = b.hx + r - Math.abs(dx), oz = b.hz + r - Math.abs(dz);
        if (ox > 0 && oz > 0) {
          if (ox < oz) { p.x += Math.sign(dx) * ox; nx += Math.sign(dx); } else { p.z += Math.sign(dz) * oz; nz += Math.sign(dz); }
          hit = true;
        }
      }
      const l = Math.hypot(nx, nz) || 1;
      return { nx: nx / l, nz: nz / l, hit, soft };
    },
    townNodes,
    raster, rasterSize: N,
    update(dt, t) { for (const a of anims) a(dt, t); },
  };
}
